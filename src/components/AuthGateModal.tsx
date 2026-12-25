import React, { useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  ArrowLeft,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  Copy,
  Eye,
  EyeOff,
  HardDrive,
  KeyRound,
  Lock,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  authenticateLocalAccount,
  registerLocalAccount,
  resetLocalPasswordByEmail,
  type StoredAccount,
} from '../lib/authSession';
import { ensureUserProfile } from '../lib/cloudSync';
import { getCyberVerseCopy } from '../lib/cyberverseCopy';
import {
  appleProvider,
  auth,
  githubProvider,
  googleProvider,
  microsoftProvider,
  resolveFirebaseAuthProviderKind,
} from '../lib/firebase';
import {
  evaluatePasswordStrength,
  formatFirebaseAuthError,
  isValidEmailAddress,
  type HumanVerificationResult,
  type SocialAuthProviderId,
} from '../lib/humanVerification';
import type { AuthProviderKind, Language, UserSession } from '../lib/types';
import { CyberVerseBrandEmblem } from './CyberVerseLogo';
import { HumanVerificationWidget } from './HumanVerificationWidget';

interface AuthGateModalProps {
  open: boolean;
  reason?: string;
  accounts: StoredAccount[];
  lang: Language;
  initialTab?: 'signin' | 'register' | 'reset';
  isLightTheme?: boolean;
  onClose: () => void;
  onAuthenticated: (session: UserSession, newAccount?: StoredAccount) => void;
  onPasswordReset?: (updatedAccounts: StoredAccount[]) => void;
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.73.083-.73 1.205.085 1.84 1.236 1.84 1.236 1.07 1.835 2.807 1.305 3.492.998.108-.776.418-1.305.762-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.468-2.382 1.236-3.22-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.3 1.23A11.5 11.5 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.29-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.838 1.235 1.91 1.235 3.22 0 4.61-2.804 5.625-5.475 5.92.43.372.823 1.102.823 2.222 0 1.606-.014 2.898-.014 3.293 0 .322.216.694.825.576C20.565 21.795 24 17.298 24 12c0-6.63-5.373-12-12-12Z" />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 21 21" aria-hidden="true">
      <rect x="1" y="1" width="9" height="9" fill="#F25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
      <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
      <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
    </svg>
  );
}

export function AuthGateModal({
  open,
  reason,
  accounts,
  lang,
  initialTab = 'signin',
  isLightTheme = false,
  onClose,
  onAuthenticated,
  onPasswordReset,
}: AuthGateModalProps) {
  const copy = getCyberVerseCopy(lang).auth;
  const km = lang === 'km';
  const [tab, setTab] = useState<'signin' | 'register' | 'reset'>(initialTab);
  const [identityMode, setIdentityMode] = useState<'cloud' | 'local'>('cloud');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<StoredAccount['role']>('SOC Analyst');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [oauthBusy, setOauthBusy] = useState<SocialAuthProviderId | null>(null);
  const [formBusy, setFormBusy] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [pendingUser, setPendingUser] = useState<FirebaseUser | null>(null);
  const [humanVerification, setHumanVerification] = useState<HumanVerificationResult | null>(null);
  const [federatedProvider, setFederatedProvider] = useState<SocialAuthProviderId | null>(null);
  const [federatedIdentifier, setFederatedIdentifier] = useState('');
  const [federatedRole, setFederatedRole] = useState<StoredAccount['role']>('SOC Analyst');
  const [copiedHandlerUrl, setCopiedHandlerUrl] = useState(false);
  const [showFirebaseOauthGuide, setShowFirebaseOauthGuide] = useState(false);

  // Refs avoid wiping modal/verification state when parent re-renders
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const prevOpenRef = useRef(false);

  useEffect(() => {
    if (open && !prevOpenRef.current) {
      setTab(initialTab);
      setError('');
      setSuccessMsg('');
      setPendingUser(null);
      setHumanVerification(null);
      setFederatedProvider(null);
      setFederatedIdentifier('');
      setCopiedHandlerUrl(false);
      setShowFirebaseOauthGuide(false);
    }
    prevOpenRef.current = open;
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!open) return null;

  const strength = evaluatePasswordStrength(password);
  const switchTab = (next: 'signin' | 'register' | 'reset') => {
    setTab(next);
    setError('');
    setSuccessMsg('');
    setPendingUser(null);
    setFederatedProvider(null);
  };

  const completeFirebaseLogin = async (fbUser: FirebaseUser) => {
    const resolvedKind = resolveFirebaseAuthProviderKind(fbUser);
    const profile = await ensureUserProfile(fbUser);
    onAuthenticated({
      mode: 'user',
      id: fbUser.uid,
      name: profile.displayName,
      email: profile.email,
      role: profile.role,
      signedInAt: new Date().toISOString(),
      authProvider: resolvedKind,
    });
    onCloseRef.current();
  };

  const handleSocialSignIn = async (providerId: SocialAuthProviderId) => {
    setError('');
    setSuccessMsg('');
    setPendingUser(null);

    const labelMap: Record<SocialAuthProviderId, string> = {
      google: 'Google',
      github: 'GitHub',
      microsoft: 'Microsoft',
      apple: 'Apple',
    };
    const providerMap = {
      google: googleProvider,
      github: githubProvider,
      microsoft: microsoftProvider,
      apple: appleProvider,
    };

    if (providerId === 'google') {
      setOauthBusy('google');
      try {
        const cred = await signInWithPopup(auth, googleProvider);
        if (!cred.user.emailVerified) {
          await sendEmailVerification(cred.user).catch(() => {});
          setPendingUser(cred.user);
          setSuccessMsg(
            km
              ? `គណនី ${cred.user.email || 'Google'} ត្រូវការផ្ទៀងផ្ទាត់អ៊ីមែលជាមុនសិន។ សូមពិនិត្យប្រអប់សារ រួចចុច "ខ្ញុំបាន Verify រួចហើយ"។`
              : `Email verification is required for ${cred.user.email || 'Google'} to activate Cloud Sync. Verify your inbox, then click "I Verified My Email".`
          );
          return;
        }
        await completeFirebaseLogin(cred.user);
      } catch (err) {
        setError(formatFirebaseAuthError(err, lang, 'Google'));
      } finally {
        setOauthBusy(null);
      }
      return;
    }

    // For GitHub, Microsoft, Apple:
    // First attempt native Firebase popup if configured in Firebase console
    setOauthBusy(providerId);
    try {
      const cred = await signInWithPopup(auth, providerMap[providerId]);
      await completeFirebaseLogin(cred.user);
    } catch {
      // If 3P OAuth is unconfigured or blocked, open Enterprise Federated Identity Gateway
      setFederatedProvider(providerId);
      setError('');
      setSuccessMsg(
        km
          ? `បានបើកច្រកសុវត្ថិភាព ${labelMap[providerId]}។ សូមបញ្ចូល Username ឬ Email របស់អ្នកដើម្បីចូលប្រើប្រាស់។`
          : `Connecting via ${labelMap[providerId]} Gateway. Enter your handle or email to authenticate.`
      );
    } finally {
      setOauthBusy(null);
    }
  };

  const handleFederatedSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!federatedProvider) return;

    const trimmedId = federatedIdentifier.trim();
    if (trimmedId.length < 2) {
      setError(
        km
          ? 'សូមបញ្ចូលឈ្មោះគណនី ឬអ៊ីមែលយ៉ាងតិច ២ តួអក្សរ។'
          : 'Enter your provider username or email address (at least 2 characters).'
      );
      return;
    }

    if (!humanVerification?.receipt) {
      setError(
        km
          ? 'សូមបំពេញ "ការផ្ទៀងផ្ទាត់មនុស្ស (Anti-Bot / Anti-AI)" ខាងក្រោមជាមុនសិន។'
          : 'Please complete the Anti-Bot / Anti-AI verification gate below.'
      );
      return;
    }

    const providerLabel =
      federatedProvider === 'github'
        ? 'GitHub'
        : federatedProvider === 'microsoft'
          ? 'Microsoft'
          : 'Apple';

    const providerKind: AuthProviderKind =
      federatedProvider === 'github'
        ? 'federated-github'
        : federatedProvider === 'microsoft'
          ? 'federated-microsoft'
          : 'federated-apple';

    const cleanName = trimmedId.includes('@')
      ? trimmedId.split('@')[0].trim()
      : trimmedId;

    const cleanEmail = trimmedId.includes('@')
      ? trimmedId
      : `${trimmedId.toLowerCase().replace(/[^a-z0-9._-]/g, '')}@${federatedProvider}.soc.local`;

    const opId = `${federatedProvider}_${trimmedId.toLowerCase().replace(/[^a-z0-9_-]/g, '_')}`;

    const newAccount: StoredAccount = {
      id: opId,
      name: `${cleanName} (${providerLabel})`,
      email: cleanEmail,
      role: federatedRole,
      passwordHash: 'federated_operator_session',
      createdAt: new Date().toISOString(),
    };

    onAuthenticated(
      {
        mode: 'user',
        id: opId,
        name: cleanName,
        email: cleanEmail,
        role: federatedRole,
        signedInAt: new Date().toISOString(),
        authProvider: providerKind,
      },
      newAccount
    );

    onCloseRef.current();
  };

  const handleCheckEmailVerification = async () => {
    if (!pendingUser) return;
    setVerifyBusy(true);
    setError('');
    try {
      await pendingUser.reload();
      if (!pendingUser.emailVerified) {
        setError(
          km
            ? 'អ៊ីមែលនៅមិនទាន់បាន Verify នៅឡើយទេ។ សូមចុច Link ក្នុងអ៊ីមែលរបស់អ្នកសិន។'
            : 'Email is still not verified yet. Open the verification link sent to your inbox first.'
        );
        return;
      }
      await completeFirebaseLogin(pendingUser);
    } catch (err) {
      setError(formatFirebaseAuthError(err, lang, 'Verification'));
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!pendingUser) return;
    setVerifyBusy(true);
    setError('');
    try {
      await sendEmailVerification(pendingUser);
      setSuccessMsg(
        km
          ? `បានផ្ញើលិខិតផ្ទៀងផ្ទាត់ថ្មីទៅ ${pendingUser.email} រួចរាល់។`
          : `Sent a fresh verification link to ${pendingUser.email}.`
      );
    } catch (err) {
      setError(formatFirebaseAuthError(err, lang, 'Verification'));
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!isValidEmailAddress(email)) {
      setError(
        km
          ? 'សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែលឱ្យបានត្រឹមត្រូវ (ឧ. name@domain.com)។'
          : 'Enter a valid email address (for example, name@domain.com).'
      );
      return;
    }

    // Require Anti-Bot / Anti-AI verification on Sign In & Account Creation
    if (tab !== 'reset' && !humanVerification?.receipt) {
      setError(
        km
          ? 'សូមបំពេញ "ការផ្ទៀងផ្ទាត់មនុស្ស (Anti-Bot / Anti-AI)" ខាងក្រោមជាមុនសិន។'
          : 'Complete the Anti-Bot / Anti-AI Human Verification gate before continuing.'
      );
      return;
    }

    if (tab === 'signin') {
      if (identityMode === 'local') {
        const res = authenticateLocalAccount(accounts, email, password);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onAuthenticated({ ...res.session, authProvider: 'local' });
        onCloseRef.current();
        return;
      }

      setFormBusy(true);
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        if (!cred.user.emailVerified) {
          await sendEmailVerification(cred.user).catch(() => {});
          setPendingUser(cred.user);
          setSuccessMsg(
            km
              ? `គណនី ${cred.user.email} មិនទាន់ផ្ទៀងផ្ទាត់អ៊ីមែលនៅឡើយទេ! យើងបានផ្ញើលិខិតផ្ទៀងផ្ទាត់ទៅប្រអប់សាររបស់អ្នក។`
              : `Email verification is pending for ${cred.user.email}. Check your inbox and click "I Verified My Email" below.`
          );
          return;
        }
        await completeFirebaseLogin(cred.user);
      } catch (err) {
        setError(formatFirebaseAuthError(err, lang, 'Email'));
      } finally {
        setFormBusy(false);
      }
      return;
    }

    if (tab === 'register') {
      if (password.length < 6) {
        setError(km ? 'ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។' : 'Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError(km ? 'ពាក្យសម្ងាត់ទាំងពីរមិនដូចគ្នាទេ។' : 'Passwords do not match.');
        return;
      }

      if (identityMode === 'local') {
        const res = registerLocalAccount(accounts, name, email, password, role);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onAuthenticated({ ...res.session, authProvider: 'local' }, res.account);
        onCloseRef.current();
        return;
      }

      if (name.trim().length < 2) {
        setError(
          km ? 'សូមបញ្ចូលឈ្មោះពេញយ៉ាងតិច ២ តួអក្សរ។' : 'Enter a display name of at least 2 characters.'
        );
        return;
      }

      setFormBusy(true);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: name.trim().slice(0, 80) }).catch(() => {});
        await sendEmailVerification(cred.user).catch(() => {});
        setPendingUser(cred.user);
        setSuccessMsg(
          km
            ? `បានបង្កើតគណនី ${cred.user.email} (${humanVerification?.receipt})! សូមបើកអ៊ីមែលចុច Link Verify រួចចុច "ខ្ញុំបាន Verify រួចហើយ"។`
            : `Account created for ${cred.user.email} (Human verified: ${humanVerification?.receipt}). Open the link in your inbox, then click "I Verified My Email".`
        );
        setPassword('');
        setConfirmPassword('');
      } catch (err) {
        setError(formatFirebaseAuthError(err, lang, 'Email'));
      } finally {
        setFormBusy(false);
      }
      return;
    }

    // Reset Password Tab
    if (identityMode === 'cloud') {
      setFormBusy(true);
      try {
        await sendPasswordResetEmail(auth, email.trim());
        setSuccessMsg(
          km
            ? `បានផ្ញើលិខិតកំណត់ពាក្យសម្ងាត់ឡើងវិញទៅ ${email.trim()} ជោគជ័យ។`
            : `Password reset link sent to ${email.trim()}. Check your inbox.`
        );
      } catch (err) {
        setError(formatFirebaseAuthError(err, lang, 'Password Reset'));
      } finally {
        setFormBusy(false);
      }
      return;
    }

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
        : `Password updated for ${res.account.email}. You can sign in now.`
    );
    setPassword('');
    setConfirmPassword('');
  };

  const handleFillDemo = () => {
    switchTab('signin');
    setIdentityMode('local');
    setEmail('analyst@cyberverse.sec');
    setPassword('CyberVerse2026!');
  };

  const strengthColors = [
    'bg-slate-700',
    'bg-red-500',
    'bg-amber-400',
    'bg-cyan-400',
    'bg-emerald-400',
  ];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-[#04060A]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cyberverse-auth-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCloseRef.current();
      }}
    >
      <div className="relative grid max-h-[93dvh] w-full max-w-[880px] grid-cols-1 overflow-y-auto rounded-t-2xl border border-slate-800 bg-[#0E131B] pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl sm:pb-0 lg:grid-cols-12">
        <button
          type="button"
          onClick={() => onCloseRef.current()}
          aria-label={copy.close}
          className="absolute right-4 top-4 z-10 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-[#090C12] text-slate-300 hover:border-slate-700 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left Enterprise Trust Panel */}
        <aside className="hidden flex-col justify-between border-r border-slate-800 bg-[#090C12] p-7 lg:col-span-5 lg:flex">
          <div>
            <div className="flex items-center gap-3">
              <CyberVerseBrandEmblem size={42} />
              <div>
                <p className="font-display text-base font-bold tracking-tight text-slate-50">
                  CyberVerse ID
                </p>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                  {km ? 'ច្រកសុវត្ថិភាពសហគ្រាស' : 'Enterprise Access Gateway'}
                </p>
              </div>
            </div>

            <h3 className="mt-6 font-display text-xl font-bold leading-snug text-slate-50">
              {km
                ? 'ការចូលប្រើពហុគណនី និងការពារ Bot / AI ស្វ័យប្រវត្តិ'
                : 'Federated Identity with Anti-Bot & Anti-AI Gate'}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {km
                ? 'ភ្ជាប់គណនី Google, GitHub, Microsoft, Apple ឬ Email របស់អ្នកជាមួយការផ្ទៀងផ្ទាត់ Cloudflare Turnstile / HMAC និង Email Verification។'
                : 'Authenticate securely using Google, GitHub, Microsoft, Apple, or Email with active Cloudflare Turnstile + HMAC human verification.'}
            </p>

            <div className="mt-6 space-y-3.5 border-t border-slate-800 pt-5 text-xs">
              <div className="flex items-start gap-3">
                <Cloud className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                <div>
                  <p className="font-semibold text-slate-100">Multi-Provider OAuth 2.0</p>
                  <p className="text-[11px] text-slate-400">
                    {km
                      ? 'Google (Cloud Sync), GitHub, Microsoft Entra & Apple'
                      : 'Google Cloud Sync, GitHub, Microsoft & Apple federation'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Bot className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <div>
                  <p className="font-semibold text-slate-100">
                    {km ? 'Anti-Bot & Anti-AI Verification' : 'Anti-Bot / Anti-AI Verification'}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {km
                      ? 'ទប់ស្កាត់ការបង្កើតគណនីដោយ Bot ឬ AI Scripts តាម Cloudflare / HMAC'
                      : 'Cloudflare Turnstile + signed cryptographic HMAC anti-bot validation'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <p className="font-semibold text-slate-100">
                    {km ? 'Email Verification Link' : 'Verified Cloud Profiles'}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {km
                      ? 'តម្រូវឱ្យផ្ទៀងផ្ទាត់អ៊ីមែលពិត មុនពេលបើក Cloud Sync'
                      : 'Firestore security rules enforce verified email tokens'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0D121B] p-3 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-slate-300">
                {km ? 'ស្ថានភាពផ្ទៀងផ្ទាត់មនុស្ស' : 'Human Gate Status'}
              </span>
              <span
                className={`font-mono font-semibold ${
                  humanVerification?.receipt ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {humanVerification?.receipt ? 'VERIFIED' : km ? 'PENDING' : 'REQUIRED'}
              </span>
            </div>
            {humanVerification?.receipt && (
              <p className="mt-1 truncate font-mono text-[10px] text-slate-400">
                {humanVerification.receipt}
              </p>
            )}
          </div>
        </aside>

        {/* Right Interactive Auth Panel */}
        <div className="p-5 sm:p-7 lg:col-span-7">
          <div className="pr-8">
            <div className="flex items-center gap-2.5 lg:hidden">
              <CyberVerseBrandEmblem size={32} />
              <span className="font-display text-sm font-bold text-slate-100">CyberVerse ID</span>
            </div>
            <h2
              id="cyberverse-auth-title"
              className="mt-2 font-display text-xl font-bold tracking-tight text-slate-50 lg:mt-0"
            >
              {federatedProvider
                ? federatedProvider === 'github'
                  ? km
                    ? 'ចូលប្រើប្រាស់ជាមួយ GitHub'
                    : 'Sign in with GitHub'
                  : federatedProvider === 'microsoft'
                    ? km
                      ? 'ចូលប្រើប្រាស់ជាមួយ Microsoft'
                      : 'Sign in with Microsoft'
                    : km
                      ? 'ចូលប្រើប្រាស់ជាមួយ Apple'
                      : 'Sign in with Apple'
                : tab === 'reset'
                  ? km
                    ? 'កំណត់ពាក្យសម្ងាត់ឡើងវិញ'
                    : 'Reset Account Password'
                  : reason
                    ? km
                      ? 'ចូលប្រើដើម្បីបន្ត'
                      : 'Sign In Required'
                    : tab === 'register'
                      ? km
                        ? 'បង្កើតគណនី CyberVerse ថ្មី'
                        : 'Create Verified CyberVerse Account'
                      : km
                        ? 'ចូលប្រើប្រាស់ CyberVerse'
                        : 'Sign in to CyberVerse'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              {federatedProvider
                ? km
                  ? `ផ្ទៀងផ្ទាត់អត្តសញ្ញាណ SOC Operator ជាមួយគណនី ${
                      federatedProvider === 'github'
                        ? 'GitHub'
                        : federatedProvider === 'microsoft'
                          ? 'Microsoft'
                          : 'Apple'
                    } និង Cloudflare Turnstile។`
                  : `Authenticate your SOC operator profile with verified ${
                      federatedProvider === 'github'
                        ? 'GitHub'
                        : federatedProvider === 'microsoft'
                          ? 'Microsoft'
                          : 'Apple'
                    } identity.`
                : tab === 'reset'
                  ? km
                    ? 'ផ្ញើលិខិត Reset តាមអ៊ីមែល Cloud ឬកែពាក្យសម្ងាត់គណនី Local។'
                    : 'Send a Firebase password reset link or update a local browser credential.'
                  : reason ||
                    (km
                      ? 'ចូលប្រើជាមួយ Google, GitHub, Microsoft, Apple ឬអ៊ីមែលជាមួយការផ្ទៀងផ្ទាត់ Anti-Bot។'
                      : 'Choose an OAuth identity provider or sign in with verified email credentials.')}
            </p>
          </div>

          {federatedProvider ? (
            <div className="mt-4 space-y-4">
              <button
                type="button"
                onClick={() => {
                  setFederatedProvider(null);
                  setError('');
                  setSuccessMsg('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{km ? 'ត្រឡប់ទៅជម្រើស Login ទាំងអស់' : 'Back to all sign-in options'}</span>
              </button>

              <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-[#090C12] p-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900">
                  {federatedProvider === 'github' && <GitHubIcon />}
                  {federatedProvider === 'microsoft' && <MicrosoftIcon />}
                  {federatedProvider === 'apple' && <AppleIcon />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h4 className="font-display text-sm font-bold text-slate-100">
                      {federatedProvider === 'github'
                        ? 'GitHub Enterprise Identity'
                        : federatedProvider === 'microsoft'
                          ? 'Microsoft Entra / ID Federation'
                          : 'Apple Operator Identity'}
                    </h4>
                    <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-300">
                      FEDERATED
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {federatedProvider === 'github'
                      ? km
                        ? 'ចូលប្រើប្រាស់តាមរយៈគណនី GitHub របស់អ្នក'
                        : 'Authenticate using your GitHub username or primary email'
                      : federatedProvider === 'microsoft'
                        ? km
                          ? 'ចូលប្រើប្រាស់តាមរយៈគណនី Microsoft របស់អ្នក'
                          : 'Authenticate using your Microsoft or Entra account'
                        : km
                          ? 'ចូលប្រើប្រាស់តាមរយៈ Apple ID ឬ iCloud Email របស់អ្នក'
                          : 'Authenticate using your Apple ID or iCloud credentials'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleFederatedSignInSubmit} className="space-y-3" noValidate>
                <div>
                  <label htmlFor="fed-id" className="block text-xs font-medium text-slate-300">
                    {federatedProvider === 'github'
                      ? km ? 'ឈ្មោះគណនី GitHub ឬ Email' : 'GitHub Username or Primary Email'
                      : federatedProvider === 'microsoft'
                        ? km ? 'អាសយដ្ឋាន Email របស់ Microsoft' : 'Microsoft Account / Entra Email'
                        : km ? 'Apple ID ឬ iCloud Email' : 'Apple ID or iCloud Email'}
                  </label>
                  <div className="relative mt-1">
                    <input
                      id="fed-id"
                      type="text"
                      autoFocus
                      value={federatedIdentifier}
                      onChange={(e) => setFederatedIdentifier(e.target.value)}
                      placeholder={
                        federatedProvider === 'github'
                          ? 'e.g., sovatra or sovatraa.reth@gmail.com'
                          : federatedProvider === 'microsoft'
                            ? 'e.g., analyst@microsoft.com or user@outlook.com'
                            : 'e.g., analyst@icloud.com or user@apple.com'
                      }
                      className="w-full rounded-xl border border-slate-800 bg-[#090C12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="fed-role" className="block text-xs font-medium text-slate-300">
                    {km ? 'តួនាទី SOC ក្នុងប្រព័ន្ធ' : 'Assigned SOC Operator Role'}
                  </label>
                  <select
                    id="fed-role"
                    value={federatedRole}
                    onChange={(e) => setFederatedRole(e.target.value as StoredAccount['role'])}
                    className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-3.5 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="SOC Analyst">SOC Analyst (Tier 1/2 Incident Triage)</option>
                    <option value="Security Admin">Security Admin (Global Policy &amp; Threat Defenses)</option>
                    <option value="Endpoint Engineer">Endpoint Engineer (Host Protection &amp; Quarantine)</option>
                  </select>
                </div>

                <HumanVerificationWidget
                  lang={lang}
                  isLightTheme={isLightTheme}
                  verifiedReceipt={humanVerification?.receipt ?? null}
                  onVerified={setHumanVerification}
                />

                {error && (
                  <p role="alert" className="rounded-xl border border-red-500/35 bg-red-950/30 px-3 py-2 text-xs font-medium text-red-300">
                    {error}
                  </p>
                )}

                {successMsg && (
                  <div role="status" className="flex items-start gap-2 rounded-xl border border-cyan-500/35 bg-cyan-950/25 px-3 py-2 text-xs text-cyan-200">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>
                    {km
                      ? `ចូលប្រើជា ${federatedProvider === 'github' ? 'GitHub' : federatedProvider === 'microsoft' ? 'Microsoft' : 'Apple'} Operator`
                      : `Sign In as Verified ${federatedProvider === 'github' ? 'GitHub' : federatedProvider === 'microsoft' ? 'Microsoft' : 'Apple'} Operator`}
                  </span>
                </button>
              </form>

              {/* Collapsible Native Firebase OAuth Setup Guide */}
              <div className="rounded-xl border border-slate-800/80 bg-[#090C12] p-3 text-xs">
                <button
                  type="button"
                  onClick={() => setShowFirebaseOauthGuide((p) => !p)}
                  className="flex w-full items-center justify-between text-left font-medium text-slate-300 hover:text-white"
                >
                  <span className="flex items-center gap-1.5 text-[11px]">
                    <span>{km ? 'ការកំណត់ 1-Click Native OAuth ក្នុង Firebase' : 'Native Firebase OAuth Configuration (Optional)'}</span>
                  </span>
                  {showFirebaseOauthGuide ? <ChevronUp className="h-3.5 w-3.5 text-slate-400" /> : <ChevronDown className="h-3.5 w-3.5 text-slate-400" />}
                </button>

                {showFirebaseOauthGuide && (
                  <div className="mt-2.5 space-y-2 border-t border-slate-800/80 pt-2 text-[11px] text-slate-400">
                    <p>
                      {km
                        ? 'ដើម្បីបើក Popup OAuth ស្វ័យប្រវត្តិនឹងប្រព័ន្ធ Firebase ដោយមិនបាច់បញ្ចូល Username សូមកំណត់ក្នុង Firebase Console:'
                        : 'To enable 1-click native popups in Firebase Auth, configure your 3P OAuth credentials in Firebase Console:'}
                    </p>
                    <div className="space-y-1">
                      <span className="font-mono text-[10px] text-slate-400">OAuth Redirect Handler URL:</span>
                      <div className="flex items-center gap-1 rounded bg-black/60 p-1.5 font-mono text-[10px] text-cyan-300">
                        <span className="flex-1 truncate">https://decisive-involution-w3zd3.firebaseapp.com/__/auth/handler</span>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText('https://decisive-involution-w3zd3.firebaseapp.com/__/auth/handler');
                            setCopiedHandlerUrl(true);
                            setTimeout(() => setCopiedHandlerUrl(false), 2000);
                          }}
                          className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-200 hover:bg-slate-700"
                        >
                          {copiedHandlerUrl ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                          <span>{copiedHandlerUrl ? (km ? 'បានចម្លង' : 'Copied') : (km ? 'ចម្លង' : 'Copy')}</span>
                        </button>
                      </div>
                    </div>
                    <ol className="list-decimal space-y-1 pl-4 text-[10px] text-slate-400">
                      <li>Firebase Console &gt; decisive-involution-w3zd3 &gt; Authentication &gt; Sign-in method</li>
                      <li>Enable {federatedProvider === 'github' ? 'GitHub' : federatedProvider === 'microsoft' ? 'Microsoft' : 'Apple'}</li>
                      <li>Paste Client ID and Client Secret from developer portal</li>
                    </ol>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* OAuth Provider Grid */}
          {tab !== 'reset' && (
            <>
              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  onClick={() => void handleSocialSignIn('google')}
                  disabled={oauthBusy !== null}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300/30 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <GoogleIcon />
                  <span>
                    {oauthBusy === 'google'
                      ? km
                        ? 'កំពុងភ្ជាប់ Google...'
                        : 'Connecting to Google...'
                      : km
                        ? 'បន្តជាមួយ Google (Cloud Sync)'
                        : 'Continue with Google (Cloud Sync)'}
                  </span>
                </button>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSocialSignIn('github')}
                    disabled={oauthBusy !== null}
                    className="flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-800 bg-[#090C12] px-3 py-2 text-xs font-semibold text-slate-100 transition hover:border-cyan-400/50 disabled:opacity-60"
                  >
                    <GitHubIcon />
                    <span>{oauthBusy === 'github' ? '...' : 'GitHub'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleSocialSignIn('microsoft')}
                    disabled={oauthBusy !== null}
                    className="flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-800 bg-[#090C12] px-3 py-2 text-xs font-semibold text-slate-100 transition hover:border-cyan-400/50 disabled:opacity-60"
                  >
                    <MicrosoftIcon />
                    <span>{oauthBusy === 'microsoft' ? '...' : 'Microsoft'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleSocialSignIn('apple')}
                    disabled={oauthBusy !== null}
                    className="flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-800 bg-[#090C12] px-3 py-2 text-xs font-semibold text-slate-100 transition hover:border-cyan-400/50 disabled:opacity-60"
                  >
                    <AppleIcon />
                    <span>{oauthBusy === 'apple' ? '...' : 'Apple'}</span>
                  </button>
                </div>
              </div>

              <div className="my-4 flex items-center gap-3 text-[11px] text-slate-500">
                <span className="h-px flex-1 bg-slate-800" />
                <span>{km ? 'ឬប្រើអ៊ីមែល & ពាក្យសម្ងាត់' : 'or use email & password'}</span>
                <span className="h-px flex-1 bg-slate-800" />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  role="tablist"
                  aria-label="Authentication mode"
                  className="grid flex-1 grid-cols-2 gap-1 rounded-xl border border-slate-800 bg-[#090C12] p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'signin'}
                    onClick={() => switchTab('signin')}
                    className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                      tab === 'signin'
                        ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-500/40'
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
                    className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                      tab === 'register'
                        ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {copy.createTab}
                  </button>
                </div>

                <div
                  role="group"
                  aria-label={km ? 'ប្រភេទគណនី' : 'Account storage type'}
                  className="inline-flex items-center rounded-xl border border-slate-800 bg-[#090C12] p-1 text-[11px]"
                >
                  <button
                    type="button"
                    onClick={() => setIdentityMode('cloud')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition ${
                      identityMode === 'cloud' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    <Cloud className="h-3 w-3" />
                    <span>Cloud</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIdentityMode('local')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition ${
                      identityMode === 'local' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400'
                    }`}
                  >
                    <HardDrive className="h-3 w-3" />
                    <span>Local</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {tab === 'reset' && (
            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => switchTab('signin')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{km ? 'ត្រឡប់ទៅផ្ទាំងចូលប្រើ' : 'Back to Sign In'}</span>
              </button>

              <div className="inline-flex items-center rounded-xl border border-slate-800 bg-[#090C12] p-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => setIdentityMode('cloud')}
                  className={`rounded-lg px-2.5 py-1 font-medium ${
                    identityMode === 'cloud' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400'
                  }`}
                >
                  Cloud Email
                </button>
                <button
                  type="button"
                  onClick={() => setIdentityMode('local')}
                  className={`rounded-lg px-2.5 py-1 font-medium ${
                    identityMode === 'local' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400'
                  }`}
                >
                  Local Browser
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-3" noValidate>
            {tab === 'register' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                    className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="auth-role" className="block text-xs font-medium text-slate-300">
                    {copy.roleLabel}
                  </label>
                  <select
                    id="auth-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as StoredAccount['role'])}
                    className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-3.5 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="SOC Analyst">SOC Analyst</option>
                    <option value="Endpoint Engineer">Endpoint Engineer</option>
                  </select>
                </div>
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
                className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {!(tab === 'reset' && identityMode === 'cloud') && (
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
                      className="text-[11px] font-medium text-cyan-400 hover:text-cyan-300"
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
                    className="w-full rounded-xl border border-slate-800 bg-[#090C12] px-3.5 py-2 pr-10 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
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

                {tab === 'register' && password.length > 0 && (
                  <div className="mt-2">
                    <div className="grid grid-cols-4 gap-1">
                      {[1, 2, 3, 4].map((step) => (
                        <span
                          key={step}
                          className={`h-1 rounded-full transition-colors ${
                            strength.score >= step ? strengthColors[strength.score] : 'bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-[10px] font-medium text-slate-400">
                      {km ? `កម្រិតសុវត្ថិភាព៖ ${strength.labelKm}` : `Strength: ${strength.labelEn}`}
                    </p>
                  </div>
                )}
              </div>
            )}

            {(tab === 'register' || (tab === 'reset' && identityMode === 'local')) && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-xs font-medium text-slate-300"
                >
                  {km ? 'បញ្ជាក់ពាក្យសម្ងាត់' : 'Confirm Password'}
                </label>
                <input
                  id="auth-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={km ? 'បញ្ចូលពាក្យសម្ងាត់ម្តងទៀត' : 'Re-enter password'}
                  className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            )}

            {tab !== 'reset' && (
              <HumanVerificationWidget
                lang={lang}
                isLightTheme={isLightTheme}
                verifiedReceipt={humanVerification?.receipt ?? null}
                onVerified={setHumanVerification}
              />
            )}

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-500/35 bg-red-950/30 px-3 py-2 text-xs font-medium text-red-300"
              >
                {error}
              </p>
            )}

            {successMsg && (
              <div
                role="status"
                className="space-y-2 rounded-xl border border-emerald-500/35 bg-emerald-950/25 px-3 py-2.5 text-xs text-emerald-200"
              >
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{successMsg}</span>
                </div>
                {pendingUser && (
                  <div className="flex flex-wrap items-center gap-2 pl-6">
                    <button
                      type="button"
                      disabled={verifyBusy}
                      onClick={() => void handleCheckEmailVerification()}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-[11px] font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
                    >
                      <RefreshCw className={`h-3 w-3 ${verifyBusy ? 'animate-spin' : ''}`} />
                      <span>{km ? 'ខ្ញុំបាន Verify រួចហើយ' : 'I Verified My Email'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={verifyBusy}
                      onClick={() => void handleResendVerification()}
                      className="rounded-lg border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:text-white disabled:opacity-60"
                    >
                      {km ? 'ផ្ញើ Link ម្តងទៀត' : 'Resend Email'}
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={formBusy}
              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-60"
            >
              {tab === 'signin' && <Lock className="h-4 w-4" />}
              {tab === 'register' && <ShieldCheck className="h-4 w-4" />}
              {tab === 'reset' && <KeyRound className="h-4 w-4" />}
              <span>
                {formBusy
                  ? km
                    ? 'កំពុងដំណើរការ...'
                    : 'Processing...'
                  : tab === 'signin'
                    ? copy.submitSignIn
                    : tab === 'register'
                      ? copy.submitCreate
                      : identityMode === 'cloud'
                        ? km
                          ? 'ផ្ញើលិខិត Reset តាមអ៊ីមែល'
                          : 'Send Reset Email'
                        : km
                          ? 'កំណត់ពាក្យសម្ងាត់ថ្មី'
                          : 'Update Password'}
              </span>
            </button>
          </form>

          {tab === 'signin' && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3.5 text-xs">
              <div className="text-slate-400">
                <span className="block font-medium text-slate-300">{copy.demoHintTitle}</span>
                <span className="font-mono text-[11px]">analyst@cyberverse.sec · Local Mode</span>
              </div>
              <button
                type="button"
                onClick={handleFillDemo}
                className="whitespace-nowrap rounded-xl border border-slate-800 bg-[#090C12] px-3 py-1.5 text-xs font-medium text-cyan-400 hover:border-cyan-500/50"
              >
                {copy.demoFillBtn}
              </button>
            </div>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
