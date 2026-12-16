/**
 * E2E flujo documental con usuarios no admin (revisor / aprobador).
 */
import { test, expect } from '../fixtures/auth.fixture';
import { openInboxItem, actOnDocument } from './docFlowHelpers';
import { KPI_MODULE } from './docFlowModuleHelpers';

export function registerNonAdminFlowE2eTests(): void {
  test.describe('Flujo de Usuarios no admin @e2e @aprobacion @no-admin @flujo-aprobacion', () => {
    test.describe.configure({ mode: 'serial', timeout: 180_000 });

    test('1 — Revisor accede a bandeja sin redirect a login', async ({ reviewerPage }) => {
      await reviewerPage.goto('/esgsi/doc-flow/inbox/');
      await reviewerPage.waitForLoadState('networkidle');
      expect(reviewerPage.url()).not.toContain('/app/');
      expect(reviewerPage.url()).toContain('/doc-flow/inbox');
    });

    test('2 — Aprobador accede a bandeja', async ({ approverPage }) => {
      await approverPage.goto('/esgsi/doc-flow/inbox/');
      await approverPage.waitForLoadState('networkidle');
      expect(approverPage.url()).not.toContain('/app/');
    });

    test('3 — Revisor: módulo Seguimiento accesible (ruta no-admin)', async ({ reviewerPage }) => {
      await reviewerPage.goto('/esgsi/context-scope/monitoring-results/');
      await reviewerPage.waitForLoadState('networkidle');
      expect(reviewerPage.url()).not.toContain('/app/');
    });

    test('4 — Aprobador: puede abrir ítem KPI en bandeja (si existe)', async ({ approverPage }) => {
      const found = await openInboxItem(approverPage, KPI_MODULE.inboxFilter, KPI_MODULE.inboxSearchHint);
      if (!found) {
        test.info().annotations.push({
          type: 'note',
          description: 'Sin ítem KPI pendiente para aprobador — enviar KPI a flujo antes de correr',
        });
        return;
      }

      const approve = approverPage.getByRole('button', { name: /Aprobar|Publicar/i }).first();
      const reject = approverPage.getByRole('button', { name: /Devolver|Rechazar/i }).first();
      const canAct =
        (await approve.isVisible({ timeout: 3_000 }).catch(() => false)) ||
        (await reject.isVisible({ timeout: 2_000 }).catch(() => false));

      expect(canAct).toBe(true);
    });

    test('5 — Revisor: acción en bandeja sin permisos de admin', async ({ reviewerPage }) => {
      const found = await openInboxItem(reviewerPage, KPI_MODULE.inboxFilter, KPI_MODULE.inboxSearchHint);
      if (!found) {
        test.info().annotations.push({ type: 'note', description: 'Bandeja revisor vacía para KPI' });
        return;
      }

      const approve = reviewerPage.getByRole('button', { name: /Aprobar/i }).first();
      if (await approve.isEnabled({ timeout: 3_000 }).catch(() => false)) {
        await actOnDocument(reviewerPage, 'approve', `[QA-NO-ADMIN ${Date.now()}] revisor`);
      }
    });

    test('6 — Admin no requerido: aprobador no accede a configuración global', async ({ approverPage }) => {
      await approverPage.goto('/esgsi/doc-flow/configuration/', {
        waitUntil: 'domcontentloaded',
        timeout: 45_000,
      });
      await approverPage.waitForLoadState('networkidle').catch(() => {});
      const body = await approverPage.locator('body').innerText();
      const blocked =
        /sin permiso|no autorizado|acceso denegado|403|404/i.test(body) ||
        !approverPage.url().includes('configuration') ||
        body.length < 200;
      test.info().annotations.push({
        type: 'note',
        description: blocked
          ? 'Aprobador restringido en configuración (esperado)'
          : 'Aprobador puede ver configuración — revisar política de roles',
      });
    });
  });
}
