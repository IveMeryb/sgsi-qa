import { type Page, type Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { configureAndSendFlow } from '../helpers/docFlowHelpers';

export type ExecutiveSummaryMode = 'editable' | 'in_review' | 'returned' | 'finalized';

export class ExecutiveSummaryPage extends BasePage {
  readonly url = '/esgsi/context-scope/executive-summary/';

  readonly textarea: Locator;
  readonly saveBtn: Locator;
  readonly sendReviewBtn: Locator;
  readonly newVersionBtn: Locator;
  readonly returnedBanner: Locator;

  constructor(page: Page) {
    super(page);
    this.textarea = page.locator('textarea').first();
    this.saveBtn = page.getByRole('button', { name: 'Guardar' });
    this.sendReviewBtn = page.getByRole('button', { name: /Enviar a Revisi/i });
    this.newVersionBtn = page.getByRole('button', { name: 'Nueva Versión' });
    this.returnedBanner = page.locator('main').filter({ hasText: /DEVUELTO|Devuelto|devuelto/i });
  }

  async goto(): Promise<void> {
    await this.page.goto(this.url);
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(1_000);
  }

  async getStatus(): Promise<string> {
    const main = await this.page.locator('main').innerText();
    return main.match(/ESTADO\s*\n([^\n]+)/i)?.[1]?.trim() ?? '';
  }

  /** Garantiza contexto usable: editable, devuelto, en revisión o nueva versión */
  async ensureWorkingVersion(): Promise<ExecutiveSummaryMode> {
    await this.goto();
    const main = await this.page.locator('main').innerText();
    const status = await this.getStatus();

    if (/DEVUELTO|Devuelto/i.test(main)) return 'returned';
    if (await this.textarea.isEnabled().catch(() => false)) return 'editable';
    if (/Revisión|Aprobación|Pendiente|Enviado/i.test(`${status} ${main}`)) return 'in_review';

    if (/Finalizado|Vigente|Publicado|Completado/i.test(`${status} ${main}`)) {
      await this.newVersionBtn.click();
      const dialog = this.page.locator('[role="dialog"]');
      await dialog.waitFor({ state: 'visible', timeout: 8_000 });
      await dialog.getByRole('button', { name: /Crear Nueva Versión/i }).click();
      await this.page.waitForLoadState('networkidle');
      await this.page.waitForTimeout(3_000);
      await expect(this.textarea).toBeEnabled({ timeout: 15_000 });
      return 'editable';
    }

    return 'in_review';
  }

  /** @deprecated use ensureWorkingVersion */
  async ensureEditableVersion(): Promise<void> {
    const mode = await this.ensureWorkingVersion();
    if (mode === 'finalized') {
      await expect(this.textarea).toBeEnabled({ timeout: 15_000 });
    }
  }

  async editAndSave(content: string): Promise<void> {
    await this.textarea.fill(content);
    await expect(this.saveBtn).toBeEnabled({ timeout: 5_000 });
    await this.saveBtn.click();
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(2_000);
  }

  /** Enviar a revisión → configurar revisores → configurar flujo */
  async sendToApprovalFlow(approverPatterns: RegExp[]): Promise<void> {
    await expect(this.sendReviewBtn).toBeEnabled({ timeout: 8_000 });
    await this.sendReviewBtn.click();
    await this.page.waitForTimeout(800);

    const configureBtn = this.page.getByRole('button', { name: /Sí, configurar revisores/i });
    if (await configureBtn.isVisible({ timeout: 4_000 }).catch(() => false)) {
      await configureBtn.click();
    }

    await configureAndSendFlow(this.page, approverPatterns);
  }

  async expectReturnedState(): Promise<void> {
    await this.goto();
    const main = await this.page.locator('main').innerText();
    expect(/DEVUELTO|Devuelto|devuelto/i.test(main)).toBe(true);
  }

  async expectInReviewOrApproval(): Promise<void> {
    await this.goto();
    const status = await this.getStatus();
    expect(/En Revisión|En Aprobación|Revisión|Aprobación/i.test(status)).toBe(true);
  }

  async expectPublishedOrFinalized(): Promise<void> {
    await this.goto();
    const main = await this.page.locator('main').innerText();
    expect(/Finalizado|Vigente|Publicado|Completado/i.test(main)).toBe(true);
  }

  /** Abre una versión desde la tabla de historial (ej. "v1") */
  async viewVersion(versionLabel: string): Promise<void> {
    await this.goto();
    const row = this.page.locator('table tbody tr').filter({ hasText: new RegExp(`^${versionLabel}\\b`, 'i') }).first();
    await expect(row).toBeVisible({ timeout: 8_000 });
    await row.getByRole('button', { name: /Ver/i }).click();
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(1_500);
  }

  /**
   * Detecta estado contradictorio reportado en QA:
   * versión "Completada/Vigente/Finalizada" + badge/mensaje DEVUELTO simultáneamente.
   */
  async detectFinalizedWithReturnBadge(): Promise<{
    inconsistent: boolean;
    status: string;
    version: string;
    hasFinalized: boolean;
    hasReturnBadge: boolean;
  }> {
    const main = await this.page.locator('main').innerText();
    const status = main.match(/ESTADO\s*\n([^\n]+)/i)?.[1]?.trim() ?? '';
    const version = main.match(/VERSIÓN\s*\n(v\d+)/i)?.[1]?.trim() ?? '';
    const hasFinalized =
      /Finalizado|Vigente|Publicado|Completado/i.test(`${status} ${main}`) ||
      /Resumen Ejecutivo Completado/i.test(main);
    const hasReturnBadge = /DEVUELTO|Devuelto por|devoluci[oó]n/i.test(main);
    return {
      inconsistent: hasFinalized && hasReturnBadge,
      status,
      version,
      hasFinalized,
      hasReturnBadge,
    };
  }
}
