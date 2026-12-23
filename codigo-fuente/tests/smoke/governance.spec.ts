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
import { GOVERNANCE_MODULES } from '../../pages/GovernancePage';
import { expectTableHasRows } from '../../helpers/pageHealth';

test.describe('Gobierno del SGSI @smoke @governance', () => {

  for (const mod of GOVERNANCE_MODULES) {
    test(`"${mod.label}" carga sin errores`, async ({ governancePage }) => {
      await governancePage.openModule(mod.url);
    });
  }

  test('Personas muestra tabla con columnas RUT / Nombre / Correo', async ({ governancePage }) => {
    await governancePage.gotoPersons();
    const headers = await governancePage.getTableHeaders();
    expect(headers.some(h => h.includes('RUT'))).toBe(true);
    expect(headers.some(h => h.includes('Nombre'))).toBe(true);
    // La tabla debe listar personas, no solo mostrar sus encabezados
    await expectTableHasRows(governancePage.page);
  });

  test('Personas tiene buscador por nombre/RUT/correo', async ({ governancePage }) => {
    await governancePage.gotoPersons();
    await expect(governancePage.personsSearchInput).toBeVisible({ timeout: 10_000 });
  });

  test('Personas tiene botón "Agregar persona"', async ({ governancePage }) => {
    await governancePage.gotoPersons();
    await expect(governancePage.addPersonBtn).toBeVisible({ timeout: 10_000 });
  });

  test('Organización muestra formulario con campos editables', async ({ organizationPage }) => {
    await organizationPage.goto();
    // La página de organización tiene inputs del formulario
    await expect.poll(() => organizationPage.formFields.count()).toBeGreaterThan(0);
  });

  test('Organización tiene botón "Editar"', async ({ organizationPage }) => {
    await organizationPage.goto();
    await expect(organizationPage.editBtn).toBeVisible({ timeout: 10_000 });
  });
});
