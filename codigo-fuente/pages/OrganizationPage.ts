import { type Page, type Locator } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * OrganizationPage — Gobierno del SGSI / Organización
 * Ruta: /esgsi/governance/company/
 */
export class OrganizationPage extends BasePage {
  readonly url = '/esgsi/governance/company/';

  readonly editBtn: Locator;
  readonly saveBtn: Locator;
  readonly cancelBtn: Locator;
  readonly editableInputs: Locator;
  /** Todos los campos del formulario, editables o no */
  readonly formFields: Locator;

  constructor(page: Page) {
    super(page);
    this.editBtn = page.locator('main button', { hasText: 'Editar' });
    this.saveBtn = page.locator('main button', { hasText: 'Guardar' });
    this.cancelBtn = page.locator('main button', { hasText: 'Cancelar' });
    this.formFields = page.locator('main input, main textarea');
    this.editableInputs = page.locator('main input:not([disabled]), main textarea:not([disabled])');
  }

  async goto(): Promise<void> {
    await this.page.goto(this.url);
    await this.waitForLoad();
  }

  async enterEditMode(): Promise<void> {
    await this.editBtn.click();
    await this.saveBtn.waitFor({ state: 'visible', timeout: 10_000 });
  }

  /** Actualiza el primer campo editable y guarda (UPDATE). */
  async updateFirstFieldAndSave(): Promise<void> {
    await this.enterEditMode();
    const field = this.editableInputs.first();
    await field.waitFor({ state: 'visible', timeout: 8_000 });
    const current = await field.inputValue();
    await field.fill(current.trim() || 'MERY CORP TEST');
    await this.saveBtn.click();
    await this.editBtn.waitFor({ state: 'visible', timeout: 10_000 });
  }
}
