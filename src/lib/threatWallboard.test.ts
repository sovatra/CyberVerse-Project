import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSimulatedReplayCampaign,
  buildSocPlaybookSnippets,
  classifyWallboardRegion,
  computeActiveThreatSignatures,
  computeFeedBreakdown,
  computeKevAdvisoriesRank,
  computeTopOriginCountries,
  computeTopThreatSignatures,
  computeVelocitySparkline,
  deduplicateFeedVectors,
  enrichVectorWithMitre,
  filterVectorsByWallboardRegion,
  formatIndicatorTimestamp,
  getCountryIsoCode,
  isoToFlagEmoji,
  latLonToWallboardXY,
  wallboardXYToLatLon,
} from './threatWallboard';
import type { CisaKevItem } from './threatIntelLive';
import type { GeoAttackVector } from './types';

const SAMPLE_VECTORS: GeoAttackVector[] = [
  {
    id: 'v1',
    timestamp: '2026-12-27T10:00:00Z',
    sourceIp: '198.51.100.1',
    originCountry: 'United States',
    originCity: 'Qakbot C2',
    asn: 'AS64500',
    sourceLat: 39.8,
    sourceLon: -98.5,
    targetHost: 'edge-1',
    targetCity: 'Phnom Penh SOC',
    targetLat: 11.55,
    targetLon: 104.92,
    vectorType: 'Botnet C2',
    protocol: 'TCP 443 · Qakbot',
    severity: 'critical',
    action: 'Alerted',
    throughputMbps: 120,
    packetsPerSec: 12000,
  },
  {
    id: 'v2',
    timestamp: '2026-12-27T10:01:00Z',
    sourceIp: '203.0.113.8',
    originCountry: 'Germany',
    originCity: 'Frankfurt',
    asn: 'AS64501',
    sourceLat: 50.11,
    sourceLon: 8.68,
    targetHost: 'edge-2',
    targetCity: 'Zurich Guard',
    targetLat: 47.37,
    targetLon: 8.54,
    vectorType: 'Sensor Scan',
    protocol: 'Multi-Port Sensor',
    severity: 'high',
    action: 'Blocked',
    throughputMbps: 60,
    packetsPerSec: 4000,
  },
  {
    id: 'v3',
    timestamp: '2026-12-27T10:02:00Z',
    sourceIp: '192.0.2.4',
    originCountry: 'United States',
    originCity: 'Qakbot C2',
    asn: 'AS64502',
    sourceLat: 37.7,
    sourceLon: -122.4,
    targetHost: 'edge-3',
    targetCity: 'Frankfurt SOC',
    targetLat: 50.11,
    targetLon: 8.68,
    vectorType: 'Botnet C2',
    protocol: 'TCP 8080 · Qakbot',
    severity: 'high',
    action: 'Blocked',
    throughputMbps: 80,
    packetsPerSec: 6000,
  },
  {
    id: 'v4',
    timestamp: '2026-12-27T00:00:00Z',
    sourceIp: '192.0.2.99',
    originCountry: 'United States',
    originCity: 'Qakbot C2',
    asn: 'AS64509',
    sourceLat: 34.05,
    sourceLon: -118.24,
    targetHost: 'edge-1',
    targetCity: 'Phnom Penh SOC',
    targetLat: 11.55,
    targetLon: 104.92,
    vectorType: 'Botnet C2',
    protocol: 'TCP 443 · Qakbot',
    severity: 'high',
    action: 'Alerted',
    throughputMbps: 50,
    packetsPerSec: 3200,
  },
];

const SAMPLE_KEV: CisaKevItem[] = [
  {
    cveID: 'CVE-2026-9999',
    vendorProject: 'Apache',
    product: 'HTTP Server',
    vulnerabilityName: 'Example Advisory',
    dateAdded: '2026-12-20',
    dueDate: '2027-01-10',
    shortDescription: 'Test KEV item',
    requiredAction: 'Apply vendor update',
    knownRansomwareCampaignUse: 'Known',
  },
];

test('wallboard projection round-trips coordinates cleanly', () => {
  const pt = latLonToWallboardXY(11.5564, 104.9282, 1200, 600);
  const back = wallboardXYToLatLon(pt.x, pt.y, 1200, 600);
  assert.ok(Math.abs(back.lat - 11.5564) < 0.01);
  assert.ok(Math.abs(back.lon - 104.9282) < 0.01);
});

test('classifyWallboardRegion and filterVectorsByWallboardRegion group accurately', () => {
  assert.ok(classifyWallboardRegion(11.55, 104.92, 'Cambodia').includes('apac'));
  assert.ok(classifyWallboardRegion(30.0, 31.2, 'Egypt').includes('mena'));
  assert.ok(classifyWallboardRegion(50.1, 8.68, 'Germany').includes('europe'));
  assert.equal(filterVectorsByWallboardRegion(SAMPLE_VECTORS, 'all').length, 4);
  assert.equal(filterVectorsByWallboardRegion(SAMPLE_VECTORS, 'north-america').length, 3);
  assert.equal(filterVectorsByWallboardRegion(SAMPLE_VECTORS, 'europe').length, 2);
});

test('rankings and breakdown separate live attacks from KEV advisories cleanly', () => {
  const sigs = computeTopThreatSignatures(SAMPLE_VECTORS, SAMPLE_KEV);
  assert.equal(sigs[0].label, 'Qakbot C2');
  assert.equal(sigs[0].count, 3);

  const liveOnly = computeActiveThreatSignatures(SAMPLE_VECTORS);
  assert.ok(liveOnly.every((s) => s.kind === 'vector'));

  const kevOnly = computeKevAdvisoriesRank(SAMPLE_KEV);
  assert.equal(kevOnly.length, 1);
  assert.equal(kevOnly[0].kind, 'kev');
  assert.equal(kevOnly[0].severity, 'critical');

  const countries = computeTopOriginCountries(SAMPLE_VECTORS);
  assert.equal(countries[0].country, 'United States');
  assert.equal(countries[0].iso, 'US');
  assert.equal(countries[0].vectorCount, 3);
  assert.equal(getCountryIsoCode('Cambodia'), 'KH');
  assert.equal(isoToFlagEmoji('KH'), '🇰🇭');

  const breakdown = computeFeedBreakdown(SAMPLE_VECTORS, SAMPLE_KEV);
  assert.equal(breakdown.find((b) => b.id === 'botnet')?.count, 3);
  assert.equal(breakdown.find((b) => b.id === 'scans')?.count, 1);
  assert.equal(breakdown.find((b) => b.id === 'kev-ransom')?.count, 1);
  assert.equal(breakdown.find((b) => b.id === 'blocked')?.count, 2);
});

test('formatIndicatorTimestamp replaces 00:00:00 midnight markers with relative sync/age', () => {
  const now = Date.parse('2026-12-27T10:05:30Z');
  const live = formatIndicatorTimestamp('2026-12-27T10:05:12Z', now);
  assert.equal(live.display, '18s ago');
  assert.notEqual(live.clock, '00:00:00');

  const midnightWithSync = formatIndicatorTimestamp(
    '2026-12-27T00:00:00Z',
    now,
    '2026-12-27T10:03:30Z'
  );
  assert.equal(midnightWithSync.display, '2m ago');
  assert.notEqual(midnightWithSync.display, '00:00:00');
});

test('deduplicateFeedVectors groups identical hits and preserves highest severity', () => {
  const grouped = deduplicateFeedVectors(SAMPLE_VECTORS);
  const qakPnh = grouped.find((g) => g.primary.targetCity === 'Phnom Penh SOC');
  assert.ok(qakPnh);
  assert.equal(qakPnh.count, 2);
  assert.equal(qakPnh.highestSeverity, 'critical');
  assert.deepEqual(qakPnh.asns, ['AS64500', 'AS64509']);
});

test('MITRE enrichment, sanitized SOC playbooks, sparkline, and simulated campaign work', () => {
  const mitre = enrichVectorWithMitre(SAMPLE_VECTORS[0]);
  assert.equal(mitre.techniqueId, 'T1071.001');
  assert.equal(mitre.targetPort, 'TCP/443');

  // Ensure unsafe shell characters in IP are neutralized to RFC5737 safe example
  const unsafeVec: GeoAttackVector = { ...SAMPLE_VECTORS[0], sourceIp: '1.1.1.1; rm -rf /' };
  const rules = buildSocPlaybookSnippets(unsafeVec, null);
  assert.ok(!rules.iptables.includes('rm -rf'));
  assert.ok(rules.cloudflareWaf.includes('ip.src eq'));

  const now = Date.now();
  const sim = buildSimulatedReplayCampaign(2, now);
  assert.ok(sim.length >= 3);
  assert.ok(sim[0].id.startsWith('SIM-WAVE-'));

  const spark = computeVelocitySparkline(sim, now, true);
  assert.equal(spark.length, 24);
  assert.ok(spark[23] > 0);
});

test('getDarkMatterArcTone separates glowing crimson threats from glowing cyan scans', async () => {
  const { getDarkMatterArcTone } = await import('./threatWallboard');
  const c2 = getDarkMatterArcTone('high', 'Botnet C2');
  assert.equal(c2.family, 'crimson');
  assert.equal(c2.hex, '#FF2E63');

  const scan = getDarkMatterArcTone('high', 'Sensor Scan');
  assert.equal(scan.family, 'cyan');
  assert.equal(scan.hex, '#22D3EE');

  const critScan = getDarkMatterArcTone('critical', 'Sensor Scan');
  assert.equal(critScan.family, 'cyan');
  assert.equal(critScan.hex, '#22D3EE');

  const synFlood = getDarkMatterArcTone('critical', 'SYN Flood');
  assert.equal(synFlood.family, 'crimson');
});

