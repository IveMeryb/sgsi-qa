/**
 * @smoke @wizard @context-scope
 * Smoke tests del Wizard y todas las sub-secciones de Contexto y Alcance.
 *
 * Rutas verificadas:
 *   Wizard:
 *     /esgsi/wizard/welcome/
 *     /esgsi/wizard/context/
 *     /esgsi/wizard/management/
 *     /esgsi/wizard/formalization/
 *   Contexto y Alcance:
 *     /esgsi/context-scope/organizational-context/
 *     /esgsi/context-scope/foda/
 *     /esgsi/context-scope/pestel/
 *     /esgsi/context-scope/executive-summary/
 *     /esgsi/context-scope/scope/
 *     /esgsi/context-scope/strategic-objective/
 *     /esgsi/context-scope/kpi/
 *     /esgsi/context-scope/monitoring-results/
 */
import { test, expect } from '../../fixtures/auth.fixture';
import { expectNoServerError } from '../../helpers/pageHealth';

// ── Wizard ─────────────────────────────────────────────────────────────
test.describe('Wizard @smoke @wizard', () => {

  test('Wizard Welcome carga correctamente', async ({ wizardPage }) => {
    await wizardPage.gotoWelcome();
    await expect(wizardPage.welcomeTitle).toBeVisible({ timeout: 10_000 });
    expect(wizardPage.page.url()).toContain('/esgsi/wizard/welcome/');
  });

  test('Wizard Welcome muestra las 3 tarjetas de nivel', async ({ wizardPage }) => {
    await wizardPage.gotoWelcome();
    const titles = await wizardPage.getLevelCardTitles();
    expect(titles.length).toBe(3);
    expect(titles.join(' ')).toMatch(/Diagnóstico|Activos|Puesta/);
  });

  test('Wizard Contexto carga y muestra secciones', async ({ wizardPage }) => {
    await wizardPage.gotoContext();
    await expect(wizardPage.contextTitle).toBeVisible({ timeout: 10_000 });
    expect(wizardPage.page.url()).toContain('/esgsi/wizard/context/');
  });

  test('Wizard Contexto muestra botones "Revisar Sección"', async ({ wizardPage }) => {
    await wizardPage.gotoContext();
    await expect(wizardPage.reviewSectionBtn).toBeVisible({ timeout: 10_000 });
  });

  test('Wizard Activos y Riesgos carga correctamente', async ({ wizardPage }) => {
    await wizardPage.gotoManagement();
    await expect(wizardPage.managementTitle).toBeVisible({ timeout: 10_000 });
    expect(wizardPage.page.url()).toContain('/esgsi/wizard/management/');
  });

  test('Wizard Activos y Riesgos muestra progreso del Nivel 2', async ({ wizardPage }) => {
    await wizardPage.gotoManagement();
    await expect(wizardPage.page.getByText(/Nivel 2/i).first()).toBeVisible({ timeout: 10_000 });
    await expect(wizardPage.page.getByText(/Secciones|En progreso/i).first()).toBeVisible({ timeout: 10_000 });
  });

  test('Wizard Formalización es accesible', async ({ page }) => {
    await page.goto('/esgsi/wizard/formalization/');
    await page.waitForLoadState('networkidle');
    expect(page.url()).toContain('/esgsi/wizard/formalization/');
    await expectNoServerError(page);
  });

  test('Los steps del Wizard son accesibles vía sidebar expandido', async ({ wizardPage, page }) => {
    await wizardPage.gotoWelcome();

    // El grupo Wizard en el sidebar debe expandirse para revelar los sub-links
    const wizardGroupBtn = page.locator('button').filter({ hasText: /^Wizard$/ });
    if (await wizardGroupBtn.isVisible({ timeout: 3_000 })) {
      await wizardGroupBtn.click();
      await page.waitForTimeout(500);
    }

    await expect(wizardPage.stepContext).toBeVisible({ timeout: 8_000 });
    await expect(wizardPage.stepManagement).toBeVisible({ timeout: 5_000 });
    await expect(wizardPage.stepFormalization).toBeVisible({ timeout: 5_000 });
  });
});

// ── Contexto y Alcance ─────────────────────────────────────────────────
test.describe('Contexto y Alcance @smoke @context-scope', () => {

  const routes: Array<{ label: string; url: string; heading?: RegExp }> = [
    { label: 'Contexto organizacional', url: '/esgsi/context-scope/organizational-context/' },
    { label: 'Análisis FODA',           url: '/esgsi/context-scope/foda/' },
    { label: 'PESTEL',                  url: '/esgsi/context-scope/pestel/' },
    { label: 'Resumen Ejecutivo',        url: '/esgsi/context-scope/executive-summary/' },
    { label: 'Alcance del SGSI',         url: '/esgsi/context-scope/scope/' },
    { label: 'Objetivos Estratégicos',   url: '/esgsi/context-scope/strategic-objective/' },
    { label: 'KPIs del SGSI',              url: '/esgsi/context-scope/kpi/' },
    { label: 'Seguimiento y Resultados', url: '/esgsi/context-scope/monitoring-results/' },
  ];

  for (const route of routes) {
    test(`"${route.label}" carga sin errores`, async ({ page }) => {
      await page.goto(route.url);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);

      // La página no debe redirigir a login
      expect(page.url()).not.toContain('/app/');
      expect(page.url()).toContain(route.url.replace(/^\//, ''));

      // El sidebar debe estar presente — indica que la app cargó correctamente
      await expect(page.locator('button').filter({ hasText: 'Wizard' })).toBeVisible({ timeout: 8_000 });
      await expectNoServerError(page);
    });
  }

  test('Alcance del SGSI muestra tabla de versiones', async ({ page }) => {
    await page.goto('/esgsi/context-scope/scope/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);
    const headers = await page.locator('th').allTextContents();
    const hasVersion = headers.some(h => h.includes('Versión') || h.includes('Estado') || h.includes('Fecha'));
    expect(hasVersion).toBe(true);
  });

  test('KPIs del SGSI tiene botón "Nueva versión"', async ({ page }) => {
    await page.goto('/esgsi/context-scope/kpi/');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('button', { hasText: 'Nueva versión' })).toBeVisible({ timeout: 10_000 });
  });

  test('Alcance del SGSI tiene botón "Nueva Versión"', async ({ page }) => {
    await page.goto('/esgsi/context-scope/scope/');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('button', { hasText: /Nueva Versión|Nueva versión/i })).toBeVisible({ timeout: 10_000 });
  });
});
