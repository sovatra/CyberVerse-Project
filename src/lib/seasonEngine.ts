export type SeasonId =
  | 'kh-cool'
  | 'kh-hot'
  | 'kh-monsoon'
  | 'world-spring'
  | 'world-summer'
  | 'world-autumn'
  | 'world-winter';

export type SeasonMode = 'auto-kh' | 'auto-world' | 'manual';

export type ParticleEffectMode = 'snow' | 'frost' | 'embers' | 'rain' | 'petals' | 'leaves';

export interface SeasonPreferences {
  mode: SeasonMode;
  manualSeason: SeasonId;
  snowOverride: boolean;
  particlesEnabled: boolean;
  particleDensity: number; // 0..100
  windDrift: number; // -100 (left) .. 0 (calm) .. +100 (right)
  snowAccumulation: boolean;
}

export interface SeasonThemeSpec {
  id: SeasonId;
  group: 'kh' | 'world';
  labelEn: string;
  labelKm: string;
  shortEn: string;
  shortKm: string;
  presetNameEn: string;
  presetNameKm: string;
  effectDescEn: string;
  effectDescKm: string;
  regionEn: string;
  regionKm: string;
  monthRangeEn: string;
  monthRangeKm: string;
  climatologyTempEn: string;
  flagLabel: string;
  accentHex: string;
  accentRgb: string;
  arcSecondaryHex: string;
  atmosphereHex: string;
  backgroundHex: string;
  glowSoftRgba: string;
  particleMode: ParticleEffectMode;
  monsoonRipples: boolean;
  swatchHexes: [string, string, string];
}

export const SEASON_PREFS_STORAGE_KEY = 'cyberverse_season_prefs_v1';

export const SEASON_CATALOG: Record<SeasonId, SeasonThemeSpec> = {
  'kh-cool': {
    id: 'kh-cool',
    group: 'kh',
    labelEn: 'Cool & Dry Season',
    labelKm: 'រដូវរំហើយ (ត្រជាក់)',
    shortEn: 'COOL SEASON',
    shortKm: 'រដូវរំហើយ',
    presetNameEn: 'Cool & Dry',
    presetNameKm: 'រដូវរំហើយ',
    effectDescEn: 'Mist & Frost',
    effectDescKm: 'អ័ព្ទត្រជាក់ & ទឹកកក',
    regionEn: 'PHNOM PENH',
    regionKm: 'ភ្នំពេញ',
    monthRangeEn: 'Nov – Feb',
    monthRangeKm: 'វិច្ឆិកា – កុម្ភៈ',
    climatologyTempEn: '28°C',
    flagLabel: 'KH',
    accentHex: '#38BDF8',
    accentRgb: '56, 189, 248',
    arcSecondaryHex: '#7DD3FC',
    atmosphereHex: '#38BDF8',
    backgroundHex: '#050912',
    glowSoftRgba: 'rgba(56, 189, 248, 0.16)',
    particleMode: 'frost',
    monsoonRipples: false,
    swatchHexes: ['#050912', '#38BDF8', '#7DD3FC'],
  },
  'kh-hot': {
    id: 'kh-hot',
    group: 'kh',
    labelEn: 'Hot Season',
    labelKm: 'រដូវប្រាំង (ក្តៅ)',
    shortEn: 'HOT SEASON',
    shortKm: 'រដូវប្រាំង',
    presetNameEn: 'Hot Season',
    presetNameKm: 'រដូវប្រាំង',
    effectDescEn: 'Golden Dust',
    effectDescKm: 'ធូលីពន្លឺមាស',
    regionEn: 'PHNOM PENH',
    regionKm: 'ភ្នំពេញ',
    monthRangeEn: 'Mar – May',
    monthRangeKm: 'មីនា – ឧសភា',
    climatologyTempEn: '36°C',
    flagLabel: 'KH',
    accentHex: '#F59E0B',
    accentRgb: '245, 158, 11',
    arcSecondaryHex: '#FCD34D',
    atmosphereHex: '#F59E0B',
    backgroundHex: '#100C07',
    glowSoftRgba: 'rgba(245, 158, 11, 0.15)',
    particleMode: 'embers',
    monsoonRipples: false,
    swatchHexes: ['#100C07', '#F59E0B', '#FCD34D'],
  },
  'kh-monsoon': {
    id: 'kh-monsoon',
    group: 'kh',
    labelEn: 'Monsoon Season',
    labelKm: 'រដូវវស្សា',
    shortEn: 'MONSOON',
    shortKm: 'រដូវវស្សា',
    presetNameEn: 'Monsoon',
    presetNameKm: 'រដូវវស្សា',
    effectDescEn: 'Cyber-Rain',
    effectDescKm: 'ភ្លៀង Cyber & រលករ៉ាដា',
    regionEn: 'PHNOM PENH',
    regionKm: 'ភ្នំពេញ',
    monthRangeEn: 'Jun – Oct',
    monthRangeKm: 'មិថុនា – តុលា',
    climatologyTempEn: '29°C',
    flagLabel: 'KH',
    accentHex: '#10B981',
    accentRgb: '16, 185, 129',
    arcSecondaryHex: '#34D399',
    atmosphereHex: '#10B981',
    backgroundHex: '#050E0C',
    glowSoftRgba: 'rgba(16, 185, 129, 0.16)',
    particleMode: 'rain',
    monsoonRipples: true,
    swatchHexes: ['#050E0C', '#10B981', '#34D399'],
  },
  'world-spring': {
    id: 'world-spring',
    group: 'world',
    labelEn: 'World Spring',
    labelKm: 'រដូវផ្ការីក (សកល)',
    shortEn: 'SPRING',
    shortKm: 'ផ្ការីក',
    presetNameEn: 'Spring',
    presetNameKm: 'ផ្ការីក',
    effectDescEn: 'Sakura Petals',
    effectDescKm: 'ផ្កាសាគូរ៉ារសាត់',
    regionEn: 'GLOBAL',
    regionKm: 'សកល',
    monthRangeEn: 'Mar – May',
    monthRangeKm: 'មីនា – ឧសភា',
    climatologyTempEn: '18°C',
    flagLabel: 'GL',
    accentHex: '#F472B6',
    accentRgb: '244, 114, 182',
    arcSecondaryHex: '#2DD4BF',
    atmosphereHex: '#F472B6',
    backgroundHex: '#080B12',
    glowSoftRgba: 'rgba(244, 114, 182, 0.15)',
    particleMode: 'petals',
    monsoonRipples: false,
    swatchHexes: ['#080B12', '#F472B6', '#2DD4BF'],
  },
  'world-summer': {
    id: 'world-summer',
    group: 'world',
    labelEn: 'World Summer',
    labelKm: 'រដូវក្តៅ (សកល)',
    shortEn: 'SUMMER',
    shortKm: 'រដូវក្តៅ',
    presetNameEn: 'Summer',
    presetNameKm: 'រដូវក្តៅ',
    effectDescEn: 'Solar Embers',
    effectDescKm: 'ពន្លឺកម្តៅព្រះអាទិត្យ',
    regionEn: 'GLOBAL',
    regionKm: 'សកល',
    monthRangeEn: 'Jun – Aug',
    monthRangeKm: 'មិថុនា – សីហា',
    climatologyTempEn: '29°C',
    flagLabel: 'GL',
    accentHex: '#FBBF24',
    accentRgb: '251, 191, 36',
    arcSecondaryHex: '#F97316',
    atmosphereHex: '#FBBF24',
    backgroundHex: '#0F0B06',
    glowSoftRgba: 'rgba(251, 191, 36, 0.15)',
    particleMode: 'embers',
    monsoonRipples: false,
    swatchHexes: ['#0F0B06', '#FBBF24', '#F97316'],
  },
  'world-autumn': {
    id: 'world-autumn',
    group: 'world',
    labelEn: 'World Autumn',
    labelKm: 'រដូវស្លឹកឈើជ្រុះ',
    shortEn: 'AUTUMN',
    shortKm: 'ស្លឹកឈើជ្រុះ',
    presetNameEn: 'Autumn',
    presetNameKm: 'ស្លឹកឈើជ្រុះ',
    effectDescEn: 'Fallen Leaves',
    effectDescKm: 'ស្លឹកឈើរសាត់ធ្លាក់',
    regionEn: 'GLOBAL',
    regionKm: 'សកល',
    monthRangeEn: 'Sep – Nov',
    monthRangeKm: 'កញ្ញា – វិច្ឆិកា',
    climatologyTempEn: '14°C',
    flagLabel: 'GL',
    accentHex: '#FB923C',
    accentRgb: '251, 146, 60',
    arcSecondaryHex: '#F59E0B',
    atmosphereHex: '#FB923C',
    backgroundHex: '#100907',
    glowSoftRgba: 'rgba(251, 146, 60, 0.15)',
    particleMode: 'leaves',
    monsoonRipples: false,
    swatchHexes: ['#100907', '#FB923C', '#FDBA74'],
  },
  'world-winter': {
    id: 'world-winter',
    group: 'world',
    labelEn: 'World Winter',
    labelKm: 'រដូវរងា (សកល)',
    shortEn: 'WINTER',
    shortKm: 'រដូវរងា',
    presetNameEn: 'Winter Snow',
    presetNameKm: 'ព្រិលរដូវរងា',
    effectDescEn: 'Snowdrifts',
    effectDescKm: 'ព្រិលអន្តរកម្ម & គំនរព្រិល',
    regionEn: 'GLOBAL',
    regionKm: 'សកល',
    monthRangeEn: 'Dec – Feb',
    monthRangeKm: 'ធ្នូ – កុម្ភៈ',
    climatologyTempEn: '2°C',
    flagLabel: 'GL',
    accentHex: '#7DD3FC',
    accentRgb: '125, 211, 252',
    arcSecondaryHex: '#E0F2FE',
    atmosphereHex: '#7DD3FC',
    backgroundHex: '#040814',
    glowSoftRgba: 'rgba(125, 211, 252, 0.18)',
    particleMode: 'snow',
    monsoonRipples: false,
    swatchHexes: ['#040814', '#7DD3FC', '#E0F2FE'],
  },
};

export const KH_SEASONS: SeasonId[] = ['kh-cool', 'kh-hot', 'kh-monsoon'];
/** Featured 3 World presets displayed in the quick-preview grid */
export const WORLD_PREVIEW_SEASONS: SeasonId[] = [
  'world-winter',
  'world-spring',
  'world-autumn',
];
export const WORLD_SEASONS: SeasonId[] = [
  'world-spring',
  'world-summer',
  'world-autumn',
  'world-winter',
];

export const DEFAULT_SEASON_PREFS: SeasonPreferences = {
  mode: 'auto-kh',
  manualSeason: 'kh-cool',
  snowOverride: false,
  particlesEnabled: true,
  particleDensity: 75,
  windDrift: 0,
  snowAccumulation: true,
};

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

/**
 * Returns the 1-indexed calendar month (1..12) in a given IANA timezone.
 */
export function getMonthInTimeZone(date: Date, timeZone: string): number {
  try {
    const formatted = new Intl.DateTimeFormat('en-US', {
      timeZone,
      month: 'numeric',
    }).format(date);
    const parsed = Number.parseInt(formatted, 10);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 12) {
      return parsed;
    }
  } catch {
    // Fallback to UTC month if timezone isn't available
  }
  return date.getUTCMonth() + 1;
}

/**
 * Formats the live local clock (HH:MM) in Phnom Penh (ICT UTC+7).
 */
export function getPhnomPenhTimeLabel(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Phnom_Penh',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return '';
  }
}

/**
 * Detects Cambodia season from month (Asia/Phnom_Penh):
 * - Nov–Feb: Cool & Dry (kh-cool)
 * - Mar–May: Hot Season (kh-hot)
 * - Jun–Oct: Monsoon Season (kh-monsoon)
 */
export function detectCambodiaSeason(date: Date = new Date()): SeasonId {
  const month = getMonthInTimeZone(date, 'Asia/Phnom_Penh');
  if (month >= 3 && month <= 5) return 'kh-hot';
  if (month >= 6 && month <= 10) return 'kh-monsoon';
  return 'kh-cool';
}

/**
 * Detects global meteorological season (Northern hemisphere primary,
 * or Southern hemisphere if explicitly flipped).
 */
export function detectWorldSeason(
  date: Date = new Date(),
  southernHemisphere = false
): SeasonId {
  const month = getMonthInTimeZone(date, 'UTC');
  let season: SeasonId;
  if (month >= 3 && month <= 5) season = 'world-spring';
  else if (month >= 6 && month <= 8) season = 'world-summer';
  else if (month >= 9 && month <= 11) season = 'world-autumn';
  else season = 'world-winter';

  if (!southernHemisphere) return season;
  const flip: Record<string, SeasonId> = {
    'world-spring': 'world-autumn',
    'world-summer': 'world-winter',
    'world-autumn': 'world-spring',
    'world-winter': 'world-summer',
  };
  return flip[season] ?? season;
}

export function resolveActiveSeasonId(
  prefs: SeasonPreferences,
  date: Date = new Date()
): SeasonId {
  if (prefs.mode === 'manual') {
    return prefs.manualSeason in SEASON_CATALOG ? prefs.manualSeason : 'kh-cool';
  }
  if (prefs.mode === 'auto-world') {
    return detectWorldSeason(date);
  }
  return detectCambodiaSeason(date);
}

export function resolveParticleMode(
  season: SeasonThemeSpec,
  prefs: SeasonPreferences
): ParticleEffectMode | 'off' {
  if (!prefs.particlesEnabled || prefs.particleDensity <= 0) return 'off';
  if (prefs.snowOverride) return 'snow';
  return season.particleMode;
}

export function normalizeSeasonPreferences(raw: unknown): SeasonPreferences {
  if (!raw || typeof raw !== 'object') return DEFAULT_SEASON_PREFS;
  const obj = raw as Record<string, unknown>;
  const mode: SeasonMode =
    obj.mode === 'auto-world' || obj.mode === 'manual' ? obj.mode : 'auto-kh';
  const manualSeason: SeasonId =
    typeof obj.manualSeason === 'string' && obj.manualSeason in SEASON_CATALOG
      ? (obj.manualSeason as SeasonId)
      : 'kh-cool';
  return {
    mode,
    manualSeason,
    snowOverride: Boolean(obj.snowOverride),
    particlesEnabled: typeof obj.particlesEnabled === 'boolean' ? obj.particlesEnabled : true,
    particleDensity: clampNumber(
      obj.particleDensity,
      0,
      100,
      DEFAULT_SEASON_PREFS.particleDensity
    ),
    windDrift: clampNumber(obj.windDrift, -100, 100, DEFAULT_SEASON_PREFS.windDrift),
    snowAccumulation:
      typeof obj.snowAccumulation === 'boolean'
        ? obj.snowAccumulation
        : DEFAULT_SEASON_PREFS.snowAccumulation,
  };
}

export function loadSeasonPreferences(): SeasonPreferences {
  try {
    const raw = window.localStorage.getItem(SEASON_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_SEASON_PREFS;
    return normalizeSeasonPreferences(JSON.parse(raw));
  } catch {
    return DEFAULT_SEASON_PREFS;
  }
}

export function saveSeasonPreferences(prefs: SeasonPreferences): void {
  try {
    window.localStorage.setItem(SEASON_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}
