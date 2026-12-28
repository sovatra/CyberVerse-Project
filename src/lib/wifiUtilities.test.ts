import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSavedWifiCsv,
  buildWifiQrPayload,
  parseSavedWifiOutput,
  SAMPLE_SAVED_WIFI_OUTPUT,
  WIFI_RECOVERY_GUIDES,
} from './wifiRecovery';

test('WIFI_RECOVERY_GUIDES contains zero credential-dumping commands', () => {
  for (const guide of WIFI_RECOVERY_GUIDES) {
    for (const cmd of guide.commands) {
      assert.ok(!/key=clear/i.test(cmd.command), `Unexpected key=clear in ${guide.os}`);
      assert.ok(!/find-generic-password/i.test(cmd.command), `Unexpected keychain dump in ${guide.os}`);
      assert.ok(!/nmcli\s+-s\b/i.test(cmd.command), `Unexpected nmcli secret flag in ${guide.os}`);
      assert.ok(!/\.psk\b/i.test(cmd.command), `Unexpected psk field in ${guide.os}`);
    }
  }
});

test('parseSavedWifiOutput audits encryption posture and always redacts secrets', () => {
  const parsed = parseSavedWifiOutput(SAMPLE_SAVED_WIFI_OUTPUT);
  assert.equal(parsed.length, 4);

  const office = parsed.find((e) => e.ssid === 'Office-HQ-5G');
  assert.ok(office);
  assert.equal(office.password, '[redacted]');
  assert.ok(office.strengthScore >= 90);
  assert.equal(office.warning, null);

  const legacy = parsed.find((e) => e.ssid === 'Legacy-Cafe');
  assert.ok(legacy);
  assert.ok(legacy.warning?.includes('WEP'));

  const tkip = parsed.find((e) => e.ssid === 'Guest-IoT');
  assert.ok(tkip);
  assert.ok(tkip.warning?.includes('TKIP'));
});

test('parseSavedWifiOutput discards secrets from pasted QR or netsh strings', () => {
  const parsed = parseSavedWifiOutput(
    'WIFI:T:WPA;S:Studio-Backup;P:SuperSecretDoNotKeep;;'
  );
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].ssid, 'Studio-Backup');
  assert.equal(parsed[0].password, '[redacted]');
  assert.ok(!JSON.stringify(parsed).includes('SuperSecretDoNotKeep'));
});

test('buildWifiQrPayload omits plaintext credentials', () => {
  const qr = buildWifiQrPayload('Cafe;Home', 'WPA2-Personal', 'NeverIncludeMe');
  assert.ok(!qr.includes('NeverIncludeMe'));
  assert.equal(qr, 'WIFI:T:WPA;S:Cafe\\;Home;P:<ENTER-YOUR-KEY>;;');
});

test('buildSavedWifiCsv redacts credentials and neutralizes formulas', () => {
  const parsed = parseSavedWifiOutput(SAMPLE_SAVED_WIFI_OUTPUT);
  const csv = buildSavedWifiCsv([{ ...parsed[0], ssid: '=1+1' }], false);
  assert.ok(csv.includes('"\'=1+1"'));
  assert.ok(csv.includes('REDACTED'));
});
