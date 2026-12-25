import { type Page, type Locator } from '@playwright/test';
import { BasePage } from './BasePage';

/** Módulos de Gobierno del SGSI y Partes Interesadas. */
export const GOVERNANCE_MODULES = [
  { label: 'Organización',              url: '/esgsi/governance/company/' },
  { label: 'Áreas',                     url: '/esgsi/governance/area/' },
  { label: 'Roles y responsabilidades', url: '/esgsi/governance/roles-responsibilities/' },
  { label: 'Personas',                  url: '/esgsi/governance/persons/' },
  { label: 'Cargos',                    url: '/esgsi/governance/positions/' },
  { label: 'Organigrama',               url: '/esgsi/governance/chart/' },
  { label: 'Matriz de Comunicaciones',  url: '/esgsi/governance/sgsi-communications-log/' },
  { label: 'Partes interesadas',        url: '/esgsi/stake-holder/' },
] as const;

/** Módulos que solo se verifican por carga: Organización y Personas tienen sus pruebas con contenido propio. */
export const GOVERNANCE_LOAD_MODULES = GOVERNANCE_MODULES.filter(
  m => m.label !== 'Organización' && m.label !== 'Personas',
);

/**
 * GovernancePage — Gobierno del SGSI (Personas y navegación entre módulos de gobierno).
 * Ruta de Personas: /esgsi/governance/persons/
 */
export class GovernancePage extends BasePage {
  readonly urls = { persons: '/esgsi/governance/persons/' } as const;

  readonly personsSearchInput: Locator;
  readonly addPersonBtn: Locator;
  readonly personRows: Locator;

  constructor(page: Page) {
    super(page);
    this.personsSearchInput = page.locator('input[placeholder*="Buscar"]');
    this.addPersonBtn = page.locator('button', { hasText: 'Agregar persona' });
    this.personRows = page.locator('table tbody tr');
  }

  async gotoPersons(): Promise<void> {
    await this.open(this.urls.persons);
  }
}
