import type { UserSession } from './types';

export interface StoredAccount {
  id: string;
  name: string;
  email: string;
  role: 'Security Admin' | 'SOC Analyst' | 'Endpoint Engineer';
  passwordHash: string;
  createdAt: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

/**
 * Deterministic lightweight hash for client-only demo account verification.
 * Note: This is strictly for local browser workspace accounts (no server secrets).
 */
export function hashLocalPassword(password: string): string {
  const input = `cyberverse::${password}`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export const DEFAULT_ACCOUNTS: StoredAccount[] = [
  {
    id: 'USR-DEMO-01',
    name: 'Elena Vance',
    email: 'analyst@cyberverse.sec',
    role: 'SOC Analyst',
    passwordHash: hashLocalPassword('CyberVerse2026!'),
    createdAt: '2026-12-01T00:00:00Z',
  },
];

/**
 * Migrates cached browser accounts by replacing any legacy `admin@cyberverse.sec`
 * demo entry with the non-admin `analyst@cyberverse.sec` SOC Analyst account.
 */
export function migrateDemoAccounts(stored: StoredAccount[]): StoredAccount[] {
  const cleaned = stored.filter(
    (acc) => acc.email.trim().toLowerCase() !== 'admin@cyberverse.sec'
  );
  const hasDemo = cleaned.some(
    (acc) => acc.email.trim().toLowerCase() === 'analyst@cyberverse.sec'
  );
  if (!hasDemo) {
    return [...DEFAULT_ACCOUNTS, ...cleaned];
  }
  return cleaned;
}

export function createGuestSession(): UserSession {
  return {
    mode: 'guest',
    id: 'GUEST-EXPLORER',
    name: 'Guest Explorer',
    email: '',
    role: 'Guest (Read-Only Actions)',
    signedInAt: new Date().toISOString(),
  };
}

export function createUserSession(account: StoredAccount): UserSession {
  return {
    mode: 'user',
    id: account.id,
    name: account.name,
    email: account.email,
    role: account.role,
    signedInAt: new Date().toISOString(),
  };
}

export function authenticateLocalAccount(
  accounts: StoredAccount[],
  email: string,
  password: string
): { ok: true; session: UserSession } | { ok: false; error: string } {
  const normalized = email.trim().toLowerCase();
  if (!isValidEmail(normalized)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }

  const existing = accounts.find((a) => a.email.toLowerCase() === normalized);
  if (!existing) {
    return { ok: false, error: 'No account found for that email. Switch to Create Account to register.' };
  }

  if (existing.passwordHash !== hashLocalPassword(password)) {
    return { ok: false, error: 'Incorrect password. Please try again.' };
  }

  return { ok: true, session: createUserSession(existing) };
}

export function registerLocalAccount(
  accounts: StoredAccount[],
  name: string,
  email: string,
  password: string,
  role: StoredAccount['role']
): { ok: true; account: StoredAccount; session: UserSession } | { ok: false; error: string } {
  const cleanName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  if (cleanName.length < 2) {
    return { ok: false, error: 'Please enter your full name (at least 2 characters).' };
  }
  if (!isValidEmail(normalizedEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }
  if (accounts.some((a) => a.email.toLowerCase() === normalizedEmail)) {
    return { ok: false, error: 'An account with this email already exists. Please sign in.' };
  }

  const account: StoredAccount = {
    id: `USR-${Date.now().toString(36).toUpperCase()}`,
    name: cleanName,
    email: normalizedEmail,
    role,
    passwordHash: hashLocalPassword(password),
    createdAt: new Date().toISOString(),
  };

  return {
    ok: true,
    account,
    session: createUserSession(account),
  };
}

export function canPerformProtectedAction(session: UserSession | null): boolean {
  return session?.mode === 'user';
}

export function updateLocalAccountProfile(
  accounts: StoredAccount[],
  accountId: string,
  nextName: string,
  nextEmail: string
): { ok: true; accounts: StoredAccount[]; account: StoredAccount } | { ok: false; error: string } {
  const cleanName = nextName.trim();
  const normalizedEmail = nextEmail.trim().toLowerCase();

  if (cleanName.length < 2) {
    return { ok: false, error: 'Display name must be at least 2 characters.' };
  }
  if (!isValidEmail(normalizedEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (normalizedEmail === 'admin@cyberverse.sec') {
    return { ok: false, error: 'This email address is reserved and cannot be used.' };
  }

  const target = accounts.find((a) => a.id === accountId);
  if (!target) {
    return { ok: false, error: 'Local account not found.' };
  }

  const conflict = accounts.some(
    (a) => a.id !== accountId && a.email.trim().toLowerCase() === normalizedEmail
  );
  if (conflict) {
    return { ok: false, error: 'Another local account already uses that email address.' };
  }

  const updated: StoredAccount = {
    ...target,
    name: cleanName.slice(0, 80),
    email: normalizedEmail,
  };
  return {
    ok: true,
    account: updated,
    accounts: accounts.map((a) => (a.id === accountId ? updated : a)),
  };
}

export function changeLocalPassword(
  accounts: StoredAccount[],
  accountId: string,
  currentPassword: string,
  newPassword: string
): { ok: true; accounts: StoredAccount[] } | { ok: false; error: string } {
  const target = accounts.find((a) => a.id === accountId);
  if (!target) {
    return { ok: false, error: 'Local account not found.' };
  }
  if (target.passwordHash !== hashLocalPassword(currentPassword)) {
    return { ok: false, error: 'Current password is incorrect.' };
  }
  if (newPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters.' };
  }
  if (newPassword === currentPassword) {
    return { ok: false, error: 'New password must be different from your current password.' };
  }

  const nextHash = hashLocalPassword(newPassword);
  return {
    ok: true,
    accounts: accounts.map((a) => (a.id === accountId ? { ...a, passwordHash: nextHash } : a)),
  };
}

export function resetLocalPasswordByEmail(
  accounts: StoredAccount[],
  email: string,
  newPassword: string
): { ok: true; accounts: StoredAccount[]; account: StoredAccount } | { ok: false; error: string } {
  const normalizedEmail = email.trim().toLowerCase();
  if (!isValidEmail(normalizedEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (normalizedEmail === 'admin@cyberverse.sec') {
    return { ok: false, error: 'Password reset is not available for reserved accounts.' };
  }
  if (newPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters.' };
  }

  const target = accounts.find((a) => a.email.trim().toLowerCase() === normalizedEmail);
  if (!target) {
    return { ok: false, error: 'No local account found for that email address.' };
  }

  const updated: StoredAccount = {
    ...target,
    passwordHash: hashLocalPassword(newPassword),
  };
  return {
    ok: true,
    account: updated,
    accounts: accounts.map((a) => (a.id === target.id ? updated : a)),
  };
}
