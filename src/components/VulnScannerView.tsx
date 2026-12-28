import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  ExternalLink,
  FileSearch,
  ListChecks,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { runPassiveVulnerabilityScan } from '../lib/vulnScanner';
import type { LiveThreatIntelPayload } from '../lib/threatIntelLive';
import type { Language, NetworkNode, Severity, VulnerabilityFinding, VulnScanReport } from '../lib/types';
import type { UnifiedScanEntry } from '../lib/realWorkspace';
import { LiveCveLookupCard } from './LiveCveLookupCard';
import { formatShortDateTime, SeverityText } from './SeverityText';
import { WorkspaceSectionHeader, type WorkspaceTabItem } from './WorkspaceSectionHeader';

type VulnTab = 'kev' | 'osv' | 'audit' | 'queue';

interface VulnScannerViewProps {
  nodes: NetworkNode[];
  vulnerabilities: VulnerabilityFinding[];
  onAddScanFindings: (findings: VulnerabilityFinding[]) => void;
  onToggleFindingStatus: (id: string) => void;
  lang?: Language;
  onRecordScan?: (entry: UnifiedScanEntry) => void;
  liveIntel?: LiveThreatIntelPayload | null;
  liveIntelLoading?: boolean;
  onRefreshLiveIntel?: () => void;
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
  liveIntel = null,
  liveIntelLoading = false,
  onRefreshLiveIntel,
}: VulnScannerViewProps) {
  const km = lang === 'km';
  const [activeTab, setActiveTab] = useState<VulnTab>('kev');
  const [mode, setMode] = useState<'asset' | 'custom'>('custom');
  const [selectedAssetId, setSelectedAssetId] = useState(nodes[0]?.id ?? '');
  const [customTargetName, setCustomTargetName] = useState('my-service');
  const [customHeaders, setCustomHeaders] = useState(SAMPLE_CUSTOM_HEADERS);
  const [customPackageJson, setCustomPackageJson] = useState(SAMPLE_CUSTOM_PACKAGE);
  const [formError, setFormError] = useState('');
  const [lastScanReport, setLastScanReport] = useState<VulnScanReport | null>(null);
  const [severityFilter, setSeverityFilter] = useState<Severity | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [kevSearch, setKevSearch] = useState('');
  const [ransomwareOnly, setRansomwareOnly] = useState(false);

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

  const filteredKev = useMemo(() => {
    const items = liveIntel?.cisaKev ?? [];
    const q = kevSearch.trim().toLowerCase();
    return items.filter((k) => {
      if (ransomwareOnly && k.knownRansomwareCampaignUse.toLowerCase() !== 'known') return false;
      if (!q) return true;
      return (
        k.cveID.toLowerCase().includes(q) ||
        k.vendorProject.toLowerCase().includes(q) ||
        k.product.toLowerCase().includes(q) ||
        k.vulnerabilityName.toLowerCase().includes(q)
      );
    });
  }, [liveIntel, kevSearch, ransomwareOnly]);

  const openCount = vulnerabilities.filter((v) => v.status !== 'remediated').length;
  const remediatedCount = vulnerabilities.filter((v) => v.status === 'remediated').length;
  const importedCves = useMemo(
    () => new Set(vulnerabilities.map((v) => v.cve).filter(Boolean)),
    [vulnerabilities]
  );

  const importSingleKev = (kev: NonNullable<LiveThreatIntelPayload['cisaKev']>[number]) => {
    const isRansomware = kev.knownRansomwareCampaignUse.toLowerCase() === 'known';
    const finding: VulnerabilityFinding = {
      id: `KEV-${kev.cveID}`,
      cve: kev.cveID,
      title: `${kev.vendorProject} ${kev.product}: ${kev.vulnerabilityName}`,
      severity: isRansomware ? 'critical' : 'high',
      cvss: isRansomware ? 9.6 : 8.4,
      assetName: `${kev.vendorProject} / ${kev.product}`,
      category: 'Exposure',
      status: 'open',
      detectedAt: kev.dateAdded || new Date().toISOString().slice(0, 10),
      evidence: `CISA KEV added ${kev.dateAdded} · Due ${kev.dueDate} · Ransomware: ${kev.knownRansomwareCampaignUse}`,
      remediation: kev.requiredAction || 'Apply vendor security update immediately per CISA BOD 22-01.',
    };
    onAddScanFindings([finding]);
  };

  const tabs: WorkspaceTabItem<VulnTab>[] = [
    {
      id: 'kev',
      label: km ? 'CISA KEV ផ្ទាល់' : 'CISA KEV Live Feed',
      icon: ShieldAlert,
      count: liveIntel?.cisaKev.length ?? 0,
    },
    {
      id: 'osv',
      label: km ? 'ស្វែងរក CVE (OSV.dev)' : 'OSV.dev CVE Lookup',
      icon: Database,
    },
    {
      id: 'audit',
      label: km ? 'វិភាគ Header & Manifest' : 'Header & Manifest Auditor',
      icon: FileSearch,
    },
    {
      id: 'queue',
      label: km ? 'បញ្ជីដោះស្រាយ Findings' : 'Findings Register',
      icon: ListChecks,
      count: openCount,
    },
  ];

  return (
    <div className="space-y-6">
      <WorkspaceSectionHeader
        kicker={km ? '០៣ · ភាពងាយរងគ្រោះ & CVE' : '03 · EXPOSURE & CVE'}
        title={km ? 'មជ្ឈមណ្ឌលស្កេនភាពងាយរងគ្រោះ & CISA KEV' : 'Vulnerability & CISA KEV Workbench'}
        subtitle={
          km
            ? 'តាមដានកាតាឡុក CISA KEV ផ្ទាល់, ស្វែងរក CVE ក្នុង OSV.dev និងវិភាគ HTTP Headers / package.json ដោយសុវត្ថិភាព។'
            : 'Track newly added CISA Known Exploited Vulnerabilities, query OSV.dev advisories in real time, and audit response headers or manifests offline.'
        }
        icon={ShieldAlert}
        stats={[
          {
            label: km ? 'CISA KEV សរុប' : 'CISA KEV catalog',
            value: liveIntel ? liveIntel.kevTotalCount.toLocaleString() : 'Syncing',
            tone: 'amber',
          },
          {
            label: km ? 'កំពុងបើក' : 'open findings',
            value: openCount,
            tone: openCount > 0 ? 'rose' : 'emerald',
          },
          {
            label: km ? 'បានដោះស្រាយ' : 'remediated',
            value: remediatedCount,
            tone: 'emerald',
          },
        ]}
        actions={
          onRefreshLiveIntel && (
            <button
              type="button"
              onClick={onRefreshLiveIntel}
              disabled={liveIntelLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-cyan-400 ${liveIntelLoading ? 'animate-spin' : ''}`} />
              <span>{km ? 'ធ្វើបច្ចុប្បន្នភាព KEV' : 'Refresh Live KEV'}</span>
            </button>
          )
        }
        tabs={tabs}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      {/* TAB 1: CISA KEV Live Feed */}
      {activeTab === 'kev' && (
        <section className="rounded-xl border border-slate-800 bg-[#0E131B]">
          <div className="flex flex-col gap-3 border-b border-slate-800/80 px-5 py-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                {km ? 'បញ្ជីចំណុចខ្សោយត្រូវបានកេងប្រវ័ញ្ចផ្ទាល់ (CISA KEV)' : 'CISA Known Exploited Vulnerabilities (Live Catalog)'}
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                {km
                  ? `បង្ហាញ ${filteredKev.length} ករណីថ្មីបំផុតពីកាតាឡុក ${liveIntel?.kevTotalCount.toLocaleString() ?? 0} CVE។ ចុច “Import” ដើម្បីតាមដានក្នុងបញ្ជីដោះស្រាយ។`
                  : `Showing ${filteredKev.length} newest actively exploited CVEs out of ${liveIntel?.kevTotalCount.toLocaleString() ?? 0}. Import directly into your remediation queue.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  type="search"
                  value={kevSearch}
                  onChange={(e) => setKevSearch(e.target.value)}
                  placeholder={km ? 'ស្វែងរក CVE, ក្រុមហ៊ុន...' : 'Filter CVE, vendor, product...'}
                  className="rounded-lg border border-slate-700 bg-[#090C12] py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setRansomwareOnly((prev) => !prev)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  ransomwareOnly
                    ? 'border-red-500/45 bg-red-950/30 text-red-300'
                    : 'border-slate-700 bg-[#090C12] text-slate-300 hover:bg-slate-800'
                }`}
              >
                {km ? 'តែ Ransomware' : 'Ransomware Linked Only'}
              </button>
            </div>
          </div>

          {!liveIntel || filteredKev.length === 0 ? (
            <div className="px-6 py-10 text-center text-xs text-slate-400">
              {liveIntelLoading
                ? km
                  ? 'កំពុងទាញយកទិន្នន័យ CISA KEV...'
                  : 'Synchronizing CISA KEV catalog...'
                : km
                  ? 'គ្មានករណី KEV ត្រូវនឹងតម្រងទេ។'
                  : 'No CISA KEV records match the active filter.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {filteredKev.map((kev) => {
                const alreadyImported = importedCves.has(kev.cveID);
                const isRansomware = kev.knownRansomwareCampaignUse.toLowerCase() === 'known';
                return (
                  <article key={kev.cveID} className="px-5 py-4 hover:bg-slate-800/20">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                          <a
                            href={`https://nvd.nist.gov/vuln/detail/${encodeURIComponent(kev.cveID)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-cyan-400 hover:underline"
                          >
                            <span>{kev.cveID}</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                          <span className="text-slate-600">·</span>
                          <span className="font-semibold text-slate-200">
                            {kev.vendorProject} · {kev.product}
                          </span>
                          <span className="text-slate-600">·</span>
                          <span className="tabular-nums text-slate-400">
                            Added {kev.dateAdded} (Due {kev.dueDate})
                          </span>
                          {isRansomware && (
                            <span className="rounded border border-red-500/40 bg-red-950/30 px-1.5 py-0.5 text-[10px] font-bold uppercase text-red-300">
                              Known Ransomware
                            </span>
                          )}
                        </div>
                        <h4 className="font-display text-sm font-semibold text-slate-100">
                          {kev.vulnerabilityName}
                        </h4>
                        <p className="text-xs leading-relaxed text-slate-400">{kev.shortDescription}</p>
                        <p className="text-xs leading-relaxed text-slate-300">
                          <span className="font-medium text-emerald-400">
                            {km ? 'សកម្មភាពចាំបាច់៖ ' : 'Required Action: '}
                          </span>
                          {kev.requiredAction}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={alreadyImported}
                        onClick={() => importSingleKev(kev)}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                          alreadyImported
                            ? 'border-emerald-700/50 bg-emerald-950/30 text-emerald-300'
                            : 'border-cyan-500/45 bg-[#090C12] text-cyan-300 hover:bg-slate-800'
                        }`}
                      >
                        {alreadyImported ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                        <span>{alreadyImported ? (km ? 'បានបញ្ចូល' : 'In Queue') : (km ? 'នាំចូលទៅ Queue' : 'Import to Queue')}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: Live Real-Time CVE Lookup via OSV.dev API */}
      {activeTab === 'osv' && (
        <LiveCveLookupCard
          onImportFindings={onAddScanFindings}
          lang={lang}
          onRecordScan={onRecordScan}
        />
      )}

      {/* TAB 3: Offline Header & Manifest Auditor */}
      {activeTab === 'audit' && (
        <section
          aria-label={km ? 'កម្មវិធីស្កេនភាពងាយរងគ្រោះ' : 'Automated vulnerability scan runner'}
          className="rounded-xl border border-slate-800 bg-[#0E131B] p-5"
        >
          <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                {km ? 'ពិនិត្យ Header & Manifest ក្រៅបណ្តាញ' : 'Offline Header & Manifest Auditor'}
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                {km
                  ? 'បិទភ្ជាប់ HTTP response headers ឬ package.json ដើម្បីស្វែងរកកំហុសកំណត់រចនាសម្ព័ន្ធ'
                  : 'Paste HTTP response headers or package manifests to audit configuration posture offline'}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Scan input mode"
              className="inline-flex shrink-0 rounded-lg border border-slate-800 bg-[#090C12] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'asset'}
                onClick={() => setMode('asset')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === 'asset'
                    ? 'bg-[#172130] text-slate-50 ring-1 ring-inset ring-cyan-400/40'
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
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === 'custom'
                    ? 'bg-[#172130] text-slate-50 ring-1 ring-inset ring-cyan-400/40'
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
                  <label htmlFor="vuln-asset-select" className="block text-xs font-medium text-slate-300">
                    {km ? 'ជ្រើសរើស Domain គោលដៅ' : 'Target Scanned Domain'}
                  </label>
                  <select
                    id="vuln-asset-select"
                    value={selectedAssetId}
                    onChange={(e) => setSelectedAssetId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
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
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>{km ? 'ស្កេន' : 'Run Asset Scan'}</span>
                </button>
              </div>
            )
          ) : (
            <form onSubmit={handleRunCustomAudit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="custom-target-name" className="block text-xs font-medium text-slate-300">
                  Service / Host Label
                </label>
                <input
                  id="custom-target-name"
                  type="text"
                  value={customTargetName}
                  onChange={(e) => setCustomTargetName(e.target.value)}
                  className="mt-1.5 w-full max-w-md rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div>
                  <label htmlFor="custom-http-headers" className="block text-xs font-medium text-slate-300">
                    HTTP Response Headers
                  </label>
                  <textarea
                    id="custom-http-headers"
                    rows={6}
                    value={customHeaders}
                    onChange={(e) => setCustomHeaders(e.target.value)}
                    placeholder="Paste HTTP response headers (e.g. Server, Content-Security-Policy, Set-Cookie)..."
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] p-3 font-mono text-xs text-slate-200 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="custom-package-json" className="block text-xs font-medium text-slate-300">
                    Dependency Manifest (package.json — optional)
                  </label>
                  <textarea
                    id="custom-package-json"
                    rows={6}
                    value={customPackageJson}
                    onChange={(e) => setCustomPackageJson(e.target.value)}
                    placeholder='{"dependencies": {"express": "4.18.2"}}'
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] p-3 font-mono text-xs text-slate-200 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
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
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 whitespace-nowrap"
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
                <ShieldCheck className="h-4 w-4 text-cyan-400" />
                <span className="font-semibold text-slate-100">
                  Scan {lastScanReport.id} completed on {lastScanReport.targetName}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Posture Score: {lastScanReport.score}/100</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-red-400">
                  {lastScanReport.counts.critical} Critical
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-amber-400">
                  {lastScanReport.counts.high} High
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-cyan-400">
                  {lastScanReport.counts.medium} Medium
                </span>
              </div>
              <span className="font-mono tabular-nums text-slate-500">
                {formatShortDateTime(lastScanReport.scannedAt)}
              </span>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: Findings & Remediation Register */}
      {activeTab === 'queue' && (
        <section
          aria-label="Vulnerability findings ledger"
          className="rounded-xl border border-slate-800 bg-[#0E131B]"
        >
          <div className="flex flex-col gap-3 border-b border-slate-800/80 px-5 py-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                {km ? 'បញ្ជីភាពងាយរងគ្រោះ & ដំណោះស្រាយ' : 'Findings & Remediation Register'}
              </h3>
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
                  className="rounded-lg border border-slate-700 bg-[#090C12] py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="inline-flex rounded-lg border border-slate-800 bg-[#090C12] p-0.5">
                {(['all', 'critical', 'high', 'medium', 'low'] as const).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setSeverityFilter(sev)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                      severityFilter === sev
                        ? 'bg-[#172130] text-cyan-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {sev}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="divide-y divide-slate-800/70">
            {filteredFindings.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-slate-400">
                {vulnerabilities.length === 0
                  ? km
                    ? 'មិនទាន់មានទិន្នន័យភាពងាយរងគ្រោះទេ — នាំចូល CVE ពី CISA KEV ឬ OSV.dev ដើម្បីចាប់ផ្តើម។'
                    : 'No vulnerability findings yet — import a CISA KEV advisory, run an OSV.dev CVE check, or analyze a manifest.'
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
                              <span className="font-mono text-cyan-400">{finding.cve}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{finding.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-slate-300">{finding.assetName}</span>
                        </div>

                        <h4 className="font-display text-sm font-semibold text-slate-100">
                          {finding.title}
                        </h4>

                        <p className="font-mono text-xs text-slate-400">{finding.evidence}</p>
                        <p className="text-xs leading-relaxed text-slate-300">
                          <span className="font-medium text-slate-200">Remediation: </span>
                          {finding.remediation}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleFindingStatus(finding.id)}
                          aria-label={
                            isRemediated
                              ? `Reopen finding ${finding.title}`
                              : `Mark finding ${finding.title} as remediated`
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                            isRemediated
                              ? 'border-emerald-700/60 bg-emerald-950/30 text-emerald-300 hover:bg-emerald-950/50'
                              : 'border-slate-700 bg-[#090C12] text-slate-200 hover:bg-slate-800'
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
      )}
    </div>
  );
}
