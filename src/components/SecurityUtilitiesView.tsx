import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Gauge,
  KeyRound,
  Loader2,
  MailSearch,
  ShieldAlert,
  ShieldCheck,
  Wifi,
  XCircle,
} from 'lucide-react';
import type { UnifiedScanEntry } from '../lib/realWorkspace';
import {
  analyzeEmailHeaders,
  analyzePasswordStrength,
  computeWifiSecurityScore,
  SAMPLE_PHISHING_HEADERS,
  WIFI_HARDENING_CHECKS,
} from '../lib/securityUtilities';
import type { Language } from '../lib/types';
import { SavedWifiRecoveryPanel } from './SavedWifiRecoveryPanel';
import { WifiSpeedTestCard } from './WifiSpeedTestCard';
import { WorkspaceSectionHeader, type WorkspaceTabItem } from './WorkspaceSectionHeader';

export type SecurityUtilityTab = 'speedtest' | 'savedwifi' | 'password' | 'email' | 'wifi';

interface SecurityUtilitiesViewProps {
  lang: Language;
  wifiCheckedIds: string[];
  onToggleWifiCheck: (id: string) => void;
  initialTab?: SecurityUtilityTab;
  onRecordScan?: (entry: UnifiedScanEntry) => void;
}

async function sha1HexUpper(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-1', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

export function SecurityUtilitiesView({
  lang,
  wifiCheckedIds,
  onToggleWifiCheck,
  initialTab,
  onRecordScan,
}: SecurityUtilitiesViewProps) {
  const km = lang === 'km';
  const [activeTab, setActiveTab] = useState<SecurityUtilityTab>(initialTab ?? 'speedtest');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [breachChecking, setBreachChecking] = useState(false);
  const [breachResult, setBreachResult] = useState<{
    status: 'clean' | 'pwned' | 'error';
    count: number;
    prefix?: string;
    message?: string;
  } | null>(null);

  const [headersInput, setHeadersInput] = useState('');
  const [emailResult, setEmailResult] = useState<ReturnType<typeof analyzeEmailHeaders> | null>(null);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    setBreachResult(null);
  }, [password]);

  const pwAudit = useMemo(() => analyzePasswordStrength(password), [password]);
  const wifiScore = useMemo(() => computeWifiSecurityScore(wifiCheckedIds), [wifiCheckedIds]);

  const handleCheckBreach = async () => {
    if (!password) return;
    setBreachChecking(true);
    setBreachResult(null);
    try {
      const fullHash = await sha1HexUpper(password);
      const prefix = fullHash.slice(0, 5);
      const suffix = fullHash.slice(5);
      const resp = await fetch('/api/password-breach-prefix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prefix }),
      });
      const json = (await resp.json()) as { suffixes?: string[]; error?: string };
      if (!resp.ok || !Array.isArray(json.suffixes)) {
        setBreachResult({
          status: 'error',
          count: 0,
          message: json.error || (km ? 'មិនអាចពិនិត្យមូលដ្ឋានទិន្នន័យបែកធ្លាយបានទេ។' : 'Breach lookup unavailable right now.'),
        });
        return;
      }
      const hit = json.suffixes.find((line) => line.startsWith(`${suffix}:`));
      if (hit) {
        const count = Number(hit.split(':')[1] || 0);
        setBreachResult({ status: 'pwned', count, prefix });
      } else {
        setBreachResult({ status: 'clean', count: 0, prefix });
      }
    } catch {
      setBreachResult({
        status: 'error',
        count: 0,
        message: km ? 'មិនអាចភ្ជាប់ទៅ /api/password-breach-prefix បានទេ។' : 'Unable to reach breach-range API right now.',
      });
    } finally {
      setBreachChecking(false);
    }
  };

  const pwColor =
    pwAudit.score >= 85
      ? 'text-emerald-400'
      : pwAudit.score >= 68
        ? 'text-sky-400'
        : pwAudit.score >= 48
          ? 'text-amber-400'
          : 'text-red-400';

  const pwBarColor =
    pwAudit.score >= 85
      ? 'bg-emerald-400'
      : pwAudit.score >= 68
        ? 'bg-sky-400'
        : pwAudit.score >= 48
          ? 'bg-amber-400'
          : 'bg-red-400';

  const authBadgeColor = (status: string) => {
    if (status === 'pass') return 'text-emerald-400';
    if (status === 'fail') return 'text-red-400';
    if (status === 'softfail') return 'text-amber-400';
    return 'text-slate-400';
  };

  const tabs: WorkspaceTabItem<SecurityUtilityTab>[] = [
    {
      id: 'speedtest',
      label: km ? 'វាស់ល្បឿន WiFi ផ្ទាល់' : 'Live Speed Test',
      icon: Gauge,
    },
    {
      id: 'savedwifi',
      label: km ? 'សវនកម្ម Encryption Wi-Fi' : 'Wi-Fi Encryption Audit',
      icon: Wifi,
    },
    {
      id: 'password',
      label: km ? 'ពាក្យសម្ងាត់ & Breach Check' : 'Password & Breach Check',
      icon: KeyRound,
    },
    {
      id: 'email',
      label: km ? 'វិភាគ Email Header' : 'Email Header Forensics',
      icon: MailSearch,
    },
    {
      id: 'wifi',
      label: km ? 'បញ្ជីការពារ Router' : 'Router Hardening Checklist',
      icon: ShieldCheck,
      count: `${wifiScore.checkedCount}/${wifiScore.totalCount}`,
    },
  ];

  return (
    <div className="space-y-6">
      <WorkspaceSectionHeader
        kicker={km ? '០៥ · វិនិច្ឆ័យបណ្តាញ & សុវត្ថិភាព' : '05 · DIAGNOSTICS & HYGIENE'}
        title={km ? 'ឧបករណ៍ WiFi Speed, Forensics & អនាម័យសន្តិសុខ' : 'WiFi Speed, Forensics & Security Hygiene'}
        subtitle={
          km
            ? 'វាស់ល្បឿនអ៊ីនធឺណិតផ្ទាល់ (Cloudflare / Ookla / MPTC QoS), សវនកម្ម Encryption Wi-Fi, ពិនិត្យពាក្យសម្ងាត់ k-Anonymity និងវិភាគ Email Spoofing។'
            : 'Real browser & ISP speed testing (Cloudflare, Ookla Cambodia, MPTC QoS), read-only Wi-Fi encryption auditing, k-anonymity HIBP checks, and email spoofing forensics.'
        }
        icon={Wifi}
        stats={[
          {
            label: km ? 'កម្រិត Router' : 'router posture',
            value: `${wifiScore.grade} (${wifiScore.score}%)`,
            tone: wifiScore.score >= 75 ? 'emerald' : 'amber',
          },
          {
            label: km ? 'ឯកជនភាព Client' : 'local-first privacy',
            value: '100%',
            tone: 'cyan',
          },
        ]}
        tabs={tabs}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        tabAriaLabel="WiFi speed and forensics tools"
      />

      {activeTab === 'speedtest' && <WifiSpeedTestCard lang={lang} onRecordScan={onRecordScan} />}

      {activeTab === 'savedwifi' && <SavedWifiRecoveryPanel lang={lang} />}

      {activeTab === 'password' && (
        <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
          <h3 className="font-display text-base font-semibold text-slate-100">
            {km
              ? 'ឧបករណ៍ពិនិត្យភាពរឹងមាំ & Breach Check (k-Anonymity)'
              : 'Password Strength & Breach Hygiene Studio'}
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            {km
              ? 'ពាក្យសម្ងាត់ត្រូវបានគណនាផ្ទាល់ក្នុង Browser។ ប្រសិនបើអ្នកចុច Check Breach មានតែ 5 តួអក្សរដំបូងនៃ SHA-1 Hash ប៉ុណ្ណោះត្រូវបានផ្ញើទៅ Have I Been Pwned។'
              : 'Strength is computed strictly in your browser. If you opt in to Breach Check, only the first 5 hex characters of its SHA-1 hash leave this device (k-anonymity).'}
          </p>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Type a password or passphrase to audit..."
                autoComplete="off"
                className="w-full rounded-lg border border-slate-700 bg-[#090C12] py-2.5 pl-3.5 pr-11 font-mono text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-100"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <button
              type="button"
              disabled={!password || breachChecking}
              onClick={() => void handleCheckBreach()}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-sky-700/60 bg-sky-950/30 px-4 py-2.5 text-xs font-semibold text-sky-300 hover:bg-sky-950/50 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              {breachChecking ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5" />
              )}
              <span>{km ? 'ឆែកការបែកធ្លាយ (HIBP)' : 'Check Breach (HIBP)'}</span>
            </button>
          </div>

          {breachResult && (
            <div
              role="status"
              className={`mt-3 flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
                breachResult.status === 'clean'
                  ? 'border-emerald-700/50 bg-emerald-950/30 text-emerald-300'
                  : breachResult.status === 'pwned'
                    ? 'border-red-700/60 bg-red-950/30 text-red-200'
                    : 'border-amber-700/50 bg-amber-950/30 text-amber-200'
              }`}
            >
              {breachResult.status === 'clean' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              )}
              <span>
                {breachResult.status === 'clean'
                  ? km
                    ? `មិនឃើញក្នុងបញ្ជីបែកធ្លាយសាធារណៈ Have I Been Pwned ទេ (Prefix ${breachResult.prefix}...)`
                    : `No match found in Have I Been Pwned range catalog (checked prefix ${breachResult.prefix}...).`
                  : breachResult.status === 'pwned'
                    ? km
                      ? `ព្រមាន៖ ពាក្យសម្ងាត់នេះធ្លាប់បែកធ្លាយ ${breachResult.count.toLocaleString()} ដង! សូមផ្លាស់ប្តូរភ្លាមៗ។`
                      : `Warning: This password appeared ${breachResult.count.toLocaleString()} time(s) in known breaches. Do not use it.`
                    : breachResult.message}
              </span>
            </div>
          )}

          <div className="mt-3 h-2 w-full overflow-hidden rounded-sm bg-slate-800">
            <div
              className={`h-full transition-all duration-200 ${pwBarColor}`}
              style={{ width: `${pwAudit.score}%` }}
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="rounded-lg border border-slate-800 bg-[#090C12] p-3.5">
              <p className="text-xs text-slate-400">Strength</p>
              <p className={`mt-1 text-base font-semibold ${pwColor}`}>{pwAudit.label}</p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#090C12] p-3.5">
              <p className="text-xs text-slate-400">Entropy</p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-100">
                {pwAudit.entropyBits} bits
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#090C12] p-3.5">
              <p className="text-xs text-slate-400">Offline Crack Time</p>
              <p className="mt-1 font-mono text-base font-semibold text-slate-100">
                {pwAudit.crackTimeLabel}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#090C12] p-3.5">
              <p className="text-xs text-slate-400">Length</p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-100">
                {pwAudit.length} chars
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            {[
              { ok: pwAudit.hasLower, label: 'Lowercase (a-z)' },
              { ok: pwAudit.hasUpper, label: 'Uppercase (A-Z)' },
              { ok: pwAudit.hasDigit, label: 'Numbers (0-9)' },
              { ok: pwAudit.hasSymbol, label: 'Symbols (!@#$)' },
            ].map((req) => (
              <div
                key={req.label}
                className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#090C12] px-3 py-2"
              >
                {req.ok ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                )}
                <span className={req.ok ? 'text-slate-200' : 'text-slate-500'}>{req.label}</span>
              </div>
            ))}
          </div>

          {(pwAudit.warnings.length > 0 || pwAudit.tips.length > 0) && (
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              {pwAudit.warnings.length > 0 && (
                <div className="rounded-lg border border-red-800/40 bg-red-950/15 p-3.5 text-xs">
                  <p className="font-semibold text-red-300">Weakness Warnings</p>
                  <ul className="mt-1.5 space-y-1 text-red-200/90">
                    {pwAudit.warnings.map((w) => (
                      <li key={w}>· {w}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="rounded-lg border border-slate-800 bg-[#090C12] p-3.5 text-xs">
                <p className="font-semibold text-cyan-400">Passkey & 2FA Recommendations</p>
                <ul className="mt-1.5 space-y-1 text-slate-300">
                  {pwAudit.tips.map((tip) => (
                    <li key={tip}>· {tip}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>
      )}

      {activeTab === 'email' && (
        <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                {km ? 'វិភាគ Email Header និងក្លែងបន្លំអ្នកផ្ញើ' : 'Email Header & Phishing Forensics'}
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Parse SPF, DKIM, DMARC verdicts, Reply-To mismatches, and SMTP relay hops locally.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setHeadersInput(SAMPLE_PHISHING_HEADERS);
                setEmailResult(analyzeEmailHeaders(SAMPLE_PHISHING_HEADERS));
              }}
              className="rounded-lg border border-slate-700 bg-[#090C12] px-3 py-1.5 text-xs font-medium text-cyan-400 hover:bg-slate-800 whitespace-nowrap"
            >
              Load Spoofed Sample
            </button>
          </div>

          <textarea
            rows={7}
            value={headersInput}
            onChange={(e) => setHeadersInput(e.target.value)}
            placeholder="Paste raw email headers (From, Reply-To, Received, Authentication-Results)..."
            className="mt-4 w-full rounded-lg border border-slate-700 bg-[#090C12] p-3 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => setEmailResult(analyzeEmailHeaders(headersInput))}
              className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              Analyze Headers
            </button>
          </div>

          {emailResult && (
            <div className="mt-5 space-y-4 border-t border-slate-800/80 pt-5">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div className="rounded-lg border border-slate-800 bg-[#090C12] p-3.5">
                  <p className="text-xs text-slate-400">Verdict</p>
                  <p
                    className={`mt-1 text-sm font-semibold uppercase ${
                      emailResult.verdict === 'likely-spoofed'
                        ? 'text-red-400'
                        : emailResult.verdict === 'suspicious'
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                    }`}
                  >
                    {emailResult.verdict.replace('-', ' ')} ({emailResult.riskScore})
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#090C12] p-3.5">
                  <p className="text-xs text-slate-400">SPF</p>
                  <p className={`mt-1 font-mono text-sm font-semibold uppercase ${authBadgeColor(emailResult.spfStatus)}`}>
                    {emailResult.spfStatus}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#090C12] p-3.5">
                  <p className="text-xs text-slate-400">DKIM</p>
                  <p className={`mt-1 font-mono text-sm font-semibold uppercase ${authBadgeColor(emailResult.dkimStatus)}`}>
                    {emailResult.dkimStatus}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#090C12] p-3.5">
                  <p className="text-xs text-slate-400">DMARC</p>
                  <p className={`mt-1 font-mono text-sm font-semibold uppercase ${authBadgeColor(emailResult.dmarcStatus)}`}>
                    {emailResult.dmarcStatus}
                  </p>
                </div>
              </div>

              {emailResult.findings.length > 0 && (
                <ul className="divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-[#090C12]">
                  {emailResult.findings.map((f, i) => (
                    <li key={`${f.severity}-${i}`} className="flex items-start gap-2.5 p-3 text-xs">
                      <span
                        className={`shrink-0 font-semibold uppercase ${
                          f.severity === 'critical' || f.severity === 'high'
                            ? 'text-red-400'
                            : f.severity === 'medium'
                              ? 'text-amber-400'
                              : 'text-cyan-400'
                        }`}
                      >
                        {f.severity}
                      </span>
                      <span className="text-slate-300">{f.detail}</span>
                    </li>
                  ))}
                </ul>
              )}

              {emailResult.relayHops.length > 0 && (
                <div className="rounded-lg border border-slate-800 bg-[#090C12] p-3.5">
                  <p className="text-xs font-medium text-slate-300">
                    Detected Relay Hops ({emailResult.relayHops.length})
                  </p>
                  <ol className="mt-2 space-y-1.5 font-mono text-[11px] text-slate-400">
                    {emailResult.relayHops.map((hop, idx) => (
                      <li key={idx} className="break-all">
                        {idx + 1}. {hop}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {activeTab === 'wifi' && (
        <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                {km ? 'បញ្ជីត្រួតពិនិត្យសុវត្ថិភាព Wi-Fi & Router' : 'Wi-Fi & Router Security Checklist'}
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                {wifiScore.checkedCount}/{wifiScore.totalCount} controls verified · Score{' '}
                <span className="font-mono font-semibold text-cyan-400">{wifiScore.score}%</span>
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#090C12] px-4 py-2 text-center">
              <p className="text-[11px] text-slate-400">Router Grade</p>
              <p
                className={`font-mono text-2xl font-bold ${
                  wifiScore.grade === 'A'
                    ? 'text-emerald-400'
                    : wifiScore.grade === 'B'
                      ? 'text-cyan-400'
                      : wifiScore.grade === 'C'
                        ? 'text-amber-400'
                        : 'text-red-400'
                }`}
              >
                {wifiScore.grade}
              </p>
            </div>
          </div>

          <ul className="mt-4 divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-[#090C12]">
            {WIFI_HARDENING_CHECKS.map((item) => {
              const checked = wifiCheckedIds.includes(item.id);
              return (
                <li key={item.id} className="p-4">
                  <label className="flex cursor-pointer items-start justify-between gap-3">
                    <span className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleWifiCheck(item.id)}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-600 bg-[#0E131B] accent-sky-500"
                      />
                      <span>
                        <span
                          className={`block text-xs font-medium ${
                            checked ? 'text-slate-500 line-through' : 'text-slate-200'
                          }`}
                        >
                          {km ? item.labelKm : item.labelEn}
                        </span>
                        <span className="block text-[11px] text-slate-500">
                          {km ? item.tipKm : item.tipEn}
                        </span>
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-slate-500">
                      +{item.weight}%
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
