import React, { useMemo, useState } from 'react';
import { CheckCircle2, Play, RotateCcw, Search, ShieldCheck } from 'lucide-react';
import { runPassiveVulnerabilityScan } from '../lib/vulnScanner';
import type { Language, NetworkNode, Severity, VulnerabilityFinding, VulnScanReport } from '../lib/types';
import type { UnifiedScanEntry } from '../lib/realWorkspace';
import { LiveCveLookupCard } from './LiveCveLookupCard';
import { formatShortDateTime, SeverityText } from './SeverityText';

interface VulnScannerViewProps {
  nodes: NetworkNode[];
  vulnerabilities: VulnerabilityFinding[];
  onAddScanFindings: (findings: VulnerabilityFinding[]) => void;
  onToggleFindingStatus: (id: string) => void;
  lang?: Language;
  onRecordScan?: (entry: UnifiedScanEntry) => void;
}

const SAMPLE_CUSTOM_HEADERS = `HTTP/1.1 200 OK
Server: nginx/1.22.1
X-Powered-By: Express
Access-Control-Allow-Origin: *
Access-Control-Allow-Credentials: true
Set-Cookie: auth_token=eyJhbGciOiJIUzI1NiJ9; Path=/`;

const SAMPLE_CUSTOM_PACKAGE = `{
  "name": "billing-api-service",
  "dependencies": {
    "express": "4.18.2",
    "lodash": "4.17.19",
    "jsonwebtoken": "8.5.1",
    "minimist": "1.2.5"
  }
}`;

export function VulnScannerView({
  nodes,
  vulnerabilities,
  onAddScanFindings,
  onToggleFindingStatus,
  lang = 'en',
  onRecordScan,
}: VulnScannerViewProps) {
  const km = lang === 'km';
  const [mode, setMode] = useState<'asset' | 'custom'>('custom');
  const [selectedAssetId, setSelectedAssetId] = useState(nodes[0]?.id ?? '');
  const [customTargetName, setCustomTargetName] = useState('my-service');
  const [customHeaders, setCustomHeaders] = useState(SAMPLE_CUSTOM_HEADERS);
  const [customPackageJson, setCustomPackageJson] = useState(SAMPLE_CUSTOM_PACKAGE);
  const [formError, setFormError] = useState('');
  const [lastScanReport, setLastScanReport] = useState<VulnScanReport | null>(null);
  const [severityFilter, setSeverityFilter] = useState<Severity | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const handleRunAssetScan = () => {
    const asset = nodes.find((n) => n.id === selectedAssetId);
    if (!asset) return;
    const report = runPassiveVulnerabilityScan({
      targetName: asset.hostname,
      rawHeaders: asset.sampleHeaders,
      rawPackageJson: asset.sampleDependencies,
    });
    setLastScanReport(report);
    if (report.findings.length > 0) {
      onAddScanFindings(report.findings);
    }
  };

  const handleRunCustomAudit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTargetName.trim()) {
      setFormError('Enter a target service or hostname label.');
      return;
    }
    if (!customHeaders.trim() && !customPackageJson.trim()) {
      setFormError('Paste HTTP response headers or a package.json manifest to analyze.');
      return;
    }
    if (customPackageJson.trim()) {
      try {
        JSON.parse(customPackageJson);
      } catch {
        setFormError('Package manifest must be valid JSON.');
        return;
      }
    }
    setFormError('');
    const report = runPassiveVulnerabilityScan({
      targetName: customTargetName.trim(),
      rawHeaders: customHeaders,
      rawPackageJson: customPackageJson,
    });
    setLastScanReport(report);
    if (report.findings.length > 0) {
      onAddScanFindings(report.findings);
    }
  };

  const filteredFindings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vulnerabilities.filter((v) => {
      if (severityFilter !== 'all' && v.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.assetName.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        (v.cve ?? '').toLowerCase().includes(q)
      );
    });
  }, [vulnerabilities, severityFilter, searchQuery]);

  const openCount = vulnerabilities.filter((v) => v.status !== 'remediated').length;
  const remediatedCount = vulnerabilities.filter((v) => v.status === 'remediated').length;

  return (
    <div className="space-y-6">
      {/* Live Real-Time CVE Lookup via OSV.dev API */}
      <LiveCveLookupCard
        onImportFindings={onAddScanFindings}
        lang={lang}
        onRecordScan={onRecordScan}
      />

      {/* Scanner Configuration Workbench */}
      <section
        aria-label={km ? 'កម្មវិធីស្កេនភាពងាយរងគ្រោះ' : 'Automated vulnerability scan runner'}
        className="lg-glass rounded-2xl p-5"
      >
        <div className="flex flex-col gap-4 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              {km ? 'ពិនិត្យ Header & Manifest ក្រៅបណ្តាញ' : 'Offline Header & Manifest Auditor'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {km
                ? 'បិទភ្ជាប់ HTTP response headers ឬ package.json ដើម្បីស្វែងរកកំហុសកំណត់រចនាសម្ព័ន្ធ'
                : 'Paste HTTP response headers or package manifests to audit configuration posture offline'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Scan input mode"
            className="inline-flex rounded-md border border-slate-800 bg-[#0B1120] p-1 shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'asset'}
              onClick={() => setMode('asset')}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'asset'
                  ? 'bg-slate-800 text-slate-50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {km ? 'Domain បានស្កេន' : 'Monitored Assets'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'custom'}
              onClick={() => setMode('custom')}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'custom'
                  ? 'bg-slate-800 text-slate-50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {km ? 'វិភាគ Manifest ផ្ទាល់' : 'Custom Passive Audit'}
            </button>
          </div>
        </div>

        {mode === 'asset' ? (
          nodes.length === 0 ? (
            <p className="mt-4 text-xs text-slate-400">
              {km
                ? 'មិនទាន់មាន Domain បានស្កេនទេ — សូមស្កេនក្នុង SSL / TLS Analyzer ឬប្រើ “វិភាគ Manifest ផ្ទាល់”។'
                : 'No scanned domains yet — run a live TLS check or switch to Custom Passive Audit.'}
            </p>
          ) : (
            <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end">
              <div className="flex-1">
                <label
                  htmlFor="vuln-asset-select"
                  className="block text-xs font-medium text-slate-300"
                >
                  {km ? 'ជ្រើសរើស Domain គោលដៅ' : 'Target Scanned Domain'}
                </label>
                <select
                  id="vuln-asset-select"
                  value={selectedAssetId}
                  onChange={(e) => setSelectedAssetId(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                >
                  {nodes.map((node) => (
                    <option key={node.id} value={node.id}>
                      {node.hostname} ({node.ip}) — {node.role}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={handleRunAssetScan}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap shrink-0"
              >
                <Play className="h-3.5 w-3.5" />
                <span>{km ? 'ស្កេន' : 'Run Asset Scan'}</span>
              </button>
            </div>
          )
        ) : (
          <form onSubmit={handleRunCustomAudit} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="custom-target-name"
                className="block text-xs font-medium text-slate-300"
              >
                Service / Host Label
              </label>
              <input
                id="custom-target-name"
                type="text"
                value={customTargetName}
                onChange={(e) => setCustomTargetName(e.target.value)}
                className="mt-1.5 w-full max-w-md rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 font-mono text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div>
                <label
                  htmlFor="custom-http-headers"
                  className="block text-xs font-medium text-slate-300"
                >
                  HTTP Response Headers
                </label>
                <textarea
                  id="custom-http-headers"
                  rows={6}
                  value={customHeaders}
                  onChange={(e) => setCustomHeaders(e.target.value)}
                  placeholder="Paste HTTP response headers (e.g. Server, Content-Security-Policy, Set-Cookie)..."
                  className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] p-3 font-mono text-xs text-slate-200 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-package-json"
                  className="block text-xs font-medium text-slate-300"
                >
                  Dependency Manifest (package.json — optional)
                </label>
                <textarea
                  id="custom-package-json"
                  rows={6}
                  value={customPackageJson}
                  onChange={(e) => setCustomPackageJson(e.target.value)}
                  placeholder='{"dependencies": {"express": "4.18.2"}}'
                  className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] p-3 font-mono text-xs text-slate-200 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>

            {formError && (
              <p role="alert" className="text-xs text-red-400">
                {formError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-md bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Analyze Configuration</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCustomHeaders(SAMPLE_CUSTOM_HEADERS);
                  setCustomPackageJson(SAMPLE_CUSTOM_PACKAGE);
                  setFormError('');
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Load Sample Manifest</span>
              </button>
            </div>
          </form>
        )}

        {lastScanReport && (
          <div
            aria-live="polite"
            className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 pt-4 text-xs"
          >
            <div className="flex flex-wrap items-center gap-2 text-slate-300">
              <ShieldCheck className="h-4 w-4 text-sky-400" />
              <span className="font-semibold text-slate-100">
                Scan {lastScanReport.id} completed on {lastScanReport.targetName}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Posture Score: {lastScanReport.score}/100
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-red-400">
                {lastScanReport.counts.critical} Critical
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-amber-400">
                {lastScanReport.counts.high} High
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-sky-400">
                {lastScanReport.counts.medium} Medium
              </span>
            </div>
            <span className="font-mono tabular-nums text-slate-500">
              {formatShortDateTime(lastScanReport.scannedAt)}
            </span>
          </div>
        )}
      </section>

      {/* Findings Ledger */}
      <section
        aria-label="Vulnerability findings ledger"
        className="rounded-lg border border-slate-800/90 bg-[#111827]"
      >
        <div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              {km ? 'បញ្ជីភាពងាយរងគ្រោះ & ដំណោះស្រាយ' : 'Findings & Remediation Register'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {openCount} {km ? 'បើក' : 'open'} · {remediatedCount} {km ? 'បានដោះស្រាយ' : 'remediated'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <label htmlFor="vuln-search" className="sr-only">
                {km ? 'ស្វែងរកភាពងាយរងគ្រោះ' : 'Search vulnerabilities'}
              </label>
              <input
                id="vuln-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={km ? 'ស្វែងរក CVE ឬឈ្មោះ...' : 'Search CVE, asset, or finding...'}
                className="lg-glass-input rounded-xl py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            <div className="inline-flex rounded-xl border border-white/10 bg-slate-950/45 p-0.5">
              {(['all', 'critical', 'high', 'medium', 'low'] as const).map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setSeverityFilter(sev)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                    severityFilter === sev
                      ? 'bg-sky-500/20 text-sky-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="divide-y divide-white/5">
          {filteredFindings.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-slate-400">
              {vulnerabilities.length === 0
                ? km
                  ? 'មិនទាន់មានទិន្នន័យភាពងាយរងគ្រោះទេ — Upload package.json ឬស្វែងរក CVE ខាងលើដើម្បីចាប់ផ្តើម។'
                  : 'No vulnerability findings yet — run a live OSV.dev CVE check or upload a manifest above to start.'
                : km
                  ? 'គ្មានលទ្ធផលត្រូវនឹងតម្រងស្វែងរកទេ។'
                  : 'No findings match the active filter criteria.'}
            </div>
          ) : (
            filteredFindings.map((finding) => {
              const isRemediated = finding.status === 'remediated';
              return (
                <article
                  key={finding.id}
                  className={`px-5 py-4 transition-colors ${
                    isRemediated ? 'opacity-65' : 'hover:bg-slate-800/25'
                  }`}
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <SeverityText severity={finding.severity} />
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-slate-300">
                          CVSS {finding.cvss.toFixed(1)}
                        </span>
                        {finding.cve && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-slate-200">{finding.cve}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{finding.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-slate-300">{finding.assetName}</span>
                      </div>

                      <h3 className="font-display text-sm font-semibold text-slate-100">
                        {finding.title}
                      </h3>

                      <p className="font-mono text-xs text-slate-400">{finding.evidence}</p>
                      <p className="text-xs leading-relaxed text-slate-300">
                        <span className="font-medium text-slate-200">Remediation: </span>
                        {finding.remediation}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleFindingStatus(finding.id)}
                        aria-label={
                          isRemediated
                            ? `Reopen finding ${finding.title}`
                            : `Mark finding ${finding.title} as remediated`
                        }
                        className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          isRemediated
                            ? 'border-emerald-700/60 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-950/70'
                            : 'border-slate-700 bg-slate-800/70 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{isRemediated ? 'Remediated' : 'Mark Remediated'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
