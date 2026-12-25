/**
 * @smoke @dashboard
 * Smoke tests del Dashboard — verifican que los datos y widgets cargan correctamente.
 * Basados en DOM real inspeccionado: la aplicación en el ambiente de pruebas
 */
import { test, expect } from '../../fixtures/auth.fixture';

test.describe('US-010 · Suite de regresión: Dashboard @smoke @dashboard', { tag: '@US-010' }, () => {

  test.beforeEach(async ({ dashboardPage }) => {
    await dashboardPage.goto();
  });

  test('Dado un administrador autenticado, cuando entra al dashboard, entonces ve la sección de KPIs configurados', async ({ dashboardPage }) => {
    await dashboardPage.expectOnRoute(dashboardPage.url);
    await expect(dashboardPage.kpiSection).toBeVisible({ timeout: 15_000 });
  });

  test('Dado un administrador autenticado, cuando entra al dashboard, entonces ve tarjetas de KPI con su porcentaje de avance', async ({ dashboardPage }) => {
    const texts = await dashboardPage.getKpiCardTexts();
    expect(texts.length).toBeGreaterThan(0);
    // Al menos un KPI debe tener un porcentaje
    const hasPercentage = texts.some(t => t.includes('%'));
    expect(hasPercentage).toBe(true);
  });

  test('Dado un administrador autenticado, cuando entra al dashboard, entonces ve el mapa de relaciones', async ({ dashboardPage }) => {
    await expect(dashboardPage.relationshipMap).toBeVisible({ timeout: 10_000 });
  });

  test('Dado un administrador autenticado, cuando entra al dashboard, entonces ve la matriz de riesgo', async ({ dashboardPage }) => {
    await expect(dashboardPage.riskMatrix).toBeVisible({ timeout: 10_000 });
  });

  test('Dado un administrador autenticado, cuando entra al dashboard, entonces ve los documentos y políticas del SGSI', async ({ dashboardPage }) => {
    const titles = await dashboardPage.getDocumentTitles();
    expect(titles.length).toBeGreaterThan(0);
  });

  test('Dado un administrador autenticado, cuando entra al dashboard, entonces dispone de accesos rápidos que llevan al módulo correcto', async ({ dashboardPage, assetsPage }) => {
    await expect(dashboardPage.quickLinkWizard).toBeVisible({ timeout: 10_000 });
    await expect(dashboardPage.quickLinkAssets).toBeVisible({ timeout: 10_000 });
    await expect(dashboardPage.quickLinkAssets).toHaveAttribute('href', assetsPage.url);
  });
});
