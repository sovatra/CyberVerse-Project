import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildLinuxInstallCommand,
  buildMacInstallCommand,
  buildWindowsInstallCommand,
  DEFAULT_SHARED_APP_URL,
  resolveInstallAppUrl,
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
  assert.ok(lin.includes('cyberverse.desktop'));
  assert.ok(lin.includes('google-chrome'));
  assert.ok(mac.includes('CyberVerse.app/Contents/MacOS/CyberVerse'));
  assert.ok(mac.includes('Info.plist'));
});
