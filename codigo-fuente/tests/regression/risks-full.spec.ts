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
import { expectNoServerError, expectTableHasRows } from '../../helpers/pageHealth';

// ── Riesgos Aceptados ──────────────────────────────────────────────────
test.describe('Riesgos Aceptados @regression @risks', () => {

  test('Riesgos aceptados es accesible', async ({ page }) => {
    await page.goto('/esgsi/risk-management/accepted-risks/');
    await page.waitForLoadState('networkidle');
    expect(page.url()).toContain('/esgsi/risk-management/accepted-risks/');
    await expectNoServerError(page);
  });

  test('Riesgos aceptados no redirige a login', async ({ page }) => {
    await page.goto('/esgsi/risk-management/accepted-risks/');
    await page.waitForLoadState('networkidle');
    expect(page.url()).not.toContain('/app/');
  });

  test('Las 4 sub-secciones de riesgos son accesibles', async ({ risksPage }) => {
    const routes = [
      { fn: () => risksPage.gotoMatrix(),         url: '/esgsi/risk-management/risk-matrix/' },
      { fn: () => risksPage.gotoOrganizational(), url: '/esgsi/risk-management/organizational-risks/' },
      { fn: () => risksPage.gotoAccepted(),       url: '/esgsi/risk-management/accepted-risks/' },
      { fn: () => risksPage.gotoTreatment(),      url: '/esgsi/risk-treatment/' },
    ];
    for (const r of routes) {
      await r.fn();
      expect(risksPage.page.url()).toContain(r.url.replace(/^\//, ''));
      await expectNoServerError(risksPage.page);
    }
  });
});

// ── Planificación y Recursos del SGSI ─────────────────────────────────
test.describe('Planificación y Recursos del SGSI @regression @planning', () => {

  const planningRoutes = [
    { label: 'Iniciativas del SGSI',  url: '/esgsi/planning-resources/initiative/' },
    { label: 'Capacitaciones',        url: '/esgsi/planning-resources/training/' },
    { label: 'Revisión de Recursos',  url: '/esgsi/planning-resources/resource-review/' },
  ] as const;

  for (const route of planningRoutes) {
    test(`"${route.label}" carga correctamente`, async ({ page }) => {
      await page.goto(route.url);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);

      expect(page.url()).not.toContain('/app/');
      expect(page.url()).toContain(route.url.replace(/^\//, ''));
      // Verificar que no hay un error de servidor real (la página debe tener el sidebar/nav activo)
      await expect(page.locator('button').filter({ hasText: 'Wizard' })).toBeVisible({ timeout: 8_000 });
      await expectNoServerError(page);
    });
  }

  test('"Iniciativas del SGSI" muestra contenido real (no error de servidor)', async ({ page }) => {
    await page.goto('/esgsi/planning-resources/initiative/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);
    // La página carga con el sidebar de la app — indica sesión válida y página operativa
    await expect(page.locator('button').filter({ hasText: 'Wizard' })).toBeVisible({ timeout: 8_000 });
    // No redirige a login
    expect(page.url()).not.toContain('/app/');
    expect(page.url()).toContain('/esgsi/planning-resources/initiative/');
    await expectNoServerError(page);
    await expectTableHasRows(page);
  });

  test('Las 3 sub-secciones de Planificación son accesibles en secuencia', async ({ page }) => {
    const routes = [
      '/esgsi/planning-resources/initiative/',
      '/esgsi/planning-resources/training/',
      '/esgsi/planning-resources/resource-review/',
    ];
    for (const url of routes) {
      await page.goto(url);
      await page.waitForLoadState('networkidle');
      expect(page.url()).toContain(url.replace(/^\//, ''));
      await expectNoServerError(page);
    }
  });
});

// ── Controles y SoA ────────────────────────────────────────────────────
test.describe('Controles y SoA @regression @soa', () => {

  test('Declaración de Aplicabilidad (SoA) es accesible', async ({ page }) => {
    await page.goto('/esgsi/soa-controls/applicability-statement/');
    await page.waitForLoadState('networkidle');
    expect(page.url()).toContain('/esgsi/soa-controls/applicability-statement/');
    await expectNoServerError(page);
    // La SoA debe listar controles del Anexo A (códigos del tipo A.5.1)
    await expectTableHasRows(page);
    await expect(page.locator('table tbody')).toContainText(/A\.\d+\.\d+/);
  });

  test('Vínculo de Controles es accesible', async ({ page }) => {
    await page.goto('/esgsi/soa-controls/risk-control-linkage/');
    await page.waitForLoadState('networkidle');
    expect(page.url()).toContain('/esgsi/soa-controls/risk-control-linkage/');
    await expectNoServerError(page);
  });

  test('Vínculo de Controles no redirige a login', async ({ page }) => {
    await page.goto('/esgsi/soa-controls/risk-control-linkage/');
    await page.waitForLoadState('networkidle');
    expect(page.url()).not.toContain('/app/');
  });

  test('Ambas sub-secciones SoA se navegan sin errores', async ({ page }) => {
    const soaRoutes = [
      '/esgsi/soa-controls/applicability-statement/',
      '/esgsi/soa-controls/risk-control-linkage/',
    ];
    for (const url of soaRoutes) {
      await page.goto(url);
      await page.waitForLoadState('networkidle');
      expect(page.url()).toContain(url.replace(/^\//, ''));
      await expectNoServerError(page);
    }
  });
});
