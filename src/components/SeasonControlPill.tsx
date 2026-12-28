import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Clock,
  CloudRain,
  Flame,
  Flower2,
  Globe,
  Layers,
  Leaf,
  Snowflake,
  Sparkles,
  Wind,
} from 'lucide-react';
import {
  detectCambodiaSeason,
  getPhnomPenhTimeLabel,
  KH_SEASONS,
  SEASON_CATALOG,
  WORLD_PREVIEW_SEASONS,
  type SeasonId,
  type SeasonMode,
  type SeasonPreferences,
  type SeasonThemeSpec,
} from '../lib/seasonEngine';
import type { Language } from '../lib/types';

interface SeasonControlPillProps {
  lang: Language;
  activeSeason: SeasonThemeSpec;
  prefs: SeasonPreferences;
  onUpdatePrefs: (patch: Partial<SeasonPreferences>) => void;
  onClearSnow: () => void;
  compact?: boolean;
  isLightTheme?: boolean;
}

function getSeasonPresetIcon(id: SeasonId) {
  switch (id) {
    case 'kh-cool':
      return Snowflake;
    case 'kh-hot':
      return Flame;
    case 'kh-monsoon':
      return CloudRain;
    case 'world-winter':
      return Snowflake;
    case 'world-spring':
      return Flower2;
    case 'world-autumn':
      return Leaf;
    default:
      return Sparkles;
  }
}

export function SeasonControlPill({
  lang,
  activeSeason,
  prefs,
  onUpdatePrefs,
  onClearSnow,
  compact = false,
  isLightTheme = false,
}: SeasonControlPillProps) {
  const km = lang === 'km';
  const [open, setOpen] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [pnhClock, setPnhClock] = useState(() => getPhnomPenhTimeLabel());
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setPnhClock(getPhnomPenhTimeLabel());
    const timer = window.setInterval(() => {
      setPnhClock(getPhnomPenhTimeLabel());
    }, 30000);
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const snowActive =
    prefs.particlesEnabled &&
    prefs.particleDensity > 0 &&
    (prefs.snowOverride || activeSeason.particleMode === 'snow');

  const detectedKhSpec = SEASON_CATALOG[detectCambodiaSeason()];

  const selectMode = (mode: SeasonMode) => {
    if (mode === 'manual') {
      onUpdatePrefs({ mode: 'manual', manualSeason: activeSeason.id });
    } else {
      onUpdatePrefs({ mode });
    }
  };

  const selectPreset = (seasonId: SeasonId) => {
    onUpdatePrefs({
      mode: 'manual',
      manualSeason: seasonId,
      snowOverride: seasonId === 'world-winter' ? true : false,
    });
  };

  const toggleSnowOverlay = () => {
    if (!prefs.particlesEnabled || prefs.particleDensity <= 0) {
      onUpdatePrefs({
        particlesEnabled: true,
        particleDensity: prefs.particleDensity <= 0 ? 75 : prefs.particleDensity,
        snowOverride: true,
      });
    } else {
      onUpdatePrefs({ snowOverride: !prefs.snowOverride });
    }
  };

  const handleShakeSnow = () => {
    setShaking(true);
    onClearSnow();
    window.setTimeout(() => setShaking(false), 520);
  };

  const windLabel =
    prefs.windDrift === 0
      ? km
        ? 'ស្ងប់'
        : 'Calm'
      : prefs.windDrift < 0
        ? `← ${Math.abs(prefs.windDrift)}%`
        : `${prefs.windDrift}% →`;

  const pillClasses = isLightTheme
    ? 'border-slate-300/90 bg-white/80 text-slate-800 hover:bg-white'
    : 'border-white/15 border-t-white/25 bg-[#090F1B]/72 text-slate-100 hover:bg-[#0E1729]/85';

  const popoverClasses = isLightTheme
    ? 'border-slate-200/95 bg-white/94 text-slate-900 shadow-2xl'
    : 'border-white/15 border-t-white/25 bg-[#070B14]/88 text-slate-100 shadow-[0_28px_72px_-18px_rgba(0,0,0,0.92)]';

  return (
    <div ref={rootRef} className="relative inline-flex items-center gap-1.5">
      {/* Live Seasonal Atmospheric Status Pill */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        title={km ? 'ប្តូររដូវកាល & បរិយាកាស' : 'Switch Auto-Season & Atmospheric Theme'}
        className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[10.5px] font-medium backdrop-blur-xl transition-all duration-200 whitespace-nowrap ${pillClasses}`}
        style={
          open
            ? {
                borderColor: `rgba(${activeSeason.accentRgb}, 0.55)`,
                boxShadow: `0 0 18px -6px ${activeSeason.accentHex}`,
              }
            : undefined
        }
      >
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full animate-pulse"
          style={{
            backgroundColor: activeSeason.accentHex,
            boxShadow: `0 0 10px ${activeSeason.accentHex}`,
          }}
        />
        <span className="font-mono text-[10px] font-semibold tracking-wider uppercase opacity-90">
          {activeSeason.flagLabel === 'KH' ? 'KH' : 'GL'}
        </span>
        {!compact && (
          <span className="hidden font-mono text-[10px] tracking-[0.06em] uppercase opacity-75 sm:inline">
            {km ? activeSeason.regionKm : activeSeason.regionEn}
          </span>
        )}
        <span className="hidden opacity-35 sm:inline">·</span>
        <span
          className="font-mono text-[10px] font-semibold tracking-[0.05em] uppercase"
          style={{ color: isLightTheme ? undefined : activeSeason.accentHex }}
        >
          {km ? activeSeason.shortKm : activeSeason.shortEn}
        </span>
        <span className="hidden font-mono text-[10px] tabular-nums opacity-80 md:inline">
          · {activeSeason.climatologyTempEn}
        </span>
        <ChevronDown
          className={`h-3 w-3 opacity-60 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Playable Snow Quick Toggle */}
      <button
        type="button"
        onClick={toggleSnowOverlay}
        aria-pressed={snowActive}
        title={
          snowActive
            ? km
              ? 'បិទព្រិលអន្តរកម្ម'
              : 'Disable interactive snow'
            : km
              ? 'បើកព្រិលអន្តរកម្ម'
              : 'Enable interactive playable snow'
        }
        className={`inline-flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-xl transition-all duration-200 ${
          snowActive
            ? 'border-sky-300/60 bg-sky-400/20 text-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.4)]'
            : pillClasses
        }`}
      >
        <Snowflake
          className={`h-3.5 w-3.5 ${snowActive ? 'animate-[spin_10s_linear_infinite]' : ''}`}
        />
      </button>

      {/* 320px Frosted Obsidian Glass Seasonal & Atmosphere Control Popover */}
      {open && (
        <div
          role="dialog"
          aria-label="Seasonal and Atmosphere Controls"
          className={`absolute right-0 top-[calc(100%+10px)] z-50 w-[320px] max-w-[calc(100vw-24px)] rounded-2xl border p-3.5 backdrop-blur-2xl cv-fade-up ${popoverClasses}`}
          style={{
            boxShadow: isLightTheme
              ? undefined
              : `inset 0 1px 0 rgba(255,255,255,0.16), 0 28px 72px -18px rgba(0,0,0,0.92), 0 0 36px -16px rgba(${activeSeason.accentRgb}, 0.45)`,
          }}
        >
          {/* Header with Live Phnom Penh Clock */}
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-current/10">
            <div className="min-w-0">
              <p className="font-display text-[12.5px] font-semibold tracking-tight">
                {km ? 'គ្រប់គ្រងរដូវកាល & បរិយាកាស' : 'Season & Atmosphere'}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[9.5px] opacity-65 tabular-nums">
                <Clock className="h-2.5 w-2.5 shrink-0" />
                <span>
                  PNH {pnhClock} · {km ? detectedKhSpec.shortKm : detectedKhSpec.presetNameEn}
                </span>
              </p>
            </div>
            <span
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5"
              style={{
                color: activeSeason.accentHex,
                borderColor: `rgba(${activeSeason.accentRgb}, 0.4)`,
              }}
            >
              <Sparkles className="h-3 w-3" />
            </span>
          </div>

          {/* 3-Way Region & Auto-Sync Mode Switcher */}
          <div
            role="tablist"
            aria-label="Season sync mode"
            className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-black/30 p-1"
          >
            {(
              [
                { id: 'auto-kh', label: km ? 'កម្ពុជា' : 'Auto: KH' },
                { id: 'auto-world', label: km ? 'សកល' : 'World' },
                { id: 'manual', label: km ? 'ផ្ទាល់' : 'Manual' },
              ] as const
            ).map((item) => {
              const active = prefs.mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectMode(item.id)}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 font-mono text-[10px] font-semibold transition whitespace-nowrap ${
                    active ? 'bg-white/14 text-white shadow-sm' : 'opacity-65 hover:opacity-100'
                  }`}
                  style={
                    active && !isLightTheme
                      ? {
                          color: activeSeason.accentHex,
                          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.18), 0 0 12px -4px ${activeSeason.accentHex}`,
                        }
                      : undefined
                  }
                >
                  {item.id === 'auto-world' && <Globe className="h-2.5 w-2.5 shrink-0" />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Live Season Selector Grid: Cambodia Presets */}
          <div className="mt-3">
            <p className="mb-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] opacity-55">
              {km ? 'រដូវកាលកម្ពុជា (ICT)' : 'Cambodia Presets'}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {KH_SEASONS.map((id) => {
                const spec = SEASON_CATALOG[id];
                const Icon = getSeasonPresetIcon(id);
                const isActive = activeSeason.id === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectPreset(id)}
                    className={`group relative flex flex-col items-start rounded-xl border p-2 text-left transition-all duration-200 ${
                      isActive
                        ? 'bg-white/10'
                        : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07]'
                    }`}
                    style={
                      isActive
                        ? {
                            borderColor: `rgba(${spec.accentRgb}, 0.65)`,
                            boxShadow: `0 0 16px -6px ${spec.accentHex}`,
                          }
                        : undefined
                    }
                  >
                    <div className="flex w-full items-center justify-between">
                      <Icon className="h-3.5 w-3.5" style={{ color: spec.accentHex }} />
                      {isActive && <Check className="h-3 w-3" style={{ color: spec.accentHex }} />}
                    </div>
                    <span className="mt-1.5 block w-full truncate text-[10.5px] font-semibold leading-tight">
                      {km ? spec.presetNameKm : spec.presetNameEn}
                    </span>
                    <span className="mt-0.5 block w-full truncate font-mono text-[8.5px] opacity-60">
                      {km ? spec.effectDescKm : spec.effectDescEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Season Selector Grid: World Presets */}
          <div className="mt-2.5">
            <p className="mb-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] opacity-55">
              {km ? 'រដូវកាលសកល' : 'World Presets'}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {WORLD_PREVIEW_SEASONS.map((id) => {
                const spec = SEASON_CATALOG[id];
                const Icon = getSeasonPresetIcon(id);
                const isActive = activeSeason.id === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectPreset(id)}
                    className={`group relative flex flex-col items-start rounded-xl border p-2 text-left transition-all duration-200 ${
                      isActive
                        ? 'bg-white/10'
                        : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07]'
                    }`}
                    style={
                      isActive
                        ? {
                            borderColor: `rgba(${spec.accentRgb}, 0.65)`,
                            boxShadow: `0 0 16px -6px ${spec.accentHex}`,
                          }
                        : undefined
                    }
                  >
                    <div className="flex w-full items-center justify-between">
                      <Icon className="h-3.5 w-3.5" style={{ color: spec.accentHex }} />
                      {isActive && <Check className="h-3 w-3" style={{ color: spec.accentHex }} />}
                    </div>
                    <span className="mt-1.5 block w-full truncate text-[10.5px] font-semibold leading-tight">
                      {km ? spec.presetNameKm : spec.presetNameEn}
                    </span>
                    <span className="mt-0.5 block w-full truncate font-mono text-[8.5px] opacity-60">
                      {km ? spec.effectDescKm : spec.effectDescEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Playable Particle & Physics Sliders */}
          <div className="mt-3 space-y-2.5 border-t border-current/10 pt-3">
            {/* Master Playable Snow Overlay Switch */}
            <button
              type="button"
              role="switch"
              aria-checked={snowActive}
              onClick={toggleSnowOverlay}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2 text-left transition hover:bg-white/[0.06]"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Snowflake
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: snowActive ? '#7DD3FC' : activeSeason.accentHex }}
                />
                <span className="truncate text-[11px] font-semibold">
                  {km ? 'បើកព្រិលអន្តរកម្មលើអេក្រង់' : 'Playable Snow Overlay'}
                </span>
              </span>
              <span
                className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors duration-200 ${
                  snowActive ? 'bg-sky-400' : 'bg-white/20'
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 rounded-full bg-white shadow transition-transform duration-200 ${
                    snowActive ? 'translate-x-3.5' : 'translate-x-0.5'
                  }`}
                />
              </span>
            </button>

            {/* Particle Density Slider */}
            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="flex items-center gap-1.5 opacity-75">
                  <Sparkles className="h-3 w-3" style={{ color: activeSeason.accentHex }} />
                  {km ? 'ដង់ស៊ីតេភាគល្អិត' : 'Particle Density'}
                </span>
                <span
                  className="tabular-nums font-semibold"
                  style={{ color: activeSeason.accentHex }}
                >
                  {prefs.particlesEnabled ? `${prefs.particleDensity}%` : '0%'}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={prefs.particlesEnabled ? prefs.particleDensity : 0}
                aria-label="Particle Density"
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onUpdatePrefs({
                    particleDensity: val,
                    particlesEnabled: val > 0,
                  });
                }}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15"
                style={{ accentColor: activeSeason.accentHex }}
              />
            </div>

            {/* Wind Drift Slider */}
            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="flex items-center gap-1.5 opacity-75">
                  <Wind className="h-3 w-3" style={{ color: activeSeason.accentHex }} />
                  {km ? 'កម្លាំងខ្យល់បក់' : 'Wind Drift'}
                </span>
                <span
                  className="tabular-nums font-semibold"
                  style={{ color: activeSeason.accentHex }}
                >
                  {windLabel}
                </span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                step={5}
                value={prefs.windDrift}
                aria-label="Wind Drift"
                onChange={(e) => onUpdatePrefs({ windDrift: Number(e.target.value) })}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15"
                style={{ accentColor: activeSeason.accentHex }}
              />
              <div className="flex justify-between font-mono text-[8.5px] opacity-45">
                <span>{km ? 'ឆ្វេង' : 'Left'}</span>
                <span>{km ? 'ស្ងប់' : 'Calm'}</span>
                <span>{km ? 'ស្តាំ' : 'Right'}</span>
              </div>
            </div>

            {/* UI Snow Accumulation Toggle + Shake Off Snow Action */}
            <div className="flex items-center gap-1.5 pt-0.5">
              <button
                type="button"
                role="switch"
                aria-checked={prefs.snowAccumulation}
                onClick={() => onUpdatePrefs({ snowAccumulation: !prefs.snowAccumulation })}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[10.5px] font-medium transition whitespace-nowrap ${
                  prefs.snowAccumulation
                    ? 'border-white/25 bg-white/10'
                    : 'border-white/10 bg-white/[0.03] opacity-65'
                }`}
              >
                <Layers className="h-3 w-3 shrink-0" />
                <span>{km ? 'គំនរព្រិល UI' : 'UI Snow Piles'}</span>
              </button>

              <button
                type="button"
                onClick={handleShakeSnow}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-[10.5px] font-semibold transition hover:bg-white/15 whitespace-nowrap ${
                  shaking ? 'scale-95 border-sky-300/60 bg-sky-400/20 text-sky-200' : 'border-white/18 bg-white/8'
                }`}
                style={
                  !shaking
                    ? {
                        color: activeSeason.accentHex,
                        borderColor: `rgba(${activeSeason.accentRgb}, 0.35)`,
                      }
                    : undefined
                }
              >
                <Snowflake className={`h-3 w-3 ${shaking ? 'animate-spin' : ''}`} />
                <span>{km ? 'រលាស់ព្រិល' : 'Shake Off Snow'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
