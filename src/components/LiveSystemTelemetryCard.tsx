import { useCallback, useEffect, useState } from 'react';
import { Activity, Cpu, HardDrive, Network, RefreshCw } from 'lucide-react';
import {
  formatBytesCompact,
  formatUptimeCompact,
  type LiveSystemTelemetry,
} from '../lib/liveSecurityApis';
import type { Language } from '../lib/types';

interface LiveSystemTelemetryCardProps {
  lang?: Language;
  compact?: boolean;
}

export function LiveSystemTelemetryCard({ lang = 'en', compact = false }: LiveSystemTelemetryCardProps) {
  const km = lang === 'km';
  const [data, setData] = useState<LiveSystemTelemetry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const loadTelemetry = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/system/live', { cache: 'no-store' });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || `HTTP ${res.status}`);
      }
      const json = (await res.json()) as LiveSystemTelemetry;
      setData(json);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : km
            ? 'មិនអាចទាញយកទិន្នន័យម៉ាស៊ីនផ្ទាល់បានទេ'
            : 'Live host telemetry endpoint unavailable.'
      );
    } finally {
      setLoading(false);
    }
  }, [km]);

  useEffect(() => {
    void loadTelemetry();
  }, [loadTelemetry]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(() => {
      void loadTelemetry();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, loadTelemetry]);

  const externalIfaces = (data?.interfaces ?? []).filter((i) => !i.internal);

  return (
    <section
      aria-label={km ? 'ស្ថិតិម៉ាស៊ីន Server ផ្ទាល់' : 'Live Host System Telemetry'}
      className="rounded-xl border border-slate-800 bg-[#0E131B] p-5"
      data-testid="live-system-telemetry"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-400" />
            <h2 className="font-display text-sm font-semibold text-slate-100">
              {km ? 'ស្ថិតិម៉ាស៊ីនផ្ទាល់ (Real Host Telemetry)' : 'Live Host Telemetry'}
            </h2>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
              {data ? 'LIVE · /api/system/live' : error ? 'OFFLINE' : 'SYNCING'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {km
              ? 'ទិន្នន័យ CPU, RAM, Uptime និង Network Interfaces ពិតពីប្រព័ន្ធប្រតិបត្តិការ (គ្មានទិន្នន័យក្លែងក្លាយ)'
              : 'Real-time read-only CPU, RAM, uptime, and network interfaces read directly from the Node.js host OS.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRefresh((prev) => !prev)}
            className={`rounded-lg border px-3 py-1.5 text-[11px] font-medium transition-colors ${
              autoRefresh
                ? 'border-emerald-400/50 bg-[#172130] text-emerald-300'
                : 'border-slate-800 bg-[#090C12] text-slate-300 hover:border-slate-700'
            }`}
          >
            {autoRefresh ? (km ? 'Auto: បើក (5s)' : 'Auto: 5s') : km ? 'Auto: បិទ' : 'Auto: Off'}
          </button>
          <button
            type="button"
            onClick={() => void loadTelemetry()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-3 py-1.5 text-[11px] font-medium text-cyan-300 hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{km ? 'ធ្វើបច្ចុប្បន្នភាព' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-amber-500/30 bg-amber-950/20 px-3.5 py-2.5 text-xs text-amber-200">
          {error}
        </p>
      )}

      {data && (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-800 bg-[#090C12] p-3">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Cpu className="h-3.5 w-3.5 text-sky-400" />
                <span>{km ? 'ម៉ាស៊ីន & CPU' : 'Host & CPU'}</span>
              </div>
              <p className="mt-1 truncate font-mono text-xs font-semibold text-slate-100" title={data.hostname}>
                {data.hostname}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-400" title={data.cpuModel}>
                {data.cpuCount} cores · {data.osType} ({data.arch})
              </p>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#090C12] p-3">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <HardDrive className="h-3.5 w-3.5 text-amber-400" />
                  <span>{km ? 'អង្គចងចាំ RAM' : 'Memory Usage'}</span>
                </span>
                <span className="font-mono font-semibold tabular-nums text-slate-200">{data.usedMemPct}%</span>
              </div>
              <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-slate-100">
                {formatBytesCompact(data.usedMemBytes)} / {formatBytesCompact(data.totalMemBytes)}
              </p>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    data.usedMemPct >= 85 ? 'bg-red-400' : data.usedMemPct >= 65 ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(2, data.usedMemPct))}%` }}
                />
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#090C12] p-3">
              <p className="text-[11px] text-slate-400">{km ? 'Load Average (1m / 5m / 15m)' : 'Load Average (1m / 5m / 15m)'}</p>
              <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-slate-100">
                {data.loadAvg1m} · {data.loadAvg5m} · {data.loadAvg15m}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Node {data.nodeVersion} · {data.platform}
              </p>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#090C12] p-3">
              <p className="text-[11px] text-slate-400">{km ? 'រយៈពេលដំណើរការ (Uptime)' : 'System Uptime'}</p>
              <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-emerald-300">
                {formatUptimeCompact(data.uptimeSeconds)}
              </p>
              <p className="mt-0.5 font-mono text-[10px] tabular-nums text-slate-400">
                {km ? 'Interfaces សកម្ម:' : 'Active interfaces:'} {data.interfaces.length}
              </p>
            </div>
          </div>

          {!compact && externalIfaces.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-[#090C12] text-[11px] text-slate-400">
                  <tr>
                    <th className="px-3 py-2 font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <Network className="h-3.5 w-3.5 text-sky-400" />
                        Interface
                      </span>
                    </th>
                    <th className="px-3 py-2 font-medium">Family</th>
                    <th className="px-3 py-2 font-medium">Address</th>
                    <th className="px-3 py-2 font-medium">MAC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono text-[11px]">
                  {externalIfaces.slice(0, 6).map((iface, idx) => (
                    <tr key={`${iface.name}-${iface.address}-${idx}`} className="text-slate-200">
                      <td className="px-3 py-2 font-semibold text-sky-300">{iface.name}</td>
                      <td className="px-3 py-2 text-slate-400">{iface.family}</td>
                      <td className="px-3 py-2">{iface.address}</td>
                      <td className="px-3 py-2 text-slate-400">{iface.mac}</td>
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
