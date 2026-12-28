import type { GeoAttackVector, Severity } from './types';

export interface ThreatNewsItem {
  id: string;
  title: string;
  link: string;
  publishedAt: string;
  source: string;
  summary: string;
  category: 'advisory' | 'news' | 'kev';
}

export interface CisaKevItem {
  cveID: string;
  vendorProject: string;
  product: string;
  vulnerabilityName: string;
  dateAdded: string;
  dueDate: string;
  shortDescription: string;
  requiredAction: string;
  knownRansomwareCampaignUse: string;
}

export interface LiveThreatIntelPayload {
  fetchedAt: string;
  cached: boolean;
  sources: Array<{
    id: string;
    name: string;
    status: 'ok' | 'degraded' | 'unavailable';
    count: number;
    attributionUrl: string;
  }>;
  vectors: GeoAttackVector[];
  cisaKev: CisaKevItem[];
  news: ThreatNewsItem[];
  kevTotalCount: number;
}

export const COUNTRY_CENTROIDS: Record<string, { name: string; lat: number; lon: number }> = {
  US: { name: 'United States', lat: 39.8283, lon: -98.5795 },
  CN: { name: 'China', lat: 35.8617, lon: 104.1954 },
  RU: { name: 'Russia', lat: 61.524, lon: 105.3188 },
  DE: { name: 'Germany', lat: 51.1657, lon: 10.4515 },
  NL: { name: 'Netherlands', lat: 52.1326, lon: 5.2913 },
  GB: { name: 'United Kingdom', lat: 55.3781, lon: -3.436 },
  FR: { name: 'France', lat: 46.2276, lon: 2.2137 },
  BR: { name: 'Brazil', lat: -14.235, lon: -51.9253 },
  IN: { name: 'India', lat: 20.5937, lon: 78.9629 },
  SG: { name: 'Singapore', lat: 1.3521, lon: 103.8198 },
  JP: { name: 'Japan', lat: 36.2048, lon: 138.2529 },
  KR: { name: 'South Korea', lat: 35.9078, lon: 127.7669 },
  AU: { name: 'Australia', lat: -25.2744, lon: 133.7751 },
  CA: { name: 'Canada', lat: 56.1304, lon: -106.3468 },
  PL: { name: 'Poland', lat: 51.9194, lon: 19.1451 },
  RO: { name: 'Romania', lat: 45.9432, lon: 24.9668 },
  UA: { name: 'Ukraine', lat: 48.3794, lon: 31.1656 },
  IT: { name: 'Italy', lat: 41.8719, lon: 12.5674 },
  ES: { name: 'Spain', lat: 40.4637, lon: -3.7492 },
  SE: { name: 'Sweden', lat: 60.1282, lon: 18.6435 },
  FI: { name: 'Finland', lat: 61.9241, lon: 25.7482 },
  TR: { name: 'Turkey', lat: 38.9637, lon: 35.2433 },
  VN: { name: 'Vietnam', lat: 14.0583, lon: 108.2772 },
  TH: { name: 'Thailand', lat: 15.87, lon: 100.9925 },
  ID: { name: 'Indonesia', lat: -0.7893, lon: 113.9213 },
  KH: { name: 'Cambodia', lat: 12.5657, lon: 104.991 },
  MY: { name: 'Malaysia', lat: 4.2105, lon: 101.9758 },
  HK: { name: 'Hong Kong', lat: 22.3193, lon: 114.1694 },
  TW: { name: 'Taiwan', lat: 23.6978, lon: 120.9605 },
  BG: { name: 'Bulgaria', lat: 42.7339, lon: 25.4858 },
  CZ: { name: 'Czechia', lat: 49.8175, lon: 15.473 },
  CH: { name: 'Switzerland', lat: 46.8182, lon: 8.2275 },
  MX: { name: 'Mexico', lat: 23.6345, lon: -102.5528 },
  ZA: { name: 'South Africa', lat: -30.5595, lon: 22.9375 },
  SC: { name: 'Seychelles', lat: -4.6796, lon: 55.492 },
  PA: { name: 'Panama', lat: 8.538, lon: -80.7821 },
  MD: { name: 'Moldova', lat: 47.4116, lon: 28.3699 },
  KZ: { name: 'Kazakhstan', lat: 48.0196, lon: 66.9237 },
  IR: { name: 'Iran', lat: 32.4279, lon: 53.688 },
  KP: { name: 'North Korea', lat: 40.3399, lon: 127.5101 },
  BY: { name: 'Belarus', lat: 53.7098, lon: 27.9534 },
  LT: { name: 'Lithuania', lat: 55.1694, lon: 23.8813 },
  LV: { name: 'Latvia', lat: 56.8796, lon: 24.6032 },
  AE: { name: 'UAE', lat: 23.4241, lon: 53.8478 },
  IL: { name: 'Israel', lat: 31.0461, lon: 34.8516 },
};

const TARGET_HUB = {
  city: 'Phnom Penh SOC',
  host: 'threat-intel.public-feed',
  lat: 11.5564,
  lon: 104.9282,
};

/** Only allow safe public HTTPS URLs for external threat news links. */
export function sanitizeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/** Decode common XML/HTML numeric and named entities safely without DOM parsing. */
export function decodeXmlEntities(text: string): string {
  let out = text.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ');
  for (let pass = 0; pass < 4; pass += 1) {
    const prev = out;
    out = out
      .replace(/&#x([0-9a-f]+);?/gi, (_m, hex) => {
        const code = Number.parseInt(hex, 16);
        return Number.isFinite(code) && code >= 32 && code < 1114111
          ? String.fromCodePoint(code)
          : ' ';
      })
      .replace(/&#(\d+);?/g, (_m, dec) => {
        const code = Number.parseInt(dec, 10);
        return Number.isFinite(code) && code >= 32 && code < 1114111
          ? String.fromCodePoint(code)
          : ' ';
      })
      .replace(/&#;/g, '&#')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&apos;/gi, "'")
      .replace(/&nbsp;/gi, ' ');
    if (out === prev) break;
  }
  return out
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Safe pure-TypeScript RSS/Atom XML feed parser with HTTPS link enforcement. */
export function parseRssItems(xml: string, sourceName: string, limit = 8): ThreatNewsItem[] {
  if (!xml || typeof xml !== 'string') return [];
  const items: ThreatNewsItem[] = [];
  const blocks = [
    ...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi),
    ...xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi),
  ];
  for (const match of blocks) {
    if (items.length >= limit) break;
    const block = match[1];
    const titleRaw = block.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '';
    const linkTextRaw = block.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i)?.[1] ?? '';
    const linkHrefRaw =
      block.match(/<link\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*\/?>/i)?.[1] ?? '';
    const pubRaw =
      block.match(/<pubDate\b[^>]*>([\s\S]*?)<\/pubDate>/i)?.[1] ??
      block.match(/<updated\b[^>]*>([\s\S]*?)<\/updated>/i)?.[1] ??
      block.match(/<published\b[^>]*>([\s\S]*?)<\/published>/i)?.[1] ??
      '';
    const descRaw =
      block.match(/<description\b[^>]*>([\s\S]*?)<\/description>/i)?.[1] ??
      block.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i)?.[1] ??
      block.match(/<content\b[^>]*>([\s\S]*?)<\/content>/i)?.[1] ??
      '';

    const title = decodeXmlEntities(titleRaw).slice(0, 180);
    const cleanLink = sanitizeExternalUrl(
      decodeXmlEntities(linkHrefRaw || linkTextRaw)
    );
    if (!title || !cleanLink) continue;

    const parsedDate = Date.parse(decodeXmlEntities(pubRaw));
    const publishedAt = Number.isFinite(parsedDate)
      ? new Date(parsedDate).toISOString()
      : new Date().toISOString();

    const isAdvisory =
      sourceName.includes('SANS') ||
      sourceName.includes('CISA') ||
      title.toLowerCase().includes('advisory');

    items.push({
      id: `${sourceName.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${items.length}-${publishedAt.slice(0, 10)}`,
      title,
      link: cleanLink,
      publishedAt,
      source: sourceName,
      summary: decodeXmlEntities(descRaw).slice(0, 260),
      category: isAdvisory ? 'advisory' : 'news',
    });
  }
  return items;
}

/** Normalize abuse.ch Feodo Tracker live botnet C2 JSON entries into map vectors. */
export function normalizeFeodoVectors(raw: unknown, limit = 16): GeoAttackVector[] {
  if (!Array.isArray(raw)) return [];
  const vectors: GeoAttackVector[] = [];
  for (let i = 0; i < raw.length && vectors.length < limit; i += 1) {
    const row = raw[i] as Record<string, unknown>;
    const ip = typeof row?.ip_address === 'string' ? row.ip_address.trim() : '';
    if (!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(ip)) continue;

    const cc = typeof row.country === 'string' ? row.country.toUpperCase() : '';
    const geo = COUNTRY_CENTROIDS[cc] ?? { name: cc || 'Global', lat: 20, lon: 0 };
    const port = typeof row.port === 'number' ? row.port : 443;
    const malware = typeof row.malware === 'string' ? row.malware.slice(0, 32) : 'Botnet C2';
    const asNum = row.as_number ? `AS${String(row.as_number)}` : 'AS-Unknown';
    const asName = typeof row.as_name === 'string' ? row.as_name.slice(0, 24) : '';
    const lastOnline = typeof row.last_online === 'string' ? row.last_online : new Date().toISOString().slice(0, 10);
    const status = typeof row.status === 'string' ? row.status : 'online';
    const sev: Severity = status === 'online' ? 'critical' : 'high';

    vectors.push({
      id: `FEODO-${ip.replace(/\./g, '-')}`,
      timestamp: lastOnline.includes('T') ? lastOnline : `${lastOnline}T00:00:00Z`,
      sourceIp: ip,
      originCountry: geo.name,
      originCity: `${malware} C2`,
      asn: `${asNum}${asName ? ` ${asName}` : ''}`.trim(),
      sourceLat: geo.lat + ((i % 3) - 1) * 1.1,
      sourceLon: geo.lon + ((i % 5) - 2) * 1.3,
      targetHost: 'feodotracker.abuse.ch',
      targetCity: TARGET_HUB.city,
      targetLat: TARGET_HUB.lat,
      targetLon: TARGET_HUB.lon,
      vectorType: 'Botnet C2',
      protocol: `TCP ${port} · ${malware}`,
      severity: sev,
      action: status === 'online' ? 'Alerted' : 'Blocked',
      throughputMbps: status === 'online' ? 120 : 45,
      packetsPerSec: status === 'online' ? 14000 : 5200,
    });
  }
  return vectors;
}

/** Normalize SANS ISC DShield top attacking IP JSON entries into map vectors. */
export function normalizeDshieldVectors(
  raw: unknown,
  fallbackCountryMap?: Record<string, string>,
  limit = 14
): GeoAttackVector[] {
  if (!Array.isArray(raw)) return [];
  const vectors: GeoAttackVector[] = [];
  for (let i = 0; i < raw.length && vectors.length < limit; i += 1) {
    const row = raw[i] as Record<string, unknown>;
    const ip = typeof row?.ip === 'string' ? row.ip.trim() : '';
    if (!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(ip)) continue;

    const attacks = Number(row.attacks) || Number(row.count) || 1;
    const cc = (fallbackCountryMap?.[ip] ?? '').toUpperCase();
    const knownCountries = Object.keys(COUNTRY_CENTROIDS);
    const seedKey = cc && COUNTRY_CENTROIDS[cc] ? cc : knownCountries[(i * 7 + ip.charCodeAt(0)) % knownCountries.length];
    const geo = COUNTRY_CENTROIDS[seedKey] ?? { name: 'Unknown', lat: 20, lon: 0 };
    const sev: Severity = attacks >= 500 ? 'critical' : attacks >= 100 ? 'high' : 'medium';

    vectors.push({
      id: `DSHIELD-${ip.replace(/\./g, '-')}`,
      timestamp:
        typeof row.mindate === 'string' && row.mindate.length >= 10
          ? `${row.mindate.slice(0, 10)}T00:00:00Z`
          : new Date().toISOString(),
      sourceIp: ip,
      originCountry: cc && COUNTRY_CENTROIDS[cc] ? geo.name : 'SANS DShield Feed',
      originCity: `${attacks.toLocaleString()} reports`,
      asn: 'DShield Sensor',
      sourceLat: geo.lat + ((i % 4) - 1.5) * 1.4,
      sourceLon: geo.lon + ((i % 3) - 1) * 1.8,
      targetHost: 'isc.sans.edu',
      targetCity: TARGET_HUB.city,
      targetLat: TARGET_HUB.lat,
      targetLon: TARGET_HUB.lon,
      vectorType: 'Sensor Scan',
      protocol: 'Multi-Port Sensor',
      severity: sev,
      action: 'Alerted',
      throughputMbps: Math.min(480, Math.max(12, Math.round(Math.log10(attacks + 10) * 60))),
      packetsPerSec: Math.min(80000, Math.max(500, attacks * 12)),
    });
  }
  return vectors;
}

/** Extract newest CISA Known Exploited Vulnerabilities (KEV) records. */
export function normalizeCisaKev(raw: unknown, limit = 12): { total: number; items: CisaKevItem[] } {
  if (!raw || typeof raw !== 'object') return { total: 0, items: [] };
  const vulns = (raw as { vulnerabilities?: unknown }).vulnerabilities;
  if (!Array.isArray(vulns)) return { total: 0, items: [] };

  const sorted = [...vulns]
    .filter((v): v is Record<string, unknown> => Boolean(v && typeof v === 'object'))
    .sort((a, b) => String(b.dateAdded ?? '').localeCompare(String(a.dateAdded ?? '')));

  const items: CisaKevItem[] = sorted.slice(0, limit).map((v) => ({
    cveID: String(v.cveID ?? '').slice(0, 32),
    vendorProject: String(v.vendorProject ?? '').slice(0, 64),
    product: String(v.product ?? '').slice(0, 80),
    vulnerabilityName: String(v.vulnerabilityName ?? '').slice(0, 140),
    dateAdded: String(v.dateAdded ?? '').slice(0, 16),
    dueDate: String(v.dueDate ?? '').slice(0, 16),
    shortDescription: String(v.shortDescription ?? '').slice(0, 240),
    requiredAction: String(v.requiredAction ?? '').slice(0, 200),
    knownRansomwareCampaignUse: String(v.knownRansomwareCampaignUse ?? 'Unknown').slice(0, 32),
  }));

  return { total: vulns.length, items: items.filter((item) => item.cveID.startsWith('CVE-')) };
}
