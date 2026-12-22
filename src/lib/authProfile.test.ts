import assert from 'node:assert/strict';
import test from 'node:test';
import {
  authenticateLocalAccount,
  changeLocalPassword,
  DEFAULT_ACCOUNTS,
  resetLocalPasswordByEmail,
  updateLocalAccountProfile,
} from './authSession';

test('updateLocalAccountProfile updates name and email and blocks reserved admin email', () => {
  const base = [...DEFAULT_ACCOUNTS];
  const ok = updateLocalAccountProfile(base, 'USR-DEMO-01', '  Dara Sok  ', 'DARA@CYBERVERSE.SEC');
  assert.equal(ok.ok, true);
  if (!ok.ok) return;
  assert.equal(ok.account.name, 'Dara Sok');
  assert.equal(ok.account.email, 'dara@cyberverse.sec');

  const blocked = updateLocalAccountProfile(base, 'USR-DEMO-01', 'Dara', 'admin@cyberverse.sec');
  assert.equal(blocked.ok, false);

  const badEmail = updateLocalAccountProfile(base, 'USR-DEMO-01', 'Dara', 'not-an-email');
  assert.equal(badEmail.ok, false);
});

test('changeLocalPassword validates current password and updates hash cleanly', () => {
  const base = [...DEFAULT_ACCOUNTS];
  const wrong = changeLocalPassword(base, 'USR-DEMO-01', 'WrongPass!', 'NewStrong99!');
  assert.equal(wrong.ok, false);

  const same = changeLocalPassword(base, 'USR-DEMO-01', 'CyberVerse2026!', 'CyberVerse2026!');
  assert.equal(same.ok, false);

  const short = changeLocalPassword(base, 'USR-DEMO-01', 'CyberVerse2026!', '123');
  assert.equal(short.ok, false);

  const updated = changeLocalPassword(base, 'USR-DEMO-01', 'CyberVerse2026!', 'NewStrong99!');
  assert.equal(updated.ok, true);
  if (!updated.ok) return;

  assert.equal(
    authenticateLocalAccount(updated.accounts, 'analyst@cyberverse.sec', 'CyberVerse2026!').ok,
    false
  );
  assert.equal(
    authenticateLocalAccount(updated.accounts, 'analyst@cyberverse.sec', 'NewStrong99!').ok,
    true
  );
});

test('resetLocalPasswordByEmail resets matching local account and blocks unknown/reserved emails', () => {
  const base = [...DEFAULT_ACCOUNTS];
  assert.equal(resetLocalPasswordByEmail(base, 'missing@example.com', 'ResetPass123!').ok, false);
  assert.equal(resetLocalPasswordByEmail(base, 'admin@cyberverse.sec', 'ResetPass123!').ok, false);

  const res = resetLocalPasswordByEmail(base, 'ANALYST@cyberverse.sec', 'ResetPass123!');
  assert.equal(res.ok, true);
  if (!res.ok) return;

  assert.equal(
    authenticateLocalAccount(res.accounts, 'analyst@cyberverse.sec', 'ResetPass123!').ok,
    true
  );
});
