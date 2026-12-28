import React, { useEffect, useState } from 'react';
import { CheckCircle2, History, Loader2, Radar, Trash2, XCircle } from 'lucide-react';
import { ALLOWLISTED_PORT_CHECKS } from '../lib/liveToolsParsers';
import type { UnifiedScanEntry } from '../lib/realWorkspace';
import type { Language } from '../lib/types';

interface PortCheckRow {
  port: number;
  service: string;
  open: boolean;
  latencyMs: number;
}

interface PortCheckRecord {
  target: string;
  resolvedIp: string;
  results: PortCheckRow[];
  checkedAt: string;
}

const HISTORY_KEY = 'cv_port_check_history_v1';

interface LivePortCheckCardProps {
  lang?: Language;
  onRecordScan?: (entry: UnifiedScanEntry) => void;
}

export function LivePortCheckCard({ lang = 'en', onRecordScan }: LivePortCheckCardProps) {
  const km = lang === 'km';
  const [target, setTarget] = useState('example.com');
  const [selectedPorts, setSelectedPorts] = useState<number[]>([22, 80, 443, 8080]);
  const [loading, setLoading] = useState(false);
  const [authorizedScope, setAuthorizedScope] = useState(false);
  const [error, setError] = useState('');
  const [latest, setLatest] = useState<PortCheckRecord | null>(null);
  const [history, setHistory] = useState<PortCheckRecord[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 10) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 10)));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const togglePort = (port: number) => {
    setSelectedPorts((prev) => {
      if (prev.includes(port)) return prev.filter((p) => p !== port);
      if (prev.length >= 8) return prev;
      return [...prev, port].sort((a, b) => a - b);
    });
  };

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorizedScope) {
      setError(
        km
          ? 'សូមធីកបញ្ជាក់ថាអ្នកជាម្ចាស់ ឬមានការអនុញ្ញាតជាលាយលក្ខណ៍អក្សរដើម្បីស្កេនគោលដៅនេះ។'
          : 'Confirm you own or have written permission to check this target before scanning.'
      );
      return;
    }
    const cleaned = target.trim();
    if (!cleaned) {
      setError(km ? 'សូមបញ្ចូល domain ឬ public IP' : 'Enter a public domain or public IP address.');
      return;
    }
    if (selectedPorts.length === 0) {
      setError(km ? 'សូមជ្រើសរើសយ៉ាងហោចណាស់ 1 Port' : 'Select at least 1 port to test.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/port-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: cleaned, ports: selectedPorts }),
      });
      const json = (await res.json()) as PortCheckRecord & { error?: string };
      if (!res.ok) {
        setError(json.error || `Port check failed (HTTP ${res.status}).`);
        return;
      }
      setLatest(json);
      setHistory((prev) => [json, ...prev].slice(0, 10));
      const openList = json.results.filter((r) => r.open).map((r) => r.port);
      onRecordScan?.({
        id: `PORT-${Date.now().toString(36).toUpperCase()}`,
        kind: 'port',
        target: json.target,
        score: null,
        findingsCount: openList.length,
        severity: openList.includes(22) || openList.includes(3389) || openList.includes(6379) ? 'high' : openList.length > 0 ? 'info' : 'low',
        summary: openList.length > 0 ? `Open ports: ${openList.join(', ')} (${json.resolvedIp})` : `No open ports (${json.resolvedIp})`,
        createdAt: json.checkedAt,
      });
    } catch {
      setError(km ? 'មិនអាចភ្ជាប់ទៅ /api/port-check បានទេ។' : 'Unable to reach /api/port-check right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-label={km ? 'ពិនិត្យ TCP Port ផ្ទាល់' : 'Live Multi-Port Reachability Check'}
      className="rounded-xl border border-slate-800 bg-[#0E131B] p-5"
      data-testid="live-port-check"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Radar className="h-4 w-4 text-sky-400" />
            <h2 className="font-display text-base font-semibold text-slate-100">
              {km ? 'ពិនិត្យ Port ផ្ទាល់ & ប្រវត្តិ (Live Multi-Port Check)' : 'Live Multi-Port Reachability & History'}
            </h2>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
              LIVE TCP
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {km
              ? 'ពិនិត្យការភ្ជាប់ TCP លើ Port សុវត្ថិភាព (អតិបរមា 8 ក្នុងមួយដង) សម្រាប់ Domain/Public IP ហើយរក្សាប្រវត្តិក្នុងម៉ាស៊ីន។'
              : 'Checks TCP reachability across allowlisted service ports (max 8 per scan) on public domains or IPs and keeps local scan history.'}
          </p>
        </div>
      </div>

      <form onSubmit={handleCheck} className="mt-4 space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="live-port-target" className="sr-only">
            Target domain or public IP
          </label>
          <input
            id="live-port-target"
            type="text"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="example.com or 1.1.1.1"
            spellCheck={false}
            className="flex-1 rounded-lg border border-slate-800 bg-[#090C12] px-3.5 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !authorizedScope}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{km ? 'ពិនិត្យ Ports' : 'Check Ports'}</span>
          </button>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-slate-300">
          <input
            type="checkbox"
            checked={authorizedScope}
            onChange={(e) => {
              setAuthorizedScope(e.target.checked);
              if (error) setError('');
            }}
            className="h-3.5 w-3.5 rounded border-slate-600 bg-[#090C12] accent-cyan-400"
          />
          <span>
            {km
              ? 'ខ្ញុំជាម្ចាស់ ឬមានការអនុញ្ញាតជាលាយលក្ខណ៍អក្សរដើម្បីធ្វើតេស្តគោលដៅនេះ'
              : 'I confirm I own or have written authorization to test this target (ethical defensive use only)'}
          </span>
        </label>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label={km ? 'ជ្រើសរើស Ports' : 'Select ports'}>
          {ALLOWLISTED_PORT_CHECKS.map(({ port, service }) => {
            const active = selectedPorts.includes(port);
            return (
              <button
                key={port}
                type="button"
                onClick={() => togglePort(port)}
                aria-pressed={active}
                className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  active
                    ? 'border-cyan-400/50 bg-[#172130] text-cyan-200'
                    : 'border-slate-800 bg-[#090C12] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                {port} {service}
              </button>
            );
          })}
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-red-400">
          {error}
        </p>
      )}

      {latest && (
        <div className="mt-4 rounded-lg border border-slate-800 bg-[#090C12] p-3.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span className="font-mono text-slate-200">
              {latest.target} → {latest.resolvedIp}
            </span>
            <span className="font-mono tabular-nums">{new Date(latest.checkedAt).toLocaleTimeString()}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {latest.results.map((r) => (
              <div
                key={r.port}
                className={`rounded-lg border px-3 py-2 text-xs ${
                  r.open
                    ? 'border-emerald-500/35 bg-emerald-950/25 text-emerald-200'
                    : 'border-slate-800 bg-[#0E131B] text-slate-400'
                }`}
              >
                <div className="flex items-center justify-between gap-1 font-mono font-semibold">
                  <span>{r.port}/{r.service}</span>
                  {r.open ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 text-slate-500" />
                  )}
                </div>
                <p className="mt-0.5 text-[10px]">
                  {r.open ? (km ? `បើក · ${r.latencyMs}ms` : `Open · ${r.latencyMs}ms`) : km ? 'បិទ / មិនឆ្លើយ' : 'Closed / Filtered'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="mt-4 border-t border-slate-800 pt-3">
          <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <History className="h-3.5 w-3.5 text-slate-400" />
              <span>{km ? `ប្រវត្តិស្កេន (${history.length})` : `Recent Scan History (${history.length})`}</span>
            </span>
            <button
              type="button"
              onClick={() => setHistory([])}
              className="inline-flex items-center gap-1 text-slate-400 hover:text-red-300"
            >
              <Trash2 className="h-3 w-3" />
              <span>{km ? 'សម្អាត' : 'Clear'}</span>
            </button>
          </div>
          <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1 text-[11px]">
            {history.map((item, idx) => {
              const openPorts = item.results.filter((r) => r.open).map((r) => r.port);
              return (
                <div
                  key={`${item.checkedAt}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#090C12] px-3 py-1.5"
                >
                  <span className="font-mono text-slate-200">
                    {item.target} ({item.resolvedIp})
                  </span>
                  <span className="font-mono text-slate-400">
                    {openPorts.length > 0
                      ? `${km ? 'បើក:' : 'Open:'} ${openPorts.join(', ')}`
                      : km
                        ? 'គ្មាន Port បើក'
                        : 'No open ports'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
