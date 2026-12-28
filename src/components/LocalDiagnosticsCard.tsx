import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  HardDrive,
  Loader2,
  Lock,
  Play,
  ServerCog,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  LOCAL_READONLY_CHECKS,
  type DiskUsageSummary,
} from '../lib/linuxDistroTools';
import type { LocalListeningPort } from '../lib/liveToolsParsers';
import type { Language } from '../lib/types';

interface LocalDiagnosticsResult {
  localOnly: boolean;
  platform: string;
  distroFamily?: string;
  distroName?: string;
  packageManager?: string;
  kernel?: string;
  arch?: string;
  initSystem?: string;
  hostname: string;
  firewallStatus: string;
  macStatus?: string;
  uptimeHours?: number;
  loadAvg?: number[];
  memorySummary?: { totalGb: number; freeGb: number; usedPercent: number };
  diskSummary?: DiskUsageSummary | null;
  failedServices?: string[];
  loggedUsers?: string[];
  dnsServers: string[];
  listeningPorts: LocalListeningPort[];
  availableChecks?: string[];
  checkedAt: string;
}

interface LocalCheckRunResult {
  checkId: string;
  commandLabel: string;
  platform: string;
  ok: boolean;
  output: string;
  durationMs: number;
  checkedAt: string;
}

interface LocalDiagnosticsCardProps {
  lang?: Language;
}

type ErrorKind = 'none' | 'local-only' | 'outdated' | 'offline';

export function LocalDiagnosticsCard({ lang = 'en' }: LocalDiagnosticsCardProps) {
  const km = lang === 'km';
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorKind, setErrorKind] = useState<ErrorKind>('none');
  const [data, setData] = useState<LocalDiagnosticsResult | null>(null);

  const [runningCheckId, setRunningCheckId] = useState<string | null>(null);
  const [checkResult, setCheckResult] = useState<LocalCheckRunResult | null>(null);
  const [checkError, setCheckError] = useState('');
  const [copiedOutput, setCopiedOutput] = useState(false);

  const handleRun = async () => {
    if (!consent) return;
    setLoading(true);
    setError('');
    setErrorKind('none');
    try {
      const res = await fetch('/api/local/diagnostics', { cache: 'no-store' });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setErrorKind('outdated');
        setError(
          km
            ? 'Server ក្នុងម៉ាស៊ីននេះមិនទាន់មាន /api/local/diagnostics ទេ (ឬកំពុងរត់ vite preview)។ សូមទាញកូដថ្មីពី GitHub រួចដំណើរការ: pkill -f "tsx server.ts"; ~/.local/bin/cyberverse'
            : 'The server returned HTML instead of JSON. Your local install may be outdated or running `vite preview` instead of `tsx server.ts`. Pull the latest code from GitHub and restart: pkill -f "tsx server.ts"; ~/.local/bin/cyberverse'
        );
        return;
      }
      const json = (await res.json()) as LocalDiagnosticsResult & {
        error?: string;
        apiMissing?: boolean;
      };
      if (!res.ok) {
        if (json.localOnly) {
          setErrorKind('local-only');
        } else if (json.apiMissing || res.status === 404) {
          setErrorKind('outdated');
        } else {
          setErrorKind('offline');
        }
        setError(json.error || `Diagnostic failed (HTTP ${res.status}).`);
        return;
      }
      setData(json);
    } catch {
      setErrorKind('offline');
      setError(
        km
          ? 'មិនអាចភ្ជាប់ទៅ Local Diagnostics API បានទេ។ ពិនិត្យថាអ្នកកំពុងបើក http://127.0.0.1:3000 ហើយ Server កំពុងដំណើរការ (~/.local/bin/cyberverse)។'
          : 'Could not reach http://127.0.0.1:3000/api/local/diagnostics. Make sure your local CyberVerse backend is running (`~/.local/bin/cyberverse` or `npm run dev`).'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRunSingleCheck = async (checkId: string) => {
    if (!consent || runningCheckId) return;
    setRunningCheckId(checkId);
    setCheckError('');
    try {
      const res = await fetch('/api/local/run-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkId }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setCheckError(
          km
            ? 'Server ចាស់មិនទាន់គាំទ្រ /api/local/run-check ទេ។ សូម Update ពី GitHub និង Restart។'
            : 'Local server does not expose /api/local/run-check yet. Update from GitHub and restart.'
        );
        return;
      }
      const json = (await res.json()) as LocalCheckRunResult & { error?: string };
      if (!res.ok) {
        setCheckError(json.error || `Check failed (HTTP ${res.status}).`);
        return;
      }
      setCheckResult(json);
    } catch {
      setCheckError(
        km ? 'បរាជ័យក្នុងការភ្ជាប់ទៅម៉ាស៊ីនផ្ទាល់។' : 'Failed to reach local backend check runner.'
      );
    } finally {
      setRunningCheckId(null);
    }
  };

  const handleExportSnapshot = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify({ snapshot: data, lastCheck: checkResult }, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cyberverse-local-${(data.hostname || 'host').replace(/[^a-z0-9_-]/gi, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyOutput = async () => {
    if (!checkResult) return;
    try {
      await navigator.clipboard.writeText(checkResult.output);
      setCopiedOutput(true);
      window.setTimeout(() => setCopiedOutput(false), 1600);
    } catch {
      setCopiedOutput(false);
    }
  };

  const checksForHost = data?.availableChecks?.length
    ? LOCAL_READONLY_CHECKS.filter((c) => data.availableChecks?.includes(c.id))
    : LOCAL_READONLY_CHECKS;

  return (
    <section
      aria-label={km ? 'វិភាគម៉ាស៊ីនផ្ទាល់ (Read-Only Localhost)' : 'Safe Local OS Diagnostics'}
      className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6"
      data-testid="local-os-diagnostics"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ServerCog className="h-4 w-4 text-emerald-400" />
            <h2 className="font-display text-sm font-semibold text-slate-100">
              {km
                ? 'វិភាគម៉ាស៊ីនផ្ទាល់ — Linux គ្រប់ Distro, macOS & Windows (Read-Only)'
                : 'Live Local OS Diagnostics — All Linux Distros, macOS & Windows (Read-Only)'}
            </h2>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sky-400">
              127.0.0.1 ONLY
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {km
              ? 'ដំណើរការផ្ទាល់លើ Fedora, RHEL, Ubuntu, Debian, Kali, Arch, Manjaro, openSUSE, Alpine, NixOS, macOS និង Windows ពេលបើកនៅលើ localhost (127.0.0.1)។ គ្មានការកែប្រែប្រព័ន្ធឡើយ។'
              : 'Detects Fedora, RHEL, Ubuntu, Debian, Kali, Arch, Manjaro, openSUSE, Alpine, NixOS, macOS, and Windows directly on localhost (127.0.0.1) with strictly allowlisted read-only checks.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {data && (
            <button
              type="button"
              onClick={handleExportSnapshot}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] hover:bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 transition-colors"
            >
              <Download className="h-3.5 w-3.5 text-sky-400" />
              <span>{km ? 'នាំចេញ JSON' : 'Export JSON'}</span>
            </button>
          )}
          <button
            type="button"
            disabled={!consent || loading}
            onClick={() => void handleRun()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-45"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
            <span>{km ? 'ពិនិត្យម៉ាស៊ីននេះ' : 'Run Local Read-Only Check'}</span>
          </button>
        </div>
      </div>

      <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-slate-300">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="h-3.5 w-3.5 rounded border-slate-600 accent-emerald-500"
        />
        <span>
          {km
            ? 'ខ្ញុំអនុញ្ញាតឱ្យ CyberVerse អានស្ថានភាព OS, Firewall, SELinux/AppArmor, Disk, Services, DNS និង TCP Ports (read-only)'
            : 'I grant permission for read-only local inspection of OS, firewall, SELinux/AppArmor, disk, services, DNS, and listening ports.'}
        </span>
      </label>

      {error && (
        <div
          role="alert"
          className={`mt-3 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
            errorKind === 'local-only'
              ? 'border-sky-500/30 bg-sky-950/20 text-sky-200'
              : errorKind === 'outdated'
                ? 'border-amber-500/30 bg-amber-950/20 text-amber-200'
                : 'border-red-500/30 bg-red-950/20 text-red-200'
          }`}
        >
          {errorKind === 'outdated' ? (
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          ) : (
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          )}
          <span className="leading-relaxed">{error}</span>
        </div>
      )}

      {data && (
        <div className="mt-4 space-y-4 rounded-xl border border-emerald-500/25 bg-[#090C12] p-4 text-xs">
          {/* Primary Hardware & Distro Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-800 bg-[#0E131B] p-3">
              <p className="text-[11px] text-slate-400">{km ? 'ប្រព័ន្ធ / Distro' : 'Host / Distro'}</p>
              <p className="mt-0.5 font-mono font-semibold text-slate-100">{data.distroName || data.platform}</p>
              <p className="mt-0.5 font-mono text-[10px] text-sky-400">
                {data.hostname} · {data.arch || data.platform}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#0E131B] p-3">
              <p className="text-[11px] text-slate-400">{km ? 'Kernel & Package Manager' : 'Kernel / Pkg Mgr'}</p>
              <p className="mt-0.5 font-mono font-semibold text-slate-100">{data.packageManager || '—'}</p>
              <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400">
                {data.kernel || '—'} · {data.initSystem || 'init'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#0E131B] p-3">
              <p className="text-[11px] text-slate-400">{km ? 'ស្ថានភាព Firewall' : 'Firewall Status'}</p>
              <p className="mt-0.5 font-mono font-semibold text-emerald-300">{data.firewallStatus}</p>
              {data.macStatus && (
                <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400">{data.macStatus}</p>
              )}
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#0E131B] p-3">
              <p className="text-[11px] text-slate-400">DNS Servers</p>
              <p className="mt-0.5 font-mono font-semibold text-sky-300">
                {data.dnsServers.length > 0 ? data.dnsServers.join(', ') : 'Default'}
              </p>
              {typeof data.uptimeHours === 'number' && (
                <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                  Uptime: {data.uptimeHours}h
                  {data.loadAvg ? ` · Load ${data.loadAvg[0]}` : ''}
                </p>
              )}
            </div>
          </div>

          {/* Memory / Disk / Services / Users */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.memorySummary && (
              <div className="rounded-lg border border-slate-800 bg-[#0E131B] p-3">
                <p className="text-[11px] text-slate-400">{km ? 'អង្គចងចាំ RAM' : 'Memory (RAM)'}</p>
                <p className="mt-0.5 font-mono font-semibold text-slate-100">
                  {data.memorySummary.usedPercent}% {km ? 'ប្រើប្រាស់' : 'used'}
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                  {data.memorySummary.freeGb} GB free / {data.memorySummary.totalGb} GB
                </p>
              </div>
            )}
            {data.diskSummary && (
              <div className="rounded-lg border border-slate-800 bg-[#0E131B] p-3">
                <p className="flex items-center gap-1 text-[11px] text-slate-400">
                  <HardDrive className="h-3 w-3" />
                  <span>{km ? 'ទំហំ Disk (/)' : 'Root Disk (/)'}</span>
                </p>
                <p className="mt-0.5 font-mono font-semibold text-slate-100">
                  {data.diskSummary.available} {km ? 'ទំនេរ' : 'free'} ({data.diskSummary.usePercent})
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                  {data.diskSummary.used} / {data.diskSummary.total}
                </p>
              </div>
            )}
            <div className="rounded-lg border border-slate-800 bg-[#0E131B] p-3">
              <p className="text-[11px] text-slate-400">{km ? 'Services មានបញ្ហា' : 'Failed Services'}</p>
              <p
                className={`mt-0.5 font-mono font-semibold ${
                  (data.failedServices?.length ?? 0) > 0 ? 'text-amber-300' : 'text-emerald-300'
                }`}
              >
                {data.failedServices?.length ?? 0}{' '}
                {(data.failedServices?.length ?? 0) > 0
                  ? data.failedServices!.slice(0, 2).join(', ')
                  : km
                    ? 'ធម្មតា'
                    : 'Healthy'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#0E131B] p-3">
              <p className="text-[11px] text-slate-400">{km ? 'គណនីកំពុង Login' : 'Active Logins'}</p>
              <p className="mt-0.5 font-mono font-semibold text-slate-100">
                {data.loggedUsers?.length ?? 0} {km ? 'សម័យ' : 'session(s)'}
              </p>
              {data.loggedUsers && data.loggedUsers[0] && (
                <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400">{data.loggedUsers[0]}</p>
              )}
            </div>
          </div>

          {/* Allowlisted Interactive Read-Only Check Runner */}
          <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 font-display text-xs font-semibold text-slate-100">
                <Terminal className="h-3.5 w-3.5 text-sky-400" />
                <span>
                  {km
                    ? 'ដំណើរការពិនិត្យផ្ទាល់ (Allowlisted Read-Only Checks)'
                    : 'Live Allowlisted Read-Only Checks'}
                </span>
              </h3>
              <span className="font-mono text-[10px] text-slate-400">
                {checksForHost.length} {km ? 'ឧបករណ៍សកម្ម' : 'checks ready'}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {checksForHost.map((chk) => {
                const isRunning = runningCheckId === chk.id;
                const isActive = checkResult?.checkId === chk.id;
                return (
                  <button
                    key={chk.id}
                    type="button"
                    disabled={Boolean(runningCheckId)}
                    onClick={() => void handleRunSingleCheck(chk.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors disabled:opacity-50 ${
                      isActive
                        ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                        : 'border-slate-800 bg-[#090C12] text-slate-200 hover:border-sky-400/40 hover:text-sky-200'
                    }`}
                  >
                    {isRunning ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Play className="h-2.5 w-2.5 text-emerald-400" />
                    )}
                    <span>{km ? chk.labelKm : chk.labelEn}</span>
                  </button>
                );
              })}
            </div>

            {checkError && (
              <p role="alert" className="mt-2.5 text-[11px] text-red-300">
                {checkError}
              </p>
            )}

            {checkResult && (
              <div className="mt-3 rounded-lg border border-slate-800 bg-[#090C12] p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                  <span className="font-mono text-emerald-300">
                    $ {checkResult.commandLabel} · {checkResult.durationMs}ms
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyOutput()}
                    className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300"
                  >
                    {copiedOutput ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedOutput ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លង' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="max-h-60 overflow-auto whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-slate-200">
                  {checkResult.output}
                </pre>
              </div>
            )}
          </div>

          {data.listeningPorts.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-slate-800">
              <table className="w-full text-left text-[11px]">
                <thead className="border-b border-slate-800 bg-[#0E131B] text-slate-400">
                  <tr>
                    <th className="px-3 py-1.5">Proto</th>
                    <th className="px-3 py-1.5">Address</th>
                    <th className="px-3 py-1.5">Port</th>
                    <th className="px-3 py-1.5">Process / PID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-mono text-slate-200">
                  {data.listeningPorts.slice(0, 14).map((p, idx) => (
                    <tr key={`${p.address}-${p.port}-${idx}`}>
                      <td className="px-3 py-1.5 text-slate-400">{p.proto}</td>
                      <td className="px-3 py-1.5">{p.address}</td>
                      <td className="px-3 py-1.5 font-semibold text-sky-300">{p.port}</td>
                      <td className="px-3 py-1.5 text-slate-400">{p.process || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
