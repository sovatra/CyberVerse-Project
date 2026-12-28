import assert from 'node:assert/strict';
import test from 'node:test';
import {
  checkFeaturePolicyAllowed,
  classifyPermissionError,
  evaluateSecurityReadiness,
  FIREWALL_GUIDES,
  isAllowedDesktopPermission,
} from './devicePermissions.ts';

test('evaluateSecurityReadiness scores fully secure top-level HTTPS context at 100%', () => {
  const result = evaluateSecurityReadiness({
    isSecureContext: true,
    isTopLevelWindow: true,
    hasWebCrypto: true,
    hasServiceWorker: true,
    isOnline: true,
    httpsReachable: true,
    httpsLatencyMs: 18,
    protocol: 'https:',
  });
  assert.equal(result.score, 100);
  assert.equal(result.passedCount, 5);
  assert.equal(result.totalCount, 5);
  assert.ok(result.checks.every((c) => c.status === 'pass'));
});

test('evaluateSecurityReadiness flags insecure HTTP and iframe restrictions honestly', () => {
  const result = evaluateSecurityReadiness({
    isSecureContext: false,
    isTopLevelWindow: false,
    hasWebCrypto: true,
    hasServiceWorker: false,
    isOnline: false,
    httpsReachable: false,
    httpsLatencyMs: null,
    protocol: 'http:',
  });
  const sec = result.checks.find((c) => c.id === 'secure-context');
  const frame = result.checks.find((c) => c.id === 'frame-isolation');
  const fw = result.checks.find((c) => c.id === 'https-firewall');

  assert.equal(sec?.status, 'fail');
  assert.equal(frame?.status, 'warn');
  assert.equal(fw?.status, 'warn');
  assert.equal(result.score, 50);
  assert.ok(sec?.remediationEn);
  assert.ok(frame?.remediationEn);
});

test('classifyPermissionError categorizes browser permission errors clearly', () => {
  const abort = new Error('cancelled');
  abort.name = 'AbortError';
  assert.equal(classifyPermissionError(abort).kind, 'cancelled');

  const sec = new Error('Access blocked by permissions policy');
  sec.name = 'SecurityError';
  assert.equal(classifyPermissionError(sec).kind, 'blocked_policy');

  const denied = new Error('Permission denied');
  denied.name = 'NotAllowedError';
  assert.equal(classifyPermissionError(denied).kind, 'denied');

  const missing = new Error('No device selected');
  missing.name = 'NotFoundError';
  assert.equal(classifyPermissionError(missing).kind, 'not_found');
});

test('isAllowedDesktopPermission enforces least-privilege allowlist', () => {
  assert.equal(isAllowedDesktopPermission('notifications'), true);
  assert.equal(isAllowedDesktopPermission('usb'), true);
  assert.equal(isAllowedDesktopPermission('serial'), true);
  assert.equal(isAllowedDesktopPermission('fileSystem'), true);
  assert.equal(isAllowedDesktopPermission('media'), false);
  assert.equal(isAllowedDesktopPermission('geolocation'), false);
  assert.equal(isAllowedDesktopPermission('midiSysex'), false);
});

test('firewall guides never tell users to disable OS firewalls', () => {
  assert.equal(FIREWALL_GUIDES.length, 3);
  for (const guide of FIREWALL_GUIDES) {
    assert.ok(guide.commands.length >= 2);
    for (const cmd of guide.commands) {
      const lower = cmd.command.toLowerCase();
      assert.ok(!lower.includes('ufw disable'));
      assert.ok(!lower.includes('set-netfirewallprofile -enabled false'));
      assert.ok(!lower.includes('socketfilterfw --setglobalstate off'));
      assert.ok(!lower.includes('systemctl stop firewalld'));
      assert.ok(!lower.includes('spctl --master-disable'));
    }
  }
});

test('checkFeaturePolicyAllowed returns null when document policy API is absent', () => {
  assert.equal(checkFeaturePolicyAllowed('usb'), null);
  assert.equal(checkFeaturePolicyAllowed('serial'), null);
});
