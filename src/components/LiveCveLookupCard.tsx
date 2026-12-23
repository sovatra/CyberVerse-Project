import React, { useState } from 'react';
import { ExternalLink, Loader2, Plus, ShieldCheck, ShieldAlert } from 'lucide-react';
import {
  OSV_ECOSYSTEMS,
  osvItemsToFindings,
  type LiveCveLookupResult,
  type OsvEcosystem,
} from '../lib/liveSecurityApis';
import type { VulnerabilityFinding } from '../lib/types';
import { SeverityText } from './SeverityText';

interface LiveCveLookupCardProps {
  onImportFindings: (findings: VulnerabilityFinding[]) => void;
}

export function LiveCveLookupCard({ onImportFindings }: LiveCveLookupCardProps) {
  const [ecosystem, setEcosystem] = useState<OsvEcosystem>('npm');
  const [packageName, setPackageName] = useState('lodash');
  const [version, setVersion] = useState('4.17.19');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<LiveCveLookupResult | null>(null);
  const [importedKey, setImportedKey] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setImportedKey(null);
    try {
      const res = await fetch('/api/cve-lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ecosystem,
          packageName: packageName.trim(),
          version: version.trim(),
        }),
      });
      const json = (await res.json()) as LiveCveLookupResult & { error?: string };
      if (!res.ok) {
        setError(json.error || `CVE lookup failed (HTTP ${res.status}).`);
        setResult(null);
        return;
      }
      setResult(json);
    } catch {
      setError('Unable to reach /api/cve-lookup right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = () => {
    if (!result || result.vulnerabilities.length === 0) return;
    const mapped = osvItemsToFindings(
      result.packageName,
      result.version,
      result.ecosystem,
      result.vulnerabilities
    );
    onImportFindings(mapped);
    setImportedKey(`${result.ecosystem}:${result.packageName}@${result.version}`);
  };

  return (
    <section
      aria-label="Live CVE database lookup"
      className="lg-glass rounded-2xl p-5"
      data-testid="live-cve-lookup"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-sky-400" />
            <h2 className="font-display text-base font-semibold text-slate-100">
              Live CVE Advisory Lookup (OSV.dev)
            </h2>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
              LIVE API
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Query Google&apos;s real-time Open Source Vulnerabilities database for npm, PyPI, Go, Maven, Rust, NuGet, or PHP packages.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="sm:col-span-3">
          <label htmlFor="cve-eco" className="block text-[11px] font-medium text-slate-300">
            Ecosystem
          </label>
          <select
            id="cve-eco"
            value={ecosystem}
            onChange={(e) => setEcosystem(e.target.value as OsvEcosystem)}
            className="lg-glass-input mt-1 w-full rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
          >
            {OSV_ECOSYSTEMS.map((eco) => (
              <option key={eco} value={eco} className="bg-slate-900">
                {eco}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-5">
          <label htmlFor="cve-pkg" className="block text-[11px] font-medium text-slate-300">
            Package Name
          </label>
          <input
            id="cve-pkg"
            type="text"
            value={packageName}
            onChange={(e) => setPackageName(e.target.value)}
            placeholder="lodash"
            spellCheck={false}
            className="lg-glass-input mt-1 w-full rounded-xl px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="cve-ver" className="block text-[11px] font-medium text-slate-300">
            Version
          </label>
          <input
            id="cve-ver"
            type="text"
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            placeholder="4.17.19"
            spellCheck={false}
            className="lg-glass-input mt-1 w-full rounded-xl px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
          />
        </div>
        <div className="flex items-end sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-55"
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{loading ? 'Checking' : 'Check CVEs'}</span>
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-red-400">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-950/35 px-3.5 py-2.5 text-xs">
            <span className="inline-flex items-center gap-2 text-slate-200">
              {result.totalFound === 0 ? (
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-amber-400" />
              )}
              <span>
                <strong className="font-mono">
                  {result.ecosystem}:{result.packageName}@{result.version}
                </strong>{' '}
                — {result.totalFound} known advisor{result.totalFound === 1 ? 'y' : 'ies'} found
              </span>
            </span>

            {result.totalFound > 0 && (
              <button
                type="button"
                onClick={handleImport}
                className="lg-glass-button inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium text-sky-300"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>
                  {importedKey === `${result.ecosystem}:${result.packageName}@${result.version}`
                    ? 'Imported to Tracker'
                    : 'Add All to Tracker'}
                </span>
              </button>
            )}
          </div>

          {result.vulnerabilities.length > 0 && (
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {result.vulnerabilities.map((v) => (
                <div
                  key={v.id}
                  className="rounded-xl border border-white/10 bg-slate-950/40 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-sky-300">{v.cve}</span>
                      <SeverityText severity={v.severity} />
                      {v.fixedVersion && (
                        <span className="font-mono text-[10px] text-emerald-400">
                          Fix: &gt;= {v.fixedVersion}
                        </span>
                      )}
                    </div>
                    {v.referenceUrl && (
                      <a
                        href={v.referenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-sky-300"
                      >
                        <span>Advisory</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                  <p className="mt-1 text-slate-300">{v.summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
