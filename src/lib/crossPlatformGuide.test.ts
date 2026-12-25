import assert from 'node:assert/strict';
import test from 'node:test';
import { getCrossPlatformGuides } from './crossPlatformGuide.ts';

const FOREIGN_SCRIPT_RE =
  /[\u0E00-\u0E7F\u0E80-\u0EFF\u0900-\u097F\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F\u4E00-\u9FFF\u3040-\u30FF]/;

test('Fedora commands exclude fictional Flathub refs and unguarded systemd calls', () => {
  const fedora = getCrossPlatformGuides().fedora;
  const allCode = fedora.commands.map((c) => c.code).join('\n');

  assert.ok(!allCode.includes('flathub com.cyberverse.desktop'));
  assert.ok(!allCode.includes('flatpak install'));
  assert.ok(allCode.includes('HOME/Downloads'));
  assert.ok(allCode.includes('scripts/build-fedora.sh'));
  assert.ok(allCode.includes('AppImage'));
  assert.ok(allCode.includes('cat > "$HOME/.config/systemd/user/cyberverse.service"'));
  assert.ok(allCode.includes('rpm -q cyberverse'));
  assert.ok(allCode.includes('rpm -q react-example'));
});

test('Windows commands use valid NSIS /allusers flag and Admin-guarded Defender exclusions', () => {
  const windows = getCrossPlatformGuides().windows;
  const allCode = windows.commands.map((c) => c.code).join('\n');

  assert.ok(!allCode.includes('/perMachine'));
  assert.ok(allCode.includes('/allusers'));
  assert.ok(allCode.includes('/S'));
  assert.ok(allCode.includes('ExecutionPolicy Bypass'));
  assert.ok(allCode.includes('WindowsBuiltInRole]::Administrator'));
  assert.ok(allCode.includes('Test-Path'));
  assert.ok(allCode.includes('ProgramFiles\\CyberVerse'));
  assert.ok(allCode.includes('LOCALAPPDATA\\Programs\\CyberVerse'));
});

test('macOS commands detect arch, use ditto, safely detach DMG, and guard xattr', () => {
  const macos = getCrossPlatformGuides().macos;
  const allCode = macos.commands.map((c) => c.code).join('\n');

  assert.ok(allCode.includes('uname -m'));
  assert.ok(allCode.includes('ditto '));
  assert.ok(!allCode.includes('cp -r /Volumes/'));
  assert.ok(allCode.includes('hdiutil detach'));
  assert.ok(allCode.includes('if [ -d "$APP" ]'));
  assert.ok(allCode.includes('Library/Application Support/CyberVerse'));
  assert.ok(allCode.includes('Library/Caches/com.cyberverse.desktop'));
});

test('all Khmer guide strings contain zero foreign script characters', () => {
  const guides = getCrossPlatformGuides();
  for (const spec of Object.values(guides)) {
    const texts = [
      spec.summaryKm,
      spec.prereqTitleKm,
      spec.prereqNoteKm,
      ...spec.commands.flatMap((c) => [c.titleKm, c.descKm]),
    ];
    for (const t of texts) {
      assert.equal(FOREIGN_SCRIPT_RE.test(t), false, `Found foreign script char in: ${t}`);
    }
  }
});
