/**
 * @regression @risks @planning @soa
 * Regresión de Gestión de Riesgos, Planificación y Recursos, y Controles y SoA.
 * Cada módulo se verifica una sola vez: los que tienen contenido propio lo comprueban
 * (lo que implica que cargaron) y los demás se verifican por carga.
 */
import { test } from '../../fixtures/auth.fixture';
import { RISK_LOAD_MODULES } from '../../pages/RisksPage';
import { PLANNING_LOAD_MODULES } from '../../pages/PlanningPage';

// ── Gestión de riesgos ─────────────────────────────────────────────────
test.describe('US-002 · Evaluar riesgos (RF-002) @regression @risks', { tag: '@US-002' }, () => {

  for (const mod of RISK_LOAD_MODULES) {
    test(`Dado un analista de riesgos autenticado, cuando abre «${mod.label}», entonces el módulo está disponible`, async ({ risksPage }) => {
      await risksPage.openModule(mod.url);
    });
  }

  test('Dado un analista de riesgos autenticado, cuando abre la matriz de riesgos, entonces ve los riesgos evaluados', async ({ risksPage }) => {
    await risksPage.openModule(risksPage.urls.matrix);
    await risksPage.expectTableHasRows();
  });
});

// ── Planificación y Recursos del SGSI ─────────────────────────────────
test.describe('US-010 · Suite de regresión: Planificación y Recursos del SGSI @regression @planning', { tag: '@US-010' }, () => {

  for (const mod of PLANNING_LOAD_MODULES) {
    test(`Dado un administrador autenticado, cuando abre «${mod.label}», entonces el módulo está disponible`, async ({ planningPage }) => {
      await planningPage.openModule(mod.url);
    });
  }

  test('Dado un administrador autenticado, cuando abre «Iniciativas del SGSI», entonces ve las iniciativas registradas', async ({ planningPage }) => {
    await planningPage.openModule(planningPage.urls.initiative);
    await planningPage.expectTableHasRows();
  });
});

// ── Controles y SoA ────────────────────────────────────────────────────
test.describe('US-008 · Catálogo de controles del Anexo A (RF-008) @regression @soa', { tag: '@US-008' }, () => {

  test('Dado un responsable de seguridad autenticado, cuando abre la Declaración de Aplicabilidad, entonces ve el catálogo de controles del Anexo A', async ({ soaPage }) => {
    await soaPage.openModule(soaPage.urls.applicability);
    await soaPage.expectControlCodesListed();
  });

  test('Dado un responsable de seguridad autenticado, cuando abre el vínculo entre riesgos y controles, entonces el módulo está disponible', async ({ soaPage }) => {
    await soaPage.openModule(soaPage.urls.riskLinkage);
  });
});
