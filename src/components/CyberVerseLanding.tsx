import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Globe2, Layers, Moon, Radar, Sun } from 'lucide-react';
import { SOC_DEFENSE_HUBS } from '../lib/geoTelemetry';
import {
  DEFAULT_SEASON_PREFS,
  SEASON_CATALOG,
  type SeasonPreferences,
  type SeasonThemeSpec,
} from '../lib/seasonEngine';
import type { LiveThreatIntelPayload } from '../lib/threatIntelLive';
import type { Language } from '../lib/types';
import { isLightUiTheme, type UiThemePreset } from '../lib/uiThemeCatalog';
import type { EarthSurfaceStyle } from '../lib/worldGeoMath';
import { CyberVerseLogo } from './CyberVerseLogo';
import { LiveThreatWallboard } from './LiveThreatWallboard';
import {
  RealisticEarth3D,
  type GlobeArcLink,
  type GlobeNodeMarker,
} from './RealisticEarth3D';
import { SeasonControlPill } from './SeasonControlPill';

interface CyberVerseLandingProps {
  lang: Language;
  activeTheme?: UiThemePreset;
  onSelectTheme?: (preset: UiThemePreset) => void;
  onChangeLanguage: (lang: Language) => void;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  liveIntel?: LiveThreatIntelPayload | null;
  activeSeason?: SeasonThemeSpec;
  seasonPrefs?: SeasonPreferences;
  onUpdateSeasonPrefs?: (patch: Partial<SeasonPreferences>) => void;
  onClearSnow?: () => void;
}

const HUB_BASE_LATENCY_MS: Record<string, number> = {
  'hub-pnh': 8,
  'hub-sgp': 24,
  'hub-tyo': 52,
  'hub-syd': 94,
  'hub-fra': 138,
  'hub-iad': 162,
};

export function CyberVerseLanding({
  lang,
  activeTheme = 'obsidian',
  onSelectTheme,
  onChangeLanguage,
  onOpenLogin,
  liveIntel = null,
  activeSeason = SEASON_CATALOG['kh-cool'],
  seasonPrefs = DEFAULT_SEASON_PREFS,
  onUpdateSeasonPrefs,
  onClearSnow,
}: CyberVerseLandingProps) {
  const km = lang === 'km';
  const isLight = isLightUiTheme(activeTheme);
  const [surfaceStyle, setSurfaceStyle] = useState<EarthSurfaceStyle>('darkmatter');
  const [threatMapOpen, setThreatMapOpen] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [liveHostLatency, setLiveHostLatency] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const started = performance.now();
    fetch('/api/system/live')
      .then((res) => {
        if (!res.ok || !active) return;
        setLiveHostLatency(Math.max(1, Math.round(performance.now() - started)));
      })
      .catch(() => {
        // Ignore if offline
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLaunchWorkspace = () => {
    if (launching) return;
    setLaunching(true);
    window.setTimeout(() => {
      onOpenLogin();
      setLaunching(false);
    }, 320);
  };

  const globeNodes = useMemo<GlobeNodeMarker[]>(() => {
    const hubs: GlobeNodeMarker[] = SOC_DEFENSE_HUBS.map((h) => ({
      id: h.id,
      label: h.city,
      lat: h.lat,
      lon: h.lon,
      color: h.id === 'hub-pnh' ? activeSeason.accentHex : activeSeason.arcSecondaryHex,
      size: h.id === 'hub-pnh' ? 1.35 : 0.95,
      isHub: true,
    }));
    const liveOrigins: GlobeNodeMarker[] = (liveIntel?.vectors ?? []).slice(0, 12).map((vec) => ({
      id: vec.id,
      label: `${vec.originCity} (${vec.sourceIp})`,
      lat: vec.sourceLat,
      lon: vec.sourceLon,
      color: vec.severity === 'critical' ? '#FF2E63' : activeSeason.accentHex,
      size: 0.92,
      isHub: false,
    }));
    return [...hubs, ...liveOrigins];
  }, [liveIntel, activeSeason.accentHex, activeSeason.arcSecondaryHex]);

  const globeArcs = useMemo<GlobeArcLink[]>(() => {
    const liveArcs: GlobeArcLink[] = (liveIntel?.vectors ?? []).slice(0, 12).map((vec) => ({
      id: vec.id,
      fromLat: vec.sourceLat,
      fromLon: vec.sourceLon,
      toLat: vec.targetLat,
      toLon: vec.targetLon,
      color: vec.severity === 'critical' ? '#FF2E63' : activeSeason.accentHex,
      highlighted: vec.severity === 'critical',
    }));

    // Ensure serene orbital arcs are always visible even before live feeds finish loading
    const pnh = SOC_DEFENSE_HUBS.find((h) => h.id === 'hub-pnh') ?? SOC_DEFENSE_HUBS[0];
    const backboneArcs: GlobeArcLink[] = SOC_DEFENSE_HUBS.filter((h) => h.id !== pnh.id).map((hub) => ({
      id: `backbone-${hub.id}`,
      fromLat: hub.lat,
      fromLon: hub.lon,
      toLat: pnh.lat,
      toLon: pnh.lon,
      color: activeSeason.arcSecondaryHex,
      highlighted: false,
    }));

    return liveArcs.length > 0 ? [...liveArcs, ...backboneArcs.slice(0, 4)] : backboneArcs;
  }, [liveIntel, activeSeason.accentHex, activeSeason.arcSecondaryHex]);

  const liveOkCount = liveIntel?.sources.filter((s) => s.status === 'ok').length ?? 0;
  const kevTotal = liveIntel?.kevTotalCount ?? 0;

  const tickerItems = useMemo(() => {
    const hubItems = SOC_DEFENSE_HUBS.map((h) => ({
      id: h.id,
      label: h.city,
      status: h.id === 'hub-pnh' ? 'CORE ONLINE' : 'ACTIVE',
      meta:
        h.id === 'hub-pnh' && liveHostLatency !== null
          ? `${liveHostLatency}ms`
          : `${HUB_BASE_LATENCY_MS[h.id] ?? 32}ms`,
      highlight: h.id === 'hub-pnh',
    }));
    const intelItems = [
      {
        id: 'feed-sync',
        label: km ? 'ប្រភពសាធារណៈ' : 'PUBLIC FEEDS',
        status: liveOkCount > 0 ? `${liveOkCount} LIVE` : 'SYNCING',
        meta: 'CISA · FEODO · DSHIELD',
        highlight: false,
      },
      {
        id: 'kev-count',
        label: 'CISA KEV',
        status: kevTotal > 0 ? `${kevTotal.toLocaleString()} CVEs` : 'CATALOG',
        meta: 'VERIFIED',
        highlight: false,
      },
    ];
    return [...hubItems, ...intelItems];
  }, [km, liveHostLatency, liveOkCount, kevTotal]);

  const cycleSurfaceStyle = () => {
    setSurfaceStyle((prev) =>
      prev === 'darkmatter' ? 'satellite' : prev === 'satellite' ? 'tactical' : 'darkmatter'
    );
  };

  const surfaceLabel =
    surfaceStyle === 'darkmatter'
      ? km
        ? 'Dark Matter'
        : 'Dark Matter'
      : surfaceStyle === 'satellite'
        ? km
          ? 'Satellite'
          : 'Satellite'
        : km
          ? 'Dark Atlas'
          : 'Dark Atlas';

  return (
    <div
      data-keep-dark="true"
      className="season-transition relative h-[100dvh] w-screen overflow-hidden text-slate-100 select-none"
      style={{ backgroundColor: activeSeason.backgroundHex }}
    >
      {/* Full-Bleed Live 3D Earth Background */}
      <div
        className={`absolute inset-0 transition-all duration-500 ease-out ${
          launching ? 'scale-105 opacity-30' : 'scale-100 opacity-100'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 68% 64% at 68% 52%, ${activeSeason.glowSoftRgba}, transparent 68%), radial-gradient(ellipse 46% 42% at 18% 24%, rgba(16, 185, 129, 0.08), transparent 62%)`,
          }}
        />
        <RealisticEarth3D
          nodes={globeNodes}
          arcs={globeArcs}
          surfaceStyle={surfaceStyle}
          autoRotate={true}
          fullViewport={true}
          cameraShiftX={0.18}
          accentColor={activeSeason.accentHex}
          monsoonRipples={activeSeason.monsoonRipples}
          useLiveSun={surfaceStyle === 'satellite'}
          initialLon={98}
          initialLat={16}
          ariaLabel="CyberVerse Interactive 3D Spatial Earth"
          onSelectNode={() => setThreatMapOpen(true)}
        />
        {/* Subtle left editorial vignette so typography reads effortlessly over stars/globe */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#04070F]/88 via-[#04070F]/45 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#04070F]/92 via-[#04070F]/45 to-transparent"
        />
      </div>

      {/* Minimal Top HUD Bar */}
      <header className="relative z-20 flex items-center justify-between gap-3 px-5 py-4 sm:px-8 lg:px-10">
        <div className="flex items-center gap-3 min-w-0">
          <CyberVerseLogo size={32} showWordmark={true} />
        </div>

        <div className="flex items-center gap-2">
          {onUpdateSeasonPrefs && onClearSnow && (
            <SeasonControlPill
              lang={lang}
              activeSeason={activeSeason}
              prefs={seasonPrefs}
              onUpdatePrefs={onUpdateSeasonPrefs}
              onClearSnow={onClearSnow}
              isLightTheme={false}
            />
          )}

          {/* Language Switcher */}
          <button
            type="button"
            onClick={() => onChangeLanguage(km ? 'en' : 'km')}
            className="hidden h-7 items-center rounded-full border border-white/15 border-t-white/25 bg-[#090F1B]/65 px-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-200 backdrop-blur-xl transition hover:bg-white/10 sm:inline-flex whitespace-nowrap"
            title={km ? 'Switch to English' : 'ប្តូរជាភាសាខ្មែរ'}
          >
            {km ? 'EN' : 'ខ្មែរ'}
          </button>

          {/* Optional Light/Dark Workspace Preset Toggle */}
          {onSelectTheme && (
            <button
              type="button"
              onClick={() => onSelectTheme(isLight ? 'obsidian' : 'daylight')}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 border-t-white/25 bg-[#090F1B]/65 text-slate-200 backdrop-blur-xl transition hover:bg-white/10"
              title={isLight ? 'Switch workspace to dark mode' : 'Switch workspace to light mode'}
              aria-label="Toggle workspace light or dark mode"
            >
              {isLight ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            </button>
          )}

          {/* Sign In Pill */}
          <button
            type="button"
            onClick={onOpenLogin}
            className="inline-flex h-7 items-center rounded-full border border-white/20 border-t-white/35 bg-white/10 px-3.5 text-[11.5px] font-semibold text-white backdrop-blur-xl transition hover:bg-white/18 whitespace-nowrap"
          >
            {km ? 'ចូលប្រើ' : 'Sign In'}
          </button>
        </div>
      </header>

      {/* Floating Asymmetric Editorial Hero — Borderless Directly Over Open Space */}
      <main
        className={`pointer-events-none relative z-10 flex h-[calc(100dvh-124px)] flex-col justify-center px-6 sm:px-10 lg:px-16 transition-all duration-300 ease-out ${
          launching ? '-translate-y-3 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="pointer-events-auto max-w-xl space-y-6">
          <div className="inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.2em] text-slate-300/85">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                backgroundColor: activeSeason.accentHex,
                boxShadow: `0 0 12px ${activeSeason.accentHex}`,
              }}
            />
            <span>
              {km
                ? 'ប្រព័ន្ធសន្តិសុខសកល · ភ្នំពេញ CORE'
                : 'Spatial Security OS · Phnom Penh Core'}
            </span>
          </div>

          <h1 className="font-display text-3xl font-bold leading-[1.08] tracking-[-0.025em] text-white sm:text-5xl lg:text-[3.5rem]">
            {km
              ? 'ការពារបណ្តាញ ពិនិត្យឧបករណ៍ និងដោះស្រាយការគំរាមកំហែងក្នុងប្រព័ន្ធតែមួយ។'
              : 'Defend networks, inspect devices, and resolve threats in one platform.'}
          </h1>

          <p className="max-w-md text-sm leading-relaxed text-slate-300/85 sm:text-[15px]">
            {km
              ? 'ភ្ជាប់ទិន្នន័យសាធារណៈ CISA KEV, abuse.ch និងការត្រួតពិនិត្យ WebUSB, SSL/TLS និង AEGIS ZERO ផ្ទាល់លើផែនដី 3D។'
              : 'Real-time CISA KEV intelligence, 3D Geo-IP telemetry, AEGIS ZERO anti-AI defense, and permission-based device diagnostics.'}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              data-snow-surface="hero-cta"
              onClick={handleLaunchWorkspace}
              className="group inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-[0_0_32px_rgba(16,185,129,0.52)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-400 hover:shadow-[0_0_42px_rgba(16,185,129,0.68)] active:translate-y-0 whitespace-nowrap"
            >
              <span>{km ? 'បើក Web Workspace' : 'Launch Web Workspace'}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={() => setThreatMapOpen(true)}
              className="inline-flex items-center gap-2 rounded-full border border-white/18 bg-white/5 px-5 py-3 text-sm font-medium text-slate-100 backdrop-blur-md transition-all duration-200 hover:border-white/35 hover:bg-white/12 whitespace-nowrap"
            >
              <Globe2 className="h-4 w-4" style={{ color: activeSeason.accentHex }} />
              <span>{km ? 'មើលផែនទី 3D' : 'Explore 3D Map'}</span>
            </button>
          </div>
        </div>
      </main>

      {/* Bottom Edge: Subtle Globe Layer Switcher + Borderless Horizontal Telemetry Ticker */}
      <footer className="absolute inset-x-0 bottom-0 z-20 flex flex-col gap-1.5 pb-2.5">
        <div className="flex items-center justify-end px-5 sm:px-8 lg:px-10">
          <div className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-[#070C18]/55 p-0.5 backdrop-blur-md">
            {(['darkmatter', 'satellite', 'tactical'] as EarthSurfaceStyle[]).map((style) => {
              const active = surfaceStyle === style;
              const label =
                style === 'darkmatter'
                  ? 'Dark Matter'
                  : style === 'satellite'
                    ? 'Satellite'
                    : 'Dark Atlas';
              return (
                <button
                  key={style}
                  type="button"
                  onClick={() => setSurfaceStyle(style)}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-medium transition whitespace-nowrap ${
                    active ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {style === 'satellite' ? (
                    <Globe2 className="h-2.5 w-2.5" style={active ? { color: activeSeason.accentHex } : undefined} />
                  ) : style === 'tactical' ? (
                    <Layers className="h-2.5 w-2.5" style={active ? { color: activeSeason.accentHex } : undefined} />
                  ) : (
                    <Radar className="h-2.5 w-2.5" style={active ? { color: activeSeason.accentHex } : undefined} />
                  )}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={cycleSurfaceStyle}
            className="sr-only"
          >
            {surfaceLabel}
          </button>
        </div>

        {/* Borderless Horizontal Telemetry Ticker Strip */}
        <div
          aria-label="Live global node telemetry ticker"
          className="relative w-full overflow-hidden border-t border-white/[0.06] bg-gradient-to-r from-[#04070F]/70 via-[#04070F]/45 to-[#04070F]/70 py-2 backdrop-blur-md"
        >
          <div className="cv-ticker-track items-center gap-8 px-4 font-mono text-[10.5px] tracking-[0.06em]">
            {[...tickerItems, ...tickerItems].map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                className="flex shrink-0 items-center gap-2 whitespace-nowrap"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{
                    backgroundColor: item.highlight ? activeSeason.accentHex : '#10B981',
                    boxShadow: item.highlight ? `0 0 8px ${activeSeason.accentHex}` : undefined,
                  }}
                />
                <span className={item.highlight ? 'font-semibold text-white' : 'text-slate-300'}>
                  {item.label}
                </span>
                <span className="text-slate-500">·</span>
                <span
                  className="font-semibold uppercase"
                  style={{ color: item.highlight ? activeSeason.accentHex : '#34D399' }}
                >
                  {item.status}
                </span>
                <span className="tabular-nums text-slate-400">{item.meta}</span>
              </div>
            ))}
          </div>
        </div>
      </footer>

      {threatMapOpen && (
        <LiveThreatWallboard
          vectors={liveIntel?.vectors ?? []}
          liveIntel={liveIntel}
          fullscreen
          onClose={() => setThreatMapOpen(false)}
          lang={lang}
        />
      )}
    </div>
  );
}
