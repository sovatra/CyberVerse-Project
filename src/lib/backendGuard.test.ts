import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SlidingWindowRateLimiter,
  buildDefensiveSecurityHeaders,
  isPreviewOrLocalHostname,
  redactSystemTelemetryForRemote,
} from './backendGuard';

test('SlidingWindowRateLimiter enforces per-scope limits and resets after window', () => {
  const limiter = new SlidingWindowRateLimiter(100);
  const t0 = 1_000_000;

  assert.equal(limiter.check('geo', '1.2.3.4', 2, 10_000, t0).allowed, true);
  assert.equal(limiter.check('geo', '1.2.3.4', 2, 10_000, t0 + 1000).allowed, true);
  const blocked = limiter.check('geo', '1.2.3.4', 2, 10_000, t0 + 2000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSec >= 8);

  // Separate scope stays unaffected
  assert.equal(limiter.check('tls', '1.2.3.4', 2, 10_000, t0 + 2000).allowed, true);

  // Window expiration allows requests again
  assert.equal(limiter.check('geo', '1.2.3.4', 2, 10_000, t0 + 11_000).allowed, true);
});

test('SlidingWindowRateLimiter prunes expired buckets and respects maxKeys cap', () => {
  const limiter = new SlidingWindowRateLimiter(100);
  const t0 = 100_000;
  for (let i = 0; i < 120; i += 1) {
    limiter.check('api', `198.51.100.${i}`, 5, 10_000, t0);
  }
  assert.ok(limiter.size() <= 100);
  const removed = limiter.prune(10_000, t0 + 20_000);
  assert.ok(removed > 0);
  assert.equal(limiter.size(), 0);
});

test('buildDefensiveSecurityHeaders sets safe defaults and omits X-Frame-Options', () => {
  const devHeaders = buildDefensiveSecurityHeaders(false);
  assert.equal(devHeaders['X-Content-Type-Options'], 'nosniff');
  assert.equal(devHeaders['Referrer-Policy'], 'strict-origin-when-cross-origin');
  assert.equal(devHeaders['Strict-Transport-Security'], undefined);
  assert.equal('X-Frame-Options' in devHeaders, false);

  const prodHeaders = buildDefensiveSecurityHeaders(true);
  assert.ok(prodHeaders['Strict-Transport-Security']?.includes('max-age=31536000'));
});

test('isPreviewOrLocalHostname matches localhost, ais-dev, and ais-pre preview domains', () => {
  assert.equal(isPreviewOrLocalHostname('localhost'), true);
  assert.equal(isPreviewOrLocalHostname('127.0.0.1'), true);
  assert.equal(isPreviewOrLocalHostname('ais-dev-abc123.asia-northeast1.run.app'), true);
  assert.equal(isPreviewOrLocalHostname('ais-pre-xyz789.asia-northeast1.run.app'), true);
  assert.equal(isPreviewOrLocalHostname('cyberverse.example.com'), false);
});

test('redactSystemTelemetryForRemote strips MAC addresses and container hostname for remote callers', () => {
  const sample = {
    hostname: 'secret-pod-xyz',
    interfaces: [
      {
        name: 'eth0',
        family: 'IPv4' as const,
        address: '10.0.4.22',
        netmask: '255.255.255.0',
        mac: 'aa:bb:cc:dd:ee:ff',
        internal: false,
      },
      {
        name: 'lo',
        family: 'IPv4' as const,
        address: '127.0.0.1',
        netmask: '255.0.0.0',
        mac: '00:00:00:00:00:00',
        internal: true,
      },
    ],
  };

  const remote = redactSystemTelemetryForRemote(sample, false);
  assert.equal(remote.scope, 'cloud-web-runtime');
  assert.equal(remote.hostname, 'cyberverse-web-runtime');
  assert.equal(remote.interfaces.length, 1);
  assert.equal(remote.interfaces[0].address, '127.0.0.1');

  const local = redactSystemTelemetryForRemote(sample, true);
  assert.equal(local.scope, 'local-host');
  assert.equal(local.hostname, 'secret-pod-xyz');
  assert.equal(local.interfaces.length, 2);
});
