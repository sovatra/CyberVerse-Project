import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SIMPLE_INSTALL_GUIDES,
  buildEnterpriseLinuxPolicyCommand,
  buildEnterpriseMacPolicyCommand,
  buildEnterpriseWebAppPolicyJson,
  buildEnterpriseWindowsPolicyScript,
  detectClientDeviceOs,
  getEnterprisePolicies,
} from './singleAppDeploy.ts';

const FOREIGN_SCRIPT_RE =
  /[\u0E00-\u0E7F\u0E80-\u0EFF\u0900-\u097F\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F\u4E00-\u9FFF\u3040-\u30FF]/;

test('detectClientDeviceOs detects major operating systems accurately', () => {
  assert.equal(detectClientDeviceOs('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Win32'), 'windows');
  assert.equal(detectClientDeviceOs('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)', 'MacIntel'), 'macos');
  assert.equal(detectClientDeviceOs('Mozilla/5.0 (X11; Fedora; Linux x86_64)', 'Linux x86_64'), 'linux');
  assert.equal(detectClientDeviceOs('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', 'iPhone'), 'ios');
  assert.equal(detectClientDeviceOs('Mozilla/5.0 (Linux; Android 14; Pixel 8)', 'Linux armv8l'), 'android');
});

test('buildEnterpriseWebAppPolicyJson emits valid JSON with WebAppInstallForceList', () => {
  const json = buildEnterpriseWebAppPolicyJson('https://sec.example.com');
  const parsed = JSON.parse(json) as {
    WebAppInstallForceList: Array<{ url: string; default_launch_container: string; create_desktop_shortcut: boolean }>;
  };
  assert.equal(parsed.WebAppInstallForceList.length, 1);
  assert.equal(parsed.WebAppInstallForceList[0].url, 'https://sec.example.com');
  assert.equal(parsed.WebAppInstallForceList[0].default_launch_container, 'window');
  assert.equal(parsed.WebAppInstallForceList[0].create_desktop_shortcut, true);
});

test('enterprise Windows, Linux, and macOS policy scripts sanitize bad URLs and include real keys', () => {
  const win = buildEnterpriseWindowsPolicyScript('https://bad;inject');
  const lin = buildEnterpriseLinuxPolicyCommand('https://sec.example.com');
  const mac = buildEnterpriseMacPolicyCommand('https://sec.example.com');
  const policies = getEnterprisePolicies('https://sec.example.com');

  assert.ok(win.includes('WebAppInstallForceList'));
  assert.ok(win.includes('WindowsBuiltInRole]::Administrator'));
  assert.ok(!win.includes('bad;inject'));
  assert.ok(lin.includes('/etc/opt/chrome/policies/managed/cyberverse.json'));
  assert.ok(mac.includes('defaults write com.google.Chrome WebAppInstallForceList'));
  assert.equal(Object.keys(policies).length, 3);
});

test('simple install guides cover all 5 platforms with pure Khmer copy', () => {
  assert.equal(SIMPLE_INSTALL_GUIDES.length, 5);
  for (const g of SIMPLE_INSTALL_GUIDES) {
    assert.ok(g.stepsEn.length >= 2);
    assert.equal(g.stepsKm.length, g.stepsEn.length);
    for (const s of [g.labelKm, g.browserHintKm, ...g.stepsKm]) {
      assert.equal(FOREIGN_SCRIPT_RE.test(s), false, `Found foreign script char in: ${s}`);
    }
  }
});
