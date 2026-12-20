import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  Lock,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { SavedDomainScan } from '../lib/cloudSync';
import {
  isValidPublicDomainSyntax,
  type LiveDomainDiagnosticResult,
} from '../lib/domainDiagnostics';
import type { Language } from '../lib/types';

interface LiveDomainDiagnosticsPanelProps {
  lang: Language;
  scanHistory: SavedDomainScan[];
  isCloudSynced: boolean;
  onSaveScanResult: (result: LiveDomainDiagnosticResult) => void;
}

const SAMPLE_DOMAINS = ['example.com', 'cloudflare.com', 'github.com'];

export function LiveDomainDiagnosticsPanel({
  lang,
  scanHistory,
  isCloudSynced,
  onSaveScanResult,
}: LiveDomainDiagnosticsPanelProps) {
  const [domainInput, setDomainInput] = useState('example.com');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<LiveDomainDiagnosticResult | null>(null);

  const runLookup = async (raw: string) => {
    setError('');
    const check = isValidPublicDomainSyntax(raw);
    if (!check.ok) {
      setError(check.error);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: check.domain }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(typeof data?.error === 'string' ? data.error : 'Domain diagnostic lookup failed.');
        return;
      }
      setResult(data as LiveDomainDiagnosticResult);
      onSaveScanResult(data as LiveDomainDiagnosticResult);
    } catch {
      setError(
        lang === 'km'
          ? 'មិនអាចភ្ជាប់ទៅកាន់សេវាវិភាគ Domain បានទេ។'
          : 'Unable to reach live domain diagnostic service.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runLookup(domainInput);
  };

  const gradeClass = (grade: string) => {
    if (grade === 'A+' || grade === 'A') return 'text-emerald-400';
    if (grade === 'B') return 'text-sky-400';
    if (grade === 'C') return 'text-amber-400';
    return 'text-red-400';
  };

  return (
    <section
      aria-label="Live public domain diagnostics"
      className="rounded-lg border border-slate-800/90 bg-[#111827] p-5"
    >
      <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-sky-400" />
            <h2 className="font-display text-base font-semibold text-slate-100">
              {lang === 'km'
                ? 'វិភាគ Domain ផ្ទាល់ (SSL/TLS, Headers & DNS)'
                : 'Live Domain Diagnostics (SSL/TLS, Headers & DNS)'}
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {lang === 'km'
              ? 'ពិនិត្យវិញ្ញាបនបត្រ HTTPS ពិតប្រាកដ Cipher Suite, Security Headers និងកំណត់ត្រា DNS សម្រាប់ Domain ដែលអ្នកជាម្ចាស់។'
              : 'Inspect live TLS certificates, cipher strength, HTTPS response headers, and DNS records (SPF, DMARC, CAA) for authorized public domains.'}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5 text-[11px] text-slate-400 lg:flex-nowrap">
          {SAMPLE_DOMAINS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDomainInput(d);
                void runLookup(d);
              }}
              className="whitespace-nowrap rounded border border-slate-700 bg-[#0B1120] px-2 py-1 font-mono text-slate-300 transition-colors hover:border-sky-500/60 hover:text-sky-300"
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <label htmlFor="live-domain-input" className="sr-only">
            Public domain to diagnose
          </label>
          <input
            id="live-domain-input"
            type="text"
            value={domainInput}
            onChange={(e) => setDomainInput(e.target.value)}
            placeholder="example.com"
            className="w-full rounded-md border border-slate-700 bg-[#0B1120] py-2 pl-9 pr-3 font-mono text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-sky-500 px-5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{lang === 'km' ? 'កំពុងវិភាគ...' : 'Checking...'}</span>
            </>
          ) : (
            <>
              <Lock className="h-3.5 w-3.5" />
              <span>{lang === 'km' ? 'ពិនិត្យផ្ទាល់' : 'Run Live Check'}</span>
            </>
          )}
        </button>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-center gap-2 rounded-md border border-red-800/70 bg-red-950/30 px-3.5 py-2.5 text-xs text-red-200"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="mt-5 space-y-5 border-t border-slate-800/80 pt-5">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-md border border-slate-800 bg-[#0B1120] p-3.5">
              <p className="text-[11px] text-slate-400">TLS Grade</p>
              <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${gradeClass(result.tls.grade)}`}>
                {result.tls.grade}{' '}
                <span className="text-xs font-normal text-slate-400">({result.tls.score})</span>
              </p>
            </div>
            <div className="rounded-md border border-slate-800 bg-[#0B1120] p-3.5">
              <p className="text-[11px] text-slate-400">HTTP Header Score</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-100">
                {result.http.headerScore}
                <span className="text-xs font-normal text-slate-400">/100</span>
              </p>
            </div>
            <div className="rounded-md border border-slate-800 bg-[#0B1120] p-3.5">
              <p className="text-[11px] text-slate-400">Certificate Expiry</p>
              <p
                className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                  result.tls.expiresInDays <= 14
                    ? 'text-red-400'
                    : result.tls.expiresInDays <= 30
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                }`}
              >
                {result.tls.expiresInDays}d
              </p>
            </div>
            <div className="rounded-md border border-slate-800 bg-[#0B1120] p-3.5">
              <p className="text-[11px] text-slate-400">Resolved IP / Latency</p>
              <p className="mt-1 truncate font-mono text-sm font-semibold text-slate-100">
                {result.resolvedIp}
              </p>
              <p className="font-mono text-[11px] text-slate-400">{result.latencyMs} ms</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Certificate & Headers */}
            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-md border border-slate-800 bg-[#0B1120] p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-slate-200">TLS Certificate & Cipher</h3>
                  <span className="font-mono text-[11px] text-sky-400">
                    {result.tls.protocol} · {result.tls.cipher}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <dt className="text-slate-500">Subject / CN</dt>
                    <dd className="mt-0.5 truncate font-mono text-slate-200">{result.tls.subject}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Issuer</dt>
                    <dd className="mt-0.5 truncate text-slate-200">{result.tls.issuer}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Trust Verification</dt>
                    <dd
                      className={`mt-0.5 font-medium ${
                        result.tls.authorized ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {result.tls.authorized ? 'Valid Trusted Chain' : result.tls.authorizationError || 'Untrusted'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Key Size / SANs</dt>
                    <dd className="mt-0.5 font-mono text-slate-200">
                      {result.tls.keyBits ? `${result.tls.keyBits}-bit` : 'EC/Auto'} ·{' '}
                      {result.tls.sanList.length} SANs
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-md border border-slate-800 bg-[#0B1120] p-4">
                <h3 className="text-xs font-semibold text-slate-200">HTTPS Security Headers</h3>
                <ul className="mt-3 divide-y divide-slate-800/70 text-xs">
                  {result.http.headers.map((h) => (
                    <li key={h.name} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <p className="font-mono font-medium text-slate-200">{h.name}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">{h.note}</p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap">
                        {h.status === 'pass' ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                        ) : h.status === 'warn' ? (
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-red-400" />
                        )}
                        <span
                          className={`font-medium capitalize ${
                            h.status === 'pass'
                              ? 'text-emerald-400'
                              : h.status === 'warn'
                                ? 'text-amber-400'
                                : 'text-red-400'
                          }`}
                        >
                          {h.status}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* DNS Posture & Recommendations */}
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-md border border-slate-800 bg-[#0B1120] p-4 text-xs">
                <h3 className="font-semibold text-slate-200">DNS & Email Security Records</h3>
                <dl className="mt-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-400">SPF Record</dt>
                    <dd className={result.dns.hasSpf ? 'text-emerald-400 font-medium' : 'text-amber-400 font-medium'}>
                      {result.dns.hasSpf ? 'Configured' : 'Missing'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-400">DMARC Policy</dt>
                    <dd className={result.dns.hasDmarc ? 'text-emerald-400 font-medium' : 'text-amber-400 font-medium'}>
                      {result.dns.hasDmarc ? 'Configured' : 'Missing'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-400">CAA Records</dt>
                    <dd className="font-mono text-slate-200">
                      {result.dns.caa.length > 0 ? result.dns.caa.join(', ') : 'None'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">A / AAAA Records</dt>
                    <dd className="mt-1 font-mono text-[11px] text-slate-300">
                      {[...result.dns.a, ...result.dns.aaaa].slice(0, 4).join(', ') || 'None'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Name Servers</dt>
                    <dd className="mt-1 font-mono text-[11px] text-slate-300">
                      {result.dns.ns.slice(0, 3).join(', ') || 'None'}
                    </dd>
                  </div>
                </dl>
              </div>

              {result.recommendations.length > 0 && (
                <div className="rounded-md border border-slate-800 bg-[#0B1120] p-4 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-200">
                    <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
                    <span>Hardening Recommendations</span>
                  </div>
                  <ul className="mt-2.5 space-y-2 text-slate-300">
                    {result.recommendations.map((rec) => (
                      <li key={rec} className="flex items-start gap-2">
                        <span aria-hidden="true" className="text-sky-400">
                          ·
                        </span>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Synced Scan History */}
      {scanHistory.length > 0 && (
        <div className="mt-5 border-t border-slate-800/80 pt-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
              <Clock className="h-3.5 w-3.5 text-sky-400" />
              <span>
                {lang === 'km' ? 'ប្រវត្តិស្កេន Domain ថ្មីៗ' : 'Recent Domain Diagnostics History'}
              </span>
            </span>
            <span className="text-[11px] text-slate-400">
              {isCloudSynced
                ? lang === 'km'
                  ? 'រក្សាទុកលើ Cloud'
                  : 'Cloud synced'
                : lang === 'km'
                  ? 'រក្សាទុកក្នុង Browser'
                  : 'Saved locally'}
            </span>
          </div>

          <div className="mt-2.5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-500">
                  <th className="py-2 pr-3">Domain</th>
                  <th className="py-2 pr-3">TLS</th>
                  <th className="py-2 pr-3">Headers</th>
                  <th className="py-2 pr-3">Protocol</th>
                  <th className="py-2 text-right">Checked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {scanHistory.slice(0, 6).map((item) => (
                  <tr key={item.id}>
                    <td className="py-2 pr-3 font-mono font-medium text-slate-200">
                      <button
                        type="button"
                        onClick={() => {
                          setDomainInput(item.domain);
                          void runLookup(item.domain);
                        }}
                        className="hover:text-sky-400"
                      >
                        {item.domain}
                      </button>
                    </td>
                    <td className={`py-2 pr-3 font-mono font-semibold ${gradeClass(item.tlsGrade)}`}>
                      {item.tlsGrade} ({item.tlsScore})
                    </td>
                    <td className="py-2 pr-3 font-mono text-slate-300">{item.headerScore}/100</td>
                    <td className="py-2 pr-3 font-mono text-slate-400">{item.protocol}</td>
                    <td className="py-2 text-right font-mono text-[11px] text-slate-500">
                      {item.createdAt.slice(0, 16).replace('T', ' ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
