/**
 * @smoke @dashboard
 * Smoke tests del Dashboard — verifican que los datos y widgets cargan correctamente.
 * Basados en DOM real inspeccionado: la aplicación en el ambiente de pruebas
 */
import { test, expect } from '../../fixtures/auth.fixture';
import { expectNoServerError } from '../../helpers/pageHealth';

test.describe('Dashboard @smoke @dashboard', () => {

  test.beforeEach(async ({ dashboardPage }) => {
    await dashboardPage.goto();
  });

  test('debe cargar el dashboard con la sección de KPIs', async ({ dashboardPage }) => {
    await expect(dashboardPage.kpiSection).toBeVisible({ timeout: 15_000 });
  });

  test('debe mostrar tarjetas de KPI con porcentajes', async ({ dashboardPage }) => {
    const texts = await dashboardPage.getKpiCardTexts();
    expect(texts.length).toBeGreaterThan(0);
    // Al menos un KPI debe tener un porcentaje
    const hasPercentage = texts.some(t => t.includes('%'));
    expect(hasPercentage).toBe(true);
  });

  test('debe mostrar el mapa de relaciones', async ({ dashboardPage }) => {
    await expect(dashboardPage.relationshipMap).toBeVisible({ timeout: 10_000 });
  });

  test('debe mostrar la matriz de riesgo', async ({ dashboardPage }) => {
    await expect(dashboardPage.riskMatrix).toBeVisible({ timeout: 10_000 });
  });

  test('debe mostrar documentos/políticas del SGSI', async ({ dashboardPage }) => {
    const titles = await dashboardPage.getDocumentTitles();
    expect(titles.length).toBeGreaterThan(0);
  });

  test('los links de acceso rápido deben ser visibles', async ({ dashboardPage }) => {
    await expect(dashboardPage.quickLinkWizard).toBeVisible({ timeout: 10_000 });
    await expect(dashboardPage.quickLinkAssets).toBeVisible({ timeout: 10_000 });
  });

  test('la URL debe ser la ruta del dashboard', async ({ page }) => {
    await page.goto('/esgsi/dashboard/');
    await page.waitForLoadState('networkidle');
    expect(page.url()).toContain('/esgsi/dashboard/');
    await expectNoServerError(page);
  });

  test('el link "Inventario activos" existe y es visible en el dashboard', async ({ dashboardPage }) => {
    // Verifica que el link está presente con el href correcto
    await expect(dashboardPage.quickLinkAssets).toBeVisible({ timeout: 10_000 });
    const href = await dashboardPage.quickLinkAssets.getAttribute('href');
    expect(href).toContain('/esgsi/asset-inventory/');
  });
});
