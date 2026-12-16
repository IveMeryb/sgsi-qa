import { type Page, expect } from '@playwright/test';
import { authedGet, authedPost } from './apiAuth';

export type ProcessSummary = {
  id: string;
  entity_id: string;
  status: string;
  current_iteration: number;
};

export type VersionSummary = {
  id?: string;
  version?: number;
  isComplete?: boolean;
  isCurrent?: boolean;
  completedAt?: string;
  approvalHistory?: Array<{ status?: string; stepOrder?: number; userName?: string }>;
};

export type ExecStateDiag = {
  entityId: string;
  version?: number;
  isComplete: boolean;
  processStatus: string | null;
  processId: string | null;
  currentIteration: number | null;
  pendingInCurrentIter: number;
  approvedInCurrentIter: number;
  inconsistentCompleteNotFinalized: boolean;
  inconsistentCompleteWithPending: boolean;
};

async function fetchVersionByEntity(page: Page, entityId: string): Promise<VersionSummary | null> {
  const paths = [
    `/apiesgsi/executive-summary/version/${entityId}`,
    `/apiesgsi/executive-summary/analysis/version/${entityId}`,
    `/apiesgsi/executive-summary/${entityId}`,
  ];
  for (const path of paths) {
    const res = await authedGet(page, path);
    if (res.ok()) {
      const body = await res.json();
      return (body?.data ?? body) as VersionSummary;
    }
  }
  return null;
}

/** Procesos doc_flow de EXECUTIVE_SUMMARY */
export async function getExecutiveSummaryProcesses(page: Page): Promise<ProcessSummary[]> {
  const res = await authedGet(page, '/apiesgsi/document-flow/process/entity/EXECUTIVE_SUMMARY');
  expect(res.ok(), `GET process/entity/EXECUTIVE_SUMMARY → ${res.status()}: ${await res.text().catch(() => '')}`).toBeTruthy();
  return (await res.json())?.data ?? [];
}

/** Pasos de un proceso doc_flow */
export async function getProcessSteps(page: Page, processId: string) {
  const res = await authedGet(page, `/apiesgsi/document-flow/process/${processId}/steps`);
  if (!res.ok()) return [];
  return (await res.json())?.data ?? [];
}

/** Detalle de proceso con pasos */
export async function getProcessDetail(page: Page, processId: string) {
  const res = await authedGet(page, `/apiesgsi/document-flow/process/${processId}`);
  const steps = await getProcessSteps(page, processId);
  if (!res.ok()) return steps.length ? { steps } : null;
  const data = (await res.json())?.data ?? {};
  return { ...data, steps: steps.length ? steps : data?.steps ?? [] };
}

/** Diagnóstico EXEC-STATE-001/002 vía API */
export async function diagnoseExecutiveSummaryState(page: Page): Promise<ExecStateDiag[]> {
  const processes = await getExecutiveSummaryProcesses(page);
  const out: ExecStateDiag[] = [];

  for (const proc of processes) {
    const detail = await getProcessDetail(page, proc.id);
    const steps: Array<{ status?: string; iteration?: number }> =
      detail?.steps ?? detail?.document_flow_steps ?? [];
    const iter = proc.current_iteration ?? 1;
    const currentSteps = steps.filter((s) => (s.iteration ?? iter) === iter);
    const pending = currentSteps.filter((s) => s.status === 'PENDIENTE').length;
    const approved = currentSteps.filter((s) => s.status === 'APROBADO').length;

    const version = await fetchVersionByEntity(page, proc.entity_id);
    const isComplete = Boolean(version?.isComplete);
    const historyPending =
      (version?.approvalHistory ?? []).length > 0 &&
      (version?.approvalHistory ?? []).every((s) => /PENDIENTE/i.test(s.status ?? ''));

    out.push({
      entityId: proc.entity_id,
      version: version?.version,
      isComplete,
      processStatus: proc.status,
      processId: proc.id,
      currentIteration: iter,
      pendingInCurrentIter: pending,
      approvedInCurrentIter: approved,
      inconsistentCompleteNotFinalized: isComplete && proc.status !== 'FINALIZADO',
      inconsistentCompleteWithPending:
        isComplete && (pending > 0 || historyPending) && proc.status !== 'FINALIZADO',
    });
  }
  return out;
}

/** Intenta publicar vía endpoints conocidos */
export async function tryPublishExecutiveSummary(page: Page): Promise<{
  path: string;
  status: number;
  body: unknown;
} | null> {
  const candidates = [
    { path: '/apiesgsi/executive-summary/publish', method: 'POST' as const, body: {} },
    { path: '/apiesgsi/executive-summary/analysis/publish', method: 'POST' as const, body: {} },
  ];
  for (const c of candidates) {
    const res = await authedPost(page, c.path, c.body);
    if (res.status() !== 404) {
      let body: unknown;
      try {
        body = await res.json();
      } catch {
        body = await res.text();
      }
      return { path: c.path, status: res.status(), body };
    }
  }
  return null;
}

/** Clic en Publicar desde UI si está visible/habilitado */
export async function tryPublishFromModuleUI(page: Page): Promise<'clicked' | 'disabled' | 'hidden'> {
  const btn = page.getByRole('button', { name: /Publicar Resumen Ejecutivo|Publicar/i }).first();
  if (!(await btn.isVisible({ timeout: 3_000 }).catch(() => false))) return 'hidden';
  if (!(await btn.isEnabled().catch(() => false))) return 'disabled';
  await btn.click();
  await page.waitForTimeout(800);
  const dialog = page.locator('[role="dialog"], [role="alertdialog"]');
  if (await dialog.isVisible({ timeout: 4_000 }).catch(() => false)) {
    const confirm = dialog.getByRole('button', { name: /Confirmar|Publicar|Sí/i }).first();
    if (await confirm.isVisible().catch(() => false)) await confirm.click();
    await page.waitForTimeout(2_000);
  }
  return 'clicked';
}
