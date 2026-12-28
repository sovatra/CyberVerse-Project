import type { CisaKevItem } from './threatIntelLive';
import type { GeoAttackVector, Severity } from './types';

export type WallboardRegionId =
  | 'all'
  | 'north-america'
  | 'south-america'
  | 'europe'
  | 'asia'
  | 'apac'
  | 'mena'
  | 'africa';

export interface WallboardRegionDef {
  id: WallboardRegionId;
  labelEn: string;
  labelKm: string;
  centerLat: number;
  centerLon: number;
  zoom: number;
}

export const WALLBOARD_REGIONS: WallboardRegionDef[] = [
  { id: 'all', labelEn: 'Worldwide', labelKm: 'ពិភពលោកទាំងមូល', centerLat: 16, centerLon: 8, zoom: 1 },
  { id: 'north-america', labelEn: 'North America', labelKm: 'អាមេរិកខាងជើង', centerLat: 39, centerLon: -98, zoom: 2.3 },
  { id: 'south-america', labelEn: 'South America', labelKm: 'អាមេរិកខាងត្បូង', centerLat: -16, centerLon: -60, zoom: 2.2 },
  { id: 'europe', labelEn: 'Europe', labelKm: 'អឺរ៉ុប', centerLat: 51, centerLon: 13, zoom: 3.1 },
  { id: 'asia', labelEn: 'Asia', labelKm: 'អាស៊ី', centerLat: 34, centerLon: 92, zoom: 2.1 },
  { id: 'apac', labelEn: 'APAC', labelKm: 'អាស៊ីប៉ាស៊ីហ្វិក', centerLat: 10, centerLon: 118, zoom: 2.1 },
  { id: 'mena', labelEn: 'MENA', labelKm: 'មជ្ឈិមបូព៌ា & អាហ្វ្រិកខាងជើង', centerLat: 26, centerLon: 36, zoom: 2.8 },
  { id: 'africa', labelEn: 'Africa', labelKm: 'អាហ្វ្រិក', centerLat: 2, centerLon: 20, zoom: 2.2 },
];

export const WALLBOARD_LAT_MIN = -58;
export const WALLBOARD_LAT_MAX = 78;

export function latLonToWallboardXY(
  lat: number,
  lon: number,
  width: number,
  height: number
): { x: number; y: number } {
  const clampedLat = Math.max(WALLBOARD_LAT_MIN, Math.min(WALLBOARD_LAT_MAX, lat));
  const x = ((lon + 180) / 360) * width;
  const y = ((WALLBOARD_LAT_MAX - clampedLat) / (WALLBOARD_LAT_MAX - WALLBOARD_LAT_MIN)) * height;
  return { x, y };
}

export function wallboardXYToLatLon(
  x: number,
  y: number,
  width: number,
  height: number
): { lat: number; lon: number } {
  const lon = (x / Math.max(1, width)) * 360 - 180;
  const lat = WALLBOARD_LAT_MAX - (y / Math.max(1, height)) * (WALLBOARD_LAT_MAX - WALLBOARD_LAT_MIN);
  return {
    lat: Math.max(-90, Math.min(90, lat)),
    lon: Math.max(-180, Math.min(180, lon)),
  };
}

const MENA_COUNTRIES = new Set([
  'egypt', 'uae', 'united arab emirates', 'saudi arabia', 'israel', 'iran',
  'iraq', 'jordan', 'lebanon', 'qatar', 'kuwait', 'bahrain', 'oman', 'yemen',
  'morocco', 'algeria', 'tunisia', 'libya', 'turkey', 'syria',
]);

const APAC_COUNTRIES = new Set([
  'cambodia', 'singapore', 'japan', 'south korea', 'north korea', 'australia',
  'new zealand', 'vietnam', 'thailand', 'indonesia', 'malaysia', 'philippines',
  'hong kong', 'taiwan', 'china', 'india', 'myanmar', 'laos', 'bangladesh',
  'pakistan', 'sri lanka',
]);

const NORTH_AMERICA_COUNTRIES = new Set([
  'united states', 'united states of america', 'usa', 'canada', 'mexico', 'panama',
  'costa rica', 'guatemala', 'cuba', 'dominican republic',
]);

const SOUTH_AMERICA_COUNTRIES = new Set([
  'brazil', 'argentina', 'chile', 'colombia', 'peru', 'venezuela', 'ecuador',
  'bolivia', 'paraguay', 'uruguay',
]);

const EUROPE_COUNTRIES = new Set([
  'germany', 'netherlands', 'united kingdom', 'uk', 'france', 'italy', 'spain',
  'poland', 'romania', 'ukraine', 'sweden', 'finland', 'norway', 'denmark',
  'switzerland', 'austria', 'belgium', 'czechia', 'czech republic', 'bulgaria',
  'hungary', 'portugal', 'greece', 'ireland', 'moldova', 'belarus', 'lithuania',
  'latvia', 'estonia', 'russia', 'serbia', 'croatia',
]);

const AFRICA_COUNTRIES = new Set([
  'south africa', 'nigeria', 'kenya', 'ethiopia', 'ghana', 'tanzania',
  'uganda', 'seychelles', 'morocco', 'algeria', 'tunisia', 'libya', 'egypt',
  'angola', 'senegal', 'cameroon', 'morocco',
]);

export function classifyWallboardRegion(
  lat: number,
  lon: number,
  countryName = ''
): WallboardRegionId[] {
  const key = countryName.trim().toLowerCase();
  const matched = new Set<WallboardRegionId>();

  if (MENA_COUNTRIES.has(key)) matched.add('mena');
  if (APAC_COUNTRIES.has(key)) {
    matched.add('apac');
    if (key !== 'australia' && key !== 'new zealand') matched.add('asia');
  }
  if (NORTH_AMERICA_COUNTRIES.has(key)) matched.add('north-america');
  if (SOUTH_AMERICA_COUNTRIES.has(key)) matched.add('south-america');
  if (EUROPE_COUNTRIES.has(key)) matched.add('europe');
  if (AFRICA_COUNTRIES.has(key)) matched.add('africa');
  if (key === 'kazakhstan' || key === 'uzbekistan' || key === 'mongolia') matched.add('asia');

  if (matched.size > 0) return Array.from(matched);

  // Geographic fallback
  if (lon < -30) {
    return lat >= 12 ? ['north-america'] : ['south-america'];
  }
  if (lon >= -20 && lon <= 60) {
    if (lat >= 36) return ['europe'];
    if (lat >= 12 && lon >= -12) return ['mena', 'africa'];
    return ['africa'];
  }
  if (lat < -10 && lon >= 105) return ['apac'];
  return ['asia', 'apac'];
}

export function filterVectorsByWallboardRegion(
  vectors: GeoAttackVector[],
  region: WallboardRegionId
): GeoAttackVector[] {
  if (region === 'all') return vectors;
  return vectors.filter((v) => {
    const srcRegions = classifyWallboardRegion(v.sourceLat, v.sourceLon, v.originCountry);
    const dstRegions = classifyWallboardRegion(v.targetLat, v.targetLon, v.targetCity);
    return srcRegions.includes(region) || dstRegions.includes(region);
  });
}

const COUNTRY_ISO_CODES: Record<string, string> = {
  'united states': 'US',
  'united states of america': 'US',
  usa: 'US',
  china: 'CN',
  russia: 'RU',
  germany: 'DE',
  netherlands: 'NL',
  'united kingdom': 'GB',
  uk: 'GB',
  france: 'FR',
  brazil: 'BR',
  india: 'IN',
  singapore: 'SG',
  japan: 'JP',
  'south korea': 'KR',
  'north korea': 'KP',
  australia: 'AU',
  'new zealand': 'NZ',
  canada: 'CA',
  poland: 'PL',
  romania: 'RO',
  ukraine: 'UA',
  italy: 'IT',
  spain: 'ES',
  sweden: 'SE',
  finland: 'FI',
  norway: 'NO',
  turkey: 'TR',
  vietnam: 'VN',
  thailand: 'TH',
  indonesia: 'ID',
  cambodia: 'KH',
  malaysia: 'MY',
  'hong kong': 'HK',
  taiwan: 'TW',
  bulgaria: 'BG',
  czechia: 'CZ',
  switzerland: 'CH',
  mexico: 'MX',
  'south africa': 'ZA',
  seychelles: 'SC',
  panama: 'PA',
  moldova: 'MD',
  kazakhstan: 'KZ',
  iran: 'IR',
  belarus: 'BY',
  lithuania: 'LT',
  latvia: 'LV',
  uae: 'AE',
  'united arab emirates': 'AE',
  israel: 'IL',
  egypt: 'EG',
  chile: 'CL',
  argentina: 'AR',
  colombia: 'CO',
  peru: 'PE',
  philippines: 'PH',
  nigeria: 'NG',
  kenya: 'KE',
};

export function getCountryIsoCode(countryName: string): string {
  const key = countryName.trim().toLowerCase();
  if (COUNTRY_ISO_CODES[key]) return COUNTRY_ISO_CODES[key];
  if (/^[a-z]{2}$/i.test(key)) return key.toUpperCase();
  return 'GL';
}

export function isoToFlagEmoji(iso: string): string {
  const upper = iso.toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper) || upper === 'GL') return '🌐';
  const a = 0x1f1e6 + (upper.charCodeAt(0) - 65);
  const b = 0x1f1e6 + (upper.charCodeAt(1) - 65);
  return String.fromCodePoint(a, b);
}

export interface ThreatSignatureRank {
  id: string;
  label: string;
  count: number;
  pct: number;
  severity: Severity;
  kind: 'vector' | 'kev';
  filterTerm: string;
}

export function computeTopThreatSignatures(
  vectors: GeoAttackVector[],
  cisaKev: CisaKevItem[],
  limit = 8
): ThreatSignatureRank[] {
  const map = new Map<
    string,
    { label: string; count: number; severity: Severity; kind: 'vector' | 'kev'; filterTerm: string }
  >();

  const sevRank = (s: Severity) => (s === 'critical' ? 4 : s === 'high' ? 3 : s === 'medium' ? 2 : 1);

  for (const v of vectors) {
    const cleanLabel =
      v.vectorType === 'Botnet C2'
        ? v.originCity || v.protocol || v.vectorType
        : v.vectorType;
    const key = `v:${cleanLabel.toLowerCase()}`;
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
      if (sevRank(v.severity) > sevRank(existing.severity)) existing.severity = v.severity;
    } else {
      map.set(key, {
        label: cleanLabel,
        count: 1,
        severity: v.severity,
        kind: 'vector',
        filterTerm: cleanLabel,
      });
    }
  }

  for (const k of cisaKev.slice(0, 12)) {
    const vendor = (k.vendorProject || k.product || k.cveID).trim();
    const label = `${k.cveID} · ${vendor}`;
    const key = `k:${k.cveID}`;
    if (!map.has(key)) {
      map.set(key, {
        label,
        count: 1,
        severity: k.knownRansomwareCampaignUse === 'Known' ? 'critical' : 'high',
        kind: 'kev',
        filterTerm: k.cveID,
      });
    }
  }

  const sorted = Array.from(map.entries())
    .map(([id, item]) => ({ id, ...item }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return sevRank(b.severity) - sevRank(a.severity);
    })
    .slice(0, limit);

  const maxCount = Math.max(1, ...sorted.map((s) => s.count));
  return sorted.map((item) => ({
    ...item,
    pct: Math.max(12, Math.round((item.count / maxCount) * 100)),
  }));
}

export interface CountryRankEntry {
  country: string;
  iso: string;
  flag: string;
  vectorCount: number;
  criticalCount: number;
  totalMbps: number;
  pct: number;
}

export function computeTopOriginCountries(
  vectors: GeoAttackVector[],
  limit = 9
): CountryRankEntry[] {
  const byCountry = new Map<string, { vectorCount: number; criticalCount: number; totalMbps: number }>();

  for (const v of vectors) {
    const name = v.originCountry?.trim() || 'Unknown';
    if (name.toLowerCase() === 'sans dshield feed') continue;
    const prev = byCountry.get(name) ?? { vectorCount: 0, criticalCount: 0, totalMbps: 0 };
    prev.vectorCount += 1;
    if (v.severity === 'critical') prev.criticalCount += 1;
    prev.totalMbps += v.throughputMbps || 0;
    byCountry.set(name, prev);
  }

  const sorted = Array.from(byCountry.entries())
    .map(([country, stats]) => {
      const iso = getCountryIsoCode(country);
      return {
        country,
        iso,
        flag: isoToFlagEmoji(iso),
        ...stats,
        pct: 0,
      };
    })
    .sort((a, b) => {
      if (b.vectorCount !== a.vectorCount) return b.vectorCount - a.vectorCount;
      return b.totalMbps - a.totalMbps;
    })
    .slice(0, limit);

  const maxCount = Math.max(1, ...sorted.map((c) => c.vectorCount));
  return sorted.map((c) => ({
    ...c,
    pct: Math.max(14, Math.round((c.vectorCount / maxCount) * 100)),
  }));
}

export interface FeedBreakdownEntry {
  id: string;
  labelEn: string;
  labelKm: string;
  count: number;
  pct: number;
  tone: 'crimson' | 'amber' | 'emerald' | 'sky';
}

export function computeFeedBreakdown(
  vectors: GeoAttackVector[],
  cisaKev: CisaKevItem[]
): FeedBreakdownEntry[] {
  let botnet = 0;
  let scans = 0;
  let appProbes = 0;
  let blocked = 0;

  for (const v of vectors) {
    if (v.vectorType === 'Botnet C2') botnet += 1;
    else if (v.vectorType === 'Sensor Scan' || v.vectorType === 'Redis Scan') scans += 1;
    else appProbes += 1;
    if (v.action === 'Blocked') blocked += 1;
  }

  const ransomwareKev = cisaKev.filter((k) => k.knownRansomwareCampaignUse === 'Known').length;

  const entries: Omit<FeedBreakdownEntry, 'pct'>[] = [
    { id: 'botnet', labelEn: 'Botnet C2 Indicators', labelKm: 'Botnet C2 ផ្ទាល់', count: botnet, tone: 'crimson' },
    { id: 'scans', labelEn: 'Multi-Port Sensor Scans', labelKm: 'ស្កេនច្រក Sensor', count: scans, tone: 'amber' },
    { id: 'probes', labelEn: 'Web / SSH / DDoS Probes', labelKm: 'ការសាកល្បង Web / SSH', count: appProbes, tone: 'sky' },
    { id: 'kev-ransom', labelEn: 'Ransomware-Linked KEV', labelKm: 'KEV ទាក់ទង Ransomware', count: ransomwareKev, tone: 'crimson' },
    { id: 'blocked', labelEn: 'Blocked / Contained', labelKm: 'បានទប់ស្កាត់រួច', count: blocked, tone: 'emerald' },
  ];

  const maxCount = Math.max(1, ...entries.map((e) => e.count));
  return entries.map((e) => ({
    ...e,
    pct: e.count === 0 ? 0 : Math.max(10, Math.round((e.count / maxCount) * 100)),
  }));
}

export function normalizeCountryNameForAtlas(originCountry: string): string {
  const key = originCountry.trim().toLowerCase();
  if (key === 'usa' || key === 'united states') return 'united states of america';
  if (key === 'uk') return 'united kingdom';
  if (key === 'czechia') return 'czechia';
  if (key === 'uae') return 'united arab emirates';
  return key;
}

export interface FormattedIndicatorTime {
  display: string;
  clock: string;
  isRelative: boolean;
}

/**
 * Formats indicator timestamps without leaving dead "00:00:00" strings.
 * Uses true relative time when sub-day timestamp exists, or feed sync relative age / date label
 * when upstream feeds (like Feodo daily snapshots) supply midnight UTC markers.
 */
export function formatIndicatorTimestamp(
  timestamp: string,
  nowMs: number,
  fetchedAtIso?: string
): FormattedIndicatorTime {
  const raw = (timestamp || '').trim();
  const isDateOnlyMidnight =
    /T00:00:00(?:\.0+)?Z$/i.test(raw) || /^\d{4}-\d{2}-\d{2}$/.test(raw);

  const parsedTs = Date.parse(raw);
  const parsedSync = fetchedAtIso ? Date.parse(fetchedAtIso) : Number.NaN;

  const formatElapsed = (diffMs: number): string => {
    const sec = Math.max(1, Math.floor(diffMs / 1000));
    if (sec < 60) return `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const days = Math.floor(hr / 24);
    return `${days}d ago`;
  };

  if (!isDateOnlyMidnight && Number.isFinite(parsedTs)) {
    const diff = Math.max(0, nowMs - parsedTs);
    const d = new Date(parsedTs);
    const clock = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
    return {
      display: diff < 86_400_000 ? formatElapsed(diff) : d.toISOString().slice(5, 10),
      clock,
      isRelative: diff < 86_400_000,
    };
  }

  // Date-only daily indicator snapshot (avoid dead 00:00:00)
  if (Number.isFinite(parsedSync)) {
    const syncDiff = Math.max(0, nowMs - parsedSync);
    const dSync = new Date(parsedSync);
    const clock = `${String(dSync.getHours()).padStart(2, '0')}:${String(dSync.getMinutes()).padStart(2, '0')}:${String(dSync.getSeconds()).padStart(2, '0')}`;
    return {
      display: formatElapsed(syncDiff),
      clock,
      isRelative: true,
    };
  }

  if (Number.isFinite(parsedTs)) {
    const days = Math.max(0, Math.floor((nowMs - parsedTs) / 86_400_000));
    return {
      display: days === 0 ? 'Today' : `${days}d ago`,
      clock: raw.slice(0, 10),
      isRelative: days === 0,
    };
  }

  const nowD = new Date(nowMs);
  const clock = `${String(nowD.getHours()).padStart(2, '0')}:${String(nowD.getMinutes()).padStart(2, '0')}:${String(nowD.getSeconds()).padStart(2, '0')}`;
  return { display: 'Live', clock, isRelative: true };
}

/**
 * Separates live active attack/C2 signatures from static CISA KEV CVEs.
 */
export function computeActiveThreatSignatures(
  vectors: GeoAttackVector[],
  limit = 8
): ThreatSignatureRank[] {
  return computeTopThreatSignatures(vectors, [], limit);
}

/**
 * Separates CISA KEV software advisories into their own ranked list.
 */
export function computeKevAdvisoriesRank(
  cisaKev: CisaKevItem[],
  limit = 8
): ThreatSignatureRank[] {
  const seen = new Set<string>();
  const rows: ThreatSignatureRank[] = [];
  for (let i = 0; i < cisaKev.length && rows.length < limit; i += 1) {
    const k = cisaKev[i];
    if (!k?.cveID || seen.has(k.cveID)) continue;
    seen.add(k.cveID);
    const vendor = (k.vendorProject || k.product || k.cveID).trim();
    const isRansom = k.knownRansomwareCampaignUse === 'Known';
    rows.push({
      id: `kev:${k.cveID}`,
      label: `${k.cveID} · ${vendor}`,
      count: 1,
      pct: isRansom ? 100 : Math.max(36, 86 - rows.length * 6),
      severity: isRansom ? 'critical' : 'high',
      kind: 'kev',
      filterTerm: k.cveID,
    });
  }
  return rows;
}

export interface GroupedFeedRow {
  groupKey: string;
  primary: GeoAttackVector;
  members: GeoAttackVector[];
  count: number;
  highestSeverity: Severity;
  asns: string[];
}

const SEVERITY_WEIGHT: Record<Severity, number> = {
  critical: 5,
  high: 4,
  medium: 3,
  low: 2,
  info: 1,
};

/**
 * De-duplicates repeated threat feed entries matching origin + vector type + target
 * into clean aggregated rows with hit counters (e.g. x4).
 */
export function deduplicateFeedVectors(vectors: GeoAttackVector[]): GroupedFeedRow[] {
  const groups = new Map<string, GroupedFeedRow>();

  for (const vec of vectors) {
    const originNorm = vec.originCountry.trim().toLowerCase();
    const cityNorm = vec.originCity.trim().toLowerCase();
    const targetNorm = vec.targetCity.trim().toLowerCase();
    const typeNorm = vec.vectorType.trim().toLowerCase();
    // Group identical attack families from same country/city toward same SOC hub
    const groupKey = `${typeNorm}|${originNorm}|${cityNorm}|${targetNorm}`;

    const existing = groups.get(groupKey);
    if (!existing) {
      groups.set(groupKey, {
        groupKey,
        primary: vec,
        members: [vec],
        count: 1,
        highestSeverity: vec.severity,
        asns: vec.asn ? [vec.asn] : [],
      });
    } else {
      existing.members.push(vec);
      existing.count += 1;
      if (SEVERITY_WEIGHT[vec.severity] > SEVERITY_WEIGHT[existing.highestSeverity]) {
        existing.highestSeverity = vec.severity;
        existing.primary = vec;
      }
      if (vec.asn && !existing.asns.includes(vec.asn)) {
        existing.asns.push(vec.asn);
      }
    }
  }

  return Array.from(groups.values());
}

export interface MitreEnrichment {
  techniqueId: string;
  techniqueName: string;
  tactic: string;
  targetPort: string;
}

/**
 * Enriches any telemetry vector with an accurate MITRE ATT&CK technique ID and parsed port.
 */
export function enrichVectorWithMitre(vec: GeoAttackVector): MitreEnrichment {
  const portMatch = vec.protocol.match(/\b(\d{1,5})\b/);
  const targetPort = portMatch ? `TCP/${portMatch[1]}` : 'Multi-Port';

  switch (vec.vectorType) {
    case 'Botnet C2':
      return {
        techniqueId: 'T1071.001',
        techniqueName: 'Application Layer Protocol: Web Protocols',
        tactic: 'Command and Control',
        targetPort: portMatch ? `TCP/${portMatch[1]}` : 'TCP/443',
      };
    case 'Sensor Scan':
    case 'Redis Scan':
      return {
        techniqueId: 'T1046',
        techniqueName: 'Network Service Discovery',
        tactic: 'Discovery',
        targetPort: vec.vectorType === 'Redis Scan' ? 'TCP/6379' : targetPort,
      };
    case 'SSH Brute Force':
      return {
        techniqueId: 'T1110.001',
        techniqueName: 'Brute Force: Password Guessing',
        tactic: 'Credential Access',
        targetPort: portMatch ? `TCP/${portMatch[1]}` : 'TCP/22',
      };
    case 'Credential Stuffing':
      return {
        techniqueId: 'T1110.004',
        techniqueName: 'Brute Force: Credential Stuffing',
        tactic: 'Credential Access',
        targetPort: portMatch ? `TCP/${portMatch[1]}` : 'TCP/443',
      };
    case 'SQLi Probe':
      return {
        techniqueId: 'T1190',
        techniqueName: 'Exploit Public-Facing Application',
        tactic: 'Initial Access',
        targetPort: portMatch ? `TCP/${portMatch[1]}` : 'TCP/443',
      };
    case 'SYN Flood':
      return {
        techniqueId: 'T1498',
        techniqueName: 'Network Denial of Service',
        tactic: 'Impact',
        targetPort,
      };
    case 'TLS Downgrade':
      return {
        techniqueId: 'T1557',
        techniqueName: 'Adversary-in-the-Middle',
        tactic: 'Credential Access',
        targetPort: portMatch ? `TCP/${portMatch[1]}` : 'TCP/443',
      };
    default:
      return {
        techniqueId: 'T1595',
        techniqueName: 'Active Scanning',
        tactic: 'Reconnaissance',
        targetPort,
      };
  }
}

export interface SocPlaybookSnippets {
  iptables: string;
  ufw: string;
  cloudflareWaf: string;
}

function sanitizeSafeIp(rawIp: string): string {
  const trimmed = rawIp.trim();
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(trimmed)) return trimmed;
  if (/^[0-9a-fA-F:]{3,39}$/.test(trimmed) && trimmed.includes(':')) return trimmed;
  return '198.51.100.1';
}

function sanitizeSafeCve(rawCve: string): string {
  const upper = rawCve.trim().toUpperCase();
  if (/^CVE-\d{4}-\d{4,7}$/.test(upper)) return upper;
  return 'CVE-ADV-REVIEW';
}

/**
 * Generates strictly defensive mitigation/firewall snippets with sanitized IPs and CVEs.
 */
export function buildSocPlaybookSnippets(
  vec: GeoAttackVector | null,
  kev: CisaKevItem | null
): SocPlaybookSnippets {
  if (vec) {
    const safeIp = sanitizeSafeIp(vec.sourceIp);
    const mitre = enrichVectorWithMitre(vec);
    const portDigits = mitre.targetPort.match(/(\d{1,5})/)?.[1];
    const portFlag = portDigits ? ` -p tcp --dport ${portDigits}` : '';

    return {
      iptables: `# Block ${mitre.techniqueId} indicator (${vec.originCountry})\nsudo iptables -I INPUT -s ${safeIp}${portFlag} -j DROP`,
      ufw: `# Deny inbound traffic from flagged indicator\nsudo ufw insert 1 deny from ${safeIp} to any`,
      cloudflareWaf: `# Cloudflare WAF Custom Rule Expression\n(ip.src eq ${safeIp})`,
    };
  }

  const safeCve = sanitizeSafeCve(kev?.cveID ?? '');
  const safeProduct = (kev?.product || 'application').replace(/[^a-zA-Z0-9 ._-]/g, '').slice(0, 48);
  return {
    iptables: `# Restrict admin/management ports while patching ${safeCve}\nsudo iptables -A INPUT -p tcp -m multiport --dports 22,443,8443 -m conntrack --ctstate NEW -j LOG --log-prefix "${safeCve} "`,
    ufw: `# Temporary egress/ingress hardening for ${safeProduct} (${safeCve})\nsudo ufw limit 443/tcp comment "${safeCve} mitigation"`,
    cloudflareWaf: `# Cloudflare Managed WAF Virtual Patch Reminder (${safeCve})\n(cf.waf.score lt 40 and http.request.uri.path contains "/")`,
  };
}

/**
 * Builds a 24-bucket hourly activity sparkline from current feed indicators (or wave telemetry).
 */
export function computeVelocitySparkline(
  vectors: GeoAttackVector[],
  nowMs: number,
  isSimulating = false
): number[] {
  const buckets = Array.from({ length: 24 }, () => 0);

  for (let i = 0; i < vectors.length; i += 1) {
    const v = vectors[i];
    const parsed = Date.parse(v.timestamp);
    if (Number.isFinite(parsed) && !/T00:00:00Z$/i.test(v.timestamp)) {
      const hoursAgo = Math.floor((nowMs - parsed) / 3_600_000);
      if (hoursAgo >= 0 && hoursAgo < 24) {
        buckets[23 - hoursAgo] += 1;
        continue;
      }
    }
    // Distribute baseline/midnight snapshot indicators smoothly by deterministic hash + recency
    const weight = Math.max(1, Math.min(4, Math.round((v.throughputMbps || 30) / 80)));
    const bucketIdx = (i * 5 + v.sourceIp.charCodeAt(0)) % 22;
    buckets[bucketIdx] += weight;
  }

  // Latest bucket reflects active inbound burst
  if (isSimulating) {
    buckets[21] += 4;
    buckets[22] += 8;
    buckets[23] += 14;
  } else if (vectors.length > 0) {
    buckets[23] = Math.max(buckets[23], Math.min(8, Math.ceil(vectors.length / 4)));
  }

  return buckets;
}

/**
 * Generates an explicitly marked simulated defensive demo wave for showcases when live feeds are quiet.
 */
export function buildSimulatedReplayCampaign(
  waveStep: number,
  nowMs: number
): GeoAttackVector[] {
  const seeds: Array<{
    ip: string;
    country: string;
    city: string;
    asn: string;
    lat: number;
    lon: number;
    targetCity: string;
    targetLat: number;
    targetLon: number;
    vectorType: GeoAttackVector['vectorType'];
    protocol: string;
    severity: Severity;
    mbps: number;
  }> = [
    {
      ip: '198.51.100.42',
      country: 'United States',
      city: 'Ashburn Sim-Bot',
      asn: 'AS64512 DEMO-NET',
      lat: 39.04,
      lon: -77.49,
      targetCity: 'Phnom Penh SOC',
      targetLat: 11.5564,
      targetLon: 104.9282,
      vectorType: 'SYN Flood',
      protocol: 'TCP 443 · SYN Burst',
      severity: 'critical',
      mbps: 420,
    },
    {
      ip: '203.0.113.77',
      country: 'Germany',
      city: 'Frankfurt Replay',
      asn: 'AS64513 DEMO-EU',
      lat: 50.11,
      lon: 8.68,
      targetCity: 'Singapore Vault',
      targetLat: 1.3521,
      targetLon: 103.8198,
      vectorType: 'SQLi Probe',
      protocol: 'HTTPS 443 · UNION Probe',
      severity: 'critical',
      mbps: 185,
    },
    {
      ip: '192.0.2.91',
      country: 'Japan',
      city: 'Tokyo Replay',
      asn: 'AS64514 DEMO-AP',
      lat: 35.68,
      lon: 139.65,
      targetCity: 'Phnom Penh SOC',
      targetLat: 11.5564,
      targetLon: 104.9282,
      vectorType: 'Botnet C2',
      protocol: 'TCP 8443 · Ransom C2 Sim',
      severity: 'high',
      mbps: 210,
    },
    {
      ip: '198.51.100.88',
      country: 'Brazil',
      city: 'Sao Paulo Replay',
      asn: 'AS64515 DEMO-SA',
      lat: -23.55,
      lon: -46.63,
      targetCity: 'Frankfurt SOC',
      targetLat: 50.11,
      targetLon: 8.68,
      vectorType: 'Credential Stuffing',
      protocol: 'HTTPS 443 · Auth Spray',
      severity: 'high',
      mbps: 95,
    },
    {
      ip: '203.0.113.19',
      country: 'Netherlands',
      city: 'Amsterdam Replay',
      asn: 'AS64516 DEMO-NL',
      lat: 52.37,
      lon: 4.9,
      targetCity: 'Ashburn Cloud',
      targetLat: 39.04,
      targetLon: -77.49,
      vectorType: 'SSH Brute Force',
      protocol: 'TCP 22 · OpenSSH',
      severity: 'medium',
      mbps: 64,
    },
    {
      ip: '192.0.2.150',
      country: 'Singapore',
      city: 'Jurong Replay',
      asn: 'AS64517 DEMO-SG',
      lat: 1.35,
      lon: 103.82,
      targetCity: 'Tokyo Edge',
      targetLat: 35.68,
      targetLon: 139.65,
      vectorType: 'SYN Flood',
      protocol: 'TCP 80 · Edge Flood',
      severity: 'critical',
      mbps: 380,
    },
  ];

  const activeCount = Math.min(seeds.length, 3 + (waveStep % (seeds.length - 2)));
  return seeds.slice(0, activeCount).map((s, idx) => ({
    id: `SIM-WAVE-NODE-${idx}`,
    timestamp: new Date(nowMs - (idx * 7 + 3) * 1000).toISOString(),
    sourceIp: s.ip,
    originCountry: s.country,
    originCity: s.city,
    asn: s.asn,
    sourceLat: s.lat,
    sourceLon: s.lon,
    targetHost: 'cyberverse-demo.local',
    targetCity: s.targetCity,
    targetLat: s.targetLat,
    targetLon: s.targetLon,
    vectorType: s.vectorType,
    protocol: s.protocol,
    severity: s.severity,
    action: idx % 2 === 0 ? 'Blocked' : 'Alerted',
    throughputMbps: s.mbps,
    packetsPerSec: s.mbps * 140,
  }));
}

export interface DarkMatterArcTone {
  family: 'crimson' | 'cyan';
  hex: string;
  coreHex: string;
}

/**
 * Classifies each threat vector into glowing Crimson (critical / C2 / flood)
 * or glowing Cyan (sensor scans / probes / medium telemetry) for the 3D Dark-Matter globe.
 */
export function getDarkMatterArcTone(
  severity: Severity,
  vectorType: GeoAttackVector['vectorType']
): DarkMatterArcTone {
  const isCrimsonPayload =
    vectorType === 'Botnet C2' ||
    vectorType === 'SYN Flood' ||
    vectorType === 'SQLi Probe' ||
    (severity === 'critical' &&
      vectorType !== 'Sensor Scan' &&
      vectorType !== 'Redis Scan' &&
      vectorType !== 'SSH Brute Force' &&
      vectorType !== 'Credential Stuffing' &&
      vectorType !== 'TLS Downgrade');

  if (isCrimsonPayload) {
    return {
      family: 'crimson',
      hex: '#FF2E63',
      coreHex: '#FFE4EC',
    };
  }
  return {
    family: 'cyan',
    hex: '#22D3EE',
    coreHex: '#E0F7FF',
  };
}


