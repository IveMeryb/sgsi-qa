import { type Page, type Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * ThreatsPage — Identificación de Amenazas y Vulnerabilidades
 *
 * Ruta: /esgsi/risk-management/identifying-threats-vulnerabilities/
 */
export class ThreatsPage extends BasePage {
  readonly url = '/esgsi/risk-management/identifying-threats-vulnerabilities/';

  // ── Acciones principales ──────────────────────────────────────────────
  readonly addThreatBtn: Locator;
  readonly newVersionBtn: Locator;

  // ── Tabla ─────────────────────────────────────────────────────────────
  readonly tableRows: Locator;
  readonly searchInput: Locator;

  // ── Versioning ────────────────────────────────────────────────────────
  readonly versionTable: Locator;
  readonly publishedBadge: Locator;

  constructor(page: Page) {
    super(page);

    this.addThreatBtn = page.locator('button', { hasText: /Agregar|Nueva amenaza|Crear/i });
    this.newVersionBtn = page.locator('button', { hasText: /Nueva versión/i });

    this.tableRows = page.locator('table tbody tr, [role="row"]:not([role="columnheader"])');
    this.searchInput = page.locator('input[placeholder*="Buscar"]');

    this.versionTable = page.locator('table').filter({ hasText: /Versión|Fecha|Responsable/i });
    this.publishedBadge = page.locator('button', { hasText: 'Publicado' });
  }

  async goto(): Promise<void> {
    await this.page.goto(this.url);
    await this.waitForLoad();
  }

  async getRowCount(): Promise<number> {
    return this.tableRows.count();
  }

  async searchThreat(term: string): Promise<void> {
    await this.searchInput.fill(term);
    // Espera por condición (valor aplicado y red en reposo), no un tiempo fijo
    await expect(this.searchInput).toHaveValue(term);
    await this.page.waitForLoadState('networkidle');
  }
}
