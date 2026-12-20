import type { Severity, VulnerabilityFinding, VulnScanReport } from './types';

const VULNERABLE_PACKAGES: Array<{
  pkg: string;
  vulnerablePrefix: string[];
  cve: string;
  severity: Severity;
  cvss: number;
  title: string;
  remediation: string;
}> = [
  {
    pkg: 'lodash',
    vulnerablePrefix: ['3.', '4.17.1', '4.17.15', '4.17.19', '4.17.20'],
    cve: 'CVE-2021-23337',
    severity: 'high',
    cvss: 7.2,
    title: 'Lodash Command Injection / Prototype Pollution',
    remediation: 'Upgrade lodash to >= 4.17.21 and lock transitive resolutions.',
  },
  {
    pkg: 'express',
    vulnerablePrefix: ['3.', '4.16.', '4.17.', '4.18.'],
    cve: 'CVE-2024-29041',
    severity: 'medium',
    cvss: 6.1,
    title: 'Express Open Redirect in Response Helpers',
    remediation: 'Upgrade express to >= 4.19.2 and validate all redirect URLs against an allowlist.',
  },
  {
    pkg: 'jsonwebtoken',
    vulnerablePrefix: ['7.', '8.'],
    cve: 'CVE-2022-23529',
    severity: 'high',
    cvss: 7.6,
    title: 'JSONWebToken Insecure Key Retrieval Verification',
    remediation: 'Upgrade jsonwebtoken to >= 9.0.0 and explicitly specify allowed JWT algorithms.',
  },
  {
    pkg: 'axios',
    vulnerablePrefix: ['0.', '1.0.', '1.1.', '1.5.'],
    cve: 'CVE-2023-45857',
    severity: 'medium',
    cvss: 6.5,
    title: 'Axios Cross-Site Request Forgery Token Leakage',
    remediation: 'Upgrade axios to >= 1.6.0 and scope credential headers strictly to trusted origins.',
  },
  {
    pkg: 'minimist',
    vulnerablePrefix: ['0.', '1.2.0', '1.2.5'],
    cve: 'CVE-2021-44906',
    severity: 'critical',
    cvss: 9.8,
    title: 'Minimist Prototype Pollution Vulnerability',
    remediation: 'Upgrade minimist to >= 1.2.6 immediately.',
  },
  {
    pkg: 'log4j',
    vulnerablePrefix: ['2.0', '2.14'],
    cve: 'CVE-2021-44228',
    severity: 'critical',
    cvss: 10.0,
    title: 'Apache Log4j Remote Code Execution (Log4Shell)',
    remediation: 'Upgrade Log4j to >= 2.17.1 and disable JNDI message lookups.',
  },
];

export function auditHttpHeaders(rawHeaders: string, assetName: string): VulnerabilityFinding[] {
  const findings: VulnerabilityFinding[] = [];
  const now = new Date().toISOString();
  const lines = rawHeaders
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return findings;
  }

  const headerMap = new Map<string, string[]>();
  for (const line of lines) {
    const colonIdx = line.indexOf(':');
    if (colonIdx <= 0) continue;
    const key = line.slice(0, colonIdx).trim().toLowerCase();
    const val = line.slice(colonIdx + 1).trim();
    const prev = headerMap.get(key) ?? [];
    prev.push(val);
    headerMap.set(key, prev);
  }

  const getFirst = (name: string) => headerMap.get(name.toLowerCase())?.[0];

  // 1. Content-Security-Policy
  const csp = getFirst('content-security-policy');
  if (!csp) {
    findings.push({
      id: `HDR-CSP-${assetName}`,
      assetName,
      title: 'Missing Content-Security-Policy (CSP) Header',
      category: 'HTTP Headers',
      severity: 'high',
      cvss: 7.1,
      evidence: 'No Content-Security-Policy header present in HTTP response.',
      remediation: "Configure a strict CSP header such as `default-src 'self'; object-src 'none'; frame-ancestors 'none';`.",
      detectedAt: now,
      status: 'open',
    });
  } else if (/unsafe-inline|unsafe-eval/i.test(csp)) {
    findings.push({
      id: `HDR-CSP-UNSAFE-${assetName}`,
      assetName,
      title: 'Permissive Content-Security-Policy Directives Detected',
      category: 'HTTP Headers',
      severity: 'medium',
      cvss: 5.4,
      evidence: `Content-Security-Policy: ${csp}`,
      remediation: "Replace `'unsafe-inline'` and `'unsafe-eval'` with cryptographic nonces or SHA-256 script hashes.",
      detectedAt: now,
      status: 'open',
    });
  }

  // 2. Strict-Transport-Security
  const hsts = getFirst('strict-transport-security');
  if (!hsts) {
    findings.push({
      id: `HDR-HSTS-${assetName}`,
      assetName,
      title: 'Missing Strict-Transport-Security (HSTS) Header',
      category: 'TLS/Crypto',
      severity: 'medium',
      cvss: 5.9,
      evidence: 'Strict-Transport-Security header omitted; clients may downgrade to HTTP.',
      remediation: 'Add `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`.',
      detectedAt: now,
      status: 'open',
    });
  } else {
    const maxAgeMatch = hsts.match(/max-age=(\d+)/i);
    const maxAge = maxAgeMatch ? Number(maxAgeMatch[1]) : 0;
    if (maxAge < 15768000) {
      findings.push({
        id: `HDR-HSTS-SHORT-${assetName}`,
        assetName,
        title: 'Weak HSTS max-age Window',
        category: 'TLS/Crypto',
        severity: 'low',
        cvss: 3.7,
        evidence: `Strict-Transport-Security: ${hsts}`,
        remediation: 'Increase HSTS `max-age` to at least 31536000 seconds (1 year).',
        detectedAt: now,
        status: 'open',
      });
    }
  }

  // 3. X-Content-Type-Options
  const xcto = getFirst('x-content-type-options');
  if (!xcto || xcto.toLowerCase() !== 'nosniff') {
    findings.push({
      id: `HDR-XCTO-${assetName}`,
      assetName,
      title: 'Missing X-Content-Type-Options: nosniff',
      category: 'HTTP Headers',
      severity: 'low',
      cvss: 3.5,
      evidence: xcto ? `X-Content-Type-Options: ${xcto}` : 'Header not present.',
      remediation: 'Set `X-Content-Type-Options: nosniff` on all HTTP responses.',
      detectedAt: now,
      status: 'open',
    });
  }

  // 4. Clickjacking Protection
  const xfo = getFirst('x-frame-options');
  const hasFrameAncestors = Boolean(csp && /frame-ancestors/i.test(csp));
  if (!xfo && !hasFrameAncestors) {
    findings.push({
      id: `HDR-FRAME-${assetName}`,
      assetName,
      title: 'Missing Clickjacking Protection (X-Frame-Options / frame-ancestors)',
      category: 'HTTP Headers',
      severity: 'medium',
      cvss: 4.7,
      evidence: 'Neither X-Frame-Options nor CSP frame-ancestors directive found.',
      remediation: "Set `X-Frame-Options: DENY` and CSP `frame-ancestors 'none'`.",
      detectedAt: now,
      status: 'open',
    });
  }

  // 5. Server / X-Powered-By Version Disclosure
  const server = getFirst('server');
  const poweredBy = getFirst('x-powered-by');
  if ((server && /\d+\.\d+/.test(server)) || poweredBy) {
    findings.push({
      id: `HDR-BANNER-${assetName}`,
      assetName,
      title: 'Server Software Version Banner Disclosure',
      category: 'Exposure',
      severity: 'low',
      cvss: 3.1,
      evidence: [server ? `Server: ${server}` : '', poweredBy ? `X-Powered-By: ${poweredBy}` : '']
        .filter(Boolean)
        .join(' | '),
      remediation: 'Disable `server_tokens` in Nginx/Apache and strip `X-Powered-By` headers at the gateway.',
      detectedAt: now,
      status: 'open',
    });
  }

  // 6. Overly permissive CORS with credentials
  const acao = getFirst('access-control-allow-origin');
  const acac = getFirst('access-control-allow-credentials');
  if (acao === '*' && acac?.toLowerCase() === 'true') {
    findings.push({
      id: `HDR-CORS-CRIT-${assetName}`,
      assetName,
      title: 'Wildcard CORS Combined With Credentials Enabled',
      category: 'Authentication',
      severity: 'critical',
      cvss: 9.1,
      evidence: `Access-Control-Allow-Origin: ${acao} | Access-Control-Allow-Credentials: ${acac}`,
      remediation: 'Replace wildcard origin with an explicit allowlist of trusted origins when credentials are required.',
      detectedAt: now,
      status: 'open',
    });
  } else if (acao === '*') {
    findings.push({
      id: `HDR-CORS-WILD-${assetName}`,
      assetName,
      title: 'Unrestricted Wildcard CORS Policy',
      category: 'Exposure',
      severity: 'medium',
      cvss: 5.3,
      evidence: `Access-Control-Allow-Origin: ${acao}`,
      remediation: 'Restrict `Access-Control-Allow-Origin` to approved application domains.',
      detectedAt: now,
      status: 'open',
    });
  }

  // 7. Cookie attributes
  const cookies = headerMap.get('set-cookie') ?? [];
  for (let i = 0; i < cookies.length; i++) {
    const cookie = cookies[i];
    const missingFlags: string[] = [];
    if (!/;\s*secure\b/i.test(cookie)) missingFlags.push('Secure');
    if (!/;\s*httponly\b/i.test(cookie)) missingFlags.push('HttpOnly');
    if (!/;\s*samesite=/i.test(cookie)) missingFlags.push('SameSite');
    if (missingFlags.length > 0) {
      findings.push({
        id: `HDR-COOKIE-${i}-${assetName}`,
        assetName,
        title: `Session Cookie Missing Hardening Flags (${missingFlags.join(', ')})`,
        category: 'Authentication',
        severity: missingFlags.includes('HttpOnly') || missingFlags.includes('Secure') ? 'high' : 'medium',
        cvss: missingFlags.includes('HttpOnly') ? 7.4 : 5.1,
        evidence: `Set-Cookie: ${cookie.slice(0, 96)}`,
        remediation: `Append ${missingFlags.map((f) => (f === 'SameSite' ? 'SameSite=Lax' : f)).join('; ')} attributes to sensitive cookies.`,
        detectedAt: now,
        status: 'open',
      });
    }
  }

  return findings;
}

export function auditPackageManifest(rawJson: string, assetName: string): VulnerabilityFinding[] {
  const findings: VulnerabilityFinding[] = [];
  const now = new Date().toISOString();
  if (!rawJson.trim()) return findings;

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawJson) as Record<string, unknown>;
  } catch {
    return findings;
  }

  const allDeps: Record<string, string> = {
    ...((parsed.dependencies as Record<string, string>) ?? {}),
    ...((parsed.devDependencies as Record<string, string>) ?? {}),
  };

  for (const [pkgName, rawVersion] of Object.entries(allDeps)) {
    const cleanVer = String(rawVersion).replace(/^[\^~>=<\s]+/, '');
    const rule = VULNERABLE_PACKAGES.find(
      (v) =>
        v.pkg === pkgName.toLowerCase() &&
        v.vulnerablePrefix.some((prefix) => cleanVer.startsWith(prefix))
    );
    if (rule) {
      findings.push({
        id: `DEP-${rule.cve}-${assetName}`,
        assetName,
        title: rule.title,
        category: 'Dependencies',
        severity: rule.severity,
        cvss: rule.cvss,
        cve: rule.cve,
        evidence: `Package "${pkgName}": "${rawVersion}" matches vulnerable advisory ${rule.cve}.`,
        remediation: rule.remediation,
        detectedAt: now,
        status: 'open',
      });
    }
  }

  return findings;
}

export function calculatePostureScore(findings: VulnerabilityFinding[]): {
  score: number;
  counts: Record<Severity, number>;
} {
  const counts: Record<Severity, number> = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    info: 0,
  };

  let penalty = 0;
  for (const f of findings) {
    if (f.status === 'remediated') continue;
    counts[f.severity] += 1;
    if (f.severity === 'critical') penalty += 22;
    else if (f.severity === 'high') penalty += 12;
    else if (f.severity === 'medium') penalty += 6;
    else if (f.severity === 'low') penalty += 2;
    else penalty += 1;
  }

  const score = penalty === 0 ? 100 : Math.max(5, Math.min(99, Math.round(100 * Math.exp(-penalty / 130))));
  return { score, counts };
}

export function runPassiveVulnerabilityScan(params: {
  targetName: string;
  rawHeaders: string;
  rawPackageJson?: string;
}): VulnScanReport {
  const headerFindings = auditHttpHeaders(params.rawHeaders, params.targetName);
  const depFindings = params.rawPackageJson
    ? auditPackageManifest(params.rawPackageJson, params.targetName)
    : [];
  const findings = [...headerFindings, ...depFindings].sort((a, b) => b.cvss - a.cvss);
  const { score, counts } = calculatePostureScore(findings);

  return {
    id: `SCAN-${Date.now().toString(36).toUpperCase()}`,
    targetName: params.targetName,
    scannedAt: new Date().toISOString(),
    score,
    counts,
    findings,
  };
}
