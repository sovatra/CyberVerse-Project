import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzeMobileMessageOrUrl,
  buildMobileRepairCsv,
  computeByteEntropy,
  computeMobileHardeningScore,
  inspectMobileBuffer,
  type MobileDeviceProfile,
  type MobilePermissionFinding,
} from './mobileEngine';
import {
  analyzeEmailHeaders,
  analyzePasswordStrength,
  computeWifiSecurityScore,
  SAMPLE_PHISHING_HEADERS,
} from './securityUtilities';

test('analyzeMobileMessageOrUrl flags urgent APK phishing links as critical', () => {
  const res = analyzeMobileMessageOrUrl(
    'URGENT: Your account is locked! Download http://198.51.100.12/app-update.apk to verify immediately'
  );
  assert.equal(res.verdict, 'critical');
  assert.ok(res.score >= 65);
  assert.ok(res.signals.length >= 3);
  assert.ok(res.urlsFound.length >= 1);
});

test('analyzeMobileMessageOrUrl keeps benign text low risk', () => {
  const res = analyzeMobileMessageOrUrl('Meeting moved to 3pm tomorrow in Conference Room B.');
  assert.equal(res.verdict, 'safe');
  assert.equal(res.score, 0);
});

test('inspectMobileBuffer detects risky Android permissions & HTTP endpoints', () => {
  const sample = new TextEncoder().encode(
    'manifest BIND_ACCESSIBILITY_SERVICE READ_SMS http://c2.example.invalid/beacon'
  );
  const res = inspectMobileBuffer('suspicious-helper.apk', sample);
  assert.equal(res.verdict, 'high-risk');
  assert.equal(res.extension, '.apk');
  assert.ok(res.extractedUrls.includes('http://c2.example.invalid/beacon'));
  assert.ok(computeByteEntropy(sample) > 3);
});

test('buildMobileRepairCsv neutralizes spreadsheet formula injection', () => {
  const sampleDev: MobileDeviceProfile = {
    id: 'mob-1',
    name: '=cmd|calc!A1',
    model: 'Pixel 9',
    osFamily: 'android',
    osVersion: 'Android 15',
    latestOsVersion: 'Android 15',
    patchLagDays: 0,
    authorized: true,
    rootedOrJailbroken: false,
    developerModeEnabled: false,
    unknownProfilesCount: 0,
    batteryHealthPct: 98,
    batteryCycles: 12,
    storageUsedGb: 42,
    storageTotalGb: 128,
    backgroundDrainScore: 5,
    lastCheckedAt: '2026-12-24T00:00:00Z',
  };
  const sampleFinding: MobilePermissionFinding = {
    id: 'mf-1',
    deviceId: 'mob-1',
    osFamily: 'android',
    risk: 'high',
    kind: 'permission',
    appName: 'SampleApp',
    packageOrBundle: 'com.sample.app',
    permission: 'READ_SMS',
    summary: 'SMS permission',
    remediation: 'Revoke',
    status: 'active',
  };
  const csv = buildMobileRepairCsv([sampleDev], [sampleFinding], 'en');
  assert.ok(csv.includes('"\'=cmd|calc!A1"'));
});

test('computeMobileHardeningScore calculates OS-scoped progress accurately', () => {
  const ios = computeMobileHardeningScore('ios', ['h-ios-upd', 'h-ios-sdp']);
  assert.equal(ios.score, 40);
  assert.equal(ios.completed, 2);
  assert.equal(ios.total, 5);
});

test('analyzePasswordStrength distinguishes weak dictionary vs strong passphrase', () => {
  const weak = analyzePasswordStrength('Password123!');
  assert.ok(weak.score <= 45);
  assert.ok(weak.warnings.length >= 2);

  const strong = analyzePasswordStrength('Mekong!Lantern_94#River*Drift');
  assert.ok(strong.score >= 85);
  assert.equal(strong.label, 'Very Strong');
});

test('analyzeEmailHeaders catches failed SPF/DKIM/DMARC and sender mismatch', () => {
  const res = analyzeEmailHeaders(SAMPLE_PHISHING_HEADERS);
  assert.equal(res.spfStatus, 'fail');
  assert.equal(res.dkimStatus, 'fail');
  assert.equal(res.dmarcStatus, 'fail');
  assert.equal(res.senderMismatch, true);
  assert.equal(res.verdict, 'likely-spoofed');
  assert.equal(res.relayHops.length, 2);
});

test('computeWifiSecurityScore grades router hygiene accurately', () => {
  const empty = computeWifiSecurityScore([]);
  assert.equal(empty.score, 0);
  assert.equal(empty.grade, 'F');

  const full = computeWifiSecurityScore([
    'wifi-wpa3',
    'wifi-admin',
    'wifi-wps',
    'wifi-wan',
    'wifi-fw',
    'wifi-guest',
    'wifi-upnp',
  ]);
  assert.equal(full.score, 100);
  assert.equal(full.grade, 'A');
});
