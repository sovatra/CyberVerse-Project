import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  Globe,
  Loader2,
  Lock,
  Newspaper,
  Radar,
  RefreshCw,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  AI_THREAT_FRAMEWORKS,
  TRACKED_AI_CRAWLERS,
  analyzeLogsForAiAgents,
  analyzePromptInjection,
  buildHardeningBlueprints,
  type AegisExposureScanResult,
  type AegisGrade,
  type AegisSeverity,
} from '../lib/aegisZeroEngine';
import { downloadTextFile } from '../lib/incidentResponse';
import type { UnifiedScanEntry } from '../lib/realWorkspace';
import type { LiveThreatIntelPayload } from '../lib/threatIntelLive';
import type { Language } from '../lib/types';
import { WorkspaceSectionHeader, type WorkspaceTabItem } from './WorkspaceSectionHeader';

type AegisTab = 'scanner' | 'logs' | 'prompt' | 'blueprints';

interface AegisZeroViewProps {
  lang: Language;
  onRecordScan?: (entry: UnifiedScanEntry) => void;
  liveIntel?: LiveThreatIntelPayload | null;
  liveIntelLoading?: boolean;
  onRefreshLiveIntel?: () => void;
}

function gradeBadgeClasses(grade: AegisGrade): string {
  switch (grade) {
    case 'A+':
    case 'A':
      return 'border-emerald-500/45 bg-emerald-950/30 text-emerald-300';
    case 'B':
      return 'border-sky-500/45 bg-sky-950/30 text-sky-300';
    case 'C':
      return 'border-amber-500/45 bg-amber-950/30 text-amber-300';
    case 'D':
    case 'F':
      return 'border-red-500/45 bg-red-950/30 text-red-300';
  }
}

function severityClasses(sev: AegisSeverity | 'safe' | 'clean'): string {
  switch (sev) {
    case 'critical':
      return 'border-red-500/40 bg-red-950/30 text-red-300';
    case 'high':
      return 'border-amber-500/40 bg-amber-950/30 text-amber-300';
    case 'medium':
      return 'border-amber-500/35 bg-amber-950/20 text-amber-300';
    case 'low':
      return 'border-sky-500/40 bg-sky-950/30 text-sky-300';
    case 'info':
      return 'border-slate-700 bg-[#090C12] text-slate-300';
    case 'safe':
    case 'clean':
      return 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300';
  }
}

function ScoreRing({ score, grade }: { score: number; grade: AegisGrade }) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference * (1 - clamped / 100);
  const strokeColor =
    clamped >= 82 ? '#34d399' : clamped >= 70 ? '#38bdf8' : clamped >= 55 ? '#fbbf24' : '#fb7185';

  return (
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.55s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-2xl font-bold tabular-nums text-slate-50">{clamped}</span>
        <span className={`mt-0.5 rounded border px-1.5 py-0 font-mono text-[10px] font-bold ${gradeBadgeClasses(grade)}`}>
          {grade}
        </span>
      </div>
    </div>
  );
}

export function AegisZeroView({
  lang,
  onRecordScan,
  liveIntel = null,
  liveIntelLoading = false,
  onRefreshLiveIntel,
}: AegisZeroViewProps) {
  const isKm = lang === 'km';
  const [activeTab, setActiveTab] = useState<AegisTab>('scanner');

  // Scanner state
  const [domainInput, setDomainInput] = useState('');
  const [authorizedScope, setAuthorizedScope] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<AegisExposureScanResult | null>(null);

  // Log detector state
  const [logInput, setLogInput] = useState('');
  const logFileRef = useRef<HTMLInputElement | null>(null);

  // Prompt injection guard state
  const [promptInput, setPromptInput] = useState('');

  // Hardening blueprints state
  const [blueprintDomain, setBlueprintDomain] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const logResult = useMemo(
    () => (logInput.trim() ? analyzeLogsForAiAgents(logInput) : null),
    [logInput]
  );

  const promptResult = useMemo(
    () => (promptInput.trim() ? analyzePromptInjection(promptInput) : null),
    [promptInput]
  );

  const blueprints = useMemo(
    () => buildHardeningBlueprints(blueprintDomain || scanResult?.domain || 'yourdomain.com'),
    [blueprintDomain, scanResult?.domain]
  );

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleRunScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorizedScope) {
      setScanError(
        isKm
          ? 'សូមធីកបញ្ជាក់ថាអ្នកជាម្ចាស់ ឬមានការអនុញ្ញាតជាលាយលក្ខណ៍អក្សរដើម្បីស្កេន domain នេះ។'
          : 'Confirm you own or have written authorization to audit this domain.'
      );
      return;
    }
    const cleaned = domainInput.trim();
    if (!cleaned) {
      setScanError(
        isKm
          ? 'សូមបញ្ចូលឈ្មោះ domain ឬ website របស់អ្នក (ឧ. example.com)។'
          : 'Enter a public domain or website hostname (e.g. example.com).'
      );
      return;
    }

    setScanning(true);
    setScanError(null);

    try {
      const resp = await fetch('/api/aegis/scan-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: cleaned }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setScanError(data?.error || (isKm ? 'មិនអាចស្កេន website នេះបានទេ។' : 'Could not complete scan.'));
        setScanning(false);
        return;
      }

      const result = data as AegisExposureScanResult;
      setScanResult(result);
      if (!blueprintDomain) setBlueprintDomain(result.domain);

      const exposedCount = result.pathProbes.filter((p) => p.exposed).length;
      const issueCount =
        exposedCount +
        result.fingerprintLeaks.length +
        result.headerChecks.filter((h) => h.status === 'fail').length;
      onRecordScan?.({
        id: `aegis-${Date.now()}`,
        kind: 'aegis',
        target: result.domain,
        score: result.score,
        summary: `AEGIS ZERO ${result.grade} (${result.score}/100) · ${exposedCount} exposed paths · ${result.wafDetected || 'No WAF detected'}`,
        severity:
          result.score < 55 || exposedCount > 0
            ? 'critical'
            : result.score < 75
              ? 'high'
              : result.score < 85
                ? 'medium'
                : 'info',
        findingsCount: issueCount,
        createdAt: new Date().toISOString(),
      });
    } catch {
      setScanError(
        isKm
          ? 'មិនអាចភ្ជាប់ទៅកាន់ AEGIS ZERO Scanner API បានទេ។'
          : 'Failed to reach the AEGIS ZERO Scanner API.'
      );
    } finally {
      setScanning(false);
    }
  };

  const handleLogFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) return;
    const text = await file.text();
    setLogInput(text.slice(0, 250_000));
    e.target.value = '';
  };

  const tabs: WorkspaceTabItem<AegisTab>[] = [
    {
      id: 'scanner',
      label: isKm ? 'ស្កេន Website / API' : 'Live Website / API Scan',
      icon: Radar,
    },
    {
      id: 'logs',
      label: isKm ? 'ចាប់ AI Bot ក្នុង Logs' : 'AI-Agent Log Detector',
      icon: Bot,
    },
    {
      id: 'prompt',
      label: isKm ? 'ការពារ Prompt Injection' : 'Prompt-Injection Guard',
      icon: ShieldAlert,
    },
    {
      id: 'blueprints',
      label: isKm ? 'វិធានការពារ & ចំណេះដឹង' : 'Hardening & Threat Intel',
      icon: FileCode2,
      count: (liveIntel?.news.length ?? 0) + AI_THREAT_FRAMEWORKS.length,
    },
  ];

  return (
    <div className="space-y-6">
      <WorkspaceSectionHeader
        kicker={isKm ? '០១ · AEGIS ZERO · ការពារប្រឆាំង AI' : '01 · COMMAND · ANTI-AI DEFENSE'}
        title={
          isKm
            ? 'AEGIS ZERO — ប្រព័ន្ធការពារ Website, API & ឧបករណ៍ពី AI Hack ស្វ័យប្រវត្តិ'
            : 'AEGIS ZERO Autonomous Defense Workbench'
        }
        subtitle={
          isKm
            ? 'ស្កេនចំណុចខ្សោយ website/API ផ្ទាល់ (read-only), ចាប់ AI agent ក្នុង server logs, សម្អាត prompt injection និងបង្កើតច្បាប់បិទសម្រាប់ Cloudflare, Nginx, Linux, macOS និង Windows។'
            : 'Live surface exposure audits, client-side AI-bot log detection, prompt-injection sanitization, and copy-ready WAF/OS hardening blueprints tracked against CISA KEV advisories.'
        }
        icon={ShieldCheck}
        stats={[
          {
            label: isKm ? 'ពិន្ទុការពារ' : 'defense score',
            value: scanResult ? `${scanResult.score}/100` : 'Ready',
            tone: scanResult && scanResult.score >= 80 ? 'emerald' : 'cyan',
          },
          {
            label: isKm ? 'AI frameworks តាមដាន' : 'AI frameworks tracked',
            value: AI_THREAT_FRAMEWORKS.length,
            tone: 'neutral',
          },
          {
            label: isKm ? 'CISA KEV សកម្ម' : 'live CISA KEV',
            value: liveIntel ? liveIntel.kevTotalCount.toLocaleString() : 'Syncing',
            tone: 'amber',
          },
          {
            label: isKm ? 'ព័ត៌មានសន្តិសុខ' : 'security bulletins',
            value: liveIntel?.news.length ?? 0,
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
              <span>{isKm ? 'ធ្វើបច្ចុប្បន្នភាព Intel' : 'Refresh Live Intel'}</span>
            </button>
          )
        }
        tabs={tabs}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      {/* TAB 1: Live Website / API AI-Exposure Scanner */}
      {activeTab === 'scanner' && (
        <div className="space-y-5">
          <form onSubmit={handleRunScan} className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
            <div className="flex items-start gap-2.5 border-b border-slate-800/80 pb-4">
              <ScanSearch className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <div className="min-w-0">
                <h3 className="font-display text-base font-semibold text-slate-100">
                  {isKm ? 'ស្កេន Website / API ផ្ទាល់ប្រឆាំងការវាយប្រហារដោយ AI' : 'Live Website & API AI-Exposure Audit'}
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  {isKm
                    ? 'ពិនិត្យ HTTPS/TLS, Security Headers, ការបែកធ្លាយ Server Version, WAF, robots.txt សម្រាប់ AI crawlers និង 8 ច្រករសើប (/.env, /.git/config, /openapi.json, /swagger.json, /graphql...) ដោយសុវត្ថិភាព read-only។'
                    : 'Read-only live audit verifying HTTPS/TLS, security headers, server fingerprint leaks, WAF presence, robots.txt AI crawler blocks, and 8 sensitive paths commonly targeted by autonomous AI scanners.'}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Globe className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={domainInput}
                  onChange={(e) => setDomainInput(e.target.value)}
                  placeholder={isKm ? 'បញ្ចូល domain របស់អ្នក ឧ. example.com' : 'Enter your public domain (e.g. example.com)'}
                  className="w-full rounded-lg border border-slate-700 bg-[#090C12] py-2.5 pl-10 pr-4 font-mono text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
                  disabled={scanning}
                />
              </div>
              <button
                type="submit"
                disabled={scanning || !authorizedScope}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-55"
              >
                {scanning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {isKm ? 'កំពុងស្កេន...' : 'Scanning...'}
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    {isKm ? 'ស្កេនការពារឥឡូវនេះ' : 'Run Defense Scan'}
                  </>
                )}
              </button>
            </div>

            <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={authorizedScope}
                onChange={(e) => {
                  setAuthorizedScope(e.target.checked);
                  if (scanError) setScanError(null);
                }}
                className="h-3.5 w-3.5 rounded border-slate-600 bg-[#090C12] accent-emerald-500"
              />
              <span>
                {isKm
                  ? 'ខ្ញុំជាម្ចាស់ ឬមានការអនុញ្ញាតជាលាយលក្ខណ៍អក្សរដើម្បីត្រួតពិនិត្យ Domain នេះ'
                  : 'I confirm I own or have written permission to run a read-only audit on this domain'}
              </span>
            </label>

            {scanError && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-950/30 px-3.5 py-2.5 text-xs text-red-200">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <span>{scanError}</span>
              </div>
            )}
          </form>

          {scanResult && (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
                <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                  <div className="flex items-center gap-4">
                    <ScoreRing score={scanResult.score} grade={scanResult.grade} />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-mono text-base font-bold text-slate-100">
                          {scanResult.domain}
                        </span>
                        <span className="rounded border border-slate-700 bg-[#090C12] px-2 py-0.5 font-mono text-[11px] text-slate-300">
                          {scanResult.resolvedIp}
                        </span>
                      </div>
                      <p className="font-mono text-xs text-slate-400">
                        HTTPS {scanResult.statusCode ?? '—'} · {scanResult.tlsProtocol || (isKm ? 'គ្មាន TLS' : 'No TLS')} ·{' '}
                        {scanResult.tlsValid ? (isKm ? 'វិញ្ញាបនបត្រត្រឹមត្រូវ' : 'Valid Cert') : (isKm ? 'វិញ្ញាបនបត្រមានបញ្ហា' : 'Untrusted Cert')} ·{' '}
                        {scanResult.latencyMs} ms
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1 font-mono text-[11px]">
                        <span
                          className={`rounded border px-2 py-0.5 font-medium ${
                            scanResult.wafDetected
                              ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                              : 'border-amber-500/40 bg-amber-950/30 text-amber-300'
                          }`}
                        >
                          WAF: {scanResult.wafDetected || (isKm ? 'រកមិនឃើញ' : 'Not detected')}
                        </span>
                        <span
                          className={`rounded border px-2 py-0.5 font-medium ${
                            scanResult.rateLimitDetected
                              ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                              : 'border-slate-700 bg-[#090C12] text-slate-300'
                          }`}
                        >
                          Rate Limit: {scanResult.rateLimitDetected ? (isKm ? 'មានសញ្ញា' : 'Active') : (isKm ? 'មិនបង្ហាញ' : 'Hidden / Unknown')}
                        </span>
                        <span
                          className={`rounded border px-2 py-0.5 font-medium ${
                            scanResult.fingerprintLeaks.length === 0
                              ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                              : 'border-amber-500/40 bg-amber-950/30 text-amber-300'
                          }`}
                        >
                          {isKm ? 'បែកធ្លាយ Version' : 'Stack Leaks'}: {scanResult.fingerprintLeaks.length}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        `aegis-zero-${scanResult.domain}-${new Date().toISOString().slice(0, 10)}.json`,
                        JSON.stringify(scanResult, null, 2),
                        'application/json'
                      )
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#090C12] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5 text-cyan-400" />
                    {isKm ? 'ទាញយករបាយការណ៍ JSON' : 'Export JSON Report'}
                  </button>
                </div>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
                  <h4 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold text-slate-100">
                    <Lock className="h-4 w-4 shrink-0 text-emerald-400" />
                    {isKm ? 'ពិនិត្យច្រករសើប 8 កន្លែង (Sensitive Paths)' : '8 Fixed Sensitive Path Probes'}
                  </h4>
                  <div className="divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-[#090C12]">
                    {scanResult.pathProbes.map((probe) => (
                      <div
                        key={probe.path}
                        className={`flex items-start justify-between gap-3 px-3.5 py-2.5 text-xs ${
                          probe.exposed ? 'bg-red-950/30' : ''
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-mono font-semibold text-slate-100">{probe.path}</div>
                          <div className="mt-0.5 text-[11px] text-slate-400">{probe.note}</div>
                        </div>
                        <span
                          className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            probe.exposed
                              ? 'border-red-500/50 bg-red-950/40 text-red-300'
                              : 'border-emerald-500/35 bg-emerald-950/30 text-emerald-300'
                          }`}
                        >
                          {probe.exposed ? (isKm ? 'បើកចំហ' : 'EXPOSED') : probe.statusCode ?? '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
                  <h4 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold text-slate-100">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-cyan-400" />
                    {isKm ? 'Security Headers & AI Crawler Matrix' : 'Security Headers & AI Bot Rules'}
                  </h4>
                  <div className="divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-[#090C12]">
                    {scanResult.headerChecks.map((hc) => (
                      <div
                        key={hc.name}
                        className="flex items-center justify-between gap-2 px-3.5 py-2 text-xs"
                      >
                        <span className="min-w-0 truncate font-mono font-medium text-slate-200">{hc.name}</span>
                        <span
                          className={`shrink-0 font-mono text-[10px] font-bold uppercase ${
                            hc.status === 'pass'
                              ? 'text-emerald-400'
                              : hc.status === 'warn'
                                ? 'text-amber-400'
                                : 'text-red-400'
                          }`}
                        >
                          {hc.status}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 rounded-lg border border-slate-800 bg-[#090C12] p-3">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">robots.txt · AI Crawlers</span>
                      <span className="font-mono text-[11px] tabular-nums text-slate-400">
                        {scanResult.robots.blockedCrawlers.length}/{TRACKED_AI_CRAWLERS.length}{' '}
                        {isKm ? 'បានបិទ' : 'blocked'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {TRACKED_AI_CRAWLERS.map((bot) => {
                        const blocked = scanResult.robots.blockedCrawlers.includes(bot);
                        return (
                          <span
                            key={bot}
                            className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                              blocked
                                ? 'border-emerald-500/35 bg-emerald-950/30 text-emerald-300'
                                : 'border-slate-700 bg-[#0E131B] text-slate-400'
                            }`}
                          >
                            {blocked ? 'BLOCK ' : 'OPEN '}
                            {bot}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {scanResult.remediations.length > 0 && (
                <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
                  <h4 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold text-slate-100">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                    {isKm ? 'វិធានការកែលម្អតាមអាទិភាព' : 'Prioritized Defensive Remediations'}
                  </h4>
                  <div className="grid gap-3 md:grid-cols-2">
                    {scanResult.remediations.map((rem, idx) => (
                      <div key={idx} className="rounded-lg border border-slate-800 bg-[#090C12] p-3.5">
                        <div className="flex items-center gap-2">
                          <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${severityClasses(rem.priority)}`}>
                            {rem.priority}
                          </span>
                          <span className="text-xs font-semibold text-slate-100">{rem.title}</span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{rem.action}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Private AI-Agent & Bot Log Detector */}
      {activeTab === 'logs' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
            <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-2.5">
                <Bot className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-100">
                    {isKm ? 'រក AI Hack Bot ក្នុង Server / Firewall Logs (ឯកជន 100% ក្នុង Browser)' : 'AI-Agent & Autonomous Scanner Log Detector'}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {isKm
                      ? 'បិទភ្ជាប់ ឬបង្ហោះ Nginx, Apache, Cloudflare ឬ API logs — វិភាគភ្លាមៗនៅលើម៉ាស៊ីនអ្នកផ្ទាល់ គ្មានការផ្ញើ log ទៅក្រៅឡើយ។'
                      : 'Runs 100% locally inside your browser. Paste or upload Nginx, Apache, Cloudflare, or API access logs to catch ARTEX, CyberStrikeAI, HexStrike, scanners, exploit probes, and burst IPs.'}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 gap-2">
                <input
                  ref={logFileRef}
                  type="file"
                  accept=".log,.txt,.csv,.json"
                  onChange={handleLogFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <Upload className="h-3.5 w-3.5 text-cyan-400" />
                  {isKm ? 'បង្ហោះ .log' : 'Upload Log'}
                </button>
                {logInput && (
                  <button
                    type="button"
                    onClick={() => setLogInput('')}
                    className="rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-xs text-slate-300 hover:text-slate-100"
                  >
                    {isKm ? 'សម្អាត' : 'Clear'}
                  </button>
                )}
              </div>
            </div>

            <textarea
              value={logInput}
              onChange={(e) => setLogInput(e.target.value)}
              rows={7}
              placeholder={
                isKm
                  ? 'បិទភ្ជាប់ log lines នៅទីនេះ...\nឧទាហរណ៍ទម្រង់:\n203.0.113.10 - - [24/Dec/2026:12:00:00 +0700] "GET /.env HTTP/1.1" 404 162 "-" "ARTEX-agent/1.0"'
                  : 'Paste server access logs here...\nExample format:\n203.0.113.10 - - [24/Dec/2026:12:00:00 +0000] "GET /.env HTTP/1.1" 404 162 "-" "User-Agent"'
              }
              className="mt-4 w-full rounded-lg border border-slate-700 bg-[#090C12] p-3.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
            />
          </div>

          {logResult && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-3.5">
                  <div className="text-[11px] text-slate-400">{isKm ? 'កម្រិតហានិភ័យ' : 'Risk Score'}</div>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="font-mono text-xl font-bold tabular-nums text-slate-100">{logResult.riskScore}</span>
                    <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${severityClasses(logResult.riskLevel)}`}>
                      {logResult.riskLevel}
                    </span>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-3.5">
                  <div className="text-[11px] text-slate-400">{isKm ? 'AI Frameworks' : 'AI Frameworks'}</div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-red-400">{logResult.aiFrameworkHits}</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-3.5">
                  <div className="text-[11px] text-slate-400">{isKm ? 'Exploit Probes' : 'Exploit Probes'}</div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-400">{logResult.exploitProbeHits}</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-3.5">
                  <div className="text-[11px] text-slate-400">{isKm ? 'Scanners' : 'Scanners'}</div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-300">{logResult.scannerHits}</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-3.5">
                  <div className="text-[11px] text-slate-400">{isKm ? 'AI Crawlers' : 'AI Crawlers'}</div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-cyan-400">{logResult.aiCrawlerHits}</div>
                </div>
              </div>

              {logResult.findings.length > 0 ? (
                <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
                  <h4 className="mb-3 font-display text-sm font-semibold text-slate-100">
                    {isKm ? `សញ្ញាគួរឱ្យសង្ស័យ (${logResult.findings.length})` : `Detected Indicators (${logResult.findings.length})`}
                  </h4>
                  <div className="max-h-72 divide-y divide-slate-800/70 overflow-y-auto rounded-lg border border-slate-800 bg-[#090C12]">
                    {logResult.findings.slice(0, 40).map((f, idx) => (
                      <div key={idx} className="p-3 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${severityClasses(f.severity)}`}>
                            {f.severity}
                          </span>
                          <span className="font-semibold text-slate-100">{f.indicator}</span>
                          {f.ip && <span className="font-mono text-[11px] text-cyan-400">{f.ip}</span>}
                          {f.lineNumber > 0 && (
                            <span className="font-mono text-[10px] text-slate-500">line {f.lineNumber}</span>
                          )}
                        </div>
                        <p className="mt-1 break-all font-mono text-[11px] text-slate-400">{f.excerpt}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-500/35 bg-[#0E131B] p-5 text-center text-sm text-emerald-400">
                  <CheckCircle2 className="mx-auto mb-2 h-6 w-6" />
                  {isKm ? 'រកមិនឃើញសញ្ញា AI Hack ឬ Exploit Probes ក្នុង logs នេះទេ។' : 'No known AI hacking frameworks, exploit probes, or abusive burst patterns found.'}
                </div>
              )}

              <div className="grid gap-4 lg:grid-cols-3">
                {[
                  { id: 'cf-log', title: 'Cloudflare WAF Rule', content: logResult.cloudflareWafRule },
                  { id: 'nginx-log', title: 'Nginx Deny Rules', content: logResult.nginxDenyConfig },
                  { id: 'ufw-log', title: 'Linux UFW Blocklist', content: logResult.linuxUfwCommands },
                ].map((block) => (
                  <div key={block.id} className="rounded-xl border border-slate-800 bg-[#0E131B] p-4">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-slate-100">{block.title}</h4>
                      <button
                        type="button"
                        onClick={() => copyText(block.id, block.content)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#090C12] px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                      >
                        {copiedId === block.id ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                        {copiedId === block.id ? (isKm ? 'បានចម្លង' : 'Copied') : (isKm ? 'ចម្លង' : 'Copy')}
                      </button>
                    </div>
                    <pre className="max-h-44 overflow-auto rounded-lg border border-slate-800 bg-[#090C12] p-3 font-mono text-[11px] text-emerald-300">
                      {block.content}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Prompt-Injection & AI App Guard */}
      {activeTab === 'prompt' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
            <div className="flex items-start gap-2.5 border-b border-slate-800/80 pb-4">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <div>
                <h3 className="font-display text-base font-semibold text-slate-100">
                  {isKm ? 'ការពារ Prompt Injection & អក្សរលាក់កំបាំង (Zero-Width)' : 'Prompt-Injection & Hidden Payload Guard'}
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  {isKm
                    ? 'ពិនិត្យអត្ថបទ អ៊ីមែល ឯកសារ ឬ user input មុនដាក់ចូលក្នុង AI app ឬ website — ចាប់ការបញ្ជាបន្លំ, លួច API/system prompt, និងលុបតួអក្សរ Unicode លាក់ខ្លួន។'
                    : 'Inspect untrusted text, emails, documents, or app inputs before feeding them into AI tools. Detects instruction overrides, secret extraction, tool hijacking, exfil links, and strips invisible Unicode smuggling characters.'}
                </p>
              </div>
            </div>

            <textarea
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              rows={6}
              placeholder={
                isKm
                  ? 'បិទភ្ជាប់អត្ថបទ ឬ input ដែលសង្ស័យនៅទីនេះ...'
                  : 'Paste untrusted text, email content, or user input to inspect & sanitize...'
              }
              className="mt-4 w-full rounded-lg border border-slate-700 bg-[#090C12] p-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
            />
          </div>

          {promptResult && (
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-semibold text-slate-100">
                    {isKm ? 'លទ្ធផលវិភាគហានិភ័យ' : 'Injection Analysis'}
                  </h4>
                  <span className={`rounded border px-2 py-0.5 font-mono text-xs font-bold uppercase ${severityClasses(promptResult.severity)}`}>
                    {promptResult.severity} · {promptResult.riskScore}/100
                  </span>
                </div>

                {promptResult.findings.length === 0 ? (
                  <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/30 p-4 text-xs text-emerald-300">
                    <CheckCircle2 className="mb-1.5 h-5 w-5" />
                    {isKm
                      ? 'រកមិនឃើញលំនាំ Prompt Injection ឬតួអក្សរលាក់កំបាំងទេ។'
                      : 'No prompt-injection patterns or hidden Unicode control characters detected.'}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-[#090C12]">
                    {promptResult.findings.map((f) => (
                      <div key={f.id} className="p-3 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${severityClasses(f.severity)}`}>
                            {f.severity}
                          </span>
                          <span className="font-semibold text-slate-100">{f.label}</span>
                        </div>
                        <p className="mt-1 font-mono text-[11px] text-amber-300">{f.excerpt}</p>
                        <p className="mt-1 text-[11px] text-slate-400">{f.recommendation}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h4 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-100">
                    <FileText className="h-4 w-4 text-cyan-400" />
                    {isKm ? 'អត្ថបទដែលបានសម្អាត' : 'Sanitized Clean Text'}
                  </h4>
                  <button
                    type="button"
                    onClick={() => copyText('sanitized-prompt', promptResult.sanitizedText)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800"
                  >
                    {copiedId === 'sanitized-prompt' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedId === 'sanitized-prompt' ? (isKm ? 'បានចម្លង' : 'Copied') : (isKm ? 'ចម្លង' : 'Copy')}
                  </button>
                </div>
                <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg border border-slate-800 bg-[#090C12] p-3.5 font-sans text-xs leading-relaxed text-slate-200">
                  {promptResult.sanitizedText}
                </pre>
                <p className="mt-2 font-mono text-[11px] text-slate-400">
                  {isKm
                    ? `បានលុបតួអក្សរ Unicode លាក់ខ្លួនចំនួន ${promptResult.hiddenCharCount} តួ។`
                    : `Stripped ${promptResult.hiddenCharCount} invisible Unicode / bidirectional control character(s).`}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Hardening Blueprints, Live Bulletins & AI Threat Intel */}
      {activeTab === 'blueprints' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <Terminal className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-100">
                    {isKm ? 'កូដ និង Script ការពារ Website & Device គ្រប់ប្រព័ន្ធ' : 'Ready-to-Deploy Hardening Blueprints'}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {isKm
                      ? 'បង្កើត robots.txt, Nginx, Cloudflare WAF, និង Script ពិនិត្យសុវត្ថិភាពសម្រាប់ Linux (Fedora/Ubuntu/Arch), macOS និង Windows។'
                      : 'Copy or download safe hardening configs for websites, APIs, Linux, macOS, and Windows devices.'}
                  </p>
                </div>
              </div>
              <input
                type="text"
                value={blueprintDomain}
                onChange={(e) => setBlueprintDomain(e.target.value)}
                placeholder={scanResult?.domain || 'yourdomain.com'}
                className="w-full rounded-lg border border-slate-700 bg-[#090C12] px-3.5 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none sm:w-64"
              />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {blueprints.map((bp) => (
              <div key={bp.id} className="rounded-xl border border-slate-800 bg-[#0E131B] p-4">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <h4 className="min-w-0 truncate font-display text-sm font-semibold text-slate-100">{bp.title}</h4>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => copyText(bp.id, bp.content)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                    >
                      {copiedId === bp.id ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                      {copiedId === bp.id ? (isKm ? 'បានចម្លង' : 'Copied') : (isKm ? 'ចម្លង' : 'Copy')}
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadTextFile(bp.filename, bp.content, 'text/plain')}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#090C12] px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                      title={bp.filename}
                    >
                      <Download className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <pre className="max-h-56 overflow-auto rounded-lg border border-slate-800 bg-[#090C12] p-3 font-mono text-[11px] leading-relaxed text-emerald-300">
                  {bp.content}
                </pre>
              </div>
            ))}
          </div>

          {/* Live Threat Bulletins & KEV Feed */}
          {liveIntel && (liveIntel.news.length > 0 || liveIntel.cisaKev.length > 0) && (
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
                <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                  <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-100">
                    <Newspaper className="h-4 w-4 text-cyan-400" />
                    <span>{isKm ? 'ព័ត៌មាន & ការព្រមានសន្តិសុខផ្ទាល់' : 'Live Cybersecurity Bulletins'}</span>
                  </h3>
                  <span className="font-mono text-[11px] text-slate-400">
                    {liveIntel.news.length} {isKm ? 'អត្ថបទ' : 'items'}
                  </span>
                </div>
                <div className="divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-[#090C12]">
                  {liveIntel.news.slice(0, 6).map((item) => (
                    <a
                      key={item.id}
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block px-3.5 py-2.5 transition-colors hover:bg-slate-800/35"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-slate-400">
                        <span className="font-semibold uppercase text-cyan-400">{item.source}</span>
                        <span>{item.publishedAt.slice(0, 10)}</span>
                      </div>
                      <p className="mt-1 flex items-start justify-between gap-2 text-xs font-medium text-slate-100">
                        <span className="line-clamp-2">{item.title}</span>
                        <ExternalLink className="mt-0.5 h-3 w-3 shrink-0 text-slate-500" />
                      </p>
                    </a>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
                <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                  <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-100">
                    <ShieldAlert className="h-4 w-4 text-amber-400" />
                    <span>{isKm ? 'ចំណុចខ្សោយ CISA KEV ថ្មីៗ' : 'Priority CISA KEV Advisories'}</span>
                  </h3>
                  <span className="font-mono text-[11px] tabular-nums text-amber-300">
                    {liveIntel.kevTotalCount.toLocaleString()} KEV
                  </span>
                </div>
                <div className="divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-[#090C12]">
                  {liveIntel.cisaKev.slice(0, 6).map((kev) => (
                    <div key={kev.cveID} className="px-3.5 py-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                        <span className="font-semibold text-cyan-400">{kev.cveID}</span>
                        <span className="text-slate-400">
                          {kev.vendorProject} · {kev.product}
                        </span>
                      </div>
                      <p className="mt-1 font-medium text-slate-200">{kev.vulnerabilityName}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">{kev.requiredAction}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tracked Autonomous AI Hacking Frameworks */}
          <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
            <h3 className="mb-4 flex items-center gap-2 font-display text-base font-semibold text-slate-100">
              <Radar className="h-5 w-5 shrink-0 text-red-400" />
              {isKm
                ? 'បញ្ជី AI Hacking Frameworks ដែល AEGIS ZERO កំពុងតាមដាន'
                : 'Autonomous AI Threat Frameworks Tracked by AEGIS ZERO'}
            </h3>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {AI_THREAT_FRAMEWORKS.map((fw) => (
                <div key={fw.id} className="rounded-lg border border-slate-800 bg-[#090C12] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-slate-100">{fw.name}</span>
                    <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${severityClasses(fw.riskLevel)}`}>
                      {fw.riskLevel}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-cyan-400">{fw.category}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{fw.origin}</p>
                  <ul className="mt-2.5 space-y-1 border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-300">
                    {fw.capabilities.map((cap, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span aria-hidden="true" className="font-mono text-emerald-400">-</span>
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
