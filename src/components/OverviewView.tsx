import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Globe2,
  Laptop,
  Map as MapIcon,
  Maximize2,
  Monitor,
  Newspaper,
  Radar,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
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
import { SEASON_CATALOG, type SeasonThemeSpec } from '../lib/seasonEngine';
import type { LiveThreatIntelPayload } from '../lib/threatIntelLive';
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
import { LiveThreatWallboard } from './LiveThreatWallboard';
import {
  RealisticEarth3D,
  type GlobeArcLink,
  type GlobeNodeMarker,
} from './RealisticEarth3D';
import { RealWorldMap2D } from './RealWorldMap2D';

interface OverviewViewProps {
  postureScore: number;
  threats: ThreatEvent[];
  vulnerabilities: VulnerabilityFinding[];
  nodes: NetworkNode[];
  rules: AlertRule[];
  devices?: EndpointDevice[];
  endpointFindings?: EndpointFileFinding[];
  geoVectors?: GeoAttackVector[];
  liveIntel?: LiveThreatIntelPayload | null;
  liveIntelLoading?: boolean;
  onRefreshLiveIntel?: () => void;
  streamActive: boolean;
  onToggleStream: () => void;
  onNavigate: (section: NavSection) => void;
  onInspectThreat: (threatId: string) => void;
  lang: Language;
  bandwidthTick: number;
  unifiedScans?: UnifiedScanEntry[];
  isCloudSynced?: boolean;
  onClearScanHistory?: () => void;
  activeSeason?: SeasonThemeSpec;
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
  liveIntel = null,
  liveIntelLoading = false,
  onRefreshLiveIntel,
  onNavigate,
  lang,
  unifiedScans = [],
  activeSeason = SEASON_CATALOG['kh-cool'],
}: OverviewViewProps) {
  const km = lang === 'km';
  const [mapPresentation, setMapPresentation] = useState<'darkmatter' | 'satellite' | '2dmap'>(
    'darkmatter'
  );
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [activityRange, setActivityRange] = useState<'7d' | '24h'>('7d');
  const [intelTab, setIntelTab] = useState<'news' | 'kev' | 'vectors' | 'devices'>('news');
  const [deviceFilter, setDeviceFilter] = useState<'all' | 'Attention'>('all');
  const [deviceSearch, setDeviceSearch] = useState('');
  const [wallboardOpen, setWallboardOpen] = useState(false);
  const [realBrowserDevice, setRealBrowserDevice] = useState<RealDeviceProfile | null>(null);
  const [hostSummary, setHostSummary] = useState<HostLiveSummary | null>(null);

  void nodes;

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
          osRelease?: string;
          arch?: string;
          usedMemPct?: number;
          cpuCount?: number;
          uptimeSeconds?: number;
        };
        if (!active) return;
        setHostSummary({
          hostname: data.hostname || 'cyberverse-web-runtime',
          platform: data.platform || 'linux',
          release: data.osRelease || '',
          arch: data.arch || 'x64',
          memoryUsedPct: Math.round(data.usedMemPct ?? 0),
          cpuCount: data.cpuCount ?? 1,
          uptimeSeconds: data.uptimeSeconds ?? 0,
          probeLatencyMs: latency,
          checkedAt: new Date().toISOString().slice(0, 10),
        });
      } catch {
        // Offline mode skips Node host probe
      }
    };
    void probeHost();
    return () => {
      active = false;
    };
  }, []);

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
        liveIntel,
      }),
    [postureScore, threats, vulnerabilities, rules, endpointFindings, geoVectors, unifiedScans, liveIntel]
  );

  const extraIntelTimestamps = useMemo(
    () => [
      ...(liveIntel?.cisaKev.map((k) => k.dateAdded) ?? []),
      ...(liveIntel?.news.map((n) => n.publishedAt) ?? []),
    ],
    [liveIntel]
  );

  const activitySeries = useMemo(
    () =>
      buildThreatActivitySeries({
        threats,
        unifiedScans,
        geoVectors,
        extraTimestamps: extraIntelTimestamps,
        range: activityRange,
      }),
    [threats, unifiedScans, geoVectors, extraIntelTimestamps, activityRange]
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

  const visibleDeviceRows = useMemo(
    () => filterOverviewDevices(allDeviceRows, deviceFilter, deviceSearch),
    [allDeviceRows, deviceFilter, deviceSearch]
  );

  const globeNodes = useMemo<GlobeNodeMarker[]>(() => {
    const hubs: GlobeNodeMarker[] = SOC_DEFENSE_HUBS.map((h) => ({
      id: h.id,
      label: h.city,
      lat: h.lat,
      lon: h.lon,
      color: h.id === 'hub-pnh' ? activeSeason.accentHex : activeSeason.arcSecondaryHex,
      size: h.id === 'hub-pnh' ? 1.35 : 1.0,
      isHub: true,
    }));
    const origins: GlobeNodeMarker[] = geoVectors.slice(0, 14).map((vec) => ({
      id: vec.id,
      label: `${vec.originCity} (${vec.sourceIp})`,
      lat: vec.sourceLat,
      lon: vec.sourceLon,
      color: vec.severity === 'critical' ? '#FF2E63' : activeSeason.accentHex,
      size: 1.05,
      isHub: false,
    }));
    return [...hubs, ...origins];
  }, [geoVectors, activeSeason.accentHex, activeSeason.arcSecondaryHex]);

  const globeArcs = useMemo<GlobeArcLink[]>(() => {
    const liveArcs = geoVectors.slice(0, 14).map((vec) => ({
      id: vec.id,
      fromLat: vec.sourceLat,
      fromLon: vec.sourceLon,
      toLat: vec.targetLat,
      toLon: vec.targetLon,
      color: vec.severity === 'critical' ? '#FF2E63' : activeSeason.accentHex,
      highlighted: vec.severity === 'critical',
    }));
    if (liveArcs.length > 0) return liveArcs;

    const pnh = SOC_DEFENSE_HUBS.find((h) => h.id === 'hub-pnh') ?? SOC_DEFENSE_HUBS[0];
    return SOC_DEFENSE_HUBS.filter((h) => h.id !== pnh.id).map((h) => ({
      id: `backbone-${h.id}`,
      fromLat: h.lat,
      fromLon: h.lon,
      toLat: pnh.lat,
      toLon: pnh.lon,
      color: activeSeason.arcSecondaryHex,
      highlighted: false,
    }));
  }, [geoVectors, activeSeason.accentHex, activeSeason.arcSecondaryHex]);

  // Sparkline geometry
  const chartW = 320;
  const chartH = 88;
  const padX = 10;
  const padTop = 10;
  const padBot = 18;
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

  const activeSignalsTotal = metrics.criticalAlertsCount + metrics.liveCriticalVectorsCount;
  const liveIntelHostValue =
    metrics.liveNewsCount > 0
      ? `${metrics.liveNewsCount}`
      : hostSummary
        ? `${hostSummary.probeLatencyMs}ms`
        : `${allDeviceRows.length}`;

  return (
    <div
      data-keep-dark="true"
      className="relative h-[100dvh] w-full overflow-hidden text-slate-100"
      style={{ backgroundColor: activeSeason.backgroundHex }}
    >
      {/* Persistent Full-Screen 3D Telemetry Canvas */}
      <div
        data-globe-viewport="true"
        className="absolute inset-0 h-full w-full"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 64% 60% at ${drawerOpen ? '40%' : '50%'} 52%, ${activeSeason.glowSoftRgba}, transparent 68%)`,
          }}
        />
        {mapPresentation === '2dmap' ? (
          <RealWorldMap2D
            nodes={globeNodes}
            arcs={globeArcs}
            surfaceStyle="satellite"
            animate={true}
            showDayNight={true}
            heightPx="fill"
            onSelectNode={() => onNavigate('network')}
            ariaLabel="Global 2D Satellite Real World Map"
          />
        ) : (
          <RealisticEarth3D
            nodes={globeNodes}
            arcs={globeArcs}
            surfaceStyle={mapPresentation === 'satellite' ? 'satellite' : 'darkmatter'}
            autoRotate={true}
            useLiveSun={mapPresentation === 'satellite'}
            fullViewport={true}
            cameraShiftX={drawerOpen ? -0.11 : 0}
            accentColor={activeSeason.accentHex}
            monsoonRipples={activeSeason.monsoonRipples}
            initialLon={96}
            initialLat={16}
            ariaLabel={
              mapPresentation === 'satellite'
                ? 'Global 3D Satellite Earth Telemetry Globe'
                : 'Global 3D Dark-Matter Security Telemetry Globe'
            }
            onSelectNode={() => onNavigate('network')}
          />
        )}
      </div>

      {/* Floating Top-Center Controls + Single Inline Telemetry Strip */}
      <div className="pointer-events-none absolute inset-x-0 top-14 z-20 flex flex-col items-center gap-2 px-3 sm:px-6">
        {/* Map View Mode Switcher */}
        <div className="pointer-events-auto inline-flex flex-wrap items-center justify-center gap-1 rounded-full p-1 spatial-glass">
          <div
            role="tablist"
            aria-label="Global map view mode"
            className="inline-flex items-center gap-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mapPresentation === 'darkmatter'}
              onClick={() => setMapPresentation('darkmatter')}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[10.5px] font-medium transition whitespace-nowrap ${
                mapPresentation === 'darkmatter'
                  ? 'bg-white/15 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Radar
                className="h-3 w-3"
                style={mapPresentation === 'darkmatter' ? { color: activeSeason.accentHex } : undefined}
              />
              <span>{km ? 'ងងឹត 3D' : '3D Dark'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mapPresentation === 'satellite'}
              onClick={() => setMapPresentation('satellite')}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[10.5px] font-medium transition whitespace-nowrap ${
                mapPresentation === 'satellite'
                  ? 'bg-white/15 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Globe2
                className="h-3 w-3"
                style={mapPresentation === 'satellite' ? { color: activeSeason.accentHex } : undefined}
              />
              <span>{km ? 'ផ្កាយរណប' : 'Satellite'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mapPresentation === '2dmap'}
              onClick={() => setMapPresentation('2dmap')}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[10.5px] font-medium transition whitespace-nowrap ${
                mapPresentation === '2dmap'
                  ? 'bg-white/15 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <MapIcon
                className="h-3 w-3"
                style={mapPresentation === '2dmap' ? { color: activeSeason.accentHex } : undefined}
              />
              <span>2D Map</span>
            </button>
          </div>

          <span className="h-4 w-px bg-white/12" />

          <button
            type="button"
            onClick={() => onNavigate('network')}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10.5px] font-medium text-slate-300 transition hover:bg-white/10 hover:text-white whitespace-nowrap"
          >
            <span>{km ? 'ពិនិត្យ' : 'Inspect'}</span>
            <ArrowUpRight className="h-3 w-3" />
          </button>

          <button
            type="button"
            onClick={() => setWallboardOpen(true)}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10.5px] font-semibold transition hover:bg-white/12 whitespace-nowrap"
            style={{ color: activeSeason.accentHex }}
          >
            <Maximize2 className="h-3 w-3" />
            <span className="hidden sm:inline">{km ? 'អេក្រង់ធំ' : 'Big Screen'}</span>
          </button>
        </div>

        {/* Single Inline Translucent Telemetry Strip (replaces 4 boxed KPI cards) */}
        <div
          data-snow-surface="telemetry-strip"
          aria-label="Live telemetry metrics strip"
          className="pointer-events-auto flex max-w-full flex-wrap items-center divide-x divide-white/10 overflow-hidden rounded-2xl px-1 py-1.5 spatial-glass sm:flex-nowrap"
        >
          <button
            type="button"
            onClick={() => onNavigate('aegis')}
            className="flex items-center gap-2.5 px-3.5 py-1 text-left transition hover:bg-white/5 sm:px-4"
          >
            <span className="text-[10.5px] font-medium text-slate-400 whitespace-nowrap">
              {km ? 'សុវត្ថិភាព' : 'Security Posture'}
            </span>
            <span className="font-mono text-sm font-bold tabular-nums text-emerald-400">
              {metrics.postureScore}%
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('threats')}
            className="flex items-center gap-2.5 px-3.5 py-1 text-left transition hover:bg-white/5 sm:px-4"
          >
            <span className="text-[10.5px] font-medium text-slate-400 whitespace-nowrap">
              {km ? 'សញ្ញាណគំរាម' : 'Active Signals'}
            </span>
            <span
              className={`font-mono text-sm font-bold tabular-nums ${
                activeSignalsTotal > 0 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {activeSignalsTotal}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('vulnerabilities')}
            className="flex items-center gap-2.5 px-3.5 py-1 text-left transition hover:bg-white/5 sm:px-4"
          >
            <span className="text-[10.5px] font-medium text-slate-400 whitespace-nowrap">
              {km ? 'ទប់ស្កាត់' : 'Blocked & Mitigated'}
            </span>
            <span
              className="font-mono text-sm font-bold tabular-nums"
              style={{ color: activeSeason.accentHex }}
            >
              {metrics.blockedMitigatedCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('network')}
            className="flex items-center gap-2.5 px-3.5 py-1 text-left transition hover:bg-white/5 sm:px-4"
          >
            <span className="text-[10.5px] font-medium text-slate-400 whitespace-nowrap">
              {km ? 'ព័ត៌មានផ្ទាល់' : 'Live Intel & Host'}
            </span>
            <span className="font-mono text-sm font-bold tabular-nums text-white">
              {liveIntelHostValue}
            </span>
            {metrics.liveSourcesOnline > 0 && (
              <span className="hidden font-mono text-[9.5px] text-emerald-400 md:inline">
                {metrics.liveSourcesOnline} SRC
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Subtle Bottom-Left Geo Telemetry Status (only clear text over open space) */}
      <div className="pointer-events-none absolute bottom-20 left-5 z-10 hidden max-w-xs lg:block">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400/80">
          {km ? 'ទិន្នន័យ Geo-IP ពិត' : 'Verified Geo Telemetry'}
        </p>
        <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-slate-100">
          <span style={{ color: activeSeason.accentHex }}>{geoVectors.length}</span>{' '}
          {km ? 'ខ្សែតភ្ជាប់ផ្ទាល់' : 'active paths'}
          {metrics.liveKevTotal > 0 && (
            <span className="text-slate-400">
              {' '}
              · {metrics.liveKevTotal.toLocaleString()} KEV
            </span>
          )}
        </p>
      </div>

      {/* Collapsible Right Intel Drawer */}
      <aside
        aria-label="Collapsible intelligence drawer"
        className={`fixed bottom-20 right-3 top-28 z-20 flex transition-transform duration-300 ease-out sm:right-4 ${
          drawerOpen ? 'translate-x-0' : 'translate-x-[calc(100%-36px)]'
        }`}
      >
        {/* Collapse / Expand Edge Handle */}
        <button
          type="button"
          onClick={() => setDrawerOpen((prev) => !prev)}
          aria-expanded={drawerOpen}
          title={drawerOpen ? (km ? 'បង្រួមផ្ទាំងព័ត៌មាន' : 'Collapse Intel Drawer') : (km ? 'បើកផ្ទាំងព័ត៌មាន' : 'Expand Intel Drawer')}
          className="mt-6 flex h-16 w-9 shrink-0 items-center justify-center rounded-l-2xl border-r-0 spatial-glass text-slate-200 transition hover:text-white"
        >
          {drawerOpen ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>

        {/* Drawer Body */}
        <div
          data-snow-surface="intel-drawer"
          className="flex h-full w-[min(86vw,356px)] flex-col overflow-hidden rounded-2xl spatial-glass"
        >
          {/* Drawer Header */}
          <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
            <div className="min-w-0">
              <h2 className="truncate font-display text-xs font-bold uppercase tracking-[0.08em] text-white">
                {km ? 'មជ្ឈមណ្ឌលព័ត៌មាន & AEGIS' : 'AEGIS & Live Intel'}
              </h2>
              <p className="truncate font-mono text-[10px] text-slate-400">
                {metrics.liveSourcesOnline > 0
                  ? `${metrics.liveSourcesOnline} ${km ? 'ប្រភពសកម្ម' : 'feeds synced'} · ${metrics.liveKevTotal.toLocaleString()} KEV`
                  : km
                    ? 'ទិន្នន័យសុវត្ថិភាពផ្ទាល់'
                    : 'Real-time defense telemetry'}
              </p>
            </div>
            {onRefreshLiveIntel && (
              <button
                type="button"
                onClick={onRefreshLiveIntel}
                disabled={liveIntelLoading}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/5 text-slate-200 transition hover:bg-white/12 disabled:opacity-50"
                title={km ? 'ធ្វើបច្ចុប្បន្នភាពទិន្នន័យ' : 'Sync Live Feeds'}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${liveIntelLoading ? 'animate-spin' : ''}`}
                  style={{ color: activeSeason.accentHex }}
                />
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
            {/* AEGIS ZERO Anti-AI Defense Status */}
            <section aria-label="AEGIS ZERO Anti-AI Defense Status" className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-300">
                  {km ? 'ស្ថានភាព AEGIS ZERO' : 'AEGIS ZERO Status'}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('aegis')}
                  className="inline-flex items-center gap-0.5 font-mono text-[10px] font-medium hover:underline"
                  style={{ color: activeSeason.accentHex }}
                >
                  <span>{km ? 'បើក Lab' : 'Open Lab'}</span>
                  <ArrowUpRight className="h-2.5 w-2.5" />
                </button>
              </div>

              <div className="space-y-2">
                <div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">{km ? 'សុវត្ថិភាព' : 'Posture'}</span>
                    <span className="font-mono font-semibold tabular-nums text-emerald-400">
                      {metrics.postureScore}%
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${metrics.postureScore}%`,
                        background: `linear-gradient(90deg, #10b981, ${activeSeason.accentHex})`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">{km ? 'ច្បាប់ការពារ' : 'Protections'}</span>
                    <span
                      className="font-mono font-semibold tabular-nums"
                      style={{ color: activeSeason.accentHex }}
                    >
                      {metrics.activeProtectionsCount}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.max(10, metrics.activeProtectionsCount * 8))}%`,
                        background: `linear-gradient(90deg, ${activeSeason.accentHex}, ${activeSeason.arcSecondaryHex})`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">{km ? 'ការឆ្លើយតប' : 'Auto Response'}</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-200">
                      {metrics.automatedResponsePct}%
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${metrics.automatedResponsePct}%`,
                        background: `linear-gradient(90deg, ${activeSeason.arcSecondaryHex}, #10b981)`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 truncate font-mono text-[10px] text-slate-400 pt-0.5">
                <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" />
                <span className="truncate">
                  {hostSummary
                    ? `${hostSummary.hostname} · ${hostSummary.cpuCount}c · ${hostSummary.probeLatencyMs}ms`
                    : realBrowserDevice
                      ? realBrowserDevice.fingerprintLabel
                      : 'Live client telemetry active'}
                </span>
              </div>
            </section>

            {/* Threat Activity Over Time Sparkline */}
            <section
              aria-label="Threat Activity Over Time"
              className="border-t border-white/10 pt-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-300">
                  {km ? 'សកម្មភាពតាមពេល' : 'Threat Activity'}
                </span>
                <div className="inline-flex rounded-full border border-white/12 bg-black/25 p-0.5 font-mono text-[9.5px]">
                  <button
                    type="button"
                    onClick={() => setActivityRange('7d')}
                    className={`rounded-full px-2 py-0.5 transition ${
                      activityRange === '7d' ? 'bg-white/15 text-white' : 'text-slate-400'
                    }`}
                  >
                    7D
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivityRange('24h')}
                    className={`rounded-full px-2 py-0.5 transition ${
                      activityRange === '24h' ? 'bg-white/15 text-white' : 'text-slate-400'
                    }`}
                  >
                    24H
                  </button>
                </div>
              </div>

              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="h-24 w-full overflow-visible"
                role="img"
                aria-label="Real threat and scan activity timeline"
              >
                <defs>
                  <linearGradient id="spatialAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={activeSeason.accentHex} stopOpacity="0.32" />
                    <stop offset="100%" stopColor={activeSeason.accentHex} stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {[0.33, 0.66, 1].map((t) => (
                  <line
                    key={t}
                    x1={padX}
                    y1={padTop + t * (chartH - padTop - padBot)}
                    x2={chartW - padX}
                    y2={padTop + t * (chartH - padTop - padBot)}
                    stroke="rgba(255,255,255,0.07)"
                    strokeDasharray="3 3"
                  />
                ))}
                {areaPath && <path d={areaPath} fill="url(#spatialAreaGrad)" />}
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke={activeSeason.accentHex}
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                )}
                {chartPoints.map((pt, i) => (
                  <g key={`${pt.label}-${i}`}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={pt.count > 0 ? 2.6 : 1.6}
                      fill={pt.count > 0 ? activeSeason.accentHex : '#475569'}
                    />
                    <text
                      x={pt.x}
                      y={chartH - 3}
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize="8.5"
                      className="font-mono"
                    >
                      {pt.label}
                    </text>
                  </g>
                ))}
              </svg>
            </section>

            {/* Live News / CISA KEV / Vectors / Devices Tabs */}
            <section className="border-t border-white/10 pt-3 space-y-2.5">
              <div
                role="tablist"
                aria-label="Intelligence drawer tabs"
                className="grid grid-cols-4 gap-1 rounded-xl border border-white/10 bg-black/25 p-1 font-mono text-[9.5px]"
              >
                {(
                  [
                    ['news', km ? 'ព័ត៌មាន' : 'News'],
                    ['kev', 'KEV'],
                    ['vectors', 'IPs'],
                    ['devices', km ? 'ម៉ាស៊ីន' : 'Hosts'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={intelTab === id}
                    onClick={() => setIntelTab(id)}
                    className={`rounded-lg py-1 font-semibold transition whitespace-nowrap ${
                      intelTab === id
                        ? 'bg-white/15 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {intelTab === 'news' && (
                <div className="space-y-2">
                  {!liveIntel || liveIntel.news.length === 0 ? (
                    <p className="py-4 text-center text-[11px] text-slate-400">
                      {liveIntelLoading
                        ? km
                          ? 'កំពុងទាញយកព័ត៌មាន...'
                          : 'Fetching live security news...'
                        : km
                          ? 'ចុច Refresh ដើម្បីទាញយកព័ត៌មាន។'
                          : 'Click Refresh to sync live news feeds.'}
                    </p>
                  ) : (
                    liveIntel.news.slice(0, 6).map((story) => (
                      <a
                        key={story.id}
                        href={story.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group block rounded-xl border border-white/[0.07] bg-white/[0.03] p-2.5 transition hover:border-white/20 hover:bg-white/[0.06]"
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[9.5px]">
                          <span
                            className="inline-flex items-center gap-1 font-semibold uppercase"
                            style={{ color: activeSeason.accentHex }}
                          >
                            <Newspaper className="h-2.5 w-2.5" />
                            {story.source}
                          </span>
                          <span className="tabular-nums text-slate-500">
                            {story.publishedAt.slice(0, 10)}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11.5px] font-medium leading-snug text-slate-100 group-hover:text-white">
                          {story.title}
                        </p>
                        <span className="mt-1 inline-flex items-center gap-1 font-mono text-[9.5px] text-slate-400 group-hover:text-slate-200">
                          {km ? 'អានអត្ថបទ' : 'Read advisory'}
                          <ExternalLink className="h-2.5 w-2.5" />
                        </span>
                      </a>
                    ))
                  )}
                </div>
              )}

              {intelTab === 'kev' && (
                <div className="space-y-2">
                  {!liveIntel || liveIntel.cisaKev.length === 0 ? (
                    <p className="py-4 text-center text-[11px] text-slate-400">
                      {km ? 'មិនទាន់មាន CISA KEV ទេ។' : 'No CISA KEV advisories loaded.'}
                    </p>
                  ) : (
                    liveIntel.cisaKev.slice(0, 6).map((kev) => (
                      <button
                        key={kev.cveID}
                        type="button"
                        onClick={() => onNavigate('vulnerabilities')}
                        className="w-full rounded-xl border border-white/[0.07] bg-white/[0.03] p-2.5 text-left transition hover:border-amber-400/35 hover:bg-white/[0.06]"
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[9.5px]">
                          <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                            <ShieldAlert className="h-2.5 w-2.5" />
                            {kev.cveID}
                          </span>
                          <span className="tabular-nums text-slate-500">{kev.dateAdded}</span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11.5px] font-medium text-slate-100">
                          {kev.vulnerabilityName}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[9.5px] text-slate-400">
                          {kev.vendorProject} · {kev.product}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              )}

              {intelTab === 'vectors' && (
                <div className="space-y-1.5">
                  {geoVectors.length === 0 ? (
                    <p className="py-4 text-center text-[11px] text-slate-400">
                      {km ? 'មិនទាន់មានសញ្ញាណ IP ផ្ទាល់ទេ។' : 'No active Geo-IP vectors yet.'}
                    </p>
                  ) : (
                    geoVectors.slice(0, 8).map((vec) => (
                      <button
                        key={vec.id}
                        type="button"
                        onClick={() => onNavigate('network')}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-2.5 py-2 text-left transition hover:border-white/20 hover:bg-white/[0.06]"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-mono text-[10.5px]">
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                vec.severity === 'critical'
                                  ? 'bg-rose-400'
                                  : vec.severity === 'high'
                                    ? 'bg-amber-300'
                                    : 'bg-cyan-400'
                              }`}
                            />
                            <span className="truncate font-semibold text-slate-100">
                              {vec.sourceIp}
                            </span>
                          </div>
                          <p className="truncate font-mono text-[9.5px] text-slate-400">
                            {vec.originCountry} · {vec.vectorType}
                          </p>
                        </div>
                        <ArrowUpRight className="h-3 w-3 shrink-0 text-slate-500" />
                      </button>
                    ))
                  )}
                </div>
              )}

              {intelTab === 'devices' && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                      <input
                        type="search"
                        value={deviceSearch}
                        onChange={(e) => setDeviceSearch(e.target.value)}
                        placeholder={km ? 'ស្វែងរក...' : 'Filter hosts...'}
                        className="w-full rounded-lg border border-white/10 bg-black/30 py-1 pl-6 pr-2 text-[11px] text-slate-100 placeholder:text-slate-500 focus:border-white/30 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDeviceFilter((prev) => (prev === 'all' ? 'Attention' : 'all'))
                      }
                      className={`rounded-lg border px-2 py-1 font-mono text-[9.5px] font-semibold transition ${
                        deviceFilter === 'Attention'
                          ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                          : 'border-white/10 bg-black/25 text-slate-400'
                      }`}
                    >
                      {deviceFilter === 'Attention' ? 'WARN' : 'ALL'}
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {visibleDeviceRows.length === 0 ? (
                      <p className="py-3 text-center text-[11px] text-slate-400">
                        {km ? 'មិនមានឧបករណ៍ត្រូវគ្នាទេ។' : 'No matching endpoints.'}
                      </p>
                    ) : (
                      visibleDeviceRows.slice(0, 6).map((row) => (
                        <button
                          key={row.id}
                          type="button"
                          onClick={() => onNavigate('endpoint')}
                          className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-2.5 py-2 text-left transition hover:border-white/20"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {row.sourceKind === 'browser' ? (
                              <Laptop
                                className="h-3.5 w-3.5 shrink-0"
                                style={{ color: activeSeason.accentHex }}
                              />
                            ) : row.sourceKind === 'host' ? (
                              <Server className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            ) : (
                              <Monitor className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-[11px] font-medium text-slate-100">
                                {row.name}
                              </p>
                              <p className="truncate font-mono text-[9.5px] text-slate-400">
                                {row.osLabel}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                              row.status === 'Active' ? 'bg-emerald-400' : 'bg-amber-400'
                            }`}
                          />
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </aside>

      {wallboardOpen && (
        <LiveThreatWallboard
          vectors={geoVectors}
          liveIntel={liveIntel}
          onRefreshIntel={onRefreshLiveIntel}
          fullscreen
          onClose={() => setWallboardOpen(false)}
          lang={lang}
        />
      )}
    </div>
  );
}
