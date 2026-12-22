import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_APP_CONFIG,
  isOwnerAdminSession,
  isOwnerAdminUser,
  maskEmail,
  OWNER_ADMIN_EMAIL,
  sanitizeMaintenanceMessage,
} from './adminSync.ts';

test('maskEmail hides personal characters while preserving domain readability', () => {
  assert.equal(maskEmail('sovatraa.reth@gmail.com'), 'so***h@gmail.com');
  assert.equal(maskEmail('ab@example.org'), 'a***@example.org');
  assert.equal(maskEmail('invalid-email'), '***@***');
});

test('isOwnerAdminUser strictly requires verified owner email', () => {
  assert.equal(isOwnerAdminUser({ email: OWNER_ADMIN_EMAIL, emailVerified: true }), true);
  assert.equal(isOwnerAdminUser({ email: OWNER_ADMIN_EMAIL, emailVerified: false }), false);
  assert.equal(isOwnerAdminUser({ email: 'other@example.com', emailVerified: true }), false);
  assert.equal(isOwnerAdminUser(null), false);
});

test('isOwnerAdminSession rejects guest and local sessions', () => {
  assert.equal(
    isOwnerAdminSession({ mode: 'user', email: OWNER_ADMIN_EMAIL, authProvider: 'firebase-google' }),
    true
  );
  assert.equal(
    isOwnerAdminSession({ mode: 'guest', email: OWNER_ADMIN_EMAIL, authProvider: 'firebase-google' }),
    false
  );
  assert.equal(
    isOwnerAdminSession({ mode: 'user', email: OWNER_ADMIN_EMAIL, authProvider: 'local' }),
    false
  );
});

test('DEFAULT_APP_CONFIG enables all tools and disables maintenance mode', () => {
  assert.equal(DEFAULT_APP_CONFIG.maintenanceMode, false);
  assert.equal(DEFAULT_APP_CONFIG.endpointShieldEnabled, true);
  assert.equal(DEFAULT_APP_CONFIG.mobileRepairEnabled, true);
  assert.equal(DEFAULT_APP_CONFIG.liveDomainAuditEnabled, true);
  assert.equal(DEFAULT_APP_CONFIG.wifiRecoveryEnabled, true);
  assert.equal(DEFAULT_APP_CONFIG.guestAccessEnabled, true);
});

test('sanitizeMaintenanceMessage trims and caps length at 400 chars', () => {
  const longText = `  ${'a'.repeat(500)}  `;
  const clean = sanitizeMaintenanceMessage(longText);
  assert.equal(clean.length, 400);
});
