/**
 * @regression @risks @planning @soa
 * Tests de regresión para los módulos de Gestión de Riesgos completos,
 * Planificación y Recursos del SGSI, y Controles y SoA.
 *
 * Rutas verificadas:
 *   Riesgos:
 *     /esgsi/risk-management/accepted-risks/   — Riesgos aceptados
 *   Planificación y Recursos:
 *     /esgsi/planning-resources/initiative/    — Iniciativas del SGSI
 *     /esgsi/planning-resources/training/      — Capacitaciones
 *     /esgsi/planning-resources/resource-review/ — Revisión de Recursos
 *   Controles y SoA:
 *     /esgsi/soa-controls/risk-control-linkage/ — Vínculo de Controles
 */
import { test, expect } from '../../fixtures/auth.fixture';
import { expectTableHasRows } from '../../helpers/pageHealth';
import { PLANNING_MODULES } from '../../pages/PlanningPage';

// ── Riesgos Aceptados ──────────────────────────────────────────────────
test.describe('Riesgos Aceptados @regression @risks', () => {

  test('Riesgos aceptados es accesible', async ({ risksPage }) => {
    await risksPage.openModule(risksPage.urls.accepted);
  });

  test('Riesgos aceptados no redirige a login', async ({ risksPage }) => {
    await risksPage.open(risksPage.urls.accepted);
    await expect(risksPage.page).not.toHaveURL(/\/app\//);
  });

  test('Las 4 sub-secciones de riesgos son accesibles', async ({ risksPage }) => {
    for (const url of Object.values(risksPage.urls)) {
      await risksPage.openModule(url);
    }
  });
});

// ── Planificación y Recursos del SGSI ─────────────────────────────────
test.describe('Planificación y Recursos del SGSI @regression @planning', () => {

  for (const mod of PLANNING_MODULES) {
    test(`"${mod.label}" carga correctamente`, async ({ planningPage }) => {
      await planningPage.openModule(mod.url);
    });
  }

  test('"Iniciativas del SGSI" muestra contenido real (no error de servidor)', async ({ planningPage }) => {
    await planningPage.openModule(planningPage.urls.initiative);
    // La pantalla debe listar iniciativas, no solo cargar
    await expectTableHasRows(planningPage.page);
  });

  test('Las 3 sub-secciones de Planificación son accesibles en secuencia', async ({ planningPage }) => {
    for (const mod of PLANNING_MODULES) {
      await planningPage.openModule(mod.url);
    }
  });
});

// ── Controles y SoA ────────────────────────────────────────────────────
test.describe('Controles y SoA @regression @soa', () => {

  test('Declaración de Aplicabilidad (SoA) es accesible', async ({ soaPage }) => {
    await soaPage.openModule(soaPage.urls.applicability);
    // La SoA debe listar controles del Anexo A (códigos del tipo A.5.1)
    await expectTableHasRows(soaPage.page);
    await expect(soaPage.page.locator('table tbody')).toContainText(/A\.\d+\.\d+/);
  });

  test('Vínculo de Controles es accesible', async ({ soaPage }) => {
    await soaPage.openModule(soaPage.urls.riskLinkage);
  });

  test('Vínculo de Controles no redirige a login', async ({ soaPage }) => {
    await soaPage.open(soaPage.urls.riskLinkage);
    await expect(soaPage.page).not.toHaveURL(/\/app\//);
  });

  test('Ambas sub-secciones SoA se navegan sin errores', async ({ soaPage }) => {
    for (const url of [soaPage.urls.applicability, soaPage.urls.riskLinkage]) {
      await soaPage.openModule(url);
    }
  });
});
