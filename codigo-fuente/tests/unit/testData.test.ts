import { test, describe, mock, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { qaTag, qaLabel } from '../../helpers/testData';

describe('testData: etiquetas únicas para datos de prueba', () => {
  afterEach(() => mock.timers.reset());

  test('UT-TD-01 qaTag usa el prefijo por defecto QA y la marca de tiempo', () => {
    mock.timers.enable({ apis: ['Date'], now: 1700000000000 });
    assert.equal(qaTag(), '[QA-1700000000000]');
  });
  test('UT-TD-02 qaTag acepta un prefijo personalizado', () => {
    mock.timers.enable({ apis: ['Date'], now: 5 });
    assert.equal(qaTag('INC'), '[INC-5]');
  });
  test('UT-TD-03 qaLabel combina prefijo, "Auto" y la marca de tiempo', () => {
    mock.timers.enable({ apis: ['Date'], now: 42 });
    assert.equal(qaLabel(), 'QA Auto 42');
    assert.equal(qaLabel('RISK'), 'RISK Auto 42');
  });
  test('UT-TD-04 dos etiquetas en instantes distintos no colisionan', () => {
    mock.timers.enable({ apis: ['Date'], now: 1 });
    const a = qaTag();
    mock.timers.setTime(2);
    assert.notEqual(a, qaTag());
  });
});
