import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildMptcQosReportText,
  calculateLatencyStats,
  calculateMbps,
  classifyStreamingQuality,
  computeQosScore,
  isAllowedOoklaHost,
  normalizeOoklaServerList,
  parseOoklaCliJson,
  sanitizeOoklaServerId,
  sanitizeSpeedtestSearchQuery,
} from './speedTestEngine.ts';

test('calculateMbps computes accurate megabits per second and handles zero/invalid values', () => {
  // 1,250,000 bytes in 1000ms = 10 Mbps
  assert.equal(calculateMbps(1_250_000, 1000), 10);
  // 250,000 bytes in 500ms = 4 Mbps
  assert.equal(calculateMbps(250_000, 500), 4);
  assert.equal(calculateMbps(0, 1000), 0);
  assert.equal(calculateMbps(1000, 0), 0);
  assert.equal(calculateMbps(-50, 200), 0);
});

test('calculateLatencyStats computes average ping, jitter, and packet loss accurately', () => {
  const stats = calculateLatencyStats([20, 24, null, 28, 20]);
  assert.equal(stats.avgPingMs, 23);
  assert.equal(stats.minPingMs, 20);
  assert.equal(stats.maxPingMs, 28);
  // diffs: |24-20|=4, |28-24|=4, |20-28|=8 -> avg 16/3 = 5.3
  assert.equal(stats.jitterMs, 5.3);
  assert.equal(stats.packetLossPct, 20);

  const allLost = calculateLatencyStats([null, null]);
  assert.equal(allLost.packetLossPct, 100);
  assert.equal(allLost.avgPingMs, 0);
});

test('streaming quality and QoS score map throughput and stability cleanly', () => {
  assert.equal(classifyStreamingQuality(85), '4K UHD');
  assert.equal(classifyStreamingQuality(14), '1080p HD');
  assert.equal(classifyStreamingQuality(6), '720p HD');
  assert.equal(classifyStreamingQuality(2), '480p SD');
  assert.equal(classifyStreamingQuality(0.5), 'Poor');

  const excellent = computeQosScore({
    downloadMbps: 120,
    uploadMbps: 60,
    pingMs: 8,
    jitterMs: 1.2,
    packetLossPct: 0,
  });
  assert.equal(excellent, 100);

  const poor = computeQosScore({
    downloadMbps: 2,
    uploadMbps: 0.5,
    pingMs: 180,
    jitterMs: 35,
    packetLossPct: 12,
  });
  assert.ok(poor < 25, `Expected poor QoS score < 25, got ${poor}`);
});

test('server sanitization and allowlist reject SSRF/unsafe hostnames', () => {
  assert.equal(sanitizeSpeedtestSearchQuery('Cambodia; rm -rf /'), 'Cambodia rm -rf');
  assert.equal(sanitizeSpeedtestSearchQuery(''), 'Cambodia');
  assert.equal(sanitizeOoklaServerId('10574'), '10574');
  assert.equal(sanitizeOoklaServerId('10574;id'), null);
  assert.equal(sanitizeOoklaServerId('abc'), null);

  assert.equal(isAllowedOoklaHost('speedtest.mekongnet.com.kh.prod.hosts.ooklaserver.net:8080'), true);
  assert.equal(isAllowedOoklaHost('speedtest.smart.com.kh:443'), true);
  assert.equal(isAllowedOoklaHost('localhost:8080'), false);
  assert.equal(isAllowedOoklaHost('127.0.0.1:8080'), false);
  assert.equal(isAllowedOoklaHost('169.254.169.254:8080'), false);
  assert.equal(isAllowedOoklaHost('evil.com:22'), false);
  assert.equal(isAllowedOoklaHost('evil.com/path'), false);

  const normalized = normalizeOoklaServerList([
    {
      id: '10574',
      sponsor: 'MekongNet ISP',
      name: 'Phnom Penh',
      country: 'Cambodia',
      cc: 'kh',
      host: 'speedtest.mekongnet.com.kh.prod.hosts.ooklaserver.net:8080',
      distance: 12.4,
    },
    {
      id: '999',
      sponsor: 'Bad Local',
      name: 'Local',
      country: 'KH',
      cc: 'KH',
      host: '127.0.0.1:8080',
    },
  ]);
  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].id, '10574');
  assert.equal(normalized[0].cc, 'KH');
});

test('parseOoklaCliJson converts bytes/sec bandwidth to Mbps accurately', () => {
  const parsed = parseOoklaCliJson({
    timestamp: '2026-12-24T01:00:00Z',
    isp: 'MekongNet',
    ping: { latency: 12.34, jitter: 1.56 },
    download: { bandwidth: 12_500_000 }, // 100 Mbps
    upload: { bandwidth: 6_250_000 }, // 50 Mbps
    packetLoss: 0,
    server: { name: 'MekongNet ISP', location: 'Phnom Penh', country: 'Cambodia' },
  });
  assert.ok(parsed);
  assert.equal(parsed.downloadMbps, 100);
  assert.equal(parsed.uploadMbps, 50);
  assert.equal(parsed.pingMs, 12.3);
  assert.equal(parsed.jitterMs, 1.6);
  assert.equal(parsed.testedFrom, 'local-cli');
  assert.equal(parsed.streamingQuality, '4K UHD');

  const report = buildMptcQosReportText(parsed, {
    officialApiAvailable: false,
    noticeEn: 'test',
    noticeKm: 'test',
    officialLinks: {
      portalUrl: 'https://www.mptc.gov.kh',
      playStoreUrl: 'https://play.google.com',
      appStoreUrl: 'https://apps.apple.com',
      supportEmail: 'speedtest@mptc.gov.kh',
      trcQosEmail: 'qos@trc.gov.kh',
    },
    probes: [
      {
        id: 'mptc-portal',
        label: 'MPTC Portal',
        url: 'https://www.mptc.gov.kh/',
        reachable: true,
        statusCode: 200,
        ttfbMs: 42,
        avgPingMs: 38.2,
        jitterMs: 2.1,
        packetLossPct: 0,
        checkedAt: '2026-12-24T01:00:00Z',
      },
    ],
    checkedAt: '2026-12-24T01:00:00Z',
  });
  assert.ok(report.includes('Download Speed: 100 Mbps'));
  assert.ok(report.includes('qos@trc.gov.kh'));
  assert.ok(report.includes('MPTC Portal'));
});
