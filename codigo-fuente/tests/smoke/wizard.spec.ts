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
import { CONTEXT_SCOPE_SMOKE_MODULES } from '../../pages/ContextScopePage';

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

  test('Wizard Formalización es accesible', async ({ wizardPage }) => {
    await wizardPage.openModule(wizardPage.urls.formalization);
  });

  test('Los steps del Wizard son accesibles vía sidebar expandido', async ({ wizardPage }) => {
    await wizardPage.gotoWelcome();
    // El grupo Wizard en el sidebar debe expandirse para revelar los sub-links
    await wizardPage.expandWizardGroup();
    await expect(wizardPage.stepManagement).toBeVisible({ timeout: 5_000 });
    await expect(wizardPage.stepFormalization).toBeVisible({ timeout: 5_000 });
  });
});

// ── Contexto y Alcance ─────────────────────────────────────────────────
test.describe('Contexto y Alcance @smoke @context-scope', () => {

  for (const mod of CONTEXT_SCOPE_SMOKE_MODULES) {
    test(`"${mod.label}" carga sin errores`, async ({ contextScopePage }) => {
      await contextScopePage.openModule(mod.url);
    });
  }

  test('Alcance del SGSI muestra tabla de versiones', async ({ contextScopePage }) => {
    await contextScopePage.openModule(contextScopePage.scopeUrl);
    const headers = await contextScopePage.getTableHeaders();
    const hasVersion = headers.some(h => h.includes('Versión') || h.includes('Estado') || h.includes('Fecha'));
    expect(hasVersion).toBe(true);
  });

  test('KPIs del SGSI tiene botón "Nueva versión"', async ({ contextScopePage }) => {
    await contextScopePage.open(contextScopePage.kpiUrl);
    await expect(contextScopePage.buttonByText('Nueva versión')).toBeVisible({ timeout: 10_000 });
  });

  test('Alcance del SGSI tiene botón "Nueva Versión"', async ({ contextScopePage }) => {
    await contextScopePage.open(contextScopePage.scopeUrl);
    await expect(contextScopePage.buttonByText(/Nueva Versión|Nueva versión/i)).toBeVisible({ timeout: 10_000 });
  });
});
