import { type Page, expect } from '@playwright/test';
import { configureAndSendFlow, openInboxItem, actOnDocument, type ApproverPattern } from './docFlowHelpers';
import { ExecutiveSummaryPage } from '../pages/ExecutiveSummaryPage';
import { authedGet, authedPost } from './apiAuth';

export type DocFlowModuleConfig = {
  name: string;
  url: string;
  entityType: string;
  inboxFilter: RegExp;
  inboxSearchHint?: string;
  publishButton: RegExp;
  /** Si true, requiere editar contenido antes del envío (Resumen Ejecutivo) */
  requiresContentEdit?: boolean;
  /** Snapshots: botón distinto a "Enviar a Revisión" */
  isSnapshot?: boolean;
  /** Patrón custom del botón de envío al flujo */
  sendTriggerPattern?: RegExp;
};

/** Usuarios .env — no agregar personas externas */
export const ENV_APPROVERS = {
  admin: /admin/i,
  reviewer: /revisor/i,
  approver: /controlador/i,
} as const;

export type ProcessRow = {
  id: string;
  entity_id: string;
  status: string;
  current_iteration: number;
};

export type ModuleFlowDiag = {
  entityId: string;
  processId: string;
  processStatus: string;
  currentIteration: number;
  pendingSteps: number;
  approvedSteps: number;
  uiPublish: 'clicked' | 'disabled' | 'hidden';
  inconsistentActiveNotFinalized: boolean;
};

export async function getProcesses(page: Page, entityType: string): Promise<ProcessRow[]> {
  const res = await authedGet(page, `/apiesgsi/document-flow/process/entity/${entityType}`);
  expect(res.ok(), `GET process/entity/${entityType} → ${res.status()}: ${await res.text().catch(() => '')}`).toBeTruthy();
  return (await res.json())?.data ?? [];
}

export async function getProcessSteps(page: Page, processId: string) {
  const res = await authedGet(page, `/apiesgsi/document-flow/process/${processId}/steps`);
  if (!res.ok()) return [];
  return (await res.json())?.data ?? [];
}

export async function diagnoseActiveProcess(page: Page, entityType: string): Promise<ModuleFlowDiag | null> {
  const processes = await getProcesses(page, entityType);
  const active = processes.find((p) => p.status !== 'FINALIZADO' && p.status !== 'CANCELADO');
  if (!active) return null;

  const steps = await getProcessSteps(page, active.id);
  const iter = active.current_iteration ?? 1;
  const current = steps.filter((s: { iteration?: number }) => (s.iteration ?? iter) === iter);
  const pending = current.filter((s: { status?: string }) => s.status === 'PENDIENTE').length;
  const approved = current.filter((s: { status?: string }) => s.status === 'APROBADO').length;

  return {
    entityId: active.entity_id,
    processId: active.id,
    processStatus: active.status,
    currentIteration: iter,
    pendingSteps: pending,
    approvedSteps: approved,
    uiPublish: 'hidden',
    inconsistentActiveNotFinalized: false,
  };
}

export async function ensureEditableVersion(page: Page, mod?: DocFlowModuleConfig): Promise<boolean> {
  const sendBtn = mod ? flowSendButton(page, mod) : page.getByRole('button', { name: /Enviar a Revisi/i });
  if (await sendBtn.isEnabled({ timeout: 3_000 }).catch(() => false)) return true;

  const nuevaBtn = page.getByRole('button', { name: /Nueva Versi/i }).first();
  if (!(await nuevaBtn.isEnabled({ timeout: 3_000 }).catch(() => false))) return false;

  await nuevaBtn.click();
  await page.waitForTimeout(800);
  const dlg = page.locator('[role="dialog"], [role="alertdialog"]');
  if (await dlg.isVisible({ timeout: 5_000 }).catch(() => false)) {
    const confirm = dlg.getByRole('button', { name: /Crear Nueva Versi|Confirmar|Sí/i }).first();
    if (await confirm.isVisible().catch(() => false)) await confirm.click();
    await page.waitForTimeout(2_000);
  }
  return sendBtn.isEnabled({ timeout: 10_000 }).catch(() => false);
}

function flowSendButton(page: Page, mod: DocFlowModuleConfig) {
  if (mod.sendTriggerPattern) {
    return page.getByRole('button', { name: mod.sendTriggerPattern }).first();
  }
  if (mod.isSnapshot) {
    return page
      .getByRole('button', {
        name: /Enviar a Revisi|Generar snapshot|Enviar.*aprobaci|Capturar snapshot|Nueva versi/i,
      })
      .first();
  }
  return page.getByRole('button', { name: /Enviar a Revisi/i });
}

/** Paso 2: approver → reviewer → admin (solo cuentas .env) */
export const ENV_STEP2_CANDIDATES = [
  ENV_APPROVERS.approver,
  ENV_APPROVERS.reviewer,
  ENV_APPROVERS.admin,
] as const;

export async function sendModuleToReview(
  page: Page,
  mod: DocFlowModuleConfig,
  approverPatterns: ApproverPattern[] = [ENV_APPROVERS.admin, [...ENV_STEP2_CANDIDATES]],
  contentStamp?: string,
  options?: { forceResend?: boolean },
): Promise<'sent' | 'in_flow' | 'blocked'> {
  if (mod.requiresContentEdit) {
    const es = new ExecutiveSummaryPage(page);
    const mode = await es.ensureWorkingVersion();
    if (mode === 'in_review' && !options?.forceResend) return 'in_flow';
    if (mode !== 'editable' && mode !== 'returned' && mode !== 'in_review') return 'blocked';

    const stamp = contentStamp ?? String(Date.now());
    if (mode === 'editable' || mode === 'returned') {
      await es.editAndSave(`[QA-LIFECYCLE ${stamp}] ${mod.name} — regresión E2E.`);
    }
    await expect(es.sendReviewBtn).toBeEnabled({ timeout: 8_000 });
    await es.sendReviewBtn.click();
    await page.waitForTimeout(800);
    const configureBtn = page.getByRole('button', { name: /Sí, configurar revisores/i });
    if (await configureBtn.isVisible({ timeout: 4_000 }).catch(() => false)) {
      await configureBtn.click();
    }
    await configureAndSendFlow(page, approverPatterns);
    return 'sent';
  }

  await page.goto(mod.url);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1_000);

  const activeBefore = await diagnoseActiveProcess(page, mod.entityType);
  const sendBtn = flowSendButton(page, mod);
  const canSend = await sendBtn.isEnabled({ timeout: 3_000 }).catch(() => false);

  if (activeBefore && /EN_APROBACION|EN_CONFIGURACION|PENDIENTE_PUBLICAR/i.test(activeBefore.processStatus)) {
    if (!options?.forceResend || !canSend) {
      console.log(`[${mod.name}] Ya en flujo (${activeBefore.processStatus}) — omitir envío`);
      return 'in_flow';
    }
  }

  if (activeBefore?.processStatus === 'DEVUELTO' && !canSend && !options?.forceResend) {
    console.log(`[${mod.name}] DEVUELTO sin reenvío habilitado — omitir`);
    return 'in_flow';
  }

  const editable = canSend || (await ensureEditableVersion(page, mod));
  if (!editable && !canSend) {
    console.log(`[${mod.name}] Sin versión editable ni envío habilitado — omitir`);
    return 'blocked';
  }

  await expect(sendBtn).toBeEnabled({ timeout: 10_000 });
  await sendBtn.click();
  await page.waitForTimeout(800);

  const configureBtn = page.getByRole('button', { name: /Sí, configurar revisores/i });
  if (await configureBtn.isVisible({ timeout: 4_000 }).catch(() => false)) {
    await configureBtn.click();
  }

  await configureAndSendFlow(page, approverPatterns);
  return 'sent';
}

export async function tryPublishFromModule(page: Page, publishPattern: RegExp): Promise<'clicked' | 'disabled' | 'hidden'> {
  const btn = page.getByRole('button', { name: publishPattern }).first();
  if (!(await btn.isVisible({ timeout: 3_000 }).catch(() => false))) return 'hidden';
  if (!(await btn.isEnabled().catch(() => false))) return 'disabled';
  await btn.click();
  await page.waitForTimeout(800);
  const dialog = page.locator('[role="dialog"], [role="alertdialog"]');
  if (await dialog.isVisible({ timeout: 4_000 }).catch(() => false)) {
    const ok = dialog.getByRole('button', { name: /Confirmar|Publicar|Sí/i }).first();
    if (await ok.isVisible().catch(() => false)) await ok.click();
    await page.waitForTimeout(2_000);
  }
  return 'clicked';
}

export async function inboxAct(
  page: Page,
  mod: DocFlowModuleConfig,
  action: 'approve' | 'reject',
  comment: string,
) {
  const found = await openInboxItem(page, mod.inboxFilter, mod.inboxSearchHint);
  expect(found, `Sin ítem en bandeja para ${mod.name}`).toBe(true);
  await actOnDocument(page, action, comment);
}

export async function reassignStep(page: Page, stepId: string, userId: string): Promise<void> {
  const res = await authedPost(page, `/apiesgsi/document-flow/steps/${stepId}/reassign`, { user_id: userId });
  expect(res.ok(), `POST steps/${stepId}/reassign → ${res.status()}: ${await res.text().catch(() => '')}`).toBeTruthy();
  const body = await res.json();
  expect(body?.success, `Reassign falló: ${JSON.stringify(body)}`).toBe(true);
}

/** Si el revisor no ve bandeja (DB-005), reasigna paso pendiente al admin (paso 1) */
export async function ensurePendingStepOnAdmin(page: Page, processId: string): Promise<boolean> {
  const steps = await getProcessSteps(page, processId);
  const pending = steps.find((s: { status?: string }) => s.status === 'PENDIENTE');
  const step1 = steps.find((s: { step_order?: number }) => s.step_order === 1);
  if (!pending || !step1?.user_id) return false;
  if (pending.user_id === step1.user_id) return true;
  await reassignStep(page, pending.id, step1.user_id);
  return true;
}

export const FODA_MODULE: DocFlowModuleConfig = {
  name: 'FODA',
  url: '/esgsi/context-scope/foda/',
  entityType: 'FODA',
  inboxFilter: /Análisis FODA|FODA|foda/i,
  inboxSearchHint: 'FODA',
  publishButton: /Publicar/i,
};

export const PESTEL_MODULE: DocFlowModuleConfig = {
  name: 'PESTEL',
  url: '/esgsi/context-scope/pestel/',
  entityType: 'PESTEL',
  inboxFilter: /pestel|PESTEL|QA-PESTEL-EXEC002/i,
  inboxSearchHint: 'PESTEL',
  publishButton: /Publicar/i,
};

export async function detectExecState002Exact(
  page: Page,
  mod: DocFlowModuleConfig,
): Promise<{ exact: boolean; active: ModuleFlowDiag | null; publishBlocked: boolean }> {
  const active = await diagnoseActiveProcess(page, mod.entityType);
  if (!active) return { exact: false, active: null, publishBlocked: true };

  const pub = await tryPublishFromModule(page, mod.publishButton);
  const publishBlocked = pub === 'hidden' || pub === 'disabled';

  // EXEC-STATE-002: misma entidad is_complete + proceso no FINALIZADO + Publicar habilitado.
  // Vigente en historial (versión anterior) mientras v2 está DEVUELTO → NO es defecto.
  const exact =
    active.processStatus !== 'FINALIZADO' &&
    active.pendingSteps > 0 &&
    !publishBlocked;

  return { exact, active, publishBlocked };
}

export const KPI_MODULE: DocFlowModuleConfig = {
  name: 'KPI',
  url: '/esgsi/context-scope/kpi/',
  entityType: 'KPI',
  inboxFilter: /KPI|kpi|Indicador/i,
  inboxSearchHint: 'KPI',
  publishButton: /Publicar/i,
};

export const EXEC_MODULE: DocFlowModuleConfig = {
  name: 'Resumen Ejecutivo',
  url: '/esgsi/context-scope/executive-summary/',
  entityType: 'EXECUTIVE_SUMMARY',
  inboxFilter: /resumen ejecutivo|executive summary|EXECUTIVE|Resumen/i,
  inboxSearchHint: 'Resumen',
  publishButton: /Publicar/i,
  requiresContentEdit: true,
};

export const OBJ_MODULE: DocFlowModuleConfig = {
  name: 'Objetivos Estratégicos',
  url: '/esgsi/context-scope/strategic-objectives/',
  entityType: 'STRATEGIC_OBJECTIVE',
  inboxFilter: /Objetivo|objetivo|STRATEGIC|estratégico/i,
  inboxSearchHint: 'Objetivo',
  publishButton: /Publicar/i,
};

export const STK_MODULE: DocFlowModuleConfig = {
  name: 'Partes Interesadas',
  url: '/esgsi/context-scope/stakeholders/',
  entityType: 'STAKEHOLDER',
  inboxFilter: /Partes|interesadas|stakeholder|STAKEHOLDER/i,
  inboxSearchHint: 'Partes',
  publishButton: /Publicar/i,
};

export const COM_MODULE: DocFlowModuleConfig = {
  name: 'Matriz Comunicaciones',
  url: '/esgsi/context-scope/communications-matrix/',
  entityType: 'COMMUNICATIONS_MATRIX',
  inboxFilter: /Comunicacion|comunicaciones|COMMUNICATIONS/i,
  inboxSearchHint: 'Comunicacion',
  publishButton: /Publicar/i,
};

export const SCOPE_MODULE: DocFlowModuleConfig = {
  name: 'Alcance SGSI',
  url: '/esgsi/wizard/context/scope/',
  entityType: 'SCOPE',
  inboxFilter: /Alcance|alcance|SCOPE/i,
  inboxSearchHint: 'Alcance',
  publishButton: /Publicar/i,
};

export const SOA_MODULE: DocFlowModuleConfig = {
  name: 'SOA',
  url: '/esgsi/soa-controls/',
  entityType: 'SOA',
  inboxFilter: /SOA|soa|Declaraci/i,
  inboxSearchHint: 'SOA',
  publishButton: /Publicar/i,
};

export const SOA_DECLARATION_MODULE: DocFlowModuleConfig = {
  name: 'Declaración de aplicabilidad (SOA)',
  url: '/esgsi/soa-controls/applicability-statement/',
  entityType: 'SOA',
  inboxFilter: /SOA|Declaraci|aplicabilidad/i,
  inboxSearchHint: 'SOA',
  publishButton: /Publicar/i,
};

export const MONITORING_MODULE: DocFlowModuleConfig = {
  name: 'Seguimiento y resultados',
  url: '/esgsi/context-scope/monitoring-results/',
  entityType: 'MONITORING_RESULTS',
  inboxFilter: /Seguimiento|monitoring|resultado/i,
  inboxSearchHint: 'Seguimiento',
  publishButton: /Publicar/i,
  isSnapshot: true,
};

export const RISK_MATRIX_MODULE: DocFlowModuleConfig = {
  name: 'Matriz de riesgos',
  url: '/esgsi/risk-management/risk-matrix/',
  entityType: 'RISK_MATRIX',
  inboxFilter: /Matriz|riesgo|RISK_MATRIX/i,
  inboxSearchHint: 'Matriz',
  publishButton: /Publicar/i,
  isSnapshot: true,
};

export const ASSET_INVENTORY_MODULE: DocFlowModuleConfig = {
  name: 'Inventario de activos',
  url: '/esgsi/asset-inventory/',
  entityType: 'ASSET_INVENTORY',
  inboxFilter: /Inventario|activo|ASSET/i,
  inboxSearchHint: 'Inventario',
  publishButton: /Publicar/i,
  isSnapshot: true,
};

export const RESOURCE_REVIEW_MODULE: DocFlowModuleConfig = {
  name: 'Revisión de recursos',
  url: '/esgsi/planning-resources/resource-review/',
  entityType: 'RESOURCE_REVIEW',
  inboxFilter: /Revisi[oó]n|recursos|RESOURCE/i,
  inboxSearchHint: 'Revisión',
  publishButton: /Publicar/i,
  isSnapshot: true,
};

export const TRAINING_MODULE: DocFlowModuleConfig = {
  name: 'Capacitación',
  url: '/esgsi/planning-resources/training/',
  entityType: 'TRAINING',
  inboxFilter: /Capacitaci|training|TRAINING/i,
  inboxSearchHint: 'Capacitación',
  publishButton: /Publicar/i,
  sendTriggerPattern: /Enviar a Revisi|Nueva versi|Enviar.*aprobaci/i,
};

export const COM_LOG_MODULE: DocFlowModuleConfig = {
  name: 'Matriz / Registro de Comunicaciones',
  url: '/esgsi/governance/sgsi-communications-log/',
  entityType: 'COMMUNICATIONS_LOG',
  inboxFilter: /Comunicacion|comunicaciones|registro/i,
  inboxSearchHint: 'Comunicacion',
  publishButton: /Publicar/i,
};

export const ALCANCE_CONTEXTO_MODULE: DocFlowModuleConfig = {
  name: 'Alcance SGSI (contexto)',
  url: '/esgsi/context-scope/scope/',
  entityType: 'SCOPE',
  inboxFilter: /Alcance|alcance|SCOPE/i,
  inboxSearchHint: 'Alcance',
  publishButton: /Publicar/i,
};

/** Módulos doc_flow con flujo E2E completo (enviar → aprobar → devolver → reenviar → publicar) */
export const DOC_FLOW_E2E_MODULES: DocFlowModuleConfig[] = [
  FODA_MODULE,
  PESTEL_MODULE,
  KPI_MODULE,
  EXEC_MODULE,
  OBJ_MODULE,
  STK_MODULE,
  COM_MODULE,
  SCOPE_MODULE,
  SOA_MODULE,
  SOA_DECLARATION_MODULE,
  MONITORING_MODULE,
  RISK_MATRIX_MODULE,
  ASSET_INVENTORY_MODULE,
  RESOURCE_REVIEW_MODULE,
  TRAINING_MODULE,
  COM_LOG_MODULE,
];
