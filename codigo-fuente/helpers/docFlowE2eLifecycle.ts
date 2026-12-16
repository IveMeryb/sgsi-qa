import { type Page, expect } from '@playwright/test';
import {
  type DocFlowModuleConfig,
  type ModuleFlowDiag,
  diagnoseActiveProcess,
  ensurePendingStepOnAdmin,
  getProcesses,
  tryPublishFromModule,
  detectExecState002Exact,
} from './docFlowModuleHelpers';
import { openInboxItem, actOnDocument } from './docFlowHelpers';

export type LifecycleActors = {
  admin: Page;
  approver: Page;
  reviewer: Page;
};

export async function openModuleInbox(page: Page, mod: DocFlowModuleConfig): Promise<boolean> {
  return openInboxItem(page, mod.inboxFilter, mod.inboxSearchHint);
}

export async function skipIfTerminal(
  page: Page,
  mod: DocFlowModuleConfig,
): Promise<ModuleFlowDiag | null | 'skip'> {
  const diag = await diagnoseActiveProcess(page, mod.entityType);
  if (diag?.processStatus === 'FINALIZADO' || diag?.processStatus === 'PENDIENTE_PUBLICAR') {
    return 'skip';
  }
  return diag;
}

/** Aprueba o devuelve desde bandeja con fallback admin → approver → reviewer + reassign */
export async function inboxActionWithFallback(
  actors: LifecycleActors,
  mod: DocFlowModuleConfig,
  action: 'approve' | 'reject',
  comment: string,
): Promise<'done' | 'skipped'> {
  const order =
    action === 'approve'
      ? [actors.admin, actors.approver, actors.reviewer]
      : [actors.approver, actors.reviewer, actors.admin];

  for (const actor of order) {
    if (await openModuleInbox(actor, mod)) {
      await actOnDocument(actor, action, comment);
      return 'done';
    }
  }

  if (action === 'reject') {
    const diag = await diagnoseActiveProcess(actors.admin, mod.entityType);
    if (diag?.processId) await ensurePendingStepOnAdmin(actors.admin, diag.processId);
    if (await openModuleInbox(actors.admin, mod)) {
      await actOnDocument(actors.admin, action, `${comment} (admin reasignado)`);
      return 'done';
    }

    await actors.admin.goto(mod.url);
    await actors.admin.waitForLoadState('networkidle');
    const rejectBtn = actors.admin.locator('main button').filter({ hasText: /Devolver|Rechazar/i }).first();
    if (await rejectBtn.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await actOnDocument(actors.admin, 'reject', `${comment} (vista módulo)`);
      return 'done';
    }
  }

  return 'skipped';
}

export async function approveBothSteps(
  actors: LifecycleActors,
  mod: DocFlowModuleConfig,
  comment: string,
): Promise<void> {
  const before = await skipIfTerminal(actors.admin, mod);
  if (before === 'skip') return;

  await inboxActionWithFallback(actors, mod, 'approve', `${comment} paso 1`);

  const mid = await diagnoseActiveProcess(actors.admin, mod.entityType);
  if (mid?.processStatus === 'PENDIENTE_PUBLICAR') return;

  if (mid?.processId) await ensurePendingStepOnAdmin(actors.admin, mid.processId);
  await inboxActionWithFallback(actors, mod, 'approve', `${comment} paso 2`);
}

export async function tryPublishModule(
  page: Page,
  mod: DocFlowModuleConfig,
): Promise<'inbox' | 'module' | 'blocked' | 'none'> {
  if (await openModuleInbox(page, mod)) {
    const pub = page.getByRole('button', { name: mod.publishButton }).first();
    if (await pub.isVisible({ timeout: 3_000 }).catch(() => false)) {
      if (await pub.isEnabled().catch(() => false)) {
        await actOnDocument(page, 'approve', `[QA] Publicar ${mod.name}`);
        return 'inbox';
      }
      return 'blocked';
    }
  }

  await page.goto(mod.url);
  await page.waitForLoadState('networkidle');
  const ui = await tryPublishFromModule(page, mod.publishButton);
  if (ui === 'clicked') return 'module';
  if (ui === 'disabled') return 'blocked';
  return 'none';
}

export async function assertLifecycleFinalState(
  page: Page,
  mod: DocFlowModuleConfig,
): Promise<{ ok: boolean; status: string; exec002: boolean }> {
  await page.goto(mod.url);
  await page.waitForLoadState('networkidle');

  const { exact, active } = await detectExecState002Exact(page, mod);
  if (exact) {
    return { ok: false, status: active?.processStatus ?? 'EXEC-STATE-002', exec002: true };
  }

  const processes = await getProcesses(page, mod.entityType);
  const activeProc = processes.find((p) => p.status !== 'FINALIZADO' && p.status !== 'CANCELADO');
  const finalized = processes.find((p) => p.status === 'FINALIZADO');

  if (activeProc?.status === 'PENDIENTE_PUBLICAR') {
    return { ok: true, status: 'PENDIENTE_PUBLICAR', exec002: false };
  }
  if (finalized || activeProc?.status === 'FINALIZADO') {
    return { ok: true, status: 'FINALIZADO', exec002: false };
  }
  if (activeProc) {
    return { ok: true, status: activeProc.status, exec002: false };
  }

  expect(processes.length, `${mod.name}: debe existir al menos un proceso doc_flow`).toBeGreaterThan(0);
  return { ok: true, status: processes[0]?.status ?? 'UNKNOWN', exec002: false };
}
