import type { HostTlsProfile, TlsAuditResult, TlsIssue } from './types';

const DEPRECATED_PROTOCOLS = ['SSLv2', 'SSLv3', 'TLSv1', 'TLSv1.0', 'TLSv1.1'];
const WEAK_CIPHER_PATTERNS = [/RC4/i, /3DES/i, /DES-CBC/i, /NULL/i, /EXPORT/i, /MD5/i, /ANON/i, /CBC.*SHA$/i];

export function auditTlsProfile(profile: HostTlsProfile, pemInput?: string): TlsAuditResult {
  const issues: TlsIssue[] = [];
  let score = 100;

  const normalizedProtocols = profile.protocols.map((p) => p.trim());
  const deprecatedProtocols = normalizedProtocols.filter((p) =>
    DEPRECATED_PROTOCOLS.some((dep) => dep.toLowerCase() === p.toLowerCase())
  );
  const tls13Supported = normalizedProtocols.some((p) => /TLSv?1\.3/i.test(p));
  const tls12Supported = normalizedProtocols.some((p) => /TLSv?1\.2/i.test(p));

  const weakCiphers = profile.ciphers.filter((c) =>
    WEAK_CIPHER_PATTERNS.some((pattern) => pattern.test(c))
  );
  const forwardSecrecy = profile.ciphers.some((c) => /ECDHE|DHE|TLS_AES|TLS_CHACHA/i.test(c));

  if (deprecatedProtocols.length > 0) {
    const hasSsl = deprecatedProtocols.some((p) => /^SSL/i.test(p));
    score -= hasSsl ? 45 : 28;
    issues.push({
      id: 'TLS-PROTO-DEP',
      severity: hasSsl ? 'critical' : 'high',
      title: `Deprecated Protocol Enabled (${deprecatedProtocols.join(', ')})`,
      detail: 'Legacy SSL/TLS versions are vulnerable to POODLE, BEAST, and protocol downgrade attacks.',
      remediation: 'Restrict `ssl_protocols` exclusively to `TLSv1.2 TLSv1.3`.',
    });
  }

  if (!tls13Supported && tls12Supported) {
    score -= 6;
    issues.push({
      id: 'TLS-NO-13',
      severity: 'low',
      title: 'TLS 1.3 Not Enabled',
      detail: 'Endpoint negotiates TLS 1.2 only; missing 1-RTT handshake and modern AEAD-only cipher guarantees.',
      remediation: 'Enable TLS 1.3 alongside TLS 1.2 in OpenSSL >= 1.1.1 / Nginx >= 1.13.',
    });
  }

  if (weakCiphers.length > 0) {
    score -= 30;
    issues.push({
      id: 'TLS-WEAK-CIPHER',
      severity: 'critical',
      title: `Weak Cipher Suites Advertised (${weakCiphers.length})`,
      detail: `Detected legacy or broken ciphers: ${weakCiphers.join(', ')}.`,
      remediation: 'Enforce AEAD suites: ECDHE-ECDSA-AES256-GCM-SHA384, ECDHE-RSA-AES256-GCM-SHA384, CHACHA20-POLY1305.',
    });
  }

  if (!forwardSecrecy) {
    score -= 18;
    issues.push({
      id: 'TLS-NO-PFS',
      severity: 'high',
      title: 'Missing Perfect Forward Secrecy (ECDHE)',
      detail: 'Static RSA key exchange allows retrospective traffic decryption if private keys are compromised.',
      remediation: 'Prioritize ephemeral elliptic-curve key exchange (ECDHE) suites.',
    });
  }

  if (profile.keyType === 'RSA-1024') {
    score -= 35;
    issues.push({
      id: 'TLS-SHORT-KEY',
      severity: 'critical',
      title: 'Weak 1024-bit RSA Certificate Key',
      detail: '1024-bit RSA keys do not meet NIST SP 800-57 or CA/Browser Forum security requirements.',
      remediation: 'Re-issue certificate with ECDSA P-256/P-384 or RSA >= 2048-bit key.',
    });
  }

  if (profile.expiresInDays <= 0) {
    score -= 45;
    issues.push({
      id: 'TLS-EXPIRED',
      severity: 'critical',
      title: 'Certificate Expired',
      detail: `Certificate expired ${Math.abs(profile.expiresInDays)} days ago; clients receive trust errors.`,
      remediation: 'Renew certificate immediately and automate ACME rotation with 30-day renewal threshold.',
    });
  } else if (profile.expiresInDays <= 14) {
    score -= 16;
    issues.push({
      id: 'TLS-EXPIRING-SOON',
      severity: 'high',
      title: `Certificate Expiring in ${profile.expiresInDays} Days`,
      detail: 'Imminent certificate expiration risks service outage and failed mutual TLS handshakes.',
      remediation: 'Trigger automated certificate renewal and verify reload hooks on edge nodes.',
    });
  } else if (profile.expiresInDays <= 30) {
    score -= 8;
    issues.push({
      id: 'TLS-EXPIRING-30D',
      severity: 'medium',
      title: `Certificate Renewal Window (${profile.expiresInDays} Days Remaining)`,
      detail: 'Certificate has entered the standard 30-day renewal window.',
      remediation: 'Confirm ACME / cert-manager scheduled renewal job succeeded.',
    });
  }

  if (!profile.hstsEnabled || profile.hstsMaxAge < 15768000) {
    score -= 8;
    issues.push({
      id: 'TLS-HSTS',
      severity: 'medium',
      title: profile.hstsEnabled ? 'HSTS max-age Below Recommended Minimum' : 'HSTS Not Enabled',
      detail: 'HTTP Strict Transport Security protects users against SSL-stripping downgrade attacks.',
      remediation: 'Add `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`.',
    });
  }

  if (!profile.ocspStapling) {
    score -= 4;
    issues.push({
      id: 'TLS-OCSP',
      severity: 'low',
      title: 'OCSP Stapling Disabled',
      detail: 'Clients must query external CA OCSP responders directly, increasing handshake latency and privacy exposure.',
      remediation: 'Enable `ssl_stapling on; ssl_stapling_verify on;` on edge TLS terminators.',
    });
  }

  let pemSummary: TlsAuditResult['pemSummary'];
  if (pemInput && pemInput.trim().length > 0) {
    const blocks = pemInput.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g) ?? [];
    const base64Body = blocks
      .map((b) =>
        b
          .replace(/-----BEGIN CERTIFICATE-----/g, '')
          .replace(/-----END CERTIFICATE-----/g, '')
          .replace(/\s+/g, '')
      )
      .join('');
    const approxBytes = Math.floor((base64Body.length * 3) / 4);
    pemSummary = {
      hasCertificateBlock: blocks.length > 0,
      blockCount: blocks.length,
      approxBytes,
      keyHint:
        blocks.length === 0
          ? 'No valid PEM CERTIFICATE header found'
          : approxBytes > 1200
            ? 'Likely RSA-2048/4096 X.509 Chain'
            : 'Likely ECDSA / Leaf X.509 Certificate',
    };
    if (blocks.length === 0) {
      issues.push({
        id: 'TLS-PEM-INVALID',
        severity: 'medium',
        title: 'Malformed PEM Certificate Block',
        detail: 'Input did not contain valid `-----BEGIN CERTIFICATE-----` delimiters.',
        remediation: 'Export fullchain.pem in Base64-encoded X.509 PEM format.',
      });
      score -= 10;
    }
  }

  score = Math.max(0, Math.min(100, score));
  let grade: TlsAuditResult['grade'] = 'A+';
  if (score >= 95 && deprecatedProtocols.length === 0 && weakCiphers.length === 0 && profile.hstsEnabled) {
    grade = 'A+';
  } else if (score >= 85) {
    grade = 'A';
  } else if (score >= 72) {
    grade = 'B';
  } else if (score >= 58) {
    grade = 'C';
  } else if (score >= 40) {
    grade = 'D';
  } else {
    grade = 'F';
  }

  const hardenedNginxSnippet = `server {
  listen 443 ssl http2;
  server_name ${profile.host};

  ssl_protocols TLSv1.2 TLSv1.3;
  ssl_prefer_server_ciphers off;
  ssl_ciphers 'ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-AES128-GCM-SHA256';
  ssl_stapling on;
  ssl_stapling_verify on;
  add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
}`;

  return {
    host: profile.host,
    grade,
    score,
    forwardSecrecy,
    tls13Supported,
    deprecatedProtocols,
    weakCiphers,
    pemSummary,
    issues,
    hardenedNginxSnippet,
  };
}

/**
 * Parses a pasted Nginx/Apache TLS config snippet into a HostTlsProfile for instant auditing.
 */
export function parseTlsConfigSnippet(host: string, rawConfig: string): HostTlsProfile {
  const protoMatch = rawConfig.match(/ssl_protocols\s+([^;]+);/i);
  const cipherMatch = rawConfig.match(/ssl_ciphers\s+['"]?([^;'"]+)['"]?;/i);
  const hstsMatch = rawConfig.match(/Strict-Transport-Security[^;]*max-age=(\d+)/i);
  const ocspEnabled = /ssl_stapling\s+on/i.test(rawConfig);
  const expiresMatch = rawConfig.match(/expires_in_days\s*[:=]\s*(-?\d+)/i);
  const keyMatch = rawConfig.match(/\b(RSA-1024|RSA-2048|RSA-4096|ECDSA-P256|ECDSA-P384)\b/i);

  const protocols = protoMatch
    ? protoMatch[1].trim().split(/\s+/).filter(Boolean)
    : ['TLSv1.2', 'TLSv1.3'];

  const ciphers = cipherMatch
    ? cipherMatch[1]
        .trim()
        .split(/[:,\s]+/)
        .filter((c) => c && !c.startsWith('!'))
    : ['ECDHE-RSA-AES256-GCM-SHA384', 'TLS_AES_256_GCM_SHA384'];

  return {
    host: host.trim() || 'custom-endpoint.internal',
    protocols,
    ciphers,
    keyType: (keyMatch ? keyMatch[1].toUpperCase() : 'RSA-2048') as HostTlsProfile['keyType'],
    issuer: 'Parsed Configuration Audit',
    expiresInDays: expiresMatch ? Number(expiresMatch[1]) : 90,
    hstsEnabled: Boolean(hstsMatch),
    hstsMaxAge: hstsMatch ? Number(hstsMatch[1]) : 0,
    ocspStapling: ocspEnabled,
    sanList: [host.trim() || 'custom-endpoint.internal'],
  };
}
