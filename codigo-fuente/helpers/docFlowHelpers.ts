import { type Page, expect } from '@playwright/test';

export const DOC_FLOW = {
  inbox: '/esgsi/doc-flow/inbox/',
  configuration: '/esgsi/doc-flow/configuration/',
} as const;

/** Selecciona fecha límite en el configurador de flujo */
export async function selectFlowDeadline(page: Page): Promise<void> {
  const dateBtn = page.locator('button').filter({ hasText: /Seleccionar fecha|\d{2}\/\d{2}\/\d{4}/ }).first();
  await dateBtn.waitFor({ state: 'visible', timeout: 10_000 });
  const label = (await dateBtn.textContent())?.trim() ?? '';
  if (/Seleccionar fecha/i.test(label)) {
    await dateBtn.click();
    await page.waitForTimeout(400);
    const dayBtn = page.locator('[role="gridcell"] button:not([disabled])').last();
    await dayBtn.waitFor({ state: 'visible', timeout: 5_000 });
    await dayBtn.click();
    await page.waitForTimeout(600);
    if (await page.locator('[role="gridcell"]').first().isVisible().catch(() => false)) {
      await page.keyboard.press('Escape');
    }
  }
}

/** Busca y selecciona un aprobador por texto en la tabla paginada */
export async function selectApproverInTable(page: Page, namePattern: RegExp): Promise<boolean> {
  const searchTerm = namePattern.source.split('|')[0].replace(/\\i|\\/g, '').replace(/[^a-z0-9@.+_-]/gi, '');
  const search = page.getByPlaceholder(/Buscar/i).first();
  if (searchTerm && (await search.isVisible({ timeout: 2_000 }).catch(() => false))) {
    await search.fill(searchTerm);
    await page.waitForTimeout(900);
  }

  for (let pageNum = 0; pageNum < 6; pageNum++) {
    const row = page.locator('table tbody tr').filter({ hasText: namePattern }).first();
    if (await row.isVisible({ timeout: 2_000 }).catch(() => false)) {
      await row.click();
      await page.waitForTimeout(500);
      return true;
    }
    const next = page.getByRole('button', { name: /^SIGUIENTE$/i });
    if (!(await next.isEnabled().catch(() => false))) break;
    await next.click();
    await page.waitForTimeout(600);
  }
  return false;
}

export type ApproverPattern = RegExp | RegExp[];

/** Configura flujo: fecha + aprobador(es) + Guardar y Enviar */
export async function configureAndSendFlow(
  page: Page,
  approverPatterns: ApproverPattern[],
): Promise<void> {
  await expect(page).toHaveURL(/doc-flow\/configuration/, { timeout: 15_000 });
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1_000);

  await selectFlowDeadline(page);

  let bodyBefore = await page.locator('body').innerText();
  for (const item of approverPatterns) {
    const candidates = Array.isArray(item) ? item : [item];
    let selected = false;
    for (const pattern of candidates) {
      if (pattern.test(bodyBefore) && /FLUJO DE APROBACIÓN/i.test(bodyBefore)) {
        selected = true;
        break;
      }
      if (await selectApproverInTable(page, pattern)) {
        selected = true;
        bodyBefore = await page.locator('body').innerText();
        break;
      }
    }
    if (!selected) {
      throw new Error(`No se encontró aprobador .env entre ${candidates.map(String).join(' | ')}`);
    }
  }

  const body = await page.locator('body').innerText();
  const steps = Number(body.match(/PASOS CONFIGURADOS[\s\S]*?(\d+)/i)?.[1] ?? '0');
  expect(steps, 'Debe haber al menos 1 paso en el flujo').toBeGreaterThan(0);

  const sendBtn = page.getByRole('button', { name: /Guardar y Enviar/i });
  await expect(sendBtn).toBeEnabled({ timeout: 8_000 });
  await sendBtn.click();

  const confirmDlg = page.getByRole('alertdialog').filter({ hasText: /Confirmas guardar y enviar/i });
  if (await confirmDlg.isVisible({ timeout: 5_000 }).catch(() => false)) {
    await confirmDlg.getByRole('button', { name: /^Confirmar$/i }).click();
  }

  await page.waitForURL(/executive-summary|doc-flow\/inbox|context-scope/, { timeout: 25_000 }).catch(() => {});
  await page.waitForLoadState('networkidle').catch(() => {});
}

/** Abre ítem del inbox que coincida con el filtro (con búsqueda y reintentos) */
export async function openInboxItem(
  page: Page,
  filter: RegExp,
  searchHint?: string,
): Promise<boolean> {
  const searchTerm =
    searchHint ??
    (filter.source.match(/foda/i) ? 'FODA' : filter.source.match(/pestel/i) ? 'PESTEL' : filter.source.match(/kpi/i) ? 'KPI' : 'Resumen');

  for (let attempt = 0; attempt < 4; attempt++) {
    await page.goto(DOC_FLOW.inbox);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1_500);

    const search = page.getByPlaceholder(/Buscar por título|Buscar/i).first();
    if (await search.isVisible({ timeout: 2_000 }).catch(() => false)) {
      await search.fill(searchTerm);
      await page.waitForTimeout(1_000);
    }

    const row = page.locator('table tbody tr').filter({ hasText: filter }).first();
    if (await row.isVisible({ timeout: 5_000 }).catch(() => false)) {
      const actionBtn = row.locator('button').filter({ hasText: /Revisar|Publicar|Ver|Abrir|Editar/i }).first();
      if (await actionBtn.isVisible({ timeout: 3_000 }).catch(() => false)) {
        await actionBtn.click();
      } else {
        await row.click();
      }
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1_500);
      return true;
    }
    await page.waitForTimeout(2_000);
  }
  return false;
}

async function confirmDialog(page: Page): Promise<void> {
  const dialog = page.locator('[role="dialog"], [role="alertdialog"]');
  if (await dialog.isVisible({ timeout: 4_000 }).catch(() => false)) {
    const ok = dialog.locator('button').filter({ hasText: /Confirmar|Aceptar|Sí|Aprobar|Enviar|Devolver/i }).last();
    if (await ok.isVisible().catch(() => false)) await ok.click();
    await page.waitForTimeout(1_500);
  }
}

/** Aprueba o devuelve desde bandeja o vista de detalle */
export async function actOnDocument(
  page: Page,
  action: 'approve' | 'reject',
  comment: string,
): Promise<void> {
  const pattern = action === 'approve'
    ? /Aprobar|Publicar|Aceptar/i
    : /Devolver|Rechazar/i;

  let btn = page.locator('main button').filter({ hasText: pattern }).first();
  if (!(await btn.isVisible({ timeout: 3_000 }).catch(() => false))) {
    btn = page.locator('button').filter({ hasText: pattern }).first();
  }
  await expect(btn).toBeVisible({ timeout: 10_000 });
  await btn.click();

  const dialog = page.locator('[role="dialog"], [role="alertdialog"]');
  if (await dialog.isVisible({ timeout: 4_000 }).catch(() => false)) {
    const textarea = dialog.locator('textarea').first();
    if (await textarea.isVisible({ timeout: 2_000 }).catch(() => false)) {
      await textarea.fill(comment);
    }
    await confirmDialog(page);
  }
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2_000);
}

/** Proceso completo en inbox: abrir + acción */
export async function inboxAction(
  page: Page,
  itemFilter: RegExp,
  action: 'approve' | 'reject',
  comment: string,
): Promise<void> {
  const found = await openInboxItem(page, itemFilter);
  expect(found, `Ítem ${itemFilter} no encontrado en bandeja`).toBe(true);
  await actOnDocument(page, action, comment);
}
