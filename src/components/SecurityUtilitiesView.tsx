import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  MailSearch,
  Wifi,
  XCircle,
} from 'lucide-react';
import {
  analyzeEmailHeaders,
  analyzePasswordStrength,
  computeWifiSecurityScore,
  SAMPLE_PHISHING_HEADERS,
  WIFI_HARDENING_CHECKS,
} from '../lib/securityUtilities';
import type { Language } from '../lib/types';
import { SavedWifiRecoveryPanel } from './SavedWifiRecoveryPanel';

export type SecurityUtilityTab = 'savedwifi' | 'password' | 'email' | 'wifi';

interface SecurityUtilitiesViewProps {
  lang: Language;
  wifiCheckedIds: string[];
  onToggleWifiCheck: (id: string) => void;
  initialTab?: SecurityUtilityTab;
}

export function SecurityUtilitiesView({
  lang,
  wifiCheckedIds,
  onToggleWifiCheck,
  initialTab,
}: SecurityUtilitiesViewProps) {
  const [activeTab, setActiveTab] = useState<SecurityUtilityTab>(initialTab ?? 'savedwifi');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [headersInput, setHeadersInput] = useState('');
  const [emailResult, setEmailResult] = useState<ReturnType<typeof analyzeEmailHeaders> | null>(null);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const pwAudit = useMemo(() => analyzePasswordStrength(password), [password]);
  const wifiScore = useMemo(() => computeWifiSecurityScore(wifiCheckedIds), [wifiCheckedIds]);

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

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Security utility tools">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'savedwifi'}
            onClick={() => setActiveTab('savedwifi')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'savedwifi'
                ? 'bg-sky-500/15 text-sky-300 ring-1 ring-inset ring-sky-500/40'
                : 'bg-[#0B1120] text-slate-400 hover:bg-slate-800 hover:text-slate-100'
            }`}
          >
            <Wifi className="h-3.5 w-3.5" />
            <span>{lang === 'km' ? 'ពាក្យសម្ងាត់ Wi-Fi ចាស់ៗ' : 'Saved Wi-Fi Passwords'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'password'}
            onClick={() => setActiveTab('password')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'password'
                ? 'bg-sky-500/15 text-sky-300 ring-1 ring-inset ring-sky-500/40'
                : 'bg-[#0B1120] text-slate-400 hover:bg-slate-800 hover:text-slate-100'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>{lang === 'km' ? 'ពាក្យសម្ងាត់ & 2FA' : 'Password & Breach Hygiene'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'email'}
            onClick={() => setActiveTab('email')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'email'
                ? 'bg-sky-500/15 text-sky-300 ring-1 ring-inset ring-sky-500/40'
                : 'bg-[#0B1120] text-slate-400 hover:bg-slate-800 hover:text-slate-100'
            }`}
          >
            <MailSearch className="h-3.5 w-3.5" />
            <span>{lang === 'km' ? 'វិភាគ Email Header' : 'Email Header Forensics'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'wifi'}
            onClick={() => setActiveTab('wifi')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'wifi'
                ? 'bg-sky-500/15 text-sky-300 ring-1 ring-inset ring-sky-500/40'
                : 'bg-[#0B1120] text-slate-400 hover:bg-slate-800 hover:text-slate-100'
            }`}
          >
            <Wifi className="h-3.5 w-3.5" />
            <span>{lang === 'km' ? 'សុវត្ថិភាព Wi-Fi / Router' : 'Wi-Fi / Router Audit'}</span>
          </button>
        </div>
      </section>

      {/* Saved Wi-Fi Password Recovery & Viewer */}
      {activeTab === 'savedwifi' && <SavedWifiRecoveryPanel lang={lang} />}

      {/* Password & Breach Hygiene Studio */}
      {activeTab === 'password' && (
        <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-5">
          <h2 className="font-display text-base font-semibold text-slate-100">
            {lang === 'km'
              ? 'ឧបករណ៍ពិនិត្យភាពរឹងមាំពាក្យសម្ងាត់ (100% ក្នុងម៉ាស៊ីន)'
              : 'Password & Breach Hygiene Studio'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            {lang === 'km'
              ? 'ពាក្យសម្ងាត់មិនត្រូវបានផ្ញើទៅកាន់ Server ណាមួយឡើយ — គណនាផ្ទាល់ក្នុង Browser។'
              : 'Everything is computed strictly inside your browser. Zero keystrokes or passwords ever leave this device.'}
          </p>

          <div className="relative mt-4">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Type or paste a sample password/passphrase to audit..."
              autoComplete="off"
              className="w-full rounded-md border border-slate-700 bg-[#0B1120] py-2.5 pl-3.5 pr-11 font-mono text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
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

          <div className="mt-3 h-2 w-full overflow-hidden rounded-sm bg-slate-800">
            <div
              className={`h-full transition-all duration-200 ${pwBarColor}`}
              style={{ width: `${pwAudit.score}%` }}
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="rounded-md border border-slate-800 bg-[#0B1120] p-3.5">
              <p className="text-xs text-slate-400">Strength</p>
              <p className={`mt-1 text-base font-semibold ${pwColor}`}>{pwAudit.label}</p>
            </div>
            <div className="rounded-md border border-slate-800 bg-[#0B1120] p-3.5">
              <p className="text-xs text-slate-400">Entropy</p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-100">
                {pwAudit.entropyBits} bits
              </p>
            </div>
            <div className="rounded-md border border-slate-800 bg-[#0B1120] p-3.5">
              <p className="text-xs text-slate-400">Offline Crack Time</p>
              <p className="mt-1 font-mono text-base font-semibold text-slate-100">
                {pwAudit.crackTimeLabel}
              </p>
            </div>
            <div className="rounded-md border border-slate-800 bg-[#0B1120] p-3.5">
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
                className="flex items-center gap-1.5 rounded border border-slate-800 bg-[#0B1120] px-3 py-2"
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
                <div className="rounded-md border border-red-800/40 bg-red-950/15 p-3.5 text-xs">
                  <p className="font-semibold text-red-300">Weakness Warnings</p>
                  <ul className="mt-1.5 space-y-1 text-red-200/90">
                    {pwAudit.warnings.map((w) => (
                      <li key={w}>· {w}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="rounded-md border border-slate-800 bg-[#0B1120] p-3.5 text-xs">
                <p className="font-semibold text-sky-300">Passkey & 2FA Recommendations</p>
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

      {/* Email Header & Phishing Forensics */}
      {activeTab === 'email' && (
        <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                {lang === 'km'
                  ? 'វិភាគ Email Header និងក្លែងបន្លំអ្នកផ្ញើ'
                  : 'Email Header & Phishing Forensics'}
              </h2>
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
              className="rounded-md border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-xs font-medium text-sky-400 hover:bg-slate-800 whitespace-nowrap"
            >
              Load Spoofed Sample
            </button>
          </div>

          <textarea
            rows={7}
            value={headersInput}
            onChange={(e) => setHeadersInput(e.target.value)}
            placeholder="Paste raw email headers (From, Reply-To, Received, Authentication-Results)..."
            className="mt-4 w-full rounded-md border border-slate-700 bg-[#0B1120] p-3 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => setEmailResult(analyzeEmailHeaders(headersInput))}
              className="rounded-md bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              Analyze Headers
            </button>
          </div>

          {emailResult && (
            <div className="mt-5 space-y-4 border-t border-slate-800/80 pt-5">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div className="rounded-md border border-slate-800 bg-[#0B1120] p-3.5">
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
                <div className="rounded-md border border-slate-800 bg-[#0B1120] p-3.5">
                  <p className="text-xs text-slate-400">SPF</p>
                  <p className={`mt-1 font-mono text-sm font-semibold uppercase ${authBadgeColor(emailResult.spfStatus)}`}>
                    {emailResult.spfStatus}
                  </p>
                </div>
                <div className="rounded-md border border-slate-800 bg-[#0B1120] p-3.5">
                  <p className="text-xs text-slate-400">DKIM</p>
                  <p className={`mt-1 font-mono text-sm font-semibold uppercase ${authBadgeColor(emailResult.dkimStatus)}`}>
                    {emailResult.dkimStatus}
                  </p>
                </div>
                <div className="rounded-md border border-slate-800 bg-[#0B1120] p-3.5">
                  <p className="text-xs text-slate-400">DMARC</p>
                  <p className={`mt-1 font-mono text-sm font-semibold uppercase ${authBadgeColor(emailResult.dmarcStatus)}`}>
                    {emailResult.dmarcStatus}
                  </p>
                </div>
              </div>

              {emailResult.findings.length > 0 && (
                <ul className="divide-y divide-slate-800/70 rounded-md border border-slate-800 bg-[#0B1120]">
                  {emailResult.findings.map((f, i) => (
                    <li key={`${f.severity}-${i}`} className="flex items-start gap-2.5 p-3 text-xs">
                      <span
                        className={`font-semibold uppercase shrink-0 ${
                          f.severity === 'critical' || f.severity === 'high'
                            ? 'text-red-400'
                            : f.severity === 'medium'
                              ? 'text-amber-400'
                              : 'text-sky-400'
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
                <div className="rounded-md border border-slate-800 bg-[#0B1120] p-3.5">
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

      {/* Wi-Fi / Router Security Checklist */}
      {activeTab === 'wifi' && (
        <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                {lang === 'km'
                  ? 'បញ្ជីត្រួតពិនិត្យសុវត្ថិភាព Wi-Fi & Router'
                  : 'Wi-Fi & Router Security Checklist'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {wifiScore.checkedCount}/{wifiScore.totalCount} controls verified · Score{' '}
                <span className="font-mono font-semibold text-sky-400">{wifiScore.score}%</span>
              </p>
            </div>
            <div className="rounded-md border border-slate-800 bg-[#0B1120] px-4 py-2 text-center">
              <p className="text-[11px] text-slate-400">Router Grade</p>
              <p
                className={`font-mono text-2xl font-bold ${
                  wifiScore.grade === 'A'
                    ? 'text-emerald-400'
                    : wifiScore.grade === 'B'
                      ? 'text-sky-400'
                      : wifiScore.grade === 'C'
                        ? 'text-amber-400'
                        : 'text-red-400'
                }`}
              >
                {wifiScore.grade}
              </p>
            </div>
          </div>

          <ul className="mt-4 divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-[#0B1120]">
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
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-600 bg-[#111827] accent-sky-500"
                      />
                      <span>
                        <span
                          className={`block text-xs font-medium ${
                            checked ? 'text-slate-500 line-through' : 'text-slate-200'
                          }`}
                        >
                          {lang === 'km' ? item.labelKm : item.labelEn}
                        </span>
                        <span className="block text-[11px] text-slate-500">
                          {lang === 'km' ? item.tipKm : item.tipEn}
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
