import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEventReport, CONFIRM_DEFAULT, DISCARD_DEFAULT, DISCARD_TYPES,
} from '../../helpers/incidentTestData';
import {
  LONG_TEXT_500, LONG_TEXT_2000, LONG_SEARCH_500, WHITESPACE_ONLY,
  RCA_MAX_TEXT, EVE_CODE_PATTERN, INC_CODE_PATTERN,
} from '../../helpers/incidentBoundaryData';

describe('incidentTestData: construcción de eventos', () => {
  test('buildEventReport entrega todos los campos con valores por defecto', () => {
    const r = buildEventReport();
    assert.ok(r.summary.includes('INC Auto'));
    assert.equal(r.perceivedImpact, 'Medio');
    for (const k of ['location', 'detectionDetail', 'actionTaken'] as const) assert.ok(r[k].length > 10);
  });
  test('buildEventReport respeta los valores sobrescritos', () => {
    const r = buildEventReport({ summary: 'Resumen propio', perceivedImpact: 'Alto' });
    assert.equal(r.summary, 'Resumen propio');
    assert.equal(r.perceivedImpact, 'Alto');
  });
  test('el tipo de descarte por defecto está en el catálogo de tipos', () => {
    assert.ok(DISCARD_TYPES.includes(DISCARD_DEFAULT.type));
    assert.equal(new Set(DISCARD_TYPES).size, DISCARD_TYPES.length);
  });
  test('la confirmación por defecto trae justificación y severidad válida', () => {
    assert.ok(CONFIRM_DEFAULT.justification.length > 20);
    assert.ok(['Baja', 'Media', 'Alta', 'Crítica'].includes(CONFIRM_DEFAULT.severity));
  });
});

describe('incidentBoundaryData: datos límite', () => {
  test('los textos largos miden exactamente lo declarado', () => {
    assert.equal(LONG_TEXT_500.length, 500);
    assert.equal(LONG_TEXT_2000.length, 2000);
    assert.equal(LONG_SEARCH_500.length, 500);
    assert.equal(RCA_MAX_TEXT.length, 5000);
  });
  test('el texto de solo espacios queda vacío al recortarlo', () => {
    assert.equal(WHITESPACE_ONLY.trim(), '');
  });
  test('los patrones de código reconocen EVE e INC y rechazan otros', () => {
    assert.match('EVE-2026-001', EVE_CODE_PATTERN);
    assert.match('inc-2026-1234', INC_CODE_PATTERN);
    assert.doesNotMatch('EVE-26-1', EVE_CODE_PATTERN);
    assert.doesNotMatch('INC-2026-001', EVE_CODE_PATTERN);
  });
});
