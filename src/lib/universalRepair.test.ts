import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildRepairTicketCsv,
  getBrandById,
  getPcCommandsForSymptomAndOs,
  getPcSymptomsForOs,
  PC_REPAIR_SYMPTOMS,
  UNIVERSAL_DEVICE_BRANDS,
  UNIVERSAL_PHONE_SYMPTOMS,
} from './universalRepairData.ts';

test('UNIVERSAL_DEVICE_BRANDS includes iPhone, dedicated iPad, major Android brands, and Other OS', () => {
  const ids = UNIVERSAL_DEVICE_BRANDS.map((b) => b.id);
  for (const required of [
    'iphone',
    'ipad',
    'samsung',
    'xiaomi',
    'oppo',
    'vivo',
    'pixel',
    'huawei',
    'other_phone',
  ]) {
    assert.ok(ids.includes(required as never), `Missing brand profile: ${required}`);
  }
  const ipad = getBrandById('ipad');
  assert.equal(ipad.category, 'tablet');
  assert.ok(ipad.combos.length >= 3);
  assert.ok(ipad.combos.some((c) => c.modeEn.toLowerCase().includes('apple pencil')));
});

test('every brand and symptom has bilingual English and Khmer copy', () => {
  for (const brand of UNIVERSAL_DEVICE_BRANDS) {
    assert.ok(brand.variantsNoteEn.length > 0 && brand.variantsNoteKm.length > 0);
    for (const combo of brand.combos) {
      assert.ok(combo.modeEn.length > 0 && combo.modeKm.length > 0);
      assert.ok(combo.stepsEn.length > 0 && combo.stepsKm.length > 0);
    }
  }
  for (const sym of UNIVERSAL_PHONE_SYMPTOMS) {
    assert.ok(sym.titleEn.length > 0 && sym.titleKm.length > 0);
    assert.ok(sym.steps.length >= 3);
  }
});

test('PC repair toolkit filters symptoms and commands for Windows, macOS, Linux, and Other OS', () => {
  for (const os of ['windows', 'macos', 'linux', 'other'] as const) {
    const symptoms = getPcSymptomsForOs(os);
    assert.ok(symptoms.length >= 3, `Expected >= 3 PC symptoms for ${os}`);
    const cmds = symptoms.flatMap((s) => getPcCommandsForSymptomAndOs(s, os));
    assert.ok(cmds.length >= 3, `Expected >= 3 PC repair commands for ${os}`);
    for (const cmd of cmds) {
      assert.equal(cmd.osFamily, os);
      assert.ok(cmd.command.trim().length > 0);
    }
  }
  assert.ok(PC_REPAIR_SYMPTOMS.some((s) => s.id === 'pc-system-corrupt'));
});

test('buildRepairTicketCsv neutralizes CSV formula injection and masks serial/IMEI to last 4 chars', () => {
  const csv = buildRepairTicketCsv({
    deviceCategory: 'iPad / Tablet',
    brandOrOs: 'iPad (All Models)',
    model: '=SUM(A1:A2)',
    serialLast4: 'F2L99X1234',
    symptomTitle: 'Not Charging',
    completedSteps: ['Checked 20W PD brick', '+Cleaned port'],
    technicianNotes: '@cmd|calc',
    createdAt: '2026-12-21T08:00:00.000Z',
  });
  const lines = csv.split('\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[0].startsWith('CreatedAt,Category,BrandOrOS'));
  assert.ok(lines[1].includes("'=SUM(A1:A2)"));
  assert.ok(lines[1].includes("'@cmd|calc"));
  assert.ok(lines[1].includes('1234'));
  assert.ok(!lines[1].includes('F2L99X1234'));
});
