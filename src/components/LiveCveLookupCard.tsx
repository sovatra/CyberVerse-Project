import React, { useRef, useState } from 'react';
import { ExternalLink, FileUp, Loader2, Plus, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  OSV_ECOSYSTEMS,
  osvItemsToFindings,
  type LiveCveItem,
  type LiveCveLookupResult,
  type OsvEcosystem,
} from '../lib/liveSecurityApis';
import { parsePackageManifestForOsv } from '../lib/liveToolsParsers';
import type { UnifiedScanEntry } from '../lib/realWorkspace';
import type { Language, VulnerabilityFinding } from '../lib/types';
import { SeverityText } from './SeverityText';

interface BatchMatch {
  advisory: LiveCveItem;
  affectedPackages: Array<{ ecosystem: OsvEcosystem; name: string; version: string }>;
}

interface BatchLookupResult {
  scannedCount: number;
  uniqueAdvisoriesFound: number;
  returnedCount: number;
  matches: BatchMatch[];
}

interface LiveCveLookupCardProps {
  onImportFindings: (findings: VulnerabilityFinding[]) => void;
  lang?: Language;
  onRecordScan?: (entry: UnifiedScanEntry) => void;
}

export function LiveCveLookupCard({ onImportFindings, lang = 'en', onRecordScan }: LiveCveLookupCardProps) {
  const km = lang === 'km';
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [mode, setMode] = useState<'single' | 'batch'>('single');
  const [ecosystem, setEcosystem] = useState<OsvEcosystem>('npm');
  const [packageName, setPackageName] = useState('lodash');
  const [version, setVersion] = useState('4.17.19');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<LiveCveLookupResult | null>(null);
  const [batchResult, setBatchResult] = useState<BatchLookupResult | null>(null);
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
      onRecordScan?.({
        id: `CVE-${Date.now().toString(36).toUpperCase()}`,
        kind: 'cve',
        target: `${json.ecosystem}:${json.packageName}@${json.version}`,
        score: json.totalFound === 0 ? 100 : Math.max(20, 100 - json.totalFound * 15),
        findingsCount: json.totalFound,
        severity: json.vulnerabilities.some((v) => v.severity === 'critical')
          ? 'critical'
          : json.totalFound > 0
            ? 'high'
            : 'info',
        summary: `${json.totalFound} advisory(ies) found via OSV.dev`,
        createdAt: new Date().toISOString(),
      });
    } catch {
      setError(km ? 'មិនអាចភ្ជាប់ទៅ /api/cve-lookup បានទេ។' : 'Unable to reach /api/cve-lookup right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleManifestFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setError('');
    setBatchResult(null);
    setImportedKey(null);
    if (file.size > 120_000) {
      setError(
        km
          ? 'ឯកសារធំជាង 120 KB។ សូមប្រើ package.json ឬ requirements.txt។'
          : 'Manifest exceeds 120 KB limit. Upload package.json or requirements.txt.'
      );
      return;
    }
    const text = await file.text();
    const parsed = parsePackageManifestForOsv(text, file.name);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/cve-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packages: parsed.packages }),
      });
      const json = (await res.json()) as BatchLookupResult & { error?: string };
      if (!res.ok) {
        setError(json.error || `Batch scan failed (HTTP ${res.status}).`);
        return;
      }
      setBatchResult(json);
      onRecordScan?.({
        id: `CVEB-${Date.now().toString(36).toUpperCase()}`,
        kind: 'cve',
        target: file.name,
        score: json.uniqueAdvisoriesFound === 0 ? 100 : Math.max(10, 100 - json.uniqueAdvisoriesFound * 8),
        findingsCount: json.uniqueAdvisoriesFound,
        severity: json.matches.some((m) => m.advisory.severity === 'critical')
          ? 'critical'
          : json.uniqueAdvisoriesFound > 0
            ? 'high'
            : 'info',
        summary: `Scanned ${json.scannedCount} packages · ${json.uniqueAdvisoriesFound} CVE(s)`,
        createdAt: new Date().toISOString(),
      });
    } catch {
      setError(km ? 'មិនអាចភ្ជាប់ទៅ /api/cve-batch បានទេ។' : 'Unable to reach /api/cve-batch right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleImportSingle = () => {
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

  const handleImportBatch = () => {
    if (!batchResult || batchResult.matches.length === 0) return;
    const mapped: VulnerabilityFinding[] = [];
    for (const m of batchResult.matches) {
      const pkg = m.affectedPackages[0];
      if (!pkg) continue;
      mapped.push(...osvItemsToFindings(pkg.name, pkg.version, pkg.ecosystem, [m.advisory]));
    }
    onImportFindings(mapped);
    setImportedKey('batch-imported');
  };

  return (
    <section
      aria-label={km ? 'ពិនិត្យ CVE ផ្ទាល់ (OSV.dev)' : 'Live CVE database lookup'}
      className="rounded-xl border border-slate-800 bg-[#0E131B] p-5"
      data-testid="live-cve-lookup"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-cyan-400" />
            <h2 className="font-display text-base font-semibold text-slate-100">
              {km ? 'ពិនិត្យ CVE ផ្ទាល់ (OSV.dev)' : 'Live CVE Advisory Lookup (OSV.dev)'}
            </h2>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
              LIVE API
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {km
              ? 'ពិនិត្យ CVE ពិតពីមូលដ្ឋានទិន្នន័យ OSV.dev របស់ Google ឬ Upload package.json / requirements.txt ស្កេនទាំងអស់។'
              : "Query Google's real-time Open Source Vulnerabilities database or upload package.json / requirements.txt for bulk scanning."}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-800 bg-[#090C12] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode('single')}
            className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
              mode === 'single'
                ? 'bg-[#172130] text-slate-50 ring-1 ring-inset ring-cyan-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {km ? 'កញ្ចប់ទោល' : 'Single Package'}
          </button>
          <button
            type="button"
            onClick={() => setMode('batch')}
            className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
              mode === 'batch'
                ? 'bg-[#172130] text-slate-50 ring-1 ring-inset ring-cyan-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {km ? 'Upload ឯកសារ Manifest' : 'Bulk Manifest Scan'}
          </button>
        </div>
      </div>

      {mode === 'single' ? (
        <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-3">
            <label htmlFor="cve-eco" className="block text-[11px] font-medium text-slate-300">
              {km ? 'ប្រព័ន្ធ (Ecosystem)' : 'Ecosystem'}
            </label>
            <select
              id="cve-eco"
              value={ecosystem}
              onChange={(e) => setEcosystem(e.target.value as OsvEcosystem)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              {OSV_ECOSYSTEMS.map((eco) => (
                <option key={eco} value={eco}>
                  {eco}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-5">
            <label htmlFor="cve-pkg" className="block text-[11px] font-medium text-slate-300">
              {km ? 'ឈ្មោះ Package' : 'Package Name'}
            </label>
            <input
              id="cve-pkg"
              type="text"
              value={packageName}
              onChange={(e) => setPackageName(e.target.value)}
              placeholder="lodash"
              spellCheck={false}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="cve-ver" className="block text-[11px] font-medium text-slate-300">
              {km ? 'កំណែ (Version)' : 'Version'}
            </label>
            <input
              id="cve-ver"
              type="text"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder="4.17.19"
              spellCheck={false}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-3 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-55"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{loading ? (km ? 'កំពុងពិនិត្យ' : 'Checking') : km ? 'ពិនិត្យ CVE' : 'Check CVEs'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-slate-700 bg-[#090C12] px-4 py-4">
          <div className="space-y-0.5 text-xs">
            <p className="font-medium text-slate-100">
              {km
                ? 'Upload package.json, package-lock.json ឬ requirements.txt (អតិបរមា 60 packages)'
                : 'Upload package.json, package-lock.json, or requirements.txt (up to 60 packages)'}
            </p>
            <p className="text-[11px] text-slate-400">
              {km
                ? 'CyberVerse ផ្ញើតែឈ្មោះ Package និង Version ទៅ OSV.dev ដើម្បីស្វែងរក CVE ពិត។'
                : 'Only package names and versions are sent to OSV.dev to fetch live security advisories.'}
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-55"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileUp className="h-3.5 w-3.5" />}
            <span>{km ? 'ជ្រើសឯកសារ & ស្កេន' : 'Upload & Scan'}</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,.txt"
            onChange={handleManifestFile}
            className="hidden"
          />
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-red-400">
          {error}
        </p>
      )}

      {mode === 'single' && result && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#090C12] px-3.5 py-2.5 text-xs">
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
                — {result.totalFound} {km ? 'បញ្ហា CVE បានរកឃើញ' : `known advisor${result.totalFound === 1 ? 'y' : 'ies'} found`}
              </span>
            </span>

            {result.totalFound > 0 && (
              <button
                type="button"
                onClick={handleImportSingle}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0E131B] px-2.5 py-1 text-[11px] font-medium text-cyan-300 hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>
                  {importedKey === `${result.ecosystem}:${result.packageName}@${result.version}`
                    ? km
                      ? 'បានបញ្ចូល!'
                      : 'Imported to Tracker'
                    : km
                      ? 'បញ្ចូលទាំងអស់ទៅ Tracker'
                      : 'Add All to Tracker'}
                </span>
              </button>
            )}
          </div>

          {result.vulnerabilities.length > 0 && (
            <div className="max-h-72 divide-y divide-slate-800/70 overflow-y-auto rounded-lg border border-slate-800 bg-[#090C12]">
              {result.vulnerabilities.map((v) => (
                <div key={v.id} className="px-3.5 py-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-cyan-400">{v.cve}</span>
                      <SeverityText severity={v.severity} />
                      {v.fixedVersion && (
                        <span className="font-mono text-[10px] text-emerald-400">
                          {km ? 'ដោះស្រាយ:' : 'Fix:'} &gt;= {v.fixedVersion}
                        </span>
                      )}
                    </div>
                    {v.referenceUrl && (
                      <a
                        href={v.referenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-cyan-300"
                      >
                        <span>{km ? 'ឯកសារ' : 'Advisory'}</span>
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

      {mode === 'batch' && batchResult && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#090C12] px-3.5 py-2.5 text-xs">
            <span className="text-slate-200">
              {km
                ? `បានស្កេន ${batchResult.scannedCount} packages — រកឃើញ ${batchResult.uniqueAdvisoriesFound} CVE`
                : `Scanned ${batchResult.scannedCount} packages — ${batchResult.uniqueAdvisoriesFound} unique advisories found`}
            </span>
            {batchResult.matches.length > 0 && (
              <button
                type="button"
                onClick={handleImportBatch}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0E131B] px-2.5 py-1 text-[11px] font-medium text-cyan-300 hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>
                  {importedKey === 'batch-imported'
                    ? km
                      ? 'បានបញ្ចូល!'
                      : 'Imported!'
                    : km
                      ? 'បញ្ចូលទៅ Tracker'
                      : 'Add All to Tracker'}
                </span>
              </button>
            )}
          </div>
          {batchResult.matches.length > 0 && (
            <div className="max-h-72 divide-y divide-slate-800/70 overflow-y-auto rounded-lg border border-slate-800 bg-[#090C12]">
              {batchResult.matches.map((m) => (
                <div key={m.advisory.id} className="px-3.5 py-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-cyan-400">{m.advisory.cve}</span>
                      <SeverityText severity={m.advisory.severity} />
                      <span className="font-mono text-[10px] text-slate-400">
                        {m.affectedPackages.map((p) => `${p.name}@${p.version}`).join(', ')}
                      </span>
                    </div>
                    {m.advisory.fixedVersion && (
                      <span className="font-mono text-[10px] text-emerald-400">
                        {km ? 'ដោះស្រាយ:' : 'Fix:'} &gt;= {m.advisory.fixedVersion}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-slate-300">{m.advisory.summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
