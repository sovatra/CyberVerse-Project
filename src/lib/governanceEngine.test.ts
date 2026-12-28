import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildGovernanceCsv,
  computeGovernanceReadiness,
  computeRoeStatus,
  DEFAULT_GOVERNANCE_CONTROLS,
  exportRuleAsSigmaYaml,
  validateRoeDraft,
} from './governanceEngine';

test('computeGovernanceReadiness calculates percentage excluding not_applicable controls', () => {
  const sample = DEFAULT_GOVERNANCE_CONTROLS.slice(0, 4).map((c, idx) => ({
    ...c,
    status:
      idx === 0
        ? ('implemented' as const)
        : idx === 1
          ? ('in_progress' as const)
          : idx === 2
            ? ('not_applicable' as const)
            : ('not_started' as const),
  }));
  const res = computeGovernanceReadiness(sample);
  assert.equal(res.applicable, 3);
  assert.equal(res.implemented, 1);
  assert.equal(res.inProgress, 1);
  assert.equal(res.notApplicable, 1);
  assert.equal(res.readinessPct, 50);
});

test('buildGovernanceCsv neutralizes spreadsheet formula injection', () => {
  const csv = buildGovernanceCsv([
    { ...DEFAULT_GOVERNANCE_CONTROLS[0], owner: '=CMD|calc', status: 'implemented' },
  ]);
  assert.ok(csv.includes('"\'=CMD|calc"'));
});

test('validateRoeDraft enforces required fields and date ordering', () => {
  const badDate = validateRoeDraft({
    targetScope: 'example.com',
    authorizedBy: 'CTO',
    validFrom: '2026-12-30',
    validUntil: '2026-12-01',
    allowedTests: 'TLS Audit',
    emergencyContact: 'sec@example.com',
  });
  assert.equal(badDate.ok, false);

  const ok = validateRoeDraft({
    targetScope: 'example.com',
    authorizedBy: 'Security Director',
    validFrom: '2026-12-01',
    validUntil: '2026-12-31',
    allowedTests: 'Read-only TLS & header scan',
    emergencyContact: 'soc@example.com',
  });
  assert.equal(ok.ok, true);
  assert.equal(computeRoeStatus('2026-12-01', '2026-12-31', '2026-12-15'), 'active');
  assert.equal(computeRoeStatus('2026-12-01', '2026-12-31', '2027-01-05'), 'expired');
});

test('exportRuleAsSigmaYaml emits valid structured YAML fields', () => {
  const yaml = exportRuleAsSigmaYaml({
    id: 'RULE-01',
    name: 'Critical SQLi Alert',
    enabled: true,
    minSeverity: 'critical',
    category: 'SQL Injection',
    keyword: 'union select',
    channel: 'SIEM Webhook',
    autoEscalate: true,
    createdAt: '2026-12-27T00:00:00Z',
    triggerCount: 2,
  });
  assert.ok(yaml.includes('title: "Critical SQLi Alert"'));
  assert.ok(yaml.includes('level: critical'));
  assert.ok(yaml.includes('message|contains: "union select"'));
  assert.ok(yaml.includes('sla.auto_escalate'));
});
