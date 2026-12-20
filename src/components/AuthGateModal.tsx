import React, { useState } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';
import {
  authenticateLocalAccount,
  registerLocalAccount,
  type StoredAccount,
} from '../lib/authSession';
import { getCyberVerseCopy } from '../lib/cyberverseCopy';
import type { Language, UserSession } from '../lib/types';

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

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (tab === 'signin') {
      const res = authenticateLocalAccount(accounts, email, password);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated(res.session);
      onClose();
    } else {
      const res = registerLocalAccount(accounts, name, email, password, role);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated(res.session, res.account);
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cyberverse-auth-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-700/80 bg-[#0E1626] p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10">
              {reason ? (
                <Lock className="h-5 w-5 text-sky-400" />
              ) : (
                <ShieldCheck className="h-5 w-5 text-sky-400" />
              )}
            </div>
            <div>
              <h2
                id="cyberverse-auth-title"
                className="font-display text-lg font-semibold text-slate-50"
              >
                {reason ? copy.modalGuestTitle : 'CyberVerse'}
              </h2>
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

        <div
          role="tablist"
          aria-label="Authentication mode"
          className="mt-5 grid grid-cols-2 gap-1 rounded-md border border-slate-800 bg-[#0B1120] p-1"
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5" noValidate>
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

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3.5 text-xs">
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
  );
}
