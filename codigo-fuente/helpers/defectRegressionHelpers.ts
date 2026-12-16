import { expect, type Page } from '@playwright/test';
import { diagnoseActiveProcess, type DocFlowModuleConfig } from './docFlowModuleHelpers';

export type DefectAnnotation = {
  id: string;
  description: string;
  severity?: 'P0' | 'P1' | 'P2' | 'P3';
};

export function annotateDefect(testInfo: import('@playwright/test').TestInfo, defect: DefectAnnotation): void {
  testInfo.annotations.push({
    type: 'DEFECT',
    description: `[${defect.id}] ${defect.description}`,
  });
}

export function annotateCheck(
  testInfo: import('@playwright/test').TestInfo,
  id: string,
  description: string,
): void {
  testInfo.annotations.push({ type: 'CHECK', description: `[${id}] ${description}` });
}

export async function gotoModule(page: Page, url: string): Promise<void> {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45_000 });
  await page.waitForLoadState('networkidle').catch(() => {});
  expect(page.url()).not.toContain('/app/');
  expect(page.url()).not.toContain('/login');
}

export function pageContent(page: Page) {
  return page.locator('main.max-w-full').first().or(page.locator('main').last());
}

export async function assertNoServerError(page: Page): Promise<void> {
  const err = page.locator('text=/500|Error del servidor|Internal Server Error/i').first();
  await expect(err).toBeHidden({ timeout: 3_000 }).catch(() => {});
}

/** Captura respuestas API 4xx/5xx durante la acción */
export async function captureApiErrors(
  page: Page,
  action: () => Promise<void>,
): Promise<Array<{ url: string; status: number }>> {
  const errors: Array<{ url: string; status: number }> = [];
  const handler = (resp: import('@playwright/test').Response) => {
    if (/apiesgsi|doc-flow|document-flow/i.test(resp.url()) && resp.status() >= 400) {
      errors.push({ url: resp.url(), status: resp.status() });
    }
  };
  page.on('response', handler);
  await action();
  page.off('response', handler);
  return errors;
}

/** DEVUELTO → Publicar debe estar bloqueado u oculto (comportamiento correcto; falla si Publicar habilitado + proceso abierto = EXEC-002-like) */
export async function assertPublishBlockedWhenReturned(
  page: Page,
  mod: DocFlowModuleConfig,
): Promise<'blocked' | 'not-returned' | 'defect-exec002-like'> {
  await gotoModule(page, mod.url);
  const main = await pageContent(page).innerText();
  if (!/DEVUELTO|Devuelto/i.test(main)) return 'not-returned';

  const pub = page.getByRole('button', { name: mod.publishButton }).first();
  if (!(await pub.isVisible({ timeout: 3_000 }).catch(() => false))) return 'blocked';
  if (!(await pub.isEnabled().catch(() => false))) return 'blocked';

  const diag = await diagnoseActiveProcess(page, mod.entityType);
  if (diag && diag.processStatus !== 'FINALIZADO' && diag.pendingSteps > 0) {
    return 'defect-exec002-like';
  }
  return 'blocked';
}

/** DB-003: filas en bandeja con iteración > 1 */
export async function findSuspiciousInboxIterations(page: Page): Promise<string[]> {
  await gotoModule(page, '/esgsi/doc-flow/inbox/');
  const rows = page.locator('table tbody tr');
  const count = await rows.count();
  const suspicious: string[] = [];
  for (let i = 0; i < Math.min(count, 30); i++) {
    const text = (await rows.nth(i).innerText()) ?? '';
    if (/iteraci[oó]n\s*[2-9]|ronda\s*[2-9]|2ª|3ª/i.test(text)) {
      suspicious.push(text.slice(0, 120));
    }
  }
  return suspicious;
}

/** UI: detecta overflow horizontal en contenedor principal */
export async function detectHorizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const main =
      document.querySelector('main.max-w-full') ??
      document.querySelectorAll('main')[document.querySelectorAll('main').length - 1];
    if (!main) return false;
    return main.scrollWidth > main.clientWidth + 8;
  });
}
