import type { GeoAttackVector, Severity } from './types';

export type ContinentId =
  | 'north-america'
  | 'south-america'
  | 'europe'
  | 'africa'
  | 'asia'
  | 'oceania';

export type HeatTier = 'nominal' | 'low' | 'moderate' | 'high' | 'critical';

export interface ContinentMeta {
  id: ContinentId;
  labelEn: string;
  labelKm: string;
  shortCode: string;
  centerLat: number;
  centerLon: number;
  /** Approximate visual radius in degrees on equirectangular projection */
  spreadDeg: number;
}

export interface ContinentHeatMetric extends ContinentMeta {
  vectorCount: number;
  criticalCount: number;
  highCount: number;
  totalMbps: number;
  totalPps: number;
  weightedScore: number;
  /** Normalized 0..1 relative to the hottest continent */
  intensity: number;
  tier: HeatTier;
  countries: string[];
}

export interface HeatHotspot {
  id: string;
  continentId: ContinentId;
  label: string;
  lat: number;
  lon: number;
  weight: number;
  /** Normalized 0.18..1 intensity for thermal gradient rendering */
  intensity: number;
  mbps: number;
  severity: Severity;
}

export const CONTINENT_METADATA: ContinentMeta[] = [
  {
    id: 'north-america',
    labelEn: 'North America',
    labelKm: 'អាមេរិកខាងជើង',
    shortCode: 'NA',
    centerLat: 42,
    centerLon: -98,
    spreadDeg: 34,
  },
  {
    id: 'south-america',
    labelEn: 'South America',
    labelKm: 'អាមេរិកខាងត្បូង',
    shortCode: 'SA',
    centerLat: -16,
    centerLon: -60,
    spreadDeg: 28,
  },
  {
    id: 'europe',
    labelEn: 'Europe',
    labelKm: 'អឺរ៉ុប',
    shortCode: 'EU',
    centerLat: 51,
    centerLon: 13,
    spreadDeg: 24,
  },
  {
    id: 'africa',
    labelEn: 'Africa',
    labelKm: 'អាហ្វ្រិក',
    shortCode: 'AF',
    centerLat: 4,
    centerLon: 20,
    spreadDeg: 30,
  },
  {
    id: 'asia',
    labelEn: 'Asia',
    labelKm: 'អាស៊ី',
    shortCode: 'AS',
    centerLat: 34,
    centerLon: 98,
    spreadDeg: 36,
  },
  {
    id: 'oceania',
    labelEn: 'Oceania',
    labelKm: 'អូសេអានី',
    shortCode: 'OC',
    centerLat: -25,
    centerLon: 136,
    spreadDeg: 24,
  },
];

const COUNTRY_CONTINENT_OVERRIDES: Record<string, ContinentId> = {
  'united states': 'north-america',
  usa: 'north-america',
  canada: 'north-america',
  mexico: 'north-america',
  brazil: 'south-america',
  argentina: 'south-america',
  chile: 'south-america',
  colombia: 'south-america',
  peru: 'south-america',
  netherlands: 'europe',
  germany: 'europe',
  'united kingdom': 'europe',
  uk: 'europe',
  france: 'europe',
  romania: 'europe',
  poland: 'europe',
  ukraine: 'europe',
  spain: 'europe',
  italy: 'europe',
  sweden: 'europe',
  nigeria: 'africa',
  'south africa': 'africa',
  egypt: 'africa',
  kenya: 'africa',
  morocco: 'africa',
  ethiopia: 'africa',
  ghana: 'africa',
  algeria: 'africa',
  singapore: 'asia',
  cambodia: 'asia',
  japan: 'asia',
  'south korea': 'asia',
  korea: 'asia',
  china: 'asia',
  india: 'asia',
  vietnam: 'asia',
  thailand: 'asia',
  indonesia: 'asia',
  malaysia: 'asia',
  philippines: 'asia',
  taiwan: 'asia',
  'hong kong': 'asia',
  russia: 'asia',
  israel: 'asia',
  'united arab emirates': 'asia',
  australia: 'oceania',
  'new zealand': 'oceania',
};

const SEVERITY_WEIGHTS: Record<Severity, number> = {
  critical: 1.8,
  high: 1.35,
  medium: 0.9,
  low: 0.55,
  info: 0.35,
};

/**
 * Classifies an origin lat/lon (with optional country override) into one of
 * the six populated continents for GeoIP density aggregation.
 */
export function classifyContinent(
  lat: number,
  lon: number,
  country?: string
): ContinentId {
  if (country) {
    const normalized = country.trim().toLowerCase();
    const mapped = COUNTRY_CONTINENT_OVERRIDES[normalized];
    if (mapped) return mapped;
  }

  // Fallback geographic bounding heuristic
  if (lon <= -25) {
    return lat >= 12 ? 'north-america' : 'south-america';
  }
  if (lon >= 110 && lat <= -10) {
    return 'oceania';
  }
  if (lon >= -25 && lon <= 45) {
    if (lat >= 35) return 'europe';
    return 'africa';
  }
  if (lon > 45 && lat <= -10 && lon >= 110) {
    return 'oceania';
  }
  if (lon > 45 && lon <= 180) {
    return lat < -8 && lon >= 112 ? 'oceania' : 'asia';
  }
  return 'asia';
}

export function intensityToTier(intensity: number, vectorCount: number): HeatTier {
  if (vectorCount <= 0 || intensity <= 0.01) return 'nominal';
  if (intensity >= 0.8) return 'critical';
  if (intensity >= 0.55) return 'high';
  if (intensity >= 0.28) return 'moderate';
  return 'low';
}

/**
 * Maps a normalized heat intensity [0..1] into a smooth thermal RGBA color stop
 * suitable for canvas radial gradients (cyan -> amber -> orange -> crimson).
 */
export function intensityToRgba(intensity: number, alpha = 0.6): string {
  const t = Math.max(0, Math.min(1, intensity));
  const a = Math.max(0, Math.min(1, alpha)).toFixed(3);

  let r: number;
  let g: number;
  let b: number;

  if (t < 0.35) {
    // Sky cyan -> Emerald-amber transition
    const k = t / 0.35;
    r = Math.round(56 + (250 - 56) * k);
    g = Math.round(189 + (204 - 189) * k);
    b = Math.round(248 + (21 - 248) * k);
  } else if (t < 0.7) {
    // Amber -> Burnt Orange
    const k = (t - 0.35) / 0.35;
    r = Math.round(250 + (249 - 250) * k);
    g = Math.round(204 + (115 - 204) * k);
    b = Math.round(21 + (22 - 21) * k);
  } else {
    // Orange -> Crimson Threat Red
    const k = (t - 0.7) / 0.3;
    r = Math.round(249 + (239 - 249) * k);
    g = Math.round(115 + (68 - 115) * k);
    b = Math.round(22 + (68 - 22) * k);
  }

  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

/**
 * Aggregates live GeoIP attack vectors into per-continent threat intensity metrics,
 * normalized against the highest-pressure continent so the heatmap stays readable
 * across changing traffic bursts.
 */
export function computeContinentHeatmap(
  vectors: GeoAttackVector[]
): ContinentHeatMetric[] {
  const buckets = new Map<
    ContinentId,
    {
      meta: ContinentMeta;
      vectorCount: number;
      criticalCount: number;
      highCount: number;
      totalMbps: number;
      totalPps: number;
      weightedScore: number;
      countries: Set<string>;
    }
  >();

  for (const meta of CONTINENT_METADATA) {
    buckets.set(meta.id, {
      meta,
      vectorCount: 0,
      criticalCount: 0,
      highCount: 0,
      totalMbps: 0,
      totalPps: 0,
      weightedScore: 0,
      countries: new Set<string>(),
    });
  }

  for (const vec of vectors) {
    const id = classifyContinent(vec.sourceLat, vec.sourceLon, vec.originCountry);
    const bucket = buckets.get(id);
    if (!bucket) continue;

    const sevWeight = SEVERITY_WEIGHTS[vec.severity] ?? 0.7;
    const throughputFactor = Math.max(20, vec.throughputMbps);
    bucket.vectorCount += 1;
    if (vec.severity === 'critical') bucket.criticalCount += 1;
    if (vec.severity === 'high') bucket.highCount += 1;
    bucket.totalMbps += Math.max(0, vec.throughputMbps);
    bucket.totalPps += Math.max(0, vec.packetsPerSec);
    bucket.weightedScore += throughputFactor * sevWeight;
    bucket.countries.add(vec.originCountry);
  }

  let maxScore = 0;
  for (const b of buckets.values()) {
    if (b.weightedScore > maxScore) maxScore = b.weightedScore;
  }

  const metrics: ContinentHeatMetric[] = Array.from(buckets.values()).map((b) => {
    const intensity =
      maxScore > 0 && b.weightedScore > 0
        ? Math.max(0.12, Math.min(1, b.weightedScore / maxScore))
        : 0;
    return {
      ...b.meta,
      vectorCount: b.vectorCount,
      criticalCount: b.criticalCount,
      highCount: b.highCount,
      totalMbps: Math.round(b.totalMbps),
      totalPps: Math.round(b.totalPps),
      weightedScore: Math.round(b.weightedScore),
      intensity: Number(intensity.toFixed(3)),
      tier: intensityToTier(intensity, b.vectorCount),
      countries: Array.from(b.countries).sort(),
    };
  });

  // Sort hottest continents first while preserving deterministic tie-breaking
  metrics.sort((a, b) => {
    if (b.weightedScore !== a.weightedScore) return b.weightedScore - a.weightedScore;
    if (b.vectorCount !== a.vectorCount) return b.vectorCount - a.vectorCount;
    return a.labelEn.localeCompare(b.labelEn);
  });

  return metrics;
}

/**
 * Generates individual radial hotspot records for each attack origin vector so
 * the 2D map heatmap reveals both local city clusters and continent-level pressure.
 */
export function buildHeatHotspots(vectors: GeoAttackVector[]): HeatHotspot[] {
  if (vectors.length === 0) return [];

  const weighted = vectors.map((vec) => {
    const weight = Math.max(20, vec.throughputMbps) * (SEVERITY_WEIGHTS[vec.severity] ?? 0.7);
    return { vec, weight };
  });

  const maxWeight = weighted.reduce((m, item) => Math.max(m, item.weight), 1);

  return weighted.map(({ vec, weight }) => {
    const normalized = Math.max(0.18, Math.min(1, weight / maxWeight));
    return {
      id: vec.id,
      continentId: classifyContinent(vec.sourceLat, vec.sourceLon, vec.originCountry),
      label: `${vec.originCity}, ${vec.originCountry}`,
      lat: vec.sourceLat,
      lon: vec.sourceLon,
      weight: Math.round(weight),
      intensity: Number(normalized.toFixed(3)),
      mbps: Math.max(0, vec.throughputMbps),
      severity: vec.severity,
    };
  });
}

export function getTierColorClasses(tier: HeatTier): {
  bar: string;
  text: string;
  border: string;
  badgeBg: string;
} {
  switch (tier) {
    case 'critical':
      return {
        bar: 'bg-red-500',
        text: 'text-red-400',
        border: 'border-red-500/40',
        badgeBg: 'bg-red-500/15',
      };
    case 'high':
      return {
        bar: 'bg-orange-400',
        text: 'text-orange-300',
        border: 'border-orange-500/40',
        badgeBg: 'bg-orange-500/15',
      };
    case 'moderate':
      return {
        bar: 'bg-amber-400',
        text: 'text-amber-300',
        border: 'border-amber-500/35',
        badgeBg: 'bg-amber-500/15',
      };
    case 'low':
      return {
        bar: 'bg-sky-400',
        text: 'text-sky-300',
        border: 'border-sky-500/35',
        badgeBg: 'bg-sky-500/15',
      };
    default:
      return {
        bar: 'bg-slate-700',
        text: 'text-slate-400',
        border: 'border-slate-800',
        badgeBg: 'bg-slate-800/50',
      };
  }
}
