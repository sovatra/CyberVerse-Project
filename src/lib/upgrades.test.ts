import assert from 'node:assert/strict';
import test from 'node:test';
import { isValidPublicDomainSyntax, normalizeDomainInput } from './domainDiagnostics.ts';
import {
  buildIncidentCsv,
  buildIncidentTimeline,
  escapeCsvCell,
  getChecklistForIncident,
} from './incidentResponse.ts';
import type { ThreatEvent } from './types.ts';

const sampleThreat: ThreatEvent = {
  id: 'INC-9001',
  timestamp: '2026-12-20T01:00:00Z',
  severity: 'critical',
  category: 'SQL Injection',
  title: '=HYPERLINK("evil") Probe on /api/v2/orders',
  sourceIp: '203.0.113.84',
  targetAsset: 'api-core-01.app.internal',
  sensor: 'WAF-Edge-01',
  status: 'open',
  assignee: 'Elena Vance',
  summary: 'Blocked UNION SELECT injection attempt.',
  recommendedAction: 'Confirm parameterized queries.',
  matchedRuleId: 'RULE-01',
};

test('normalizeDomainInput strips protocol, path, port, trailing dot', () => {
  assert.equal(normalizeDomainInput('https://Example.COM:443/status?a=1.'), 'example.com');
  assert.equal(normalizeDomainInput('  http://sub.domain.org/foo#bar '), 'sub.domain.org');
});

test('isValidPublicDomainSyntax rejects local/private/IP/credential targets', () => {
  assert.equal(isValidPublicDomainSyntax('example.com').ok, true);
  assert.equal(isValidPublicDomainSyntax('localhost').ok, false);
  assert.equal(isValidPublicDomainSyntax('app.internal').ok, false);
  assert.equal(isValidPublicDomainSyntax('127.0.0.1').ok, false);
  assert.equal(isValidPublicDomainSyntax('169.254.169.254').ok, false);
  assert.equal(isValidPublicDomainSyntax('user:pass@example.com').ok, false);
});

test('escapeCsvCell neutralizes spreadsheet formula prefixes', () => {
  assert.equal(escapeCsvCell('=1+1'), `"'=1+1"`);
  assert.equal(escapeCsvCell('+CMD'), `"'+CMD"`);
  assert.equal(escapeCsvCell('Safe "quoted" value'), `\"Safe \"\"quoted\"\" value\"`);
});

test('incidentResponse generates playbook, timeline, and CSV safely', () => {
  const checklist = getChecklistForIncident(sampleThreat);
  assert.ok(checklist.length >= 3);

  const timeline = buildIncidentTimeline(sampleThreat, [], [checklist[0].id], 'en');
  assert.ok(timeline.some((t) => t.kind === 'detected'));
  assert.ok(timeline.some((t) => t.kind === 'rule'));
  assert.ok(timeline.some((t) => t.kind === 'checklist'));

  const csv = buildIncidentCsv(sampleThreat, [checklist[0].id], 'en');
  assert.ok(csv.includes(`"'=HYPERLINK`));
  assert.ok(csv.includes(`"1/${checklist.length}"`));
});
