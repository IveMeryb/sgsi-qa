import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEventReport, CONFIRM_DEFAULT, DISCARD_DEFAULT, DISCARD_TYPES, RCA_DEFAULT,
} from '../../helpers/incidentTestData';
import {
  LONG_TEXT_500, LONG_TEXT_2000, LONG_SEARCH_500, WHITESPACE_ONLY,
  RCA_MAX_TEXT, EVE_CODE_PATTERN, INC_CODE_PATTERN,
} from '../../helpers/incidentBoundaryData';
import { getGovernanceSearchTerms } from '../../helpers/incidentRoles';

describe('incidentTestData: construcción de eventos', () => {
  test('UT-INC-01 buildEventReport entrega todos los campos con valores por defecto', () => {
    const r = buildEventReport();
    assert.ok(r.summary.includes('INC Auto'));
    assert.equal(r.perceivedImpact, 'Medio');
    for (const k of ['location', 'detectionDetail', 'actionTaken'] as const) assert.ok(r[k].length > 10);
  });
  test('UT-INC-02 buildEventReport respeta los valores sobrescritos', () => {
    const r = buildEventReport({ summary: 'Resumen propio', perceivedImpact: 'Alto' });
    assert.equal(r.summary, 'Resumen propio');
    assert.equal(r.perceivedImpact, 'Alto');
  });
  test('UT-INC-03 el tipo de descarte por defecto está en el catálogo y no hay repetidos', () => {
    assert.ok(DISCARD_TYPES.includes(DISCARD_DEFAULT.type));
    assert.equal(new Set(DISCARD_TYPES).size, DISCARD_TYPES.length);
  });
  test('UT-INC-04 la confirmación por defecto trae justificación y severidad válida', () => {
    assert.ok(CONFIRM_DEFAULT.justification.length > 20);
    assert.ok(['Baja', 'Media', 'Alta', 'Crítica'].includes(CONFIRM_DEFAULT.severity));
  });
  test('UT-INC-05 el análisis de causa raíz por defecto tiene resumen, causa y lecciones', () => {
    assert.ok(RCA_DEFAULT.summary.length > 20);
    assert.ok(RCA_DEFAULT.rootCause.length > 20);
    assert.ok(RCA_DEFAULT.lessonsLearned.length > 20);
  });
  test('UT-INC-06 dos eventos generados con instantes distintos tienen resumen distinto', async () => {
    const a = buildEventReport().summary;
    await new Promise((r) => setTimeout(r, 5));
    assert.notEqual(a, buildEventReport().summary);
  });
});

describe('incidentBoundaryData: datos límite', () => {
  test('UT-BND-01 los textos largos miden exactamente lo declarado', () => {
    assert.equal(LONG_TEXT_500.length, 500);
    assert.equal(LONG_TEXT_2000.length, 2000);
    assert.equal(LONG_SEARCH_500.length, 500);
    assert.equal(RCA_MAX_TEXT.length, 5000);
  });
  test('UT-BND-02 el texto de solo espacios queda vacío al recortarlo', () => {
    assert.equal(WHITESPACE_ONLY.trim(), '');
  });
  test('UT-BND-03 el patrón de eventos reconoce EVE y rechaza formatos incorrectos', () => {
    assert.match('EVE-2026-001', EVE_CODE_PATTERN);
    assert.doesNotMatch('EVE-26-1', EVE_CODE_PATTERN);
  });
  test('UT-BND-04 el patrón de incidentes reconoce INC sin distinguir mayúsculas', () => {
    assert.match('inc-2026-1234', INC_CODE_PATTERN);
    assert.doesNotMatch('EVE-2026-001', INC_CODE_PATTERN);
  });
});

describe('incidentRoles: personas de gobernanza', () => {
  const KEYS = ['INCIDENT_INVESTIGATOR_SEARCH', 'INCIDENT_REVIEWER_SEARCH', 'INCIDENT_CONTROLLER_SEARCH'];
  let saved: Record<string, string | undefined>;
  beforeEach(() => { saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]])); KEYS.forEach((k) => delete process.env[k]); });
  afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; } });

  test('UT-ROL-01 sin variables de entorno entrega los valores por defecto', () => {
    const t = getGovernanceSearchTerms();
    assert.deepEqual(Object.keys(t).sort(), ['controller', 'investigator', 'reviewer']);
    for (const v of Object.values(t)) assert.ok(v.length > 0);
  });
  test('UT-ROL-02 las variables de entorno reemplazan los valores por defecto', () => {
    process.env.INCIDENT_INVESTIGATOR_SEARCH = 'persona-a';
    process.env.INCIDENT_REVIEWER_SEARCH = 'persona-b';
    process.env.INCIDENT_CONTROLLER_SEARCH = 'persona-c';
    assert.deepEqual(getGovernanceSearchTerms(), { investigator: 'persona-a', reviewer: 'persona-b', controller: 'persona-c' });
  });
});
