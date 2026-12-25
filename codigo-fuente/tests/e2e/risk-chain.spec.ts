/**
 * @e2e @risk-chain
 * Recorridos de extremo a extremo entre módulos relacionados.
 *
 * Cada recorrido es una sola prueba con pasos: lo que se verifica es la secuencia entre módulos
 * y que cada etapa muestre datos. El detalle de cada módulo se prueba en las capas de humo y regresión.
 *
 *   Cadena de riesgos:  Activos → Amenazas → Matriz de riesgos → Riesgos organizacionales → Plan de tratamiento
 *   Cadena de KPIs:     KPIs del SGSI → Dashboard
 */
import { test, expect } from '../../fixtures/auth.fixture';

test.describe('Recorridos de extremo a extremo @e2e @risk-chain', () => {

  test('US-002 · Dado un analista de riesgos, cuando recorre activos, amenazas, matriz, riesgos organizacionales y tratamiento, entonces cada etapa responde con sus datos', { tag: '@US-002' }, async ({ assetsPage, threatsPage, risksPage }) => {
    await test.step('Inventario de activos con datos', async () => {
      await assetsPage.goto();
      await assetsPage.expectTableHasRows();
    });
    await test.step('Amenazas y vulnerabilidades', async () => {
      await threatsPage.openModule(threatsPage.url);
    });
    await test.step('Matriz de riesgos con filas', async () => {
      await risksPage.openModule(risksPage.urls.matrix);
      await risksPage.expectTableHasRows();
    });
    await test.step('Riesgos organizacionales', async () => {
      await risksPage.openModule(risksPage.urls.organizational);
    });
    await test.step('Plan de tratamiento de riesgos', async () => {
      await risksPage.openModule(risksPage.urls.treatment);
    });
  });

  test('US-010 · Dado un administrador, cuando revisa los KPIs publicados y luego el dashboard, entonces el dashboard refleja los KPIs', { tag: '@US-010' }, async ({ kpisPage, dashboardPage }) => {
    await test.step('KPIs del SGSI con nombre y versión publicada', async () => {
      await kpisPage.goto();
      expect((await kpisPage.getKpiNames()).length).toBeGreaterThan(0);
      await expect(kpisPage.publishedBadge).toBeVisible({ timeout: 10_000 });
    });
    await test.step('Dashboard con tarjetas de KPI', async () => {
      await dashboardPage.goto();
      expect((await dashboardPage.getKpiCardTexts()).length).toBeGreaterThan(0);
    });
  });
});
