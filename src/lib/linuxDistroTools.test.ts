import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_DEVICE_TOOL_LIBRARY,
  buildDistroDiagnosticScript,
  DISTRO_PROFILES,
  filterDistroTools,
  LOCAL_READONLY_CHECKS,
  parseDiskFreeOutput,
  parseFailedUnitsOutput,
  parseLoggedUsersOutput,
  parseOsRelease,
} from './linuxDistroTools.ts';

test('parseOsRelease classifies Fedora, Ubuntu, Kali, Arch, openSUSE, Alpine, and NixOS', () => {
  assert.equal(parseOsRelease('ID=fedora\nPRETTY_NAME="Fedora Linux 41 (Workstation)"\nVERSION_ID=41').distroFamily, 'fedora');
  assert.equal(parseOsRelease('ID=rocky\nID_LIKE="rhel centos fedora"\nPRETTY_NAME="Rocky Linux 9"').distroFamily, 'fedora');
  assert.equal(parseOsRelease('ID=ubuntu\nID_LIKE=debian\nPRETTY_NAME="Ubuntu 24.04 LTS"').distroFamily, 'debian');
  assert.equal(parseOsRelease('ID=kali\nID_LIKE=debian\nPRETTY_NAME="Kali GNU/Linux Rolling"').distroFamily, 'debian');
  assert.equal(parseOsRelease('ID=arch\nPRETTY_NAME="Arch Linux"').distroFamily, 'arch');
  assert.equal(parseOsRelease('ID=endeavouros\nID_LIKE=arch\nPRETTY_NAME="EndeavourOS"').distroFamily, 'arch');
  assert.equal(parseOsRelease('ID="opensuse-tumbleweed"\nID_LIKE="opensuse suse"').distroFamily, 'opensuse');
  assert.equal(parseOsRelease('ID=alpine\nPRETTY_NAME="Alpine Linux v3.21"').distroFamily, 'alpine');
  assert.equal(parseOsRelease('ID=nixos\nPRETTY_NAME="NixOS 24.11"').distroFamily, 'nixos');
});

test('parseDiskFreeOutput, parseFailedUnitsOutput, and parseLoggedUsersOutput extract clean summaries', () => {
  const df = parseDiskFreeOutput('Filesystem Size Used Avail Use% Mounted on\n/dev/nvme0n1p3 465G 82G 381G 18% /');
  assert.deepEqual(df, { total: '465G', used: '82G', available: '381G', usePercent: '18%', mount: '/' });

  const units = parseFailedUnitsOutput('● nginx.service loaded failed failed A high performance web server\n  sshd.service loaded failed failed OpenSSH');
  assert.deepEqual(units, ['nginx.service', 'sshd.service']);

  const users = parseLoggedUsersOutput('sovatra  tty2  2026-12-24 09:00 (:0)\nsovatra  tty2  2026-12-24 09:00 (:0)\nadmin    pts/0 2026-12-24 09:10 (10.0.0.2)');
  assert.equal(users.length, 2);
});

test('ALL_DEVICE_TOOL_LIBRARY covers every profile with unique IDs and real commands', () => {
  const ids = new Set<string>();
  for (const tool of ALL_DEVICE_TOOL_LIBRARY) {
    assert.ok(!ids.has(tool.id), `Duplicate tool ID: ${tool.id}`);
    ids.add(tool.id);
    assert.ok(tool.command.trim().length > 5, `Empty command for ${tool.id}`);
    assert.ok(tool.titleEn && tool.titleKm, `Missing bilingual title for ${tool.id}`);
  }
  for (const profile of DISTRO_PROFILES) {
    const matched = filterDistroTools(ALL_DEVICE_TOOL_LIBRARY, profile.id, 'all', '');
    assert.ok(matched.length >= 2, `Expected at least 2 tools for ${profile.id}, got ${matched.length}`);
  }
});

test('LOCAL_READONLY_CHECKS have unique IDs and valid script bundle generation', () => {
  const checkIds = new Set(LOCAL_READONLY_CHECKS.map((c) => c.id));
  assert.equal(checkIds.size, LOCAL_READONLY_CHECKS.length);
  for (const tool of ALL_DEVICE_TOOL_LIBRARY) {
    if (tool.liveCheckId) {
      assert.ok(checkIds.has(tool.liveCheckId), `Unknown liveCheckId: ${tool.liveCheckId}`);
    }
  }
  const fedoraScript = buildDistroDiagnosticScript('fedora');
  assert.equal(fedoraScript.fileName, 'cyberverse-fedora-audit.sh');
  assert.ok(fedoraScript.content.includes('firewall-cmd'));
  const winScript = buildDistroDiagnosticScript('windows');
  assert.equal(winScript.fileName, 'cyberverse-windows-audit.ps1');
  assert.ok(winScript.content.includes('Get-MpComputerStatus'));
});
