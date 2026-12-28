import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_UI_THEME,
  UI_DESIGN_CONCEPT_IDS,
  isLightUiTheme,
  normalizeUiThemePreset,
  resolveConceptIdForPreset,
} from './uiThemePresets';
import {
  WORKSPACE_PILLARS,
  WORKSPACE_TOOLS,
  getPillarForSection,
  getPillarLabel,
  getToolEntry,
  getToolsByPillar,
} from './workspaceCatalog';
import {
  SOCIAL_AUTH_PROVIDERS,
  evaluatePasswordStrength,
  formatFirebaseAuthError,
  isValidEmailAddress,
} from './humanVerification';
import {
  buildThreatActivitySeries,
  computeOverviewMetrics,
  endpointDeviceToOverviewRow,
  filterOverviewDevices,
} from './overviewTelemetry';

test('uiThemePresets exposes 3 distinct UI design concepts and defaults to obsidian', () => {
  assert.equal(DEFAULT_UI_THEME, 'obsidian');
  assert.equal(UI_DESIGN_CONCEPT_IDS.length, 3);
  assert.deepEqual(UI_DESIGN_CONCEPT_IDS, ['obsidian', 'daylight', 'sovereign']);
});

test('normalizeUiThemePreset, isLightUiTheme, and resolveConceptIdForPreset behave accurately', () => {
  assert.equal(normalizeUiThemePreset('daylight'), 'daylight');
  assert.equal(normalizeUiThemePreset('sovereign'), 'sovereign');
  assert.equal(normalizeUiThemePreset('unknown-theme'), 'obsidian');
  assert.equal(normalizeUiThemePreset(null), 'obsidian');

  assert.equal(isLightUiTheme('daylight'), true);
  assert.equal(isLightUiTheme('light'), true);
  assert.equal(isLightUiTheme('obsidian'), false);
  assert.equal(isLightUiTheme('sovereign'), false);

  assert.equal(resolveConceptIdForPreset('daylight'), 'daylight');
  assert.equal(resolveConceptIdForPreset('light'), 'daylight');
  assert.equal(resolveConceptIdForPreset('sovereign'), 'sovereign');
  assert.equal(resolveConceptIdForPreset('amber'), 'sovereign');
  assert.equal(resolveConceptIdForPreset('obsidian'), 'obsidian');
  assert.equal(resolveConceptIdForPreset('space'), 'obsidian');
});

test('workspaceCatalog organizes all 16 core CyberVerse tools cleanly across 4 technical pillars', () => {
  assert.equal(WORKSPACE_PILLARS.length, 4);
  assert.deepEqual(
    WORKSPACE_PILLARS.map((p) => p.id),
    ['command', 'endpoints', 'defense', 'governance']
  );

  const expectedSections = [
    'cscareers',
    'aegis',
    'overview',
    'threats',
    'endpoint',
    'mobile',
    'itspro',
    'network',
    'tls',
    'vulnerabilities',
    'sqli',
    'toolkit',
    'alerts',
    'reports',
    'packager',
    'settings',
  ];

  assert.equal(WORKSPACE_TOOLS.length, expectedSections.length);
  const seen = new Set<string>();
  for (const tool of WORKSPACE_TOOLS) {
    assert.equal(seen.has(tool.id), false, `Duplicate tool id: ${tool.id}`);
    seen.add(tool.id);
    assert.ok(WORKSPACE_PILLARS.some((p) => p.id === tool.pillar));
  }
  for (const id of expectedSections) {
    assert.ok(seen.has(id), `Missing expected tool section: ${id}`);
  }

  assert.equal(getToolsByPillar('command').length, 4);
  assert.equal(getToolsByPillar('endpoints').length, 3);
  assert.equal(getToolsByPillar('defense').length, 5);
  assert.equal(getToolsByPillar('governance').length, 4);
  assert.equal(getToolEntry('cscareers')?.pillar, 'command');
  assert.equal(getToolEntry('packager')?.pillar, 'governance');
  assert.equal(getPillarForSection('aegis'), 'command');
  assert.equal(getPillarLabel('defense', 'en'), 'Network & App Security');
  assert.ok(getPillarLabel('governance', 'km').includes('PDF'));
});

test('humanVerification validates emails, password strength, and Firebase auth errors', () => {
  assert.equal(isValidEmailAddress('sovatraa.reth@gmail.com'), true);
  assert.equal(isValidEmailAddress('not-an-email'), false);
  assert.equal(isValidEmailAddress('user@bad'), false);

  assert.equal(evaluatePasswordStrength('').score, 0);
  assert.equal(evaluatePasswordStrength('12345').score, 1);
  assert.equal(evaluatePasswordStrength('abcdefgh').score, 1);
  assert.equal(evaluatePasswordStrength('Abcdefgh').score, 2);
  assert.equal(evaluatePasswordStrength('Abcdef12').score, 3);
  assert.equal(evaluatePasswordStrength('Abcdef12!@').score, 4);

  assert.deepEqual(
    SOCIAL_AUTH_PROVIDERS.map((p) => p.id),
    ['google', 'github', 'microsoft', 'apple']
  );

  const kmClosed = formatFirebaseAuthError({ code: 'auth/popup-closed-by-user' }, 'km', 'Google');
  assert.ok(kmClosed.includes('Google'));
  const enOpNotAllowed = formatFirebaseAuthError(
    { code: 'auth/operation-not-allowed' },
    'en',
    'GitHub'
  );
  assert.ok(enOpNotAllowed.includes('GitHub'));
  assert.ok(enOpNotAllowed.includes('Firebase Console'));
  assert.ok(
    formatFirebaseAuthError({ code: 'auth/popup-blocked' }, 'en', 'Google').includes('blocked')
  );
});

test('overviewTelemetry computes real SOC metrics, activity buckets, and device rows', () => {
  const nowMs = Date.UTC(2026, 11, 24, 12, 0, 0);
  const metrics = computeOverviewMetrics({
    postureScore: 92,
    threats: [
      {
        id: 'INC-1',
        timestamp: '2026-12-24T10:00:00Z',
        severity: 'critical',
        category: 'SQL Injection',
        title: 'Blocked SQLi',
        sourceIp: '203.0.113.1',
        targetAsset: 'api.example.com',
        sensor: 'Live Log',
        status: 'open',
        assignee: 'Sovatra',
        summary: 'Blocked',
        recommendedAction: 'Check',
      },
      {
        id: 'INC-2',
        timestamp: '2026-12-24T11:00:00Z',
        severity: 'high',
        category: 'Port Exposure',
        title: 'Closed port',
        sourceIp: '198.51.100.5',
        targetAsset: 'web.example.com',
        sensor: 'PortCheck',
        status: 'resolved',
        assignee: 'Sovatra',
        summary: 'Resolved',
        recommendedAction: 'Done',
      },
    ],
    vulnerabilities: [],
    rules: [
      {
        id: 'R1',
        name: 'Rule 1',
        enabled: true,
        minSeverity: 'high',
        category: 'All',
        keyword: '',
        channel: 'Slack #soc-alerts',
        autoEscalate: true,
        createdAt: '2026-12-24T00:00:00Z',
        triggerCount: 0,
      },
    ],
    endpointFindings: [],
    geoVectors: [],
    unifiedScans: [
      {
        id: 'S1',
        kind: 'tls',
        target: 'example.com',
        score: 95,
        findingsCount: 0,
        severity: 'info',
        summary: 'A+',
        createdAt: '2026-12-24T11:30:00Z',
      },
    ],
  });

  assert.equal(metrics.postureScore, 92);
  assert.equal(metrics.criticalAlertsCount, 1);
  assert.equal(metrics.mitigatedCount, 1);
  assert.equal(metrics.activeInvestigationsCount, 1);
  assert.equal(metrics.activeProtectionsCount, 2);

  const buckets = buildThreatActivitySeries({
    threats: [
      {
        id: 'INC-1',
        timestamp: '2026-12-24T10:00:00Z',
        severity: 'critical',
        category: 'SQL Injection',
        title: 'Blocked SQLi',
        sourceIp: '203.0.113.1',
        targetAsset: 'api.example.com',
        sensor: 'Live Log',
        status: 'open',
        assignee: 'Sovatra',
        summary: 'Blocked',
        recommendedAction: 'Check',
      },
    ],
    unifiedScans: [
      {
        id: 'S1',
        kind: 'tls',
        target: 'example.com',
        score: 95,
        findingsCount: 0,
        severity: 'info',
        summary: 'A+',
        createdAt: '2026-12-24T11:30:00Z',
      },
    ],
    range: '7d',
    nowMs,
  });
  assert.equal(buckets.length, 7);
  assert.equal(buckets[buckets.length - 1].count, 2);

  const row = endpointDeviceToOverviewRow(
    {
      id: 'DEV-REAL-1',
      name: 'fedora-workstation',
      osFamily: 'linux',
      osVersion: 'Fedora Linux 41',
      architecture: 'x64',
      ip: '192.168.1.50',
      user: 'sovatra',
      lastSeen: '2026-12-24T10:00:00Z',
      firewallEnabled: true,
      realtimeProtection: true,
      diskEncrypted: true,
      pendingPatches: 0,
      kernelIntegrity: 'verified',
      permissionGranted: true,
    },
    []
  );
  assert.equal(row.status, 'Active');
  assert.equal(row.riskLevel, 'Low');
  assert.equal(filterOverviewDevices([row], 'Attention', '').length, 0);
  assert.equal(filterOverviewDevices([row], 'all', 'fedora').length, 1);

  const liveMetrics = computeOverviewMetrics({
    postureScore: 100,
    threats: [],
    vulnerabilities: [],
    rules: [],
    endpointFindings: [],
    geoVectors: [],
    unifiedScans: [],
    liveIntel: {
      fetchedAt: '2026-12-27T10:00:00Z',
      cached: false,
      kevTotalCount: 1867,
      sources: [
        { id: 'cisa-kev', name: 'CISA KEV', status: 'ok', count: 1867, attributionUrl: 'https://www.cisa.gov' },
        { id: 'feodo', name: 'Feodo', status: 'ok', count: 5, attributionUrl: 'https://feodotracker.abuse.ch' },
      ],
      vectors: [
        {
          id: 'V1',
          timestamp: '2026-12-27T09:00:00Z',
          sourceIp: '198.51.100.1',
          originCountry: 'United States',
          originCity: 'QakBot C2',
          asn: 'AS123',
          sourceLat: 39,
          sourceLon: -98,
          targetHost: 'feodo',
          targetCity: 'Phnom Penh SOC',
          targetLat: 11.55,
          targetLon: 104.92,
          vectorType: 'Botnet C2',
          protocol: 'TCP 443',
          severity: 'critical',
          action: 'Blocked',
          throughputMbps: 120,
          packetsPerSec: 12000,
        },
      ],
      cisaKev: [],
      news: [
        {
          id: 'n1',
          title: 'Active critical advisory',
          link: 'https://isc.sans.edu/diary/1',
          publishedAt: '2026-12-27T08:00:00Z',
          source: 'SANS ISC',
          summary: 'Advisory summary',
          category: 'advisory',
        },
      ],
    },
  });
  assert.equal(liveMetrics.liveKevTotal, 1867);
  assert.equal(liveMetrics.liveNewsCount, 1);
  assert.equal(liveMetrics.liveVectorsCount, 1);
  assert.equal(liveMetrics.liveCriticalVectorsCount, 1);
  assert.equal(liveMetrics.liveSourcesOnline, 2);
});
