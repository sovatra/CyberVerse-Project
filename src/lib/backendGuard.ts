export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

/**
 * Bounded, self-pruning sliding-window rate limiter preventing unbounded Map memory growth
 * under high-volume or rotating-IP traffic.
 */
export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, number[]>();
  private readonly maxKeys: number;
  private opsSincePrune = 0;

  constructor(maxKeys = 5000) {
    this.maxKeys = Math.max(100, maxKeys);
  }

  check(
    scope: string,
    clientKey: string,
    limit: number,
    windowMs = 60_000,
    now = Date.now()
  ): RateLimitDecision {
    const key = `${scope}:${clientKey || 'unknown'}`;
    const prev = this.buckets.get(key) ?? [];
    const active = prev.filter((ts) => now - ts < windowMs);

    this.opsSincePrune += 1;
    if (this.opsSincePrune >= 200 || this.buckets.size > this.maxKeys) {
      this.prune(windowMs, now);
      this.opsSincePrune = 0;
    }

    if (active.length >= limit) {
      this.buckets.set(key, active);
      const oldest = active[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
      return {
        allowed: false,
        remaining: 0,
        retryAfterSec,
      };
    }

    active.push(now);
    this.buckets.set(key, active);
    if (this.buckets.size > this.maxKeys) {
      this.prune(windowMs, now);
    }
    return {
      allowed: true,
      remaining: Math.max(0, limit - active.length),
      retryAfterSec: 0,
    };
  }

  prune(windowMs = 60_000, now = Date.now()): number {
    let removed = 0;
    for (const [key, timestamps] of this.buckets.entries()) {
      const fresh = timestamps.filter((ts) => now - ts < windowMs);
      if (fresh.length === 0) {
        this.buckets.delete(key);
        removed += 1;
      } else if (fresh.length !== timestamps.length) {
        this.buckets.set(key, fresh);
      }
    }
    // Hard cap oldest keys if still exceeding maxKeys
    if (this.buckets.size > this.maxKeys) {
      const excess = this.buckets.size - this.maxKeys;
      let dropped = 0;
      for (const key of this.buckets.keys()) {
        this.buckets.delete(key);
        dropped += 1;
        removed += 1;
        if (dropped >= excess) break;
      }
    }
    return removed;
  }

  size(): number {
    return this.buckets.size;
  }
}

export interface DefensiveHeaders {
  'X-Content-Type-Options': string;
  'Referrer-Policy': string;
  'Permissions-Policy': string;
  'X-DNS-Prefetch-Control': string;
  'Cross-Origin-Opener-Policy': string;
  'Strict-Transport-Security'?: string;
}

/**
 * Generates baseline defensive HTTP response headers safe for embedded web-app frames
 * (deliberately omits X-Frame-Options so iframe preview hosts continue working cleanly).
 */
export function buildDefensiveSecurityHeaders(isHttpsProduction: boolean): DefensiveHeaders {
  const headers: DefensiveHeaders = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'X-DNS-Prefetch-Control': 'off',
    'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  };
  if (isHttpsProduction) {
    headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
  }
  return headers;
}

/**
 * Checks whether a request hostname represents a local development or AI Studio preview host.
 */
export function isPreviewOrLocalHostname(hostname: string): boolean {
  const host = (hostname || '').trim().toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host.startsWith('ais-dev-') ||
    host.startsWith('ais-pre-')
  );
}

/**
 * Sanitizes host telemetry when accessed via a remote web-app deployment so server container
 * hostnames, MAC addresses, and internal IPv4/IPv6 addresses are never disclosed publicly.
 */
export function redactSystemTelemetryForRemote<
  T extends {
    hostname: string;
    interfaces: Array<{
      name: string;
      family: 'IPv4' | 'IPv6';
      address: string;
      netmask: string;
      mac: string;
      internal: boolean;
    }>;
  },
>(payload: T, isDirectLocalhost: boolean): T & { scope: 'local-host' | 'cloud-web-runtime' } {
  if (isDirectLocalhost) {
    return { ...payload, scope: 'local-host' };
  }
  return {
    ...payload,
    hostname: 'cyberverse-web-runtime',
    interfaces: payload.interfaces
      .filter((iface) => iface.internal)
      .slice(0, 2)
      .map((iface) => ({
        ...iface,
        address: iface.family === 'IPv4' ? '127.0.0.1' : '::1',
        mac: '00:00:00:00:00:00',
        netmask: iface.family === 'IPv4' ? '255.0.0.0' : 'ffff:ffff:ffff:ffff::',
      })),
    scope: 'cloud-web-runtime',
  };
}
