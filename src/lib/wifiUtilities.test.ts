import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSavedWifiCsv,
  buildWifiQrPayload,
  parseSavedWifiOutput,
  SAMPLE_SAVED_WIFI_OUTPUT,
} from './wifiRecovery';

test('parseSavedWifiOutput parses Windows netsh blocks and Wi-Fi QR strings', () => {
  const parsed = parseSavedWifiOutput(SAMPLE_SAVED_WIFI_OUTPUT);
  assert.equal(parsed.length, 4);

  const office = parsed.find((e) => e.ssid === 'Office-HQ-5G');
  assert.ok(office);
  assert.equal(office.password, 'Mekong!Secure#2026');
  assert.equal(office.warning, null);

  const legacy = parsed.find((e) => e.ssid === 'Legacy-Cafe');
  assert.ok(legacy);
  assert.ok(legacy.warning?.includes('WEP'));

  const qr = parsed.find((e) => e.ssid === 'Studio-Backup');
  assert.ok(qr);
  assert.equal(qr.sourceFormat, 'wifi-qr');
});

test('parseSavedWifiOutput parses Linux nmcli output', () => {
  const parsed = parseSavedWifiOutput('HQ-Lab:wpa-psk:Strong#Pass!2026');
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].ssid, 'HQ-Lab');
  assert.equal(parsed[0].sourceFormat, 'linux-nmcli');
  assert.equal(parsed[0].password, 'Strong#Pass!2026');
});

test('buildWifiQrPayload formats valid WPA string and escapes special chars', () => {
  const qr = buildWifiQrPayload('Cafe;Home', 'WPA2-Personal', 'a:b,c');
  assert.equal(qr, 'WIFI:T:WPA;S:Cafe\\;Home;P:a\\:b\\,c;;');
});

test('buildSavedWifiCsv masks passwords and neutralizes formulas', () => {
  const parsed = parseSavedWifiOutput(SAMPLE_SAVED_WIFI_OUTPUT);
  const csv = buildSavedWifiCsv([{ ...parsed[0], ssid: '=1+1' }], true);
  assert.ok(csv.includes('"\'=1+1"'));
  assert.ok(!csv.includes('Mekong!Secure#2026'));
  assert.ok(csv.includes('••••••••'));
});
