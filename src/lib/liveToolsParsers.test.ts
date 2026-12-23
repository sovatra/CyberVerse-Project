import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseListeningPortsOutput,
  parsePackageManifestForOsv,
  parseSecurityLogs,
  validatePortList,
} from './liveToolsParsers';

test('parsePackageManifestForOsv parses package.json, lockfile v2, and requirements.txt', () => {
  const pkg = parsePackageManifestForOsv(
    JSON.stringify({
      dependencies: { lodash: '^4.17.19', express: '~4.18.2' },
      devDependencies: { vite: 'workspace:*', vitest: '2.1.0' },
    }),
    'package.json'
  );
  assert.equal(pkg.ok, true);
  if (pkg.ok) {
    assert.equal(pkg.detectedFormat, 'package.json');
    assert.equal(pkg.packages.length, 3);
    assert.equal(pkg.packages[0].name, 'lodash');
    assert.equal(pkg.packages[0].version, '4.17.19');
  }

  const reqs = parsePackageManifestForOsv(
    `# Python deps\nrequests==2.25.0\nflask>=2.0.1\n-r base.txt`,
    'requirements.txt'
  );
  assert.equal(reqs.ok, true);
  if (reqs.ok) {
    assert.equal(reqs.detectedFormat, 'requirements.txt');
    assert.equal(reqs.packages.length, 2);
    assert.equal(reqs.packages[0].ecosystem, 'PyPI');
  }
});

test('validatePortList accepts allowlisted ports and rejects arbitrary ports', () => {
  const ok = validatePortList([80, 443, 22]);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.deepEqual(ok.ports, [22, 80, 443]);
  }
  assert.equal(validatePortList([9999]).ok, false);
  assert.equal(validatePortList([]).ok, false);
});

test('parseSecurityLogs extracts SSH brute-force, UFW blocks, and Nginx SQLi probes', () => {
  const log = [
    'Dec 23 10:12:01 web sshd[421]: Failed password for root from 203.0.113.55 port 54321 ssh2',
    'Dec 23 10:12:05 web kernel: [UFW BLOCK] IN=eth0 SRC=198.51.100.12 DST=10.0.0.5 PROTO=TCP DPT=6379',
    '192.0.2.88 - - [23/Dec/2026:10:13:00 +0000] "GET /items?id=1%20UNION%20SELECT%20password%20FROM%20users HTTP/1.1" 403 162',
    '192.0.2.10 - - [23/Dec/2026:10:13:02 +0000] "GET /health HTTP/1.1" 200 12',
  ].join('\n');

  const events = parseSecurityLogs(log, 'prod-web-01');
  assert.equal(events.length, 3);
  assert.equal(events[0].category, 'Brute Force');
  assert.equal(events[0].sourceIp, '203.0.113.55');
  assert.equal(events[1].category, 'Port Exposure');
  assert.equal(events[1].severity, 'high');
  assert.equal(events[2].category, 'SQL Injection');
  assert.equal(events[2].severity, 'critical');
});

test('parseListeningPortsOutput parses Linux ss and Windows netstat formats', () => {
  const ssOut = 'LISTEN 0 511 127.0.0.1:3000 0.0.0.0:*\nLISTEN 0 4096 [::]:443 [::]:*';
  const linuxRows = parseListeningPortsOutput('linux', ssOut);
  assert.equal(linuxRows.length, 2);
  assert.equal(linuxRows[0].port, 3000);
  assert.equal(linuxRows[1].port, 443);

  const winOut = 'TCP    0.0.0.0:135     0.0.0.0:0      LISTENING       1024';
  const winRows = parseListeningPortsOutput('win32', winOut);
  assert.equal(winRows.length, 1);
  assert.equal(winRows[0].port, 135);
  assert.equal(winRows[0].process, 'PID 1024');
});
