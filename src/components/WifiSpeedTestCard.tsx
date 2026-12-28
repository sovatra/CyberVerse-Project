import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Gauge,
  Globe,
  History,
  Info,
  Loader2,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Terminal,
  Trash2,
  Wifi,
  XCircle,
} from 'lucide-react';
import { downloadTextFile } from '../lib/incidentResponse';
import type { UnifiedScanEntry } from '../lib/realWorkspace';
import {
  MPTC_OFFICIAL_INFO,
  buildMptcQosReportText,
  calculateLatencyStats,
  calculateMbps,
  classifyStreamingQuality,
  computeQosScore,
  type MptcCheckResult,
  type SpeedTestProvider,
  type SpeedTestResult,
  type SpeedTestServer,
} from '../lib/speedTestEngine';
import type { Language } from '../lib/types';

const SPEED_HISTORY_KEY = 'cv_wifi_speedtest_history_v1';

type TestPhase = 'idle' | 'ping' | 'download' | 'upload' | 'probing';

interface WifiSpeedTestCardProps {
  lang?: Language;
  onRecordScan?: (entry: UnifiedScanEntry) => void;
}

function SpeedGauge({
  label,
  value,
  maxMbps,
  color,
  icon,
  unit = 'Mbps',
}: {
  label: string;
  value: number;
  maxMbps: number;
  color: string;
  icon: React.ReactNode;
  unit?: string;
}) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.max(0, Math.min(1, value / maxMbps));
  const arcFraction = 0.75; // 270 deg arc
  const arcLength = circumference * arcFraction;
  const dashOffset = arcLength * (1 - ratio);

  return (
    <div className="flex flex-col items-center rounded-xl border border-slate-800 bg-[#090C12] p-4">
      <div className="relative h-24 w-24">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-[225deg]" aria-hidden="true">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="rgba(148,163,184,0.18)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-300 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pt-2 text-center">
          <span className="font-mono text-lg font-bold tabular-nums text-slate-50">
            {value > 0 ? value.toFixed(1) : '—'}
          </span>
          <span className="font-mono text-[10px] text-slate-400">{unit}</span>
        </div>
      </div>
      <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-300">
        {icon}
        <span>{label}</span>
      </div>
    </div>
  );
}

export function WifiSpeedTestCard({ lang = 'en', onRecordScan }: WifiSpeedTestCardProps) {
  const km = lang === 'km';
  const [mode, setMode] = useState<SpeedTestProvider>('cloudflare');
  const [phase, setPhase] = useState<TestPhase>('idle');
  const [liveDownMbps, setLiveDownMbps] = useState(0);
  const [liveUpMbps, setLiveUpMbps] = useState(0);
  const [livePingMs, setLivePingMs] = useState(0);
  const [error, setError] = useState('');

  // Ookla servers state
  const [serverQuery, setServerQuery] = useState('Cambodia');
  const [servers, setServers] = useState<SpeedTestServer[]>([]);
  const [selectedServerId, setSelectedServerId] = useState('');
  const [serversLoading, setServersLoading] = useState(false);
  const [serversError, setServersError] = useState('');
  const [localCliAvailable, setLocalCliAvailable] = useState(false);

  // MPTC portal probe state
  const [mptcCheck, setMptcCheck] = useState<MptcCheckResult | null>(null);
  const [mptcLoading, setMptcLoading] = useState(false);

  // Results & history
  const [latest, setLatest] = useState<SpeedTestResult | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);
  const [history, setHistory] = useState<SpeedTestResult[]>(() => {
    try {
      const raw = localStorage.getItem(SPEED_HISTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
    } catch {
      return [];
    }
  });

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(SPEED_HISTORY_KEY, JSON.stringify(history.slice(0, 12)));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const recordCompletedTest = (result: SpeedTestResult) => {
    setLatest(result);
    setLiveDownMbps(result.downloadMbps);
    setLiveUpMbps(result.uploadMbps);
    setLivePingMs(result.pingMs);
    setHistory((prev) => [result, ...prev].slice(0, 12));

    onRecordScan?.({
      id: result.id,
      kind: 'speedtest',
      target: `${result.serverLabel} (${result.provider.toUpperCase()})`,
      score: result.score,
      findingsCount: result.packetLossPct > 0 ? 1 : 0,
      severity:
        result.score >= 75 ? 'low' : result.score >= 45 ? 'medium' : 'high',
      summary: `${result.downloadMbps} Mbps ↓ / ${result.uploadMbps} Mbps ↑ · ${result.pingMs}ms ping · ${result.jitterMs}ms jitter (${result.streamingQuality})`,
      createdAt: result.checkedAt,
    });
  };

  const loadOoklaServers = async (searchText: string) => {
    setServersLoading(true);
    setServersError('');
    try {
      const q = encodeURIComponent(searchText.trim() || 'Cambodia');
      const res = await fetch(`/api/speedtest/servers?search=${q}`);
      const data = (await res.json()) as {
        servers?: SpeedTestServer[];
        localCliAvailable?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setServersError(data.error || `Failed to load Speedtest servers (HTTP ${res.status}).`);
        return;
      }
      const list = Array.isArray(data.servers) ? data.servers : [];
      setServers(list);
      setLocalCliAvailable(Boolean(data.localCliAvailable));
      if (list.length > 0 && !list.some((s) => s.id === selectedServerId)) {
        setSelectedServerId(list[0].id);
      }
    } catch {
      setServersError(
        km
          ? 'មិនអាចទាក់ទង /api/speedtest/servers បានទេ។'
          : 'Unable to reach /api/speedtest/servers right now.'
      );
    } finally {
      setServersLoading(false);
    }
  };

  useEffect(() => {
    if (mode === 'ookla' && servers.length === 0 && !serversLoading) {
      void loadOoklaServers(serverQuery);
    }
  }, [mode]);

  const runBrowserCloudflareTest = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError('');
    setLiveDownMbps(0);
    setLiveUpMbps(0);
    setLivePingMs(0);

    try {
      // 1. Ping & jitter probes (5 small HTTPS requests)
      setPhase('ping');
      const pingSamples: Array<number | null> = [];
      for (let i = 0; i < 5; i += 1) {
        const t0 = performance.now();
        try {
          const resp = await fetch(
            `https://speed.cloudflare.com/__down?bytes=0&r=${Date.now()}-${i}`,
            { cache: 'no-store', signal: controller.signal }
          );
          if (!resp.ok) {
            pingSamples.push(null);
          } else {
            await resp.arrayBuffer();
            pingSamples.push(Number((performance.now() - t0).toFixed(1)));
          }
        } catch (err) {
          if (controller.signal.aborted) throw err;
          pingSamples.push(null);
        }
      }
      const latency = calculateLatencyStats(pingSamples);
      if (latency.packetLossPct === 100) {
        setError(
          km
            ? 'មិនអាចភ្ជាប់ទៅ Cloudflare Speed Edge បានទេ។ សូមពិនិត្យអ៊ីនធឺណិត ឬប្រើរបៀប Ookla Speedtest។'
            : 'Unable to reach speed.cloudflare.com from this browser. Check connectivity or try Ookla Speedtest mode.'
        );
        return;
      }
      setLivePingMs(latency.avgPingMs);

      // 2. Progressive Download Test (500 KB warmup + 5 MB measurement)
      setPhase('download');
      let webTtfbMs: number | null = null;
      const dlSizes = [500_000, 5_000_000];
      let bestDlMbps = 0;
      for (const bytes of dlSizes) {
        const t0 = performance.now();
        const resp = await fetch(
          `https://speed.cloudflare.com/__down?bytes=${bytes}&r=${Date.now()}`,
          { cache: 'no-store', signal: controller.signal }
        );
        if (webTtfbMs === null) {
          webTtfbMs = Number((performance.now() - t0).toFixed(1));
        }
        if (!resp.ok) continue;
        const buf = await resp.arrayBuffer();
        const elapsed = Math.max(1, performance.now() - t0);
        const speed = calculateMbps(buf.byteLength, elapsed);
        if (speed > 0) {
          bestDlMbps = bytes === dlSizes[dlSizes.length - 1] ? speed : Math.max(bestDlMbps, speed);
          setLiveDownMbps(bestDlMbps);
        }
      }

      // 3. Upload Test (1 MB payload POST)
      setPhase('upload');
      const ulBytes = 1_000_000;
      const payload = new Uint8Array(ulBytes);
      const tUp = performance.now();
      let upMbps = 0;
      const upResp = await fetch(`https://speed.cloudflare.com/__up?r=${Date.now()}`, {
        method: 'POST',
        cache: 'no-store',
        body: payload,
        signal: controller.signal,
      });
      if (upResp.ok) {
        await upResp.text();
        upMbps = calculateMbps(ulBytes, Math.max(1, performance.now() - tUp));
        setLiveUpMbps(upMbps);
      }

      const result: SpeedTestResult = {
        id: `SPD-${Date.now().toString(36).toUpperCase()}`,
        provider: 'cloudflare',
        serverLabel: 'Cloudflare Edge',
        serverLocation: 'Nearest Browser PoP',
        ispOrEdge: 'speed.cloudflare.com',
        downloadMbps: bestDlMbps,
        uploadMbps: upMbps,
        pingMs: latency.avgPingMs,
        jitterMs: latency.jitterMs,
        packetLossPct: latency.packetLossPct,
        webTtfbMs,
        streamingQuality: classifyStreamingQuality(bestDlMbps),
        score: computeQosScore({
          downloadMbps: bestDlMbps,
          uploadMbps: upMbps,
          pingMs: latency.avgPingMs,
          jitterMs: latency.jitterMs,
          packetLossPct: latency.packetLossPct,
        }),
        testedFrom: 'browser',
        checkedAt: new Date().toISOString(),
      };
      recordCompletedTest(result);
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setError(
        km
          ? 'ការវាស់ល្បឿន Browser WiFi បានបរាជ័យ។ សូមសាកល្បងម្តងទៀត។'
          : 'Browser WiFi speed test failed (network blocked or timeout). Try Ookla Speedtest mode.'
      );
    } finally {
      setPhase('idle');
    }
  };

  const runOoklaServerTest = async (useLocalCli = false) => {
    setError('');
    setPhase('probing');
    try {
      const endpoint = useLocalCli ? '/api/speedtest/local-cli' : '/api/speedtest/ookla-test';
      const body = useLocalCli
        ? { serverId: selectedServerId || undefined }
        : { serverId: selectedServerId, search: serverQuery };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as SpeedTestResult & { error?: string };
      if (!res.ok) {
        setError(json.error || `Ookla speed test failed (HTTP ${res.status}).`);
        return;
      }
      recordCompletedTest(json);
    } catch {
      setError(
        km
          ? 'មិនអាចភ្ជាប់ទៅ Speedtest API បានទេ។'
          : 'Unable to reach Ookla Speedtest backend API right now.'
      );
    } finally {
      setPhase('idle');
    }
  };

  const runMptcCheck = async () => {
    setError('');
    setMptcLoading(true);
    try {
      const res = await fetch('/api/speedtest/mptc-check');
      const json = (await res.json()) as MptcCheckResult & { error?: string };
      if (!res.ok) {
        setError(json.error || `MPTC portal check failed (HTTP ${res.status}).`);
        return;
      }
      setMptcCheck(json);
    } catch {
      setError(
        km
          ? 'មិនអាចពិនិត្យការភ្ជាប់ទៅ mptc.gov.kh បានទេ។'
          : 'Unable to run MPTC / TRC portal reachability probe right now.'
      );
    } finally {
      setMptcLoading(false);
    }
  };

  const handlePrimaryRun = async () => {
    if (mode === 'cloudflare') {
      await runBrowserCloudflareTest();
    } else if (mode === 'ookla') {
      if (!selectedServerId) {
        setError(km ? 'សូមជ្រើសរើស Speedtest Server ជាមុន។' : 'Select a Speedtest server first.');
        return;
      }
      await runOoklaServerTest(false);
    } else {
      await runMptcCheck();
    }
  };

  const reportText = useMemo(
    () => buildMptcQosReportText(latest, mptcCheck),
    [latest, mptcCheck]
  );

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 1800);
    } catch {
      setCopiedReport(false);
    }
  };

  const isBusy = phase !== 'idle' || mptcLoading;
  const maxGaugeScale = useMemo(() => {
    const peak = Math.max(liveDownMbps, liveUpMbps, latest?.downloadMbps ?? 0, latest?.uploadMbps ?? 0);
    if (peak <= 50) return 100;
    if (peak <= 200) return 250;
    if (peak <= 500) return 500;
    return 1000;
  }, [liveDownMbps, liveUpMbps, latest]);

  const phaseLabel =
    phase === 'ping'
      ? km
        ? 'កំពុងវាស់ Ping & Jitter...'
        : 'Measuring Ping & Jitter...'
      : phase === 'download'
        ? km
          ? 'កំពុងវាស់ Download...'
          : 'Testing Download Speed...'
        : phase === 'upload'
          ? km
            ? 'កំពុងវាស់ Upload...'
            : 'Testing Upload Speed...'
          : phase === 'probing'
            ? km
              ? 'កំពុងវាស់លើ Ookla Server...'
              : 'Probing Ookla Speedtest Server...'
            : mptcLoading
              ? km
                ? 'កំពុងពិនិត្យ MPTC / TRC...'
                : 'Probing MPTC / TRC Endpoints...'
              : '';

  return (
    <section
      aria-label={km ? 'វាស់ល្បឿន WiFi ផ្ទាល់ (Speedtest & MPTC)' : 'Live WiFi Speed Test (Speedtest & MPTC)'}
      className="rounded-xl border border-slate-800 bg-[#0E131B] p-5"
      data-testid="wifi-speed-test-card"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-start gap-2">
            <Wifi className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
              <h2 className="font-display text-base font-semibold text-slate-100">
                {km
                  ? 'វាស់ល្បឿន WiFi ផ្ទាល់ (Speedtest & MPTC)'
                  : 'Live WiFi Speed Test (Speedtest & MPTC)'}
              </h2>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-400 whitespace-nowrap">
                LIVE API
              </span>
            </div>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {km
              ? 'វាស់ Download, Upload, Ping, Jitter, Packet Loss ពិតប្រាកដពីឧបករណ៍អ្នកផ្ទាល់, Server Ookla កម្ពុជា និងពិនិត្យ MPTC / TRC QoS។'
              : 'Measure real Download, Upload, Ping, Jitter & Packet Loss via Browser WiFi (Cloudflare), live Ookla Cambodia ISP servers, and official MPTC/TRC portal probes.'}
          </p>
        </div>

        {/* Mode Switcher */}
        <div
          role="tablist"
          aria-label={km ? 'ជ្រើសរើសប្រភព Speed Test' : 'Speed test provider mode'}
          className="inline-flex flex-wrap rounded-lg border border-slate-800 bg-[#090C12] p-1 shrink-0"
        >
          {[
            { id: 'cloudflare' as const, labelEn: 'Browser WiFi', labelKm: 'WiFi ឧបករណ៍', icon: Gauge },
            { id: 'ookla' as const, labelEn: 'Ookla Speedtest', labelKm: 'Ookla កម្ពុជា', icon: Server },
            { id: 'mptc' as const, labelEn: 'MPTC QoS', labelKm: 'MPTC QoS', icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={isBusy}
                onClick={() => {
                  setMode(tab.id);
                  setError('');
                }}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] sm:gap-1.5 sm:px-3 sm:text-xs font-medium transition-colors whitespace-nowrap disabled:opacity-60 ${
                  active
                    ? 'bg-[#172130] text-slate-50 ring-1 ring-inset ring-cyan-400/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{km ? tab.labelKm : tab.labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode-specific Controls */}
      {mode === 'ookla' && (
        <div className="mt-4 space-y-2.5 rounded-lg border border-slate-800 bg-[#090C12] p-3.5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <label htmlFor="ookla-server-search" className="sr-only">
                Search Ookla Speedtest region or ISP
              </label>
              <input
                id="ookla-server-search"
                type="text"
                value={serverQuery}
                onChange={(e) => setServerQuery(e.target.value)}
                placeholder={km ? 'ស្វែងរកប្រទេស ឬទីក្រុង (e.g. Cambodia, Singapore)...' : 'Search country or city (e.g. Cambodia, Singapore)...'}
                className="w-full rounded-lg border border-slate-700 bg-[#0E131B] py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <button
              type="button"
              disabled={serversLoading || isBusy}
              onClick={() => void loadOoklaServers(serverQuery)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#0E131B] px-3.5 py-2 text-xs font-medium text-slate-100 hover:bg-slate-800 whitespace-nowrap disabled:opacity-60"
            >
              {serversLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5 text-cyan-400" />
              )}
              <span>{km ? 'ស្វែងរក Server' : 'Load Servers'}</span>
            </button>
          </div>

          {serversError && (
            <p role="alert" className="text-xs text-red-400">
              {serversError}
            </p>
          )}

          {servers.length > 0 && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label htmlFor="ookla-server-select" className="text-xs text-slate-400 shrink-0">
                {km ? 'Server ផ្ទាល់៖' : 'Live Server:'}
              </label>
              <select
                id="ookla-server-select"
                value={selectedServerId}
                onChange={(e) => setSelectedServerId(e.target.value)}
                className="flex-1 rounded-lg border border-slate-700 bg-[#0E131B] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                {servers.map((srv) => (
                  <option key={srv.id} value={srv.id}>
                    {srv.sponsor} — {srv.name}{srv.country ? `, ${srv.country}` : ''} (#{srv.id})
                  </option>
                ))}
              </select>
            </div>
          )}

          <p className="text-[11px] text-slate-400">
            {km
              ? 'ចំណាំ៖ របៀប Ookla ដំណើរការពីម៉ាស៊ីន Server (ល្អបំផុតពេលដំឡើង CyberVerse លើម៉ាស៊ីនផ្ទាល់ 127.0.0.1)។ ប្រើ “WiFi ឧបករណ៍” ដើម្បីវាស់ល្បឿន WiFi របស់ទូរស័ព្ទ/កុំព្យូទ័រផ្ទាល់។'
              : 'Note: Ookla server tests run from the CyberVerse backend host (exact WiFi reading when self-hosted on 127.0.0.1). Use Browser WiFi to measure your current client device directly.'}
          </p>
        </div>
      )}

      {mode === 'mptc' && (
        <div className="mt-4 space-y-3 rounded-xl border border-sky-400/25 bg-sky-950/20 p-4">
          <div className="flex items-start gap-2.5 text-xs text-sky-100">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
            <p className="leading-relaxed">
              {km ? MPTC_OFFICIAL_INFO.noticeKm : MPTC_OFFICIAL_INFO.noticeEn}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <a
              href={MPTC_OFFICIAL_INFO.portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-sky-400/30 bg-sky-500/10 px-2.5 py-1.5 font-medium text-sky-200 hover:bg-sky-500/20"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>mptc.gov.kh</span>
              <ExternalLink className="h-3 w-3 opacity-75" />
            </a>
            <a
              href={MPTC_OFFICIAL_INFO.playStoreUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-slate-900/50 px-2.5 py-1.5 text-slate-200 hover:border-sky-400/40"
            >
              <span>Android App (MPTC)</span>
              <ExternalLink className="h-3 w-3 opacity-75" />
            </a>
            <a
              href={MPTC_OFFICIAL_INFO.appStoreUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-slate-900/50 px-2.5 py-1.5 text-slate-200 hover:border-sky-400/40"
            >
              <span>iOS App (MPTC)</span>
              <ExternalLink className="h-3 w-3 opacity-75" />
            </a>
            <span className="font-mono text-slate-400">
              {MPTC_OFFICIAL_INFO.trcQosEmail}
            </span>
          </div>
        </div>
      )}

      {/* Action Bar */}
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void handlePrimaryRun()}
          disabled={isBusy || (mode === 'ookla' && !selectedServerId && !serversLoading)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-55 whitespace-nowrap"
        >
          {isBusy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Gauge className="h-4 w-4" />
          )}
          <span>
            {mode === 'mptc'
              ? km
                ? 'ពិនិត្យ MPTC / TRC ផ្ទាល់'
                : 'Probe MPTC / TRC Endpoints'
              : km
                ? 'ចាប់ផ្តើមវាស់ល្បឿន'
                : 'Start Speed Test'}
          </span>
        </button>

        {mode === 'ookla' && localCliAvailable && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void runOoklaServerTest(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-4 py-2.5 text-xs font-medium text-cyan-300 hover:bg-slate-800 disabled:opacity-55 whitespace-nowrap"
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>{km ? 'ដំណើរការ Ookla CLI ផ្ទាល់' : 'Run Local Ookla CLI'}</span>
          </button>
        )}

        {(latest || mptcCheck) && (
          <>
            <button
              type="button"
              onClick={() => void handleCopyReport()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
            >
              {copiedReport ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-cyan-400" />
              )}
              <span>
                {copiedReport
                  ? km
                    ? 'បានចម្លង'
                    : 'Copied'
                  : km
                    ? 'ចម្លងរបាយការណ៍ QoS'
                    : 'Copy QoS Report'}
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  `cyberverse-qos-report-${new Date().toISOString().slice(0, 10)}.txt`,
                  reportText,
                  'text/plain;charset=utf-8'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-emerald-400" />
              <span>{km ? 'ទាញយក .TXT' : 'Export Report'}</span>
            </button>
          </>
        )}

        {phaseLabel && (
          <span className="ml-auto inline-flex items-center gap-1.5 font-mono text-xs text-cyan-400">
            <Activity className="h-3.5 w-3.5 animate-pulse" />
            <span>{phaseLabel}</span>
          </span>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-red-400">
          {error}
        </p>
      )}

      {/* Live Gauges & Key Metrics */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <SpeedGauge
          label={km ? 'Download' : 'Download'}
          value={liveDownMbps}
          maxMbps={maxGaugeScale}
          color="#34D399"
          icon={<ArrowDown className="h-3.5 w-3.5 text-emerald-400" />}
        />
        <SpeedGauge
          label={km ? 'Upload' : 'Upload'}
          value={liveUpMbps}
          maxMbps={maxGaugeScale}
          color="#38BDF8"
          icon={<ArrowUp className="h-3.5 w-3.5 text-sky-400" />}
        />
        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#090C12] p-4 lg:col-span-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <p className="text-[11px] text-slate-400">{km ? 'Ping' : 'Ping'}</p>
              <p className="mt-1 font-mono text-base font-bold tabular-nums text-slate-100">
                {livePingMs > 0 ? `${livePingMs} ms` : '—'}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">{km ? 'Jitter' : 'Jitter'}</p>
              <p className="mt-1 font-mono text-base font-bold tabular-nums text-slate-100">
                {latest ? `${latest.jitterMs} ms` : '—'}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">{km ? 'Packet Loss' : 'Packet Loss'}</p>
              <p
                className={`mt-1 font-mono text-base font-bold tabular-nums ${
                  latest && latest.packetLossPct > 0 ? 'text-amber-400' : 'text-emerald-400'
                }`}
              >
                {latest ? `${latest.packetLossPct}%` : '—'}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">{km ? 'Streaming' : 'Streaming'}</p>
              <p className="mt-1 font-mono text-base font-bold text-cyan-400">
                {latest ? latest.streamingQuality : '—'}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3 text-xs">
            <span className="text-slate-400">
              {latest
                ? `${latest.serverLabel} · ${latest.serverLocation} (${latest.testedFrom})`
                : km
                  ? 'ចុច “ចាប់ផ្តើមវាស់ល្បឿន” ដើម្បីមើលទិន្នន័យពិតពីបណ្តាញអ្នក។'
                  : 'Click Start Speed Test to capture real live metrics from your connection.'}
            </span>
            {latest && (
              <span
                className={`font-mono font-semibold tabular-nums ${
                  latest.score >= 75
                    ? 'text-emerald-400'
                    : latest.score >= 45
                      ? 'text-amber-400'
                      : 'text-red-400'
                }`}
              >
                QoS {latest.score}/100
              </span>
            )}
          </div>
        </div>
      </div>

      {/* MPTC / TRC Live Probe Results */}
      {mptcCheck && (
        <div className="mt-4 rounded-lg border border-slate-800 bg-[#090C12] p-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-200">
              {km
                ? 'លទ្ធផលពិនិត្យផ្ទាល់ MPTC & TRC Cambodia'
                : 'Live MPTC & TRC Cambodia Endpoint Probes'}
            </h3>
            <span className="font-mono text-[10px] text-slate-400">
              {new Date(mptcCheck.checkedAt).toLocaleTimeString()}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {mptcCheck.probes.map((probe) => (
              <div
                key={probe.id}
                className={`rounded-lg border p-3 text-xs ${
                  probe.reachable
                    ? 'border-emerald-500/30 bg-emerald-950/30'
                    : 'border-red-500/30 bg-red-950/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-100">{probe.label}</span>
                  {probe.reachable ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      HTTP {probe.statusCode}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-red-400">
                      <XCircle className="h-3.5 w-3.5" />
                      {km ? 'មិនឆ្លើយ' : 'Unreachable'}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 font-mono text-[10px] text-slate-400">{probe.url}</p>
                <div className="mt-2 grid grid-cols-3 gap-2 font-mono text-[11px] tabular-nums text-slate-200">
                  <span>Ping: {probe.avgPingMs !== null ? `${probe.avgPingMs}ms` : '—'}</span>
                  <span>Jitter: {probe.jitterMs !== null ? `${probe.jitterMs}ms` : '—'}</span>
                  <span>Loss: {probe.packetLossPct}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* History */}
      {history.length > 0 && (
        <div className="mt-4 border-t border-slate-800/80 pt-3">
          <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <History className="h-3.5 w-3.5" />
              <span>
                {km
                  ? `ប្រវត្តិវាស់ល្បឿន (${history.length})`
                  : `Speed Test History (${history.length})`}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setHistory([])}
              className="inline-flex items-center gap-1 text-slate-400 hover:text-red-400"
            >
              <Trash2 className="h-3 w-3" />
              <span>{km ? 'សម្អាត' : 'Clear'}</span>
            </button>
          </div>
          <div className="max-h-40 divide-y divide-slate-800/70 overflow-y-auto rounded-lg border border-slate-800 bg-[#090C12] text-[11px]">
            {history.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
              >
                <span className="font-medium text-slate-200">
                  {item.serverLabel}{' '}
                  <span className="font-mono text-[10px] uppercase text-cyan-400">
                    ({item.provider})
                  </span>
                </span>
                <span className="font-mono tabular-nums text-slate-300">
                  <span className="text-emerald-400">↓ {item.downloadMbps}</span> ·{' '}
                  <span className="text-cyan-400">↑ {item.uploadMbps}</span> Mbps · {item.pingMs}ms ·{' '}
                  <span className="text-slate-400">QoS {item.score}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
