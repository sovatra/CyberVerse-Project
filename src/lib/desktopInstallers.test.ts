import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildGitHubUnixOneLiner,
  buildGitHubWindowsOneLiner,
  buildLinuxBashScript,
  buildLinuxInstallCommand,
  buildLinuxUninstallCommand,
  buildMacInstallCommand,
  buildMacUninstallCommand,
  buildMacZshScript,
  buildWindowsInstallCommand,
  buildWindowsPowerShellScript,
  buildWindowsUninstallCommand,
  DEFAULT_SHARED_APP_URL,
  getShellInstallSpec,
  isUnpublishedPreviewUrl,
  resolveInstallAppUrl,
  sanitizeGitBranch,
  sanitizeGitHubRepoSlug,
  sanitizeInstallUrl,
} from './desktopInstallers.ts';

test('resolveInstallAppUrl falls back to shared URL on localhost and ais-dev hosts', () => {
  assert.equal(resolveInstallAppUrl('http://localhost:3000'), DEFAULT_SHARED_APP_URL);
  assert.equal(
    resolveInstallAppUrl('https://ais-dev-example.run.app'),
    DEFAULT_SHARED_APP_URL
  );
  assert.equal(
    resolveInstallAppUrl('https://tools.example.com/'),
    'https://tools.example.com'
  );
});

test('sanitizeInstallUrl trims trailing slashes and rejects unsafe input', () => {
  assert.deepEqual(sanitizeInstallUrl('https://sec.example.com///'), {
    valid: true,
    url: 'https://sec.example.com',
  });
  assert.equal(sanitizeInstallUrl('').valid, false);
  assert.equal(sanitizeInstallUrl('javascript:alert(1)').valid, false);
  assert.equal(sanitizeInstallUrl('https://sec.example.com;rm -rf /').valid, false);
  assert.equal(sanitizeInstallUrl('https://sec.example.com/"$(id)').valid, false);
  assert.equal(sanitizeInstallUrl("https://sec.example.com/'test").valid, false);
  assert.equal(sanitizeInstallUrl('https://sec.example.com/\necho hi').valid, false);
});

test('isUnpublishedPreviewUrl detects ais-pre preview domains only', () => {
  assert.equal(isUnpublishedPreviewUrl(DEFAULT_SHARED_APP_URL), true);
  assert.equal(isUnpublishedPreviewUrl('https://sec.example.com'), false);
});

test('one-line installers run from any directory with zero placeholder paths', () => {
  const url = 'https://tools.example.com';
  const win = buildWindowsInstallCommand(url);
  const lin = buildLinuxInstallCommand(url);
  const mac = buildMacInstallCommand(url);

  for (const cmd of [win, lin, mac]) {
    assert.ok(cmd.includes(url));
    assert.ok(!cmd.includes('/path/to/'));
    assert.ok(!cmd.includes('\n'));
  }
  assert.ok(win.includes('cyberverse.ico'));
  assert.ok(win.includes('CyberVerse.lnk'));
  assert.ok(lin.startsWith("bash -c '"));
  assert.ok(lin.includes('cyberverse.desktop'));
  assert.ok(lin.includes('security-high'));
  assert.ok(mac.startsWith("zsh -c '"));
  assert.ok(mac.includes('CyberVerse.app'));
  assert.ok(mac.includes('$APP/Contents/MacOS/CyberVerse'));
  assert.ok(mac.includes('Info.plist'));
});

test('downloadable PowerShell, Bash, and Zsh scripts have valid headers and safe fallbacks', () => {
  const url = 'https://tools.example.com';
  const ps = buildWindowsPowerShellScript(url);
  const sh = buildLinuxBashScript(url);
  const zsh = buildMacZshScript(url);

  assert.ok(ps.includes(`$AppUrl = '${url}'`));
  assert.ok(ps.includes('cyberverse.ico'));
  assert.ok(ps.includes('Desktop\\CyberVerse.lnk'));
  assert.ok(ps.includes('Start Menu\\Programs\\CyberVerse.lnk'));

  assert.ok(sh.startsWith('#!/usr/bin/env bash\n'));
  assert.ok(sh.includes(`APP_URL="${url}"`));
  assert.ok(sh.includes('ICON_ENTRY="security-high"'));
  assert.ok(sh.includes('update-desktop-database'));

  assert.ok(zsh.startsWith('#!/usr/bin/env zsh\n'));
  assert.ok(zsh.includes(`APP_URL="${url}"`));
  assert.ok(zsh.includes('CyberVerse.app'));
  assert.ok(zsh.includes('CFBundleIdentifier'));

  for (const script of [ps, sh, zsh]) {
    assert.ok(!script.includes('/path/to/'));
  }
});

test('uninstall commands and getShellInstallSpec expose consistent metadata', () => {
  assert.ok(buildWindowsUninstallCommand().includes('CyberVerse.lnk'));
  assert.ok(buildLinuxUninstallCommand().includes('cyberverse.desktop'));
  assert.ok(buildMacUninstallCommand().includes('CyberVerse.app'));

  const winSpec = getShellInstallSpec('powershell', 'https://bad;url');
  assert.equal(winSpec.scriptFilename, 'install-cyberverse.ps1');
  assert.ok(winSpec.oneLineCommand.includes(DEFAULT_SHARED_APP_URL));

  const linSpec = getShellInstallSpec('bash', 'https://tools.example.com');
  assert.equal(linSpec.scriptFilename, 'install-cyberverse-linux.sh');
  assert.equal(linSpec.shellName, 'Bash');

  const macSpec = getShellInstallSpec('zsh', 'https://tools.example.com');
  assert.equal(macSpec.scriptFilename, 'install-cyberverse-macos.zsh');
  assert.equal(macSpec.shellName, 'Zsh');
});

test('sanitizeGitHubRepoSlug and sanitizeGitBranch reject unsafe input', () => {
  assert.deepEqual(sanitizeGitHubRepoSlug('alice/cyberverse'), {
    valid: true,
    slug: 'alice/cyberverse',
  });
  assert.deepEqual(sanitizeGitHubRepoSlug('https://github.com/alice/cyberverse.git/'), {
    valid: true,
    slug: 'alice/cyberverse',
  });
  assert.equal(sanitizeGitHubRepoSlug('').valid, false);
  assert.equal(sanitizeGitHubRepoSlug('alice/cyberverse;id').valid, false);
  assert.equal(sanitizeGitHubRepoSlug('alice/../etc').valid, false);
  assert.equal(sanitizeGitHubRepoSlug('only-one-part').valid, false);

  assert.deepEqual(sanitizeGitBranch(''), { valid: true, slug: 'main' });
  assert.deepEqual(sanitizeGitBranch('release/v2.0'), { valid: true, slug: 'release/v2.0' });
  assert.equal(sanitizeGitBranch('main;whoami').valid, false);
  assert.equal(sanitizeGitBranch('a..b').valid, false);
  assert.equal(sanitizeGitBranch('/main').valid, false);
});

test('GitHub direct install one-liners use validated raw URLs and scripts', () => {
  const win = buildGitHubWindowsOneLiner('https://github.com/alice/cyberverse.git', 'main');
  const unix = buildGitHubUnixOneLiner('alice/cyberverse', 'main');

  assert.ok(win.includes('https://raw.githubusercontent.com/alice/cyberverse/main/scripts/install.ps1'));
  assert.ok(win.includes("-Repo 'alice/cyberverse' -Branch 'main'"));
  assert.ok(unix.includes('https://raw.githubusercontent.com/alice/cyberverse/main/scripts/install.sh'));
  assert.ok(unix.includes("--repo 'alice/cyberverse' --branch 'main'"));

  assert.equal(buildGitHubWindowsOneLiner('bad;repo', 'main'), '');
  assert.equal(buildGitHubUnixOneLiner('alice/cyberverse', 'bad branch'), '');
});
