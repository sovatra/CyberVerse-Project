import type { SavedDomainScan } from './cloudSync';
import type { EndpointDevice, NetworkNode, OsFamily } from './types';

export type UnifiedScanKind = 'aegis' | 'port' | 'cve' | 'tls' | 'log' | 'geoip' | 'endpoint' | 'speedtest';
export type UnifiedScanSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export interface UnifiedScanEntry {
  id: string;
  kind: UnifiedScanKind;
  target: string;
  score: number | null;
  findingsCount: number;
  severity: UnifiedScanSeverity;
  summary: string;
  createdAt: string;
}

export interface WebhookAlertConfig {
  enabled: boolean;
  url: string;
  label: string;
  minSeverity: 'critical' | 'high';
  lastDispatchedAt: string | null;
  lastStatus: string | null;
}

export interface SecurityWorkspaceState {
  devices: EndpointDevice[];
  unifiedScans: UnifiedScanEntry[];
  webhookConfig: WebhookAlertConfig;
  updatedAt: string;
}

export interface ScanTrendPoint {
  dateKey: string;
  label: string;
  scanCount: number;
  avgScore: number | null;
  findingsCount: number;
}

export const SECURITY_WORKSPACE_STORAGE_KEY = 'cyberverse_security_workspace_real_v1';

const VALID_SCAN_KINDS = new Set<UnifiedScanKind>(['aegis', 'port', 'cve', 'tls', 'log', 'geoip', 'endpoint', 'speedtest']);
const VALID_SCAN_SEVS = new Set<UnifiedScanSeverity>(['critical', 'high', 'medium', 'low', 'info']);
const VALID_OS_FAMILIES = new Set<OsFamily>(['windows', 'macos', 'linux', 'other']);

export function createDefaultSecurityWorkspace(): SecurityWorkspaceState {
  return {
    devices: [],
    unifiedScans: [],
    webhookConfig: {
      enabled: false,
      url: '',
      label: 'SOC Critical Alerts',
      minSeverity: 'critical',
      lastDispatchedAt: null,
      lastStatus: null,
    },
    updatedAt: new Date(0).toISOString(),
  };
}

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

/**
 * Validates that an outbound webhook URL is a safe public HTTPS URL (blocks HTTP, localhost,
 * private RFC1918/link-local/metadata IPs, and .local/.internal hostnames).
 */
export function validateWebhookUrl(raw: string): { ok: true; url: string; provider: 'slack' | 'discord' | 'generic' } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter an HTTPS webhook URL.' };
  }
  if (trimmed.length > 400) {
    return { ok: false, error: 'Webhook URL is too long.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Invalid URL format.' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only HTTPS webhook URLs are allowed.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Webhook URL must not include embedded credentials.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.localhost')) {
    return { ok: false, error: 'Local or internal hostnames are blocked for webhooks.' };
  }

  // Block raw private/loopback/metadata IPv4 literals on client side (server enforces DNS resolution too)
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    const [a, b] = host.split('.').map((p) => Number.parseInt(p, 10));
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    ) {
      return { ok: false, error: 'Private or loopback IP addresses are blocked for webhooks.' };
    }
  }
  if (host.startsWith('[') && host.endsWith(']')) {
    const inner = host.slice(1, -1);
    if (inner === '::1' || inner === '::' || inner.startsWith('fc') || inner.startsWith('fd') || inner.startsWith('fe8')) {
      return { ok: false, error: 'Private or loopback IPv6 addresses are blocked for webhooks.' };
    }
  }

  let provider: 'slack' | 'discord' | 'generic' = 'generic';
  if (host === 'hooks.slack.com' || host.endsWith('.slack.com')) {
    provider = 'slack';
  } else if (host === 'discord.com' || host === 'discordapp.com' || host === 'canary.discord.com' || host === 'ptb.discord.com') {
    provider = 'discord';
  }

  return { ok: true, url: parsed.toString(), provider };
}

export function sanitizeSecurityWorkspace(raw: unknown): SecurityWorkspaceState {
  const fallback = createDefaultSecurityWorkspace();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fallback;
  const obj = raw as Record<string, unknown>;

  const devices: EndpointDevice[] = Array.isArray(obj.devices)
    ? obj.devices
        .filter((d): d is Record<string, unknown> => Boolean(d) && typeof d === 'object')
        .map((d) => {
          const osFamilyRaw = clampStr(d.osFamily, 16) as OsFamily;
          return {
            id: clampStr(d.id, 64),
            name: clampStr(d.name, 80, 'My Device'),
            osFamily: VALID_OS_FAMILIES.has(osFamilyRaw) ? osFamilyRaw : 'linux',
            osVersion: clampStr(d.osVersion, 80, 'OS'),
            architecture: clampStr(d.architecture, 40, 'x64'),
            ip: clampStr(d.ip, 64, '127.0.0.1'),
            user: clampStr(d.user, 64, 'operator'),
            lastSeen: clampStr(d.lastSeen, 48, new Date().toISOString()),
            firewallEnabled: Boolean(d.firewallEnabled),
            realtimeProtection: Boolean(d.realtimeProtection),
            diskEncrypted: Boolean(d.diskEncrypted),
            pendingPatches: Math.max(0, Math.min(999, Math.round(Number(d.pendingPatches) || 0))),
            kernelIntegrity:
              d.kernelIntegrity === 'warning' ? ('warning' as const) : ('verified' as const),
            permissionGranted: Boolean(d.permissionGranted),
          };
        })
        .filter((d) => Boolean(d.id) && Boolean(d.name))
        .slice(0, 20)
    : [];

  const unifiedScans: UnifiedScanEntry[] = Array.isArray(obj.unifiedScans)
    ? obj.unifiedScans
        .filter((s): s is Record<string, unknown> => Boolean(s) && typeof s === 'object')
        .map((s) => {
          const kindRaw = clampStr(s.kind, 16) as UnifiedScanKind;
          const sevRaw = clampStr(s.severity, 16) as UnifiedScanSeverity;
          const scoreVal = typeof s.score === 'number' && Number.isFinite(s.score)
            ? Math.max(0, Math.min(100, Math.round(s.score)))
            : null;
          return {
            id: clampStr(s.id, 64),
            kind: VALID_SCAN_KINDS.has(kindRaw) ? kindRaw : 'tls',
            target: clampStr(s.target, 160, 'unknown'),
            score: scoreVal,
            findingsCount: Math.max(0, Math.min(10000, Math.round(Number(s.findingsCount) || 0))),
            severity: VALID_SCAN_SEVS.has(sevRaw) ? sevRaw : 'info',
            summary: clampStr(s.summary, 320),
            createdAt: clampStr(s.createdAt, 48, new Date().toISOString()),
          };
        })
        .filter((s) => Boolean(s.id) && Boolean(s.target))
        .slice(0, 60)
    : [];

  const rawWh = obj.webhookConfig && typeof obj.webhookConfig === 'object'
    ? (obj.webhookConfig as Record<string, unknown>)
    : {};
  const rawUrl = clampStr(rawWh.url, 400);
  const validUrl = rawUrl ? validateWebhookUrl(rawUrl) : null;

  const webhookConfig: WebhookAlertConfig = {
    enabled: Boolean(rawWh.enabled) && Boolean(validUrl?.ok),
    url: validUrl?.ok ? validUrl.url : '',
    label: clampStr(rawWh.label, 80, 'SOC Critical Alerts') || 'SOC Critical Alerts',
    minSeverity: rawWh.minSeverity === 'high' ? 'high' : 'critical',
    lastDispatchedAt: typeof rawWh.lastDispatchedAt === 'string' ? rawWh.lastDispatchedAt.slice(0, 48) : null,
    lastStatus: typeof rawWh.lastStatus === 'string' ? rawWh.lastStatus.slice(0, 120) : null,
  };

  return {
    devices,
    unifiedScans,
    webhookConfig,
    updatedAt: clampStr(obj.updatedAt, 48, new Date().toISOString()),
  };
}

export function mergeSecurityWorkspaces(
  local: SecurityWorkspaceState,
  cloud: SecurityWorkspaceState
): SecurityWorkspaceState {
  const dedupeLatest = <T extends { id: string }>(
    items: T[],
    getTime: (item: T) => string,
    max: number
  ): T[] => {
    const map = new Map<string, T>();
    for (const item of items) {
      const existing = map.get(item.id);
      if (!existing || getTime(item) >= getTime(existing)) {
        map.set(item.id, item);
      }
    }
    return Array.from(map.values())
      .sort((a, b) => getTime(b).localeCompare(getTime(a)))
      .slice(0, max);
  };

  const preferCloud = cloud.updatedAt >= local.updatedAt;
  return {
    devices: dedupeLatest([...local.devices, ...cloud.devices], (d) => d.lastSeen, 20),
    unifiedScans: dedupeLatest(
      [...local.unifiedScans, ...cloud.unifiedScans],
      (s) => s.createdAt,
      60
    ),
    webhookConfig: preferCloud && cloud.webhookConfig.url ? cloud.webhookConfig : local.webhookConfig.url ? local.webhookConfig : cloud.webhookConfig,
    updatedAt: preferCloud ? cloud.updatedAt : local.updatedAt,
  };
}

/**
 * Computes real daily scan activity & average score trends over the last N days.
 * Never fabricates data for days without real scans.
 */
export function buildScanTrendPoints(history: UnifiedScanEntry[], days = 7, nowMs = Date.now()): ScanTrendPoint[] {
  const points: ScanTrendPoint[] = [];
  const buckets = new Map<string, { scanCount: number; scoreSum: number; scoreCount: number; findingsCount: number }>();

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(nowMs - i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    const label = `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
    buckets.set(key, { scanCount: 0, scoreSum: 0, scoreCount: 0, findingsCount: 0 });
    points.push({ dateKey: key, label, scanCount: 0, avgScore: null, findingsCount: 0 });
  }

  for (const item of history) {
    const key = (item.createdAt || '').slice(0, 10);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    bucket.scanCount += 1;
    bucket.findingsCount += item.findingsCount;
    if (typeof item.score === 'number' && Number.isFinite(item.score)) {
      bucket.scoreSum += item.score;
      bucket.scoreCount += 1;
    }
  }

  return points.map((pt) => {
    const b = buckets.get(pt.dateKey)!;
    return {
      ...pt,
      scanCount: b.scanCount,
      findingsCount: b.findingsCount,
      avgScore: b.scoreCount > 0 ? Math.round(b.scoreSum / b.scoreCount) : null,
    };
  });
}

/**
 * Converts real user-scanned TLS domains (from live /api/diagnose history) into NetworkNode entries
 * so Overview, TLS Analyzer, Network & Ports, and Reports never show fake *.internal hosts.
 */
export function scanHistoryToNetworkNodes(scans: SavedDomainScan[]): NetworkNode[] {
  const seen = new Set<string>();
  const nodes: NetworkNode[] = [];
  for (const scan of scans) {
    const dom = scan.domain.trim().toLowerCase();
    if (!dom || seen.has(dom)) continue;
    seen.add(dom);
    const isWeak = scan.tlsGrade === 'C' || scan.tlsGrade === 'D' || scan.tlsGrade === 'F';
    const idx = nodes.length;
    const x = 110 + (idx % 4) * 200;
    const y = 90 + Math.floor(idx / 4) * 95;
    const normalizedProto =
      scan.protocol === 'TLSv1.3'
        ? 'TLS 1.3'
        : scan.protocol === 'TLSv1.2'
          ? 'TLS 1.2'
          : scan.protocol === 'TLSv1.1'
            ? 'TLS 1.1'
            : scan.protocol || 'TLS 1.2';
    nodes.push({
      id: `LIVE-${scan.id}`,
      hostname: scan.domain,
      role: 'Scanned Domain',
      zone: 'Edge',
      ip: 'Public DNS',
      os: scan.issuer || 'TLS Endpoint',
      status: scan.tlsGrade === 'F' || scan.tlsGrade === 'D' ? 'critical' : isWeak ? 'warning' : 'healthy',
      x,
      y,
      connections: [],
      sampleHeaders: '',
      openPorts: [
        {
          port: 443,
          protocol: 'TCP',
          service: 'HTTPS',
          state: 'open',
          exposure: 'public',
          risk: isWeak ? 'high' : 'low',
          banner: `${normalizedProto} · ${scan.cipher || 'TLS'}`,
          finding: `Live TLS scan grade ${scan.tlsGrade} (${normalizedProto}) · Header score ${scan.headerScore}/100`,
          remediation: isWeak
            ? 'Upgrade to TLS 1.3, enable HSTS, and renew certificates before expiry.'
            : 'Maintain TLS 1.3 policy and monitor certificate renewal.',
        },
      ],
      tlsProfile: {
        host: scan.domain,
        protocols: [normalizedProto],
        ciphers: [scan.cipher || 'TLS_AES_256_GCM_SHA384'],
        keyType: 'RSA-2048',
        issuer: scan.issuer || 'Public CA',
        expiresInDays: scan.expiresInDays,
        hstsEnabled: scan.headerScore >= 70,
        hstsMaxAge: scan.headerScore >= 70 ? 31536000 : 0,
        ocspStapling: true,
        sanList: [scan.domain],
      },
    });
    if (nodes.length >= 12) break;
  }
  return nodes;
}

export function loadLocalSecurityWorkspace(): SecurityWorkspaceState {
  try {
    const raw = window.localStorage.getItem(SECURITY_WORKSPACE_STORAGE_KEY);
    if (!raw) return createDefaultSecurityWorkspace();
    return sanitizeSecurityWorkspace(JSON.parse(raw));
  } catch {
    return createDefaultSecurityWorkspace();
  }
}

export function saveLocalSecurityWorkspace(state: SecurityWorkspaceState): void {
  try {
    window.localStorage.setItem(SECURITY_WORKSPACE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}
