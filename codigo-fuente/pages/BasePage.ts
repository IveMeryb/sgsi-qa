import { type Page, type Locator, expect } from '@playwright/test';
import { expectNoServerError, expectTableHasRows } from '../helpers/pageHealth';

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
  /** Botón "Wizard" del menú lateral: indica que la aplicación cargó y hay sesión activa */
  readonly sidebarWizardBtn: Locator;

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
    this.sidebarWizardBtn = page.locator('button').filter({ hasText: 'Wizard' });
  }

  // Puede ser sobreescrito por subclases con ruta específica
  async goto(): Promise<void> {
    throw new Error(`goto() no implementado en ${this.constructor.name}. Usa el método de navegación específico.`);
  }

  async waitForLoad(): Promise<void> {
    await this.waitForGenericLoad();
  }

  /**
   * Espera de carga común a toda página (red en reposo y sin indicador de carga).
   * Las subclases pueden sobrescribir waitForLoad() con esperas propias de su módulo;
   * la navegación genérica (open/openModule) usa esta versión para no depender de ellas.
   */
  protected async waitForGenericLoad(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
    await expect(this.loadingSpinner).toBeHidden({ timeout: 15_000 });
  }

  /** Navega a una ruta y espera con la espera propia de la página (waitForLoad). Lo usan los métodos goto* de cada Page Object */
  protected async navigate(url: string): Promise<void> {
    await this.page.goto(url);
    await this.waitForLoad();
  }

  /** Navega a una ruta y espera a que la página termine de cargar */
  async open(url: string): Promise<void> {
    await this.page.goto(url);
    await this.waitForGenericLoad();
  }

  /** Verifica que la URL actual corresponda a la ruta indicada */
  async expectOnRoute(url: string): Promise<void> {
    const escaped = url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    await expect(this.page).toHaveURL(new RegExp(escaped));
  }

  /** La aplicación cargó: no se redirigió al login, el menú lateral está visible y no hay error del servidor */
  async expectAppShell(): Promise<void> {
    await expect(this.page).not.toHaveURL(/\/app\//);
    await expect(this.sidebarWizardBtn).toBeVisible({ timeout: 8_000 });
    await expectNoServerError(this.page);
  }

  /** Abre un módulo y verifica ruta y aplicación cargada. Uso: pruebas de humo de navegación */
  async openModule(url: string): Promise<void> {
    await this.open(url);
    await this.expectOnRoute(url);
    await this.expectAppShell();
  }

  /** La pantalla no muestra un error del servidor */
  async expectNoServerError(): Promise<void> {
    await expectNoServerError(this.page);
  }

  /** La tabla principal lista al menos `min` filas de datos */
  async expectTableHasRows(min = 1): Promise<void> {
    await expectTableHasRows(this.page, min);
  }

  /** Encabezados de columna de la tabla visible */
  async getTableHeaders(): Promise<string[]> {
    return this.page.locator('th').allTextContents();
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
