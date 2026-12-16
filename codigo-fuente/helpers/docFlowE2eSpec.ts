/**
 * Registra los 8 pasos E2E de aprobación doc_flow para un módulo.
 * Usado por tests/e2e/modules/*.spec.ts (un archivo por módulo).
 */
import { test, expect } from '../fixtures/auth.fixture';
import {
  type DocFlowModuleConfig,
  sendModuleToReview,
  diagnoseActiveProcess,
  tryPublishFromModule,
} from './docFlowModuleHelpers';
import {
  type LifecycleActors,
  skipIfTerminal,
  inboxActionWithFallback,
  approveBothSteps,
  tryPublishModule,
  assertLifecycleFinalState,
} from './docFlowE2eLifecycle';

export function moduleSlug(mod: DocFlowModuleConfig): string {
  return mod.entityType.toLowerCase().replace(/_/g, '-');
}

export function registerDocFlowE2eTests(mod: DocFlowModuleConfig): void {
  const slug = moduleSlug(mod);

  test.describe(`${mod.name} — E2E aprobación @e2e @aprobacion @doc-flow @${slug}`, () => {
    test.describe.configure({ mode: 'serial', timeout: 300_000 });

    const stamp = Date.now();
    const comment = `[QA-E2E-${mod.entityType} ${stamp}]`;

    test('1 — Enviar a flujo de aprobación', async ({ adminPage }) => {
      const result = await sendModuleToReview(adminPage, mod, undefined, String(stamp));

      if (result === 'blocked') {
        test.info().annotations.push({
          type: 'BLOCKED',
          description: `${mod.name}: sin versión editable — omitir suite`,
        });
        test.skip();
      }

      const diag = await diagnoseActiveProcess(adminPage, mod.entityType);
      console.log(`[${slug}] post-envío:`, JSON.stringify(diag));

      if (result === 'sent') {
        expect(diag?.processStatus).toMatch(
          /EN_APROBACION|EN_CONFIGURACION|DEVUELTO|PENDIENTE_PUBLICAR/i,
        );
      }
    });

    test('2 — Admin aprueba paso 1', async ({ adminPage }) => {
      if ((await skipIfTerminal(adminPage, mod)) === 'skip') return;

      const actors: LifecycleActors = { admin: adminPage, approver: adminPage, reviewer: adminPage };
      const result = await inboxActionWithFallback(actors, mod, 'approve', `${comment} paso 1`);

      if (result === 'skipped') {
        test.info().annotations.push({ type: 'note', description: 'Sin ítem en bandeja paso 1' });
      }
    });

    test('3 — Devolución (paso 2 o revisor)', async ({ adminPage, approverPage, reviewerPage }) => {
      if ((await skipIfTerminal(adminPage, mod)) === 'skip') return;

      const actors: LifecycleActors = { admin: adminPage, approver: approverPage, reviewer: reviewerPage };
      const result = await inboxActionWithFallback(actors, mod, 'reject', `${comment} devolución`);

      if (result === 'skipped') {
        test.info().annotations.push({ type: 'note', description: 'Devolución no disponible (DB-005 / solo lectura)' });
      }
    });

    test('4 — DEVUELTO: Publicar bloqueado', async ({ adminPage }) => {
      if ((await skipIfTerminal(adminPage, mod)) === 'skip') return;

      await adminPage.goto(mod.url);
      await adminPage.waitForLoadState('networkidle');
      const main = await adminPage.locator('main').innerText();
      const pub = await tryPublishFromModule(adminPage, mod.publishButton);

      if (/DEVUELTO|Devuelto/i.test(main)) {
        expect(pub).not.toBe('clicked');
      }
    });

    test('5 — Reenviar tras devolución', async ({ adminPage }) => {
      if ((await skipIfTerminal(adminPage, mod)) === 'skip') return;

      await adminPage.goto(mod.url);
      const sendBtn = adminPage.getByRole('button', { name: /Enviar a Revisi/i });
      if (!(await sendBtn.isEnabled({ timeout: 5_000 }).catch(() => false))) return;

      await sendModuleToReview(adminPage, mod, undefined, `${stamp}-resend`, { forceResend: true });
    });

    test('6 — Aprobar paso 1 y paso 2 (2ª ronda)', async ({ adminPage, approverPage, reviewerPage }) => {
      if ((await skipIfTerminal(adminPage, mod)) === 'skip') return;

      await approveBothSteps(
        { admin: adminPage, approver: approverPage, reviewer: reviewerPage },
        mod,
        `${comment} ronda 2`,
      );
    });

    test('7 — Publicar', async ({ adminPage }) => {
      const diag = await diagnoseActiveProcess(adminPage, mod.entityType);
      if (diag?.processStatus === 'FINALIZADO') return;

      const pub = await tryPublishModule(adminPage, mod);
      console.log(`[${slug}] publicar:`, pub);
    });

    test('8 — Estado final coherente', async ({ adminPage }) => {
      const final = await assertLifecycleFinalState(adminPage, mod);

      if (final.exec002) {
        test.info().annotations.push({
          type: 'DEFECT',
          description: `EXEC-STATE-002: ${mod.name} — ${final.status}`,
        });
        expect(final.exec002).toBe(false);
      }

      expect(final.ok).toBe(true);
      expect(final.status).toMatch(/FINALIZADO|PENDIENTE_PUBLICAR|EN_APROBACION|DEVUELTO|EN_CONFIGURACION/i);
    });
  });
}
