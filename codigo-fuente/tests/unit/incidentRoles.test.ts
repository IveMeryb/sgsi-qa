import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { getGovernanceSearchTerms } from '../../helpers/incidentRoles';

const KEYS = ['INCIDENT_INVESTIGATOR_SEARCH', 'INCIDENT_REVIEWER_SEARCH', 'INCIDENT_CONTROLLER_SEARCH'];

describe('incidentRoles: personas de gobernanza', () => {
  let saved: Record<string, string | undefined>;
  beforeEach(() => { saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]])); KEYS.forEach((k) => delete process.env[k]); });
  afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; } });

  test('sin variables de entorno entrega los valores por defecto', () => {
    const t = getGovernanceSearchTerms();
    assert.deepEqual(Object.keys(t).sort(), ['controller', 'investigator', 'reviewer']);
    for (const v of Object.values(t)) assert.ok(v.length > 0);
  });
  test('las variables de entorno reemplazan los valores por defecto', () => {
    process.env.INCIDENT_INVESTIGATOR_SEARCH = 'persona-a';
    process.env.INCIDENT_REVIEWER_SEARCH = 'persona-b';
    process.env.INCIDENT_CONTROLLER_SEARCH = 'persona-c';
    assert.deepEqual(getGovernanceSearchTerms(), { investigator: 'persona-a', reviewer: 'persona-b', controller: 'persona-c' });
  });
  test('cada variable se aplica de forma independiente', () => {
    process.env.INCIDENT_REVIEWER_SEARCH = 'solo-revisor';
    const t = getGovernanceSearchTerms();
    assert.equal(t.reviewer, 'solo-revisor');
    assert.notEqual(t.investigator, 'solo-revisor');
  });
});
