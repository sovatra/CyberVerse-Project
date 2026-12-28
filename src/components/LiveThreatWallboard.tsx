import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronRight,
  Copy,
  Crosshair,
  ExternalLink,
  Globe2,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Satellite,
  ShieldAlert,
  Sparkles,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import type { CisaKevItem, LiveThreatIntelPayload } from '../lib/threatIntelLive';
import { SOC_DEFENSE_HUBS } from '../lib/geoTelemetry';
import {
  WALLBOARD_REGIONS,
  buildSimulatedReplayCampaign,
  buildSocPlaybookSnippets,
  computeActiveThreatSignatures,
  computeFeedBreakdown,
  computeKevAdvisoriesRank,
  computeTopOriginCountries,
  computeVelocitySparkline,
  deduplicateFeedVectors,
  enrichVectorWithMitre,
  filterVectorsByWallboardRegion,
  formatIndicatorTimestamp,
  getCountryIsoCode,
  getDarkMatterArcTone,
  isoToFlagEmoji,
  type WallboardRegionId,
} from '../lib/threatWallboard';
import type { GeoAttackVector, Language, Severity } from '../lib/types';
import { RealisticEarth3D, type GlobeArcLink, type GlobeNodeMarker } from './RealisticEarth3D';
import { RealWorldMap2D } from './RealWorldMap2D';
import {
  ThreatGlobe3D,
  type ThreatGlobeFocusTarget,
  type ThreatGlobeHoverPayload,
} from './ThreatGlobe3D';

interface LiveThreatWallboardProps {
  vectors?: GeoAttackVector[];
  liveIntel?: LiveThreatIntelPayload | null;
  fullscreen?: boolean;
  onClose?: () => void;
  onOpenFullscreen?: () => void;
  onRefreshIntel?: () => void;
  lang?: Language;
}

interface AbuseLookupResult {
  ip: string;
  networkName?: string;
  cidr?: string;
  handle?: string;
  country?: string;
  abuseEmail?: string;
  abusePhone?: string;
  ptr?: string | null;
  source?: string;
  rdapUrl?: string;
  reportDraft?: string;
  error?: string;
}

const SEV_BADGE_CLASS: Record<Severity, string> = {
  critical: 'text-rose-200 border-rose-400/45 bg-rose-500/20',
  high: 'text-cyan-200 border-cyan-400/45 bg-cyan-500/20',
  medium: 'text-sky-200 border-sky-400/40 bg-sky-500/15',
  low: 'text-emerald-200 border-emerald-400/40 bg-emerald-500/15',
  info: 'text-slate-200 border-white/20 bg-white/10',
};

const GLASS_SURFACE =
  'border border-white/[0.11] bg-[#060C18]/65 backdrop-blur-md shadow-[0_14px_40px_-16px_rgba(0,0,0,0.88)]';

function formatWallClock(date: Date): { time: string; tzOffset: string; tzName: string } {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  const offsetMin = -date.getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '-';
  const absH = String(Math.floor(Math.abs(offsetMin) / 60)).padStart(2, '0');
  const absM = String(Math.abs(offsetMin) % 60).padStart(2, '0');
  const tzName = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  return {
    time: `${hh}:${mm}:${ss}`,
    tzOffset: `UTC${sign}${absH}:${absM}`,
    tzName,
  };
}

export function LiveThreatWallboard({
  vectors: externalVectors = [],
  liveIntel: externalIntel = null,
  fullscreen = false,
  onClose,
  onOpenFullscreen,
  onRefreshIntel,
  lang = 'en',
}: LiveThreatWallboardProps) {
  const km = lang === 'km';
  const rootRef = useRef<HTMLDivElement | null>(null);

  const [internalIntel, setInternalIntel] = useState<LiveThreatIntelPayload | null>(null);
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [region, setRegion] = useState<WallboardRegionId>('all');
  const [feedFilter, setFeedFilter] = useState<'all' | 'botnet' | 'scan'>('all');
  const [severityFilter, setSeverityFilter] = useState<Severity | null>(null);
  const [countryFilter, setCountryFilter] = useState<string | null>(null);
  const [signatureFilter, setSignatureFilter] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<'attacks' | 'advisories'>('attacks');

  const [paused, setPaused] = useState(false);
  const [showPanels, setShowPanels] = useState(true);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);
  const [webglFallback, setWebglFallback] = useState(false);
  const [mapSurfaceMode, setMapSurfaceMode] = useState<'darkmatter-3d' | 'satellite-3d' | 'worldmap-2d'>('darkmatter-3d');
  const [useLiveSun, setUseLiveSun] = useState(true);
  const [worldMapStyle, setWorldMapStyle] = useState<'satellite' | 'darkmatter'>('satellite');
  const [viewportHeight, setViewportHeight] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight : 680
  );

  const [selectedVectorId, setSelectedVectorId] = useState<string | null>(null);
  const [selectedKev, setSelectedKev] = useState<CisaKevItem | null>(null);
  const [hoverPayload, setHoverPayload] = useState<ThreatGlobeHoverPayload | null>(null);
  const [focusTarget, setFocusTarget] = useState<ThreatGlobeFocusTarget | null>({
    lat: 16,
    lon: 24,
    zoom: 1,
    key: 'init',
  });
  const [nowTick, setNowTick] = useState(() => new Date());

  // Explicitly labeled Simulation / Replay Wave mode
  const [simulationActive, setSimulationActive] = useState(false);
  const [simulationWaveStep, setSimulationWaveStep] = useState(1);
  const [simAnchorMs, setSimAnchorMs] = useState(() => Date.now());

  // SOC Playbook & RDAP lookup state
  const [playbookTab, setPlaybookTab] = useState<'iptables' | 'ufw' | 'cloudflareWaf'>('iptables');
  const [copiedPlaybook, setCopiedPlaybook] = useState(false);
  const [abuseLoading, setAbuseLoading] = useState(false);
  const [abuseResult, setAbuseResult] = useState<AbuseLookupResult | null>(null);
  const [copiedDraft, setCopiedDraft] = useState(false);

  const activeIntel = externalIntel ?? internalIntel;

  const loadLiveIntel = useCallback(
    async (force = false) => {
      if (force && onRefreshIntel) {
        onRefreshIntel();
      }
      setFetching(true);
      setFetchError('');
      try {
        const res = await fetch(`/api/threat-intel/live${force ? '?refresh=1' : ''}`, {
          cache: force ? 'no-store' : 'default',
        });
        if (!res.ok) {
          setFetchError(`Feed unavailable (HTTP ${res.status})`);
          return;
        }
        const json = (await res.json()) as LiveThreatIntelPayload;
        setInternalIntel(json);
      } catch {
        setFetchError(km ? 'មិនអាចភ្ជាប់ទិន្នន័យផ្ទាល់បានទេ' : 'Unable to reach live threat feeds.');
      } finally {
        setFetching(false);
      }
    },
    [km, onRefreshIntel]
  );

  useEffect(() => {
    if (!externalIntel) {
      void loadLiveIntel(false);
    }
  }, [externalIntel, loadLiveIntel]);

  // Live clock tick (1s cadence)
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Periodic campaign progression while Replay Mode is enabled and no simulated row is locked open
  useEffect(() => {
    if (!simulationActive || paused || selectedVectorId?.startsWith('SIM-WAVE-')) return;
    const id = window.setInterval(() => {
      setSimulationWaveStep((s) => s + 1);
    }, 4500);
    return () => window.clearInterval(id);
  }, [simulationActive, paused, selectedVectorId]);

  // ESC closes inspector first, then fullscreen dialog
  useEffect(() => {
    if (!fullscreen || !onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedVectorId || selectedKev) {
          setSelectedVectorId(null);
          setSelectedKev(null);
          setAbuseResult(null);
        } else if (!document.fullscreenElement) {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen, onClose, selectedKev, selectedVectorId]);

  useEffect(() => {
    const onFsChange = () => setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!fullscreen) return;
    const updateH = () => setViewportHeight(Math.max(420, window.innerHeight));
    updateH();
    window.addEventListener('resize', updateH);
    return () => window.removeEventListener('resize', updateH);
  }, [fullscreen]);

  const toggleBrowserFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (rootRef.current?.requestFullscreen) {
        await rootRef.current.requestFullscreen();
      }
    } catch {
      // Sandboxed preview already fills 100% fixed viewport
    }
  };

  const simVectors = useMemo(() => {
    if (!simulationActive) return [];
    return buildSimulatedReplayCampaign(simulationWaveStep, simAnchorMs);
  }, [simulationActive, simulationWaveStep, simAnchorMs]);

  const allVectors = useMemo(() => {
    const merged = [...simVectors, ...(activeIntel?.vectors ?? []), ...externalVectors];
    const seen = new Set<string>();
    return merged.filter((v) => {
      if (seen.has(v.id)) return false;
      seen.add(v.id);
      return true;
    });
  }, [activeIntel, externalVectors, simVectors]);

  const cisaKev = activeIntel?.cisaKev ?? [];

  const filteredVectors = useMemo(() => {
    let list = filterVectorsByWallboardRegion(allVectors, region);
    if (feedFilter === 'botnet') list = list.filter((v) => v.vectorType === 'Botnet C2');
    if (feedFilter === 'scan') {
      list = list.filter((v) => v.vectorType === 'Sensor Scan' || v.vectorType === 'Redis Scan');
    }
    if (severityFilter) {
      list = list.filter((v) => v.severity === severityFilter);
    }
    if (countryFilter) {
      const cf = countryFilter.toLowerCase();
      list = list.filter((v) => v.originCountry.toLowerCase() === cf);
    }
    if (signatureFilter) {
      const sf = signatureFilter.toLowerCase();
      list = list.filter(
        (v) =>
          v.originCity.toLowerCase().includes(sf) ||
          v.vectorType.toLowerCase().includes(sf) ||
          v.protocol.toLowerCase().includes(sf)
      );
    }
    return list;
  }, [allVectors, countryFilter, feedFilter, region, severityFilter, signatureFilter]);

  const groupedFeedRows = useMemo(
    () => deduplicateFeedVectors(filteredVectors),
    [filteredVectors]
  );

  const activeThreatRanks = useMemo(
    () => computeActiveThreatSignatures(allVectors, 5),
    [allVectors]
  );
  const kevAdvisoryRanks = useMemo(() => computeKevAdvisoriesRank(cisaKev, 5), [cisaKev]);

  const topCountries = useMemo(() => computeTopOriginCountries(allVectors, 5), [allVectors]);
  const feedBreakdown = useMemo(
    () => computeFeedBreakdown(allVectors, cisaKev),
    [allVectors, cisaKev]
  );

  const sparklineValues = useMemo(
    () => computeVelocitySparkline(filteredVectors, nowTick.getTime(), simulationActive),
    [filteredVectors, nowTick, simulationActive]
  );
  const sparklinePeak = useMemo(() => Math.max(1, ...sparklineValues), [sparklineValues]);

  const selectedVector = useMemo(
    () => allVectors.find((v) => v.id === selectedVectorId) ?? null,
    [allVectors, selectedVectorId]
  );

  const hoveredVector = useMemo(
    () => (hoverPayload?.vectorId ? allVectors.find((v) => v.id === hoverPayload.vectorId) ?? null : null),
    [allVectors, hoverPayload]
  );

  const selectedMitre = useMemo(
    () => (selectedVector ? enrichVectorWithMitre(selectedVector) : null),
    [selectedVector]
  );

  const playbookSnippets = useMemo(
    () =>
      selectedVector || selectedKev
        ? buildSocPlaybookSnippets(selectedVector, selectedKev)
        : null,
    [selectedKev, selectedVector]
  );

  const onlineFeedCount = useMemo(
    () => (activeIntel?.sources ?? []).filter((s) => s.status === 'ok').length,
    [activeIntel]
  );

  const handleSelectRegion = (next: WallboardRegionId) => {
    setRegion(next);
    setCountryFilter(null);
    const meta = WALLBOARD_REGIONS.find((r) => r.id === next) ?? WALLBOARD_REGIONS[0];
    setFocusTarget({
      lat: meta.centerLat,
      lon: meta.centerLon,
      zoom: meta.zoom,
      key: `region-${next}-${Date.now()}`,
    });
  };

  const selectVectorAndFocus = (vecId: string | null) => {
    setSelectedVectorId(vecId);
    setSelectedKev(null);
    setAbuseResult(null);
    if (vecId) {
      const targetVec = allVectors.find((v) => v.id === vecId);
      if (targetVec) {
        setFocusTarget({
          lat: targetVec.sourceLat,
          lon: targetVec.sourceLon,
          zoom: 1.45,
          key: `vec-${vecId}-${Date.now()}`,
        });
      }
    }
  };

  const handleLookupAbuse = async (ip: string) => {
    setAbuseLoading(true);
    setAbuseResult(null);
    setCopiedDraft(false);
    try {
      const res = await fetch('/api/defense/abuse-contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ip,
          summary: `Observed defensive threat telemetry indicator (${ip}) inside CyberVerse Threat Map.`,
        }),
      });
      const json = (await res.json()) as AbuseLookupResult;
      if (!res.ok) {
        setAbuseResult({ ip, error: json.error || `Lookup failed (HTTP ${res.status})` });
      } else {
        setAbuseResult(json);
      }
    } catch {
      setAbuseResult({ ip, error: 'Unable to query RDAP abuse contact right now.' });
    } finally {
      setAbuseLoading(false);
    }
  };

  const handleCopyPlaybook = async () => {
    if (!playbookSnippets) return;
    try {
      await navigator.clipboard.writeText(playbookSnippets[playbookTab]);
      setCopiedPlaybook(true);
      window.setTimeout(() => setCopiedPlaybook(false), 1800);
    } catch {
      setCopiedPlaybook(false);
    }
  };

  const handleCopyDraft = async () => {
    if (!abuseResult?.reportDraft) return;
    try {
      await navigator.clipboard.writeText(abuseResult.reportDraft);
      setCopiedDraft(true);
      window.setTimeout(() => setCopiedDraft(false), 1800);
    } catch {
      setCopiedDraft(false);
    }
  };

  const clock = formatWallClock(nowTick);
  const activeRegionMeta = WALLBOARD_REGIONS.find((r) => r.id === region) ?? WALLBOARD_REGIONS[0];

  const sparkSvgPoints = useMemo(() => {
    const w = 132;
    const h = 24;
    const pts = sparklineValues.map((val, idx) => {
      const x = (idx / Math.max(1, sparklineValues.length - 1)) * w;
      const y = h - 2 - (val / Math.max(1, sparklinePeak)) * (h - 5);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return { line: pts.join(' '), area: `0,${h} ${pts.join(' ')} ${w},${h}` };
  }, [sparklinePeak, sparklineValues]);

  // Realistic 3D Satellite Earth & 2D Real World Map markers/arcs from live vectors + SOC Hubs
  const globeMapNodes = useMemo<GlobeNodeMarker[]>(() => {
    const hubs: GlobeNodeMarker[] = SOC_DEFENSE_HUBS.map((h) => ({
      id: h.id,
      label: h.city,
      lat: h.lat,
      lon: h.lon,
      color: '#22D3EE',
      size: 1.05,
      isHub: true,
    }));
    const origins: GlobeNodeMarker[] = filteredVectors.slice(0, 18).map((v) => ({
      id: v.id,
      label: v.originCity || v.originCountry,
      lat: v.sourceLat,
      lon: v.sourceLon,
      color: getDarkMatterArcTone(v.severity, v.vectorType).hex,
      size: v.id === selectedVectorId ? 1.32 : 1.05,
      isHub: false,
    }));
    return [...hubs, ...origins];
  }, [filteredVectors, selectedVectorId]);

  const globeMapArcs = useMemo<GlobeArcLink[]>(
    () =>
      filteredVectors.slice(0, 18).map((v) => ({
        id: v.id,
        fromLat: v.sourceLat,
        fromLon: v.sourceLon,
        toLat: v.targetLat,
        toLon: v.targetLon,
        color: getDarkMatterArcTone(v.severity, v.vectorType).hex,
        highlighted: v.id === selectedVectorId,
      })),
    [filteredVectors, selectedVectorId]
  );

  const resolvedMapHeight = fullscreen ? viewportHeight : 680;
  const effectiveMode = webglFallback ? 'worldmap-2d' : mapSurfaceMode;

  const shellClasses = fullscreen
    ? 'fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#03060D] text-slate-100'
    : 'relative flex h-[680px] w-full flex-col overflow-hidden rounded-2xl border border-white/[0.11] bg-[#03060D] text-slate-100 shadow-2xl';

  const hasActiveFilter = Boolean(
    countryFilter || signatureFilter || severityFilter || feedFilter !== 'all'
  );

  return (
    <div
      ref={rootRef}
      data-testid="live-threat-wallboard"
      data-globe-viewport="true"
      data-wallboard-mode={effectiveMode}
      role={fullscreen ? 'dialog' : 'region'}
      aria-modal={fullscreen || undefined}
      aria-label={km ? 'ផែនទីគំរាមកំហែងសកល 3D Dark-Matter & Satellite' : 'CyberVerse Global Threat Map'}
      className={shellClasses}
    >
      <div className="relative flex-1 overflow-hidden">
        {/* Subtle atmospheric backdrop radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_44%_46%,rgba(34,211,238,0.10),rgba(255,46,99,0.03)_42%,transparent_72%)]"
        />

        {/* FULL-BLEED INTERACTIVE 3D DARK-MATTER GLOBE, 3D SATELLITE EARTH, OR 2D REAL WORLD MAP */}
        {effectiveMode === 'darkmatter-3d' ? (
          <ThreatGlobe3D
            vectors={filteredVectors}
            selectedVectorId={selectedVectorId}
            hoveredVectorId={hoverPayload?.vectorId ?? null}
            paused={paused}
            focusTarget={focusTarget}
            showLabels={showPanels}
            onSelectVector={(id) => selectVectorAndFocus(id)}
            onHoverChange={setHoverPayload}
            onWebGLUnavailable={() => setWebglFallback(true)}
          />
        ) : effectiveMode === 'satellite-3d' ? (
          <RealisticEarth3D
            nodes={globeMapNodes}
            arcs={globeMapArcs}
            surfaceStyle="satellite"
            autoRotate={!paused}
            useLiveSun={useLiveSun}
            heightPx={resolvedMapHeight}
            initialLon={focusTarget?.lon ?? 96}
            initialLat={focusTarget?.lat ?? 16}
            focusTarget={focusTarget}
            calloutText={selectedVector ? `${selectedVector.originCity} (${selectedVector.sourceIp})` : null}
            calloutLatLon={
              selectedVector
                ? { lat: selectedVector.sourceLat, lon: selectedVector.sourceLon }
                : null
            }
            calloutAccent="#22D3EE"
            ariaLabel={km ? 'ផែនដី 3D Satellite ផ្ទាល់' : 'Interactive 3D Satellite Earth Threat Map'}
            onSelectNode={(id) => {
              if (allVectors.some((v) => v.id === id)) {
                selectVectorAndFocus(id);
              }
            }}
            onWebGLUnavailable={() => setWebglFallback(true)}
          />
        ) : (
          <RealWorldMap2D
            nodes={globeMapNodes}
            arcs={globeMapArcs}
            surfaceStyle={worldMapStyle}
            animate={!paused}
            showDayNight={useLiveSun}
            heightPx={fullscreen ? 'fill' : 680}
            focusTarget={focusTarget}
            calloutText={selectedVector ? `${selectedVector.originCity} (${selectedVector.sourceIp})` : null}
            calloutLatLon={
              selectedVector
                ? { lat: selectedVector.sourceLat, lon: selectedVector.sourceLon }
                : null
            }
            calloutAccent="#22D3EE"
            onSelectNode={(id) => {
              if (allVectors.some((v) => v.id === id)) {
                selectVectorAndFocus(id);
              }
            }}
            ariaLabel={km ? 'ផែនទីពិភពលោក 2D ផ្ទាល់' : 'Interactive 2D Real World Threat Map'}
          />
        )}

        {/* HOVER ENRICHMENT GLASS TOOLTIP */}
        {hoverPayload && (hoveredVector || hoverPayload.country) && (
          <div
            className="pointer-events-none absolute z-30 rounded-lg border border-cyan-400/35 bg-[#060C18]/80 px-2.5 py-1.5 font-mono text-[10.5px] text-slate-100 shadow-xl backdrop-blur-md"
            style={{
              left: Math.min(hoverPayload.x + 14, 980),
              top: Math.max(66, hoverPayload.y - 32),
            }}
          >
            {hoveredVector ? (
              <div className="space-y-0.5">
                <p className="flex items-center gap-1.5 font-semibold text-white">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: getDarkMatterArcTone(
                        hoveredVector.severity,
                        hoveredVector.vectorType
                      ).hex,
                    }}
                  />
                  <span>
                    {isoToFlagEmoji(getCountryIsoCode(hoveredVector.originCountry))}{' '}
                    {hoveredVector.vectorType} · {hoveredVector.sourceIp}
                  </span>
                </p>
                <p className="text-[10px] text-cyan-200/80">
                  {hoveredVector.originCountry} → {hoveredVector.targetCity} · Click arc to inspect
                </p>
              </div>
            ) : (
              <span>
                {isoToFlagEmoji(getCountryIsoCode(hoverPayload.country || ''))}{' '}
                {hoverPayload.country}
              </span>
            )}
          </div>
        )}

        {/* TOP FLOATING GLASS BAR */}
        <div className="pointer-events-none absolute left-3 right-3 top-3 z-20 flex flex-wrap items-center gap-2 lg:right-[336px]">
          <div
            className={`pointer-events-auto flex items-center gap-2.5 rounded-xl px-3.5 py-2 ${GLASS_SURFACE}`}
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-cyan-400/35 bg-cyan-500/15 text-cyan-300">
              <Globe2 className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <p className="text-xs font-semibold tracking-tight text-slate-50 whitespace-nowrap">
                CyberVerse <span className="font-normal text-cyan-300">3D Threat Globe</span>
              </p>
              <p className="font-mono text-[10px] tabular-nums text-slate-300/80 whitespace-nowrap">
                {clock.time} {clock.tzOffset} · {clock.tzName.split('/').pop()?.replace(/_/g, ' ')}
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Threat map visualization style"
            className={`pointer-events-auto inline-flex items-center gap-0.5 rounded-xl p-1 ${GLASS_SURFACE}`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={effectiveMode === 'darkmatter-3d'}
              onClick={() => {
                setWebglFallback(false);
                setMapSurfaceMode('darkmatter-3d');
              }}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                effectiveMode === 'darkmatter-3d'
                  ? 'bg-cyan-500/25 text-cyan-100'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Globe2 className="h-3 w-3 shrink-0" />
              <span>{km ? '3D ងងឹត' : '3D Dark Matter'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={effectiveMode === 'satellite-3d'}
              onClick={() => {
                setWebglFallback(false);
                setMapSurfaceMode('satellite-3d');
              }}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                effectiveMode === 'satellite-3d'
                  ? 'bg-emerald-500/25 text-emerald-100'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Satellite className="h-3 w-3 shrink-0" />
              <span>{km ? 'ផ្កាយរណប 3D' : '3D Satellite'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={effectiveMode === 'worldmap-2d'}
              onClick={() => setMapSurfaceMode('worldmap-2d')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                effectiveMode === 'worldmap-2d'
                  ? 'bg-sky-500/25 text-sky-100'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <MapIcon className="h-3 w-3 shrink-0" />
              <span>{km ? 'ផែនទី 2D' : '2D World Map'}</span>
            </button>
          </div>

          {effectiveMode !== 'darkmatter-3d' && (
            <div
              className={`pointer-events-auto flex items-center gap-1 rounded-xl p-1 ${GLASS_SURFACE}`}
            >
              <button
                type="button"
                aria-pressed={useLiveSun}
                onClick={() => setUseLiveSun((prev) => !prev)}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  useLiveSun
                    ? 'bg-amber-500/20 text-amber-200'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Sun className="h-3 w-3 shrink-0" />
                <span>{useLiveSun ? (km ? 'ថ្ងៃ/យប់' : 'Live Sun') : 'Flat Light'}</span>
              </button>
              {effectiveMode === 'worldmap-2d' && (
                <button
                  type="button"
                  onClick={() =>
                    setWorldMapStyle((prev) => (prev === 'satellite' ? 'darkmatter' : 'satellite'))
                  }
                  className="rounded-lg px-2 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap"
                >
                  {worldMapStyle === 'satellite' ? 'Satellite' : 'Dark Atlas'}
                </button>
              )}
            </div>
          )}

          <div
            className={`pointer-events-auto flex items-center gap-1 rounded-xl p-1 ${GLASS_SURFACE}`}
          >
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              title={paused ? 'Resume globe rotation & streams' : 'Pause globe rotation'}
              className="rounded-lg p-1.5 text-slate-200 transition-colors hover:bg-white/10 hover:text-cyan-200"
              aria-label={paused ? 'Resume animation' : 'Pause animation'}
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => void loadLiveIntel(true)}
              disabled={fetching}
              title="Refresh live public threat feeds"
              className="rounded-lg p-1.5 text-slate-200 transition-colors hover:bg-white/10 hover:text-cyan-200 disabled:opacity-50"
              aria-label="Refresh live threat feeds"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${fetching ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedVectorId(null);
                setSelectedKev(null);
                handleSelectRegion('all');
              }}
              title="Reset globe orbit and filters"
              className="rounded-lg p-1.5 text-slate-200 transition-colors hover:bg-white/10 hover:text-cyan-200"
              aria-label="Reset map view"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowPanels((p) => !p)}
              title={showPanels ? 'Hide floating HUD panels' : 'Show floating HUD panels'}
              className="rounded-lg p-1.5 text-slate-200 transition-colors hover:bg-white/10 hover:text-cyan-200"
              aria-label={showPanels ? 'Hide telemetry panels' : 'Show telemetry panels'}
            >
              {showPanels ? (
                <PanelRightClose className="h-3.5 w-3.5" />
              ) : (
                <PanelRightOpen className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              aria-pressed={simulationActive}
              onClick={() => {
                setSimulationActive((prev) => {
                  const next = !prev;
                  if (next) setSimAnchorMs(Date.now());
                  return next;
                });
                setSimulationWaveStep((s) => s + 1);
              }}
              title="Trigger a simulated DDoS / Ransomware attack wave for live demonstration"
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                simulationActive
                  ? 'border border-rose-400/50 bg-rose-500/20 text-rose-200'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Sparkles className="h-3 w-3" />
              <span>{simulationActive ? 'Stop Replay' : 'Replay Wave'}</span>
            </button>

            {fullscreen ? (
              <button
                type="button"
                onClick={() => void toggleBrowserFullscreen()}
                title={isBrowserFullscreen ? 'Exit browser fullscreen' : 'Fill monitor'}
                className="rounded-lg p-1.5 text-slate-200 transition-colors hover:bg-white/10 hover:text-cyan-200"
                aria-label={
                  isBrowserFullscreen ? 'Exit browser fullscreen' : 'Enter browser fullscreen'
                }
              >
                {isBrowserFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
              </button>
            ) : (
              onOpenFullscreen && (
                <button
                  type="button"
                  onClick={onOpenFullscreen}
                  className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/20 px-2.5 py-1 text-[11px] font-semibold text-cyan-100 transition-colors hover:bg-cyan-500/30 whitespace-nowrap"
                >
                  <Maximize2 className="h-3 w-3" />
                  <span>{km ? 'អេក្រង់ធំ' : 'Big Screen'}</span>
                </button>
              )
            )}

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:border-rose-400/40 hover:bg-rose-500/20 hover:text-rose-100 whitespace-nowrap"
                aria-label={km ? 'បិទអេក្រង់ធំ' : 'Exit Big Screen'}
              >
                <X className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{km ? 'បិទ' : 'Exit'}</span>
              </button>
            )}
          </div>

          {simulationActive && (
            <span className="pointer-events-auto rounded-lg border border-rose-400/45 bg-rose-950/75 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-rose-200 backdrop-blur-md whitespace-nowrap">
              DEMO REPLAY · SIMULATED
            </span>
          )}

          {hasActiveFilter && (
            <div
              className={`pointer-events-auto flex items-center gap-2 rounded-lg px-2.5 py-1 text-[11px] text-cyan-100 whitespace-nowrap ${GLASS_SURFACE}`}
            >
              <Crosshair className="h-3.5 w-3.5 text-cyan-300" />
              <span className="font-mono text-[10.5px]">
                {[
                  severityFilter ? `Severity:${severityFilter.toUpperCase()}` : null,
                  countryFilter,
                  signatureFilter,
                  feedFilter !== 'all' ? (feedFilter === 'botnet' ? 'Botnet C2' : 'Sensor Scans') : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
              <button
                type="button"
                onClick={() => {
                  setCountryFilter(null);
                  setSignatureFilter(null);
                  setSeverityFilter(null);
                  setFeedFilter('all');
                }}
                className="rounded p-0.5 text-slate-300 hover:bg-white/10 hover:text-white"
                aria-label="Clear active filter"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        {/* RIGHT-HAND FLOATING GLASS TELEMETRY SIDEBAR */}
        {showPanels && (
          <aside
            aria-label="Live threat telemetry and rankings"
            className="absolute bottom-3 right-3 top-3 z-20 hidden w-[312px] flex-col gap-2 overflow-y-auto pr-0.5 lg:flex"
          >
            {/* Telemetry Summary + 24h Velocity Sparkline */}
            <div className={`shrink-0 rounded-xl p-3 ${GLASS_SURFACE}`}>
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="font-mono uppercase tracking-wider text-cyan-300/80">
                  {km ? 'តំបន់៖' : 'VIEWING'}{' '}
                  <strong className="font-semibold text-white">
                    {km ? activeRegionMeta.labelKm : activeRegionMeta.labelEn}
                  </strong>
                </span>
                <div className="flex items-center gap-0.5 rounded-lg border border-white/10 bg-black/30 p-0.5">
                  {(['all', 'botnet', 'scan'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setFeedFilter(mode)}
                      className={`rounded-md px-1.5 py-0.5 font-mono text-[9.5px] font-medium transition-colors ${
                        feedFilter === mode
                          ? 'bg-cyan-400/25 text-cyan-100'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {mode === 'all' ? 'ALL' : mode === 'botnet' ? 'C2' : 'SCAN'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-white/10 pt-2.5">
                <div>
                  <p className="text-[9.5px] uppercase tracking-wider text-slate-400">
                    {km ? 'សញ្ញាផ្ទាល់' : 'Indicators'}
                  </p>
                  <p className="font-mono text-base font-semibold tabular-nums text-white">
                    {filteredVectors.length}
                  </p>
                </div>
                <div>
                  <p className="text-[9.5px] uppercase tracking-wider text-slate-400">CISA KEV</p>
                  <p className="font-mono text-base font-semibold tabular-nums text-rose-300">
                    {(activeIntel?.kevTotalCount ?? 0).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-[9.5px] uppercase tracking-wider text-slate-400">
                    {km ? 'ប្រភពផ្ទាល់' : 'Feeds'}
                  </p>
                  <p className="font-mono text-base font-semibold tabular-nums text-cyan-300">
                    {onlineFeedCount}/{activeIntel?.sources?.length ?? 5}
                  </p>
                </div>
              </div>

              {/* 24h Velocity Sparkline */}
              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                <div>
                  <p className="text-[9px] uppercase tracking-wider text-slate-400">24h Velocity</p>
                  <p className="font-mono text-[10.5px] tabular-nums text-cyan-200">
                    Peak {sparklinePeak}/hr {simulationActive ? '· Spike' : '· Live'}
                  </p>
                </div>
                <svg
                  width="132"
                  height="24"
                  viewBox="0 0 132 24"
                  aria-label="24-hour attack velocity sparkline"
                  className="shrink-0 overflow-visible"
                >
                  <defs>
                    <linearGradient id="dmVelGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor={simulationActive ? '#FF2E63' : '#22D3EE'}
                        stopOpacity="0.45"
                      />
                      <stop
                        offset="100%"
                        stopColor={simulationActive ? '#FF2E63' : '#22D3EE'}
                        stopOpacity="0.02"
                      />
                    </linearGradient>
                  </defs>
                  <polygon points={sparkSvgPoints.area} fill="url(#dmVelGrad)" />
                  <polyline
                    fill="none"
                    stroke={simulationActive ? '#FF2E63' : '#22D3EE'}
                    strokeWidth="1.6"
                    points={sparkSvgPoints.line}
                  />
                </svg>
              </div>
              {fetchError && <p className="mt-1.5 text-[10px] text-rose-300">{fetchError}</p>}
            </div>

            {/* Live Attacks vs CISA KEV Advisories Tabbed Glass Card */}
            <div className={`shrink-0 rounded-xl p-3 ${GLASS_SURFACE}`}>
              <div className="mb-2 flex items-center justify-between gap-1">
                <div
                  role="tablist"
                  aria-label="Threat signature category"
                  className="inline-flex w-full rounded-lg border border-white/10 bg-black/35 p-0.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rightTab === 'attacks'}
                    onClick={() => setRightTab('attacks')}
                    className={`flex-1 rounded-md px-2 py-1 font-mono text-[10px] font-semibold transition-colors ${
                      rightTab === 'attacks'
                        ? 'bg-cyan-400/20 text-cyan-100'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Live Threats ({activeThreatRanks.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rightTab === 'advisories'}
                    onClick={() => setRightTab('advisories')}
                    className={`flex-1 rounded-md px-2 py-1 font-mono text-[10px] font-semibold transition-colors ${
                      rightTab === 'advisories'
                        ? 'bg-rose-500/25 text-rose-100'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    KEV CVEs ({kevAdvisoryRanks.length})
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                {rightTab === 'attacks' ? (
                  activeThreatRanks.length === 0 ? (
                    <p className="py-2 text-[11px] text-slate-400">
                      {fetching ? 'Synchronizing telemetry...' : 'No active attack vectors.'}
                    </p>
                  ) : (
                    activeThreatRanks.map((sig) => {
                      const active = signatureFilter === sig.filterTerm;
                      const isCrimson =
                        sig.severity === 'critical' || sig.label.toLowerCase().includes('c2');
                      return (
                        <button
                          key={sig.id}
                          type="button"
                          onClick={() => setSignatureFilter(active ? null : sig.filterTerm)}
                          className={`relative flex w-full items-center justify-between overflow-hidden rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                            active
                              ? 'border-cyan-400/70 bg-cyan-500/15 text-white'
                              : 'border-white/[0.04] bg-white/[0.02] text-slate-200 hover:border-white/20'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 left-0 rounded-r"
                            style={{
                              width: `${sig.pct}%`,
                              background: isCrimson
                                ? 'rgba(255, 46, 99, 0.24)'
                                : 'rgba(34, 211, 238, 0.22)',
                            }}
                          />
                          <span className="relative truncate pr-2 font-mono text-[10.5px]">
                            {sig.label}
                          </span>
                          <span
                            className={`relative shrink-0 font-mono text-[10.5px] font-semibold tabular-nums ${
                              isCrimson ? 'text-rose-200' : 'text-cyan-200'
                            }`}
                          >
                            {sig.count}
                          </span>
                        </button>
                      );
                    })
                  )
                ) : kevAdvisoryRanks.length === 0 ? (
                  <p className="py-2 text-[11px] text-slate-400">Loading CISA KEV catalog...</p>
                ) : (
                  kevAdvisoryRanks.map((sig) => {
                    const active = selectedKev?.cveID === sig.filterTerm;
                    return (
                      <button
                        key={sig.id}
                        type="button"
                        onClick={() => {
                          const match = cisaKev.find((k) => k.cveID === sig.filterTerm) ?? null;
                          setSelectedKev(active ? null : match);
                          setSelectedVectorId(null);
                          setAbuseResult(null);
                        }}
                        className={`relative flex w-full items-center justify-between overflow-hidden rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                          active
                            ? 'border-rose-400/75 bg-rose-500/20 text-white'
                            : 'border-white/[0.04] bg-white/[0.02] text-slate-200 hover:border-white/20'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 rounded-r bg-rose-500/20"
                          style={{ width: `${sig.pct}%` }}
                        />
                        <span className="relative truncate pr-2 font-mono text-[10.5px] tabular-nums">
                          {sig.label}
                        </span>
                        <span className="relative shrink-0 font-mono text-[10px] font-semibold text-rose-200">
                          KEV
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Top Origin Countries Glass Card */}
            <div className={`shrink-0 rounded-xl p-3 ${GLASS_SURFACE}`}>
              <div className="mb-1.5 flex items-center justify-between">
                <h3 className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-200">
                  {km ? 'ប្រទេសប្រភពកំពូល' : 'Top Origin Countries'}
                </h3>
                <span className="font-mono text-[9.5px] uppercase text-cyan-300/75">Hits</span>
              </div>
              <div className="space-y-1">
                {topCountries.length === 0 ? (
                  <p className="py-2 text-[11px] text-slate-400">Waiting for GeoIP vectors...</p>
                ) : (
                  topCountries.map((c) => {
                    const active = countryFilter === c.country;
                    return (
                      <button
                        key={c.country}
                        type="button"
                        onClick={() => setCountryFilter(active ? null : c.country)}
                        className={`relative flex w-full items-center justify-between overflow-hidden rounded-lg border px-2.5 py-1 text-left text-[11px] transition-colors ${
                          active
                            ? 'border-cyan-400/70 bg-cyan-500/15 text-white'
                            : 'border-white/[0.04] bg-white/[0.02] text-slate-200 hover:border-white/20'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 rounded-r bg-cyan-400/20"
                          style={{ width: `${c.pct}%` }}
                        />
                        <span className="relative truncate pr-2">
                          <span className="mr-1.5">{c.flag}</span>
                          {c.country}
                        </span>
                        <span className="relative shrink-0 font-mono text-[10.5px] font-semibold tabular-nums text-cyan-200">
                          {c.vectorCount}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Active Feed Breakdown Glass Card */}
            <div className={`shrink-0 rounded-xl p-3 ${GLASS_SURFACE}`}>
              <div className="mb-1.5 flex items-center justify-between">
                <h3 className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-200">
                  {km ? 'ប្រភេទទិន្នន័យការពារ' : 'Active Feed Breakdown'}
                </h3>
                <span className="font-mono text-[9.5px] uppercase text-slate-400">Public</span>
              </div>
              <div className="space-y-1">
                {feedBreakdown.map((item) => {
                  const bg =
                    item.tone === 'crimson'
                      ? 'bg-rose-500/28'
                      : item.tone === 'amber'
                        ? 'bg-amber-400/25'
                        : item.tone === 'sky'
                          ? 'bg-cyan-400/24'
                          : 'bg-emerald-400/24';
                  return (
                    <div
                      key={item.id}
                      className="relative flex items-center justify-between overflow-hidden rounded-lg border border-white/[0.05] bg-white/[0.02] px-2.5 py-1 text-[10.5px]"
                    >
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-y-0 left-0 rounded-r ${bg}`}
                        style={{ width: `${item.pct}%` }}
                      />
                      <span className="relative truncate pr-2 text-slate-200">
                        {km ? item.labelKm : item.labelEn}
                      </span>
                      <span className="relative shrink-0 font-mono font-semibold tabular-nums text-slate-100">
                        {item.count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        )}

        {/* BOTTOM-LEFT FLOATING GLASS REGION SELECTOR */}
        {showPanels && (
          <div
            role="group"
            aria-label="Rotate globe to region"
            className={`absolute bottom-3 left-3 z-20 hidden w-[162px] rounded-xl p-2 md:block ${GLASS_SURFACE}`}
          >
            <p className="mb-1.5 px-2 font-mono text-[9.5px] font-semibold uppercase tracking-widest text-cyan-300/80">
              {km ? 'តំបន់' : 'Region Orbit'}
            </p>
            <div className="space-y-0.5">
              {WALLBOARD_REGIONS.map((r) => {
                const active = region === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectRegion(r.id)}
                    className={`flex w-full items-center justify-between rounded-lg border px-2 py-1 text-left text-[11px] transition-colors ${
                      active
                        ? 'border-cyan-400/55 bg-cyan-500/20 font-medium text-white'
                        : 'border-transparent text-slate-300 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <span className="truncate">{km ? r.labelKm : r.labelEn}</span>
                    {active && <ChevronRight className="h-3 w-3 shrink-0 text-cyan-300" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* FLOATING GLASS SEVERITY LEGEND & QUICK FILTER */}
        {showPanels && (
          <div
            role="group"
            aria-label="Filter Bezier attack arcs by severity"
            className={`absolute bottom-[174px] left-[184px] z-20 hidden items-center gap-1 rounded-xl p-1 font-mono text-[10px] xl:flex ${GLASS_SURFACE}`}
          >
            <button
              type="button"
              aria-pressed={severityFilter === 'critical'}
              onClick={() => setSeverityFilter((s) => (s === 'critical' ? null : 'critical'))}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition-colors ${
                severityFilter === 'critical'
                  ? 'bg-rose-500/25 font-semibold text-rose-100'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-[#FF2E63] shadow-[0_0_8px_#FF2E63]" />
              <span>Critical / C2</span>
            </button>
            <button
              type="button"
              aria-pressed={severityFilter === 'high'}
              onClick={() => setSeverityFilter((s) => (s === 'high' ? null : 'high'))}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition-colors ${
                severityFilter === 'high'
                  ? 'bg-cyan-500/25 font-semibold text-cyan-100'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-[#22D3EE] shadow-[0_0_8px_#22D3EE]" />
              <span>High / Scan</span>
            </button>
            <button
              type="button"
              aria-pressed={severityFilter === 'medium'}
              onClick={() => setSeverityFilter((s) => (s === 'medium' ? null : 'medium'))}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition-colors ${
                severityFilter === 'medium'
                  ? 'bg-sky-500/25 font-semibold text-sky-100'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-sky-400" />
              <span>Medium</span>
            </button>
            <button
              type="button"
              aria-pressed={severityFilter === null}
              onClick={() => setSeverityFilter(null)}
              className={`rounded-lg px-2.5 py-1 transition-colors ${
                severityFilter === null
                  ? 'bg-white/15 font-semibold text-white'
                  : 'text-slate-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              All
            </button>
          </div>
        )}

        {/* BOTTOM FLOATING GLASS REAL-TIME THREAT FEED */}
        {showPanels && (
          <div
            className={`absolute bottom-3 left-3 right-3 z-20 rounded-xl md:left-[184px] lg:right-[336px] ${GLASS_SURFACE}`}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2">
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22D3EE]" />
                <span className="font-semibold uppercase tracking-wider text-slate-100">
                  {km ? 'ទិន្នន័យគំរាមកំហែងផ្ទាល់' : 'Real-Time Threat Feed'}
                </span>
                <span className="hidden font-mono text-[10px] text-slate-400 sm:inline">
                  {nowTick.toDateString()} · {simulationActive ? 'Simulation Wave + ' : ''}abuse.ch · SANS DShield
                </span>
              </div>
              <span className="font-mono text-[10px] tabular-nums text-cyan-200/80">
                {groupedFeedRows.length} grouped · {filteredVectors.length} arcs
              </span>
            </div>

            <div className="max-h-[126px] divide-y divide-white/[0.06] overflow-y-auto">
              {groupedFeedRows.length === 0 ? (
                <p className="px-3.5 py-4 text-center text-[11px] text-slate-400">
                  {fetching
                    ? km
                      ? 'កំពុងទាញយកទិន្នន័យផ្ទាល់...'
                      : 'Fetching live defensive feeds...'
                    : km
                      ? 'មិនមានសញ្ញាក្នុងតម្រងនេះទេ។'
                      : 'No indicators match the active region or severity filter.'}
                </p>
              ) : (
                groupedFeedRows.slice(0, 12).map((group) => {
                  const vec = group.primary;
                  const selected = group.members.some((m) => m.id === selectedVectorId);
                  const iso = getCountryIsoCode(vec.originCountry);
                  const timeMeta = formatIndicatorTimestamp(
                    vec.timestamp,
                    nowTick.getTime(),
                    activeIntel?.fetchedAt
                  );
                  const isSim = vec.id.startsWith('SIM-WAVE-');
                  const tone = getDarkMatterArcTone(group.highestSeverity, vec.vectorType);
                  return (
                    <button
                      key={group.groupKey}
                      type="button"
                      onClick={() => selectVectorAndFocus(selected ? null : vec.id)}
                      className={`grid w-full grid-cols-[74px_minmax(0,1fr)_auto] items-center gap-2 px-3.5 py-1.5 text-left text-[11px] transition-colors sm:grid-cols-[78px_minmax(0,1.25fr)_minmax(0,1fr)_84px] ${
                        selected ? 'bg-cyan-500/20 text-white' : 'text-slate-200 hover:bg-white/[0.05]'
                      }`}
                    >
                      <span
                        title={`Clock ${timeMeta.clock}`}
                        className="font-mono text-[10px] tabular-nums text-cyan-200/85"
                      >
                        {timeMeta.display}
                      </span>
                      <span className="flex min-w-0 items-center gap-1.5 font-mono text-[10.5px] text-slate-100">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: tone.hex }}
                        />
                        {group.count > 1 && (
                          <span className="shrink-0 rounded border border-white/15 bg-white/10 px-1 font-mono text-[9.5px] font-bold tabular-nums text-cyan-100">
                            x{group.count}
                          </span>
                        )}
                        {isSim && (
                          <span className="shrink-0 font-mono text-[9px] font-bold text-rose-300">
                            [SIM]
                          </span>
                        )}
                        <span className="truncate">
                          {vec.vectorType} · {vec.originCity}
                        </span>
                      </span>
                      <span className="hidden truncate text-[10.5px] text-slate-300 sm:inline">
                        {isoToFlagEmoji(iso)} {vec.originCountry} → {vec.targetCity}
                      </span>
                      <span
                        className={`justify-self-end rounded-md border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tabular-nums ${SEV_BADGE_CLASS[group.highestSeverity]}`}
                      >
                        {group.highestSeverity}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* FLOATING GLASS INSPECTOR + MITRE ATT&CK + SOC PLAYBOOK DRAWER */}
        {(selectedVector || selectedKev) && (
          <div
            className={`absolute left-3 top-[68px] z-30 max-h-[calc(100%-252px)] w-[360px] max-w-[calc(100%-24px)] overflow-y-auto rounded-xl p-4 text-xs md:left-[184px] ${GLASS_SURFACE}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-cyan-300">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-300" />
                  <span>
                    {selectedVector
                      ? `${selectedVector.vectorType} · ${selectedMitre?.techniqueId}`
                      : 'CISA KEV Advisory'}
                  </span>
                </p>
                <h4 className="mt-0.5 truncate font-mono text-sm font-semibold tabular-nums text-white">
                  {selectedVector ? selectedVector.sourceIp : selectedKev?.cveID}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedVectorId(null);
                  setSelectedKev(null);
                  setAbuseResult(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close inspector"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {selectedVector && selectedMitre && (
              <div className="mt-2.5 space-y-2 border-t border-white/10 pt-2.5 text-[11px]">
                <div className="grid grid-cols-2 gap-1.5 text-slate-200">
                  <div>
                    <span className="block text-[10px] text-slate-400">Origin</span>
                    {isoToFlagEmoji(getCountryIsoCode(selectedVector.originCountry))}{' '}
                    {selectedVector.originCountry}
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400">Target Port</span>
                    <span className="font-mono tabular-nums text-cyan-200">
                      {selectedMitre.targetPort}
                    </span>
                  </div>
                  <div className="col-span-2 truncate">
                    <span className="text-slate-400">ASN: </span>
                    <span className="font-mono text-slate-100">{selectedVector.asn}</span>
                  </div>
                  <div className="col-span-2 rounded-lg border border-cyan-400/25 bg-black/40 px-2.5 py-1.5">
                    <p className="font-mono text-[10px] font-semibold text-cyan-300">
                      MITRE ATT&amp;CK {selectedMitre.techniqueId} · {selectedMitre.tactic}
                    </p>
                    <p className="text-[10.5px] text-slate-300">{selectedMitre.techniqueName}</p>
                  </div>
                </div>

                {!selectedVector.id.startsWith('SIM-WAVE-') && (
                  <button
                    type="button"
                    disabled={abuseLoading}
                    onClick={() => void handleLookupAbuse(selectedVector.sourceIp)}
                    className="w-full rounded-lg border border-cyan-400/40 bg-cyan-500/20 px-3 py-1.5 text-[11px] font-semibold text-cyan-100 transition-colors hover:bg-cyan-500/30 disabled:opacity-50"
                  >
                    {abuseLoading
                      ? 'Querying official RDAP...'
                      : 'Lookup ISP Abuse Contact (Legal RDAP)'}
                  </button>
                )}

                {abuseResult && (
                  <div className="rounded-lg border border-white/10 bg-black/45 p-2.5 text-[10.5px]">
                    {abuseResult.error ? (
                      <p className="text-rose-300">{abuseResult.error}</p>
                    ) : (
                      <div className="space-y-1">
                        <p className="font-mono font-medium text-cyan-200">
                          {abuseResult.abuseEmail || 'No abuse email listed'}
                        </p>
                        <p className="font-mono text-slate-400">
                          {abuseResult.networkName || abuseResult.handle} · {abuseResult.cidr}
                        </p>
                        {abuseResult.reportDraft && (
                          <button
                            type="button"
                            onClick={() => void handleCopyDraft()}
                            className="mt-1 inline-flex items-center gap-1 rounded-md bg-cyan-500/25 px-2 py-0.5 text-[10px] font-medium text-cyan-100 hover:bg-cyan-500/40"
                          >
                            <span>{copiedDraft ? 'Copied Report Draft' : 'Copy Abuse Report Draft'}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {selectedKev && (
              <div className="mt-2.5 space-y-2 border-t border-white/10 pt-2.5 text-[11px] text-slate-300">
                <p className="font-medium text-white">
                  {selectedKev.vendorProject} {selectedKev.product} — {selectedKev.vulnerabilityName}
                </p>
                <p className="leading-relaxed text-slate-300/90">{selectedKev.shortDescription}</p>
                <p className="text-cyan-200">Action: {selectedKev.requiredAction}</p>
                <a
                  href={`https://nvd.nist.gov/vuln/detail/${encodeURIComponent(selectedKev.cveID)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-cyan-300 hover:underline"
                >
                  <span>View {selectedKev.cveID} on NVD</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}

            {playbookSnippets && (
              <div className="mt-2.5 border-t border-white/10 pt-2.5">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                    <Terminal className="h-3 w-3" />
                    <span>Mitigation / Firewall Rule</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyPlaybook()}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-cyan-200 hover:bg-white/10"
                  >
                    {copiedPlaybook ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="mb-1.5 flex items-center gap-1">
                  {([
                    ['iptables', 'iptables'],
                    ['ufw', 'UFW'],
                    ['cloudflareWaf', 'Cloudflare WAF'],
                  ] as const).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPlaybookTab(key)}
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-medium transition-colors ${
                        playbookTab === key
                          ? 'bg-cyan-500/25 text-cyan-100'
                          : 'bg-black/35 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <pre className="overflow-x-auto rounded-lg border border-white/10 bg-black/55 p-2.5 font-mono text-[10px] leading-relaxed text-cyan-100">
                  {playbookSnippets[playbookTab]}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>

      {!fullscreen && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#040812]/90 px-4 py-2 text-[10px] text-slate-400 backdrop-blur-md">
          <span>
            {km
              ? 'ផែនទី 3D Dark-Matter ស្របច្បាប់ · Natural Earth 1:50m + CISA KEV + abuse.ch + SANS DShield'
              : '3D Dark-Matter Threat Globe · Natural Earth 1:50m · CISA KEV · abuse.ch · SANS DShield'}
          </span>
          <span className="font-mono text-cyan-300/85">
            Drag to rotate globe · Scroll to zoom · Click any Bezier arc or feed row
          </span>
        </div>
      )}
    </div>
  );
}
