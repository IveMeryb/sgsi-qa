import { type Page, type Locator } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * KPIsPage — KPIs del SGSI
 *
 * Ruta: /esgsi/context-scope/kpi/
 *
 * La página muestra:
 *  - Tabla de versiones con columnas: Versión | Fecha | Responsable | Items | Estado | Acción
 *  - Sección de KPIs existentes: "KPI Personalizado", "Incidentes reportado", etc.
 *  - Botones: "Nueva versión", "Seleccionar del Catálogo", "Crear Personalizado"
 */
export class KPIsPage extends BasePage {
  readonly url = '/esgsi/context-scope/kpi/';

  // ── Acciones principales ──────────────────────────────────────────────
  readonly newVersionBtn: Locator;
  readonly selectFromCatalogBtn: Locator;
  readonly createCustomKpiBtn: Locator;

  // ── Tabla de versiones ────────────────────────────────────────────────
  readonly versionTable: Locator;
  readonly versionRows: Locator;
  readonly viewVersionBtn: Locator;

  // ── KPIs existentes (tarjetas/secciones) ─────────────────────────────
  readonly kpiCards: Locator;
  readonly publishedBadge: Locator;

  constructor(page: Page) {
    super(page);

    this.newVersionBtn = page.locator('button', { hasText: 'Nueva versión' });
    this.selectFromCatalogBtn = page.locator('button', { hasText: 'Seleccionar del Catálogo' });
    this.createCustomKpiBtn = page.locator('button', { hasText: 'Crear Personalizado' });

    this.versionTable = page.locator('table').filter({ hasText: /Versión|Fecha|Responsable/i });
    this.versionRows = page.locator('table tbody tr');
    this.viewVersionBtn = page.locator('button', { hasText: 'Ver' }).first();

    // KPI names listed on the page
    this.kpiCards = page.locator('h3').filter({ hasText: /KPI|Incidentes|Activos|vulnerabilidades|respaldos|capacitaciones/i });
    this.publishedBadge = page.locator('button', { hasText: 'Publicado' });
  }

  async goto(): Promise<void> {
    await this.page.goto(this.url);
    await this.waitForLoad();
  }

  /** Retorna los nombres de los KPIs listados en la página */
  async getKpiNames(): Promise<string[]> {
    await this.kpiCards.first().waitFor({ state: 'visible', timeout: 10_000 });
    return this.kpiCards.allTextContents();
  }

  /** Abre la primera versión disponible */
  async viewFirstVersion(): Promise<void> {
    await this.viewVersionBtn.click();
    await this.waitForLoad();
  }

  /** Retorna el número de versiones en la tabla */
  async getVersionCount(): Promise<number> {
    return this.versionRows.count();
  }
}
