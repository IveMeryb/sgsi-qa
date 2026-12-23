/**
 * @e2e @risk-chain
 * Test End-to-End: cadena completa Asset → Threats → Risks → KPI → Dashboard
 *
 * Verifica que los módulos están interconectados y que navegar entre ellos
 * funciona sin errores de regresión.
 *
 * Rutas verificadas:
 *   /esgsi/asset-inventory/
 *   /esgsi/risk-management/identifying-threats-vulnerabilities/
 *   /esgsi/risk-management/risk-matrix/
 *   /esgsi/context-scope/kpi/
 *   /esgsi/dashboard/
 */
import { test, expect } from '../../fixtures/auth.fixture';
import { expectTableHasRows } from '../../helpers/pageHealth';

test.describe('Cadena completa SGSI @e2e @risk-chain', () => {

  test('1. Inventario de Activos carga con datos existentes', async ({ assetsPage }) => {
    await assetsPage.goto();
    await expect(assetsPage.tableRows.first()).toBeVisible({ timeout: 15_000 });
    const count = await assetsPage.getRowCount();
    expect(count).toBeGreaterThan(0);
  });

  test('2. Amenazas y Vulnerabilidades es accesible desde la ruta directa', async ({ threatsPage }) => {
    await threatsPage.openModule(threatsPage.url);
  });

  test('3. Matriz de Riesgos es accesible y no genera errores', async ({ risksPage }) => {
    await risksPage.openModule(risksPage.urls.matrix);
    await expectTableHasRows(risksPage.page);
  });

  test('4. Riesgos organizacionales es accesible', async ({ risksPage }) => {
    await risksPage.openModule(risksPage.urls.organizational);
  });

  test('5. KPIs del SGSI carga con datos existentes', async ({ kpisPage }) => {
    await kpisPage.goto();
    const names = await kpisPage.getKpiNames();
    expect(names.length).toBeGreaterThan(0);
  });

  test('6. KPIs tienen al menos una versión publicada', async ({ kpisPage }) => {
    await kpisPage.goto();
    await expect(kpisPage.publishedBadge).toBeVisible({ timeout: 10_000 });
  });

  test('7. Dashboard refleja datos de los módulos (KPIs visibles)', async ({ dashboardPage }) => {
    await dashboardPage.goto();
    const kpiTexts = await dashboardPage.getKpiCardTexts();
    expect(kpiTexts.length).toBeGreaterThan(0);
  });

  test('8. Navegación completa sin errores de red (cadena de páginas)', async ({ assetsPage, threatsPage, risksPage, kpisPage, dashboardPage }) => {
    const chain = [
      assetsPage.url,
      threatsPage.url,
      risksPage.urls.matrix,
      kpisPage.url,
      dashboardPage.url,
    ];
    for (const url of chain) {
      await assetsPage.openModule(url);
    }
  });

  test('9. Plan de tratamiento de riesgos es accesible', async ({ risksPage }) => {
    await risksPage.openModule(risksPage.urls.treatment);
  });

  test('10. SoA - Declaración de Aplicabilidad es accesible', async ({ soaPage }) => {
    await soaPage.openModule(soaPage.urls.applicability);
    await expect(soaPage.page.locator('table tbody')).toContainText(/A\.\d+\.\d+/);
  });
});
