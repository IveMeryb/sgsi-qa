/**
 * @smoke @wizard @context-scope
 * Smoke tests del Wizard y de las sub-secciones de Contexto y Alcance.
 * Cada módulo se verifica una sola vez: las pantallas con contenido propio lo comprueban
 * (lo que implica que cargaron) y las demás se recorren con una prueba de carga por módulo.
 */
import { test, expect } from '../../fixtures/auth.fixture';
import { CONTEXT_SCOPE_LOAD_MODULES } from '../../pages/ContextScopePage';

// ── Wizard ─────────────────────────────────────────────────────────────
test.describe('US-010 · Suite de regresión: Wizard de implementación @smoke @wizard', { tag: '@US-010' }, () => {

  test('Dado un administrador autenticado, cuando abre el Wizard, entonces ve la bienvenida con los 3 niveles de implementación', async ({ wizardPage }) => {
    await wizardPage.gotoWelcome();
    await expect(wizardPage.welcomeTitle).toBeVisible({ timeout: 10_000 });
    await wizardPage.expectOnRoute(wizardPage.urls.welcome);
    const titles = await wizardPage.getLevelCardTitles();
    expect(titles.length).toBe(3);
    expect(titles.join(' ')).toMatch(/Diagnóstico|Activos|Puesta/);
  });

  test('Dado un administrador autenticado, cuando abre el nivel de Contexto, entonces puede revisar cada sección', async ({ wizardPage }) => {
    await wizardPage.gotoContext();
    await expect(wizardPage.contextTitle).toBeVisible({ timeout: 10_000 });
    await wizardPage.expectOnRoute(wizardPage.urls.context);
    await expect(wizardPage.reviewSectionBtn).toBeVisible({ timeout: 10_000 });
  });

  test('Dado un administrador autenticado, cuando abre el nivel de Activos y Riesgos, entonces ve el progreso del Nivel 2', async ({ wizardPage }) => {
    await wizardPage.gotoManagement();
    await expect(wizardPage.managementTitle).toBeVisible({ timeout: 10_000 });
    await wizardPage.expectOnRoute(wizardPage.urls.management);
    await expect(wizardPage.level2Heading).toBeVisible({ timeout: 10_000 });
    await expect(wizardPage.progressIndicator).toBeVisible({ timeout: 10_000 });
  });

  test('Dado un administrador autenticado, cuando abre el nivel de Formalización, entonces el nivel está disponible', async ({ wizardPage }) => {
    await wizardPage.openModule(wizardPage.urls.formalization);
  });

  test('Dado un administrador autenticado, cuando expande el Wizard en el menú lateral, entonces ve los pasos para avanzar', async ({ wizardPage }) => {
    await wizardPage.gotoWelcome();
    await wizardPage.expandWizardGroup();
    await expect(wizardPage.stepManagement).toBeVisible({ timeout: 5_000 });
    await expect(wizardPage.stepFormalization).toBeVisible({ timeout: 5_000 });
  });
});

// ── Contexto y Alcance ─────────────────────────────────────────────────
test.describe('US-010 · Suite de regresión: Contexto y Alcance @smoke @context-scope', { tag: '@US-010' }, () => {

  for (const mod of CONTEXT_SCOPE_LOAD_MODULES) {
    test(`Dado un administrador autenticado, cuando abre «${mod.label}», entonces el módulo está disponible`, async ({ contextScopePage }) => {
      await contextScopePage.openModule(mod.url);
    });
  }

  test('Dado un administrador autenticado, cuando abre «Alcance del SGSI», entonces ve sus versiones y puede crear una nueva', async ({ contextScopePage }) => {
    await contextScopePage.openModule(contextScopePage.scopeUrl);
    const headers = await contextScopePage.getTableHeaders();
    expect(headers.some(h => h.includes('Versión') || h.includes('Estado') || h.includes('Fecha'))).toBe(true);
    await expect(contextScopePage.newVersionBtn).toBeVisible({ timeout: 10_000 });
  });

  test('Dado un administrador autenticado, cuando abre «KPIs del SGSI», entonces puede crear una nueva versión', async ({ contextScopePage }) => {
    await contextScopePage.openModule(contextScopePage.kpiUrl);
    await expect(contextScopePage.newVersionBtn).toBeVisible({ timeout: 10_000 });
  });
});
