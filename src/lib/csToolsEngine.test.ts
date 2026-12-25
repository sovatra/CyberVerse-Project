import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CS_CAREER_PATHS,
  CS_COURSES,
  CS_TOOLS_CATALOG,
  computeChecklistProgress,
  matchCareersByCourses,
} from './csCareerData';
import {
  analyzeJsonPayload,
  calculateChmod,
  calculateIpv4Cidr,
  computeBitwiseOp,
  convertNumberBase,
  decodeBase64Utf8,
  decodeJwtOffline,
  encodeBase64Utf8,
  evaluateBigO,
  evaluateRegex,
  generateSortingSteps,
  inspectIeee754Float32,
  lintSqlQuery,
  parseCronExpression,
  runMiniSqlQuery,
  traceBinarySearch,
} from './csToolsEngine';

test('csCareerData catalog covers 12 careers, 15 courses, and 9 interactive tools', () => {
  assert.equal(CS_CAREER_PATHS.length, 12);
  assert.equal(CS_COURSES.length, 15);
  assert.equal(CS_TOOLS_CATALOG.length, 9);

  const courseSet = new Set(CS_COURSES.map((c) => c.id));
  const toolSet = new Set(CS_TOOLS_CATALOG.map((t) => t.id));
  for (const career of CS_CAREER_PATHS) {
    assert.ok(career.skills.length >= 4);
    for (const cid of career.courseIds) {
      assert.ok(courseSet.has(cid), `Unknown course ${cid} in ${career.id}`);
    }
    for (const tid of career.linkedCsTools) {
      assert.ok(toolSet.has(tid), `Unknown tool ${tid} in ${career.id}`);
    }
  }
});

test('matchCareersByCourses ranks security highest when Security/Networks/OS selected', () => {
  const ranked = matchCareersByCourses(['sec', 'net', 'os', 'web', 'arch']);
  assert.equal(ranked[0].career.id, 'security');
  assert.equal(ranked[0].matchPct, 100);
});

test('computeChecklistProgress calculates exact percentage', () => {
  const sw = CS_CAREER_PATHS[0];
  const progress = computeChecklistProgress(sw, [sw.skills[0].id, sw.skills[1].id]);
  assert.equal(progress.done, 2);
  assert.equal(progress.total, sw.skills.length);
  assert.equal(progress.pct, Math.round((2 / sw.skills.length) * 100));
});

test('number base, bitwise, and IEEE-754 engines calculate accurately', () => {
  const hexRes = convertNumberBase('FF', 16);
  assert.equal(hexRes.ok, true);
  assert.equal(hexRes.decimalBigInt, '255');
  assert.equal(hexRes.binary, '11111111');
  assert.equal(hexRes.octal, '377');

  assert.equal(convertNumberBase('102', 2).ok, false);
  assert.equal(computeBitwiseOp(0b1100, 0b1010, 'XOR').result, 0b0110);
  const flt = inspectIeee754Float32(3.5);
  assert.equal(flt.sign, '0');
  assert.equal(flt.hex, '0x40600000');
});

test('Big-O, sorting algorithms, and binary search produce valid traces', () => {
  const bigO = evaluateBigO(100);
  assert.equal(bigO.find((r) => r.id === 'const')?.opsNumeric, 1);
  assert.equal(bigO.find((r) => r.id === 'quad')?.opsNumeric, 10000);

  for (const algo of ['bubble', 'selection', 'insertion', 'merge', 'quick'] as const) {
    const steps = generateSortingSteps([14, 3, 27, 9, 1], algo);
    assert.ok(steps.length >= 2);
    assert.deepEqual(steps[steps.length - 1].array, [1, 3, 9, 14, 27]);
  }

  const bs = traceBinarySearch([9, 1, 5, 3, 7], 7);
  assert.deepEqual(bs.sortedArray, [1, 3, 5, 7, 9]);
  assert.equal(bs.foundIndex, 3);
});

test('JSON analyzer, Regex tester, and JWT offline decoder work cleanly', () => {
  const j = analyzeJsonPayload('{"z":1,"a":{"ok":true}}', true, 'Sample');
  assert.equal(j.valid, true);
  assert.equal(j.keyCount, 3);
  assert.ok(j.formatted.indexOf('"a"') < j.formatted.indexOf('"z"'));
  assert.ok(j.tsInterface.includes('export interface Sample'));
  assert.equal(analyzeJsonPayload('{bad').valid, false);

  const r = evaluateRegex('\\b(\\d{4})-(\\d{2})-(\\d{2})\\b', 'g', 'Date: 2026-12-25');
  assert.equal(r.ok, true);
  assert.equal(r.matches.length, 1);
  assert.deepEqual(r.matches[0].groups, ['2026', '12', '25']);

  const hdr = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const pay = Buffer.from(JSON.stringify({ sub: '123', exp: 1000 })).toString('base64url');
  const jwt = decodeJwtOffline(`${hdr}.${pay}.sig`, 2000);
  assert.equal(jwt.ok, true);
  assert.equal(jwt.isExpired, true);
  assert.ok(jwt.warnings.some((w) => w.includes('alg is "none"')));
});

test('Mini SQL sandbox, linter, Cron parser, Base64 UTF-8, chmod, and CIDR work', () => {
  const sqlRes = runMiniSqlQuery("SELECT name, gpa FROM students WHERE gpa >= 3.8 ORDER BY gpa DESC LIMIT 2");
  assert.equal(sqlRes.ok, true);
  assert.equal(sqlRes.rows.length, 2);
  assert.ok(Number(sqlRes.rows[0].gpa) >= Number(sqlRes.rows[1].gpa));

  const grp = runMiniSqlQuery('SELECT major, COUNT(*) AS total FROM students GROUP BY major ORDER BY total DESC');
  assert.equal(grp.ok, true);
  assert.ok(grp.rows.length >= 4);

  assert.ok(lintSqlQuery('DELETE FROM users').some((f) => f.severity === 'danger'));

  const cron = parseCronExpression('0 9 * * 1-5', new Date('2026-01-01T00:00:00Z'));
  assert.equal(cron.ok, true);
  assert.equal(cron.nextRuns.length, 5);

  const kh = 'សួស្តី Computer Science';
  const encoded = encodeBase64Utf8(kh);
  assert.equal(decodeBase64Utf8(encoded).text, kh);

  const cm = calculateChmod({
    owner: { r: true, w: true, x: true },
    group: { r: true, w: false, x: true },
    other: { r: true, w: true, x: true },
  });
  assert.equal(cm.octal, '757');
  assert.ok(cm.riskWarning);

  const cidr = calculateIpv4Cidr('192.168.10.5/24');
  assert.equal(cidr.ok, true);
  assert.equal(cidr.networkAddress, '192.168.10.0');
  assert.equal(cidr.broadcastAddress, '192.168.10.255');
  assert.equal(cidr.usableHosts, 254);
  assert.equal(cidr.isPrivate, true);
});
