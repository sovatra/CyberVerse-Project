import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  Filter,
  Laptop,
  Monitor,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { SOC_DEFENSE_HUBS } from '../lib/geoTelemetry';
import {
  buildThreatActivitySeries,
  computeOverviewMetrics,
  endpointDeviceToOverviewRow,
  filterOverviewDevices,
  type OverviewDeviceRow,
} from '../lib/overviewTelemetry';
import { detectCurrentRealDevice, type RealDeviceProfile } from '../lib/realDeviceDetector';
import type { UnifiedScanEntry } from '../lib/realWorkspace';
import type {
  AlertRule,
  EndpointDevice,
  EndpointFileFinding,
  GeoAttackVector,
  Language,
  NavSection,
  NetworkNode,
  ThreatEvent,
  VulnerabilityFinding,
} from '../lib/types';
import {
  RealisticEarth3D,
  type GlobeArcLink,
  type GlobeNodeMarker,
} from './RealisticEarth3D';

interface OverviewViewProps {
  postureScore: number;
  threats: ThreatEvent[];
  vulnerabilities: VulnerabilityFinding[];
  nodes: NetworkNode[];
  rules: AlertRule[];
  devices?: EndpointDevice[];
  endpointFindings?: EndpointFileFinding[];
  geoVectors?: GeoAttackVector[];
  streamActive: boolean;
  onToggleStream: () => void;
  onNavigate: (section: NavSection) => void;
  onInspectThreat: (threatId: string) => void;
  lang: Language;
  bandwidthTick: number;
  unifiedScans?: UnifiedScanEntry[];
  isCloudSynced?: boolean;
  onClearScanHistory?: () => void;
}

interface HostLiveSummary {
  hostname: string;
  platform: string;
  release: string;
  arch: string;
  memoryUsedPct: number;
  cpuCount: number;
  uptimeSeconds: number;
  probeLatencyMs: number;
  checkedAt: string;
}

function buildSmoothSvgPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export function OverviewView({
  postureScore,
  threats,
  vulnerabilities,
  nodes,
  rules,
  devices = [],
  endpointFindings = [],
  geoVectors = [],
  onNavigate,
  lang,
  unifiedScans = [],
}: OverviewViewProps) {
  const km = lang === 'km';
  const [activityRange, setActivityRange] = useState<'7d' | '24h'>('7d');
  const [deviceFilter, setDeviceFilter] = useState<'all' | 'Active' | 'Attention'>('all');
  const [deviceScope, setDeviceScope] = useState<'all' | 'local'>('all');
  const [deviceSearch, setDeviceSearch] = useState('');
  const [realBrowserDevice, setRealBrowserDevice] = useState<RealDeviceProfile | null>(null);
  const [hostSummary, setHostSummary] = useState<HostLiveSummary | null>(null);

  useEffect(() => {
    let active = true;
    void detectCurrentRealDevice().then((profile) => {
      if (active) setRealBrowserDevice(profile);
    });

    const probeHost = async () => {
      const started = performance.now();
      try {
        const resp = await fetch('/api/system/live');
        if (!resp.ok) return;
        const latency = Math.max(1, Math.round(performance.now() - started));
        const data = (await resp.json()) as {
          hostname?: string;
          platform?: string;
          release?: string;
          arch?: string;
          memory?: { usedPercent?: number };
          cpus?: { count?: number };
          uptimeSeconds?: number;
        };
        if (!active) return;
        setHostSummary({
          hostname: data.hostname || 'localhost',
          platform: data.platform || 'linux',
          release: data.release || '',
          arch: data.arch || 'x64',
          memoryUsedPct: Math.round(data.memory?.usedPercent ?? 0),
          cpuCount: data.cpus?.count ?? 1,
          uptimeSeconds: data.uptimeSeconds ?? 0,
          probeLatencyMs: latency,
          checkedAt: new Date().toISOString().slice(0, 10),
        });
      } catch {
        // Offline/serverless mode gracefully skips Node host probe
      }
    };
    void probeHost();
    return () => {
      active = false;
    };
  }, []);

  void nodes;

  const metrics = useMemo(
    () =>
      computeOverviewMetrics({
        postureScore,
        threats,
        vulnerabilities,
        rules,
        endpointFindings,
        geoVectors,
        unifiedScans,
      }),
    [postureScore, threats, vulnerabilities, rules, endpointFindings, geoVectors, unifiedScans]
  );

  const activitySeries = useMemo(
    () =>
      buildThreatActivitySeries({
        threats,
        unifiedScans,
        range: activityRange,
      }),
    [threats, unifiedScans, activityRange]
  );

  const allDeviceRows = useMemo<OverviewDeviceRow[]>(() => {
    const rows: OverviewDeviceRow[] = [];
    if (realBrowserDevice) {
      rows.push({
        id: 'real-this-browser',
        name: `${realBrowserDevice.osLabel} (${realBrowserDevice.browserLabel})`,
        osLabel: `${realBrowserDevice.osLabel} ${realBrowserDevice.osVersion}`.trim(),
        user: realBrowserDevice.isDesktopShell ? 'desktop-app' : 'current-operator',
        riskLevel: realBrowserDevice.online ? 'Low' : 'Medium',
        lastScan: new Date().toISOString().slice(0, 10),
        status: 'Active',
        sourceKind: 'browser',
      });
    }
    if (hostSummary) {
      rows.push({
        id: 'real-node-host',
        name: hostSummary.hostname,
        osLabel: `${hostSummary.platform} ${hostSummary.release}`.trim(),
        user: `host · ${hostSummary.cpuCount}c · ${hostSummary.memoryUsedPct}% RAM`,
        riskLevel: hostSummary.memoryUsedPct > 90 ? 'High' : 'Low',
        lastScan: hostSummary.checkedAt,
        status: hostSummary.memoryUsedPct > 90 ? 'Attention' : 'Active',
        sourceKind: 'host',
      });
    }
    for (const dev of devices) {
      rows.push(endpointDeviceToOverviewRow(dev, endpointFindings));
    }
    return rows;
  }, [realBrowserDevice, hostSummary, devices, endpointFindings]);

  const visibleDeviceRows = useMemo(() => {
    const scoped =
      deviceScope === 'local'
        ? allDeviceRows.filter((r) => r.sourceKind !== 'registered')
        : allDeviceRows;
    return filterOverviewDevices(scoped, deviceFilter, deviceSearch);
  }, [allDeviceRows, deviceScope, deviceFilter, deviceSearch]);

  // Real 3D Globe markers from SOC Hubs + genuine GeoAttackVectors
  const globeNodes = useMemo<GlobeNodeMarker[]>(() => {
    const hubs: GlobeNodeMarker[] = SOC_DEFENSE_HUBS.map((h) => ({
      id: h.id,
      label: h.city,
      lat: h.lat,
      lon: h.lon,
      color: '#10B981',
      size: 1.0,
      isHub: true,
    }));
    const origins: GlobeNodeMarker[] = geoVectors.slice(0, 8).map((vec) => ({
      id: vec.id,
      label: `${vec.originCity} (${vec.sourceIp})`,
      lat: vec.sourceLat,
      lon: vec.sourceLon,
      color: vec.severity === 'critical' ? '#F87171' : '#0EA5E9',
      size: 1.15,
      isHub: false,
    }));
    return [...hubs, ...origins];
  }, [geoVectors]);

  const globeArcs = useMemo<GlobeArcLink[]>(
    () =>
      geoVectors.slice(0, 8).map((vec) => ({
        id: vec.id,
        fromLat: vec.sourceLat,
        fromLon: vec.sourceLon,
        toLat: vec.targetLat,
        toLon: vec.targetLon,
        color: vec.severity === 'critical' ? '#F87171' : '#10B981',
        highlighted: vec.severity === 'critical',
      })),
    [geoVectors]
  );

  // Spline Chart Coordinates
  const chartW = 380;
  const chartH = 128;
  const padX = 14;
  const padTop = 18;
  const padBot = 22;
  const maxBucket = Math.max(4, ...activitySeries.map((b) => b.count));
  const chartPoints = activitySeries.map((bucket, i) => {
    const x =
      activitySeries.length > 1
        ? padX + (i / (activitySeries.length - 1)) * (chartW - padX * 2)
        : chartW / 2;
    const ratio = bucket.count / maxBucket;
    const y = padTop + (1 - ratio) * (chartH - padTop - padBot);
    return { x, y, count: bucket.count, label: bucket.label };
  });
  const linePath = buildSmoothSvgPath(chartPoints);
  const areaPath =
    chartPoints.length > 0
      ? `${linePath} L ${chartPoints[chartPoints.length - 1].x.toFixed(1)} ${(chartH - padBot).toFixed(1)} L ${chartPoints[0].x.toFixed(1)} ${(chartH - padBot).toFixed(1)} Z`
      : '';
  const peakPoint = chartPoints.reduce(
    (best, cur) => (cur.count >= best.count ? cur : best),
    chartPoints[0] ?? { x: 0, y: 0, count: 0, label: '' }
  );

  const attentionCount = allDeviceRows.filter((r) => r.status === 'Attention').length;

  return (
    <div className="space-y-5">
      {/* TOP GRID: AEGIS Status (left 5 cols) + 4 Real KPIs & Threat Activity Over Time (right 7 cols) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left Card: AEGIS ZERO Anti-AI Defense Status */}
        <section
          aria-label="AEGIS ZERO Anti-AI Defense Status"
          className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0E131B] p-5 xl:col-span-5"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-slate-100 sm:text-[15px]">
                {km ? 'ស្ថានភាពការពារ AEGIS ZERO' : 'AEGIS ZERO Anti-AI Defense Status'}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('aegis')}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 hover:underline"
              >
                <span>{km ? 'បើក AEGIS' : 'Open'}</span>
                <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {/* Bar 1: Current Posture */}
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-300">
                    {km ? 'សុវត្ថិភាពបច្ចុប្បន្ន' : 'Current Posture'}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-emerald-400">
                    {metrics.postureScore}%
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                    style={{ width: `${metrics.postureScore}%` }}
                  />
                </div>
              </div>

              {/* Bar 2: Active Protections */}
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-300">
                    {km ? 'ច្បាប់ & ស្កេនការពារសកម្ម' : 'Active Protections'}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-cyan-400">
                    {metrics.activeProtectionsCount}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-sky-400 transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.max(12, metrics.activeProtectionsCount * 8))}%`,
                    }}
                  />
                </div>
              </div>

              {/* Bar 3: Automated Response */}
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-300">
                    {km ? 'ការឆ្លើយតប & ដោះស្រាយ' : 'Automated Response'}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-slate-200">
                    {metrics.totalTrackedIssues > 0
                      ? `${metrics.mitigatedCount}/${metrics.totalTrackedIssues}`
                      : km
                        ? 'រួចរាល់'
                        : 'Ready (0 open)'}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-500"
                    style={{ width: `${metrics.automatedResponsePct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3.5 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>
                {hostSummary
                  ? `${hostSummary.hostname} · ${hostSummary.platform} (${hostSummary.arch})`
                  : realBrowserDevice
                    ? realBrowserDevice.fingerprintLabel
                    : km
                      ? 'ឧបករណ៍កំពុងការពារ'
                      : 'Live client telemetry active'}
              </span>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('tls')}
              className="font-mono text-cyan-400 hover:underline"
            >
              {km ? 'តេស្ត TLS ផ្ទាល់' : 'Run TLS Audit →'}
            </button>
          </div>
        </section>

        {/* Right Side (7 cols): Top 4 Real KPIs + Threat Activity Over Time */}
        <div className="flex flex-col gap-4 xl:col-span-7">
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            {/* KPI 1 */}
            <button
              type="button"
              onClick={() => onNavigate('threats')}
              className="rounded-xl border border-slate-800 bg-[#0E131B] p-4 text-left transition-colors hover:border-slate-700"
            >
              <p className="text-[11px] font-medium text-slate-400">
                {km ? 'ការជូនដំណឹងធ្ងន់ធ្ងរ' : 'Critical Alerts'}
              </p>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="font-mono text-2xl font-bold tabular-nums text-slate-50">
                  {metrics.criticalAlertsCount}
                </span>
                <span
                  className={`font-mono text-[11px] font-semibold ${
                    metrics.criticalAlertsCount > 0 ? 'text-red-400' : 'text-emerald-400'
                  }`}
                >
                  {metrics.criticalAlertsCount > 0 ? 'ACTIVE' : 'CLEAR'}
                </span>
              </div>
            </button>

            {/* KPI 2 */}
            <button
              type="button"
              onClick={() => onNavigate('endpoint')}
              className="rounded-xl border border-slate-800 bg-[#0E131B] p-4 text-left transition-colors hover:border-slate-700"
            >
              <p className="text-[11px] font-medium text-slate-400">
                {km ? 'ល្បឿន Host API' : 'Avg Host Latency'}
              </p>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="font-mono text-2xl font-bold tabular-nums text-slate-50">
                  {hostSummary ? `${hostSummary.probeLatencyMs}ms` : 'Local'}
                </span>
                <span className="font-mono text-[11px] font-semibold text-emerald-400">
                  {hostSummary ? `${hostSummary.cpuCount}c` : 'OK'}
                </span>
              </div>
            </button>

            {/* KPI 3 */}
            <button
              type="button"
              onClick={() => onNavigate('vulnerabilities')}
              className="rounded-xl border border-slate-800 bg-[#0E131B] p-4 text-left transition-colors hover:border-slate-700"
            >
              <p className="text-[11px] font-medium text-slate-400">
                {km ? 'បានដោះស្រាយ / បិទ' : 'Threats Mitigated'}
              </p>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="font-mono text-2xl font-bold tabular-nums text-slate-50">
                  {metrics.mitigatedCount}
                </span>
                <span className="font-mono text-[11px] font-semibold text-emerald-400">
                  {metrics.automatedResponsePct}%
                </span>
              </div>
            </button>

            {/* KPI 4 */}
            <button
              type="button"
              onClick={() => onNavigate('threats')}
              className="rounded-xl border border-slate-800 bg-[#0E131B] p-4 text-left transition-colors hover:border-slate-700"
            >
              <p className="text-[11px] font-medium text-slate-400">
                {km ? 'កំពុងស៊ើបអង្កេត' : 'Active Investigations'}
              </p>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="font-mono text-2xl font-bold tabular-nums text-slate-50">
                  {metrics.activeInvestigationsCount}
                </span>
                <span className="font-mono text-[11px] font-semibold text-cyan-400">
                  LIVE
                </span>
              </div>
            </button>
          </div>

          {/* Threat Activity Over Time Panel */}
          <section
            aria-label="Threat Activity Over Time"
            className="flex flex-1 flex-col justify-between rounded-xl border border-slate-800 bg-[#0E131B] p-4 sm:p-5"
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
              <div className="space-y-3 md:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-semibold text-slate-100">
                    {km ? 'សកម្មភាពគំរាមកំហែងតាមពេល' : 'Threat Activity Over Time'}
                  </h2>
                  <select
                    aria-label="Activity timeframe"
                    value={activityRange}
                    onChange={(e) => setActivityRange(e.target.value as '7d' | '24h')}
                    className="rounded-lg border border-slate-700/80 bg-[#090C12] px-2.5 py-1 text-[11px] font-medium text-slate-200 focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="7d">{km ? '7 ថ្ងៃ' : '7 Days'}</option>
                    <option value="24h">{km ? '24 ម៉ោង' : '24 Hours'}</option>
                  </select>
                </div>

                <div className="space-y-2 border-t border-slate-800/80 pt-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">{km ? 'ការវាយប្រហារចូល' : 'Incoming'}</span>
                    <span className="font-mono font-semibold tabular-nums text-emerald-400">
                      {metrics.incomingRatioPct}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">{km ? 'បានទប់ស្កាត់' : 'Blocked'}</span>
                    <span className="font-mono font-semibold tabular-nums text-cyan-400">
                      {metrics.blockedRatioPct}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">{km ? 'ស្កេនសុវត្ថិភាព' : 'Scans Run'}</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-300">
                      {unifiedScans.length}
                    </span>
                  </div>
                </div>
              </div>

              <div className="relative md:col-span-7">
                {activitySeries.every((b) => b.count === 0) && (
                  <div className="pointer-events-none absolute inset-x-4 top-5 flex justify-center">
                    <span className="rounded-md border border-slate-800 bg-[#090C12]/90 px-2.5 py-1 text-[10px] font-medium text-slate-400">
                      {km
                        ? 'មិនទាន់មានព្រឹត្តិការណ៍ស្កេន — សូមស្កេន AEGIS ឬ TLS Audit'
                        : '0 live scan events recorded — run AEGIS or TLS Audit'}
                    </span>
                  </div>
                )}
                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="h-32 w-full overflow-visible"
                  role="img"
                  aria-label="Real threat and scan activity timeline"
                >
                  <defs>
                    <linearGradient id="obsidianAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.02" />
                    </linearGradient>
                    <linearGradient id="obsidianLineGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#0EA5E9" />
                      <stop offset="100%" stopColor="#10B981" />
                    </linearGradient>
                  </defs>

                  {[0.25, 0.5, 0.75, 1].map((t) => {
                    const y = padTop + t * (chartH - padTop - padBot);
                    return (
                      <line
                        key={t}
                        x1={padX}
                        y1={y}
                        x2={chartW - padX}
                        y2={y}
                        stroke="#1E293B"
                        strokeDasharray="3 3"
                        strokeWidth="1"
                      />
                    );
                  })}

                  {areaPath && <path d={areaPath} fill="url(#obsidianAreaGrad)" />}
                  {linePath && (
                    <path
                      d={linePath}
                      fill="none"
                      stroke="url(#obsidianLineGrad)"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  )}

                  {chartPoints.map((pt, idx) => (
                    <g key={pt.label + idx}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={pt.count > 0 && pt === peakPoint ? 4 : 2.5}
                        fill={pt.count > 0 ? '#10B981' : '#334155'}
                        stroke="#0E131B"
                        strokeWidth="1.5"
                      />
                      <text
                        x={pt.x}
                        y={chartH - 5}
                        textAnchor="middle"
                        fill="#64748B"
                        fontSize="9"
                        className="font-mono"
                      >
                        {pt.label}
                      </text>
                    </g>
                  ))}

                  {peakPoint.count > 0 && (
                    <g transform={`translate(${Math.min(chartW - 58, Math.max(8, peakPoint.x - 24))}, ${Math.max(2, peakPoint.y - 20)})`}>
                      <rect
                        width="48"
                        height="16"
                        rx="4"
                        fill="#101622"
                        stroke="#334155"
                        strokeWidth="1"
                      />
                      <text
                        x="24"
                        y="11"
                        textAnchor="middle"
                        fill="#E2E8F0"
                        fontSize="9"
                        fontWeight="600"
                        className="font-mono"
                      >
                        {peakPoint.count} evt
                      </text>
                    </g>
                  )}
                </svg>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* BOTTOM GRID: Global Threat Telemetry Map (left 5 cols) + Endpoint Security Status Table (right 7 cols) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left: Dark 3D Globe Telemetry Map */}
        <section
          aria-label="Global Threat Telemetry Map"
          className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0E131B] p-5 xl:col-span-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-slate-100 sm:text-[15px]">
              {km ? 'ផែនទីគំរាមកំហែងសកល 3D' : 'Global Threat Telemetry Map'}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('network')}
              className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-[#090C12] px-2.5 py-1 text-[11px] font-medium text-cyan-400 hover:border-cyan-500/50"
            >
              <span>{km ? 'បើក 3D & Ports' : 'Inspect Network'}</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          <div
            data-globe-viewport="true"
            className="relative mt-3 overflow-hidden rounded-xl border border-slate-800/80 bg-[#06090F]"
          >
            <RealisticEarth3D
              nodes={globeNodes}
              arcs={globeArcs}
              surfaceStyle="tactical"
              autoRotate={true}
              heightPx={268}
              initialLon={96}
              initialLat={14}
              ariaLabel="Global 3D Security Telemetry Globe"
              onSelectNode={() => onNavigate('network')}
            />
            <div className="pointer-events-none absolute left-3 top-3 rounded-lg border border-slate-800 bg-[#090C12]/90 px-2.5 py-1.5 text-[10px]">
              <span className="block font-medium text-slate-400">
                {km ? 'ទិន្នន័យ Geo-IP ពិត' : 'Verified Geo Telemetry'}
              </span>
              <span className="font-mono font-semibold text-emerald-400">
                {geoVectors.length} {km ? 'ខ្សែតភ្ជាប់' : 'active paths'}
              </span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-800 pt-3.5">
            <div>
              <p className="text-[11px] font-medium text-slate-400">
                {km ? 'ការវាយប្រហារចូល' : 'Incoming Threats'}
              </p>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-400"
                  style={{ width: `${Math.max(8, metrics.incomingRatioPct)}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between font-mono text-[11px]">
                <span className="text-slate-200">{metrics.incomingThreatCount} events</span>
                <span className="text-emerald-400">{metrics.incomingRatioPct}%</span>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-medium text-slate-400">
                {km ? 'បានទប់ស្កាត់ & ដោះស្រាយ' : 'Blocked & Mitigated'}
              </p>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-red-400"
                  style={{ width: `${Math.max(8, metrics.blockedRatioPct)}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between font-mono text-[11px]">
                <span className="text-slate-200">{metrics.blockedMitigatedCount} resolved</span>
                <span className="text-cyan-400">{metrics.blockedRatioPct}%</span>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Structured Endpoint Security Status Table (Real Local + Host + Registered Devices) */}
        <section
          aria-label="Endpoint Security Status"
          className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0E131B] p-5 xl:col-span-7"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm font-semibold text-slate-100 sm:text-[15px]">
                  {km ? 'ស្ថានភាពសុវត្ថិភាពឧបករណ៍' : 'Endpoint Security Status'}
                </h2>
                <span className="font-mono text-[11px] text-emerald-400">
                  ({allDeviceRows.length})
                </span>
              </div>

              <select
                aria-label="Endpoint scope"
                value={deviceScope}
                onChange={(e) => setDeviceScope(e.target.value as 'all' | 'local')}
                className="rounded-lg border border-slate-700/80 bg-[#090C12] px-2.5 py-1 text-[11px] font-medium text-slate-200 focus:border-emerald-500 focus:outline-none"
              >
                <option value="all">{km ? 'ឧបករណ៍ពិតទាំងអស់' : 'All Real Endpoints'}</option>
                <option value="local">{km ? 'ឧបករណ៍នេះផ្ទាល់' : 'This Machine Only'}</option>
              </select>
            </div>

            {/* Filter Controls + Inline Table Search */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDeviceFilter('all')}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                    deviceFilter === 'all'
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-800 bg-[#090C12] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>{km ? 'ទាំងអស់' : 'All'}</span>
                  <span className="font-mono">{allDeviceRows.length}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeviceFilter('Attention')}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                    deviceFilter === 'Attention'
                      ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                      : 'border-slate-800 bg-[#090C12] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Filter className="h-3 w-3" />
                  <span>{km ? 'ត្រូវត្រួតពិនិត្យ' : 'Attention'}</span>
                  {attentionCount > 0 && <span className="font-mono">{attentionCount}</span>}
                </button>
              </div>

              <div className="relative w-full sm:w-52">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  type="search"
                  value={deviceSearch}
                  onChange={(e) => setDeviceSearch(e.target.value)}
                  placeholder={km ? 'ស្វែងរកឧបករណ៍...' : 'Filter'}
                  aria-label="Filter endpoint status table"
                  className="w-full rounded-lg border border-slate-800 bg-[#090C12] py-1 pl-8 pr-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Structured Table */}
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] font-medium text-slate-400">
                    <th className="py-2.5 pr-3">{km ? 'ឧបករណ៍' : 'Device Name'}</th>
                    <th className="px-3 py-2.5">OS</th>
                    <th className="px-3 py-2.5">{km ? 'អ្នកប្រើ / ទិន្នន័យ' : 'Operator'}</th>
                    <th className="px-3 py-2.5">{km ? 'ហានិភ័យ' : 'Risk Level'}</th>
                    <th className="px-3 py-2.5">{km ? 'ស្កេនចុងក្រោយ' : 'Last Scan'}</th>
                    <th className="pl-3 py-2.5 text-right">{km ? 'ស្ថានភាព' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {visibleDeviceRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                        {km
                          ? 'មិនមានឧបករណ៍ត្រូវនឹងការស្វែងរកទេ។ ចូលទៅ Endpoints ដើម្បីភ្ជាប់ ឬស្កេន។'
                          : 'No endpoints match your filter. Open Endpoints & Shield to inspect or register real machines.'}
                      </td>
                    </tr>
                  ) : (
                    visibleDeviceRows.slice(0, 7).map((row) => (
                      <tr
                        key={row.id}
                        onClick={() => onNavigate('endpoint')}
                        className="cursor-pointer transition-colors hover:bg-[#131A26]"
                      >
                        <td className="py-2.5 pr-3 font-medium text-slate-100 whitespace-nowrap">
                          <span className="inline-flex items-center gap-2">
                            {row.sourceKind === 'browser' ? (
                              <Laptop className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                            ) : row.sourceKind === 'host' ? (
                              <Server className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            ) : (
                              <Monitor className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            )}
                            <span className="max-w-[170px] truncate">{row.name}</span>
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-slate-300 whitespace-nowrap">
                          {row.osLabel}
                        </td>
                        <td className="px-3 py-2.5 text-slate-400 whitespace-nowrap">
                          {row.user}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span
                            className={`inline-flex rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${
                              row.riskLevel === 'High'
                                ? 'bg-red-500/20 text-red-300'
                                : row.riskLevel === 'Medium'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            {row.riskLevel}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] tabular-nums text-slate-400 whitespace-nowrap">
                          {row.lastScan}
                        </td>
                        <td className="pl-3 py-2.5 text-right whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                row.status === 'Active' ? 'bg-emerald-400' : 'bg-amber-400'
                              }`}
                            />
                            <span className={row.status === 'Active' ? 'text-emerald-300' : 'text-amber-300'}>
                              {row.status}
                            </span>
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 text-[11px] text-slate-400">
            <span>
              {km
                ? 'រកឃើញឧបករណ៍ពិតដោយស្វ័យប្រវត្តិ (Browser API & Live Host Telemetry)'
                : 'Auto-populated from live client hardware APIs & real host telemetry'}
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('mobile')}
                className="inline-flex items-center gap-1 text-cyan-400 hover:underline"
              >
                <Smartphone className="h-3 w-3" />
                <span>{km ? 'ទូរស័ព្ទ' : 'Mobile Shield'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('endpoint')}
                className="inline-flex items-center gap-1 font-medium text-emerald-400 hover:underline"
              >
                <ShieldCheck className="h-3 w-3" />
                <span>{km ? 'ស្កេនឯកសារ / Host' : 'Run Real Scan →'}</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Compact Real Tool Action Strip (No simulated panels or fake sparklines) */}
      <section aria-label="Direct live defense tools" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate('aegis')}
          className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0E131B] px-4 py-3 text-left transition hover:border-emerald-500/45"
        >
          <span className="flex items-center gap-3">
            <ShieldAlert className="h-4 w-4 text-emerald-400" />
            <span>
              <span className="block text-xs font-semibold text-slate-100">
                {km ? 'AEGIS ZERO · ស្កេនប្រឆាំង AI' : 'AEGIS ZERO · Anti-AI Probe'}
              </span>
              <span className="block text-[11px] text-slate-400">
                {km ? 'ស្កេន Website, Logs & Prompt Injection ផ្ទាល់' : 'Scan live domains, AI bots & prompt injection'}
              </span>
            </span>
          </span>
          <ArrowUpRight className="h-4 w-4 text-slate-500" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('itspro')}
          className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0E131B] px-4 py-3 text-left transition hover:border-cyan-500/45"
        >
          <span className="flex items-center gap-3">
            <Cpu className="h-4 w-4 text-cyan-400" />
            <span>
              <span className="block text-xs font-semibold text-slate-100">
                {km ? '43 មុខងារជួសជុលសុវត្ថិភាព' : '43 Real OS & Hardware Repairs'}
              </span>
              <span className="block text-[11px] text-slate-400">
                {km ? 'Commands ជួសជុលពិតឥតបាត់ទិន្នន័យ (Win/Mac/Linux)' : 'Safe non-destructive Windows, macOS & Linux commands'}
              </span>
            </span>
          </span>
          <ArrowUpRight className="h-4 w-4 text-slate-500" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('toolkit')}
          className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0E131B] px-4 py-3 text-left transition hover:border-cyan-500/45"
        >
          <span className="flex items-center gap-3">
            <Activity className="h-4 w-4 text-cyan-400" />
            <span>
              <span className="block text-xs font-semibold text-slate-100">
                {km ? 'តេស្តល្បឿន WiFi & Breach Check' : 'Live WiFi Speed & Breach Audit'}
              </span>
              <span className="block text-[11px] text-slate-400">
                {km ? 'Speedtest + MPTC និងពិនិត្យពាក្យសម្ងាត់ Leak' : 'Real Speedtest + MPTC QoS & HIBP k-anonymity check'}
              </span>
            </span>
          </span>
          <ArrowUpRight className="h-4 w-4 text-slate-500" />
        </button>
      </section>
    </div>
  );
}
