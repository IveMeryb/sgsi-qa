import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { TYPICAL_DEFECTS, DEFECTS_BY_CATEGORY } from '../../helpers/defectMatrix';

describe('defectMatrix: catálogo de patrones de defecto', () => {
  test('UT-DEF-01 los identificadores son únicos', () => {
    const ids = TYPICAL_DEFECTS.map((d) => d.id);
    assert.equal(new Set(ids).size, ids.length);
  });
  test('UT-DEF-02 todo patrón tiene los campos obligatorios completos', () => {
    for (const d of TYPICAL_DEFECTS) {
      for (const k of ['id', 'name', 'symptom', 'edgeCase'] as const) assert.ok(d[k].trim().length > 0, `${d.id}.${k}`);
      assert.ok(d.modules.length > 0, d.id);
    }
  });
  test('UT-DEF-03 la severidad pertenece al conjunto permitido', () => {
    for (const d of TYPICAL_DEFECTS) assert.ok(['Crítica', 'Alta', 'Media', 'Baja'].includes(d.severity), d.id);
  });
  test('UT-DEF-04 la etiqueta de la prueba asociada empieza con @', () => {
    for (const d of TYPICAL_DEFECTS.filter((x) => x.grepTag)) assert.ok(d.grepTag!.startsWith('@'), d.id);
  });
  test('UT-DEF-05 el catálogo no está vacío', () => {
    assert.ok(TYPICAL_DEFECTS.length > 0);
  });
  test('UT-DEF-06 las categorías declaradas existen en el agrupado', () => {
    for (const d of TYPICAL_DEFECTS) assert.ok(DEFECTS_BY_CATEGORY[d.category].includes(d));
  });
  test('UT-DEF-07 el agrupado por categoría conserva todos los patrones', () => {
    const total = Object.values(DEFECTS_BY_CATEGORY).reduce((n, l) => n + l.length, 0);
    assert.equal(total, TYPICAL_DEFECTS.length);
  });
  test('UT-DEF-08 cada patrón queda en la categoría que declara', () => {
    for (const [cat, list] of Object.entries(DEFECTS_BY_CATEGORY)) for (const d of list) assert.equal(d.category, cat);
  });
});
