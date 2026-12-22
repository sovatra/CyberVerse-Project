import React, { useEffect, useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ArrowLeft, CheckCircle2, Cloud, Eye, EyeOff, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import {
  authenticateLocalAccount,
  registerLocalAccount,
  resetLocalPasswordByEmail,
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
  initialTab?: 'signin' | 'register' | 'reset';
  onClose: () => void;
  onAuthenticated: (session: UserSession, newAccount?: StoredAccount) => void;
  onPasswordReset?: (updatedAccounts: StoredAccount[]) => void;
}

export function AuthGateModal({
  open,
  reason,
  accounts,
  lang,
  initialTab = 'signin',
  onClose,
  onAuthenticated,
  onPasswordReset,
}: AuthGateModalProps) {
  const copy = getCyberVerseCopy(lang).auth;
  const km = lang === 'km';
  const [tab, setTab] = useState<'signin' | 'register' | 'reset'>(initialTab);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<StoredAccount['role']>('SOC Analyst');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setError('');
    setSuccessMsg('');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, initialTab, onClose]);

  if (!open) return null;

  const switchTab = (next: 'signin' | 'register' | 'reset') => {
    setTab(next);
    setError('');
    setSuccessMsg('');
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setSuccessMsg('');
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
        setError(km ? 'ការចូលដោយ Google ត្រូវបានបោះបង់។' : 'Google sign-in window was closed.');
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
    setSuccessMsg('');

    if (tab === 'signin') {
      const res = authenticateLocalAccount(accounts, email, password);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated({ ...res.session, authProvider: 'local' });
      onClose();
    } else if (tab === 'register') {
      if (password !== confirmPassword) {
        setError(km ? 'ពាក្យសម្ងាត់ទាំងពីរមិនដូចគ្នាទេ។' : 'Passwords do not match.');
        return;
      }
      const res = registerLocalAccount(accounts, name, email, password, role);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated({ ...res.session, authProvider: 'local' }, res.account);
      onClose();
    } else {
      if (password !== confirmPassword) {
        setError(km ? 'ពាក្យសម្ងាត់ថ្មីទាំងពីរមិនដូចគ្នាទេ។' : 'New passwords do not match.');
        return;
      }
      const res = resetLocalPasswordByEmail(accounts, email, password);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onPasswordReset?.(res.accounts);
      setSuccessMsg(
        km
          ? `បានកំណត់ពាក្យសម្ងាត់ថ្មីសម្រាប់ ${res.account.email} ជោគជ័យ! អ្នកអាចចូលប្រើឥឡូវនេះបាន។`
          : `Password updated for ${res.account.email}. You can sign in now with your new password.`
      );
      setPassword('');
      setConfirmPassword('');
    }
  };

  const handleFillDemo = () => {
    switchTab('signin');
    setEmail('analyst@cyberverse.sec');
    setPassword('CyberVerse2026!');
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-md sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cyberverse-auth-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="lg-glass relative max-h-[92dvh] w-full max-w-[440px] overflow-y-auto rounded-t-[28px] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-[28px] sm:pb-6">
        {/* Top Close */}
        <button
          type="button"
          onClick={onClose}
          aria-label={copy.close}
          className="lg-glass-button absolute right-4 top-4 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-300 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Modern Centered Hero Header */}
        <div className="px-6 pb-4 pt-7 text-center">
          <div className="mx-auto inline-flex items-center justify-center">
            <CyberVerseBrandEmblem size={52} />
          </div>
          <h2
            id="cyberverse-auth-title"
            className="mt-3 font-display text-xl font-bold tracking-tight text-slate-50"
          >
            {tab === 'reset'
              ? km
                ? 'កំណត់ពាក្យសម្ងាត់ឡើងវិញ'
                : 'Reset Password'
              : reason
                ? copy.modalGuestTitle
                : tab === 'register'
                  ? km
                    ? 'បង្កើតគណនី CyberVerse'
                    : 'Create your CyberVerse ID'
                  : km
                    ? 'សូមស្វាគមន៍មកកាន់ CyberVerse'
                    : 'Welcome to CyberVerse'}
          </h2>
          <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-slate-400">
            {tab === 'reset'
              ? km
                ? 'កំណត់ពាក្យសម្ងាត់ថ្មីសម្រាប់គណនី Local ក្នុងម៉ាស៊ីននេះ។ គណនី Google គ្រប់គ្រងតាម Google Account។'
                : 'Set a new password for your local browser account. Google accounts reset via Google.'
              : reason ||
                (km
                  ? 'ចូលប្រើដើម្បី Sync ទិន្នន័យ ការពារឧបករណ៍ និងទាញយករបាយការណ៍ PDF'
                  : 'Sign in to sync workspaces, manage alerts, and export security reports')}
          </p>
        </div>

        <div className="px-6">
          {/* Google Sign-In (hidden during reset tab for clarity) */}
          {tab !== 'reset' && (
            <>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleBusy}
                className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition-all hover:bg-slate-100 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Cloud className="h-4 w-4 text-sky-600" />
                <span>
                  {googleBusy
                    ? km
                      ? 'កំពុងភ្ជាប់ Google...'
                      : 'Connecting to Google...'
                    : km
                      ? 'បន្តជាមួយ Google (Cloud Sync)'
                      : 'Continue with Google'}
                </span>
              </button>

              <div className="my-4 flex items-center gap-3 text-[11px] text-slate-500">
                <span className="h-px flex-1 bg-white/10" />
                <span>{km ? 'ឬប្រើអ៊ីមែល & ពាក្យសម្ងាត់' : 'or continue with email'}</span>
                <span className="h-px flex-1 bg-white/10" />
              </div>

              {/* Liquid Glass Segmented Tab Control */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-slate-950/40 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'signin'}
                  onClick={() => switchTab('signin')}
                  className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                    tab === 'signin'
                      ? 'bg-sky-500/25 text-white shadow-sm ring-1 ring-inset ring-sky-400/35'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {copy.signInTab}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'register'}
                  onClick={() => switchTab('register')}
                  className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                    tab === 'register'
                      ? 'bg-sky-500/25 text-white shadow-sm ring-1 ring-inset ring-sky-400/35'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {copy.createTab}
                </button>
              </div>
            </>
          )}

          {tab === 'reset' && (
            <button
              type="button"
              onClick={() => switchTab('signin')}
              className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 hover:text-sky-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{km ? 'ត្រឡប់ទៅផ្ទាំងចូលប្រើ' : 'Back to Sign In'}</span>
            </button>
          )}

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
                  className="lg-glass-input mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400/45"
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
                className="lg-glass-input mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400/45"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300">
                  {tab === 'reset'
                    ? km
                      ? 'ពាក្យសម្ងាត់ថ្មី'
                      : 'New Password'
                    : copy.passwordLabel}
                </label>
                {tab === 'signin' && (
                  <button
                    type="button"
                    onClick={() => switchTab('reset')}
                    className="text-[11px] font-medium text-sky-400 hover:text-sky-300"
                  >
                    {km ? 'ភ្លេចពាក្យសម្ងាត់?' : 'Forgot password?'}
                  </button>
                )}
              </div>
              <div className="relative mt-1">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={tab === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={km ? 'យ៉ាងតិច 6 តួអក្សរ' : 'Minimum 6 characters'}
                  className="lg-glass-input w-full rounded-xl px-3.5 py-2.5 pr-10 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400/45"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-100"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {(tab === 'register' || tab === 'reset') && (
              <div>
                <label htmlFor="auth-confirm-password" className="block text-xs font-medium text-slate-300">
                  {km ? 'បញ្ជាក់ពាក្យសម្ងាត់' : 'Confirm Password'}
                </label>
                <input
                  id="auth-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={km ? 'បញ្ចូលពាក្យសម្ងាត់ម្តងទៀត' : 'Re-enter password'}
                  className="lg-glass-input mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400/45"
                />
              </div>
            )}

            {tab === 'register' && (
              <div>
                <label htmlFor="auth-role" className="block text-xs font-medium text-slate-300">
                  {copy.roleLabel}
                </label>
                <select
                  id="auth-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as StoredAccount['role'])}
                  className="lg-glass-input mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/45"
                >
                  <option value="SOC Analyst">SOC Analyst</option>
                  <option value="Endpoint Engineer">Endpoint Engineer</option>
                </select>
              </div>
            )}

            {error && (
              <p role="alert" className="rounded-xl border border-red-500/35 bg-red-950/30 px-3 py-2 text-xs font-medium text-red-300">
                {error}
              </p>
            )}

            {successMsg && (
              <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-500/35 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-all hover:bg-sky-400 active:scale-[0.99] whitespace-nowrap"
            >
              {tab === 'signin' && <Lock className="h-4 w-4" />}
              {tab === 'register' && <ShieldCheck className="h-4 w-4" />}
              {tab === 'reset' && <KeyRound className="h-4 w-4" />}
              <span>
                {tab === 'signin'
                  ? copy.submitSignIn
                  : tab === 'register'
                    ? copy.submitCreate
                    : km
                      ? 'កំណត់ពាក្យសម្ងាត់ថ្មី'
                      : 'Update Password'}
              </span>
            </button>
          </form>

          {/* Clearly Labeled Non-Admin Quick Demo Row */}
          {tab === 'signin' && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3.5 text-xs">
              <div className="text-slate-400">
                <span className="block font-medium text-slate-300">{copy.demoHintTitle}</span>
                <span className="font-mono text-[11px]">analyst@cyberverse.sec · SOC Analyst</span>
              </div>
              <button
                type="button"
                onClick={handleFillDemo}
                className="lg-glass-button rounded-xl px-3 py-1.5 text-xs font-medium text-sky-300 whitespace-nowrap"
              >
                {copy.demoFillBtn}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
