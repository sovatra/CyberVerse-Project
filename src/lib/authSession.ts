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
    email: 'admin@cyberverse.sec',
    role: 'Security Admin',
    passwordHash: hashLocalPassword('CyberVerse2026!'),
    createdAt: '2026-12-01T00:00:00Z',
  },
];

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
