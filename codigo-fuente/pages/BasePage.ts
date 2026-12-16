import { type Page, type Locator, expect } from '@playwright/test';

/**
 * BasePage — Clase base para todos los Page Objects.
 * Contiene selectores y métodos comunes a todas las páginas de SGSI.
 */
export class BasePage {
  readonly page: Page;

  // ── Elementos globales ─────────────────────────────────────────────
  readonly navBar: Locator;
  readonly userMenu: Locator;
  readonly loadingSpinner: Locator;
  readonly toastSuccess: Locator;
  readonly toastError: Locator;
  readonly modalDialog: Locator;
  readonly modalConfirmButton: Locator;
  readonly modalCancelButton: Locator;
  readonly pageTitle: Locator;

  constructor(page: Page) {
    this.page = page;

    this.navBar = page.getByRole('navigation');
    this.userMenu = page.getByTestId('user-menu').or(page.getByRole('button', { name: /perfil|usuario|account/i }));
    // Excluye barras de progreso de contenido (ej. SOA "Progreso de la evaluacion SOA")
    this.loadingSpinner = page
      .getByTestId('loading-spinner')
      .or(page.locator('[role="progressbar"]:not([aria-label*="SOA"]):not([aria-label*="soa"])'));
    this.toastSuccess = page.getByRole('alert').filter({ hasText: /exitoso|guardado|creado|actualizado/i });
    this.toastError = page.getByRole('alert').filter({ hasText: /error|falló|inválido/i });
    this.modalDialog = page.getByRole('dialog');
    this.modalConfirmButton = page.getByRole('dialog').getByRole('button', { name: /confirmar|aceptar|guardar|sí/i });
    this.modalCancelButton = page.getByRole('dialog').getByRole('button', { name: /cancelar|cerrar|no/i });
    this.pageTitle = page.getByRole('heading', { level: 1 });
  }

  // Puede ser sobreescrito por subclases con ruta específica
  async goto(): Promise<void> {
    throw new Error(`goto() no implementado en ${this.constructor.name}. Usa el método de navegación específico.`);
  }

  async waitForLoad(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
    await expect(this.loadingSpinner).toBeHidden({ timeout: 15_000 });
  }

  async expectSuccessToast(): Promise<void> {
    await expect(this.toastSuccess).toBeVisible({ timeout: 8_000 });
  }

  async expectErrorToast(): Promise<void> {
    await expect(this.toastError).toBeVisible({ timeout: 8_000 });
  }

  async confirmModal(): Promise<void> {
    await expect(this.modalDialog).toBeVisible();
    await this.modalConfirmButton.click();
    await expect(this.modalDialog).toBeHidden();
  }

  async expectPageTitle(title: string | RegExp): Promise<void> {
    await expect(this.pageTitle).toContainText(title);
  }
}
