/**
 * @smoke @governance
 * Smoke tests del módulo Gobierno del SGSI y Partes Interesadas.
 *
 * Rutas verificadas:
 *   /esgsi/governance/company/          — Organización
 *   /esgsi/governance/area/             — Áreas
 *   /esgsi/governance/roles-responsibilities/ — Roles y responsabilidades
 *   /esgsi/governance/persons/          — Personas
 *   /esgsi/governance/positions/        — Cargos
 *   /esgsi/governance/chart/            — Organigrama
 *   /esgsi/governance/sgsi-communications-log/ — Matriz de Comunicaciones
 *   /esgsi/stake-holder/                — Partes interesadas
 */
import { test, expect } from '../../fixtures/auth.fixture';
import { expectNoServerError, expectTableHasRows } from '../../helpers/pageHealth';

const GOVERNANCE_ROUTES = [
  { label: 'Organización',                url: '/esgsi/governance/company/' },
  { label: 'Áreas',                       url: '/esgsi/governance/area/' },
  { label: 'Roles y responsabilidades',   url: '/esgsi/governance/roles-responsibilities/' },
  { label: 'Personas',                    url: '/esgsi/governance/persons/' },
  { label: 'Cargos',                      url: '/esgsi/governance/positions/' },
  { label: 'Organigrama',                 url: '/esgsi/governance/chart/' },
  { label: 'Matriz de Comunicaciones',    url: '/esgsi/governance/sgsi-communications-log/' },
  { label: 'Partes interesadas',          url: '/esgsi/stake-holder/' },
] as const;

test.describe('Gobierno del SGSI @smoke @governance', () => {

  for (const route of GOVERNANCE_ROUTES) {
    test(`"${route.label}" carga sin errores`, async ({ page }) => {
      await page.goto(route.url);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);

      // No debe redirigir a login
      expect(page.url()).not.toContain('/app/');
      expect(page.url()).toContain(route.url.replace(/^\//, ''));

      // El sidebar debe estar presente — indica que la app cargó correctamente
      await expect(page.locator('button').filter({ hasText: 'Wizard' })).toBeVisible({ timeout: 8_000 });
      await expectNoServerError(page);
    });
  }

  test('Personas muestra tabla con columnas RUT / Nombre / Correo', async ({ page }) => {
    await page.goto('/esgsi/governance/persons/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);
    const headers = await page.locator('th').allTextContents();
    expect(headers.some(h => h.includes('RUT'))).toBe(true);
    expect(headers.some(h => h.includes('Nombre'))).toBe(true);
    // La tabla debe listar personas, no solo mostrar sus encabezados
    await expectTableHasRows(page);
  });

  test('Personas tiene buscador por nombre/RUT/correo', async ({ page }) => {
    await page.goto('/esgsi/governance/persons/');
    await page.waitForLoadState('networkidle');
    const searchInput = page.locator('input[placeholder*="Buscar"]');
    await expect(searchInput).toBeVisible({ timeout: 10_000 });
  });

  test('Personas tiene botón "Agregar persona"', async ({ page }) => {
    await page.goto('/esgsi/governance/persons/');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('button', { hasText: 'Agregar persona' })).toBeVisible({ timeout: 10_000 });
  });

  test('Organización muestra formulario con campos editables', async ({ page }) => {
    await page.goto('/esgsi/governance/company/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);
    // La página de organización tiene inputs del formulario
    const inputs = page.locator('input, textarea');
    const count = await inputs.count();
    expect(count).toBeGreaterThan(0);
  });

  test('Organización tiene botón "Editar"', async ({ page }) => {
    await page.goto('/esgsi/governance/company/');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('button', { hasText: 'Editar' })).toBeVisible({ timeout: 10_000 });
  });
});
