import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  E2E_MODULE_CATALOG, catalogDocFlowWithoutDedicatedSpec, catalogModuleJourney, getE2eModule,
} from '../../helpers/e2eModuleCatalog';
import { DOC_FLOW_E2E_MODULES, ENV_APPROVERS } from '../../helpers/docFlowModuleHelpers';

describe('e2eModuleCatalog: catálogo de módulos E2E', () => {
  test('los identificadores y slugs son únicos', () => {
    const ids = E2E_MODULE_CATALOG.map((m) => m.id);
    const slugs = E2E_MODULE_CATALOG.map((m) => m.slug);
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(new Set(slugs).size, slugs.length);
  });
  test('toda entrada declara nombre, ruta del SGSI y estrategia válida', () => {
    const valid = ['doc_flow_full', 'doc_flow_custom', 'module_journey', 'multi_role'];
    for (const m of E2E_MODULE_CATALOG) {
      assert.ok(m.name.length > 0, m.id);
      assert.ok(m.url.startsWith('/'), m.id);
      assert.ok(valid.includes(m.strategy), m.id);
    }
  });
  test('getE2eModule encuentra una entrada existente y devuelve undefined si no existe', () => {
    const first = E2E_MODULE_CATALOG[0];
    assert.equal(getE2eModule(first.id), first);
    assert.equal(getE2eModule('no-existe'), undefined);
  });
  test('catalogModuleJourney devuelve solo recorridos de módulo', () => {
    const list = catalogModuleJourney();
    assert.ok(list.every((m) => m.strategy === 'module_journey'));
  });
  test('catalogDocFlowWithoutDedicatedSpec devuelve solo flujos completos con configuración', () => {
    const list = catalogDocFlowWithoutDedicatedSpec();
    assert.ok(list.every((m) => m.strategy === 'doc_flow_full' && m.config));
  });
});

describe('docFlowModuleHelpers: configuración de módulos del flujo documental', () => {
  test('cada módulo declara nombre, ruta, tipo de entidad y patrones', () => {
    for (const m of DOC_FLOW_E2E_MODULES) {
      assert.ok(m.name.length > 0);
      assert.ok(m.url.startsWith('/'), m.name);
      assert.ok(m.entityType.length > 0, m.name);
      assert.ok(m.inboxFilter instanceof RegExp, m.name);
      assert.ok(m.publishButton instanceof RegExp, m.name);
    }
  });
  test('los módulos del flujo E2E no se repiten', () => {
    const names = DOC_FLOW_E2E_MODULES.map((m) => m.name);
    assert.equal(new Set(names).size, names.length);
  });
  test('los patrones de aprobadores son expresiones regulares distintas', () => {
    const { admin, reviewer, approver } = ENV_APPROVERS;
    assert.ok(admin instanceof RegExp && reviewer instanceof RegExp && approver instanceof RegExp);
    assert.equal(new Set([admin.source, reviewer.source, approver.source]).size, 3);
  });
});
