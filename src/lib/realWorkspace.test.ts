import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildScanTrendPoints,
  createDefaultSecurityWorkspace,
  mergeSecurityWorkspaces,
  scanHistoryToNetworkNodes,
  validateWebhookUrl,
} from './realWorkspace.ts';

test('validateWebhookUrl allows public HTTPS Slack/Discord/generic webhooks and blocks unsafe targets', () => {
  const slack = validateWebhookUrl('https://hooks.slack.com/services/T000/B000/XXXX');
  assert.equal(slack.ok, true);
  if (slack.ok) assert.equal(slack.provider, 'slack');

  const discord = validateWebhookUrl('https://discord.com/api/webhooks/12345/abcdef');
  assert.equal(discord.ok, true);
  if (discord.ok) assert.equal(discord.provider, 'discord');

  const generic = validateWebhookUrl('https://alerts.example.org/hook');
  assert.equal(generic.ok, true);
  if (generic.ok) assert.equal(generic.provider, 'generic');

  assert.equal(validateWebhookUrl('http://hooks.slack.com/services/a/b/c').ok, false);
  assert.equal(validateWebhookUrl('https://localhost/hook').ok, false);
  assert.equal(validateWebhookUrl('https://127.0.0.1/hook').ok, false);
  assert.equal(validateWebhookUrl('https://169.254.169.254/latest/meta-data').ok, false);
  assert.equal(validateWebhookUrl('https://10.0.0.5/hook').ok, false);
  assert.equal(validateWebhookUrl('https://internal.corp.internal/hook').ok, false);
});

test('buildScanTrendPoints aggregates real scan history accurately without fabricating data', () => {
  const now = Date.parse('2026-12-23T12:00:00Z');
  const points = buildScanTrendPoints(
    [
      {
        id: '1',
        kind: 'tls',
        target: 'example.com',
        score: 90,
        findingsCount: 1,
        severity: 'low',
        summary: 'A',
        createdAt: '2026-12-23T08:00:00Z',
      },
      {
        id: '2',
        kind: 'cve',
        target: 'lodash@4.17.19',
        score: 50,
        findingsCount: 4,
        severity: 'high',
        summary: '4 CVEs',
        createdAt: '2026-12-23T10:00:00Z',
      },
    ],
    7,
    now
  );

  assert.equal(points.length, 7);
  const today = points[6];
  assert.equal(today.scanCount, 2);
  assert.equal(today.findingsCount, 5);
  assert.equal(today.avgScore, 70);
  const earlier = points[0];
  assert.equal(earlier.scanCount, 0);
  assert.equal(earlier.avgScore, null);
});

test('scanHistoryToNetworkNodes deduplicates real domains and maps weak TLS grades to high risk', () => {
  const nodes = scanHistoryToNetworkNodes([
    {
      id: 'S1',
      domain: 'example.com',
      tlsGrade: 'A+',
      tlsScore: 100,
      headerScore: 92,
      protocol: 'TLSv1.3',
      cipher: 'TLS_AES_256_GCM_SHA384',
      issuer: 'DigiCert',
      expiresInDays: 120,
      summary: 'A+',
      createdAt: '2026-12-23T10:00:00Z',
    },
    {
      id: 'S2',
      domain: 'EXAMPLE.COM',
      tlsGrade: 'B',
      tlsScore: 80,
      headerScore: 70,
      protocol: 'TLSv1.2',
      cipher: 'ECDHE',
      issuer: 'DigiCert',
      expiresInDays: 119,
      summary: 'B',
      createdAt: '2026-12-22T10:00:00Z',
    },
    {
      id: 'S3',
      domain: 'legacy.example.org',
      tlsGrade: 'F',
      tlsScore: 30,
      headerScore: 20,
      protocol: 'TLSv1.1',
      cipher: 'AES',
      issuer: 'Self',
      expiresInDays: -5,
      summary: 'F',
      createdAt: '2026-12-21T10:00:00Z',
    },
  ]);

  assert.equal(nodes.length, 2);
  assert.equal(nodes[0].status, 'healthy');
  assert.equal(nodes[1].status, 'critical');
  assert.equal(nodes[1].openPorts[0].risk, 'high');
});

test('mergeSecurityWorkspaces combines local and cloud real devices and scans', () => {
  const local = createDefaultSecurityWorkspace();
  local.devices = [
    {
      id: 'D1',
      name: 'fedora-lap',
      osFamily: 'linux',
      osVersion: 'Fedora 41',
      architecture: 'x64',
      ip: '127.0.0.1',
      user: 'sovatra',
      lastSeen: '2026-12-23T10:00:00Z',
      firewallEnabled: true,
      realtimeProtection: true,
      diskEncrypted: true,
      pendingPatches: 0,
      kernelIntegrity: 'verified',
      permissionGranted: true,
    },
  ];
  const cloud = createDefaultSecurityWorkspace();
  cloud.unifiedScans = [
    {
      id: 'SC1',
      kind: 'port',
      target: 'example.com',
      score: 100,
      findingsCount: 0,
      severity: 'info',
      summary: '80, 443 open',
      createdAt: '2026-12-23T11:00:00Z',
    },
  ];
  const merged = mergeSecurityWorkspaces(local, cloud);
  assert.equal(merged.devices.length, 1);
  assert.equal(merged.unifiedScans.length, 1);
});
