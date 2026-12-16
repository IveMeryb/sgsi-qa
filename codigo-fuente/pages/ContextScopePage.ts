import { type Page, type Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export type ContextScopeModule = {
  label: string;
  url: string;
  /** Acción principal de creación / nueva versión */
  createAction?: RegExp | string;
  /** Acción de edición inline */
  editAction?: RegExp | string;
};

export const CONTEXT_SCOPE_MODULES: ContextScopeModule[] = [
  { label: 'Contexto organizacional', url: '/esgsi/context-scope/organizational-context/', createAction: /Nueva Versión/i },
  { label: 'Análisis FODA', url: '/esgsi/context-scope/foda/' },
  { label: 'PESTEL', url: '/esgsi/context-scope/pestel/' },
  { label: 'Resumen Ejecutivo', url: '/esgsi/context-scope/executive-summary/' },
  { label: 'Alcance del SGSI', url: '/esgsi/context-scope/scope/', createAction: /Nueva Versión/i },
  { label: 'Objetivos Estratégicos', url: '/esgsi/context-scope/strategic-objective/', createAction: /Nueva Versión/i },
  { label: 'KPIs del SGSI', url: '/esgsi/context-scope/kpi/', createAction: /Nueva versión/i },
  { label: 'Metas y Umbrales', url: '/esgsi/context-scope/threshold-goals/', editAction: 'Editar' },
  { label: 'Seguimiento y Resultados', url: '/esgsi/context-scope/monitoring-results/', createAction: /Realizar Seguimiento/i },
];

/**
 * ContextScopePage — utilidades para módulos Contexto y Alcance (fuera del Wizard).
 */
export class ContextScopePage extends BasePage {
  readonly sidebarWizard: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebarWizard = page.locator('button').filter({ hasText: 'Wizard' });
  }

  async gotoModule(mod: ContextScopeModule): Promise<void> {
    await this.page.goto(mod.url);
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(800);
  }

  async clickMainAction(text: RegExp | string): Promise<void> {
    const btn = this.page.locator('main button').filter({ hasText: text }).first();
    await btn.waitFor({ state: 'visible', timeout: 10_000 });
    if (await btn.isEnabled()) {
      await btn.click();
      await this.page.waitForTimeout(1500);
    }
  }

  versionTableRows(): Locator {
    return this.page.locator('table tbody tr');
  }

  viewButtons(): Locator {
    return this.page.locator('main button', { hasText: 'Ver' });
  }
}
