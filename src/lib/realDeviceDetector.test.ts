import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDeviceFingerprintLabel, parseDeviceFromAgent } from './realDeviceDetector.ts';

test('parseDeviceFromAgent identifies Windows 10/11, macOS, Fedora/Ubuntu Linux', () => {
  const win = parseDeviceFromAgent(
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
    'Win32',
    0
  );
  assert.equal(win.osFamily, 'windows');
  assert.equal(win.architecture, 'x64');
  assert.equal(win.browserLabel, 'Chrome 131.0');

  const lin = parseDeviceFromAgent(
    'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0 Fedora/45',
    'Linux x86_64',
    0
  );
  assert.equal(lin.osFamily, 'linux');
  assert.equal(lin.osLabel, 'Fedora Linux');
  assert.equal(lin.browserLabel, 'Firefox 133.0');

  const mac = parseDeviceFromAgent(
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_2) AppleWebKit/605.1.15 Version/18.2 Safari/605.1.15',
    'MacIntel',
    0
  );
  assert.equal(mac.osFamily, 'macos');
  assert.equal(mac.osVersion, '15.2');
  assert.equal(mac.browserLabel, 'Safari 18.2');
});

test('parseDeviceFromAgent distinguishes iPhone, iPad (including desktop-mode UA), and Android brands', () => {
  const iphone = parseDeviceFromAgent(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile Safari/604.1',
    'iPhone',
    5
  );
  assert.equal(iphone.osFamily, 'ios');
  assert.equal(iphone.kind, 'phone');

  const ipadDesktopUa = parseDeviceFromAgent(
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15',
    'MacIntel',
    5
  );
  assert.equal(ipadDesktopUa.osFamily, 'ios');
  assert.equal(ipadDesktopUa.osLabel, 'iPadOS');
  assert.equal(ipadDesktopUa.kind, 'tablet');

  const samsung = parseDeviceFromAgent(
    'Mozilla/5.0 (Linux; Android 15; SM-S938B) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36',
    'Linux armv8l',
    5
  );
  assert.equal(samsung.osFamily, 'android');
  assert.equal(samsung.osLabel, 'Android (Samsung)');
  assert.equal(samsung.kind, 'phone');
});

test('buildDeviceFingerprintLabel composes crisp human-readable device summary', () => {
  const label = buildDeviceFingerprintLabel({
    osLabel: 'Fedora Linux',
    osVersion: '45',
    architecture: 'x64',
    browserLabel: 'Chrome 132.0',
  });
  assert.equal(label, 'Fedora Linux 45 (x64) · Chrome 132.0');
});
