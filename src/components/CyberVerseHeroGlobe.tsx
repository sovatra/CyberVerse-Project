import { useEffect, useMemo, useState } from 'react';
import { Globe2, Map as MapIcon, Maximize2, Pause, Play, Sun } from 'lucide-react';
import type { EarthSurfaceStyle, MapViewMode } from '../lib/worldGeoMath';
import {
  RealisticEarth3D,
  type GlobeArcLink,
  type GlobeNodeMarker,
} from './RealisticEarth3D';
import { RealWorldMap2D } from './RealWorldMap2D';
import { LiveThreatWallboard } from './LiveThreatWallboard';

export interface GlobalSecurityHub {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  coverage: string;
  focus: string;
  posture: 'Active Shield' | 'High Readiness';
}

export const GLOBAL_SECURITY_HUBS: GlobalSecurityHub[] = [
  {
    id: 'hub-pnh',
    name: 'Phnom Penh Core',
    region: 'Southeast Asia',
    lat: 11.5564,
    lon: 104.9282,
    coverage: 'APAC Threat Relay',
    focus: 'Regional DNS & TLS telemetry',
    posture: 'Active Shield',
  },
  {
    id: 'hub-tyo',
    name: 'Tokyo Edge',
    region: 'East Asia',
    lat: 35.6762,
    lon: 139.6503,
    coverage: 'Zero-Trust Relay',
    focus: 'Pacific edge inspection',
    posture: 'Active Shield',
  },
  {
    id: 'hub-sgp',
    name: 'Singapore Vault',
    region: 'ASEAN Gateway',
    lat: 1.3521,
    lon: 103.8198,
    coverage: 'WAF & TLS Inspection',
    focus: 'ASEAN threat feed aggregation',
    posture: 'Active Shield',
  },
  {
    id: 'hub-fra',
    name: 'Frankfurt SOC',
    region: 'Central Europe',
    lat: 50.1109,
    lon: 8.6821,
    coverage: 'EU Endpoint Telemetry',
    focus: 'DShield & Feodo correlation',
    posture: 'Active Shield',
  },
  {
    id: 'hub-zrh',
    name: 'Zurich Guard',
    region: 'Alpine Cluster',
    lat: 47.3769,
    lon: 8.5417,
    coverage: 'Advisory Research Lab',
    focus: 'CISA KEV triage & review',
    posture: 'High Readiness',
  },
  {
    id: 'hub-iad',
    name: 'Ashburn Cloud',
    region: 'North America',
    lat: 39.0438,
    lon: -77.4874,
    coverage: 'Global Intel Sync',
    focus: 'OSV.dev & RSS threat feeds',
    posture: 'Active Shield',
  },
];

const SECURITY_LINKS: Array<[number, number]> = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 5],
  [2, 3],
  [3, 4],
  [3, 5],
  [4, 5],
];

interface LiveSummary {
  okSources: number;
  kevTotal: number;
}

interface CyberVerseHeroGlobeProps {
  selectedHubId: string;
  onSelectHub: (hubId: string) => void;
  pauseLabel: string;
  resumeLabel: string;
  viewGlobe3DLabel: string;
  viewWorldMapLabel: string;
  styleSatelliteLabel: string;
  styleTacticalLabel: string;
  globeCaption: string;
  mapCaption: string;
}

export function CyberVerseHeroGlobe({
  selectedHubId,
  onSelectHub,
  pauseLabel,
  resumeLabel,
  viewGlobe3DLabel,
  viewWorldMapLabel,
  styleSatelliteLabel,
  styleTacticalLabel,
  globeCaption,
  mapCaption,
}: CyberVerseHeroGlobeProps) {
  const [viewMode, setViewMode] = useState<MapViewMode>('globe3d');
  const [surfaceStyle, setSurfaceStyle] = useState<EarthSurfaceStyle>('darkmatter');
  const [autoRotate, setAutoRotate] = useState(true);
  const [useLiveSun, setUseLiveSun] = useState(false);
  const [wallboardOpen, setWallboardOpen] = useState(false);
  const [liveSummary, setLiveSummary] = useState<LiveSummary | null>(null);

  useEffect(() => {
    let active = true;
    const loadSummary = async () => {
      try {
        const res = await fetch('/api/threat-intel/live', { cache: 'default' });
        if (!res.ok) return;
        const data = (await res.json()) as {
          sources?: Array<{ status?: string }>;
          kevTotalCount?: number;
        };
        if (!active) return;
        const okSources = Array.isArray(data.sources)
          ? data.sources.filter((s) => s.status === 'ok').length
          : 0;
        const kevTotal = typeof data.kevTotalCount === 'number' ? data.kevTotalCount : 0;
        if (okSources > 0 || kevTotal > 0) {
          setLiveSummary({ okSources, kevTotal });
        }
      } catch {
        // Silent offline fallback
      }
    };
    void loadSummary();
    return () => {
      active = false;
    };
  }, []);

  const selectedHub =
    GLOBAL_SECURITY_HUBS.find((h) => h.id === selectedHubId) ?? GLOBAL_SECURITY_HUBS[0];

  const nodes = useMemo<GlobeNodeMarker[]>(
    () =>
      GLOBAL_SECURITY_HUBS.map((hub) => {
        const selected = hub.id === selectedHubId;
        return {
          id: hub.id,
          label: hub.name,
          lat: hub.lat,
          lon: hub.lon,
          color: selected ? '#22D3EE' : '#FB7185',
          size: selected ? 1.28 : 0.94,
          isHub: true,
        };
      }),
    [selectedHubId]
  );

  const arcs = useMemo<GlobeArcLink[]>(
    () =>
      SECURITY_LINKS.map(([aIdx, bIdx]) => {
        const a = GLOBAL_SECURITY_HUBS[aIdx];
        const b = GLOBAL_SECURITY_HUBS[bIdx];
        const highlighted = a.id === selectedHubId || b.id === selectedHubId;
        return {
          id: `${a.id}-${b.id}`,
          fromLat: a.lat,
          fromLon: a.lon,
          toLat: b.lat,
          toLon: b.lon,
          color: highlighted ? '#22D3EE' : '#FF2E63',
          highlighted,
        };
      }),
    [selectedHubId]
  );

  const focusTarget = useMemo(
    () => ({ lat: selectedHub.lat, lon: selectedHub.lon, key: selectedHub.id }),
    [selectedHub.id, selectedHub.lat, selectedHub.lon]
  );

  return (
    <div data-testid="cyberverse-hero-globe" className="flex h-full flex-col gap-3">
      <div
        data-globe-viewport="true"
        className="relative overflow-hidden rounded-2xl border border-white/[0.12] bg-[#040812] shadow-[0_24px_64px_-24px_rgba(0,0,0,0.9)]"
      >
        {/* Modern Frosted Top Control Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#080E1A]/90 px-3.5 py-2.5 backdrop-blur-md">
          <div
            role="tablist"
            aria-label="Global visualization view"
            className="inline-flex shrink-0 rounded-lg border border-white/10 bg-black/40 p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'globe3d'}
              onClick={() => setViewMode('globe3d')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'globe3d'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Globe2 className="h-3.5 w-3.5 shrink-0" />
              <span>{viewGlobe3DLabel}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'worldmap'}
              onClick={() => setViewMode('worldmap')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'worldmap'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{viewWorldMapLabel}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={useLiveSun}
              onClick={() => setUseLiveSun((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                useLiveSun
                  ? 'border-amber-400/45 bg-amber-950/35 text-amber-200'
                  : 'border-white/10 bg-black/35 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sun className="h-3.5 w-3.5 shrink-0" />
              <span>{useLiveSun ? 'Live Sun' : 'Studio'}</span>
            </button>

            <div
              role="group"
              aria-label="Earth surface style"
              className="inline-flex shrink-0 rounded-lg border border-white/10 bg-black/40 p-0.5"
            >
              <button
                type="button"
                aria-pressed={surfaceStyle === 'darkmatter'}
                onClick={() => setSurfaceStyle('darkmatter')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  surfaceStyle === 'darkmatter'
                    ? 'bg-cyan-500/25 text-cyan-100'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                Dark Matter
              </button>
              <button
                type="button"
                aria-pressed={surfaceStyle === 'satellite'}
                onClick={() => setSurfaceStyle('satellite')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  surfaceStyle === 'satellite'
                    ? 'bg-white/15 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {styleSatelliteLabel}
              </button>
              <button
                type="button"
                aria-pressed={surfaceStyle === 'tactical'}
                onClick={() => setSurfaceStyle('tactical')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  surfaceStyle === 'tactical'
                    ? 'bg-white/15 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {styleTacticalLabel}
              </button>
            </div>
          </div>
        </div>

        {/* Viewport: Realistic Three.js 3D Earth OR Interactive Flat Real World Map */}
        {viewMode === 'globe3d' ? (
          <RealisticEarth3D
            nodes={nodes}
            arcs={arcs}
            surfaceStyle={surfaceStyle}
            autoRotate={autoRotate}
            useLiveSun={useLiveSun}
            heightPx={440}
            initialLon={104.9}
            initialLat={16}
            focusTarget={focusTarget}
            calloutText={selectedHub.name}
            calloutLatLon={{ lat: selectedHub.lat, lon: selectedHub.lon }}
            calloutAccent="#22D3EE"
            onSelectNode={onSelectHub}
            ariaLabel="CyberVerse interactive 3D Earth displaying global defensive relay hubs"
            onWebGLUnavailable={() => setViewMode('worldmap')}
          />
        ) : (
          <RealWorldMap2D
            nodes={nodes}
            arcs={arcs}
            surfaceStyle={surfaceStyle}
            animate={autoRotate}
            showDayNight={useLiveSun}
            heightPx={440}
            focusTarget={focusTarget}
            calloutText={selectedHub.name}
            calloutLatLon={{ lat: selectedHub.lat, lon: selectedHub.lon }}
            calloutAccent="#22D3EE"
            onSelectNode={onSelectHub}
            ariaLabel="CyberVerse interactive real world map with live day-night terminator displaying global defensive relay hubs"
          />
        )}

        {/* Selected Hub Footer Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-[#080E1A]/90 px-4 py-2.5 text-xs backdrop-blur-md">
          <div className="min-w-0 flex-1">
            <p className="font-medium text-slate-100 truncate">
              {selectedHub.name} · <span className="text-cyan-300">{selectedHub.region}</span>
            </p>
            <p className="font-mono text-[11px] text-slate-400 tabular-nums truncate">
              {selectedHub.coverage} ·{' '}
              {liveSummary
                ? `${liveSummary.okSources} live intel feeds · CISA KEV ${liveSummary.kevTotal.toLocaleString()}`
                : selectedHub.focus}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setWallboardOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-100 transition-colors hover:bg-cyan-500/25 whitespace-nowrap"
            >
              <Maximize2 className="h-3.5 w-3.5 text-cyan-300" />
              <span>Big Screen</span>
            </button>
            <button
              type="button"
              onClick={() => setAutoRotate((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap"
            >
              {autoRotate ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-rose-300" />
                  <span>{pauseLabel}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-emerald-400" />
                  <span>{resumeLabel}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-400">
        {viewMode === 'globe3d' ? globeCaption : mapCaption}
      </p>

      <div
        role="group"
        aria-label="Global security hubs"
        className="grid grid-cols-2 gap-2 sm:grid-cols-3"
      >
        {GLOBAL_SECURITY_HUBS.map((hub) => {
          const active = hub.id === selectedHubId;
          return (
            <button
              key={hub.id}
              type="button"
              onClick={() => onSelectHub(hub.id)}
              aria-pressed={active}
              className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors truncate ${
                active
                  ? 'border-cyan-400/60 bg-cyan-500/12 text-white'
                  : 'border-white/[0.08] bg-[#0B111E] text-slate-300 hover:border-white/20 hover:text-white'
              }`}
            >
              <span className="font-medium block truncate">{hub.name}</span>
              <span className="font-mono text-[10.5px] text-slate-400 block truncate">
                {hub.region}
              </span>
            </button>
          );
        })}
      </div>

      {wallboardOpen && (
        <LiveThreatWallboard
          fullscreen
          onClose={() => setWallboardOpen(false)}
          lang="en"
        />
      )}
    </div>
  );
}
