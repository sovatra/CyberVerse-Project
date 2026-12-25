export const CLOUDFLARE_UNIVERSAL_TEST_SITE_KEY = '1x00000000000000000000AA';
export const CLOUDFLARE_UNIVERSAL_TEST_SECRET_KEY = '1x0000000000000000000000000000000AA';

export interface TurnstileConfigResponse {
  configured: boolean;
  provider: 'cloudflare-turnstile' | 'server-hmac-fallback';
  siteKey: string | null;
  customSiteKey?: string | null;
  universalSiteKey: string;
  testSiteKeyHint: string;
  hasCustomSecret?: boolean;
  appUrl?: string | null;
  currentHostname?: string;
  diagnostic?: 'missing-secret' | 'missing-sitekey' | null;
}

export interface HumanChallengePayload {
  challengeId: string;
  promptEn: string;
  promptKm: string;
  options: number[];
  issuedAt: number;
  expiresAt: number;
  signature: string;
}

export interface HumanVerificationResult {
  ok: boolean;
  provider: 'cloudflare-turnstile' | 'server-hmac-fallback';
  receipt: string | null;
  verifiedAt: string;
  hostname?: string;
  message?: string;
}

export function isValidEmailAddress(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

/**
 * Computes password strength (0-4) cleanly without side effects.
 */
export function evaluatePasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3 | 4;
  labelEn: string;
  labelKm: string;
} {
  if (!password) {
    return { score: 0, labelEn: 'Enter password', labelKm: 'បញ្ចូលពាក្យសម្ងាត់' };
  }
  let points = 0;
  if (password.length >= 8) points += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) points += 1;
  if (/\d/.test(password)) points += 1;
  if (/[^A-Za-z0-9]/.test(password) && password.length >= 10) points += 1;

  if (password.length < 6) {
    return { score: 1, labelEn: 'Too short (< 6 chars)', labelKm: 'ខ្លីពេក (< 6 តួ)' };
  }
  if (points <= 1) return { score: 1, labelEn: 'Weak', labelKm: 'ខ្សោយ' };
  if (points === 2) return { score: 2, labelEn: 'Fair', labelKm: 'មធ្យម' };
  if (points === 3) return { score: 3, labelEn: 'Strong', labelKm: 'រឹងមាំ' };
  return { score: 4, labelEn: 'Very Strong', labelKm: 'សុវត្ថិភាពខ្ពស់បំផុត' };
}

export type SocialAuthProviderId = 'google' | 'github' | 'microsoft' | 'apple';

export interface SocialProviderDescriptor {
  id: SocialAuthProviderId;
  labelEn: string;
  labelKm: string;
  firebaseProviderId: string;
}

export const SOCIAL_AUTH_PROVIDERS: SocialProviderDescriptor[] = [
  {
    id: 'google',
    labelEn: 'Continue with Google',
    labelKm: 'បន្តជាមួយ Google',
    firebaseProviderId: 'google.com',
  },
  {
    id: 'github',
    labelEn: 'GitHub',
    labelKm: 'GitHub',
    firebaseProviderId: 'github.com',
  },
  {
    id: 'microsoft',
    labelEn: 'Microsoft',
    labelKm: 'Microsoft',
    firebaseProviderId: 'microsoft.com',
  },
  {
    id: 'apple',
    labelEn: 'Apple',
    labelKm: 'Apple',
    firebaseProviderId: 'apple.com',
  },
];

export function formatFirebaseAuthError(err: unknown, lang: 'en' | 'km', providerLabel: string): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const msg = err instanceof Error ? err.message : String(err || 'Authentication failed.');

  if (code === 'auth/popup-closed-by-user' || /popup-closed-by-user/i.test(msg)) {
    return lang === 'km'
      ? `បង្អួចចូលប្រើ ${providerLabel} ត្រូវបានបិទមុនពេលបញ្ចប់។`
      : `${providerLabel} sign-in window was closed before completing.`;
  }
  if (code === 'auth/cancelled-popup-request') {
    return lang === 'km'
      ? `សំណើចូលប្រើ ${providerLabel} ត្រូវបានជំនួសដោយបង្អួចថ្មី។`
      : `${providerLabel} sign-in was superseded by another popup request.`;
  }
  if (code === 'auth/popup-blocked' || /popup-blocked/i.test(msg)) {
    return lang === 'km'
      ? `Browser បានទប់ស្កាត់បង្អួច Popup សម្រាប់ ${providerLabel}។ សូមអនុញ្ញាត Popups សម្រាប់គេហទំព័រនេះ រួចសាកល្បងម្តងទៀត។`
      : `Your browser blocked the ${providerLabel} sign-in popup. Allow popups for this site and try again.`;
  }
  if (code === 'auth/operation-not-allowed' || /operation-not-allowed/i.test(msg)) {
    return lang === 'km'
      ? `${providerLabel} មិនទាន់បានបើកដំណើរការក្នុង Firebase Console (Authentication → Sign-in method) នៅឡើយទេ។`
      : `${providerLabel} sign-in is not yet enabled in Firebase Console → Authentication → Sign-in method.`;
  }
  if (code === 'auth/unauthorized-domain' || /unauthorized-domain/i.test(msg)) {
    return lang === 'km'
      ? 'Domain នេះមិនទាន់ត្រូវបានអនុញ្ញាតក្នុង Firebase Authentication → Settings → Authorized domains ទេ។'
      : 'This domain must be added under Firebase Console → Authentication → Settings → Authorized domains.';
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return lang === 'km'
      ? 'អ៊ីមែលនេះមានគណនីរួចហើយដោយប្រើសេវាកម្ម Login ផ្សេង។ សូមចូលប្រើតាមសេវាកម្មដើមរបស់អ្នក។'
      : 'An account already exists with this email under another sign-in provider.';
  }
  if (code === 'auth/invalid-email') {
    return lang === 'km'
      ? 'ទម្រង់អ៊ីមែលមិនត្រឹមត្រូវទេ។ សូមពិនិត្យមើលម្តងទៀត។'
      : 'Invalid email address format.';
  }
  if (code === 'auth/user-disabled') {
    return lang === 'km'
      ? 'គណនីនេះត្រូវបានផ្អាកដំណើរការ។'
      : 'This account has been disabled.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return lang === 'km'
      ? 'អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវទេ។'
      : 'Invalid email or password.';
  }
  if (code === 'auth/email-already-in-use') {
    return lang === 'km'
      ? 'អ៊ីមែលនេះត្រូវបានចុះឈ្មោះរួចហើយ។ សូមប្តូរទៅ Sign In។'
      : 'This email address is already registered. Switch to Sign In.';
  }
  if (code === 'auth/weak-password') {
    return lang === 'km'
      ? 'ពាក្យសម្ងាត់ខ្សោយពេក — សូមប្រើយ៉ាងតិច 6 តួអក្សរ។'
      : 'Password is too weak. Use at least 6 characters.';
  }
  if (code === 'auth/too-many-requests') {
    return lang === 'km'
      ? 'មានការសាកល្បងចូលប្រើច្រើនដងពេក។ សូមរង់ចាំមួយភ្លែត រួចសាកល្បងម្តងទៀត។'
      : 'Too many failed attempts. Wait a moment before retrying.';
  }
  if (code === 'auth/network-request-failed') {
    return lang === 'km'
      ? 'មានបញ្ហាការតភ្ជាប់បណ្តាញទៅ Firebase Auth។ សូមពិនិត្យអ៊ីនធឺណិតរបស់អ្នក។'
      : 'Network error communicating with authentication servers. Check your connection and retry.';
  }
  return msg;
}
