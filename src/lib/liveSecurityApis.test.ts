import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatBytesCompact,
  formatUptimeCompact,
  mapCvssToSeverity,
  normalizeOsvVulnerabilities,
  osvItemsToFindings,
  validateOsvQuery,
  validatePublicIp,
} from './liveSecurityApis';

test('validatePublicIp accepts public IPv4 and IPv6 addresses', () => {
  const v4 = validatePublicIp('8.8.8.8');
  assert.equal(v4.ok, true);
  if (v4.ok) {
    assert.equal(v4.ip, '8.8.8.8');
    assert.equal(v4.version, 4);
  }

  const v6 = validatePublicIp('2606:4700:4700::1111');
  assert.equal(v6.ok, true);
  if (v6.ok) {
    assert.equal(v6.version, 6);
  }
});

test('validatePublicIp blocks loopback, private, link-local, metadata, and multicast ranges', () => {
  for (const blocked of [
    '127.0.0.1',
    '10.0.0.5',
    '172.16.0.1',
    '192.168.1.1',
    '169.254.169.254',
    '100.64.0.1',
    '224.0.0.1',
    '0.0.0.0',
    '::1',
    'fe80::1',
    'fc00::1',
    '::ffff:127.0.0.1',
    'not-an-ip',
    '999.999.999.999',
  ]) {
    assert.equal(validatePublicIp(blocked).ok, false, `Expected ${blocked} to be rejected`);
  }
});

test('validateOsvQuery validates ecosystem, package name, and version safely', () => {
  const ok = validateOsvQuery('npm', 'lodash', '^4.17.19');
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.ecosystem, 'npm');
    assert.equal(ok.name, 'lodash');
    assert.equal(ok.version, '4.17.19');
  }

  assert.equal(validateOsvQuery('unknown-eco', 'lodash', '4.17.19').ok, false);
  assert.equal(validateOsvQuery('npm', '../secret', '1.0.0').ok, false);
  assert.equal(validateOsvQuery('npm', 'lodash', '').ok, false);
});

test('normalizeOsvVulnerabilities extracts CVE, fixed version, and safe reference URLs', () => {
  const normalized = normalizeOsvVulnerabilities([
    {
      id: 'GHSA-jf85-cpcp-j695',
      aliases: ['CVE-2020-8203'],
      summary: 'Prototype pollution in lodash',
      published: '2020-07-15T00:00:00Z',
      database_specific: { severity: 'HIGH' },
      affected: [
        {
          ranges: [{ events: [{ introduced: '0' }, { fixed: '4.17.19' }] }],
        },
      ],
      references: [
        { url: 'javascript:alert(1)' },
        { url: 'https://nvd.nist.gov/vuln/detail/CVE-2020-8203' },
      ],
    },
  ]);

  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].cve, 'CVE-2020-8203');
  assert.equal(normalized[0].severity, 'high');
  assert.equal(normalized[0].fixedVersion, '4.17.19');
  assert.equal(normalized[0].referenceUrl, 'https://nvd.nist.gov/vuln/detail/CVE-2020-8203');

  const findings = osvItemsToFindings('lodash', '4.17.15', 'npm', normalized);
  assert.equal(findings.length, 1);
  assert.match(findings[0].remediation, /4\.17\.19/);
});

test('formatting and severity mapping helpers produce expected output', () => {
  assert.equal(mapCvssToSeverity(9.8), 'critical');
  assert.equal(mapCvssToSeverity(7.2), 'high');
  assert.equal(mapCvssToSeverity(5.1), 'medium');
  assert.equal(mapCvssToSeverity(2.0), 'low');
  assert.equal(formatBytesCompact(1024 * 1024 * 1024 * 8), '8.0 GB');
  assert.equal(formatUptimeCompact(90061), '1d 1h 1m');
});
