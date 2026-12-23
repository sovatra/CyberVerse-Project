import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import tls from 'node:tls';
import { fileURLToPath } from 'node:url';
import express from 'express';
import dotenv from 'dotenv';
import {
  isValidPublicDomainSyntax,
  type LiveDomainDiagnosticResult,
  type LiveHeaderCheck,
} from './src/lib/domainDiagnostics.ts';
import {
  normalizeOsvVulnerabilities,
  validateOsvQuery,
  validatePublicIp,
  type LiveCveLookupResult,
  type LiveGeoIpResult,
  type LiveSystemInterface,
  type LiveSystemTelemetry,
} from './src/lib/liveSecurityApis.ts';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Simple sliding-window per-IP rate limit for /api/diagnose (15 lookups / 60s)
const rateBuckets = new Map<string, number[]>();
const RATE_LIMIT = 15;
const RATE_WINDOW_MS = 60_000;

function isRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const prev = rateBuckets.get(ipKey) ?? [];
  const active = prev.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (active.length >= RATE_LIMIT) {
    rateBuckets.set(ipKey, active);
    return true;
  }
  active.push(now);
  rateBuckets.set(ipKey, active);
  return false;
}

function isBlockedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => Number.parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a === 169 && b === 254) return true; // link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
  if (a === 192 && b === 168) return true; // RFC1918
  if (a === 192 && b === 0 && parts[2] === 2) return true; // TEST-NET-1
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isBlockedIpv6(ip: string): boolean {
  const low = ip.toLowerCase();
  if (low === '::' || low === '::1') return true;
  if (low.startsWith('::ffff:')) {
    const mapped = low.slice(7);
    if (net.isIPv4(mapped)) return isBlockedIpv4(mapped);
  }
  if (low.startsWith('fc') || low.startsWith('fd')) return true; // ULA
  if (low.startsWith('fe8') || low.startsWith('fe9') || low.startsWith('fea') || low.startsWith('feb')) {
    return true; // link-local
  }
  if (low.startsWith('ff')) return true; // multicast
  return false;
}

function isBlockedAddress(address: string, family: number): boolean {
  if (family === 4 || net.isIPv4(address)) return isBlockedIpv4(address);
  if (family === 6 || net.isIPv6(address)) return isBlockedIpv6(address);
  return true;
}

interface TlsProbeSummary {
  authorized: boolean;
  authorizationError: string | null;
  protocol: string;
  cipher: string;
  subject: string;
  issuer: string;
  validFrom: string;
  validTo: string;
  expiresInDays: number;
  sanList: string[];
  keyBits: number | null;
  isEcdsa: boolean;
}

function probeTlsCertificate(ip: string, servername: string, _family: number): Promise<TlsProbeSummary> {
  return new Promise((resolve, reject) => {
    const socket = tls.connect(
      {
        host: ip,
        port: 443,
        servername,
        rejectUnauthorized: false, // Explicitly inspect authorized flag so expired/self-signed certs are graded safely
        minVersion: 'TLSv1',
        timeout: 6000,
      },
      () => {
        try {
          const cert = socket.getPeerCertificate(true);
          const cipherInfo = socket.getCipher();
          const protocol = socket.getProtocol() || 'Unknown';
          const authorized = socket.authorized;
          const authErr = socket.authorizationError ? String(socket.authorizationError) : null;

          const validToDate = cert?.valid_to ? new Date(cert.valid_to) : null;
          const expiresInDays =
            validToDate && Number.isFinite(validToDate.getTime())
              ? Math.floor((validToDate.getTime() - Date.now()) / 86_400_000)
              : 0;

          const rawSan = typeof cert?.subjectaltname === 'string' ? cert.subjectaltname : '';
          const sanList = rawSan
            .split(',')
            .map((part) => part.trim().replace(/^DNS:/i, ''))
            .filter(Boolean)
            .slice(0, 12);

          const issuerName =
            typeof cert?.issuer?.O === 'string'
              ? cert.issuer.O
              : typeof cert?.issuer?.CN === 'string'
                ? cert.issuer.CN
                : 'Unknown Issuer';
          const subjectName =
            typeof cert?.subject?.CN === 'string' ? cert.subject.CN : servername;

          const keyBits =
            typeof cert?.bits === 'number' && Number.isFinite(cert.bits) ? cert.bits : null;
          const isEcdsa =
            Boolean((cert as unknown as { asn1Curve?: string })?.asn1Curve) ||
            (keyBits !== null && (keyBits === 256 || keyBits === 384 || keyBits === 521));

          socket.end();
          resolve({
            authorized,
            authorizationError: authErr,
            protocol,
            cipher: cipherInfo?.name || 'Unknown',
            subject: subjectName.slice(0, 120),
            issuer: issuerName.slice(0, 180),
            validFrom: cert?.valid_from || '',
            validTo: cert?.valid_to || '',
            expiresInDays,
            sanList,
            keyBits,
            isEcdsa,
          });
        } catch (err) {
          socket.destroy();
          reject(err);
        }
      }
    );

    socket.setTimeout(6000, () => {
      socket.destroy();
      reject(new Error('TLS handshake timed out after 6 seconds.'));
    });

    socket.on('error', (err) => {
      reject(err);
    });
  });
}

function fetchHeadersFromPinnedIp(
  ip: string,
  hostname: string,
  family: number
): Promise<{ statusCode: number | null; headers: http.IncomingHttpHeaders; reachable: boolean }> {
  return new Promise((resolve) => {
    const req = https.request(
      {
        host: ip,
        port: 443,
        path: '/',
        method: 'HEAD',
        servername: hostname,
        family: family === 6 ? 6 : 4,
        rejectUnauthorized: false,
        timeout: 6000,
        headers: {
          Host: hostname,
          'User-Agent': 'CyberVerse-Domain-Diagnostics/1.0',
          Accept: '*/*',
        },
      },
      (res) => {
        res.resume(); // Drain without buffering body
        resolve({
          statusCode: res.statusCode ?? null,
          headers: res.headers,
          reachable: true,
        });
      }
    );

    req.on('timeout', () => {
      req.destroy();
      resolve({ statusCode: null, headers: {}, reachable: false });
    });

    req.on('error', () => {
      resolve({ statusCode: null, headers: {}, reachable: false });
    });

    req.end();
  });
}

function evaluateSecurityHeaders(headers: http.IncomingHttpHeaders): {
  score: number;
  checks: LiveHeaderCheck[];
} {
  const get = (key: string): string | null => {
    const val = headers[key.toLowerCase()];
    if (Array.isArray(val)) return val.join(', ').slice(0, 240);
    return typeof val === 'string' ? val.slice(0, 240) : null;
  };

  const hsts = get('strict-transport-security');
  const csp = get('content-security-policy');
  const xfo = get('x-frame-options');
  const xcto = get('x-content-type-options');
  const refPol = get('referrer-policy');
  const permPol = get('permissions-policy');

  const checks: LiveHeaderCheck[] = [
    {
      name: 'Strict-Transport-Security',
      present: Boolean(hsts),
      value: hsts,
      status: hsts ? (/max-age=(?:[1-9]\d{6,})/i.test(hsts) ? 'pass' : 'warn') : 'fail',
      note: hsts
        ? 'Enforces HTTPS connections in supporting browsers.'
        : 'Missing HSTS header leaves first-visit traffic exposed to downgrade attacks.',
    },
    {
      name: 'Content-Security-Policy',
      present: Boolean(csp),
      value: csp,
      status: csp ? 'pass' : 'warn',
      note: csp
        ? 'Restricts allowed script, frame, and asset origins.'
        : 'Consider adding a CSP policy to limit cross-site script injection risk.',
    },
    {
      name: 'X-Frame-Options',
      present: Boolean(xfo),
      value: xfo,
      status: xfo ? 'pass' : csp && /frame-ancestors/i.test(csp) ? 'pass' : 'warn',
      note: xfo
        ? 'Protects pages from unauthorized iframe clickjacking.'
        : csp && /frame-ancestors/i.test(csp)
          ? 'Covered by CSP frame-ancestors directive.'
          : 'Add X-Frame-Options or CSP frame-ancestors to prevent clickjacking.',
    },
    {
      name: 'X-Content-Type-Options',
      present: Boolean(xcto),
      value: xcto,
      status: xcto?.toLowerCase().includes('nosniff') ? 'pass' : 'warn',
      note: xcto?.toLowerCase().includes('nosniff')
        ? 'Disables MIME-type sniffing on responses.'
        : 'Set to nosniff to block unexpected script execution.',
    },
    {
      name: 'Referrer-Policy',
      present: Boolean(refPol),
      value: refPol,
      status: refPol ? 'pass' : 'warn',
      note: refPol
        ? 'Controls outbound referrer metadata leakage.'
        : 'Add strict-origin-when-cross-origin for safer navigation.',
    },
    {
      name: 'Permissions-Policy',
      present: Boolean(permPol),
      value: permPol,
      status: permPol ? 'pass' : 'warn',
      note: permPol
        ? 'Limits browser API access (camera, mic, geolocation).'
        : 'Optional hardening header to limit sensitive browser features.',
    },
  ];

  let score = 100;
  for (const c of checks) {
    if (c.status === 'fail') score -= 22;
    else if (c.status === 'warn') score -= c.name === 'Content-Security-Policy' ? 18 : 10;
  }
  return { score: Math.max(0, Math.min(100, score)), checks };
}

function gradeTls(tlsInfo: TlsProbeSummary, headerScore: number): {
  grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  score: number;
  recs: string[];
} {
  let score = 100;
  const recs: string[] = [];

  if (!tlsInfo.authorized) {
    score -= 35;
    recs.push(`Certificate trust check flagged: ${tlsInfo.authorizationError || 'Untrusted chain'}.`);
  }
  if (tlsInfo.expiresInDays <= 0) {
    score -= 45;
    recs.push('Certificate has expired — renew and deploy immediately.');
  } else if (tlsInfo.expiresInDays <= 14) {
    score -= 20;
    recs.push(`Certificate expires in ${tlsInfo.expiresInDays} days — trigger automated renewal.`);
  } else if (tlsInfo.expiresInDays <= 30) {
    score -= 10;
    recs.push(`Certificate expires in ${tlsInfo.expiresInDays} days — schedule renewal.`);
  }

  if (tlsInfo.protocol === 'TLSv1' || tlsInfo.protocol === 'TLSv1.1') {
    score -= 40;
    recs.push(`Deprecated protocol ${tlsInfo.protocol} negotiated — disable TLS 1.0/1.1.`);
  } else if (tlsInfo.protocol === 'TLSv1.2') {
    score -= 6;
    recs.push('Enable TLS 1.3 for faster handshakes and modern cipher negotiation.');
  }

  if (/RC4|DES|3DES|NULL|EXPORT|MD5/i.test(tlsInfo.cipher)) {
    score -= 35;
    recs.push(`Weak cipher suite ${tlsInfo.cipher} detected — switch to ECDHE-AEAD ciphers.`);
  }

  if (tlsInfo.keyBits !== null && !tlsInfo.isEcdsa && tlsInfo.keyBits < 2048) {
    score -= 15;
    recs.push(`RSA key length ${tlsInfo.keyBits}-bit is below the 2048-bit baseline.`);
  } else if (tlsInfo.keyBits !== null && tlsInfo.isEcdsa && tlsInfo.keyBits < 224) {
    score -= 15;
    recs.push(`ECDSA curve size ${tlsInfo.keyBits}-bit is below the 256-bit baseline.`);
  }

  score = Math.max(0, Math.min(100, score));
  let grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  if (score >= 95 && tlsInfo.protocol === 'TLSv1.3' && headerScore >= 80 && tlsInfo.authorized) {
    grade = 'A+';
  } else if (score >= 88) {
    grade = 'A';
  } else if (score >= 75) {
    grade = 'B';
  } else if (score >= 60) {
    grade = 'C';
  } else if (score >= 40) {
    grade = 'D';
  } else {
    grade = 'F';
  }

  return { grade, score, recs };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'cyberverse' });
  });

  app.post('/api/diagnose', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({ error: 'Too many diagnostic lookups. Please wait a minute and try again.' });
      return;
    }

    const rawDomain = typeof req.body?.domain === 'string' ? req.body.domain : '';
    const check = isValidPublicDomainSyntax(rawDomain);
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }
    const { domain } = check;
    const start = Date.now();

    let resolved: Array<{ address: string; family: number }>;
    try {
      resolved = await dns.lookup(domain, { all: true });
    } catch {
      res.status(422).json({ error: `Could not resolve DNS for ${domain}. Verify the domain exists.` });
      return;
    }

    if (!resolved || resolved.length === 0) {
      res.status(422).json({ error: `No IP records returned for ${domain}.` });
      return;
    }

    // Refuse if ANY resolved address is loopback, private, link-local, metadata, or multicast
    for (const entry of resolved) {
      if (isBlockedAddress(entry.address, entry.family)) {
        res.status(403).json({
          error: 'Target resolved to a private, loopback, or reserved IP range and cannot be scanned.',
        });
        return;
      }
    }

    const target = resolved.find((r) => r.family === 4) ?? resolved[0];

    try {
      const [tlsInfo, httpProbe, aRes, aaaaRes, nsRes, mxRes, txtRes, dmarcRes, caaRes] =
        await Promise.all([
          probeTlsCertificate(target.address, domain, target.family),
          fetchHeadersFromPinnedIp(target.address, domain, target.family),
          dns.resolve4(domain).catch(() => [] as string[]),
          dns.resolve6(domain).catch(() => [] as string[]),
          dns.resolveNs(domain).catch(() => [] as string[]),
          dns.resolveMx(domain).catch(() => [] as Array<{ exchange: string; priority: number }>),
          dns.resolveTxt(domain).catch(() => [] as string[][]),
          dns.resolveTxt(`_dmarc.${domain}`).catch(() => [] as string[][]),
          dns.resolveCaa(domain).catch(() => [] as Array<{ critical: number; issue?: string; iodef?: string }>),
        ]);

      const flatTxt = txtRes.map((parts) => parts.join(''));
      const flatDmarc = dmarcRes.map((parts) => parts.join(''));
      const hasSpf = flatTxt.some((r) => /^v=spf1\b/i.test(r.trim()));
      const dmarcRecord = flatDmarc.find((r) => /^v=DMARC1\b/i.test(r.trim())) ?? null;
      const caaFormatted = caaRes
        .map((c) => c.issue || c.iodef || '')
        .filter(Boolean)
        .slice(0, 6);

      const headerEval = evaluateSecurityHeaders(httpProbe.headers);
      const gradeEval = gradeTls(tlsInfo, headerEval.score);

      const recommendations = [...gradeEval.recs];
      if (!hasSpf) {
        recommendations.push('Add an SPF TXT record to restrict unauthorized mail senders.');
      }
      if (!dmarcRecord) {
        recommendations.push('Publish a _dmarc TXT policy to protect domain email authenticity.');
      }
      if (caaFormatted.length === 0) {
        recommendations.push('Consider adding DNS CAA records to restrict certificate issuance.');
      }
      if (headerEval.score < 70) {
        recommendations.push('Strengthen HTTPS response headers (HSTS, CSP, X-Content-Type-Options).');
      }

      const payload: LiveDomainDiagnosticResult = {
        domain,
        resolvedIp: target.address,
        checkedAt: new Date().toISOString(),
        latencyMs: Date.now() - start,
        tls: {
          ...tlsInfo,
          grade: gradeEval.grade,
          score: gradeEval.score,
        },
        http: {
          statusCode: httpProbe.statusCode,
          reachable: httpProbe.reachable,
          headerScore: headerEval.score,
          headers: headerEval.checks,
        },
        dns: {
          a: aRes.slice(0, 8),
          aaaa: aaaaRes.slice(0, 8),
          ns: nsRes.slice(0, 6),
          mx: mxRes.slice(0, 6).sort((a, b) => a.priority - b.priority),
          caa: caaFormatted,
          hasSpf,
          hasDmarc: Boolean(dmarcRecord),
          dmarcRecord: dmarcRecord ? dmarcRecord.slice(0, 220) : null,
        },
        recommendations: recommendations.slice(0, 6),
      };

      res.json(payload);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'TLS inspection failed.';
      res.status(502).json({
        error: `Unable to complete live TLS handshake with ${domain}: ${msg}`,
      });
    }
  });

  // Privacy-preserving k-anonymity password breach range proxy (accepts ONLY 5 uppercase hex chars)
  const breachRateBuckets = new Map<string, number[]>();
  const isBreachRateLimited = (ipKey: string): boolean => {
    const now = Date.now();
    const prev = breachRateBuckets.get(ipKey) ?? [];
    const active = prev.filter((ts) => now - ts < RATE_WINDOW_MS);
    if (active.length >= 20) {
      breachRateBuckets.set(ipKey, active);
      return true;
    }
    active.push(now);
    breachRateBuckets.set(ipKey, active);
    return false;
  };

  app.post('/api/password-breach-prefix', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isBreachRateLimited(clientIp)) {
      res.status(429).json({ error: 'Too many breach checks. Please wait a minute and try again.' });
      return;
    }

    const rawPrefix = typeof req.body?.prefix === 'string' ? req.body.prefix.trim().toUpperCase() : '';
    if (!/^[0-9A-F]{5}$/.test(rawPrefix)) {
      res.status(400).json({ error: 'Invalid SHA-1 prefix. Send exactly 5 hexadecimal characters only.' });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const upstream = await fetch(`https://api.pwnedpasswords.com/range/${rawPrefix}`, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Add-Padding': 'true',
          'User-Agent': 'CyberVerse-Security-Suite/1.0',
          Accept: 'text/plain',
        },
      });
      if (!upstream.ok) {
        res.status(502).json({ error: `Breach database responded with HTTP ${upstream.status}.` });
        return;
      }
      const text = await upstream.text();
      // Keep only valid SUFFIX:COUNT lines, capped safely
      const suffixes = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => /^[0-9A-F]{35}:\d+$/.test(line))
        .slice(0, 2000);
      res.json({ prefix: rawPrefix, suffixes });
    } catch {
      res.status(502).json({ error: 'Unable to reach Have I Been Pwned range API right now.' });
    } finally {
      clearTimeout(timer);
    }
  });

  // Real read-only host OS telemetry (zero shell execution, works on Windows, Linux, and macOS)
  const sysRateBuckets = new Map<string, number[]>();
  const isGenericRateLimited = (buckets: Map<string, number[]>, ipKey: string, limit: number): boolean => {
    const now = Date.now();
    const prev = buckets.get(ipKey) ?? [];
    const active = prev.filter((ts) => now - ts < RATE_WINDOW_MS);
    if (active.length >= limit) {
      buckets.set(ipKey, active);
      return true;
    }
    active.push(now);
    buckets.set(ipKey, active);
    return false;
  };

  app.get('/api/system/live', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isGenericRateLimited(sysRateBuckets, clientIp, 60)) {
      res.status(429).json({ error: 'Too many telemetry requests. Please wait a moment.' });
      return;
    }

    const totalMemBytes = os.totalmem();
    const freeMemBytes = os.freemem();
    const usedMemBytes = Math.max(0, totalMemBytes - freeMemBytes);
    const usedMemPct = totalMemBytes > 0 ? Math.round((usedMemBytes / totalMemBytes) * 100) : 0;
    const cpus = os.cpus();
    const [load1 = 0, load5 = 0, load15 = 0] = os.loadavg();

    const rawIfaces = os.networkInterfaces();
    const interfaces: LiveSystemInterface[] = [];
    for (const [name, addrs] of Object.entries(rawIfaces)) {
      if (!addrs) continue;
      for (const addr of addrs) {
        if (addr.family !== 'IPv4' && addr.family !== 'IPv6') continue;
        interfaces.push({
          name: name.slice(0, 48),
          family: addr.family,
          address: addr.address,
          netmask: addr.netmask,
          mac: addr.mac,
          internal: Boolean(addr.internal),
        });
      }
    }

    const payload: LiveSystemTelemetry = {
      hostname: os.hostname(),
      platform: os.platform(),
      osType: os.type(),
      osRelease: os.release(),
      arch: os.arch(),
      nodeVersion: process.version,
      uptimeSeconds: os.uptime(),
      cpuModel: cpus[0]?.model?.trim() || 'Unknown CPU',
      cpuCount: cpus.length || 1,
      loadAvg1m: Number(load1.toFixed(2)),
      loadAvg5m: Number(load5.toFixed(2)),
      loadAvg15m: Number(load15.toFixed(2)),
      totalMemBytes,
      freeMemBytes,
      usedMemBytes,
      usedMemPct,
      interfaces: interfaces.slice(0, 24),
      sampledAt: new Date().toISOString(),
    };

    res.json(payload);
  });

  // Real public IP GeoIP, ASN/ISP, and Reverse DNS PTR lookup (strictly blocks private/loopback/reserved IPs)
  const geoRateBuckets = new Map<string, number[]>();
  app.post('/api/geoip-lookup', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isGenericRateLimited(geoRateBuckets, clientIp, 20)) {
      res.status(429).json({ error: 'Too many IP lookups. Please wait a minute and try again.' });
      return;
    }

    const rawIp = typeof req.body?.ip === 'string' ? req.body.ip : '';
    const check = validatePublicIp(rawIp);
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const [reverseRes, geoRes] = await Promise.all([
        dns.reverse(check.ip).catch(() => [] as string[]),
        fetch(`https://ipwho.is/${encodeURIComponent(check.ip)}`, {
          method: 'GET',
          signal: controller.signal,
          headers: {
            'User-Agent': 'CyberVerse-Security-Suite/1.0',
            Accept: 'application/json',
          },
        }),
      ]);

      if (!geoRes.ok) {
        res.status(502).json({ error: `GeoIP provider returned HTTP ${geoRes.status}.` });
        return;
      }

      const data = (await geoRes.json()) as Record<string, unknown>;
      if (data.success === false) {
        const msg = typeof data.message === 'string' ? data.message : 'IP lookup failed.';
        res.status(422).json({ error: msg });
        return;
      }

      const conn = (data.connection && typeof data.connection === 'object'
        ? data.connection
        : {}) as Record<string, unknown>;
      const tz = (data.timezone && typeof data.timezone === 'object'
        ? data.timezone
        : {}) as Record<string, unknown>;

      const payload: LiveGeoIpResult = {
        ip: check.ip,
        reverseDns: reverseRes[0] ? String(reverseRes[0]).slice(0, 180) : null,
        country: typeof data.country === 'string' ? data.country.slice(0, 80) : 'Unknown',
        countryCode: typeof data.country_code === 'string' ? data.country_code.slice(0, 8) : '',
        region: typeof data.region === 'string' ? data.region.slice(0, 80) : '',
        city: typeof data.city === 'string' ? data.city.slice(0, 80) : 'Unknown',
        latitude: typeof data.latitude === 'number' && Number.isFinite(data.latitude) ? data.latitude : null,
        longitude: typeof data.longitude === 'number' && Number.isFinite(data.longitude) ? data.longitude : null,
        timezone: typeof tz.id === 'string' ? tz.id.slice(0, 64) : '',
        asn: typeof conn.asn === 'number' || typeof conn.asn === 'string' ? `AS${conn.asn}` : 'Unknown',
        org: typeof conn.org === 'string' ? conn.org.slice(0, 120) : '',
        isp: typeof conn.isp === 'string' ? conn.isp.slice(0, 120) : 'Unknown ISP',
        source: 'ipwho.is + DNS PTR',
        checkedAt: new Date().toISOString(),
      };

      res.json(payload);
    } catch {
      res.status(502).json({ error: 'Unable to reach GeoIP intelligence provider right now.' });
    } finally {
      clearTimeout(timer);
    }
  });

  // Real live CVE/advisory lookup against Google OSV.dev API
  const cveRateBuckets = new Map<string, number[]>();
  app.post('/api/cve-lookup', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isGenericRateLimited(cveRateBuckets, clientIp, 20)) {
      res.status(429).json({ error: 'Too many CVE lookups. Please wait a minute and try again.' });
      return;
    }

    const rawEco = typeof req.body?.ecosystem === 'string' ? req.body.ecosystem : 'npm';
    const rawName = typeof req.body?.packageName === 'string' ? req.body.packageName : '';
    const rawVersion = typeof req.body?.version === 'string' ? req.body.version : '';

    const check = validateOsvQuery(rawEco, rawName, rawVersion);
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const upstream = await fetch('https://api.osv.dev/v1/query', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'CyberVerse-Security-Suite/1.0',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          package: {
            ecosystem: check.ecosystem,
            name: check.name,
          },
          version: check.version,
        }),
      });

      if (!upstream.ok) {
        res.status(502).json({ error: `OSV.dev advisory API returned HTTP ${upstream.status}.` });
        return;
      }

      const json = (await upstream.json()) as { vulns?: unknown[] };
      const vulns = normalizeOsvVulnerabilities(json.vulns);

      const payload: LiveCveLookupResult = {
        ecosystem: check.ecosystem,
        packageName: check.name,
        version: check.version,
        totalFound: vulns.length,
        vulnerabilities: vulns,
        source: 'OSV.dev',
        checkedAt: new Date().toISOString(),
      };

      res.json(payload);
    } catch {
      res.status(502).json({ error: 'Unable to reach OSV.dev advisory database right now.' });
    } finally {
      clearTimeout(timer);
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const HOST = process.env.HOST?.trim() || '0.0.0.0';
  app.listen(PORT, HOST, () => {
    console.log(`CyberVerse server listening on http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CyberVerse server:', err);
  process.exit(1);
});
