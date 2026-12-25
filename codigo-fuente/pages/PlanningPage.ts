import { type Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** Módulos de Planificación y Recursos del SGSI. */
export const PLANNING_MODULES = [
  { label: 'Iniciativas del SGSI', url: '/esgsi/planning-resources/initiative/' },
  { label: 'Capacitaciones',       url: '/esgsi/planning-resources/training/' },
  { label: 'Revisión de Recursos', url: '/esgsi/planning-resources/resource-review/' },
] as const;

/** Módulos de planificación que solo se verifican por carga: Iniciativas tiene su prueba con contenido propio. */
export const PLANNING_LOAD_MODULES = PLANNING_MODULES.filter(m => m.label !== 'Iniciativas del SGSI');

/**
 * PlanningPage — Planificación y Recursos del SGSI.
 * Rutas: /esgsi/planning-resources/{initiative|training|resource-review}/
 */
export class PlanningPage extends BasePage {
  readonly urls = {
    initiative:     PLANNING_MODULES[0].url,
    training:       PLANNING_MODULES[1].url,
    resourceReview: PLANNING_MODULES[2].url,
  } as const;

  constructor(page: Page) {
    super(page);
  }
}
