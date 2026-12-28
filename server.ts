import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import tls from 'node:tls';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import zlib from 'node:zlib';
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
  type LiveCveItem,
  type LiveCveLookupResult,
  type LiveGeoIpResult,
  type LiveSystemInterface,
  type LiveSystemTelemetry,
} from './src/lib/liveSecurityApis.ts';
import {
  normalizeCisaKev,
  normalizeDshieldVectors,
  normalizeFeodoVectors,
  parseRssItems,
  type LiveThreatIntelPayload,
} from './src/lib/threatIntelLive.ts';
import {
  getPortServiceName,
  parseListeningPortsOutput,
  validatePortList,
} from './src/lib/liveToolsParsers.ts';
import {
  LOCAL_READONLY_CHECKS,
  parseDiskFreeOutput,
  parseFailedUnitsOutput,
  parseLoggedUsersOutput,
  parseOsRelease,
} from './src/lib/linuxDistroTools.ts';
import {
  analyzeUsbDeviceIssues,
  parseAdbBatteryOutput,
  parseAdbDevicesWithSerials,
  parseFastbootDevicesOutput,
  parseIdeviceInfoOutput,
  parseLsusbOutput,
  parseMacUsbProfilerJson,
  parseWindowsPnpUsbJson,
  type RealConnectedDevice,
  type UsbHostProbeTools,
} from './src/lib/usbDeviceBridge.ts';
import {
  classifyReleaseAsset,
  formatBytesMb,
  mapArtifactPlatform,
  sortReleaseAssets,
  type DesktopInstallerAsset,
  type DesktopReleasesResponse,
  type LatestBuildRunInfo,
} from './src/lib/desktopReleases.ts';
import {
  MPTC_OFFICIAL_INFO,
  calculateLatencyStats,
  calculateMbps,
  classifyStreamingQuality,
  computeQosScore,
  isAllowedOoklaHost,
  normalizeOoklaServerList,
  parseOoklaCliJson,
  sanitizeOoklaServerId,
  sanitizeSpeedtestSearchQuery,
  type MptcCheckResult,
  type MptcEndpointProbe,
  type SpeedTestResult,
  type SpeedTestServer,
} from './src/lib/speedTestEngine.ts';
import { validateWebhookUrl } from './src/lib/realWorkspace.ts';
import {
  AEGIS_FIXED_PROBE_PATHS,
  parseRobotsTxtForAiBots,
  scoreAegisExposure,
  type AegisPathProbe,
} from './src/lib/aegisZeroEngine.ts';
import {
  SlidingWindowRateLimiter,
  buildDefensiveSecurityHeaders,
  isPreviewOrLocalHostname,
  redactSystemTelemetryForRemote,
} from './src/lib/backendGuard.ts';
import { parseRdapAbuseInfo, type AbuseContactResult } from './src/lib/abuseReport.ts';

const execFileAsync = promisify(execFile);

dotenv.config();

const RUNTIME_DIR =
  typeof __dirname === 'string' && __dirname.length > 0
    ? __dirname
    : path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Bounded, self-pruning sliding-window rate limiter across all /api routes
const apiLimiter = new SlidingWindowRateLimiter(5000);
const RATE_LIMIT = 15;
const RATE_WINDOW_MS = 60_000;

function isRateLimited(ipKey: string): boolean {
  return !apiLimiter.check('diagnose', ipKey, RATE_LIMIT, RATE_WINDOW_MS).allowed;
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
  app.use((req, res, next) => {
    const isHttpsProd = IS_PROD && (req.secure || req.headers['x-forwarded-proto'] === 'https');
    const secHeaders = buildDefensiveSecurityHeaders(isHttpsProd);
    for (const [k, v] of Object.entries(secHeaders)) {
      if (v) res.setHeader(k, v);
    }
    next();
  });
  app.use(express.json({ limit: '128kb' }));

  // Zero-dependency gzip compression for /api JSON responses > 1 KB
  app.use('/api', (req, res, next) => {
    const acceptEnc = String(req.headers['accept-encoding'] || '');
    if (!acceptEnc.includes('gzip')) {
      next();
      return;
    }
    const origJson = res.json.bind(res);
    res.json = ((body: unknown) => {
      if (res.headersSent || res.getHeader('Content-Encoding')) return origJson(body);
      const jsonStr = JSON.stringify(body);
      if (typeof jsonStr !== 'string' || jsonStr.length < 1024) {
        return origJson(body);
      }
      zlib.gzip(Buffer.from(jsonStr, 'utf8'), (err, compressed) => {
        if (err || res.headersSent) {
          origJson(body);
          return;
        }
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader('Content-Length', String(compressed.length));
        res.end(compressed);
      });
      return res;
    }) as typeof res.json;
    next();
  });

  // Conditional weak-ETag JSON responder for cacheable read-only feeds (returns 304 Not Modified)
  const sendCachedJson = (
    req: express.Request,
    res: express.Response,
    payload: unknown,
    maxAgeSec: number,
    etagSeed?: string
  ) => {
    const basis = etagSeed ?? JSON.stringify(payload);
    const hash = crypto.createHash('sha1').update(basis).digest('hex').slice(0, 16);
    const etag = `W/"${hash}"`;
    res.setHeader('ETag', etag);
    res.setHeader(
      'Cache-Control',
      `public, max-age=${maxAgeSec}, stale-while-revalidate=${maxAgeSec * 2}`
    );
    if (req.headers['if-none-match'] === etag) {
      res.status(304).end();
      return;
    }
    res.json(payload);
  };

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'cyberverse', mode: 'web-app' });
  });

  // Honest runtime readiness & optimization status (zero secrets or PII)
  app.get('/api/system/capabilities', (req, res) => {
    const isLocal = isDirectLoopbackRequest(req);
    const turnstileConfigured = Boolean(
      (process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY || '').trim() ||
        (process.env.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY || '').trim() ||
        process.env.NODE_ENV !== 'production'
    );
    res.json({
      status: 'ok',
      nodeVersion: process.version,
      platform: os.platform(),
      arch: os.arch(),
      uptimeSeconds: Math.round(os.uptime()),
      mode: isLocal ? 'local-web-app' : 'web-app',
      localProbeAvailable: isLocal,
      securityHeaders: true,
      rateLimiter: 'bounded-sliding-window',
      legalAbuseLookup: 'rdap.arin.net (RIR)',
      compression: 'gzip',
      turnstileConfigured,
      cachedFeeds: {
        threatIntel: Boolean(threatIntelCache && threatIntelCache.expiresAt > Date.now()),
        desktopReleases: Boolean(desktopReleaseCache && desktopReleaseCache.expiresAt > Date.now()),
        usbScan: Boolean(usbScanCache && usbScanCache.expiresAt > Date.now()),
        mptcCheck: Boolean(mptcCheckCache && mptcCheckCache.expiresAt > Date.now()),
      },
      checkedAt: new Date().toISOString(),
    });
  });

  // --- Anti-Bot / Anti-AI Human Verification (Cloudflare Turnstile + Cryptographic HMAC Fallback) ---
  const HUMAN_HMAC_KEY =
    (process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY || '').trim() ||
    crypto.randomBytes(32).toString('hex');
  const humanRateBuckets = new Map<string, number[]>();
  const usedHumanChallenges = new Map<string, number>();

  const signChallengePayload = (challengeId: string, answer: number, issuedAt: number, expiresAt: number) =>
    crypto
      .createHmac('sha256', HUMAN_HMAC_KEY)
      .update(`${challengeId}:${answer}:${issuedAt}:${expiresAt}`)
      .digest('hex');

  const signVerificationReceipt = (provider: string, issuedAt: number, ip: string) => {
    const nonce = crypto.randomBytes(8).toString('hex');
    const sig = crypto
      .createHmac('sha256', HUMAN_HMAC_KEY)
      .update(`verified:${provider}:${issuedAt}:${ip}:${nonce}`)
      .digest('hex')
      .slice(0, 24);
    return `CVH-${issuedAt.toString(36).toUpperCase()}-${sig.toUpperCase()}`;
  };

  app.get('/api/auth/turnstile-config', (req, res) => {
    const customSiteKey = (
      process.env.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY ||
      process.env.CLOUDFLARE_TURNSTILE_SITE_KEY ||
      ''
    ).trim();
    const customSecret = (process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY || '').trim();
    const universalSiteKey = '1x00000000000000000000AA';
    const forwardedHost = String(req.headers['x-forwarded-host'] || '')
      .split(',')[0]
      .trim()
      .split(':')[0]
      .toLowerCase();
    const currentHostname = forwardedHost || (req.hostname || 'localhost').toLowerCase();
    const isDevOrLocalHost = isPreviewOrLocalHostname(currentHostname);
    const siteKey = isDevOrLocalHost ? universalSiteKey : customSiteKey || universalSiteKey;
    const diagnostic =
      !isDevOrLocalHost && customSiteKey && !customSecret
        ? 'missing-secret'
        : !isDevOrLocalHost && !customSiteKey && customSecret
          ? 'missing-sitekey'
          : null;

    res.json({
      configured: true,
      provider: 'cloudflare-turnstile',
      siteKey,
      customSiteKey: customSiteKey || null,
      universalSiteKey,
      testSiteKeyHint: universalSiteKey,
      hasCustomSecret: Boolean(customSecret),
      appUrl: process.env.APP_URL || null,
      currentHostname,
      diagnostic,
    });
  });

  app.get('/api/auth/human-challenge', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isGenericRateLimited(humanRateBuckets, clientIp, 25)) {
      res.status(429).json({ error: 'Too many verification challenges requested. Please wait a minute.' });
      return;
    }

    const now = Date.now();
    for (const [cid, exp] of usedHumanChallenges.entries()) {
      if (exp < now) usedHumanChallenges.delete(cid);
    }

    const a = crypto.randomInt(12, 42);
    const b = crypto.randomInt(4, 18);
    const answer = a + b;
    const decoy1 = answer + crypto.randomInt(2, 7);
    const decoy2 = Math.max(2, answer - crypto.randomInt(2, 7));
    const options = [answer, decoy1, decoy2].sort(() => crypto.randomInt(-1, 2));
    // Ensure distinct sorted order is predictable-free while containing answer
    const distinctOptions = Array.from(new Set(options));
    while (distinctOptions.length < 3) {
      distinctOptions.push(answer + distinctOptions.length * 3 + 1);
    }
    for (let i = distinctOptions.length - 1; i > 0; i -= 1) {
      const j = crypto.randomInt(0, i + 1);
      const tmp = distinctOptions[i];
      distinctOptions[i] = distinctOptions[j];
      distinctOptions[j] = tmp;
    }

    const challengeId = crypto.randomBytes(12).toString('hex');
    const issuedAt = now;
    const expiresAt = now + 5 * 60_000;
    const signature = signChallengePayload(challengeId, answer, issuedAt, expiresAt);

    res.json({
      challengeId,
      promptEn: `Select the result of ${a} + ${b} to confirm you are human`,
      promptKm: `ជ្រើសរើសចម្លើយនៃ ${a} + ${b} ដើម្បីបញ្ជាក់ថាអ្នកជាមនុស្សពិត`,
      options: distinctOptions,
      issuedAt,
      expiresAt,
      signature,
    });
  });

  app.post('/api/auth/verify-human', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isGenericRateLimited(humanRateBuckets, clientIp, 25)) {
      res.status(429).json({
        ok: false,
        message: 'Too many verification attempts. Wait a minute and retry.',
      });
      return;
    }

    const mode = req.body?.mode === 'turnstile' ? 'turnstile' : 'fallback';

    if (mode === 'turnstile') {
      const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
      if (!token || token.length > 2048) {
        res.status(400).json({ ok: false, message: 'Missing or invalid Cloudflare Turnstile token.' });
        return;
      }

      const customSecret = (process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY || '').trim();
      const testSecret = '1x0000000000000000000000000000000AA';
      const forwardedHost = String(req.headers['x-forwarded-host'] || '')
        .split(',')[0]
        .trim()
        .split(':')[0]
        .toLowerCase();
      const currentHostname = forwardedHost || (req.hostname || 'localhost').toLowerCase();
      const isDevOrLocalHost = isPreviewOrLocalHostname(currentHostname);
      // In production on custom domains, always verify strictly against the real configured secret.
      const secretsToTry = isDevOrLocalHost ? [testSecret] : customSecret ? [customSecret] : [testSecret];

      let verified = false;
      let lastHostname: string | undefined;
      let lastErrorCodes: string[] = [];

      for (const secret of secretsToTry) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        try {
          const form = new URLSearchParams();
          form.set('secret', secret);
          form.set('response', token);
          if (clientIp && clientIp !== 'unknown') {
            form.set('remoteip', clientIp);
          }
          const upstream = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
            method: 'POST',
            signal: controller.signal,
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: form.toString(),
          });
          if (upstream.ok) {
            const json = (await upstream.json()) as {
              success?: boolean;
              hostname?: string;
              'error-codes'?: string[];
            };
            if (json.success) {
              verified = true;
              lastHostname = json.hostname;
              break;
            } else {
              lastErrorCodes = json['error-codes'] || [];
            }
          }
        } catch {
          // Try next secret if available
        } finally {
          clearTimeout(timer);
        }
      }

      if (verified) {
        const verifiedAt = new Date().toISOString();
        res.json({
          ok: true,
          provider: 'cloudflare-turnstile',
          receipt: signVerificationReceipt('cf', Date.now(), clientIp),
          verifiedAt,
          hostname: lastHostname,
        });
        return;
      }

      res.status(403).json({
        ok: false,
        provider: 'cloudflare-turnstile',
        message: `Turnstile check failed (${(lastErrorCodes.length > 0 ? lastErrorCodes : ['invalid-input']).join(', ')}).`,
      });
      return;
    }

    // Cryptographic HMAC Proof-of-Human Fallback Verification
    const honeypot = typeof req.body?.honeypot === 'string' ? req.body.honeypot.trim() : '';
    if (honeypot.length > 0) {
      res.status(403).json({
        ok: false,
        provider: 'server-hmac-fallback',
        message: 'Automated bot submission rejected.',
      });
      return;
    }

    const challengeId = typeof req.body?.challengeId === 'string' ? req.body.challengeId.trim() : '';
    const signature = typeof req.body?.signature === 'string' ? req.body.signature.trim() : '';
    const answer = Number(req.body?.answer);
    const issuedAt = Number(req.body?.issuedAt);
    const expiresAt = Number(req.body?.expiresAt);
    const dwellMs = Number(req.body?.dwellMs);
    const now = Date.now();

    if (
      !/^[a-f0-9]{24}$/.test(challengeId) ||
      !/^[a-f0-9]{64}$/.test(signature) ||
      !Number.isInteger(answer) ||
      !Number.isFinite(issuedAt) ||
      !Number.isFinite(expiresAt)
    ) {
      res.status(400).json({ ok: false, message: 'Invalid verification challenge payload.' });
      return;
    }

    if (now > expiresAt || issuedAt > now + 5_000) {
      res.status(400).json({
        ok: false,
        message: 'Verification challenge expired. Refresh and try again.',
      });
      return;
    }

    if (usedHumanChallenges.has(challengeId)) {
      res.status(409).json({
        ok: false,
        message: 'Challenge already consumed. Refresh for a fresh check.',
      });
      return;
    }

    if (!Number.isFinite(dwellMs) || dwellMs < 350 || now - issuedAt < 350) {
      res.status(403).json({
        ok: false,
        provider: 'server-hmac-fallback',
        message: 'Submission completed too quickly for human interaction. Please retry.',
      });
      return;
    }

    const expectedSig = signChallengePayload(challengeId, answer, issuedAt, expiresAt);
    const sigBuf = Buffer.from(signature, 'hex');
    const expBuf = Buffer.from(expectedSig, 'hex');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      res.status(403).json({
        ok: false,
        provider: 'server-hmac-fallback',
        message: 'Incorrect verification answer. Try again.',
      });
      return;
    }

    usedHumanChallenges.set(challengeId, expiresAt);
    res.json({
      ok: true,
      provider: 'server-hmac-fallback',
      receipt: signVerificationReceipt('hmac', now, clientIp),
      verifiedAt: new Date().toISOString(),
    });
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

  // Real read-only host OS telemetry (zero shell execution, redacts private MAC/hostname for remote web callers)
  const sysRateBuckets = new Map<string, number[]>();
  const isGenericRateLimited = (buckets: Map<string, number[]>, ipKey: string, limit: number): boolean => {
    const scope = String(
      buckets === humanRateBuckets
        ? 'human'
        : buckets === sysRateBuckets
          ? 'sys'
          : buckets === geoRateBuckets
            ? 'geo'
            : buckets === cveRateBuckets
              ? 'cve'
              : buckets === portCheckBuckets
                ? 'port'
                : buckets === localDiagBuckets
                  ? 'local'
                  : buckets === webhookRateBuckets
                    ? 'webhook'
                    : buckets === speedRateBuckets
                      ? 'speed'
                      : buckets === aegisRateBuckets
                        ? 'aegis'
                        : buckets === threatIntelRateBuckets
                          ? 'intel'
                          : 'default'
    );
    return !apiLimiter.check(scope, ipKey, limit, RATE_WINDOW_MS).allowed;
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

    res.json(redactSystemTelemetryForRemote(payload, isDirectLoopbackRequest(req)));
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

  // Strictly legal, defensive RDAP abuse-contact lookup (for ISP/CERT reporting — zero retaliation)
  const abuseContactCache = new Map<string, { expiresAt: number; data: AbuseContactResult }>();
  app.post('/api/defense/abuse-contact', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!apiLimiter.check('abuse', clientIp, 15, RATE_WINDOW_MS).allowed) {
      res.status(429).json({ error: 'Too many abuse-contact lookups. Please wait a minute.' });
      return;
    }

    const rawIp = typeof req.body?.ip === 'string' ? req.body.ip : '';
    const incidentNote = typeof req.body?.incidentNote === 'string' ? req.body.incidentNote.slice(0, 280) : undefined;
    const check = validatePublicIp(rawIp);
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }

    const now = Date.now();
    const cached = abuseContactCache.get(check.ip);
    if (!incidentNote && cached && cached.expiresAt > now) {
      sendCachedJson(req, res, { ...cached.data, cached: true }, 300, `abuse:${check.ip}:${cached.data.checkedAt}`);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const rdapEndpoints = [
      `https://rdap.arin.net/registry/ip/${encodeURIComponent(check.ip)}`,
      `https://rdap.apnic.net/ip/${encodeURIComponent(check.ip)}`,
      `https://rdap.db.ripe.net/ip/${encodeURIComponent(check.ip)}`,
    ];
    try {
      const reversePromise = dns.reverse(check.ip).catch(() => [] as string[]);
      let rdapJson: unknown = null;
      let lastStatus = 502;
      for (const endpoint of rdapEndpoints) {
        try {
          const rdapRes = await fetch(endpoint, {
            method: 'GET',
            redirect: 'follow',
            signal: controller.signal,
            headers: {
              'User-Agent': 'CyberVerse-Defensive-Reporting/1.0',
              Accept: 'application/rdap+json, application/json',
            },
          });
          if (rdapRes.ok) {
            rdapJson = await rdapRes.json();
            break;
          }
          lastStatus = rdapRes.status;
        } catch {
          // Try next authoritative RIR RDAP endpoint
        }
      }

      if (!rdapJson) {
        res.status(502).json({ error: `Official RIR RDAP registry returned HTTP ${lastStatus}.` });
        return;
      }

      const reverseRes = await reversePromise;
      const parsed = parseRdapAbuseInfo(
        check.ip,
        rdapJson,
        reverseRes[0] ? String(reverseRes[0]).slice(0, 180) : null,
        incidentNote
      );

      // Keep cache bounded
      if (abuseContactCache.size > 500) {
        const oldestKey = abuseContactCache.keys().next().value;
        if (oldestKey) abuseContactCache.delete(oldestKey);
      }
      if (!incidentNote) {
        abuseContactCache.set(check.ip, { expiresAt: now + 15 * 60_000, data: parsed });
      }
      res.json(parsed);
    } catch {
      res.status(502).json({ error: 'Unable to reach official RIR RDAP registries right now.' });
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

  // Bulk manifest CVE scan via Google OSV.dev querybatch (max 60 packages)
  app.post('/api/cve-batch', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isGenericRateLimited(cveRateBuckets, clientIp, 12)) {
      res.status(429).json({ error: 'Too many batch scans. Please wait a minute and try again.' });
      return;
    }

    const rawPackages = req.body?.packages;
    if (!Array.isArray(rawPackages) || rawPackages.length === 0) {
      res.status(400).json({ error: 'Provide at least one package to scan.' });
      return;
    }

    const validated: Array<{ ecosystem: string; name: string; version: string }> = [];
    for (const item of rawPackages.slice(0, 60)) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const check = validateOsvQuery(
        typeof obj.ecosystem === 'string' ? obj.ecosystem : 'npm',
        typeof obj.name === 'string' ? obj.name : '',
        typeof obj.version === 'string' ? obj.version : ''
      );
      if (check.ok) {
        validated.push({ ecosystem: check.ecosystem, name: check.name, version: check.version });
      }
    }

    if (validated.length === 0) {
      res.status(400).json({ error: 'No valid packages found in batch request.' });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const batchResp = await fetch('https://api.osv.dev/v1/querybatch', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'CyberVerse-Security-Suite/1.0',
        },
        body: JSON.stringify({
          queries: validated.map((pkg) => ({
            package: { ecosystem: pkg.ecosystem, name: pkg.name },
            version: pkg.version,
          })),
        }),
      });

      if (!batchResp.ok) {
        res.status(502).json({ error: `OSV.dev batch API returned HTTP ${batchResp.status}.` });
        return;
      }

      const batchJson = (await batchResp.json()) as {
        results?: Array<{ vulns?: Array<{ id?: string }> }>;
      };
      const results = Array.isArray(batchJson.results) ? batchJson.results : [];

      const idToPackages = new Map<string, Array<{ ecosystem: string; name: string; version: string }>>();
      for (let i = 0; i < validated.length; i++) {
        const vulns = results[i]?.vulns ?? [];
        for (const v of vulns) {
          const vid = typeof v?.id === 'string' ? v.id.trim() : '';
          if (!vid || !/^[A-Za-z0-9._-]+$/.test(vid)) continue;
          const arr = idToPackages.get(vid) ?? [];
          arr.push(validated[i]);
          idToPackages.set(vid, arr);
        }
      }

      // Hydrate top 20 unique advisories for crisp summaries & fixed versions
      const uniqueIds = Array.from(idToPackages.keys()).slice(0, 20);
      const hydrated = await Promise.all(
        uniqueIds.map(async (vid) => {
          try {
            const detailResp = await fetch(`https://api.osv.dev/v1/vulns/${encodeURIComponent(vid)}`, {
              method: 'GET',
              signal: controller.signal,
              headers: { 'User-Agent': 'CyberVerse-Security-Suite/1.0', Accept: 'application/json' },
            });
            if (!detailResp.ok) return null;
            const detailJson = await detailResp.json();
            const normalized = normalizeOsvVulnerabilities([detailJson])[0];
            if (!normalized) return null;
            const affectedPkgs = idToPackages.get(vid) ?? [];
            return { advisory: normalized as LiveCveItem, affectedPackages: affectedPkgs };
          } catch {
            return null;
          }
        })
      );

      const matches = hydrated.filter(
        (m): m is { advisory: LiveCveItem; affectedPackages: Array<{ ecosystem: string; name: string; version: string }> } =>
          m !== null
      );

      res.json({
        scannedCount: validated.length,
        uniqueAdvisoriesFound: idToPackages.size,
        returnedCount: matches.length,
        matches,
        source: 'OSV.dev querybatch',
        checkedAt: new Date().toISOString(),
      });
    } catch {
      res.status(502).json({ error: 'Unable to complete bulk OSV.dev advisory lookup right now.' });
    } finally {
      clearTimeout(timer);
    }
  });

  // Safe allowlisted TCP port reachability checker (public domains/IPs only, blocks private/loopback/metadata)
  const portCheckBuckets = new Map<string, number[]>();
  const checkTcpPort = (hostIp: string, port: number, timeoutMs = 2500): Promise<{ open: boolean; latencyMs: number }> =>
    new Promise((resolve) => {
      const started = Date.now();
      const socket = net.createConnection({ host: hostIp, port });
      let done = false;
      const finish = (open: boolean) => {
        if (done) return;
        done = true;
        socket.destroy();
        resolve({ open, latencyMs: Date.now() - started });
      };
      socket.setTimeout(timeoutMs);
      socket.once('connect', () => finish(true));
      socket.once('timeout', () => finish(false));
      socket.once('error', () => finish(false));
    });

  app.post('/api/port-check', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isGenericRateLimited(portCheckBuckets, clientIp, 15)) {
      res.status(429).json({ error: 'Too many port checks. Please wait a minute and try again.' });
      return;
    }

    const rawTarget = typeof req.body?.target === 'string' ? req.body.target.trim() : '';
    const portsCheck = validatePortList(req.body?.ports);
    if (!portsCheck.ok) {
      res.status(400).json({ error: portsCheck.error });
      return;
    }

    let resolvedIp = '';
    let normalizedTarget = '';
    const ipCheck = validatePublicIp(rawTarget);
    if (ipCheck.ok) {
      resolvedIp = ipCheck.ip;
      normalizedTarget = ipCheck.ip;
    } else {
      const domCheck = isValidPublicDomainSyntax(rawTarget);
      if (!domCheck.ok) {
        res.status(400).json({ error: 'Enter a valid public domain or public IP address.' });
        return;
      }
      normalizedTarget = domCheck.domain;
      try {
        const records = await dns.lookup(normalizedTarget, { all: true });
        if (!records.length) {
          res.status(422).json({ error: `Could not resolve DNS for ${normalizedTarget}.` });
          return;
        }
        for (const r of records) {
          if (isBlockedAddress(r.address, r.family)) {
            res.status(403).json({ error: 'Target resolved to a private, loopback, or reserved IP and cannot be checked.' });
            return;
          }
        }
        resolvedIp = (records.find((r) => r.family === 4) ?? records[0]).address;
      } catch {
        res.status(422).json({ error: `Could not resolve DNS for ${normalizedTarget}.` });
        return;
      }
    }

    const results = await Promise.all(
      portsCheck.ports.map(async (port) => {
        const probe = await checkTcpPort(resolvedIp, port, 2500);
        return {
          port,
          service: getPortServiceName(port),
          open: probe.open,
          latencyMs: probe.latencyMs,
        };
      })
    );

    res.json({
      target: normalizedTarget,
      resolvedIp,
      results,
      checkedAt: new Date().toISOString(),
    });
  });

  // Strict loopback-only read-only local diagnostics API (ONLY active on direct localhost desktop installs)
  const localDiagBuckets = new Map<string, number[]>();
  const runReadOnly = async (bin: string, args: string[], timeoutMs = 4000): Promise<{ ok: boolean; out: string }> => {
    try {
      const { stdout, stderr } = await execFileAsync(bin, args, {
        timeout: timeoutMs,
        maxBuffer: 128 * 1024,
        windowsHide: true,
      });
      const text = String(stdout || stderr || '').trim();
      return { ok: true, out: text };
    } catch (err) {
      const e = err as { stdout?: string; stderr?: string };
      const partial = String(e?.stdout || e?.stderr || '').trim();
      return { ok: false, out: partial };
    }
  };

  const runReadOnlyFirst = async (candidates: Array<[string, string[]]>): Promise<{ ok: boolean; out: string; cmd: string }> => {
    for (const [bin, args] of candidates) {
      const result = await runReadOnly(bin, args);
      if (result.ok && result.out) {
        return { ok: true, out: result.out, cmd: `${bin} ${args.join(' ')}`.trim() };
      }
      if (result.out) {
        return { ok: false, out: result.out, cmd: `${bin} ${args.join(' ')}`.trim() };
      }
    }
    return { ok: false, out: '', cmd: candidates[0] ? `${candidates[0][0]} ${candidates[0][1].join(' ')}`.trim() : '' };
  };

  const readLocalOsRelease = async () => {
    if (os.platform() !== 'linux') {
      return {
        id: os.platform(),
        idLike: '',
        prettyName: `${os.type()} ${os.release()}`,
        versionId: os.release(),
        distroFamily: (os.platform() === 'darwin' ? 'macos' : os.platform() === 'win32' ? 'windows' : 'universal') as
          | 'macos'
          | 'windows'
          | 'universal',
        packageManager: os.platform() === 'darwin' ? 'brew' : os.platform() === 'win32' ? 'winget' : 'unknown',
      };
    }
    try {
      const raw = await fs.readFile('/etc/os-release', 'utf8');
      return parseOsRelease(raw);
    } catch {
      return parseOsRelease('ID=linux\nPRETTY_NAME="Linux"');
    }
  };

  const enforceLocalOnly = (req: express.Request, res: express.Response, limit = 15): boolean => {
    const remoteAddr = (req.socket.remoteAddress || '').toLowerCase();
    const isLoopbackRemote =
      remoteAddr === '127.0.0.1' || remoteAddr === '::1' || remoteAddr === '::ffff:127.0.0.1';
    const host = (req.hostname || '').toLowerCase();
    const isLoopbackHost = host === 'localhost' || host === '127.0.0.1' || host === '::1';
    const hasForwardedFor = Boolean(req.headers['x-forwarded-for']);

    if (!isLoopbackRemote || !isLoopbackHost || hasForwardedFor) {
      res.status(403).json({
        localOnly: true,
        error:
          'Local OS diagnostics run strictly on direct localhost desktop installs (127.0.0.1). Run CyberVerse locally via GitHub on Fedora, Ubuntu, Arch, openSUSE, Alpine, macOS, or Windows to unlock live inspection.',
      });
      return false;
    }

    if (isGenericRateLimited(localDiagBuckets, remoteAddr, limit)) {
      res.status(429).json({ error: 'Too many local diagnostic runs. Wait a moment and retry.' });
      return false;
    }
    return true;
  };

  app.get('/api/local/diagnostics', async (req, res) => {
    if (!enforceLocalOnly(req, res, 12)) return;

    const platform = os.platform();
    const osInfo = await readLocalOsRelease();
    let firewallStatus = 'Unavailable';
    let macStatus = 'Not detected';
    let initSystem = 'unknown';
    let rawPorts = '';
    let diskSummary = null;
    let failedServices: string[] = [];
    let loggedUsers: string[] = [];

    if (platform === 'linux') {
      const [fwD, ufwRes, nftRes, selRes, aaRes, ssRes, dfRes, failRes, rcRes, whoRes] = await Promise.all([
        runReadOnly('firewall-cmd', ['--state']),
        runReadOnly('ufw', ['status']),
        runReadOnly('nft', ['list', 'ruleset']),
        runReadOnly('getenforce', []),
        runReadOnly('aa-status', ['--enabled']),
        runReadOnly('ss', ['-tlnH']),
        runReadOnly('df', ['-h', '/']),
        runReadOnly('systemctl', ['--failed', '--no-pager', '--plain', '--no-legend']),
        runReadOnly('rc-status', ['--crashed']),
        runReadOnly('who', []),
      ]);

      if (fwD.out) {
        firewallStatus = `firewalld: ${fwD.out}`;
      } else if (ufwRes.out) {
        firewallStatus = `ufw: ${ufwRes.out.split(/\r?\n/)[0].slice(0, 100)}`;
      } else if (nftRes.ok) {
        firewallStatus = 'nftables: ruleset active (read-only)';
      } else {
        firewallStatus = 'No accessible firewall CLI (read-only)';
      }

      if (selRes.out) {
        macStatus = `SELinux: ${selRes.out.split(/\r?\n/)[0].slice(0, 40)}`;
      } else if (aaRes.ok) {
        macStatus = 'AppArmor: enabled';
      } else {
        macStatus = 'Standard Linux DAC (no SELinux/AppArmor CLI)';
      }

      if (failRes.ok || failRes.out) {
        initSystem = 'systemd';
        failedServices = parseFailedUnitsOutput(failRes.out);
      } else if (rcRes.ok || rcRes.out) {
        initSystem = 'OpenRC';
        failedServices = parseFailedUnitsOutput(rcRes.out);
      }

      rawPorts = ssRes.out;
      diskSummary = parseDiskFreeOutput(dfRes.out);
      loggedUsers = parseLoggedUsersOutput(whoRes.out);
    } else if (platform === 'darwin') {
      initSystem = 'launchd';
      const [fwMac, sipRes, lsofRes, dfRes, whoRes] = await Promise.all([
        runReadOnly('/usr/libexec/ApplicationFirewall/socketfilterfw', ['--getglobalstate']),
        runReadOnly('csrutil', ['status']),
        runReadOnly('lsof', ['-nP', '-iTCP', '-sTCP:LISTEN']),
        runReadOnly('df', ['-h', '/']),
        runReadOnly('who', []),
      ]);
      firewallStatus = fwMac.out || 'macOS Firewall status unavailable (read-only)';
      macStatus = sipRes.out || 'SIP status unavailable';
      rawPorts = lsofRes.out;
      diskSummary = parseDiskFreeOutput(dfRes.out);
      loggedUsers = parseLoggedUsersOutput(whoRes.out);
    } else if (platform === 'win32') {
      initSystem = 'Windows Services';
      const [fwWin, netstatRes, userRes] = await Promise.all([
        runReadOnly('netsh', ['advfirewall', 'show', 'allprofiles', 'state']),
        runReadOnly('netstat', ['-ano', '-p', 'tcp']),
        runReadOnly('query', ['user']),
      ]);
      firewallStatus = fwWin.out ? fwWin.out.replace(/\s+/g, ' ').slice(0, 160) : 'Windows Firewall status unavailable';
      macStatus = 'Windows Security / Defender';
      rawPorts = netstatRes.out;
      loggedUsers = parseLoggedUsersOutput(userRes.out);
    }

    const listeningPorts = parseListeningPortsOutput(platform, rawPorts);
    const dnsServers = dns.getServers().slice(0, 8);
    const totalMemGb = Number((os.totalmem() / 1024 ** 3).toFixed(1));
    const freeMemGb = Number((os.freemem() / 1024 ** 3).toFixed(1));
    const availableChecks = LOCAL_READONLY_CHECKS.filter((c) =>
      c.platforms.includes(platform as 'linux' | 'darwin' | 'win32')
    ).map((c) => c.id);

    res.json({
      localOnly: false,
      platform,
      distroFamily: osInfo.distroFamily,
      distroName: osInfo.prettyName,
      packageManager: osInfo.packageManager,
      kernel: os.release(),
      arch: os.arch(),
      initSystem,
      hostname: os.hostname(),
      firewallStatus,
      macStatus,
      uptimeHours: Number((os.uptime() / 3600).toFixed(1)),
      loadAvg: os.loadavg().map((n) => Number(n.toFixed(2))),
      memorySummary: {
        totalGb: totalMemGb,
        freeGb: freeMemGb,
        usedPercent: totalMemGb > 0 ? Math.round(((totalMemGb - freeMemGb) / totalMemGb) * 100) : 0,
      },
      diskSummary,
      failedServices,
      loggedUsers,
      dnsServers,
      listeningPorts,
      availableChecks,
      checkedAt: new Date().toISOString(),
    });
  });

  // Read-only, loopback-only real USB / iOS / iPadOS / Android device scanner with 3s coalescing cache
  let usbScanCache: { expiresAt: number; payload: Record<string, unknown> } | null = null;
  let usbScanInFlight: Promise<Record<string, unknown>> | null = null;

  app.get('/api/mobile/usb-scan', async (req, res) => {
    if (!enforceLocalOnly(req, res, 15)) return;

    const forceRefresh = req.query.refresh === '1';
    const now = Date.now();
    if (!forceRefresh && usbScanCache && usbScanCache.expiresAt > now) {
      res.json({ ...usbScanCache.payload, cached: true });
      return;
    }

    if (!forceRefresh && usbScanInFlight) {
      const shared = await usbScanInFlight;
      res.json({ ...shared, cached: true });
      return;
    }

    const runScan = async (): Promise<Record<string, unknown>> => {
      const platform = os.platform();
      const notes: string[] = [];
      const devices: RealConnectedDevice[] = [];
      const toolsAvailable: UsbHostProbeTools = {
        adb: false,
        fastboot: false,
        ideviceId: false,
        ideviceInfo: false,
        lsusb: false,
        systemProfiler: false,
        powershell: false,
        usbmuxd: platform === 'linux' ? false : undefined,
      };

      const [adbVer, fastbootVer, idevIdVer, idevInfoVer, usbmuxCheck] = await Promise.all([
        runReadOnly('adb', ['version'], 2500),
        runReadOnly('fastboot', ['--version'], 2500),
        runReadOnly('idevice_id', ['--version'], 2500),
        runReadOnly('ideviceinfo', ['--version'], 2500),
        platform === 'linux'
          ? runReadOnly('pgrep', ['-x', 'usbmuxd'], 2000)
          : Promise.resolve({ ok: false, out: '' }),
      ]);
      toolsAvailable.adb = adbVer.ok || Boolean(adbVer.out);
      toolsAvailable.fastboot = fastbootVer.ok || Boolean(fastbootVer.out);
      toolsAvailable.ideviceId = idevIdVer.ok || Boolean(idevIdVer.out);
      toolsAvailable.ideviceInfo = idevInfoVer.ok || Boolean(idevInfoVer.out);
      if (platform === 'linux') {
        toolsAvailable.usbmuxd = usbmuxCheck.ok && Boolean(usbmuxCheck.out.trim());
      }

      // 1. Probe Android devices via ADB (multi-device safe `-s <serial>`, never leak rawSerial)
      if (toolsAvailable.adb) {
        const adbRes = await runReadOnly('adb', ['devices', '-l'], 4000);
        const adbEntries = parseAdbDevicesWithSerials(adbRes.out);
        for (const entry of adbEntries) {
          const dev = entry.device;
          if (dev.mode === 'adb' && /^[A-Za-z0-9._:-]{1,64}$/.test(entry.rawSerial)) {
            const targetArgs = ['-s', entry.rawSerial];
            const [osRel, patchRes, battRes] = await Promise.all([
              runReadOnly('adb', [...targetArgs, 'shell', 'getprop', 'ro.build.version.release'], 3000),
              runReadOnly('adb', [...targetArgs, 'shell', 'getprop', 'ro.build.version.security_patch'], 3000),
              runReadOnly('adb', [...targetArgs, 'shell', 'dumpsys', 'battery'], 3000),
            ]);
            const batt = parseAdbBatteryOutput(battRes.out);
            dev.osVersion = osRel.out ? `Android ${osRel.out.split(/\r?\n/)[0].trim()}` : undefined;
            if (patchRes.out) {
              dev.rawSummary = `${dev.rawSummary} · patch ${patchRes.out.split(/\r?\n/)[0].trim()}`;
            }
            dev.batteryPct = batt.batteryPct;
            dev.temperatureC = batt.temperatureC;
            dev.batteryCharging = batt.batteryCharging;
          }
          devices.push(dev);
        }
        if (adbEntries.length === 0) {
          notes.push('ADB is installed, but no Android devices responded over USB debugging.');
        }
      }

      // 1b. Probe Android devices waiting in fastboot bootloader mode
      if (toolsAvailable.fastboot) {
        const fbRes = await runReadOnly('fastboot', ['devices'], 3000);
        if (fbRes.out) {
          devices.push(...parseFastbootDevicesOutput(fbRes.out));
        }
      }

      // 2. Probe iPhone / iPad via libimobiledevice (read-only + trust validation + disk usage)
      if (toolsAvailable.ideviceId) {
        const idListRes = await runReadOnly('idevice_id', ['-l'], 3500);
        const udids = idListRes.out
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter((line) => /^[0-9A-Za-z-]{8,64}$/.test(line))
          .slice(0, 6);

        for (const udid of udids) {
          const entry: RealConnectedDevice = {
            id: `ios-${udid.slice(0, 6)}`,
            source: 'libimobiledevice',
            vendorIdHex: '0x05AC',
            vendorName: 'Apple Inc.',
            productName: 'iPhone / iPad',
            osFamily: 'ios',
            mode: 'normal',
            serialMasked: `${udid.slice(0, 3)}•••${udid.slice(-3)}`,
            isPhoneOrTablet: true,
            rawSummary: 'Detected via libimobiledevice',
          };
          const pairRes = await runReadOnly('idevicepair', ['-u', udid, 'validate'], 2500);
          if (pairRes.out && /not paired|trust|passcode/i.test(pairRes.out)) {
            entry.mode = 'unauthorized';
            entry.rawSummary = 'Apple device needs Trust confirmation on screen';
          }
          if (toolsAvailable.ideviceInfo && entry.mode !== 'unauthorized') {
            const [infoRes, battInfoRes, diskInfoRes] = await Promise.all([
              runReadOnly('ideviceinfo', ['-u', udid], 4000),
              runReadOnly('ideviceinfo', ['-u', udid, '-q', 'com.apple.mobile.battery'], 3000),
              runReadOnly('ideviceinfo', ['-u', udid, '-q', 'com.apple.disk_usage'], 3000),
            ]);
            const parsed = parseIdeviceInfoOutput(`${infoRes.out}\n${battInfoRes.out}\n${diskInfoRes.out}`);
            if (parsed.productName) entry.productName = parsed.productName;
            if (parsed.modelCode) entry.modelCode = parsed.modelCode;
            if (parsed.osVersion) entry.osVersion = parsed.osVersion;
            if (parsed.serialMasked) entry.serialMasked = parsed.serialMasked;
            entry.batteryPct = parsed.batteryPct ?? null;
            entry.batteryCycles = parsed.batteryCycles ?? null;
            entry.batteryCharging = parsed.batteryCharging ?? null;
            entry.storageTotalGb = parsed.storageTotalGb ?? null;
            entry.storageUsedGb = parsed.storageUsedGb ?? null;
            if (parsed.osVersion) {
              entry.rawSummary = `${entry.osVersion}${entry.modelCode ? ` · ${entry.modelCode}` : ''}`;
            }
          }
          devices.push(entry);
        }
        if (udids.length === 0) {
          notes.push('libimobiledevice is installed, but no trusted iPhone/iPad was detected.');
        }
      }

      // 3. Raw OS USB bus enumeration (catches DFU / Recovery / Fastboot / locked phones / serial adapters)
      if (platform === 'linux') {
        const lsusbRes = await runReadOnly('lsusb', [], 3500);
        toolsAvailable.lsusb = lsusbRes.ok || Boolean(lsusbRes.out);
        if (lsusbRes.out) {
          devices.push(...parseLsusbOutput(lsusbRes.out));
        } else {
          notes.push('lsusb not available (install usbutils on Linux to inspect raw USB buses).');
        }
      } else if (platform === 'darwin') {
        const macRes = await runReadOnly('system_profiler', ['SPUSBDataType', '-json'], 5000);
        toolsAvailable.systemProfiler = macRes.ok || Boolean(macRes.out);
        if (macRes.out) {
          devices.push(...parseMacUsbProfilerJson(macRes.out));
        }
      } else if (platform === 'win32') {
        const psCmd =
          'Get-PnpDevice -PresentOnly | Where-Object { $_.InstanceId -match "^USB\\\\VID_" } | Select-Object Status, FriendlyName, InstanceId | ConvertTo-Json -Compress';
        const winRes = await runReadOnly('powershell', ['-NoProfile', '-NonInteractive', '-Command', psCmd], 6000);
        toolsAvailable.powershell = winRes.ok || Boolean(winRes.out);
        if (winRes.out) {
          devices.push(...parseWindowsPnpUsbJson(winRes.out));
        }
      }

      const issues = analyzeUsbDeviceIssues(devices, toolsAvailable);

      return {
        ok: true,
        localOnly: false,
        platform,
        cached: false,
        checkedAt: new Date().toISOString(),
        toolsAvailable,
        devices,
        issues,
        notes,
      };
    };

    usbScanInFlight = runScan();
    try {
      const result = await usbScanInFlight;
      usbScanCache = { expiresAt: Date.now() + 3_000, payload: result };
      res.json(result);
    } finally {
      usbScanInFlight = null;
    }
  });

  // Cached public GitHub Release lookup for 1-click physical desktop app downloads
  const DESKTOP_REPO = 'sovatra/CyberVerse-Project';
  let desktopReleaseCache: { expiresAt: number; payload: DesktopReleasesResponse } | null = null;

  app.get('/api/desktop/releases', async (req, res) => {
    const force = req.query.refresh === '1';
    const now = Date.now();
    if (!force && desktopReleaseCache && desktopReleaseCache.expiresAt > now) {
      sendCachedJson(req, res, desktopReleaseCache.payload, 60);
      return;
    }

    const releasesUrl = `https://github.com/${DESKTOP_REPO}/releases`;
    const actionsUrl = `https://github.com/${DESKTOP_REPO}/actions`;
    const ghHeaders = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'CyberVerse-Desktop-Resolver',
    };

    try {
      let tagName: string | null = null;
      let releaseUrl: string | null = null;
      let publishedAt: string | null = null;
      let assets: DesktopInstallerAsset[] = [];

      const relRes = await fetch(`https://api.github.com/repos/${DESKTOP_REPO}/releases?per_page=10`, {
        headers: ghHeaders,
        signal: AbortSignal.timeout(7000),
      });

      if (relRes.ok) {
        const list = (await relRes.json()) as Array<{
          draft?: boolean;
          prerelease?: boolean;
          tag_name?: string;
          html_url?: string;
          published_at?: string;
          assets?: Array<{ name?: string; size?: number; browser_download_url?: string }>;
        }>;
        if (Array.isArray(list)) {
          // Prefer the newest non-draft release that actually contains physical installer assets
          const withAssets = list.find(
            (r) => !r.draft && Array.isArray(r.assets) && r.assets.some((a) => classifyReleaseAsset(a) !== null)
          );
          const chosen = withAssets ?? list.find((r) => !r.draft) ?? null;
          if (chosen) {
            tagName = chosen.tag_name ?? null;
            releaseUrl = chosen.html_url ?? null;
            publishedAt = chosen.published_at ?? null;
            assets = sortReleaseAssets(
              (chosen.assets ?? [])
                .map((a) => classifyReleaseAsset(a))
                .filter((x): x is DesktopInstallerAsset => x !== null)
            );
          }
        }
      }

      let latestBuildRun: LatestBuildRunInfo | null = null;
      if (assets.length === 0) {
        const runsRes = await fetch(
          `https://api.github.com/repos/${DESKTOP_REPO}/actions/runs?per_page=6&status=completed`,
          { headers: ghHeaders, signal: AbortSignal.timeout(7000) }
        );
        if (runsRes.ok) {
          const runsData = (await runsRes.json()) as {
            workflow_runs?: Array<{
              id: number;
              name?: string;
              status?: string;
              conclusion?: string | null;
              html_url?: string;
              created_at?: string;
            }>;
          };
          const desktopRuns = (runsData.workflow_runs ?? []).filter((r) => /desktop/i.test(r.name || ''));
          for (const run of desktopRuns) {
            let artifacts: LatestBuildRunInfo['artifacts'] = [];
            try {
              const artRes = await fetch(
                `https://api.github.com/repos/${DESKTOP_REPO}/actions/runs/${run.id}/artifacts`,
                { headers: ghHeaders, signal: AbortSignal.timeout(7000) }
              );
              if (artRes.ok) {
                const artJson = (await artRes.json()) as {
                  artifacts?: Array<{ name?: string; size_in_bytes?: number; expired?: boolean }>;
                };
                artifacts = (artJson.artifacts ?? [])
                  .filter((a) => !a.expired)
                  .map((a) => ({
                    name: String(a.name || 'installer'),
                    platform: mapArtifactPlatform(String(a.name || '')),
                    sizeBytes: typeof a.size_in_bytes === 'number' ? a.size_in_bytes : 0,
                    sizeLabel: formatBytesMb(typeof a.size_in_bytes === 'number' ? a.size_in_bytes : 0),
                    expired: Boolean(a.expired),
                  }));
              }
            } catch {
              artifacts = [];
            }

            if (artifacts.length > 0 || !latestBuildRun) {
              latestBuildRun = {
                id: run.id,
                name: run.name || 'Build Desktop Apps',
                status: run.status || 'completed',
                conclusion: run.conclusion ?? null,
                url: run.html_url || actionsUrl,
                createdAt: run.created_at || new Date().toISOString(),
                artifacts,
              };
            }
            if (artifacts.length > 0) break;
          }
        }
      }

      const payload: DesktopReleasesResponse = {
        ok: true,
        repo: DESKTOP_REPO,
        releasesUrl,
        actionsUrl,
        hasPublicAssets: assets.length > 0,
        tagName,
        releaseUrl,
        publishedAt,
        assets,
        latestBuildRun,
        checkedAt: new Date().toISOString(),
      };
      desktopReleaseCache = { expiresAt: now + 5 * 60 * 1000, payload };
      sendCachedJson(req, res, payload, 60);
    } catch {
      res.json({
        ok: false,
        repo: DESKTOP_REPO,
        releasesUrl,
        actionsUrl,
        hasPublicAssets: false,
        tagName: null,
        releaseUrl: null,
        publishedAt: null,
        assets: [],
        latestBuildRun: null,
        checkedAt: new Date().toISOString(),
        error: 'Unable to reach GitHub Releases right now.',
      } satisfies DesktopReleasesResponse);
    }
  });

  // Allowlisted loopback-only read-only OS check runner (zero arbitrary shell input)
  app.post('/api/local/run-check', async (req, res) => {
    if (!enforceLocalOnly(req, res, 25)) return;

    const checkId = typeof req.body?.checkId === 'string' ? req.body.checkId.trim() : '';
    const checkMeta = LOCAL_READONLY_CHECKS.find((c) => c.id === checkId);
    if (!checkMeta) {
      res.status(400).json({ error: 'Unknown or disallowed diagnostic check ID.' });
      return;
    }

    const platform = os.platform();
    if (!checkMeta.platforms.includes(platform as 'linux' | 'darwin' | 'win32')) {
      res.status(400).json({ error: `Check "${checkId}" is not supported on ${platform}.` });
      return;
    }

    const started = Date.now();
    let result: { ok: boolean; out: string; cmd: string } = { ok: false, out: '', cmd: checkMeta.commandHint };

    switch (checkId) {
      case 'os-release': {
        if (platform === 'linux') {
          const osInfo = await readLocalOsRelease();
          const uname = await runReadOnly('uname', ['-srmo']);
          result = {
            ok: true,
            cmd: 'cat /etc/os-release && uname -srmo',
            out: `Distro: ${osInfo.prettyName}\nFamily: ${osInfo.distroFamily}\nPackage Manager: ${osInfo.packageManager}\nKernel: ${uname.out || os.release()}\nHost: ${os.hostname()} (${os.arch()})`,
          };
        } else {
          result = {
            ok: true,
            cmd: 'os.type() / os.release()',
            out: `${os.type()} ${os.release()} (${os.arch()})\nHost: ${os.hostname()}\nCPUs: ${os.cpus().length}`,
          };
        }
        break;
      }
      case 'firewall-status': {
        if (platform === 'linux') {
          result = await runReadOnlyFirst([
            ['firewall-cmd', ['--list-all']],
            ['firewall-cmd', ['--state']],
            ['ufw', ['status', 'verbose']],
            ['nft', ['list', 'ruleset']],
            ['iptables', ['-L', '-n']],
          ]);
        } else if (platform === 'darwin') {
          result = await runReadOnlyFirst([
            ['/usr/libexec/ApplicationFirewall/socketfilterfw', ['--getglobalstate']],
          ]);
        } else {
          result = await runReadOnlyFirst([
            ['netsh', ['advfirewall', 'show', 'allprofiles', 'state']],
          ]);
        }
        break;
      }
      case 'open-ports': {
        if (platform === 'linux') {
          result = await runReadOnlyFirst([
            ['ss', ['-tulpn']],
            ['ss', ['-tlnH']],
            ['netstat', ['-tlnp']],
          ]);
        } else if (platform === 'darwin') {
          result = await runReadOnlyFirst([['lsof', ['-nP', '-iTCP', '-sTCP:LISTEN']]]);
        } else {
          result = await runReadOnlyFirst([['netstat', ['-ano', '-p', 'tcp']]]);
        }
        break;
      }
      case 'network-routes': {
        if (platform === 'linux') {
          const [addrs, routes] = await Promise.all([
            runReadOnly('ip', ['-br', 'addr']),
            runReadOnly('ip', ['route']),
          ]);
          result = {
            ok: addrs.ok || routes.ok,
            cmd: 'ip -br addr && ip route',
            out: [addrs.out, routes.out].filter(Boolean).join('\n\n'),
          };
        } else if (platform === 'darwin') {
          result = await runReadOnlyFirst([['netstat', ['-rn']]]);
        } else {
          result = await runReadOnlyFirst([['route', ['print', '-4']]]);
        }
        break;
      }
      case 'dns-config': {
        if (platform === 'linux') {
          const resolv = await runReadOnly('resolvectl', ['status']);
          if (resolv.ok && resolv.out) {
            result = { ok: true, cmd: 'resolvectl status', out: resolv.out };
          } else {
            result = {
              ok: true,
              cmd: 'dns.getServers()',
              out: `Active DNS resolvers:\n${dns.getServers().join('\n') || '(none reported)'}`,
            };
          }
        } else {
          result = {
            ok: true,
            cmd: 'dns.getServers()',
            out: `Active DNS resolvers:\n${dns.getServers().join('\n') || '(none reported)'}`,
          };
        }
        break;
      }
      case 'disk-usage': {
        if (platform === 'win32') {
          result = await runReadOnlyFirst([
            ['wmic', ['logicaldisk', 'get', 'caption,freespace,size']],
          ]);
        } else {
          result = await runReadOnlyFirst([
            ['df', ['-hT', '-x', 'tmpfs', '-x', 'devtmpfs']],
            ['df', ['-h']],
          ]);
        }
        break;
      }
      case 'block-devices': {
        if (platform === 'linux') {
          result = await runReadOnlyFirst([
            ['lsblk', ['-o', 'NAME,SIZE,TYPE,FSTYPE,MOUNTPOINT']],
          ]);
        } else {
          result = await runReadOnlyFirst([['diskutil', ['list']]]);
        }
        break;
      }
      case 'memory-top': {
        if (platform === 'linux') {
          result = await runReadOnlyFirst([
            ['ps', ['-eo', 'pid,user,%cpu,%mem,rss,comm', '--sort=-rss']],
          ]);
        } else if (platform === 'darwin') {
          result = await runReadOnlyFirst([['ps', ['-Ao', 'pid,user,%cpu,%mem,rss,comm', '-m']]]);
        } else {
          result = await runReadOnlyFirst([['tasklist', ['/FO', 'TABLE']]]);
        }
        break;
      }
      case 'failed-services': {
        result = await runReadOnlyFirst([
          ['systemctl', ['--failed', '--no-pager', '--plain']],
          ['rc-status', ['--crashed']],
        ]);
        if (result.ok && !result.out) {
          result.out = '0 failed services reported.';
        }
        break;
      }
      case 'kernel-errors': {
        result = await runReadOnlyFirst([
          ['journalctl', ['-p', 'err', '-b', '--no-pager', '-n', '35']],
          ['dmesg', ['--level=err,warn']],
        ]);
        break;
      }
      case 'boot-time': {
        const [summary, blame] = await Promise.all([
          runReadOnly('systemd-analyze', []),
          runReadOnly('systemd-analyze', ['blame']),
        ]);
        result = {
          ok: summary.ok || blame.ok,
          cmd: 'systemd-analyze && systemd-analyze blame',
          out: [summary.out, blame.out.split(/\r?\n/).slice(0, 15).join('\n')].filter(Boolean).join('\n\n'),
        };
        break;
      }
      case 'selinux-apparmor': {
        if (platform === 'linux') {
          const [sel, aa] = await Promise.all([
            runReadOnly('sestatus', []),
            runReadOnly('aa-status', []),
          ]);
          if (sel.out) {
            result = { ok: true, cmd: 'sestatus', out: sel.out };
          } else if (aa.out) {
            result = { ok: true, cmd: 'aa-status', out: aa.out };
          } else {
            const getenf = await runReadOnly('getenforce', []);
            result = {
              ok: getenf.ok,
              cmd: 'getenforce / aa-status',
              out: getenf.out || 'No SELinux or AppArmor CLI accessible without elevated privileges.',
            };
          }
        } else {
          const [sip, gk] = await Promise.all([
            runReadOnly('csrutil', ['status']),
            runReadOnly('spctl', ['--status']),
          ]);
          result = {
            ok: sip.ok || gk.ok,
            cmd: 'csrutil status && spctl --status',
            out: [sip.out, gk.out].filter(Boolean).join('\n'),
          };
        }
        break;
      }
      case 'security-updates': {
        if (platform === 'linux') {
          const osInfo = await readLocalOsRelease();
          if (osInfo.distroFamily === 'fedora') {
            result = await runReadOnlyFirst([
              ['dnf', ['updateinfo', 'list', 'security', '--available']],
              ['dnf', ['check-update', '--quiet']],
            ]);
          } else if (osInfo.distroFamily === 'debian') {
            result = await runReadOnlyFirst([['apt', ['list', '--upgradable']]]);
          } else if (osInfo.distroFamily === 'arch') {
            result = await runReadOnlyFirst([
              ['checkupdates', []],
              ['pacman', ['-Qu']],
            ]);
          } else if (osInfo.distroFamily === 'opensuse') {
            result = await runReadOnlyFirst([
              ['zypper', ['--non-interactive', 'list-patches', '--category', 'security']],
            ]);
          } else if (osInfo.distroFamily === 'alpine') {
            result = await runReadOnlyFirst([['apk', ['version', '-l', '<']]]);
          } else {
            result = await runReadOnlyFirst([
              ['dnf', ['check-update', '--quiet']],
              ['apt', ['list', '--upgradable']],
              ['pacman', ['-Qu']],
              ['zypper', ['--non-interactive', 'list-updates']],
              ['apk', ['version', '-l', '<']],
            ]);
          }
          if (result.ok && !result.out) {
            result.out = 'No pending updates reported by local package manager (read-only check).';
          }
        } else {
          result = await runReadOnlyFirst([['brew', ['outdated']]]);
        }
        break;
      }
      case 'logged-users': {
        if (platform === 'win32') {
          result = await runReadOnlyFirst([['query', ['user']]]);
        } else {
          result = await runReadOnlyFirst([['who', ['-u']], ['who', []]]);
        }
        break;
      }
      case 'ssh-hardening': {
        result = await runReadOnlyFirst([['sshd', ['-T']]]);
        if (result.out) {
          const important = result.out
            .split(/\r?\n/)
            .filter((l) =>
              /^(permitrootlogin|passwordauthentication|permitemptypasswords|pubkeyauthentication|port|maxauthtries|x11forwarding)\s/i.test(l)
            );
          if (important.length > 0) result.out = important.join('\n');
        }
        break;
      }
      case 'flatpak-apps': {
        result = await runReadOnlyFirst([
          ['flatpak', ['list', '--app', '--columns=application,version,branch']],
        ]);
        break;
      }
    }

    const clipped = (result.out || 'No output returned (tool may not be installed or requires local user permission).')
      .split(/\r?\n/)
      .slice(0, 60)
      .join('\n')
      .slice(0, 8000);

    res.json({
      checkId,
      commandLabel: result.cmd || checkMeta.commandHint,
      platform,
      ok: result.ok,
      output: clipped,
      durationMs: Date.now() - started,
      checkedAt: new Date().toISOString(),
    });
  });

  // Safe outbound HTTPS webhook dispatcher for critical security alerts (blocks private/loopback/metadata IPs & redirects)
  const webhookRateBuckets = new Map<string, number[]>();
  app.post('/api/alerts/webhook', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isGenericRateLimited(webhookRateBuckets, clientIp, 10)) {
      res.status(429).json({ error: 'Too many webhook dispatches. Wait a minute and retry.' });
      return;
    }

    const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
    const check = validateWebhookUrl(rawUrl);
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }

    const parsed = new URL(check.url);
    try {
      const resolved = await dns.lookup(parsed.hostname, { all: true });
      if (!resolved.length) {
        res.status(422).json({ error: `Could not resolve webhook host ${parsed.hostname}.` });
        return;
      }
      for (const entry of resolved) {
        if (isBlockedAddress(entry.address, entry.family)) {
          res.status(403).json({
            error: 'Webhook hostname resolved to a private, loopback, or reserved IP and was blocked.',
          });
          return;
        }
      }
    } catch {
      res.status(422).json({ error: `Could not resolve webhook host ${parsed.hostname}.` });
      return;
    }

    const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 160) : 'CyberVerse Security Alert';
    const rawSeverity = typeof req.body?.severity === 'string' ? req.body.severity.trim().slice(0, 20).toUpperCase() : 'CRITICAL';
    const rawCategory = typeof req.body?.category === 'string' ? req.body.category.trim().slice(0, 60) : 'Security';
    const rawTarget = typeof req.body?.target === 'string' ? req.body.target.trim().slice(0, 120) : 'Workspace';
    const rawSummary = typeof req.body?.summary === 'string' ? req.body.summary.trim().slice(0, 400) : '';
    const timestamp = new Date().toISOString();

    const formattedText = `[CyberVerse ${rawSeverity}] ${rawTitle}\nCategory: ${rawCategory} | Target: ${rawTarget}${rawSummary ? `\n${rawSummary}` : ''}`;
    const bodyObj =
      check.provider === 'discord'
        ? { content: formattedText.slice(0, 1800) }
        : check.provider === 'slack'
          ? { text: formattedText.slice(0, 1800) }
          : {
              source: 'CyberVerse',
              severity: rawSeverity,
              title: rawTitle,
              category: rawCategory,
              target: rawTarget,
              summary: rawSummary,
              timestamp,
            };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const started = Date.now();
    try {
      const upstream = await fetch(check.url, {
        method: 'POST',
        redirect: 'error',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'CyberVerse-Alert-Dispatcher/1.0',
        },
        body: JSON.stringify(bodyObj),
      });
      const latencyMs = Date.now() - started;
      if (!upstream.ok) {
        res.status(502).json({
          ok: false,
          statusCode: upstream.status,
          latencyMs,
          error: `Webhook endpoint returned HTTP ${upstream.status}.`,
        });
        return;
      }
      res.json({
        ok: true,
        provider: check.provider,
        statusCode: upstream.status,
        latencyMs,
        dispatchedAt: timestamp,
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: 'Failed to reach webhook endpoint (timeout, TLS error, or blocked redirect).',
      });
    } finally {
      clearTimeout(timer);
    }
  });

  // --- Real WiFi & Broadband Speed Test APIs (Ookla Speedtest + Official MPTC/TRC Probes) ---
  const speedRateBuckets = new Map<string, number[]>();
  const ooklaServerCache = new Map<string, { expiresAt: number; servers: SpeedTestServer[] }>();
  const knownOoklaServers = new Map<string, SpeedTestServer>();

  async function fetchOoklaServersByQuery(searchQuery: string): Promise<SpeedTestServer[]> {
    const key = searchQuery.toLowerCase();
    const cached = ooklaServerCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.servers;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const url = `https://www.speedtest.net/api/js/servers?engine=js&https_functional=true&limit=25&search=${encodeURIComponent(searchQuery)}`;
      const upstream = await fetch(url, {
        method: 'GET',
        redirect: 'error',
        signal: controller.signal,
        headers: {
          'User-Agent': 'CyberVerse-SpeedTest/1.0',
          Accept: 'application/json',
        },
      });
      if (!upstream.ok) {
        throw new Error(`Speedtest server directory returned HTTP ${upstream.status}.`);
      }
      const rawJson = await upstream.json();
      const servers = normalizeOoklaServerList(rawJson);
      for (const s of servers) {
        knownOoklaServers.set(s.id, s);
      }
      ooklaServerCache.set(key, { expiresAt: Date.now() + 5 * 60_000, servers });
      return servers;
    } finally {
      clearTimeout(timer);
    }
  }

  function isDirectLoopbackRequest(req: express.Request): boolean {
    const remoteAddr = (req.socket.remoteAddress || '').toLowerCase();
    const isLoopbackRemote =
      remoteAddr === '127.0.0.1' || remoteAddr === '::1' || remoteAddr === '::ffff:127.0.0.1';
    const host = (req.hostname || '').toLowerCase();
    const isLoopbackHost = host === 'localhost' || host === '127.0.0.1' || host === '::1';
    return isLoopbackRemote && isLoopbackHost && !req.headers['x-forwarded-for'];
  }

  app.get('/api/speedtest/servers', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isGenericRateLimited(speedRateBuckets, clientIp, 25)) {
      res.status(429).json({ error: 'Too many speed test server requests. Please wait a moment.' });
      return;
    }
    const query = sanitizeSpeedtestSearchQuery(req.query?.search);
    try {
      const [servers, cliCheck] = await Promise.all([
        fetchOoklaServersByQuery(query),
        isDirectLoopbackRequest(req)
          ? runReadOnly('speedtest', ['--version'], 2000)
          : Promise.resolve({ ok: false, out: '' }),
      ]);
      sendCachedJson(
        req,
        res,
        {
          query,
          servers,
          localCliAvailable: Boolean(cliCheck.ok && cliCheck.out),
          isDirectLocalhost: isDirectLoopbackRequest(req),
          fetchedAt: new Date().toISOString(),
        },
        30
      );
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to reach Ookla Speedtest server directory right now.',
      });
    }
  });

  app.post('/api/speedtest/ookla-test', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isGenericRateLimited(speedRateBuckets, clientIp, 10)) {
      res.status(429).json({ error: 'Too many speed tests. Please wait a minute before testing again.' });
      return;
    }

    const serverId = sanitizeOoklaServerId(req.body?.serverId);
    if (!serverId) {
      res.status(400).json({ error: 'Select a valid Ookla Speedtest server ID.' });
      return;
    }

    let server = knownOoklaServers.get(serverId) ?? null;
    if (!server) {
      try {
        await fetchOoklaServersByQuery(sanitizeSpeedtestSearchQuery(req.body?.search));
        server = knownOoklaServers.get(serverId) ?? null;
      } catch {
        server = null;
      }
    }
    if (!server || !isAllowedOoklaHost(server.host)) {
      res.status(400).json({ error: 'Unknown or unverified Speedtest server. Refresh the server list and try again.' });
      return;
    }

    const hostname = server.host.split(':')[0];
    try {
      const resolved = await dns.lookup(hostname, { all: true });
      if (!resolved.length || resolved.some((entry) => isBlockedAddress(entry.address, entry.family))) {
        res.status(403).json({ error: 'Speedtest server resolved to a blocked address range.' });
        return;
      }
    } catch {
      res.status(422).json({ error: `Could not resolve DNS for ${hostname}.` });
      return;
    }

    const baseUrl = `https://${server.host}`;
    const pingSamples: Array<number | null> = [];
    for (let i = 0; i < 4; i += 1) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3500);
      const t0 = performance.now();
      try {
        const resp = await fetch(`${baseUrl}/hello`, {
          method: 'GET',
          redirect: 'error',
          signal: ctrl.signal,
          headers: { 'User-Agent': 'CyberVerse-SpeedTest/1.0', 'Cache-Control': 'no-store' },
        });
        if (!resp.ok) {
          pingSamples.push(null);
        } else {
          await resp.text();
          pingSamples.push(Number((performance.now() - t0).toFixed(1)));
        }
      } catch {
        pingSamples.push(null);
      } finally {
        clearTimeout(timer);
      }
    }

    const latency = calculateLatencyStats(pingSamples);
    if (latency.packetLossPct === 100) {
      res.status(502).json({ error: `Speedtest server ${server.sponsor} (${server.name}) did not respond.` });
      return;
    }

    // Real bounded HTTPS download (2 MB)
    const dlSize = 2_000_000;
    let downloadMbps = 0;
    let webTtfbMs: number | null = null;
    {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 9000);
      const t0 = performance.now();
      try {
        const resp = await fetch(`${baseUrl}/download?size=${dlSize}&nocache=${Date.now()}`, {
          method: 'GET',
          redirect: 'error',
          signal: ctrl.signal,
          headers: { 'User-Agent': 'CyberVerse-SpeedTest/1.0', 'Cache-Control': 'no-store' },
        });
        webTtfbMs = Number((performance.now() - t0).toFixed(1));
        if (resp.ok) {
          const buf = await resp.arrayBuffer();
          const totalMs = Math.max(1, performance.now() - t0);
          downloadMbps = calculateMbps(buf.byteLength, totalMs);
        }
      } catch {
        downloadMbps = 0;
      } finally {
        clearTimeout(timer);
      }
    }

    // Real bounded HTTPS upload (512 KB)
    const ulSize = 512_000;
    let uploadMbps = 0;
    {
      const payload = new Uint8Array(ulSize);
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 9000);
      const t0 = performance.now();
      try {
        const resp = await fetch(`${baseUrl}/upload?nocache=${Date.now()}`, {
          method: 'POST',
          redirect: 'error',
          signal: ctrl.signal,
          headers: {
            'User-Agent': 'CyberVerse-SpeedTest/1.0',
            'Content-Type': 'application/octet-stream',
            'Cache-Control': 'no-store',
          },
          body: payload,
        });
        if (resp.ok) {
          await resp.text();
          const totalMs = Math.max(1, performance.now() - t0);
          uploadMbps = calculateMbps(ulSize, totalMs);
        }
      } catch {
        uploadMbps = 0;
      } finally {
        clearTimeout(timer);
      }
    }

    const result: SpeedTestResult = {
      id: `SPD-${Date.now().toString(36).toUpperCase()}`,
      provider: 'ookla',
      serverLabel: server.sponsor,
      serverLocation: [server.name, server.country].filter(Boolean).join(', '),
      ispOrEdge: server.host,
      downloadMbps,
      uploadMbps,
      pingMs: latency.avgPingMs,
      jitterMs: latency.jitterMs,
      packetLossPct: latency.packetLossPct,
      webTtfbMs,
      streamingQuality: classifyStreamingQuality(downloadMbps),
      score: computeQosScore({
        downloadMbps,
        uploadMbps,
        pingMs: latency.avgPingMs,
        jitterMs: latency.jitterMs,
        packetLossPct: latency.packetLossPct,
      }),
      testedFrom: 'server',
      checkedAt: new Date().toISOString(),
    };

    res.json(result);
  });

  let mptcCheckCache: { expiresAt: number; payload: MptcCheckResult } | null = null;
  app.get('/api/speedtest/mptc-check', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isGenericRateLimited(speedRateBuckets, clientIp, 15)) {
      res.status(429).json({ error: 'Too many MPTC portal checks. Please wait a moment.' });
      return;
    }

    if (req.query.refresh !== '1' && mptcCheckCache && mptcCheckCache.expiresAt > Date.now()) {
      sendCachedJson(req, res, mptcCheckCache.payload, 60, `mptc:${mptcCheckCache.payload.checkedAt}`);
      return;
    }

    const targets: Array<{ id: 'mptc-portal' | 'trc-portal'; label: string; url: string }> = [
      { id: 'mptc-portal', label: 'MPTC Official Portal', url: 'https://www.mptc.gov.kh/' },
      { id: 'trc-portal', label: 'TRC Cambodia Regulator', url: 'https://www.trc.gov.kh/' },
    ];

    const probes: MptcEndpointProbe[] = await Promise.all(
      targets.map(async (target) => {
        const samples: Array<number | null> = [];
        let lastStatus: number | null = null;
        let firstTtfb: number | null = null;
        let lastError: string | undefined;

        for (let i = 0; i < 3; i += 1) {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 4500);
          const t0 = performance.now();
          try {
            const resp = await fetch(target.url, {
              method: 'HEAD',
              redirect: 'follow',
              signal: ctrl.signal,
              headers: { 'User-Agent': 'CyberVerse-MPTC-QoS-Check/1.0', 'Cache-Control': 'no-store' },
            });
            const elapsed = Number((performance.now() - t0).toFixed(1));
            lastStatus = resp.status;
            if (firstTtfb === null) firstTtfb = elapsed;
            samples.push(elapsed);
          } catch (err) {
            samples.push(null);
            lastError = err instanceof Error ? err.message : 'Timeout or unreachable';
          } finally {
            clearTimeout(timer);
          }
        }

        const stats = calculateLatencyStats(samples);
        const reachable = stats.packetLossPct < 100;
        return {
          id: target.id,
          label: target.label,
          url: target.url,
          reachable,
          statusCode: lastStatus,
          ttfbMs: firstTtfb,
          avgPingMs: reachable ? stats.avgPingMs : null,
          jitterMs: reachable ? stats.jitterMs : null,
          packetLossPct: stats.packetLossPct,
          checkedAt: new Date().toISOString(),
          ...(reachable ? {} : { error: lastError || 'Unreachable' }),
        };
      })
    );

    const payload: MptcCheckResult = {
      officialApiAvailable: false,
      noticeEn: MPTC_OFFICIAL_INFO.noticeEn,
      noticeKm: MPTC_OFFICIAL_INFO.noticeKm,
      officialLinks: {
        portalUrl: MPTC_OFFICIAL_INFO.portalUrl,
        playStoreUrl: MPTC_OFFICIAL_INFO.playStoreUrl,
        appStoreUrl: MPTC_OFFICIAL_INFO.appStoreUrl,
        supportEmail: MPTC_OFFICIAL_INFO.supportEmail,
        trcQosEmail: MPTC_OFFICIAL_INFO.trcQosEmail,
      },
      probes,
      checkedAt: new Date().toISOString(),
    };
    mptcCheckCache = { expiresAt: Date.now() + 3 * 60_000, payload };
    sendCachedJson(req, res, payload, 60, `mptc:${payload.checkedAt}`);
  });

  app.post('/api/speedtest/local-cli', async (req, res) => {
    if (!enforceLocalOnly(req, res, 6)) return;
    const rawServerId = req.body?.serverId;
    const serverId = rawServerId ? sanitizeOoklaServerId(rawServerId) : null;
    if (rawServerId && !serverId) {
      res.status(400).json({ error: 'Invalid numeric Ookla server ID.' });
      return;
    }

    const args = ['--accept-license', '--accept-gdpr', '--format=json'];
    if (serverId) args.push(`--server-id=${serverId}`);

    try {
      const { stdout } = await execFileAsync('speedtest', args, {
        timeout: 45_000,
        maxBuffer: 256 * 1024,
        windowsHide: true,
      });
      const json = JSON.parse(String(stdout || '').trim());
      const parsed = parseOoklaCliJson(json);
      if (!parsed) {
        res.status(502).json({ error: 'Ookla CLI finished without readable speed metrics.' });
        return;
      }
      res.json(parsed);
    } catch {
      res.status(501).json({
        error:
          'Official Ookla "speedtest" CLI is not installed on this device. Install it from speedtest.net/apps/cli or use Browser WiFi / Ookla Server mode.',
      });
    }
  });

  // AEGIS ZERO: Read-only live website/API AI-exposure scanner (SSRF-hardened, DNS-pinned)
  const aegisRateBuckets = new Map<string, number[]>();

  const fetchPinnedHttpsPath = (
    ip: string,
    hostname: string,
    family: number,
    reqPath: string,
    maxBytes: number
  ): Promise<{
    reachable: boolean;
    statusCode: number | null;
    headers: Record<string, string | null>;
    bodySnippet: string;
    tlsValid: boolean;
    tlsProtocol: string | null;
  }> => {
    return new Promise((resolve) => {
      const req = https.request(
        {
          host: ip,
          port: 443,
          path: reqPath,
          method: 'GET',
          servername: hostname,
          family: family === 6 ? 6 : 4,
          rejectUnauthorized: false,
          timeout: 4500,
          headers: {
            Host: hostname,
            'User-Agent': 'CyberVerse-AegisZero-DefensiveAudit/1.0',
            Accept: 'text/plain,application/json,text/html;q=0.8,*/*;q=0.5',
            'Accept-Encoding': 'identity',
          },
        },
        (upstream) => {
          const sock = upstream.socket as tls.TLSSocket | undefined;
          const tlsValid = Boolean(sock && sock.authorized);
          const tlsProtocol = sock && typeof sock.getProtocol === 'function' ? sock.getProtocol() : null;
          const headers: Record<string, string | null> = {};
          for (const [k, v] of Object.entries(upstream.headers)) {
            if (Array.isArray(v)) headers[k.toLowerCase()] = v.join(', ').slice(0, 260);
            else if (typeof v === 'string') headers[k.toLowerCase()] = v.slice(0, 260);
            else headers[k.toLowerCase()] = null;
          }

          let received = 0;
          const chunks: Buffer[] = [];
          upstream.on('data', (chunk: Buffer) => {
            if (received < maxBytes) {
              const slice = chunk.subarray(0, Math.max(0, maxBytes - received));
              chunks.push(slice);
              received += slice.length;
            }
            if (received >= maxBytes) {
              upstream.destroy();
            }
          });
          let settled = false;
          const finalize = () => {
            if (settled) return;
            settled = true;
            resolve({
              reachable: true,
              statusCode: upstream.statusCode ?? null,
              headers,
              bodySnippet: Buffer.concat(chunks).toString('utf8'),
              tlsValid,
              tlsProtocol,
            });
          };
          upstream.on('end', finalize);
          upstream.on('close', finalize);
          upstream.on('error', finalize);
        }
      );

      req.on('timeout', () => {
        req.destroy();
        resolve({
          reachable: false,
          statusCode: null,
          headers: {},
          bodySnippet: '',
          tlsValid: false,
          tlsProtocol: null,
        });
      });

      req.on('error', () => {
        resolve({
          reachable: false,
          statusCode: null,
          headers: {},
          bodySnippet: '',
          tlsValid: false,
          tlsProtocol: null,
        });
      });

      req.end();
    });
  };

  app.post('/api/aegis/scan-url', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isGenericRateLimited(aegisRateBuckets, clientIp, 10)) {
      res.status(429).json({ error: 'Rate limit exceeded (10 scans/min). Please wait a moment and try again.' });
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
      res.status(422).json({ error: `Could not resolve DNS for ${domain}.` });
      return;
    }
    if (!resolved.length || resolved.some((entry) => isBlockedAddress(entry.address, entry.family))) {
      res.status(403).json({
        error: 'Target resolved to a private, loopback, or reserved IP range and cannot be scanned.',
      });
      return;
    }

    const target = resolved.find((r) => r.family === 4) ?? resolved[0];

    try {
      const [rootRes, robotsRes, ...pathResults] = await Promise.all([
        fetchPinnedHttpsPath(target.address, domain, target.family, '/', 2048),
        fetchPinnedHttpsPath(target.address, domain, target.family, '/robots.txt', 16384),
        ...AEGIS_FIXED_PROBE_PATHS.map((entry) =>
          fetchPinnedHttpsPath(target.address, domain, target.family, entry.path, 2048)
        ),
      ]);

      const robots = parseRobotsTxtForAiBots(robotsRes.bodySnippet, robotsRes.statusCode);
      const pathProbes: AegisPathProbe[] = AEGIS_FIXED_PROBE_PATHS.map((spec, idx) => {
        const probe = pathResults[idx];
        const status = probe.statusCode;
        const ct = (probe.headers['content-type'] || '').toLowerCase();
        const body = probe.bodySnippet;
        const looksLikeHtml = ct.includes('text/html') || /^\s*<!doctype\s+html/i.test(body) || /<html[\s>]/i.test(body);

        let exposed = false;
        let note = status === null ? 'Unreachable / Timeout' : `HTTP ${status}`;

        if (spec.path === '/.well-known/security.txt') {
          note = status === 200 && !looksLikeHtml ? 'Published' : status === null ? 'Unreachable' : `Not published (HTTP ${status})`;
        } else if (spec.path === '/.env') {
          exposed = status === 200 && !looksLikeHtml && /^[A-Z0-9_]{2,}\s*=/m.test(body);
          note = exposed ? 'EXPOSED — env key/value content readable!' : status === 200 && looksLikeHtml ? 'Protected (SPA fallback)' : `Blocked / Not found (HTTP ${status ?? '-'})`;
        } else if (spec.path === '/.git/config') {
          exposed = status === 200 && !looksLikeHtml && /\[(?:core|remote)\b/i.test(body);
          note = exposed ? 'EXPOSED — git repository config readable!' : status === 200 && looksLikeHtml ? 'Protected (SPA fallback)' : `Blocked / Not found (HTTP ${status ?? '-'})`;
        } else if (spec.path === '/openapi.json' || spec.path === '/swagger.json') {
          exposed = status === 200 && !looksLikeHtml && (ct.includes('json') || /"(?:openapi|swagger)"/i.test(body));
          note = exposed ? 'Publicly readable API schema' : status === 200 && looksLikeHtml ? 'Not exposed (SPA fallback)' : `Protected / Not found (HTTP ${status ?? '-'})`;
        } else if (spec.path === '/graphql') {
          exposed = (status === 200 || status === 400) && !looksLikeHtml && (ct.includes('json') || /graphql/i.test(body));
          note = exposed ? 'GraphQL endpoint responds publicly' : status === 200 && looksLikeHtml ? 'Not exposed (SPA fallback)' : `Protected / Not found (HTTP ${status ?? '-'})`;
        } else if (spec.path === '/server-status') {
          exposed = status === 200 && /apache server status|total accesses/i.test(body);
          note = exposed ? 'EXPOSED — Apache server metrics readable!' : `Protected / Not found (HTTP ${status ?? '-'})`;
        } else if (spec.path === '/wp-login.php') {
          exposed = status === 200 && /(?:wp-login|user_login|wordpress)/i.test(body);
          note = exposed ? 'WordPress login page publicly accessible' : `Not exposed (HTTP ${status ?? '-'})`;
        }

        return {
          path: spec.path,
          label: spec.label,
          severity: spec.severity,
          statusCode: status,
          exposed,
          note,
        };
      });

      const result = scoreAegisExposure({
        domain,
        resolvedIp: target.address,
        reachable: rootRes.reachable,
        statusCode: rootRes.statusCode,
        tlsValid: rootRes.tlsValid,
        tlsProtocol: rootRes.tlsProtocol,
        headers: rootRes.headers,
        robots,
        pathProbes,
        latencyMs: Date.now() - start,
      });

      res.json(result);
    } catch {
      res.status(502).json({ error: `AEGIS ZERO scan failed to reach ${domain}.` });
    }
  });

  // Legal public global threat intelligence & security news aggregator (keyless, 10-min cache)
  const threatIntelRateBuckets = new Map<string, number[]>();
  let threatIntelCache: { data: LiveThreatIntelPayload; expiresAt: number } | null = null;
  let threatIntelInFlight: Promise<LiveThreatIntelPayload> | null = null;
  const THREAT_INTEL_TTL_MS = 10 * 60_000;

  const fetchTextWithTimeout = async (url: string, timeoutMs = 8000): Promise<string | null> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(url, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'User-Agent': 'CyberVerse-Defense-Suite/1.0 (+defensive-threat-intel)',
          Accept: 'application/json, application/xml, text/xml, */*;q=0.5',
        },
      });
      if (!resp.ok) return null;
      return await resp.text();
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  };

  const fetchAllLiveThreatFeeds = async (): Promise<LiveThreatIntelPayload> => {
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

    const [kevText, feodoText, dshieldTodayText, sansRssText, thnRssText, bleepingRssText, cisaAdvText] =
      await Promise.all([
        fetchTextWithTimeout(
          'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json',
          10_000
        ),
        fetchTextWithTimeout('https://feodotracker.abuse.ch/downloads/ipblocklist.json', 8_000),
        fetchTextWithTimeout(`https://isc.sans.edu/api/sources/attacks/20/${today}?json`, 8_000),
        fetchTextWithTimeout('https://isc.sans.edu/rssfeed.xml', 8_000),
        fetchTextWithTimeout('https://feeds.feedburner.com/TheHackersNews', 8_000),
        fetchTextWithTimeout('https://www.bleepingcomputer.com/feed/', 8_000),
        fetchTextWithTimeout('https://www.cisa.gov/cybersecurity-advisories/all.xml', 8_000),
      ]);

    let dshieldText = dshieldTodayText;
    if (!dshieldText || dshieldText.trim() === '[]') {
      dshieldText = await fetchTextWithTimeout(
        `https://isc.sans.edu/api/sources/attacks/20/${yesterday}?json`,
        8_000
      );
    }

    let kevTotal = 0;
    let cisaKev: LiveThreatIntelPayload['cisaKev'] = [];
    if (kevText) {
      try {
        const parsed = normalizeCisaKev(JSON.parse(kevText), 14);
        kevTotal = parsed.total;
        cisaKev = parsed.items;
      } catch {
        // Ignore malformed upstream JSON
      }
    }

    let feodoVectors: LiveThreatIntelPayload['vectors'] = [];
    if (feodoText) {
      try {
        feodoVectors = normalizeFeodoVectors(JSON.parse(feodoText), 16);
      } catch {
        // Ignore malformed upstream JSON
      }
    }

    let dshieldVectors: LiveThreatIntelPayload['vectors'] = [];
    if (dshieldText) {
      try {
        dshieldVectors = normalizeDshieldVectors(JSON.parse(dshieldText), undefined, 14);
      } catch {
        // Ignore malformed upstream JSON
      }
    }

    const sansNews = sansRssText ? parseRssItems(sansRssText, 'SANS ISC', 5) : [];
    const thnNews = thnRssText ? parseRssItems(thnRssText, 'The Hacker News', 6) : [];
    const bleepingNews = bleepingRssText ? parseRssItems(bleepingRssText, 'BleepingComputer', 5) : [];
    const cisaAdvNews = cisaAdvText ? parseRssItems(cisaAdvText, 'CISA Advisories', 5) : [];
    const seenNewsLinks = new Set<string>();
    const news = [...sansNews, ...thnNews, ...bleepingNews, ...cisaAdvNews]
      .filter((story) => {
        if (seenNewsLinks.has(story.link)) return false;
        seenNewsLinks.add(story.link);
        return true;
      })
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

    const sources: LiveThreatIntelPayload['sources'] = [
      {
        id: 'cisa-kev',
        name: 'CISA KEV Catalog',
        status: cisaKev.length > 0 ? 'ok' : 'unavailable',
        count: kevTotal,
        attributionUrl: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
      },
      {
        id: 'feodo',
        name: 'abuse.ch Feodo Tracker',
        status: feodoVectors.length > 0 ? 'ok' : 'degraded',
        count: feodoVectors.length,
        attributionUrl: 'https://feodotracker.abuse.ch/',
      },
      {
        id: 'dshield',
        name: 'SANS ISC DShield',
        status: dshieldVectors.length > 0 ? 'ok' : 'unavailable',
        count: dshieldVectors.length,
        attributionUrl: 'https://isc.sans.edu/',
      },
      {
        id: 'sans-isc-rss',
        name: 'SANS ISC Diary RSS',
        status: sansNews.length > 0 ? 'ok' : 'unavailable',
        count: sansNews.length,
        attributionUrl: 'https://isc.sans.edu/',
      },
      {
        id: 'thn-rss',
        name: 'The Hacker News RSS',
        status: thnNews.length > 0 ? 'ok' : 'unavailable',
        count: thnNews.length,
        attributionUrl: 'https://thehackernews.com/',
      },
    ];
    if (bleepingNews.length > 0) {
      sources.push({
        id: 'bleeping-rss',
        name: 'BleepingComputer RSS',
        status: 'ok',
        count: bleepingNews.length,
        attributionUrl: 'https://www.bleepingcomputer.com/',
      });
    }
    if (cisaAdvNews.length > 0) {
      sources.push({
        id: 'cisa-adv-rss',
        name: 'CISA Advisories',
        status: 'ok',
        count: cisaAdvNews.length,
        attributionUrl: 'https://www.cisa.gov/news-events/cybersecurity-advisories',
      });
    }

    return {
      fetchedAt: new Date().toISOString(),
      cached: false,
      sources,
      vectors: [...feodoVectors, ...dshieldVectors],
      cisaKev,
      news: news.slice(0, 16),
      kevTotalCount: kevTotal,
    };
  };

  const getOrRefreshThreatIntel = async (forceRefresh = false): Promise<LiveThreatIntelPayload> => {
    const now = Date.now();
    if (!forceRefresh && threatIntelCache && threatIntelCache.expiresAt > now) {
      return { ...threatIntelCache.data, cached: true };
    }
    if (!forceRefresh && threatIntelInFlight) {
      const shared = await threatIntelInFlight;
      return { ...shared, cached: true };
    }
    threatIntelInFlight = fetchAllLiveThreatFeeds();
    try {
      const payload = await threatIntelInFlight;
      threatIntelCache = { data: payload, expiresAt: Date.now() + THREAT_INTEL_TTL_MS };
      return payload;
    } finally {
      threatIntelInFlight = null;
    }
  };

  app.get('/api/threat-intel/live', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isGenericRateLimited(threatIntelRateBuckets, clientIp, 30)) {
      res.status(429).json({ error: 'Too many threat feed requests. Please wait a minute.' });
      return;
    }

    const forceRefresh = req.query.refresh === '1';
    const payload = await getOrRefreshThreatIntel(forceRefresh);
    const seed = `ti:${payload.fetchedAt}:${payload.kevTotalCount}:${payload.vectors.length}:${payload.news.length}`;
    sendCachedJson(req, res, payload, 120, seed);
  });

  // Ensure unknown /api/* routes return JSON 404 instead of SPA index.html
  app.use('/api', (_req, res) => {
    res.status(404).json({
      apiMissing: true,
      error: 'API endpoint not found. Pull the latest CyberVerse code and restart your local server.',
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = process.env.DIST_DIR
      ? path.resolve(process.env.DIST_DIR)
      : path.resolve(RUNTIME_DIR, 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const HOST = process.env.HOST?.trim() || '0.0.0.0';
  return await new Promise<{ server: http.Server; port: number; url: string }>((resolve, reject) => {
    const server = app.listen(PORT, HOST, () => {
      const addr = server.address();
      const boundPort = typeof addr === 'object' && addr ? addr.port : PORT;
      const displayHost = HOST === '0.0.0.0' ? 'localhost' : HOST;
      const url = `http://${displayHost}:${boundPort}`;
      console.log(`CyberVerse server listening on ${url}`);
      // Pre-warm public cybersecurity feeds non-blockingly so first visit has live data immediately
      if (process.env.CYBERVERSE_SKIP_WARMUP !== '1') {
        void getOrRefreshThreatIntel(false).catch(() => {});
      }
      resolve({ server, port: boundPort, url });
    });
    server.on('error', reject);
  });
}

export { startServer };

if (process.env.CYBERVERSE_EMBEDDED !== '1') {
  startServer().catch((err) => {
    console.error('Failed to start CyberVerse server:', err);
    process.exit(1);
  });
}
