import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  getDataForControl, SOA_DEFAULT, SOA_IMPLEMENTED, SOA_MINIMAL,
  SOA_JUSTIFICATIONS_BY_DOMAIN, SOA_SCENARIOS,
} from '../../helpers/soaTestData';

describe('soaTestData: datos del modal "Completar control"', () => {
  test('un control sin dominio conocido recibe los datos por defecto', () => {
    assert.deepEqual(getDataForControl('Z.99'), SOA_DEFAULT);
  });
  test('un control cuyo código parte con un dominio recibe su justificación', () => {
    const domain = Object.keys(SOA_JUSTIFICATIONS_BY_DOMAIN)[0];
    const r = getDataForControl(`${domain}.1`);
    assert.equal(r.justification, SOA_JUSTIFICATIONS_BY_DOMAIN[domain].justification);
  });
  test('se conservan las razones e implementación por defecto al especializar', () => {
    const domain = Object.keys(SOA_JUSTIFICATIONS_BY_DOMAIN)[0];
    const r = getDataForControl(`${domain}.2`);
    assert.deepEqual(r.reasons, SOA_DEFAULT.reasons);
    assert.equal(r.implementation, SOA_DEFAULT.implementation);
  });
  test('la búsqueda por nombre solo aplica a palabras clave de más de 3 caracteres', () => {
    assert.deepEqual(getDataForControl('Z.99', 'texto cualquiera'), SOA_DEFAULT);
  });
  test('los tres escenarios apuntan a conjuntos de datos distintos', () => {
    assert.equal(SOA_SCENARIOS.firstPass.data, SOA_DEFAULT);
    assert.equal(SOA_SCENARIOS.allImplemented.data, SOA_IMPLEMENTED);
    assert.equal(SOA_SCENARIOS.minimal.data, SOA_MINIMAL);
  });
  test('cada dominio define justificación, alcance y notas no vacíos', () => {
    for (const [k, v] of Object.entries(SOA_JUSTIFICATIONS_BY_DOMAIN)) {
      assert.ok(v.justification.length > 10, k);
      assert.ok((v.governanceScope ?? "").length > 5, k);
      assert.ok((v.remediationNotes ?? "").length > 5, k);
    }
  });
});
