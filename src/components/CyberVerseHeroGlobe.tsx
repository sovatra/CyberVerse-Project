import { useMemo, useState } from 'react';
import { Globe2, Map as MapIcon, Pause, Play } from 'lucide-react';
import type { EarthSurfaceStyle, MapViewMode } from '../lib/worldGeoMath';
import {
  RealisticEarth3D,
  type GlobeArcLink,
  type GlobeNodeMarker,
} from './RealisticEarth3D';
import { RealWorldMap2D } from './RealWorldMap2D';

export interface GlobalSecurityHub {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  coverage: string;
  protectedDevices: string;
  posture: 'Active Shield' | 'High Readiness';
}

export const GLOBAL_SECURITY_HUBS: GlobalSecurityHub[] = [
  {
    id: 'hub-pnh',
    name: 'Phnom Penh Core',
    region: 'Southeast Asia',
    lat: 11.5564,
    lon: 104.9282,
    coverage: 'APAC Threat Mesh',
    protectedDevices: '48,200 endpoints',
    posture: 'Active Shield',
  },
  {
    id: 'hub-tyo',
    name: 'Tokyo Edge',
    region: 'East Asia',
    lat: 35.6762,
    lon: 139.6503,
    coverage: 'Zero-Trust Relay',
    protectedDevices: '112,400 endpoints',
    posture: 'Active Shield',
  },
  {
    id: 'hub-sgp',
    name: 'Singapore Vault',
    region: 'ASEAN Gateway',
    lat: 1.3521,
    lon: 103.8198,
    coverage: 'WAF & TLS Inspection',
    protectedDevices: '86,900 endpoints',
    posture: 'Active Shield',
  },
  {
    id: 'hub-fra',
    name: 'Frankfurt SOC',
    region: 'Central Europe',
    lat: 50.1109,
    lon: 8.6821,
    coverage: 'EU Endpoint Telemetry',
    protectedDevices: '134,500 endpoints',
    posture: 'Active Shield',
  },
  {
    id: 'hub-zrh',
    name: 'Zurich Guard',
    region: 'Alpine Cluster',
    lat: 47.3769,
    lon: 8.5417,
    coverage: 'Rootkit Signature Lab',
    protectedDevices: '62,100 endpoints',
    posture: 'High Readiness',
  },
  {
    id: 'hub-iad',
    name: 'Ashburn Cloud',
    region: 'North America',
    lat: 39.0438,
    lon: -77.4874,
    coverage: 'Global Malware Intel',
    protectedDevices: '194,800 endpoints',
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
  const [surfaceStyle, setSurfaceStyle] = useState<EarthSurfaceStyle>('satellite');
  const [autoRotate, setAutoRotate] = useState(true);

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
          color: selected ? '#38BDF8' : '#34D399',
          size: selected ? 1.25 : 0.92,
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
          color: highlighted ? '#38BDF8' : '#34D399',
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
      <div data-globe-viewport="true" className="overflow-hidden rounded-xl border border-slate-800/80 bg-[#050A16]">
        {/* Compact View Mode & Surface Style Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0B1120] px-3 py-2">
          <div
            role="tablist"
            aria-label="Global visualization view"
            className="inline-flex rounded-md border border-slate-800 bg-[#050A16] p-0.5 shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'globe3d'}
              onClick={() => setViewMode('globe3d')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'globe3d'
                  ? 'bg-sky-500/20 text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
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
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'worldmap'
                  ? 'bg-sky-500/20 text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{viewWorldMapLabel}</span>
            </button>
          </div>

          <div
            role="group"
            aria-label="Earth surface style"
            className="inline-flex rounded-md border border-slate-800 bg-[#050A16] p-0.5 shrink-0"
          >
            <button
              type="button"
              aria-pressed={surfaceStyle === 'satellite'}
              onClick={() => setSurfaceStyle('satellite')}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                surfaceStyle === 'satellite'
                  ? 'bg-slate-800 text-slate-50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {styleSatelliteLabel}
            </button>
            <button
              type="button"
              aria-pressed={surfaceStyle === 'tactical'}
              onClick={() => setSurfaceStyle('tactical')}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                surfaceStyle === 'tactical'
                  ? 'bg-slate-800 text-slate-50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {styleTacticalLabel}
            </button>
          </div>
        </div>

        {/* Viewport: Realistic Three.js 3D Earth OR Interactive Flat Real World Map */}
        {viewMode === 'globe3d' ? (
          <RealisticEarth3D
            nodes={nodes}
            arcs={arcs}
            surfaceStyle={surfaceStyle}
            autoRotate={autoRotate}
            heightPx={410}
            initialLon={104.9}
            initialLat={16}
            focusTarget={focusTarget}
            calloutText={selectedHub.name}
            calloutLatLon={{ lat: selectedHub.lat, lon: selectedHub.lon }}
            calloutAccent="#38BDF8"
            ariaLabel="CyberVerse realistic interactive 3D Earth displaying global security systems"
            onWebGLUnavailable={() => setViewMode('worldmap')}
          />
        ) : (
          <RealWorldMap2D
            nodes={nodes}
            arcs={arcs}
            surfaceStyle={surfaceStyle}
            animate={autoRotate}
            heightPx={410}
            focusTarget={focusTarget}
            calloutText={selectedHub.name}
            calloutLatLon={{ lat: selectedHub.lat, lon: selectedHub.lon }}
            calloutAccent="#38BDF8"
            onSelectNode={onSelectHub}
            ariaLabel="CyberVerse interactive real world map displaying global security systems"
          />
        )}

        {/* Selected Hub Footer Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 bg-[#0B1120] px-4 py-2.5 text-xs">
          <div className="min-w-0 flex-1">
            <p className="font-medium text-slate-100 truncate">
              {selectedHub.name} · <span className="text-sky-400">{selectedHub.region}</span>
            </p>
            <p className="font-mono text-[11px] text-slate-400 tabular-nums truncate">
              {selectedHub.coverage} · {selectedHub.protectedDevices}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            {autoRotate ? (
              <>
                <Pause className="h-3.5 w-3.5 text-amber-400" />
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

      <p className="text-xs text-slate-500">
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
              className={`rounded-md border px-2.5 py-2 text-left text-xs transition-colors truncate ${
                active
                  ? 'border-sky-400 bg-sky-500/15 text-sky-100'
                  : 'border-slate-800 bg-[#0E1626] text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <span className="font-medium block truncate">{hub.name}</span>
              <span className="text-[11px] text-slate-500 block truncate">{hub.region}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
