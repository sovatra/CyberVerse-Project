import { useMemo, useState } from 'react';
import { Flame, Pause, Play, Sun } from 'lucide-react';
import type {
  ContinentHeatMetric,
  ContinentId,
  HeatHotspot,
} from '../lib/geoHeatmap';
import { SOC_DEFENSE_HUBS } from '../lib/geoTelemetry';
import { getTranslations } from '../lib/i18n';
import type { GeoAttackVector, Language } from '../lib/types';
import type { EarthSurfaceStyle, MapViewMode } from '../lib/worldGeoMath';
import {
  RealisticEarth3D,
  type GlobeArcLink,
  type GlobeNodeMarker,
} from './RealisticEarth3D';
import { RealWorldMap2D } from './RealWorldMap2D';

interface GeoAttackGlobeCanvasProps {
  vectors: GeoAttackVector[];
  selectedVectorId: string | null;
  onSelectVector: (id: string) => void;
  onFilterRegion?: (region: string | null) => void;
  lang: Language;
  mode?: MapViewMode;
  onFallbackToWorldMap?: () => void;
  showHeatmap?: boolean;
  onToggleHeatmap?: () => void;
  heatHotspots?: HeatHotspot[];
  continentMetrics?: ContinentHeatMetric[];
  highlightContinent?: ContinentId | null;
}

export function GeoAttackGlobeCanvas({
  vectors,
  selectedVectorId,
  onSelectVector,
  onFilterRegion,
  lang,
  mode = 'globe3d',
  onFallbackToWorldMap,
  showHeatmap = false,
  onToggleHeatmap,
  heatHotspots = [],
  continentMetrics = [],
  highlightContinent = null,
}: GeoAttackGlobeCanvasProps) {
  const t = getTranslations(lang);
  const [autoRotate, setAutoRotate] = useState(true);
  const [useLiveSun, setUseLiveSun] = useState(true);
  const [surfaceStyle, setSurfaceStyle] = useState<EarthSurfaceStyle>('satellite');

  const activeVectors = useMemo(() => vectors.slice(0, 8), [vectors]);

  const selectedVector = useMemo(
    () => activeVectors.find((v) => v.id === selectedVectorId) ?? activeVectors[0] ?? null,
    [activeVectors, selectedVectorId]
  );

  const nodes = useMemo<GlobeNodeMarker[]>(() => {
    const hubNodes: GlobeNodeMarker[] = SOC_DEFENSE_HUBS.map((hub) => ({
      id: hub.id,
      label: hub.city,
      lat: hub.lat,
      lon: hub.lon,
      color: '#38BDF8',
      size: 1.1,
      isHub: true,
    }));

    const originNodes: GlobeNodeMarker[] = activeVectors.map((vec) => {
      const selected = vec.id === selectedVector?.id;
      const color =
        vec.severity === 'critical'
          ? '#F87171'
          : vec.severity === 'high'
            ? '#FBBF24'
            : '#38BDF8';
      return {
        id: vec.id,
        label: `${vec.originCity} (${vec.sourceIp})`,
        lat: vec.sourceLat,
        lon: vec.sourceLon,
        color,
        size: selected ? 1.35 : 0.85,
        isHub: false,
      };
    });

    return [...hubNodes, ...originNodes];
  }, [activeVectors, selectedVector?.id]);

  const arcs = useMemo<GlobeArcLink[]>(
    () =>
      activeVectors.map((vec) => {
        const color =
          vec.severity === 'critical'
            ? '#F87171'
            : vec.severity === 'high'
              ? '#FBBF24'
              : '#38BDF8';
        return {
          id: vec.id,
          fromLat: vec.sourceLat,
          fromLon: vec.sourceLon,
          toLat: vec.targetLat,
          toLon: vec.targetLon,
          color,
          highlighted: vec.id === selectedVector?.id,
        };
      }),
    [activeVectors, selectedVector?.id]
  );

  const focusTarget = useMemo(() => {
    if (!selectedVector) return null;
    return {
      lat: (selectedVector.sourceLat + selectedVector.targetLat) * 0.5,
      lon: selectedVector.sourceLon,
      key: selectedVector.id,
    };
  }, [selectedVector]);

  const calloutAccent =
    selectedVector?.severity === 'critical'
      ? '#F87171'
      : selectedVector?.severity === 'high'
        ? '#FBBF24'
        : '#38BDF8';

  const handleNodeClick = (id: string) => {
    const vec = activeVectors.find((v) => v.id === id);
    if (vec) {
      onSelectVector(vec.id);
      onFilterRegion?.(vec.originCountry);
      return;
    }
    const hub = SOC_DEFENSE_HUBS.find((h) => h.id === id);
    if (hub) {
      onFilterRegion?.(hub.city);
    }
  };

  return (
    <div
      data-testid="geo-attack-globe"
      data-active-vectors={vectors.length}
      data-view-mode={mode}
      className="space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <span className="text-red-400 font-medium">{t.severities.critical}</span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-400 font-medium">{t.severities.high}</span>
          <span aria-hidden="true">·</span>
          <span className="text-sky-400 font-medium">SOC Hubs (3)</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={useLiveSun}
            onClick={() => setUseLiveSun((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
              useLiveSun
                ? 'border-amber-500/50 bg-amber-950/30 text-amber-200'
                : 'border-slate-800 bg-[#090C12] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sun className="h-3.5 w-3.5 shrink-0" />
            <span>{useLiveSun ? 'Live Sun' : 'Studio'}</span>
          </button>

          <div
            role="group"
            aria-label="Earth surface style"
            className="inline-flex rounded-md border border-slate-800 bg-[#090C12] p-0.5 shrink-0"
          >
            <button
              type="button"
              aria-pressed={surfaceStyle === 'darkmatter'}
              onClick={() => setSurfaceStyle('darkmatter')}
              className={`rounded px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                surfaceStyle === 'darkmatter'
                  ? 'bg-slate-800 text-slate-50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Dark Matter
            </button>
            <button
              type="button"
              aria-pressed={surfaceStyle === 'satellite'}
              onClick={() => setSurfaceStyle('satellite')}
              className={`rounded px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                surfaceStyle === 'satellite'
                  ? 'bg-slate-800 text-slate-50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.network.styleSatellite}
            </button>
            <button
              type="button"
              aria-pressed={surfaceStyle === 'tactical'}
              onClick={() => setSurfaceStyle('tactical')}
              className={`rounded px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                surfaceStyle === 'tactical'
                  ? 'bg-slate-800 text-slate-50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.network.styleTactical}
            </button>
          </div>

          {onToggleHeatmap && (
            <button
              type="button"
              aria-pressed={showHeatmap && mode === 'worldmap'}
              onClick={onToggleHeatmap}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                showHeatmap && mode === 'worldmap'
                  ? 'border-orange-500/70 bg-orange-950/40 text-orange-200 hover:bg-orange-950/60'
                  : 'border-slate-700 bg-[#090C12] text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Flame
                className={`h-3.5 w-3.5 ${
                  showHeatmap && mode === 'worldmap' ? 'text-orange-400' : 'text-slate-400'
                }`}
              />
              <span>{t.network.heatmapToggle}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap"
          >
            {autoRotate ? (
              <>
                <Pause className="h-3.5 w-3.5 text-amber-400" />
                <span>{t.network.pauseRotate}</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-emerald-400" />
                <span>{t.network.autoRotate}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div data-globe-viewport="true" className="overflow-hidden rounded-md border border-slate-800/80 bg-[#050A16]">
        {mode === 'globe3d' ? (
          <RealisticEarth3D
            nodes={nodes}
            arcs={arcs}
            surfaceStyle={surfaceStyle}
            autoRotate={autoRotate}
            useLiveSun={useLiveSun}
            heightPx={370}
            initialLon={72}
            initialLat={20}
            focusTarget={focusTarget}
            calloutText={
              selectedVector ? `${selectedVector.originCity} (${selectedVector.sourceIp})` : null
            }
            calloutLatLon={
              selectedVector
                ? { lat: selectedVector.sourceLat, lon: selectedVector.sourceLon }
                : null
            }
            calloutAccent={calloutAccent}
            ariaLabel={t.network.globeTitle}
            onSelectNode={handleNodeClick}
            onWebGLUnavailable={onFallbackToWorldMap}
          />
        ) : (
          <RealWorldMap2D
            nodes={nodes}
            arcs={arcs}
            surfaceStyle={surfaceStyle}
            animate={autoRotate}
            showDayNight={useLiveSun}
            heightPx={370}
            focusTarget={focusTarget}
            calloutText={
              selectedVector ? `${selectedVector.originCity} (${selectedVector.sourceIp})` : null
            }
            calloutLatLon={
              selectedVector
                ? { lat: selectedVector.sourceLat, lon: selectedVector.sourceLon }
                : null
            }
            calloutAccent={calloutAccent}
            onSelectNode={handleNodeClick}
            ariaLabel={t.network.worldMapTitle}
            showHeatmap={showHeatmap}
            heatHotspots={heatHotspots}
            continentMetrics={continentMetrics}
            highlightContinent={highlightContinent}
            heatLowLabel={t.network.heatmapLegendLow}
            heatHighLabel={t.network.heatmapLegendHigh}
          />
        )}
      </div>

      {/* Accessible keyboard vector selector buttons */}
      <div
        role="group"
        aria-label="Focus inbound Geo-IP attack vector"
        className="grid grid-cols-2 gap-2 sm:grid-cols-3"
      >
        {vectors.slice(0, 6).map((vec) => {
          const active = vec.id === selectedVectorId;
          return (
            <button
              key={vec.id}
              type="button"
              onClick={() => onSelectVector(vec.id)}
              aria-pressed={active}
              className={`rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors truncate ${
                active
                  ? 'border-sky-400 bg-sky-500/15 text-sky-100'
                  : 'border-slate-800 bg-[#090C12] text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <span className="font-mono font-medium">{vec.originCity}</span>
              <span className="text-slate-500"> → </span>
              <span className="text-slate-300">{vec.vectorType}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
