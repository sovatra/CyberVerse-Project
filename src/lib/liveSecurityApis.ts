import type { Severity, VulnerabilityFinding } from './types';

export type OsvEcosystem = 'npm' | 'PyPI' | 'Go' | 'Maven' | 'crates.io' | 'NuGet' | 'Packagist';

export const OSV_ECOSYSTEMS: readonly OsvEcosystem[] = [
  'npm',
  'PyPI',
  'Go',
  'Maven',
  'crates.io',
  'NuGet',
  'Packagist',
] as const;

export interface LiveSystemInterface {
  name: string;
  family: 'IPv4' | 'IPv6';
  address: string;
  netmask: string;
  mac: string;
  internal: boolean;
}

export interface LiveSystemTelemetry {
  hostname: string;
  platform: string;
  osType: string;
  osRelease: string;
  arch: string;
  nodeVersion: string;
  uptimeSeconds: number;
  cpuModel: string;
  cpuCount: number;
  loadAvg1m: number;
  loadAvg5m: number;
  loadAvg15m: number;
  totalMemBytes: number;
  freeMemBytes: number;
  usedMemBytes: number;
  usedMemPct: number;
  interfaces: LiveSystemInterface[];
  sampledAt: string;
}

export interface LiveGeoIpResult {
  ip: string;
  reverseDns: string | null;
  country: string;
  countryCode: string;
  region: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  timezone: string;
  asn: string;
  org: string;
  isp: string;
  source: string;
  checkedAt: string;
}

export interface LiveCveItem {
  id: string;
  aliases: string[];
  cve: string;
  summary: string;
  severity: Severity;
  cvss: number | null;
  fixedVersion: string | null;
  published: string | null;
  referenceUrl: string | null;
}

export interface LiveCveLookupResult {
  ecosystem: OsvEcosystem;
  packageName: string;
  version: string;
  totalFound: number;
  vulnerabilities: LiveCveItem[];
  source: 'OSV.dev';
  checkedAt: string;
}

export function isBlockedIpv4Address(ip: string): boolean {
  const parts = ip.split('.');
  if (parts.length !== 4) return true;
  const nums: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return true;
    const n = Number.parseInt(part, 10);
    if (!Number.isFinite(n) || n < 0 || n > 255) return true;
    nums.push(n);
  }
  const [a, b, c] = nums;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a === 169 && b === 254) return true; // Link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
  if (a === 192 && b === 168) return true; // RFC1918
  if (a === 192 && b === 0 && c === 0) return true; // IETF protocol assignments
  if (a === 198 && (b === 18 || b === 19)) return true; // Benchmarking
  if (a >= 224) return true; // Multicast & reserved
  return false;
}

export function isBlockedIpv6Address(ip: string): boolean {
  const low = ip.toLowerCase().trim();
  if (!low || low.includes('%') || low.includes('/')) return true;
  if (low === '::' || low === '::1') return true;
  if (low.startsWith('::ffff:')) {
    const mapped = low.slice(7);
    return isBlockedIpv4Address(mapped);
  }
  if (low.startsWith('fc') || low.startsWith('fd')) return true; // Unique local
  if (/^fe[89ab]/.test(low)) return true; // Link-local
  if (low.startsWith('ff')) return true; // Multicast
  return false;
}

const IPV4_SYNTAX_RE = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const IPV6_SYNTAX_RE = /^[0-9a-fA-F:]{2,45}$/;

export function validatePublicIp(raw: string): { ok: true; ip: string; version: 4 | 6 } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter a public IPv4 or IPv6 address.' };
  }
  if (IPV4_SYNTAX_RE.test(trimmed)) {
    const parts = trimmed.split('.').map((p) => Number.parseInt(p, 10));
    if (parts.some((n) => !Number.isFinite(n) || n < 0 || n > 255)) {
      return { ok: false, error: 'Invalid IPv4 address octets (must be 0–255).' };
    }
    if (isBlockedIpv4Address(trimmed)) {
      return { ok: false, error: 'Private, loopback, link-local, or reserved IP addresses cannot be queried.' };
    }
    return { ok: true, ip: trimmed, version: 4 };
  }
  if (trimmed.includes(':') && IPV6_SYNTAX_RE.test(trimmed)) {
    if (isBlockedIpv6Address(trimmed)) {
      return { ok: false, error: 'Private, loopback, link-local, or multicast IPv6 addresses cannot be queried.' };
    }
    return { ok: true, ip: trimmed.toLowerCase(), version: 6 };
  }
  return { ok: false, error: 'Enter a valid public IPv4 (e.g. 8.8.8.8) or IPv6 address.' };
}

const PKG_NAME_RE = /^[@A-Za-z0-9][A-Za-z0-9._/:+-]{0,127}$/;
const PKG_VERSION_RE = /^[A-Za-z0-9][A-Za-z0-9._+-]{0,63}$/;

export function validateOsvQuery(
  rawEcosystem: string,
  rawName: string,
  rawVersion: string
):
  | { ok: true; ecosystem: OsvEcosystem; name: string; version: string }
  | { ok: false; error: string } {
  const eco = OSV_ECOSYSTEMS.find((e) => e.toLowerCase() === rawEcosystem.trim().toLowerCase());
  if (!eco) {
    return { ok: false, error: 'Unsupported package ecosystem.' };
  }
  const name = rawName.trim();
  const version = rawVersion.trim().replace(/^[\^~=<>\s]+/, '');
  if (!PKG_NAME_RE.test(name) || name.includes('..')) {
    return { ok: false, error: 'Enter a valid package name (e.g. lodash or requests).' };
  }
  if (!version || !PKG_VERSION_RE.test(version)) {
    return { ok: false, error: 'Enter an exact package version (e.g. 4.17.19).' };
  }
  return { ok: true, ecosystem: eco, name, version };
}

export function mapCvssToSeverity(cvss: number | null, fallback?: string): Severity {
  if (cvss !== null && Number.isFinite(cvss)) {
    if (cvss >= 9.0) return 'critical';
    if (cvss >= 7.0) return 'high';
    if (cvss >= 4.0) return 'medium';
    return 'low';
  }
  const low = (fallback ?? '').toLowerCase();
  if (low.includes('crit')) return 'critical';
  if (low.includes('high')) return 'high';
  if (low.includes('mod') || low.includes('med')) return 'medium';
  if (low.includes('low')) return 'low';
  return 'medium';
}

export function extractSafeHttpUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string') return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function normalizeOsvVulnerabilities(rawVulns: unknown): LiveCveItem[] {
  if (!Array.isArray(rawVulns)) return [];
  const items: LiveCveItem[] = [];

  for (const entry of rawVulns.slice(0, 25)) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const id = typeof obj.id === 'string' ? obj.id.slice(0, 64) : '';
    if (!id) continue;

    const aliases = Array.isArray(obj.aliases)
      ? obj.aliases.filter((a): a is string => typeof a === 'string').slice(0, 6)
      : [];
    const cve = aliases.find((a) => /^CVE-\d{4}-\d+/i.test(a)) ?? id;
    const summary =
      typeof obj.summary === 'string' && obj.summary.trim()
        ? obj.summary.trim().slice(0, 240)
        : typeof obj.details === 'string' && obj.details.trim()
          ? obj.details.trim().slice(0, 240)
          : `Advisory ${id}`;

    let cvss: number | null = null;
    const dbSpecific = obj.database_specific as Record<string, unknown> | undefined;
    const dbSeverity = typeof dbSpecific?.severity === 'string' ? dbSpecific.severity : undefined;

    if (typeof dbSpecific?.cvss_score === 'number' && Number.isFinite(dbSpecific.cvss_score)) {
      cvss = Number(dbSpecific.cvss_score.toFixed(1));
    }

    let fixedVersion: string | null = null;
    if (Array.isArray(obj.affected)) {
      for (const aff of obj.affected) {
        if (!aff || typeof aff !== 'object') continue;
        const ranges = (aff as Record<string, unknown>).ranges;
        if (!Array.isArray(ranges)) continue;
        for (const r of ranges) {
          if (!r || typeof r !== 'object') continue;
          const events = (r as Record<string, unknown>).events;
          if (!Array.isArray(events)) continue;
          for (const ev of events) {
            if (ev && typeof ev === 'object' && typeof (ev as Record<string, unknown>).fixed === 'string') {
              fixedVersion = ((ev as Record<string, unknown>).fixed as string).slice(0, 48);
              break;
            }
          }
          if (fixedVersion) break;
        }
        if (fixedVersion) break;
      }
    }

    const refUrl = Array.isArray(obj.references)
      ? obj.references
          .map((r) => (r && typeof r === 'object' ? extractSafeHttpUrl((r as Record<string, unknown>).url) : null))
          .find((u): u is string => Boolean(u)) ?? null
      : null;

    items.push({
      id,
      aliases,
      cve,
      summary,
      severity: mapCvssToSeverity(cvss, dbSeverity),
      cvss,
      fixedVersion,
      published: typeof obj.published === 'string' ? obj.published.slice(0, 32) : null,
      referenceUrl: refUrl,
    });
  }

  return items;
}

export function osvItemsToFindings(
  packageName: string,
  version: string,
  ecosystem: OsvEcosystem,
  items: LiveCveItem[]
): VulnerabilityFinding[] {
  const now = new Date().toISOString();
  return items.map((item) => ({
    id: `OSV-${item.id}-${packageName.replace(/[^a-zA-Z0-9]/g, '')}`.slice(0, 48),
    title: `${packageName}@${version}: ${item.summary}`.slice(0, 140),
    assetName: `${ecosystem}:${packageName}@${version}`,
    category: 'Dependencies',
    severity: item.severity,
    cvss:
      item.cvss ??
      (item.severity === 'critical' ? 9.5 : item.severity === 'high' ? 7.5 : item.severity === 'medium' ? 5.5 : 3.2),
    cve: item.cve,
    status: 'open',
    detectedAt: item.published || now,
    evidence: `${item.id}${item.aliases.length ? ` (${item.aliases.join(', ')})` : ''} — Source: OSV.dev`,
    remediation: item.fixedVersion
      ? `Upgrade ${packageName} to version >= ${item.fixedVersion} (source: OSV.dev).`
      : `Review advisory ${item.id} on OSV.dev and apply the vendor patch or upgrade.`,
  }));
}

export function formatBytesCompact(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

export function formatUptimeCompact(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}
