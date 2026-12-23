import { type Page, type Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * RisksPage — Módulo de Gestión de Riesgos
 *
 * Rutas (inspeccionadas mayo 2026):
 *   Matriz de riesgos:       /esgsi/risk-management/risk-matrix/
 *   Riesgos organizacionales:/esgsi/risk-management/organizational-risks/
 *   Riesgos aceptados:       /esgsi/risk-management/accepted-risks/
 *   Plan de tratamiento:     /esgsi/risk-treatment/
 */
export class RisksPage extends BasePage {
  readonly urls = {
    matrix:            '/esgsi/risk-management/risk-matrix/',
    organizational:    '/esgsi/risk-management/organizational-risks/',
    accepted:          '/esgsi/risk-management/accepted-risks/',
    treatment:         '/esgsi/risk-treatment/',
  } as const;

  // ── Navegación ────────────────────────────────────────────────────────
  readonly navRiskMatrix: Locator;
  readonly navOrgRisks: Locator;
  readonly navAcceptedRisks: Locator;
  readonly navRiskTreatment: Locator;

  // ── Tabla de riesgos ──────────────────────────────────────────────────
  readonly tableRows: Locator;
  readonly searchInput: Locator;

  // ── Acciones ──────────────────────────────────────────────────────────
  readonly addRiskBtn: Locator;
  readonly newVersionBtn: Locator;

  // ── Versioning ────────────────────────────────────────────────────────
  readonly versionTable: Locator;

  constructor(page: Page) {
    super(page);

    this.navRiskMatrix = page.locator('a[href="/esgsi/risk-management/risk-matrix/"]');
    this.navOrgRisks = page.locator('a[href="/esgsi/risk-management/organizational-risks/"]');
    this.navAcceptedRisks = page.locator('a[href="/esgsi/risk-management/accepted-risks/"]');
    this.navRiskTreatment = page.locator('a[href="/esgsi/risk-treatment/"]');

    this.tableRows = this.page.locator('table tbody tr, [role="row"]:not([role="columnheader"])');
    this.searchInput = this.page.locator('input[placeholder*="Buscar"]');

    this.addRiskBtn = this.page.locator('button', { hasText: /Agregar|Nuevo riesgo|Crear riesgo/i });
    this.newVersionBtn = this.page.locator('button', { hasText: /Nueva versión/i });

    this.versionTable = this.page.locator('table').filter({ hasText: /Versión|Fecha|Responsable/i });
  }

  async goto(): Promise<void> {
    return this.gotoMatrix();
  }

  async gotoMatrix(): Promise<void> {
    await this.page.goto(this.urls.matrix);
    await this.waitForLoad();
  }

  async gotoOrganizational(): Promise<void> {
    await this.page.goto(this.urls.organizational);
    await this.waitForLoad();
  }

  async gotoAccepted(): Promise<void> {
    await this.page.goto(this.urls.accepted);
    await this.waitForLoad();
  }

  async gotoTreatment(): Promise<void> {
    await this.page.goto(this.urls.treatment);
    await this.waitForLoad();
  }

  async getRowCount(): Promise<number> {
    return this.tableRows.count();
  }

  async searchRisk(term: string): Promise<void> {
    await this.searchInput.fill(term);
    // Espera por condición (valor aplicado y red en reposo), no un tiempo fijo
    await expect(this.searchInput).toHaveValue(term);
    await this.page.waitForLoadState('networkidle');
  }
}
