import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  Globe,
  HardDrive,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  Monitor,
  Palette,
  Radio,
  RotateCcw,
  ShieldCheck,
  Trash2,
  User,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { findBrandLogo } from '../lib/logoCatalog';
import { getProviderDisplayName, isFirebaseAuthProvider, type Language, type UserSession } from '../lib/types';
import { UI_DESIGN_CONCEPTS } from '../lib/uiThemeCatalog';
import { CyberVerseBrandEmblem, useSelectedBrandLogoId } from './CyberVerseLogo';
import { LogoStudioModal } from './LogoStudioModal';
import type { ContrastPreset } from './SidebarLayout';
import { UiStudioModal } from './UiStudioModal';

interface ProfileSettingsViewProps {
  lang: Language;
  session: UserSession;
  cloudUid: string | null;
  contrastPreset: ContrastPreset;
  alertSoundEnabled: boolean;
  streamActive: boolean;
  onChangeLanguage: (lang: Language) => void;
  onChangeContrastPreset: (preset: ContrastPreset) => void;
  onToggleAlertSound: () => void;
  onToggleStreamActive: () => void;
  onUpdateProfile: (name: string, email: string) => { ok: boolean; message: string };
  onChangePassword: (currentPassword: string, newPassword: string) => { ok: boolean; message: string };
  onResetPassword: (email: string, newPassword: string) => { ok: boolean; message: string };
  onClearLocalCache: () => void;
  onOpenLogin: (initialTab?: 'signin' | 'register' | 'reset') => void;
  onSignOut: () => void;
}

const MODE_OPTIONS: Array<{
  id: ContrastPreset;
  labelEn: string;
  labelKm: string;
  swatch: string;
}> = [
  { id: 'obsidian', labelEn: '01 · Obsidian Grid', labelKm: '០១ · Obsidian ងងឹត', swatch: '#090C12' },
  { id: 'daylight', labelEn: '02 · Swiss Daylight', labelKm: '០២ · Swiss ពន្លឺថ្ងៃ', swatch: '#F8FAFC' },
  { id: 'sovereign', labelEn: '03 · Sovereign Slate', labelKm: '០៣ · Sovereign Slate', swatch: '#111317' },
  { id: 'space', labelEn: 'Liquid Sapphire', labelKm: 'កញ្ចក់ទឹកសមុទ្រ', swatch: '#0B1428' },
  { id: 'amber', labelEn: 'Night Shift Warm', labelKm: 'យប់កក់ក្ដៅ', swatch: '#1E1610' },
];

export function ProfileSettingsView({
  lang,
  session,
  cloudUid,
  contrastPreset,
  alertSoundEnabled,
  streamActive,
  onChangeLanguage,
  onChangeContrastPreset,
  onToggleAlertSound,
  onToggleStreamActive,
  onUpdateProfile,
  onChangePassword,
  onResetPassword,
  onClearLocalCache,
  onOpenLogin,
  onSignOut,
}: ProfileSettingsViewProps) {
  const km = lang === 'km';
  const isGuest = session.mode === 'guest';
  const isCloudAccount = isFirebaseAuthProvider(session.authProvider);
  const [uiStudioOpen, setUiStudioOpen] = useState(false);
  const [logoStudioOpen, setLogoStudioOpen] = useState(false);
  const activeLogoId = useSelectedBrandLogoId();
  const activeLogoOption = findBrandLogo(activeLogoId);

  const [displayName, setDisplayName] = useState(session.name);
  const [email, setEmail] = useState(session.email);
  const [profileStatus, setProfileStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const [securityTab, setSecurityTab] = useState<'change' | 'forgot'>('change');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetEmail, setResetEmail] = useState(session.email);
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const [confirmClear, setConfirmClear] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);

  const initials =
    session.name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'CV';

  const storageEntries = (() => {
    try {
      return window.localStorage.length;
    } catch {
      return 0;
    }
  })();

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onUpdateProfile(displayName, email);
    setProfileStatus({ ok: res.ok, text: res.message });
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);
    if (securityTab === 'change') {
      if (newPassword !== confirmPassword) {
        setPasswordStatus({
          ok: false,
          text: km ? 'ពាក្យសម្ងាត់ថ្មីទាំងពីរមិនដូចគ្នាទេ។' : 'New passwords do not match.',
        });
        return;
      }
      const res = onChangePassword(currentPassword, newPassword);
      setPasswordStatus({ ok: res.ok, text: res.message });
      if (res.ok) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } else {
      if (resetNewPassword !== resetConfirmPassword) {
        setPasswordStatus({
          ok: false,
          text: km ? 'ពាក្យសម្ងាត់ថ្មីទាំងពីរមិនដូចគ្នាទេ។' : 'New passwords do not match.',
        });
        return;
      }
      const res = onResetPassword(resetEmail, resetNewPassword);
      setPasswordStatus({ ok: res.ok, text: res.message });
      if (res.ok) {
        setResetNewPassword('');
        setResetConfirmPassword('');
      }
    }
  };

  const handleConfirmClearCache = () => {
    onClearLocalCache();
    setConfirmClear(false);
    setCacheCleared(true);
    window.setTimeout(() => setCacheCleared(false), 2600);
  };

  return (
    <div className="space-y-6">
      {/* Profile Hero Header */}
      <section className="lg-glass rounded-[24px] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-sky-400/35 bg-sky-500/15 font-display text-lg font-bold text-sky-300 sm:h-16 sm:w-16 sm:text-xl">
              {initials}
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-xl font-bold text-slate-50 sm:text-2xl">
                {session.name}
              </h2>
              <p className="mt-0.5 truncate text-xs text-slate-400 sm:text-sm">
                {session.email || (km ? 'កំពុងប្រើជា Guest Mode' : 'Exploring in Guest Mode')}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium">
                <span className="inline-flex items-center gap-1 text-sky-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>{session.role}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-slate-400">
                  {cloudUid ? (
                    <>
                      <Cloud className="h-3.5 w-3.5 text-emerald-400" />
                      <span className="text-emerald-300">
                        {km ? 'Google Cloud Sync សកម្ម' : 'Google Cloud Sync active'}
                      </span>
                    </>
                  ) : (
                    <>
                      <HardDrive className="h-3.5 w-3.5" />
                      <span>{km ? 'រក្សាទុកក្នុង Browser នេះ' : 'Local browser storage'}</span>
                    </>
                  )}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-slate-700/60 bg-slate-800/60 px-2 py-0.5 text-[10px] font-mono text-cyan-300">
                  <span className="text-slate-400">Auth:</span>
                  <span className="font-semibold text-slate-100">{getProviderDisplayName(session.authProvider)}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {isGuest ? (
              <button
                type="button"
                onClick={() => onOpenLogin('signin')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 whitespace-nowrap"
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>{km ? 'ចូលប្រើ / បង្កើតគណនី' : 'Sign In / Create'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignOut}
                className="lg-glass-button inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium text-slate-200 hover:text-red-300 whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{km ? 'ចាកចេញពីគណនី' : 'Sign Out'}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left Column: Profile Details + Password & Forgot Password */}
        <div className="space-y-6 xl:col-span-7">
          {/* Edit Profile */}
          <section className="lg-glass rounded-[22px] p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <User className="h-4 w-4 text-sky-400" />
              <h3 className="font-display text-base font-semibold text-slate-100">
                {km ? 'ព័ត៌មានប្រវត្តិរូប (Profile)' : 'Account Profile'}
              </h3>
            </div>

            {isGuest ? (
              <div className="mt-4 lg-glass-subtle rounded-2xl p-4 text-xs leading-relaxed text-slate-300">
                <p>
                  {km
                    ? 'សូមចូលប្រើ ឬបង្កើតគណនី ដើម្បីកែប្រែឈ្មោះ អ៊ីមែល ពាក្យសម្ងាត់ និងរក្សាទុកការកំណត់ផ្ទាល់ខ្លួន។'
                    : 'Sign in or create an account to edit your display name, email address, and password settings.'}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenLogin('register')}
                  className="mt-3 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                >
                  {km ? 'បង្កើតគណនីថ្មី' : 'Create Account'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="settings-name" className="block text-xs font-medium text-slate-300">
                      {km ? 'ឈ្មោះបង្ហាញ' : 'Display Name'}
                    </label>
                    <input
                      id="settings-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="lg-glass-input mt-1 w-full rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/45"
                    />
                  </div>
                  <div>
                    <label htmlFor="settings-email" className="block text-xs font-medium text-slate-300">
                      {km ? 'អាសយដ្ឋានអ៊ីមែល' : 'Email Address'}
                    </label>
                    <input
                      id="settings-email"
                      type="email"
                      disabled={isCloudAccount}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="lg-glass-input mt-1 w-full rounded-xl px-3.5 py-2 text-sm text-slate-100 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-sky-400/45"
                    />
                  </div>
                </div>

                {isCloudAccount && (
                  <p className="text-[11px] text-slate-400">
                    {km
                      ? 'អ៊ីមែលត្រូវបានគ្រប់គ្រងដោយគណនី Cloud/OAuth។ អ្នកអាចកែឈ្មោះបង្ហាញក្នុងកម្មវិធីនេះបាន។'
                      : 'Your email is managed by your federated Cloud/OAuth identity. Display name updates sync locally.'}
                  </p>
                )}

                {profileStatus && (
                  <p
                    role={profileStatus.ok ? 'status' : 'alert'}
                    className={`flex items-center gap-1.5 text-xs font-medium ${
                      profileStatus.ok ? 'text-emerald-300' : 'text-red-300'
                    }`}
                  >
                    {profileStatus.ok && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                    <span>{profileStatus.text}</span>
                  </p>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400"
                  >
                    {km ? 'រក្សាទុកព័ត៌មាន' : 'Save Profile'}
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Security: Change Password & Forgot Password */}
          <section className="lg-glass rounded-[22px] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Lock className="h-4 w-4 text-sky-400" />
                <h3 className="font-display text-base font-semibold text-slate-100">
                  {km ? 'ពាក្យសម្ងាត់ & សុវត្ថិភាព' : 'Password & Recovery'}
                </h3>
              </div>
              {!isGuest && !isCloudAccount && (
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-slate-100"
                >
                  {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{showPasswords ? (km ? 'លាក់' : 'Hide') : km ? 'បង្ហាញ' : 'Show'}</span>
                </button>
              )}
            </div>

            {isGuest ? (
              <div className="mt-4 lg-glass-subtle rounded-2xl p-4 text-xs text-slate-300">
                <p>
                  {km
                    ? 'ភ្លេចពាក្យសម្ងាត់គណនីរបស់អ្នកមែនទេ? អ្នកអាចកំណត់ឡើងវិញបានផ្ទាល់ពីផ្ទាំង Login។'
                    : 'Forgot your account password? Open the reset password flow anytime.'}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenLogin('reset')}
                  className="lg-glass-button mt-3 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-sky-300"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>{km ? 'ភ្លេចពាក្យសម្ងាត់ / Reset' : 'Forgot Password'}</span>
                </button>
              </div>
            ) : isCloudAccount ? (
              <div className="mt-4 lg-glass-subtle rounded-2xl p-4 text-xs leading-relaxed text-slate-300">
                <p className="font-semibold text-slate-100">
                  {km ? 'គ្រប់គ្រងដោយ Federated Identity Provider' : 'Managed by Federated Identity Provider'}
                </p>
                <p className="mt-1 text-slate-400">
                  {km
                    ? 'CyberVerse មិនរក្សាទុកពាក្យសម្ងាត់ OAuth/Cloud របស់អ្នកឡើយ។ សូមគ្រប់គ្រង 2FA និងពាក្យសម្ងាត់ផ្ទាល់នៅក្នុងគណនី Google, GitHub, Microsoft ឬ Apple របស់អ្នក។'
                    : 'CyberVerse never stores your federated credentials. Manage passwords and 2-Step Verification directly with Google, GitHub, Microsoft, or Apple.'}
                </p>
              </div>
            ) : (
              <>
                <div className="mt-4 grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-slate-950/35 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSecurityTab('change');
                      setPasswordStatus(null);
                    }}
                    className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
                      securityTab === 'change'
                        ? 'bg-sky-500/20 text-sky-200 ring-1 ring-inset ring-sky-400/35'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {km ? 'ប្តូរពាក្យសម្ងាត់' : 'Change Password'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSecurityTab('forgot');
                      setPasswordStatus(null);
                    }}
                    className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
                      securityTab === 'forgot'
                        ? 'bg-sky-500/20 text-sky-200 ring-1 ring-inset ring-sky-400/35'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {km ? 'ភ្លេចពាក្យសម្ងាត់' : 'Forgot / Reset'}
                  </button>
                </div>

                <form onSubmit={handlePasswordSubmit} className="mt-4 space-y-3">
                  {securityTab === 'change' ? (
                    <>
                      <div>
                        <label htmlFor="cur-pw" className="block text-xs font-medium text-slate-300">
                          {km ? 'ពាក្យសម្ងាត់បច្ចុប្បន្ន' : 'Current Password'}
                        </label>
                        <input
                          id="cur-pw"
                          type={showPasswords ? 'text' : 'password'}
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          autoComplete="current-password"
                          className="lg-glass-input mt-1 w-full rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/45"
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="new-pw" className="block text-xs font-medium text-slate-300">
                            {km ? 'ពាក្យសម្ងាត់ថ្មី' : 'New Password'}
                          </label>
                          <input
                            id="new-pw"
                            type={showPasswords ? 'text' : 'password'}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            autoComplete="new-password"
                            placeholder="Min 6 chars"
                            className="lg-glass-input mt-1 w-full rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/45"
                          />
                        </div>
                        <div>
                          <label htmlFor="confirm-pw" className="block text-xs font-medium text-slate-300">
                            {km ? 'បញ្ជាក់ពាក្យសម្ងាត់ថ្មី' : 'Confirm New'}
                          </label>
                          <input
                            id="confirm-pw"
                            type={showPasswords ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            autoComplete="new-password"
                            className="lg-glass-input mt-1 w-full rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/45"
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="text-[11px] text-slate-400">
                        {km
                          ? 'កំណត់ពាក្យសម្ងាត់ឡើងវិញសម្រាប់គណនី Local ក្នុង Browser នេះដោយប្រើអ៊ីមែលរបស់អ្នក។'
                          : 'Reset the password for a local account stored in this browser using its email address.'}
                      </p>
                      <div>
                        <label htmlFor="reset-email" className="block text-xs font-medium text-slate-300">
                          {km ? 'អ៊ីមែលគណនី' : 'Account Email'}
                        </label>
                        <input
                          id="reset-email"
                          type="email"
                          value={resetEmail}
                          onChange={(e) => setResetEmail(e.target.value)}
                          className="lg-glass-input mt-1 w-full rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/45"
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="reset-new-pw" className="block text-xs font-medium text-slate-300">
                            {km ? 'ពាក្យសម្ងាត់ថ្មី' : 'New Password'}
                          </label>
                          <input
                            id="reset-new-pw"
                            type={showPasswords ? 'text' : 'password'}
                            value={resetNewPassword}
                            onChange={(e) => setResetNewPassword(e.target.value)}
                            placeholder="Min 6 chars"
                            className="lg-glass-input mt-1 w-full rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/45"
                          />
                        </div>
                        <div>
                          <label htmlFor="reset-confirm-pw" className="block text-xs font-medium text-slate-300">
                            {km ? 'បញ្ជាក់ពាក្យសម្ងាត់' : 'Confirm Password'}
                          </label>
                          <input
                            id="reset-confirm-pw"
                            type={showPasswords ? 'text' : 'password'}
                            value={resetConfirmPassword}
                            onChange={(e) => setResetConfirmPassword(e.target.value)}
                            className="lg-glass-input mt-1 w-full rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/45"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {passwordStatus && (
                    <p
                      role={passwordStatus.ok ? 'status' : 'alert'}
                      className={`flex items-center gap-1.5 text-xs font-medium ${
                        passwordStatus.ok ? 'text-emerald-300' : 'text-red-300'
                      }`}
                    >
                      {passwordStatus.ok && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                      <span>{passwordStatus.text}</span>
                    </p>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400"
                    >
                      {securityTab === 'change'
                        ? km
                          ? 'ផ្លាស់ប្តូរពាក្យសម្ងាត់'
                          : 'Update Password'
                        : km
                          ? 'កំណត់ពាក្យសម្ងាត់ឡើងវិញ'
                          : 'Reset Password'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </section>
        </div>

        {/* Right Column: App Preferences + Privacy & Cache */}
        <div className="space-y-6 xl:col-span-5">
          <section className="lg-glass rounded-[22px] p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <Monitor className="h-4 w-4 text-sky-400" />
              <h3 className="font-display text-base font-semibold text-slate-100">
                {km ? 'ការកំណត់កម្មវិធី (Preferences)' : 'App Preferences'}
              </h3>
            </div>

            {/* Language */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs">
                <Globe className="h-4 w-4 text-slate-400" />
                <div>
                  <p className="font-medium text-slate-100">{km ? 'ភាសាកម្មវិធី' : 'Language'}</p>
                  <p className="text-[11px] text-slate-400">{km ? 'English / ភាសាខ្មែរ' : 'Switch interface language'}</p>
                </div>
              </div>
              <div className="inline-flex rounded-xl border border-white/10 bg-slate-950/40 p-0.5">
                <button
                  type="button"
                  onClick={() => onChangeLanguage('en')}
                  aria-pressed={lang === 'en'}
                  className={`rounded-lg px-3 py-1 text-xs font-medium ${
                    lang === 'en' ? 'bg-sky-500/25 text-white' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLanguage('km')}
                  aria-pressed={lang === 'km'}
                  className={`rounded-lg px-3 py-1 text-xs font-medium ${
                    lang === 'km' ? 'bg-sky-500/25 text-white' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  ខ្មែរ
                </button>
              </div>
            </div>

            {/* Display Modes & 3 UI Concepts */}
            <div className="border-t border-white/10 pt-4">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-200">
                  {km ? 'ប្លង់ UI & ទម្រង់ពន្លឺ' : 'UI Architecture & Theme'}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setUiStudioOpen(true)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-400 hover:underline"
                  >
                    <Layers className="h-3 w-3" />
                    <span>{km ? `មើលរូបភាព ${UI_DESIGN_CONCEPTS.length} ប្លង់` : `Inspect ${UI_DESIGN_CONCEPTS.length} Mockups`}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLogoStudioOpen(true)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 hover:underline"
                  >
                    <Palette className="h-3 w-3" />
                    <span>{km ? 'ឡូហ្គោ 12' : '12 Logos'}</span>
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-2">
                {MODE_OPTIONS.map((opt) => {
                  const active = contrastPreset === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeContrastPreset(opt.id)}
                      aria-pressed={active}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-all ${
                        active
                          ? 'border-sky-400/55 bg-sky-500/18 text-slate-50'
                          : 'lg-glass-subtle text-slate-300 hover:border-sky-400/30'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-500/60"
                        style={{ backgroundColor: opt.swatch }}
                        aria-hidden="true"
                      />
                      <span className="truncate font-medium">{km ? opt.labelKm : opt.labelEn}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#090C12] px-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <CyberVerseBrandEmblem size={30} logoId={activeLogoId} />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-100">
                      #{activeLogoOption.number} {km ? activeLogoOption.nameKm : activeLogoOption.name}
                    </p>
                    <p className="truncate text-[10px] text-slate-400">
                      {km ? 'ឡូហ្គោសកម្មបច្ចុប្បន្ន (#04 Orbital Core ជាលំនាំដើម)' : 'Active brand mark (#04 Orbital Core Sphere default)'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLogoStudioOpen(true)}
                  className="shrink-0 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20"
                >
                  {km ? 'ប្តូរឡូហ្គោ (12)' : 'Switch Logo (12)'}
                </button>
              </div>
            </div>

            {/* Toggles */}
            <div className="space-y-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={onToggleAlertSound}
                aria-pressed={alertSoundEnabled}
                className="lg-glass-subtle flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-3 text-left text-xs"
              >
                <span className="flex items-center gap-2.5">
                  {alertSoundEnabled ? (
                    <Volume2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-slate-400" />
                  )}
                  <span>
                    <span className="block font-medium text-slate-100">
                      {km ? 'សំឡេងជូនដំណឹងបន្ទាន់' : 'Critical Alert Chime'}
                    </span>
                    <span className="block text-[11px] text-slate-400">
                      {km ? 'បន្លឺសំឡេងពេលមានការគំរាមកំហែងធ្ងន់ធ្ងរ' : 'Play chime on critical incidents'}
                    </span>
                  </span>
                </span>
                <span className={`font-mono text-[11px] font-semibold ${alertSoundEnabled ? 'text-emerald-300' : 'text-slate-400'}`}>
                  {alertSoundEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleStreamActive}
                aria-pressed={streamActive}
                className="lg-glass-subtle flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-3 text-left text-xs"
              >
                <span className="flex items-center gap-2.5">
                  {streamActive ? (
                    <Radio className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Bell className="h-4 w-4 text-slate-400" />
                  )}
                  <span>
                    <span className="block font-medium text-slate-100">
                      {km ? 'ពិនិត្យស្ថានភាព Host ស្វ័យប្រវត្តិ' : 'Auto-Refresh Live Host Telemetry'}
                    </span>
                    <span className="block text-[11px] text-slate-400">
                      {km
                        ? 'ទាញយកទិន្នន័យ CPU, RAM និងបណ្តាញពិតពី Host ដោយស្វ័យប្រវត្តិ'
                        : 'Poll real host CPU, memory, and interface metrics automatically'}
                    </span>
                  </span>
                </span>
                <span className={`font-mono text-[11px] font-semibold ${streamActive ? 'text-emerald-300' : 'text-slate-400'}`}>
                  {streamActive ? 'ACTIVE' : 'MANUAL'}
                </span>
              </button>
            </div>
          </section>

          {/* Storage & Privacy */}
          <section className="lg-glass rounded-[22px] p-5 sm:p-6 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <HardDrive className="h-4 w-4 text-sky-400" />
              <h3 className="font-display text-base font-semibold text-slate-100">
                {km ? 'ឯកជនភាព & ទិន្នន័យក្នុងម៉ាស៊ីន' : 'Privacy & Local Storage'}
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              {km
                ? 'ការពិនិត្យ SHA-256 និង Magic Bytes ដំណើរការ 100% ក្នុង Browser ដោយមិន Upload ឯកសារឡើយ។'
                : 'File hashing (SHA-256) and magic-byte inspection run 100% locally in your browser with zero file uploads.'}
            </p>
            <p className="font-mono text-[11px] text-slate-400 tabular-nums">
              {storageEntries} {km ? 'ធាតុរក្សាទុកក្នុង Browser' : 'saved browser storage keys'}
            </p>

            {cacheCleared && (
              <p role="status" className="flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{km ? 'បានសម្អាតទិន្នន័យ Cache រួចរាល់' : 'Local diagnostic cache cleared'}</span>
              </p>
            )}

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="lg-glass-button inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-200 hover:text-amber-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{km ? 'សម្អាត Cache / កំណត់ដើម' : 'Clear Local Cache'}</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-500/35 bg-amber-950/25 p-3 text-xs">
                <span className="flex-1 text-amber-200">
                  {km ? 'សម្អាតប្រវត្តិ Ticket & Presets ក្នុងម៉ាស៊ីន?' : 'Reset saved local workspace cache?'}
                </span>
                <button
                  type="button"
                  onClick={handleConfirmClearCache}
                  className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>{km ? 'យល់ព្រម' : 'Confirm'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-xl px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
                >
                  {km ? 'បោះបង់' : 'Cancel'}
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
      <UiStudioModal
        open={uiStudioOpen}
        onClose={() => setUiStudioOpen(false)}
        lang={lang}
        activeTheme={contrastPreset}
        onSelectTheme={onChangeContrastPreset}
      />
      <LogoStudioModal open={logoStudioOpen} onClose={() => setLogoStudioOpen(false)} lang={lang} />
    </div>
  );
}
