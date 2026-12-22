import test from 'node:test';
import assert from 'node:assert/strict';
import { ITS_REPAIR_ACTIONS } from './itsProData';
import {
  buildItsHtmlReport,
  buildItsTicketSummary,
  buildRtspUrl,
  calculateCctvStorage,
  calculateIpv4Subnet,
  calculatePoeBudget,
  detectMagicBytes,
  inspectDownloadUrl,
  inspectFileExtensionTrap,
  lookupMacOui,
  searchItsRepairs,
} from './itsProEngines';

test('catalog contains all 43 numbered quick repairs', () => {
  assert.equal(ITS_REPAIR_ACTIONS.length, 43);
  const nums = new Set(ITS_REPAIR_ACTIONS.map((r) => r.num));
  assert.equal(nums.size, 43);
});

test('calculateIpv4Subnet computes exact /24 private RFC1918 math', () => {
  const res = calculateIpv4Subnet('192.168.10.45/24');
  assert.equal(res.valid, true);
  assert.equal(res.networkAddress, '192.168.10.0');
  assert.equal(res.broadcastAddress, '192.168.10.255');
  assert.equal(res.subnetMask, '255.255.255.0');
  assert.equal(res.wildcardMask, '0.0.0.255');
  assert.equal(res.firstUsable, '192.168.10.1');
  assert.equal(res.lastUsable, '192.168.10.254');
  assert.equal(res.usableHosts, 254);
  assert.equal(res.scope, 'Private (RFC 1918)');
  assert.equal(res.ipClass, 'C');
});

test('calculateIpv4Subnet handles /32 host route and invalid input', () => {
  const single = calculateIpv4Subnet('10.0.0.1/32');
  assert.equal(single.valid, true);
  assert.equal(single.usableHosts, 1);
  assert.equal(single.firstUsable, '10.0.0.1');
  assert.equal(calculateIpv4Subnet('999.1.1.1/24').valid, false);
  assert.equal(calculateIpv4Subnet('192.168.1.1/33').valid, false);
});

test('buildRtspUrl generates valid vendor streams', () => {
  const hik = buildRtspUrl({ brand: 'hikvision', host: '192.168.1.64', username: 'admin', password: 'pw', channel: 1, stream: 'main' });
  assert.equal(hik.url, 'rtsp://admin:pw@192.168.1.64:554/Streaming/Channels/101');
  assert.ok(hik.redactedUrl.includes('***'));
  const dahua = buildRtspUrl({ brand: 'dahua', host: '10.0.0.5', username: 'admin', password: 'pw', channel: 2, stream: 'sub' });
  assert.ok(dahua.url.includes('channel=2&subtype=1'));
  const tapo = buildRtspUrl({ brand: 'tapo', host: '192.168.0.10', username: 'cam', password: 'pw', stream: 'sub' });
  assert.ok(tapo.url.endsWith('/stream2'));
});

test('calculateCctvStorage calculates exact HDD TB and recommended drive', () => {
  const res = calculateCctvStorage({ cameras: 8, bitrateMbps: 4, hoursPerDay: 24, days: 30 });
  // 4 Mbps / 8 * 3.6 = 1.8 GB/hr * 24 * 8 * 30 = 10,368 GB = 10.37 TB
  assert.equal(res.totalTerabytes, 10.37);
  assert.equal(res.recommendedDriveTb, 12);
});

test('calculatePoeBudget detects healthy, warning, and overload states', () => {
  const ok = calculatePoeBudget({ cameras: 4, wattsPerCamera: 12, switchBudgetWatts: 120 });
  assert.equal(ok.overloaded, false);
  assert.equal(ok.warning, false);
  const warn = calculatePoeBudget({ cameras: 7, wattsPerCamera: 15, switchBudgetWatts: 120 });
  assert.equal(warn.warning, true);
  assert.equal(warn.overloaded, false);
  const over = calculatePoeBudget({ cameras: 10, wattsPerCamera: 15.4, switchBudgetWatts: 120 });
  assert.equal(over.overloaded, true);
  assert.ok(over.headroomWatts < 0);
});

test('lookupMacOui identifies Hikvision, Dahua, and unknown MACs', () => {
  assert.equal(lookupMacOui('44-47-cc-11-22-33').vendor, 'Hikvision Digital');
  assert.equal(lookupMacOui('a0bd.1d00.1122').vendor, 'Dahua Technology');
  assert.equal(lookupMacOui('FF:EE:DD:00:11:22').category, 'Unknown');
});

test('inspectFileExtensionTrap catches double extensions and RTL override', () => {
  const trap = inspectFileExtensionTrap('invoice_2026.pdf.exe');
  assert.equal(trap.doubleExtension, true);
  assert.equal(trap.risk, 'critical');

  const rtl = inspectFileExtensionTrap('photo\u202Egpj.exe');
  assert.equal(rtl.rtlOverride, true);
  assert.equal(rtl.risk, 'critical');

  const safe = inspectFileExtensionTrap('quarterly_report.pdf');
  assert.equal(safe.risk, 'low');
});

test('detectMagicBytes flags spoofed MZ/ELF/APK headers and passes valid files', () => {
  const fakePdfMz = detectMagicBytes(new Uint8Array([0x4d, 0x5a, 0x90, 0x00]), 'invoice.pdf');
  assert.equal(fakePdfMz.spoofed, true);
  assert.equal(fakePdfMz.risk, 'critical');
  assert.ok(fakePdfMz.detectedFormat.includes('MZ'));

  const fakePngElf = detectMagicBytes(new Uint8Array([0x7f, 0x45, 0x4c, 0x46, 0x02]), 'avatar.png');
  assert.equal(fakePngElf.spoofed, true);
  assert.equal(fakePngElf.risk, 'critical');

  const fakeJpgZip = detectMagicBytes(new Uint8Array([0x50, 0x4b, 0x03, 0x04]), 'receipt.jpg');
  assert.equal(fakeJpgZip.spoofed, true);
  assert.equal(fakeJpgZip.risk, 'high');

  const validPdf = detectMagicBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]), 'report.pdf');
  assert.equal(validPdf.spoofed, false);
  assert.equal(validPdf.risk, 'low');

  const validApk = detectMagicBytes(new Uint8Array([0x50, 0x4b, 0x03, 0x04]), 'installer.apk');
  assert.equal(validApk.spoofed, false);
  assert.equal(validApk.risk, 'low');

  const validDocx = detectMagicBytes(new Uint8Array([0x50, 0x4b, 0x03, 0x04]), 'notes.docx');
  assert.equal(validDocx.spoofed, false);
  assert.equal(validDocx.risk, 'low');
});

test('inspectDownloadUrl flags raw IP HTTP executable links', () => {
  const bad = inspectDownloadUrl('http://185.220.101.4/update.pdf.exe');
  assert.equal(bad.valid, true);
  assert.equal(bad.risk, 'critical');

  const ok = inspectDownloadUrl('https://github.com/org/repo/releases');
  assert.equal(ok.risk, 'low');
});

test('searchItsRepairs filters by bilingual keywords and permission level', () => {
  const printers = searchItsRepairs(ITS_REPAIR_ACTIONS, 'printer', 'ALL');
  assert.ok(printers.length >= 3);
  const cyberOnly = searchItsRepairs(ITS_REPAIR_ACTIONS, '', 'CYBER');
  assert.equal(cyberOnly.length, 4);
  const khmer = searchItsRepairs(ITS_REPAIR_ACTIONS, 'សម្អាត', 'SAFE');
  assert.ok(khmer.length >= 2);
});

test('buildItsHtmlReport escapes untrusted HTML safely and ticket summary formats properly', () => {
  const html = buildItsHtmlReport(ITS_REPAIR_ACTIONS, ['safe-temp'], {
    hostLabel: '<script>alert(1)</script>',
    technician: 'Sovatra',
  });
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));

  const ticket = buildItsTicketSummary(ITS_REPAIR_ACTIONS, ['safe-temp', 'printer-0x11b'], 'PC-01');
  assert.ok(ticket.includes('PC-01'));
  assert.ok(ticket.includes('0x0000011b'));
});
