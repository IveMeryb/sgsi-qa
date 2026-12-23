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
import { expectNoServerError, expectTableHasRows } from '../../helpers/pageHealth';

test.describe('Cadena completa SGSI @e2e @risk-chain', () => {

  test('1. Inventario de Activos carga con datos existentes', async ({ assetsPage }) => {
    await assetsPage.goto();
    await expect(assetsPage.tableRows.first()).toBeVisible({ timeout: 15_000 });
    const count = await assetsPage.getRowCount();
    expect(count).toBeGreaterThan(0);
  });

  test('2. Amenazas y Vulnerabilidades es accesible desde la ruta directa', async ({ page }) => {
    await page.goto('/esgsi/risk-management/identifying-threats-vulnerabilities/');
    await page.waitForLoadState('networkidle');
    expect(page.url()).toContain('/esgsi/risk-management/identifying-threats-vulnerabilities/');
    // La página no debe tener errores críticos visibles
    const errorMsg = page.locator('[class*="error"], [role="alert"]').filter({ hasText: /500|404|Error del servidor/i });
    await expect(errorMsg).toBeHidden({ timeout: 5_000 });
  });

  test('3. Matriz de Riesgos es accesible y no genera errores', async ({ risksPage }) => {
    await risksPage.gotoMatrix();
    expect(risksPage.page.url()).toContain('/esgsi/risk-management/risk-matrix/');
    await expectNoServerError(risksPage.page);
    await expectTableHasRows(risksPage.page);
  });

  test('4. Riesgos organizacionales es accesible', async ({ risksPage }) => {
    await risksPage.gotoOrganizational();
    expect(risksPage.page.url()).toContain('/esgsi/risk-management/organizational-risks/');
    await expectNoServerError(risksPage.page);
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

  test('8. Navegación completa sin errores de red (cadena de páginas)', async ({ page }) => {
    const routes = [
      '/esgsi/asset-inventory/',
      '/esgsi/risk-management/identifying-threats-vulnerabilities/',
      '/esgsi/risk-management/risk-matrix/',
      '/esgsi/context-scope/kpi/',
      '/esgsi/dashboard/',
    ];

    for (const route of routes) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      const currentUrl = page.url();
      expect(currentUrl).toContain(route.replace(/^\//, ''));
      await expectNoServerError(page);
    }
  });

  test('9. Plan de tratamiento de riesgos es accesible', async ({ risksPage }) => {
    await risksPage.gotoTreatment();
    expect(risksPage.page.url()).toContain('/esgsi/risk-treatment/');
    await expectNoServerError(risksPage.page);
  });

  test('10. SoA - Declaración de Aplicabilidad es accesible', async ({ page }) => {
    await page.goto('/esgsi/soa-controls/applicability-statement/');
    await page.waitForLoadState('networkidle');
    expect(page.url()).toContain('/esgsi/soa-controls/applicability-statement/');
    await expectNoServerError(page);
    await expect(page.locator('table tbody')).toContainText(/A\.\d+\.\d+/);
  });
});
