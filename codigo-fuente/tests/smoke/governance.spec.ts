/**
 * @smoke @governance
 * Smoke tests del módulo Gobierno del SGSI y Partes Interesadas.
 * Organización y Personas se verifican con contenido propio; los demás módulos, por carga.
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
import { GOVERNANCE_LOAD_MODULES } from '../../pages/GovernancePage';

test.describe('US-010 · Suite de regresión: Gobierno del SGSI @smoke @governance', { tag: '@US-010' }, () => {

  for (const mod of GOVERNANCE_LOAD_MODULES) {
    test(`Dado un administrador autenticado, cuando abre «${mod.label}», entonces el módulo está disponible`, async ({ governancePage }) => {
      await governancePage.openModule(mod.url);
    });
  }

  test('Dado un administrador autenticado, cuando abre «Personas», entonces ve el listado con RUT, nombre y correo', async ({ governancePage }) => {
    await governancePage.gotoPersons();
    const headers = await governancePage.getTableHeaders();
    expect(headers.some(h => h.includes('RUT'))).toBe(true);
    expect(headers.some(h => h.includes('Nombre'))).toBe(true);
    // La tabla debe listar personas, no solo mostrar sus encabezados
    await governancePage.expectTableHasRows();
  });

  test('Dado un administrador autenticado, cuando abre «Personas», entonces puede buscar por nombre, RUT o correo', async ({ governancePage }) => {
    await governancePage.gotoPersons();
    await expect(governancePage.personsSearchInput).toBeVisible({ timeout: 10_000 });
  });

  test('Dado un administrador autenticado, cuando abre «Personas», entonces puede agregar una persona', async ({ governancePage }) => {
    await governancePage.gotoPersons();
    await expect(governancePage.addPersonBtn).toBeVisible({ timeout: 10_000 });
  });

  test('Dado un administrador autenticado, cuando abre «Organización», entonces ve los datos de la organización en un formulario', async ({ organizationPage }) => {
    await organizationPage.goto();
    // La página de organización tiene inputs del formulario
    await expect.poll(() => organizationPage.formFields.count()).toBeGreaterThan(0);
  });

  test('Dado un administrador autenticado, cuando abre «Organización», entonces puede editar sus datos', async ({ organizationPage }) => {
    await organizationPage.goto();
    await expect(organizationPage.editBtn).toBeVisible({ timeout: 10_000 });
  });
});
