import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { Cloud, Lock, X } from 'lucide-react';
import {
  authenticateLocalAccount,
  registerLocalAccount,
  type StoredAccount,
} from '../lib/authSession';
import { ensureUserProfile } from '../lib/cloudSync';
import { getCyberVerseCopy } from '../lib/cyberverseCopy';
import { auth, googleProvider } from '../lib/firebase';
import type { Language, UserSession } from '../lib/types';
import { CyberVerseBrandEmblem } from './CyberVerseLogo';

interface AuthGateModalProps {
  open: boolean;
  reason?: string;
  accounts: StoredAccount[];
  lang: Language;
  onClose: () => void;
  onAuthenticated: (session: UserSession, newAccount?: StoredAccount) => void;
}

export function AuthGateModal({
  open,
  reason,
  accounts,
  lang,
  onClose,
  onAuthenticated,
}: AuthGateModalProps) {
  const copy = getCyberVerseCopy(lang).auth;
  const [tab, setTab] = useState<'signin' | 'register'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<StoredAccount['role']>('Security Admin');
  const [error, setError] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await ensureUserProfile(cred.user);
      const nextSession: UserSession = {
        mode: 'user',
        id: cred.user.uid,
        name: profile.displayName,
        email: profile.email,
        role: profile.role,
        signedInAt: new Date().toISOString(),
        authProvider: 'firebase-google',
      };
      onAuthenticated(nextSession);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      if (/popup-closed-by-user/i.test(msg)) {
        setError(lang === 'km' ? 'ការចូលដោយ Google ត្រូវបានបោះបង់។' : 'Google sign-in window was closed.');
      } else {
        setError(msg);
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (tab === 'signin') {
      const res = authenticateLocalAccount(accounts, email, password);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated({ ...res.session, authProvider: 'local' });
      onClose();
    } else {
      const res = registerLocalAccount(accounts, name, email, password, role);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated({ ...res.session, authProvider: 'local' }, res.account);
      onClose();
    }
  };

  const handleFillDemo = () => {
    setTab('signin');
    setEmail('admin@cyberverse.sec');
    setPassword('CyberVerse2026!');
    setError('');
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cyberverse-auth-title"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-xl border border-slate-700/80 bg-[#0E1626] shadow-2xl">
        {/* Subtle orbital line-art header backdrop */}
        <div className="relative overflow-hidden border-b border-slate-800/80 bg-gradient-to-b from-sky-950/35 via-[#0E1626] to-[#0E1626] px-6 pb-5 pt-6">
          <svg
            aria-hidden="true"
            viewBox="0 0 440 120"
            className="pointer-events-none absolute -right-10 -top-8 h-36 w-80 opacity-[0.16]"
            fill="none"
          >
            <ellipse cx="320" cy="40" rx="140" ry="52" stroke="#38BDF8" strokeWidth="1" transform="rotate(-14 320 40)" />
            <ellipse cx="320" cy="40" rx="190" ry="74" stroke="#94A3B8" strokeWidth="0.75" strokeDasharray="4 6" transform="rotate(-14 320 40)" />
            <circle cx="320" cy="40" r="3" fill="#38BDF8" />
          </svg>

          <div className="relative flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <CyberVerseBrandEmblem size={46} />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2
                    id="cyberverse-auth-title"
                    className="font-display text-lg font-semibold text-slate-50"
                  >
                    {reason ? copy.modalGuestTitle : 'CyberVerse'}
                  </h2>
                  {reason && <Lock className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {reason || copy.modalGuestDesc}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.close}
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="px-6 pb-6">

        {/* Real Cloud-Synced Google Sign-In */}
        <div className="mt-5">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={googleBusy}
            className="flex w-full items-center justify-center gap-2.5 rounded-md bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Cloud className="h-4 w-4 text-sky-600" />
            <span>
              {googleBusy
                ? lang === 'km'
                  ? 'កំពុងភ្ជាប់ Google...'
                  : 'Signing in...'
                : lang === 'km'
                  ? 'ចូលប្រើដោយ Google (Sync Cloud)'
                  : 'Continue with Google (Cloud Sync)'}
            </span>
          </button>
          <p className="mt-1.5 text-center text-[11px] text-slate-400">
            {lang === 'km'
              ? 'រក្សាទុកប្រវត្តិស្កេន ច្បាប់ជូនដំណឹង និងកំណត់ត្រាការងារឆ្លងឧបករណ៍'
              : 'Saves scan history, alert rules, notes, and checklists across devices'}
          </p>
        </div>

        <div className="my-4 flex items-center gap-3 text-[11px] text-slate-500">
          <span className="h-px flex-1 bg-slate-800" />
          <span>{lang === 'km' ? 'ឬគណនីក្នុងម៉ាស៊ីន (Local)' : 'or local browser account'}</span>
          <span className="h-px flex-1 bg-slate-800" />
        </div>

        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-2 gap-1 rounded-md border border-slate-800 bg-[#0B1120] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'signin'}
            onClick={() => {
              setTab('signin');
              setError('');
            }}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'signin'
                ? 'bg-slate-800 text-slate-50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {copy.signInTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'register'}
            onClick={() => {
              setTab('register');
              setError('');
            }}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'register'
                ? 'bg-slate-800 text-slate-50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {copy.createTab}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3" noValidate>
          {tab === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-slate-300">
                {copy.nameLabel}
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Sovatra Reth"
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300">
              {copy.emailLabel}
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@organization.com"
              className="mt-1 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300">
              {copy.passwordLabel}
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={tab === 'signin' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="mt-1 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>

          {tab === 'register' && (
            <div>
              <label htmlFor="auth-role" className="block text-xs font-medium text-slate-300">
                {copy.roleLabel}
              </label>
              <select
                id="auth-role"
                value={role}
                onChange={(e) => setRole(e.target.value as StoredAccount['role'])}
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              >
                <option value="Security Admin">Security Admin</option>
                <option value="SOC Analyst">SOC Analyst</option>
                <option value="Endpoint Engineer">Endpoint Engineer</option>
              </select>
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs font-medium text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full rounded-md bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
          >
            {tab === 'signin' ? copy.submitSignIn : copy.submitCreate}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 text-xs">
          <div className="text-slate-400">
            <span className="block font-medium text-slate-300">{copy.demoHintTitle}</span>
            <span className="font-mono text-[11px]">admin@cyberverse.sec</span>
          </div>
          <button
            type="button"
            onClick={handleFillDemo}
            className="rounded-md border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-xs font-medium text-sky-400 transition-colors hover:bg-slate-800 whitespace-nowrap"
          >
            {copy.demoFillBtn}
          </button>
        </div>
        </div>
      </div>
    </div>
  );
}
