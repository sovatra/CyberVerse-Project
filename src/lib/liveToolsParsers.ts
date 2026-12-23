import type { OsvEcosystem } from './liveSecurityApis';
import type { Severity, ThreatEvent } from './types';

export interface ParsedPackageSpec {
  ecosystem: OsvEcosystem;
  name: string;
  version: string;
}

export interface AllowlistedPortDef {
  port: number;
  service: string;
}

export const ALLOWLISTED_PORT_CHECKS: readonly AllowlistedPortDef[] = [
  { port: 22, service: 'SSH' },
  { port: 25, service: 'SMTP' },
  { port: 53, service: 'DNS' },
  { port: 80, service: 'HTTP' },
  { port: 443, service: 'HTTPS' },
  { port: 465, service: 'SMTPS' },
  { port: 587, service: 'Submission' },
  { port: 993, service: 'IMAPS' },
  { port: 995, service: 'POP3S' },
  { port: 3306, service: 'MySQL' },
  { port: 5432, service: 'PostgreSQL' },
  { port: 6379, service: 'Redis' },
  { port: 8080, service: 'HTTP-Alt' },
  { port: 8443, service: 'HTTPS-Alt' },
] as const;

const ALLOWLIST_PORT_MAP = new Map<number, string>(
  ALLOWLISTED_PORT_CHECKS.map((item) => [item.port, item.service])
);

export function getPortServiceName(port: number): string {
  return ALLOWLIST_PORT_MAP.get(port) ?? `TCP-${port}`;
}

export function validatePortList(rawPorts: unknown): { ok: true; ports: number[] } | { ok: false; error: string } {
  if (!Array.isArray(rawPorts) || rawPorts.length === 0) {
    return { ok: false, error: 'Select at least one allowlisted port to check.' };
  }
  const unique = new Set<number>();
  for (const p of rawPorts) {
    const num = typeof p === 'number' ? p : Number.parseInt(String(p), 10);
    if (!Number.isInteger(num) || !ALLOWLIST_PORT_MAP.has(num)) {
      return { ok: false, error: `Port ${String(p)} is not in the safe check allowlist.` };
    }
    unique.add(num);
  }
  const result = Array.from(unique).sort((a, b) => a - b);
  if (result.length > 8) {
    return { ok: false, error: 'Check up to 8 ports per request.' };
  }
  return { ok: true, ports: result };
}

function cleanSemverLike(raw: string): string | null {
  const trimmed = raw.trim().replace(/^[\^~=<>\sv]+/, '');
  if (!trimmed || trimmed === '*' || trimmed === 'latest' || trimmed.startsWith('workspace:') || trimmed.startsWith('file:')) {
    return null;
  }
  // Extract first version token before range/space/comma
  const token = trimmed.split(/[\s,|]+/)[0];
  if (!/^[A-Za-z0-9][A-Za-z0-9._+-]{0,63}$/.test(token)) return null;
  if (!/\d/.test(token)) return null;
  return token;
}

/**
 * Safely parses package.json, package-lock.json (v2/v3), or requirements.txt text
 * into deduplicated package specs ready for OSV.dev batch lookup.
 */
export function parsePackageManifestForOsv(
  rawText: string,
  fileName = ''
): { ok: true; packages: ParsedPackageSpec[]; detectedFormat: string } | { ok: false; error: string } {
  const text = rawText.trim();
  if (!text) {
    return { ok: false, error: 'Upload or paste a package.json, package-lock.json, or requirements.txt file.' };
  }

  const dedupe = new Map<string, ParsedPackageSpec>();
  const addPkg = (ecosystem: OsvEcosystem, name: string, rawVer: string) => {
    if (dedupe.size >= 60) return;
    const cleanName = name.trim();
    const version = cleanSemverLike(rawVer);
    if (!cleanName || !version) return;
    if (!/^[@A-Za-z0-9][A-Za-z0-9._/:+-]{0,127}$/.test(cleanName) || cleanName.includes('..')) return;
    const key = `${ecosystem}:${cleanName}@${version}`.toLowerCase();
    if (!dedupe.has(key)) {
      dedupe.set(key, { ecosystem, name: cleanName, version });
    }
  };

  const lowerName = fileName.toLowerCase();
  const looksJson = text.startsWith('{') || lowerName.endsWith('.json');

  if (looksJson) {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      return { ok: false, error: 'Invalid JSON manifest file.' };
    }

    // package-lock.json v2/v3
    if (parsed.packages && typeof parsed.packages === 'object') {
      const pkgs = parsed.packages as Record<string, Record<string, unknown>>;
      for (const [pkgPath, meta] of Object.entries(pkgs)) {
        if (!pkgPath || !meta || typeof meta !== 'object') continue;
        const version = typeof meta.version === 'string' ? meta.version : '';
        const idx = pkgPath.lastIndexOf('node_modules/');
        const name = idx >= 0 ? pkgPath.slice(idx + 'node_modules/'.length) : pkgPath;
        if (name && version) addPkg('npm', name, version);
      }
      if (dedupe.size > 0) {
        return { ok: true, packages: Array.from(dedupe.values()), detectedFormat: 'package-lock.json' };
      }
    }

    // package.json dependencies + devDependencies
    for (const field of ['dependencies', 'devDependencies', 'optionalDependencies'] as const) {
      const section = parsed[field];
      if (!section || typeof section !== 'object') continue;
      for (const [name, rawVer] of Object.entries(section as Record<string, unknown>)) {
        if (typeof rawVer === 'string') {
          addPkg('npm', name, rawVer);
        }
      }
    }

    if (dedupe.size === 0) {
      return { ok: false, error: 'No pinned package versions found in JSON manifest.' };
    }
    return { ok: true, packages: Array.from(dedupe.values()), detectedFormat: 'package.json' };
  }

  // requirements.txt parsing
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    const clean = line.split('#')[0].trim();
    if (!clean || clean.startsWith('-')) continue;
    const match = /^([A-Za-z0-9._-]+)(?:\[[^\]]+\])?\s*(?:===|==|~=|>=|<=)\s*([A-Za-z0-9._+-]+)/.exec(clean);
    if (match) {
      addPkg('PyPI', match[1], match[2]);
    }
  }

  if (dedupe.size === 0) {
    return { ok: false, error: 'No valid packages found. Provide package.json, package-lock.json, or requirements.txt.' };
  }
  return { ok: true, packages: Array.from(dedupe.values()), detectedFormat: 'requirements.txt' };
}

const IPV4_EXTRACT_RE = /\b(\d{1,3}(?:\.\d{1,3}){3})\b/;

const WEB_ATTACK_RULES: Array<{
  category: ThreatEvent['category'];
  severity: Severity;
  label: string;
  re: RegExp;
}> = [
  {
    category: 'SQL Injection',
    severity: 'critical',
    label: 'SQL Injection probe detected in web log',
    re: /(?:union(?:%20|[\s+])+(?:all(?:%20|[\s+])+)?select|or(?:%20|[\s+])+1%3d1|or(?:%20|[\s+])+1=1|sleep\(\d+\)|pg_sleep|drop(?:%20|[\s+])+table|information_schema)/i,
  },
  {
    category: 'Header Misconfig',
    severity: 'high',
    label: 'Path traversal / sensitive file probe detected',
    re: /(?:\.\.\/|%2e%2e%2f|\/etc\/passwd|\/\.env|wp-login\.php|xmlrpc\.php|\.git\/config)/i,
  },
  {
    category: 'Malware C2',
    severity: 'high',
    label: 'Suspicious XSS or command execution payload in URL',
    re: /(?:<script|%3cscript|javascript:|cmd=|wget(?:%20|[\s+])+http|curl(?:%20|[\s+])+http)/i,
  },
];

/**
 * Parses real Nginx/Apache access logs, SSH auth.log lines, or UFW/iptables firewall logs
 * into structured ThreatEvent records (capped safely to 50 events per import).
 */
export function parseSecurityLogs(rawText: string, defaultTarget = 'imported-host'): ThreatEvent[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 1000);

  const events: ThreatEvent[] = [];
  const sshFailCounts = new Map<string, number>();
  const nowIso = new Date().toISOString();
  let seq = 1;

  for (const line of lines) {
    if (events.length >= 50) break;

    // 1. SSH auth.log failed password / invalid user
    if (/(?:Failed password|Invalid user|authentication failure)/i.test(line) && /sshd|ssh/i.test(line)) {
      const ipMatch = /from\s+(\d{1,3}(?:\.\d{1,3}){3})/i.exec(line) ?? IPV4_EXTRACT_RE.exec(line);
      const srcIp = ipMatch ? ipMatch[1] : 'unknown';
      const count = (sshFailCounts.get(srcIp) ?? 0) + 1;
      sshFailCounts.set(srcIp, count);
      // Emit once per IP when first seen, then skip duplicates unless burst threshold hit
      if (count === 1 || count === 5) {
        events.push({
          id: `LOG-SSH-${Date.now().toString().slice(-4)}-${seq++}`,
          timestamp: nowIso,
          severity: count >= 5 ? 'critical' : 'high',
          category: 'Brute Force',
          title: count >= 5 ? `SSH brute-force burst (${count}+ attempts) from ${srcIp}` : `Failed SSH authentication from ${srcIp}`,
          sourceIp: srcIp,
          targetAsset: defaultTarget,
          sensor: 'Imported SSH auth.log',
          status: 'open',
          assignee: 'Unassigned',
          summary: line.slice(0, 260),
          recommendedAction: 'Block repeat offender IP in firewall/fail2ban and enforce SSH key-only authentication.',
        });
      }
      continue;
    }

    // 2. UFW / iptables firewall block
    if (/UFW\s+BLOCK|iptables.*DROP/i.test(line)) {
      const srcMatch = /SRC=(\d{1,3}(?:\.\d{1,3}){3})/i.exec(line);
      const dptMatch = /DPT=(\d{1,5})/i.exec(line);
      const protoMatch = /PROTO=([A-Z0-9]+)/i.exec(line);
      const srcIp = srcMatch ? srcMatch[1] : 'unknown';
      const dpt = dptMatch ? dptMatch[1] : 'unknown';
      const proto = protoMatch ? protoMatch[1] : 'TCP';
      events.push({
        id: `LOG-FW-${Date.now().toString().slice(-4)}-${seq++}`,
        timestamp: nowIso,
        severity: dpt === '22' || dpt === '3389' || dpt === '445' || dpt === '6379' ? 'high' : 'medium',
        category: 'Port Exposure',
        title: `Firewall blocked ${proto} traffic to port ${dpt}`,
        sourceIp: srcIp,
        targetAsset: defaultTarget,
        sensor: 'Imported Firewall Log',
        status: 'contained',
        assignee: 'Unassigned',
        summary: line.slice(0, 260),
        recommendedAction: 'Confirm service exposure policy and monitor for sustained port scanning from this IP.',
      });
      continue;
    }

    // 3. Nginx / Apache access log attack probes
    for (const rule of WEB_ATTACK_RULES) {
      if (rule.re.test(line)) {
        const ipMatch = IPV4_EXTRACT_RE.exec(line);
        const srcIp = ipMatch ? ipMatch[1] : 'unknown';
        events.push({
          id: `LOG-WEB-${Date.now().toString().slice(-4)}-${seq++}`,
          timestamp: nowIso,
          severity: rule.severity,
          category: rule.category,
          title: `${rule.label} (${srcIp})`,
          sourceIp: srcIp,
          targetAsset: defaultTarget,
          sensor: 'Imported Web Access Log',
          status: 'open',
          assignee: 'Unassigned',
          summary: line.slice(0, 260),
          recommendedAction: 'Inspect endpoint validation/WAF rule and block abusive source IP if unauthorized.',
        });
        break;
      }
    }
  }

  return events;
}

export interface LocalListeningPort {
  proto: string;
  address: string;
  port: number;
  process: string;
}

/**
 * Parses read-only listening TCP port listings from Linux `ss -tlnH`, macOS `lsof`,
 * or Windows `netstat -ano -p tcp`.
 */
export function parseListeningPortsOutput(platform: string, stdout: string): LocalListeningPort[] {
  const rows: LocalListeningPort[] = [];
  const lines = stdout.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  if (platform === 'linux') {
    for (const line of lines) {
      // Example: LISTEN 0 511 127.0.0.1:3000 0.0.0.0:*
      const parts = line.split(/\s+/);
      if (parts.length < 4) continue;
      const local = parts[3];
      const lastColon = local.lastIndexOf(':');
      if (lastColon < 0) continue;
      const address = local.slice(0, lastColon).replace(/^\[|\]$/g, '');
      const port = Number.parseInt(local.slice(lastColon + 1), 10);
      if (Number.isInteger(port) && port > 0 && port <= 65535) {
        rows.push({ proto: 'TCP', address, port, process: '' });
      }
      if (rows.length >= 30) break;
    }
    return rows;
  }

  if (platform === 'darwin') {
    for (const line of lines) {
      if (line.startsWith('COMMAND')) continue;
      const parts = line.split(/\s+/);
      if (parts.length < 9) continue;
      const proc = parts[0].slice(0, 32);
      const nameCol = parts[8];
      const lastColon = nameCol.lastIndexOf(':');
      if (lastColon < 0) continue;
      const address = nameCol.slice(0, lastColon).replace(/^\[|\]$/g, '');
      const port = Number.parseInt(nameCol.slice(lastColon + 1), 10);
      if (Number.isInteger(port) && port > 0 && port <= 65535) {
        rows.push({ proto: 'TCP', address, port, process: proc });
      }
      if (rows.length >= 30) break;
    }
    return rows;
  }

  if (platform === 'win32') {
    for (const line of lines) {
      if (!/LISTENING/i.test(line)) continue;
      const parts = line.split(/\s+/);
      if (parts.length < 4) continue;
      const local = parts[1];
      const lastColon = local.lastIndexOf(':');
      if (lastColon < 0) continue;
      const address = local.slice(0, lastColon).replace(/^\[|\]$/g, '');
      const port = Number.parseInt(local.slice(lastColon + 1), 10);
      const pid = parts[4] ? `PID ${parts[4]}` : '';
      if (Number.isInteger(port) && port > 0 && port <= 65535) {
        rows.push({ proto: 'TCP', address, port, process: pid });
      }
      if (rows.length >= 30) break;
    }
  }

  return rows;
}
