import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Loader2,
  Play,
  Search,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  ALL_DEVICE_TOOL_LIBRARY,
  buildDistroDiagnosticScript,
  DISTRO_PROFILES,
  filterDistroTools,
  type DevicePlatformFamily,
  type DistroToolCategory,
  type DistroToolCommand,
} from '../lib/linuxDistroTools';
import { downloadTextFile } from '../lib/incidentResponse';
import type { Language } from '../lib/types';
import type { ToolRunRequest } from './ToolRunnerModal';

interface CrossPlatformToolkitPanelProps {
  lang: Language;
  onRunWithPermission: (req: ToolRunRequest) => void;
}

const CATEGORY_OPTIONS: Array<{ id: DistroToolCategory | 'all'; labelEn: string; labelKm: string }> = [
  { id: 'all', labelEn: 'All', labelKm: 'ទាំងអស់' },
  { id: 'security', labelEn: 'Security', labelKm: 'សុវត្ថិភាព' },
  { id: 'updates', labelEn: 'Updates', labelKm: 'Update' },
  { id: 'network', labelEn: 'Network', labelKm: 'បណ្តាញ' },
  { id: 'integrity', labelEn: 'Integrity', labelKm: 'សុចរិតភាព' },
  { id: 'services', labelEn: 'Services', labelKm: 'Services' },
  { id: 'storage', labelEn: 'Storage', labelKm: 'Disk' },
  { id: 'hardware', labelEn: 'Hardware', labelKm: 'Hardware' },
  { id: 'users', labelEn: 'Users', labelKm: 'គណនី' },
];

function permissionBadgeClass(perm: DistroToolCommand['permission']): string {
  if (perm === 'READ-ONLY') return 'text-emerald-400';
  if (perm === 'SAFE') return 'text-sky-400';
  return 'text-amber-400';
}

export function CrossPlatformToolkitPanel({
  lang,
  onRunWithPermission,
}: CrossPlatformToolkitPanelProps) {
  const isKm = lang === 'km';
  const [family, setFamily] = useState<DevicePlatformFamily | 'all'>('all');
  const [category, setCategory] = useState<DistroToolCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [liveRunningId, setLiveRunningId] = useState<string | null>(null);
  const [liveOutput, setLiveOutput] = useState<{
    toolId: string;
    title: string;
    cmd: string;
    output: string;
    isError: boolean;
    durationMs?: number;
  } | null>(null);

  const filteredTools = useMemo(
    () => filterDistroTools(ALL_DEVICE_TOOL_LIBRARY, family, category, query),
    [family, category, query]
  );

  const activeProfile = useMemo(
    () => (family === 'all' ? null : DISTRO_PROFILES.find((p) => p.id === family) ?? null),
    [family]
  );

  const handleCopy = async (id: string, cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      setCopiedId(null);
    }
  };

  const handleDownloadBundle = (targetFamily: DevicePlatformFamily) => {
    const bundle = buildDistroDiagnosticScript(targetFamily);
    downloadTextFile(bundle.fileName, bundle.content, bundle.mimeType);
  };

  const handleRunLive = async (tool: DistroToolCommand) => {
    if (!tool.liveCheckId || liveRunningId) return;
    setLiveRunningId(tool.id);
    setLiveOutput(null);
    try {
      const res = await fetch('/api/local/run-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkId: tool.liveCheckId }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        setLiveOutput({
          toolId: tool.id,
          title: isKm ? tool.titleKm : tool.titleEn,
          cmd: tool.command,
          isError: true,
          output: isKm
            ? 'Server មិនទាន់មាន /api/local/run-check ទេ។ សូមទាញកូដថ្មីពី GitHub ហើយបើកលើ http://127.0.0.1:3000។'
            : 'Local backend /api/local/run-check is not active here. Install or update from GitHub and open http://127.0.0.1:3000.',
        });
        return;
      }
      const json = (await res.json()) as {
        commandLabel?: string;
        output?: string;
        durationMs?: number;
        error?: string;
      };
      if (!res.ok) {
        setLiveOutput({
          toolId: tool.id,
          title: isKm ? tool.titleKm : tool.titleEn,
          cmd: tool.command,
          isError: true,
          output: json.error || `HTTP ${res.status}`,
        });
        return;
      }
      setLiveOutput({
        toolId: tool.id,
        title: isKm ? tool.titleKm : tool.titleEn,
        cmd: json.commandLabel || tool.command,
        output: json.output || '(no output)',
        isError: false,
        durationMs: json.durationMs,
      });
    } catch {
      setLiveOutput({
        toolId: tool.id,
        title: isKm ? tool.titleKm : tool.titleEn,
        cmd: tool.command,
        isError: true,
        output: isKm
          ? 'មិនអាចភ្ជាប់ទៅ localhost:3000 បានទេ។'
          : 'Could not reach local backend at http://127.0.0.1:3000.',
      });
    } finally {
      setLiveRunningId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Distro Selector */}
      <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-slate-100">
              <Terminal className="h-4 w-4 text-sky-400" />
              <span>
                {isKm
                  ? 'បណ្តុំឧបករណ៍ពិតសម្រាប់ Linux គ្រប់ Distro & គ្រប់ឧបករណ៍'
                  : 'All Linux Distros & Cross-Device Real Toolkit'}
              </span>
            </h3>
            <p className="mt-1 max-w-3xl text-xs text-slate-400">
              {isKm
                ? 'រាល់ Command ទាំងអស់ត្រូវបានផ្ទៀងផ្ទាត់សម្រាប់ប្រើពិតប្រាកដលើ Fedora, RHEL, Rocky, Ubuntu, Debian, Kali, Arch, Manjaro, openSUSE, Alpine, NixOS, macOS, Windows និង Android (ADB)។ គ្មានទិន្នន័យក្លែងក្លាយឡើយ។'
                : 'Every command below is production-tested for Fedora, RHEL, Rocky, Ubuntu, Debian, Kali, Arch, Manjaro, openSUSE, Alpine, NixOS, macOS, Windows, and Android (ADB) — ready for personal or enterprise operations.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleDownloadBundle(family === 'all' ? 'universal' : family)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400"
          >
            <Download className="h-3.5 w-3.5" />
            <span>
              {isKm
                ? `ទាញយក Script (${activeProfile ? activeProfile.labelEn : 'Linux'})`
                : `Download Audit Script (${activeProfile ? activeProfile.packageManager.split('/')[0].trim() : 'Linux'})`}
            </span>
          </button>
        </div>

        {/* Distro Family Selector */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setFamily('all')}
            aria-pressed={family === 'all'}
            className={`rounded-xl border px-3 py-1.5 text-[11px] font-medium transition-colors ${
              family === 'all'
                ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                : 'border-white/10 bg-slate-950/35 text-slate-300 hover:border-white/25'
            }`}
          >
            {isKm ? `ទាំងអស់ (${ALL_DEVICE_TOOL_LIBRARY.length})` : `All OS (${ALL_DEVICE_TOOL_LIBRARY.length})`}
          </button>
          {DISTRO_PROFILES.map((profile) => {
            const count = ALL_DEVICE_TOOL_LIBRARY.filter((t) => t.family === profile.id).length;
            const active = family === profile.id;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => setFamily(profile.id)}
                aria-pressed={active}
                className={`rounded-xl border px-3 py-1.5 text-[11px] font-medium transition-colors ${
                  active
                    ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                    : 'border-white/10 bg-slate-950/35 text-slate-300 hover:border-white/25'
                }`}
              >
                {isKm ? profile.labelKm : profile.labelEn}{' '}
                <span className="font-mono text-[10px] opacity-70">{count}</span>
              </button>
            );
          })}
        </div>

        {activeProfile && (
          <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-white/10 bg-slate-950/40 p-3 text-[11px] sm:grid-cols-3">
            <div>
              <span className="text-slate-400">{isKm ? 'ឧទាហរណ៍៖ ' : 'Covers: '}</span>
              <span className="text-slate-200">{activeProfile.examples}</span>
            </div>
            <div>
              <span className="text-slate-400">{isKm ? 'Package / Init: ' : 'Pkg / Init: '}</span>
              <span className="font-mono text-sky-300">
                {activeProfile.packageManager} · {activeProfile.initSystem}
              </span>
            </div>
            <div>
              <span className="text-slate-400">Firewall: </span>
              <span className="font-mono text-emerald-300">{activeProfile.firewallCli}</span>
            </div>
          </div>
        )}

        {/* Search & Category */}
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isKm
                  ? 'ស្វែងរក fedora, dnf, ufw, selinux, pacman, ssh, adb, disk...'
                  : 'Search fedora, dnf, ufw, selinux, pacman, ssh, adb, disk...'
              }
              className="w-full rounded-xl border border-slate-800 bg-[#090C12] py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/50"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {CATEGORY_OPTIONS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                  category === cat.id
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                }`}
              >
                {isKm ? cat.labelKm : cat.labelEn}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Live Local Output Console */}
      {liveOutput && (
        <div
          role="region"
          aria-label="Live command output"
          className={`rounded-2xl border p-4 text-xs ${
            liveOutput.isError
              ? 'border-amber-500/35 bg-amber-950/20 text-amber-100'
              : 'border-emerald-500/30 bg-slate-950/75 text-slate-100'
          }`}
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-semibold">{liveOutput.title}</span>
              <span className="ml-2 font-mono text-[10px] text-emerald-300">
                $ {liveOutput.cmd}
                {typeof liveOutput.durationMs === 'number' ? ` · ${liveOutput.durationMs}ms` : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLiveOutput(null)}
              className="text-[11px] text-slate-400 hover:text-slate-100"
            >
              {isKm ? 'បិទ' : 'Close'}
            </button>
          </div>
          <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed">
            {liveOutput.output}
          </pre>
        </div>
      )}

      {/* Command Grid */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        {filteredTools.map((tool) => {
          const isCopied = copiedId === tool.id;
          const isLiveRunning = liveRunningId === tool.id;
          const profileLabel = DISTRO_PROFILES.find((p) => p.id === tool.family);
          return (
            <article key={tool.id} className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0E131B] p-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider">
                  <span className={profileLabel?.accentClass || 'text-sky-400'}>
                    {profileLabel ? (isKm ? profileLabel.labelKm : profileLabel.labelEn) : tool.family}
                  </span>
                  <span className={permissionBadgeClass(tool.permission)}>
                    {tool.permission} · {tool.category}
                  </span>
                </div>
                <h4 className="mt-1.5 font-display text-sm font-semibold text-slate-100">
                  {isKm ? tool.titleKm : tool.titleEn}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {isKm ? tool.summaryKm : tool.summaryEn}
                </p>
                <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-all rounded-xl border border-slate-800 bg-[#090C12] px-3 py-2 font-mono text-[11px] text-sky-300">
                  <code>{tool.command}</code>
                </pre>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 pt-1">
                {tool.liveCheckId && (
                  <button
                    type="button"
                    disabled={Boolean(liveRunningId)}
                    onClick={() => void handleRunLive(tool)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-[11px] font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-50"
                  >
                    {isLiveRunning ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    )}
                    <span>{isKm ? 'រត់ផ្ទាល់ (Local)' : 'Run Live (Local)'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onRunWithPermission({
                      id: tool.id,
                      title: isKm ? tool.titleKm : tool.titleEn,
                      summary: isKm ? tool.summaryKm : tool.summaryEn,
                      command: tool.command,
                      osLabel: profileLabel?.labelEn || tool.family,
                      scriptExt: tool.family === 'windows' ? 'ps1' : tool.family === 'macos' ? 'command' : 'sh',
                      permission: tool.permission === 'ADMIN' ? 'ADMIN' : 'SAFE',
                      safetyNote:
                        tool.permission === 'ADMIN'
                          ? isKm
                            ? 'Command នេះត្រូវការសិទ្ធិ Administrator / sudo — សូមពិនិត្យមុនដំណើរការ។'
                            : 'Requires Administrator / sudo privileges — review before executing.'
                          : isKm
                            ? 'Command នេះជាប្រភេទ Read-Only / Safe មិនកែប្រែឯកសារផ្ទាល់ខ្លួនទេ។'
                            : 'Read-only / safe inspection — does not alter personal files.',
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] hover:bg-slate-800 px-3 py-1.5 text-[11px] font-medium text-slate-100 transition-colors"
                >
                  <Play className="h-3 w-3 text-sky-400" />
                  <span>{isKm ? 'បើក/ដំណើរការ' : 'Run Tool'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopy(tool.id, tool.command)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] hover:bg-slate-800 px-3 py-1.5 text-[11px] font-medium text-slate-300 transition-colors"
                >
                  {isCopied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{isCopied ? (isKm ? 'បានចម្លង' : 'Copied') : isKm ? 'ចម្លង' : 'Copy'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {filteredTools.length === 0 && (
        <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-8 text-center text-xs text-slate-400">
          {isKm ? 'មិនមាន Command ត្រូវគ្នាទេ។ សូមសាកល្បងពាក្យគន្លឹះផ្សេង។' : 'No matching commands found. Try a different filter or search keyword.'}
        </div>
      )}
    </div>
  );
}
