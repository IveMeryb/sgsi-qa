import { type Page, type Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * AssetsPage — Inventario de Activos
 *
 * Ruta: /esgsi/asset-inventory/
 *
 * Columnas de tabla: Código | Nombre | Tipo | Propietario | Grupo | C | I | A | Criticidad | Acciones
 * Tabs: "Activos (n)" | "Eliminados (n)"
 */
export class AssetsPage extends BasePage {
  readonly url = '/esgsi/asset-inventory/';

  // ── Acciones principales ──────────────────────────────────────────────
  readonly addAssetBtn: Locator;
  readonly importExcelBtn: Locator;
  readonly exportExcelBtn: Locator;
  readonly configFlowBtn: Locator;
  readonly toggleGroupViewBtn: Locator;

  // ── Tabs ─────────────────────────────────────────────────────────────
  readonly activeTab: Locator;
  readonly deletedTab: Locator;

  // ── Búsqueda y filtros ────────────────────────────────────────────────
  readonly searchInput: Locator;

  // ── Tabla ─────────────────────────────────────────────────────────────
  readonly tableRows: Locator;
  readonly sortByCode: Locator;
  readonly codeCells: Locator;

  // ── Formulario de alta ────────────────────────────────────────────────
  readonly assetDialog: Locator;
  readonly assetDialogSaveBtn: Locator;

  constructor(page: Page) {
    super(page);

    this.addAssetBtn = page.locator('button', { hasText: 'Agregar activo' });
    this.importExcelBtn = page.locator('button', { hasText: 'Importar Excel' });
    this.exportExcelBtn = page.locator('button', { hasText: 'Exportar Excel' });
    this.configFlowBtn = page.locator('button', { hasText: 'Configurar flujo' });
    this.toggleGroupViewBtn = page.locator('button', { hasText: 'Cambiar vista agrupada' });

    this.activeTab = page.getByRole('tab', { name: /^Vigentes \(\d+\)$/i });
    this.deletedTab = page.getByRole('tab', { name: /^No Vigentes \(\d+\)$/i });

    this.searchInput = page.locator('input[placeholder="Buscar por nombre"]');

    this.tableRows = page.locator('table tbody tr, [role="row"]:not([role="columnheader"])');
    this.sortByCode = page.locator('button', { hasText: 'Código' });
    this.codeCells = page.locator('table tbody tr td:first-child');

    this.assetDialog = page.locator('[role="dialog"]');
    this.assetDialogSaveBtn = this.assetDialog.locator('button', { hasText: /Guardar/i });
  }

  async goto(): Promise<void> {
    await this.page.goto(this.url);
    await this.waitForLoad();
  }

  /** Abre el formulario de creación de activo */
  async openAddAssetForm(): Promise<void> {
    await this.addAssetBtn.click();
    await this.page.waitForSelector('[role="dialog"]', { timeout: 8_000 });
  }

  /** Crea un activo mínimo (solo el nombre) desde el formulario de alta */
  async createAsset(name: string): Promise<void> {
    await this.openAddAssetForm();
    await this.assetDialog.locator('input').first().fill(name);
    await this.assetDialogSaveBtn.click();
  }

  /** Códigos de la columna "Código", en el orden en que se muestran */
  async getCodes(): Promise<string[]> {
    return (await this.codeCells.allTextContents()).map((t) => t.trim());
  }

  /** Busca un activo por nombre */
  async searchAsset(name: string): Promise<void> {
    await this.searchInput.fill(name);
    // Espera por condición (valor aplicado y red en reposo), no un tiempo fijo
    await expect(this.searchInput).toHaveValue(name);
    await this.page.waitForLoadState('networkidle');
  }

  /** Retorna el número de filas visibles en la tabla */
  async getRowCount(): Promise<number> {
    return this.tableRows.count();
  }

  /** Hace click en el menú de acciones de una fila por nombre de activo */
  async openRowActions(assetName: string): Promise<void> {
    const row = this.tableRows.filter({ hasText: assetName });
    await row.locator('button', { hasText: 'Abrir menú' }).click();
  }

  /** Cambia a la pestaña de eliminados */
  async switchToDeleted(): Promise<void> {
    await this.deletedTab.click();
    await this.waitForLoad();
  }
}
