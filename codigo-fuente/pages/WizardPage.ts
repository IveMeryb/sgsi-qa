import { type Page, type Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * WizardPage — Módulo Wizard del SGSI
 *
 * Rutas reales (inspeccionadas mayo 2026):
 *   Welcome:      /esgsi/wizard/welcome/
 *   Context:      /esgsi/wizard/context/
 *   Management:   /esgsi/wizard/management/
 *   Formalization:/esgsi/wizard/formalization/
 *
 * Sub-secciones de "Contexto y Alcance" (acceso directo):
 *   /esgsi/context-scope/organizational-context/
 *   /esgsi/context-scope/scope/
 *   /esgsi/context-scope/kpi/
 *   /esgsi/context-scope/strategic-objective/
 *   /esgsi/context-scope/foda/
 *   /esgsi/context-scope/pestel/
 */
export class WizardPage extends BasePage {
  readonly urls = {
    welcome:      '/esgsi/wizard/welcome/',
    context:      '/esgsi/wizard/context/',
    management:   '/esgsi/wizard/management/',
    formalization:'/esgsi/wizard/formalization/',
    scope:        '/esgsi/context-scope/scope/',
    orgContext:   '/esgsi/context-scope/organizational-context/',
    kpi:          '/esgsi/context-scope/kpi/',
    objectives:   '/esgsi/context-scope/strategic-objective/',
    foda:         '/esgsi/context-scope/foda/',
    pestel:       '/esgsi/context-scope/pestel/',
  } as const;

  // ── Welcome ───────────────────────────────────────────────────────────
  readonly welcomeTitle: Locator;
  readonly levelCards: Locator;
  readonly continueBtn: Locator;
  readonly reviewDetailsBtn: Locator;

  // ── Wizard Steps (sidebar links) ──────────────────────────────────────
  readonly wizardGroupBtn: Locator;
  readonly stepWelcome: Locator;
  readonly stepContext: Locator;
  readonly stepManagement: Locator;
  readonly stepFormalization: Locator;

  // ── Context page ──────────────────────────────────────────────────────
  readonly contextTitle: Locator;
  readonly contextSections: Locator;
  readonly reviewSectionBtn: Locator;

  // ── Management page ───────────────────────────────────────────────────
  readonly managementTitle: Locator;
  readonly reviewBtn: Locator;
  readonly level2Heading: Locator;
  readonly progressIndicator: Locator;

  constructor(page: Page) {
    super(page);

    // Welcome
    this.welcomeTitle = page.locator('h1', { hasText: /Tu camino al.*SGSI certificado/i });
    this.levelCards = page.locator('h3').filter({ hasText: /Diagnóstico|Activos|Puesta/i });
    this.continueBtn = page.locator('button', { hasText: 'Continuar Nivel' });
    this.reviewDetailsBtn = page.locator('button', { hasText: 'Revisar Detalles' }).first();

    // Steps in sidebar
    this.wizardGroupBtn = page.locator('button').filter({ hasText: /^Wizard$/ });
    this.stepWelcome = page.locator('a[href="/esgsi/wizard/welcome/"]', { hasText: 'Bienvenido' });
    this.stepContext = page.locator('a[href="/esgsi/wizard/context/"]', { hasText: 'Contexto' });
    this.stepManagement = page.locator('a[href="/esgsi/wizard/management/"]', { hasText: 'Activos y Riesgos' });
    this.stepFormalization = page.locator('a[href="/esgsi/wizard/formalization/"]', { hasText: 'Formalización' });

    // Context page
    this.contextTitle = page.locator('h1', { hasText: /Contexto del.*SGSI/i });
    this.contextSections = page.locator('h2, h3').filter({ hasText: /Información|Tecnológico|Desarrollo|Digital|Cumplimiento|Alcance|Gobierno/i });
    this.reviewSectionBtn = page.locator('button', { hasText: 'Revisar Sección' }).first();

    // Management page
    this.managementTitle = page.locator('h1', { hasText: /Activos y.*Riesgos/i });
    this.reviewBtn = page.locator('button', { hasText: 'Revisar' }).first();
    this.level2Heading = page.getByText(/Nivel 2/i).first();
    this.progressIndicator = page.getByText(/Secciones|En progreso/i).first();
  }

  async goto(): Promise<void> {
    return this.gotoWelcome();
  }

  /** Expande el grupo "Wizard" del menú lateral para mostrar sus pasos */
  async expandWizardGroup(): Promise<void> {
    if (await this.wizardGroupBtn.isVisible({ timeout: 3_000 })) {
      await this.wizardGroupBtn.click();
    }
    await expect(this.stepContext).toBeVisible({ timeout: 8_000 });
  }

  async gotoWelcome(): Promise<void> {
    await this.navigate(this.urls.welcome);
  }

  async gotoContext(): Promise<void> {
    await this.navigate(this.urls.context);
  }

  async gotoManagement(): Promise<void> {
    await this.navigate(this.urls.management);
  }

  async gotoScope(): Promise<void> {
    await this.navigate(this.urls.scope);
  }

  /** Retorna los textos de las 3 tarjetas de nivel del wizard */
  async getLevelCardTitles(): Promise<string[]> {
    await this.welcomeTitle.waitFor({ state: 'visible', timeout: 10_000 });
    return this.levelCards.allTextContents();
  }
}
