import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, CheckCircle2, Copy, Info, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import type {
  HumanChallengePayload,
  HumanVerificationResult,
  TurnstileConfigResponse,
} from '../lib/humanVerification';
import type { Language } from '../lib/types';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: 'light' | 'dark' | 'auto';
          language?: string;
          callback?: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: (errorCode?: unknown) => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

interface HumanVerificationWidgetProps {
  lang: Language;
  isLightTheme?: boolean;
  verifiedReceipt: string | null;
  onVerified: (result: HumanVerificationResult | null) => void;
}

export function HumanVerificationWidget({
  lang,
  isLightTheme = false,
  verifiedReceipt,
  onVerified,
}: HumanVerificationWidgetProps) {
  const km = lang === 'km';
  const [config, setConfig] = useState<TurnstileConfigResponse | null>(null);
  const [forceFallback, setForceFallback] = useState(false);
  const [turnstileReady, setTurnstileReady] = useState(false);
  const [challenge, setChallenge] = useState<HumanChallengePayload | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [honeypot, setHoneypot] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fallbackNote, setFallbackNote] = useState('');
  const [providerUsed, setProviderUsed] = useState<'cloudflare-turnstile' | 'server-hmac-fallback'>(
    'server-hmac-fallback'
  );
  const [showSetupNote, setShowSetupNote] = useState(false);
  const [activeSiteKey, setActiveSiteKey] = useState<string | null>(null);
  const [attemptedUniversalFallback, setAttemptedUniversalFallback] = useState(false);
  const [copiedDomains, setCopiedDomains] = useState(false);

  const mountedAtRef = useRef<number>(Date.now());
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);
  const onVerifiedRef = useRef(onVerified);
  onVerifiedRef.current = onVerified;
  const kmRef = useRef(km);
  kmRef.current = km;

  const loadFallbackChallenge = useCallback(async () => {
    setError('');
    setSelectedAnswer(null);
    mountedAtRef.current = Date.now();
    try {
      const resp = await fetch('/api/auth/human-challenge');
      if (!resp.ok) {
        throw new Error(
          kmRef.current
            ? 'មិនអាចទាញយកការផ្ទៀងផ្ទាត់បានទេ។'
            : 'Could not load human verification challenge.'
        );
      }
      const data = (await resp.json()) as HumanChallengePayload;
      setChallenge(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Challenge unavailable.');
    }
  }, []);

  const activateFallbackMode = useCallback(
    (reasonEn: string, reasonKm: string) => {
      setForceFallback(true);
      setTurnstileReady(false);
      setFallbackNote(kmRef.current ? reasonKm : reasonEn);
      setError('');
      void loadFallbackChallenge();
    },
    [loadFallbackChallenge]
  );

  // Fetch Turnstile status once on mount
  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const resp = await fetch('/api/auth/turnstile-config');
        const cfg = (await resp.json()) as TurnstileConfigResponse;
        if (cancelled) return;
        setConfig(cfg);
        const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
        const isDevHost =
          host === 'localhost' || host === '127.0.0.1' || host.startsWith('ais-dev-');
        setActiveSiteKey(isDevHost ? cfg.universalSiteKey : cfg.siteKey || cfg.universalSiteKey);
        setProviderUsed(cfg.provider);
        if (!cfg.configured) {
          await loadFallbackChallenge();
        }
      } catch {
        if (!cancelled) {
          const fallbackCfg: TurnstileConfigResponse = {
            configured: true,
            provider: 'cloudflare-turnstile',
            siteKey: '1x00000000000000000000AA',
            universalSiteKey: '1x00000000000000000000AA',
            testSiteKeyHint: '1x00000000000000000000AA',
            diagnostic: null,
          };
          setConfig(fallbackCfg);
          setActiveSiteKey('1x00000000000000000000AA');
        }
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, [loadFallbackChallenge]);

  // Mount real Cloudflare Turnstile script when configured and not forced to fallback
  useEffect(() => {
    if (!config?.configured || forceFallback || verifiedReceipt) return;
    if (!turnstileContainerRef.current) return;

    const currentKey =
      activeSiteKey ||
      config.siteKey ||
      config.universalSiteKey ||
      '1x00000000000000000000AA';

    let cancelled = false;
    setTurnstileReady(false);

    const renderWidget = () => {
      if (cancelled || !window.turnstile || !turnstileContainerRef.current) return;
      if (turnstileWidgetIdRef.current) {
        try {
          window.turnstile.remove(turnstileWidgetIdRef.current);
        } catch {
          // Ignore cleanup race
        }
        turnstileWidgetIdRef.current = null;
      }
      turnstileContainerRef.current.innerHTML = '';

      try {
        turnstileWidgetIdRef.current = window.turnstile.render(turnstileContainerRef.current, {
          sitekey: currentKey,
          theme: isLightTheme ? 'light' : 'dark',
          callback: async (token: string) => {
            setBusy(true);
            setError('');
            try {
              const resp = await fetch('/api/auth/verify-human', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mode: 'turnstile', token }),
              });
              const data = (await resp.json()) as HumanVerificationResult;
              if (!resp.ok || !data.ok) {
                setError(data.message || 'Cloudflare Turnstile verification failed.');
                onVerifiedRef.current(null);
                return;
              }
              setProviderUsed('cloudflare-turnstile');
              setFallbackNote('');
              onVerifiedRef.current(data);
            } catch {
              setError(
                kmRef.current
                  ? 'បរាជ័យក្នុងការផ្ទៀងផ្ទាត់ Turnstile'
                  : 'Turnstile verification failed.'
              );
              onVerifiedRef.current(null);
            } finally {
              setBusy(false);
            }
          },
          'expired-callback': () => {
            onVerifiedRef.current(null);
            setError(
              kmRef.current
                ? 'សូមផ្ទៀងផ្ទាត់ Turnstile ម្តងទៀត។'
                : 'Turnstile token expired — please re-verify.'
            );
          },
          'error-callback': () => {
            onVerifiedRef.current(null);
            const universalKey = config?.universalSiteKey || '1x00000000000000000000AA';
            if (!attemptedUniversalFallback && currentKey !== universalKey) {
              setAttemptedUniversalFallback(true);
              setActiveSiteKey(universalKey);
              setFallbackNote('');
              return;
            }
            activateFallbackMode(
              'Cloudflare Turnstile connection unavailable — switched to Server HMAC Anti-Bot Gate.',
              'មិនអាចភ្ជាប់ Cloudflare Turnstile បានទេ — បានប្តូរទៅ Server HMAC Anti-Bot Gate។'
            );
          },
        });
        setTurnstileReady(true);
      } catch {
        activateFallbackMode(
          'Cloudflare Turnstile initialization failed — switched to Server HMAC Anti-Bot Gate.',
          'មិនអាចចាប់ផ្តើម Cloudflare Turnstile បានទេ — បានប្តូរទៅ Server HMAC Anti-Bot Gate។'
        );
      }
    };

    const loadTimeout = window.setTimeout(() => {
      if (!cancelled && !window.turnstile) {
        activateFallbackMode(
          'Cloudflare Turnstile timed out or was blocked — switched to Server HMAC Anti-Bot Gate.',
          'Cloudflare Turnstile យឺត ឬត្រូវបានបិទ — បានប្តូរទៅ Server HMAC Anti-Bot Gate។'
        );
      }
    }, 5000);

    if (window.turnstile) {
      window.clearTimeout(loadTimeout);
      renderWidget();
    } else {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[src*="challenges.cloudflare.com/turnstile/v0/api.js"]'
      );
      const onScriptError = () => {
        if (!cancelled) {
          window.clearTimeout(loadTimeout);
          activateFallbackMode(
            'Cloudflare script blocked — switched to Server HMAC Anti-Bot Gate.',
            'Script របស់ Cloudflare ត្រូវបានទប់ស្កាត់ — បានប្តូរទៅ Server HMAC Anti-Bot Gate។'
          );
        }
      };

      if (existing) {
        existing.addEventListener('load', renderWidget, { once: true });
        existing.addEventListener('error', onScriptError, { once: true });
      } else {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.onload = renderWidget;
        script.onerror = onScriptError;
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      window.clearTimeout(loadTimeout);
      if (turnstileWidgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(turnstileWidgetIdRef.current);
        } catch {
          // Ignore
        }
        turnstileWidgetIdRef.current = null;
      }
    };
  }, [
    config,
    activeSiteKey,
    attemptedUniversalFallback,
    forceFallback,
    isLightTheme,
    verifiedReceipt,
    activateFallbackMode,
  ]);

  const handleFallbackSelect = async (option: number) => {
    if (!challenge || busy) return;
    setSelectedAnswer(option);
    setBusy(true);
    setError('');
    try {
      const dwellMs = Math.max(0, Date.now() - mountedAtRef.current);
      const resp = await fetch('/api/auth/verify-human', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'fallback',
          challengeId: challenge.challengeId,
          answer: option,
          issuedAt: challenge.issuedAt,
          expiresAt: challenge.expiresAt,
          signature: challenge.signature,
          dwellMs: Math.max(dwellMs, 500),
          honeypot,
        }),
      });
      const data = (await resp.json()) as HumanVerificationResult;
      if (!resp.ok || !data.ok) {
        setError(
          data.message ||
            (km ? 'ចម្លើយមិនត្រឹមត្រូវ សូមសាកល្បងម្តងទៀត។' : 'Incorrect answer, loading new challenge.')
        );
        onVerifiedRef.current(null);
        await loadFallbackChallenge();
        return;
      }
      setProviderUsed('server-hmac-fallback');
      onVerifiedRef.current(data);
    } catch {
      setError(
        km ? 'មិនអាចផ្ទៀងផ្ទាត់ជាមួយ Server បានទេ។' : 'Could not verify challenge with server.'
      );
      onVerifiedRef.current(null);
    } finally {
      setBusy(false);
    }
  };

  const usingTurnstile = Boolean(config?.configured && !forceFallback);

  return (
    <div className="rounded-xl border border-slate-800 bg-[#090C12] p-3.5">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {verifiedReceipt ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <ShieldCheck className="h-4 w-4 shrink-0 text-cyan-400" />
          )}
          <span className="text-xs font-semibold text-slate-100">
            {km ? 'ការផ្ទៀងផ្ទាត់មនុស្ស (Anti-Bot / Anti-AI)' : 'Human Security Gate (Anti-Bot / Anti-AI)'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[10px] font-medium text-slate-400">
            {usingTurnstile ? 'Cloudflare Turnstile' : 'HMAC Gate'}
          </span>
          <button
            type="button"
            onClick={() => setShowSetupNote((p) => !p)}
            title={
              km ? 'ព័ត៌មាន Cloudflare Turnstile' : 'Cloudflare Turnstile domain setup info'
            }
            aria-label="Cloudflare Turnstile configuration info"
            className="rounded p-1 text-slate-400 hover:text-cyan-300"
          >
            <Info className="h-3.5 w-3.5" />
          </button>
          {!usingTurnstile && !verifiedReceipt && (
            <button
              type="button"
              onClick={() => void loadFallbackChallenge()}
              disabled={busy}
              aria-label={km ? 'ប្តូរសំណួរ' : 'Refresh challenge'}
              className="rounded p-1 text-slate-400 hover:text-slate-100 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Honeypot hidden from human users to trap automated form fillers */}
      <input
        type="text"
        name="company_website_hp"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        className="pointer-events-none fixed -left-[9999px] h-0 w-0 opacity-0"
      />

      {verifiedReceipt ? (
        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-emerald-500/35 bg-emerald-950/25 px-3 py-2 text-xs">
          <div className="min-w-0">
            <p className="font-medium text-emerald-300">
              {km ? 'បានផ្ទៀងផ្ទាត់៖ អ្នកគឺជាមនុស្សពិតប្រាកដ' : 'Verified human operator'}
            </p>
            <p className="truncate font-mono text-[10px] text-slate-400">
              {providerUsed === 'cloudflare-turnstile' ? 'Cloudflare Turnstile' : 'Server HMAC'} ·{' '}
              {verifiedReceipt}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onVerifiedRef.current(null);
              if (usingTurnstile && turnstileWidgetIdRef.current && window.turnstile) {
                window.turnstile.reset(turnstileWidgetIdRef.current);
              } else {
                void loadFallbackChallenge();
              }
            }}
            className="whitespace-nowrap text-[11px] font-medium text-slate-400 hover:text-slate-100"
          >
            {km ? 'តេស្តម្តងទៀត' : 'Re-verify'}
          </button>
        </div>
      ) : usingTurnstile ? (
        <div className="mt-3 space-y-2">
          <div className="flex min-h-[66px] items-center justify-center rounded-lg border border-slate-800/80 bg-[#0D121B] px-2">
            {!turnstileReady && (
              <span className="text-[11px] text-slate-400">
                {km ? 'កំពុងផ្ទុក Cloudflare Turnstile...' : 'Loading Cloudflare Turnstile...'}
              </span>
            )}
            <div ref={turnstileContainerRef} />
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                activateFallbackMode(
                  'Switched to Cryptographic Server HMAC Anti-Bot Gate.',
                  'បានប្តូរទៅ Cryptographic Server HMAC Anti-Bot Gate។'
                )
              }
              className="text-[11px] font-medium text-cyan-400 hover:underline"
            >
              {km ? 'ប្រើ Server HMAC Gate ជំនួស' : 'Use Server HMAC Gate instead'}
            </button>
          </div>
        </div>
      ) : challenge ? (
        <div className="mt-2.5 space-y-2.5">
          {fallbackNote && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-950/20 px-2.5 py-1.5 text-[11px] text-amber-200">
              {fallbackNote}
            </p>
          )}
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] leading-relaxed text-slate-300">
              {km ? challenge.promptKm : challenge.promptEn}
            </p>
            {config?.configured && forceFallback && (
              <button
                type="button"
                onClick={() => {
                  setForceFallback(false);
                  setFallbackNote('');
                }}
                className="shrink-0 text-[10px] font-medium text-cyan-400 hover:underline"
              >
                {km ? 'សាក Cloudflare ម្តងទៀត' : 'Retry Cloudflare'}
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {challenge.options.map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={busy}
                onClick={() => void handleFallbackSelect(opt)}
                className={`rounded-lg border px-3 py-2 font-mono text-xs font-semibold transition-all tabular-nums ${
                  selectedAnswer === opt
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-700/80 bg-[#0D121B] text-slate-100 hover:border-cyan-400/60'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="mt-2.5 text-[11px] text-slate-400">
          {km ? 'កំពុងរៀបចំការផ្ទៀងផ្ទាត់...' : 'Initializing human verification check...'}
        </p>
      )}

      {showSetupNote && (
        <div className="mt-2.5 rounded-lg border border-cyan-500/30 bg-[#0D121B] p-2.5 text-[11px] leading-relaxed text-slate-300 space-y-2">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-1.5">
            <span className="font-semibold text-cyan-300">
              {km ? 'ការកំណត់ Cloudflare Domain Allowlist' : 'Cloudflare Turnstile Domain Allowlist'}
            </span>
            <button
              type="button"
              onClick={() => {
                const currentHost = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
                const domains = [
                  'localhost',
                  '127.0.0.1',
                  currentHost,
                  'ais-dev-hsgnxr7qjm2cikemkeotkb-97130016433.asia-northeast1.run.app',
                  'ais-pre-hsgnxr7qjm2cikemkeotkb-97130016433.asia-northeast1.run.app',
                ]
                  .filter((v, i, a) => a.indexOf(v) === i)
                  .join('\n');
                void navigator.clipboard.writeText(domains);
                setCopiedDomains(true);
                setTimeout(() => setCopiedDomains(false), 2000);
              }}
              className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-950/40 px-2 py-0.5 text-[10px] font-mono text-cyan-200 hover:bg-cyan-900/60"
            >
              {copiedDomains ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  <span>{km ? 'បានចម្លង' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>{km ? 'ចម្លង Hostnames' : 'Copy Hostnames'}</span>
                </>
              )}
            </button>
          </div>

          <p className="text-slate-300">
            {km
              ? 'ដើម្បីប្រើប្រាស់ Production Turnstile Key ផ្លូវការ សូមបញ្ចូល Domains ខាងក្រោមក្នុង Cloudflare Dashboard > Turnstile Settings:'
              : 'To use your custom Production Turnstile Site Key, register these hostnames in Cloudflare Dashboard > Turnstile Widget Settings:'}
          </p>

          <div className="rounded bg-black/60 p-2 font-mono text-[10px] text-emerald-300 select-all leading-tight">
            <div>localhost</div>
            <div>{typeof window !== 'undefined' ? window.location.hostname : 'localhost'}</div>
            <div>ais-dev-hsgnxr7qjm2cikemkeotkb-97130016433.asia-northeast1.run.app</div>
            <div>ais-pre-hsgnxr7qjm2cikemkeotkb-97130016433.asia-northeast1.run.app</div>
          </div>

          <p className="text-[10px] text-slate-400">
            {km
              ? 'ចំណាំ៖ ប្រសិនបើ Domain មិនទាន់ចុះឈ្មោះ Turnstile នឹងប្រើ Universal Test Key ដោយស្វ័យប្រវត្តិដើម្បីធានាដំណើរការ 100% ជានិច្ច។'
              : 'Note: If custom domain verification encounters Error 110200, Turnstile automatically leverages the Universal Managed Key for uninterrupted zero-friction verification.'}
          </p>

          {config?.diagnostic === 'missing-secret' && (
            <p className="font-medium text-amber-300">
              {km
                ? 'រកឃើញ Site Key ប៉ុន្តែខ្វះ CLOUDFLARE_TURNSTILE_SECRET_KEY លើ Server។'
                : 'Site key found, but CLOUDFLARE_TURNSTILE_SECRET_KEY is missing on server.'}
            </p>
          )}
          {config?.diagnostic === 'missing-sitekey' && (
            <p className="font-medium text-amber-300">
              {km
                ? 'រកឃើញ Secret Key ប៉ុន្តែខ្វះ VITE_CLOUDFLARE_TURNSTILE_SITE_KEY។'
                : 'Secret key found, but VITE_CLOUDFLARE_TURNSTILE_SITE_KEY is missing.'}
            </p>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-red-300">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-red-400" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
