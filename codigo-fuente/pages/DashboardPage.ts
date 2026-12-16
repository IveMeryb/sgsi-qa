import { type Page, type Locator } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * DashboardPage — /esgsi/dashboard/
 *
 * Selectores basados en DOM real inspeccionado (mayo 2026).
 * El dashboard contiene:
 *  - Sección KPIs con tarjetas clicables
 *  - Mapa de relaciones
 *  - Matriz de Riesgo
 *  - Listado de documentos con estados
 *  - Links de acceso rápido a módulos
 */
export class DashboardPage extends BasePage {
  readonly url = '/esgsi/dashboard/';

  // ── KPI Cards (botones clicables con texto + porcentaje) ─────────────
  readonly kpiSection: Locator;
  readonly kpiCards: Locator;

  // ── Mapa de relaciones ────────────────────────────────────────────────
  readonly relationshipMap: Locator;

  // ── Matriz de Riesgo ──────────────────────────────────────────────────
  readonly riskMatrix: Locator;

  // ── Documentos / Políticas en el dashboard ────────────────────────────
  readonly documentCards: Locator;

  // ── Links de acceso rápido ────────────────────────────────────────────
  readonly quickLinkWizard: Locator;
  readonly quickLinkAssets: Locator;
  readonly quickLinkPersons: Locator;

  constructor(page: Page) {
    super(page);

    this.kpiSection = page.locator('h2', { hasText: 'KPIs Configurados' });
    this.kpiCards = page.locator('[class*="group/btn"]').filter({ hasText: /%/ });

    this.relationshipMap = page.locator('h3', { hasText: 'MAPA DE RELACIONES' });
    this.riskMatrix = page.locator('h2', { hasText: 'Matriz de Riesgo' });

    // Las tarjetas de documentos/políticas tienen h3 dentro de la sección docs
    this.documentCards = page.locator('h3').filter({ hasText: /Política|Manual|Procedimiento|Estatuto|Ciclo/i });

    this.quickLinkWizard = page.locator('a[href="/esgsi/wizard/welcome/"]', { hasText: 'Wizard' });
    this.quickLinkAssets = page.locator('a[href="/esgsi/asset-inventory/"]', { hasText: 'Inventario activos' });
    this.quickLinkPersons = page.locator('a[href="/esgsi/governance/persons/"]', { hasText: 'Personas' });
  }

  async goto(): Promise<void> {
    await this.page.goto(this.url);
    await this.waitForLoad();
  }

  /** Retorna el texto de todas las tarjetas KPI visibles */
  async getKpiCardTexts(): Promise<string[]> {
    await this.kpiCards.first().waitFor({ state: 'visible', timeout: 10_000 });
    return this.kpiCards.allTextContents();
  }

  /** Hace click en un KPI por su label parcial */
  async clickKpiCard(labelPartial: string): Promise<void> {
    await this.kpiCards.filter({ hasText: labelPartial }).first().click();
  }

  /** Retorna los textos de los documentos/políticas visibles */
  async getDocumentTitles(): Promise<string[]> {
    return this.documentCards.allTextContents();
  }
}
