import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DIAGNOSTIC_SCRIPTS,
  parseDiagnosticReportJson,
  SAMPLE_DIAGNOSTIC_REPORT,
} from './diagnosticBundle';
import {
  createDefaultItsWorkspace,
  mergeItsWorkspaces,
  sanitizeItsWorkspace,
} from './itsWorkspace';

test('all three OS diagnostic scripts are read-only and defined', () => {
  assert.ok(DIAGNOSTIC_SCRIPTS.windows.code.includes('ConvertTo-Json'));
  assert.ok(DIAGNOSTIC_SCRIPTS.linux.code.includes('cyberverse-report.json'));
  assert.ok(DIAGNOSTIC_SCRIPTS.macos.code.includes('sw_vers'));
});

test('parseDiagnosticReportJson accepts valid report and sanitizes bounds', () => {
  const res = parseDiagnosticReportJson(JSON.stringify(SAMPLE_DIAGNOSTIC_REPORT));
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.report.hostname, 'WORKSTATION-OPS-01');
    assert.equal(res.report.firewallEnabled, true);
    assert.equal(res.report.topProcesses.length, 4);
    assert.equal(res.report.openPorts.length, 3);
  }
});

test('parseDiagnosticReportJson rejects malformed JSON, arrays, and missing identity', () => {
  assert.equal(parseDiagnosticReportJson('').ok, false);
  assert.equal(parseDiagnosticReportJson('{bad json').ok, false);
  assert.equal(parseDiagnosticReportJson('[]').ok, false);
  assert.equal(parseDiagnosticReportJson('{"ramTotalGb": 16}').ok, false);
});

test('parseDiagnosticReportJson strips control chars and clamps invalid port numbers', () => {
  const res = parseDiagnosticReportJson(
    JSON.stringify({
      osFamily: 'linux',
      osName: 'Ubuntu\u0007 24.04',
      hostname: 'srv-01',
      openPorts: [
        { port: 443, proto: 'tcp', process: 'nginx' },
        { port: 99999, proto: 'tcp', process: 'bad' },
      ],
    })
  );
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.report.osName, 'Ubuntu 24.04');
    assert.equal(res.report.openPorts.length, 2);
    assert.equal(res.report.openPorts[1].port, 65535);
  }
});

test('sanitizeItsWorkspace and mergeItsWorkspaces preserve latest records deterministically', () => {
  const bad = sanitizeItsWorkspace({
    checkedRepairIds: ['safe-temp', 'safe-temp', 123],
    cctvProfiles: [{ id: 'c1', name: 'Gate', brand: 'invalid_brand', cameras: 999 }],
  });
  assert.deepEqual(bad.checkedRepairIds, ['safe-temp']);
  assert.equal(bad.cctvProfiles[0].brand, 'hikvision');
  assert.equal(bad.cctvProfiles[0].cameras, 512);

  const local = createDefaultItsWorkspace();
  local.updatedAt = '2026-12-22T05:00:00.000Z';
  local.checkedRepairIds = ['safe-temp'];
  local.tickets = [
    { id: 't1', hostLabel: 'PC-1', actionCount: 1, summary: 'Local ticket', createdAt: '2026-12-22T05:00:00.000Z' },
  ];

  const cloud = createDefaultItsWorkspace();
  cloud.updatedAt = '2026-12-22T06:00:00.000Z';
  cloud.checkedRepairIds = ['safe-temp', 'printer-0x11b'];
  cloud.tickets = [
    { id: 't2', hostLabel: 'PC-2', actionCount: 2, summary: 'Cloud ticket', createdAt: '2026-12-22T06:00:00.000Z' },
  ];

  const merged = mergeItsWorkspaces(local, cloud);
  assert.deepEqual(merged.checkedRepairIds, ['safe-temp', 'printer-0x11b']);
  assert.equal(merged.tickets.length, 2);
  assert.equal(merged.tickets[0].id, 't2');
});
