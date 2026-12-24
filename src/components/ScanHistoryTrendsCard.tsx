import { useMemo } from 'react';
import {
  Activity,
  Download,
  Gauge,
  Globe,
  HardDrive,
  Lock,
  Network,
  PackageSearch,
  ScrollText,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { downloadTextFile } from '../lib/incidentResponse';
import {
  buildScanTrendPoints,
  type UnifiedScanEntry,
  type UnifiedScanKind,
} from '../lib/realWorkspace';
import type { Language } from '../lib/types';

interface ScanHistoryTrendsCardProps {
  history: UnifiedScanEntry[];
  isCloudSynced: boolean;
  lang: Language;
  onClearHistory?: () => void;
}

function kindMeta(kind: UnifiedScanKind, isKm: boolean) {
  switch (kind) {
    case 'aegis':
      return { icon: Sparkles, label: 'AEGIS ZERO', color: 'text-emerald-300' };
    case 'port':
      return { icon: Network, label: isKm ? 'Port Check' : 'Port Check', color: 'text-sky-400' };
    case 'cve':
      return { icon: PackageSearch, label: isKm ? 'ស្កេន CVE' : 'CVE Scan', color: 'text-amber-400' };
    case 'tls':
      return { icon: Lock, label: isKm ? 'SSL / TLS' : 'SSL / TLS', color: 'text-emerald-400' };
    case 'log':
      return { icon: ScrollText, label: isKm ? 'នាំចូល Log' : 'Log Import', color: 'text-violet-400' };
    case 'geoip':
      return { icon: Globe, label: isKm ? 'GeoIP' : 'GeoIP', color: 'text-cyan-400' };
    case 'speedtest':
      return { icon: Gauge, label: isKm ? 'ល្បឿន WiFi' : 'Speed Test', color: 'text-emerald-400' };
    default:
      return { icon: HardDrive, label: isKm ? 'ឧបករណ៍' : 'Endpoint', color: 'text-slate-300' };
  }
}

export function ScanHistoryTrendsCard({
  history,
  isCloudSynced,
  lang,
  onClearHistory,
}: ScanHistoryTrendsCardProps) {
  const isKm = lang === 'km';
  const trendPoints = useMemo(() => buildScanTrendPoints(history, 7), [history]);
  const maxScans = Math.max(1, ...trendPoints.map((p) => p.scanCount));
  const totalFindings = useMemo(
    () => history.reduce((acc, s) => acc + s.findingsCount, 0),
    [history]
  );

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      source: 'CyberVerse',
      totalScans: history.length,
      totalFindings,
      trends7d: trendPoints,
      scans: history,
    };
    downloadTextFile(
      `cyberverse-scan-history-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
  };

  return (
    <section
      aria-label={isKm ? 'ប្រវត្តិស្កេនពិត & និន្នាការ ៧ ថ្ងៃ' : 'Saved Scan History & 7-Day Trends'}
      className="rounded-lg border border-slate-800/90 bg-[#111827] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Activity className="h-4 w-4 text-sky-400 shrink-0" />
            <h2 className="font-display text-base font-semibold text-slate-100">
              {isKm ? 'ប្រវត្តិស្កេនពិត & និន្នាការ ៧ ថ្ងៃ' : 'Saved Scan History & 7-Day Trends'}
            </h2>
            <span
              className={`font-mono text-[10px] font-semibold uppercase tracking-wide ${
                isCloudSynced ? 'text-emerald-400' : 'text-slate-400'
              }`}
            >
              {isCloudSynced
                ? isKm
                  ? 'CLOUD SYNCED'
                  : 'CLOUD SYNCED'
                : isKm
                  ? 'LOCAL ONLY'
                  : 'LOCAL ONLY'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {isKm
              ? 'រក្សាទុកស្វ័យប្រវត្តិពី Port Check, CVE, TLS, Log Import និង GeoIP (ភ្ជាប់ Firestore ពេលចូលប្រើ)'
              : 'Auto-saved from real Port Checks, CVE scans, TLS audits, Log imports, and GeoIP lookups'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={history.length === 0}
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-sky-400" />
            <span>{isKm ? 'នាំចេញ JSON' : 'Export JSON'}</span>
          </button>
          {onClearHistory && history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-[#0B1120] px-2.5 py-1.5 text-xs text-slate-400 transition-colors hover:border-red-900/60 hover:text-red-300 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{isKm ? 'សម្អាត' : 'Clear'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Real 7-day SVG bar trend chart (zero fake data) */}
      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-800/80 bg-[#0B1120] p-4 lg:col-span-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{isKm ? 'សកម្មភាពស្កេន (៧ ថ្ងៃចុងក្រោយ)' : 'Real Scans (Last 7 Days)'}</span>
            <span className="font-mono tabular-nums text-slate-300">
              {history.length} {isKm ? 'ដង' : 'scans'} · {totalFindings}{' '}
              {isKm ? 'រកឃើញ' : 'findings'}
            </span>
          </div>
          <div className="mt-4 grid h-28 grid-cols-7 items-end gap-2">
            {trendPoints.map((pt) => {
              const heightPct = pt.scanCount > 0 ? Math.max(12, Math.round((pt.scanCount / maxScans) * 100)) : 4;
              return (
                <div key={pt.dateKey} className="flex h-full flex-col items-center justify-end gap-1.5">
                  <span className="font-mono text-[10px] tabular-nums text-slate-400">
                    {pt.scanCount > 0 ? pt.scanCount : ''}
                  </span>
                  <div
                    title={`${pt.label}: ${pt.scanCount} scans${pt.avgScore !== null ? ` · avg ${pt.avgScore}/100` : ''}`}
                    className={`w-full rounded-t transition-all ${
                      pt.scanCount > 0 ? 'bg-sky-500/80' : 'bg-slate-800/80'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="font-mono text-[10px] tabular-nums text-slate-500">{pt.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Real Scan Entries */}
        <div className="lg:col-span-7">
          {history.length === 0 ? (
            <div className="flex h-full min-h-[140px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-800 bg-[#0B1120]/60 px-4 py-6 text-center">
              <p className="text-xs font-medium text-slate-300">
                {isKm
                  ? 'មិនទាន់មានប្រវត្តិស្កេនពិតនៅឡើយទេ'
                  : 'No saved real scans yet'}
              </p>
              <p className="mt-1 max-w-sm text-[11px] text-slate-500">
                {isKm
                  ? 'សាកល្បងពិនិត្យ Domain TLS, Port Check, CVE ឬនាំចូល Log ដើម្បីចាប់ផ្តើមកត់ត្រានិន្នាការ។'
                  : 'Run a live TLS check, Port check, CVE lookup, or Log import to start recording trends.'}
              </p>
            </div>
          ) : (
            <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-800/80">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-[#0B1120] text-slate-400">
                  <tr className="border-b border-slate-800">
                    <th className="px-3 py-2">{isKm ? 'ប្រភេទ' : 'Tool'}</th>
                    <th className="px-3 py-2">{isKm ? 'គោលដៅ' : 'Target'}</th>
                    <th className="px-3 py-2">{isKm ? 'សង្ខេប' : 'Result'}</th>
                    <th className="px-3 py-2 text-right">{isKm ? 'ម៉ោង' : 'When'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 bg-[#0B1120]/40">
                  {history.slice(0, 15).map((item) => {
                    const meta = kindMeta(item.kind, isKm);
                    const Icon = meta.icon;
                    return (
                      <tr key={item.id} className="hover:bg-slate-800/30">
                        <td className="px-3 py-2 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 font-medium ${meta.color}`}>
                            <Icon className="h-3.5 w-3.5 shrink-0" />
                            <span>{meta.label}</span>
                          </span>
                        </td>
                        <td className="max-w-[160px] truncate px-3 py-2 font-mono text-slate-200">
                          {item.target}
                        </td>
                        <td className="max-w-[220px] truncate px-3 py-2 text-slate-300">
                          {item.summary}
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                          {new Date(item.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
