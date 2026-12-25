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

/** Módulos de Contexto y Alcance verificados por las pruebas de humo. */
export const CONTEXT_SCOPE_SMOKE_MODULES = [
  { label: 'Contexto organizacional', url: '/esgsi/context-scope/organizational-context/' },
  { label: 'Análisis FODA',           url: '/esgsi/context-scope/foda/' },
  { label: 'PESTEL',                  url: '/esgsi/context-scope/pestel/' },
  { label: 'Resumen Ejecutivo',       url: '/esgsi/context-scope/executive-summary/' },
  { label: 'Alcance del SGSI',        url: '/esgsi/context-scope/scope/' },
  { label: 'Objetivos Estratégicos',  url: '/esgsi/context-scope/strategic-objective/' },
  { label: 'KPIs del SGSI',           url: '/esgsi/context-scope/kpi/' },
  { label: 'Seguimiento y Resultados', url: '/esgsi/context-scope/monitoring-results/' },
] as const;

const SCOPE_URL = '/esgsi/context-scope/scope/';
const KPI_URL = '/esgsi/context-scope/kpi/';

/** Módulos que solo se verifican por carga: los dos con contenido propio (Alcance y KPIs) tienen su prueba específica. */
export const CONTEXT_SCOPE_LOAD_MODULES = CONTEXT_SCOPE_SMOKE_MODULES.filter(
  m => m.url !== SCOPE_URL && m.url !== KPI_URL,
);

/**
 * ContextScopePage — utilidades para módulos Contexto y Alcance (fuera del Wizard).
 */
export class ContextScopePage extends BasePage {
  readonly scopeUrl = SCOPE_URL;
  readonly kpiUrl = KPI_URL;

  readonly newVersionBtn: Locator;

  constructor(page: Page) {
    super(page);
    this.newVersionBtn = this.buttonByText(/Nueva versión/i);
  }

  /** Botón de la pantalla actual por su texto (acepta texto o expresión regular) */
  buttonByText(text: RegExp | string): Locator {
    return this.page.locator('button', { hasText: text });
  }

  async gotoModule(mod: ContextScopeModule): Promise<void> {
    await this.navigate(mod.url);
    await this.expectAppShell();
  }

  async clickMainAction(text: RegExp | string): Promise<void> {
    const btn = this.page.locator('main button').filter({ hasText: text }).first();
    await btn.waitFor({ state: 'visible', timeout: 10_000 });
    if (await btn.isEnabled()) {
      await btn.click();
      await this.page.waitForLoadState('networkidle');
    }
  }

  versionTableRows(): Locator {
    return this.page.locator('table tbody tr');
  }

  viewButtons(): Locator {
    return this.page.locator('main button', { hasText: 'Ver' });
  }
}
