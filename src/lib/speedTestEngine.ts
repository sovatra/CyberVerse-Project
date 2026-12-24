export type SpeedTestProvider = 'cloudflare' | 'ookla' | 'mptc';

export type StreamingQuality = '4K UHD' | '1080p HD' | '720p HD' | '480p SD' | 'Poor';

export interface SpeedTestServer {
  id: string;
  sponsor: string;
  name: string;
  country: string;
  cc: string;
  host: string;
  distanceKm: number | null;
}

export interface MptcEndpointProbe {
  id: 'mptc-portal' | 'trc-portal';
  label: string;
  url: string;
  reachable: boolean;
  statusCode: number | null;
  ttfbMs: number | null;
  avgPingMs: number | null;
  jitterMs: number | null;
  packetLossPct: number;
  checkedAt: string;
  error?: string;
}

export interface MptcCheckResult {
  officialApiAvailable: false;
  noticeEn: string;
  noticeKm: string;
  officialLinks: {
    portalUrl: string;
    playStoreUrl: string;
    appStoreUrl: string;
    supportEmail: string;
    trcQosEmail: string;
  };
  probes: MptcEndpointProbe[];
  checkedAt: string;
}

export interface SpeedTestResult {
  id: string;
  provider: SpeedTestProvider;
  serverLabel: string;
  serverLocation: string;
  ispOrEdge: string;
  downloadMbps: number;
  uploadMbps: number;
  pingMs: number;
  jitterMs: number;
  packetLossPct: number;
  webTtfbMs: number | null;
  streamingQuality: StreamingQuality;
  score: number; // 0-100 QoS score
  testedFrom: 'browser' | 'server' | 'local-cli';
  checkedAt: string;
}

export const MPTC_OFFICIAL_INFO = {
  portalUrl: 'https://www.mptc.gov.kh',
  playStoreUrl: 'https://play.google.com/store/apps/details?id=kh.gov.mptc.speedtest',
  appStoreUrl: 'https://apps.apple.com/kh/app/mptc-speed-test/id1547710190',
  supportEmail: 'speedtest@mptc.gov.kh',
  trcQosEmail: 'qos@trc.gov.kh',
  noticeEn:
    'MPTC Speed Test (Cambodia) does not publish an open third-party API. This panel performs live reachability, TTFB, latency, and jitter probes against official mptc.gov.kh / trc.gov.kh portals, pairs them with real measured WiFi throughput, and generates a TRC QoS report you can email or compare with the official mobile app.',
  noticeKm:
    'កម្មវិធី MPTC Speed Test របស់ក្រសួងប្រៃសណីយ៍ និងទូរគមនាគមន៍ មិនមានបើក Public API សម្រាប់កម្មវិធីភាគីទីបីឡើយ។ ផ្ទាំងនេះធ្វើការវាស់ស្ទង់ការភ្ជាប់, TTFB, Latency និង Jitter ពិតប្រាកដទៅកាន់គេហទំព័រផ្លូវការ mptc.gov.kh / trc.gov.kh រួមជាមួយល្បឿន WiFi ពិត និងបង្កើតរបាយការណ៍ QoS សម្រាប់ផ្ញើទៅ TRC ឬប្រៀបធៀបជាមួយ App ផ្លូវការ។',
} as const;

export function calculateMbps(bytes: number, durationMs: number): number {
  if (!Number.isFinite(bytes) || !Number.isFinite(durationMs) || bytes <= 0 || durationMs <= 0) {
    return 0;
  }
  const bits = bytes * 8;
  const seconds = durationMs / 1000;
  const mbps = bits / seconds / 1_000_000;
  return Number(Math.max(0, Math.min(100000, mbps)).toFixed(2));
}

export function calculateLatencyStats(samplesMs: Array<number | null>): {
  avgPingMs: number;
  minPingMs: number;
  maxPingMs: number;
  jitterMs: number;
  packetLossPct: number;
} {
  if (!Array.isArray(samplesMs) || samplesMs.length === 0) {
    return { avgPingMs: 0, minPingMs: 0, maxPingMs: 0, jitterMs: 0, packetLossPct: 100 };
  }
  const valid = samplesMs.filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0);
  const lost = samplesMs.length - valid.length;
  const packetLossPct = Number(((lost / samplesMs.length) * 100).toFixed(1));
  if (valid.length === 0) {
    return { avgPingMs: 0, minPingMs: 0, maxPingMs: 0, jitterMs: 0, packetLossPct };
  }
  const sum = valid.reduce((a, b) => a + b, 0);
  const avgPingMs = Number((sum / valid.length).toFixed(1));
  const minPingMs = Number(Math.min(...valid).toFixed(1));
  const maxPingMs = Number(Math.max(...valid).toFixed(1));

  let diffSum = 0;
  for (let i = 1; i < valid.length; i += 1) {
    diffSum += Math.abs(valid[i] - valid[i - 1]);
  }
  const jitterMs = valid.length > 1 ? Number((diffSum / (valid.length - 1)).toFixed(1)) : 0;

  return { avgPingMs, minPingMs, maxPingMs, jitterMs, packetLossPct };
}

export function classifyStreamingQuality(downloadMbps: number): StreamingQuality {
  if (downloadMbps >= 25) return '4K UHD';
  if (downloadMbps >= 10) return '1080p HD';
  if (downloadMbps >= 5) return '720p HD';
  if (downloadMbps >= 1.5) return '480p SD';
  return 'Poor';
}

export function computeQosScore(params: {
  downloadMbps: number;
  uploadMbps: number;
  pingMs: number;
  jitterMs: number;
  packetLossPct: number;
}): number {
  const { downloadMbps, uploadMbps, pingMs, jitterMs, packetLossPct } = params;
  // Weighted score reflecting broadband & WiFi QoS (0-100)
  const dlScore = Math.min(40, (Math.max(0, downloadMbps) / 100) * 40);
  const ulScore = Math.min(25, (Math.max(0, uploadMbps) / 50) * 25);
  const pingPenalty = Math.min(20, Math.max(0, pingMs - 10) * 0.22);
  const pingScore = Math.max(0, 20 - pingPenalty);
  const jitterPenalty = Math.min(8, Math.max(0, jitterMs - 2) * 0.35);
  const lossPenalty = Math.min(25, Math.max(0, packetLossPct) * 2.5);
  const stabilityScore = Math.max(0, 15 - jitterPenalty - lossPenalty);
  return Math.max(0, Math.min(100, Math.round(dlScore + ulScore + pingScore + stabilityScore)));
}

export function sanitizeSpeedtestSearchQuery(raw: unknown): string {
  if (typeof raw !== 'string') return 'Cambodia';
  const cleaned = raw.replace(/[^A-Za-z0-9\s-]/g, '').trim().slice(0, 40);
  return cleaned || 'Cambodia';
}

export function sanitizeOoklaServerId(raw: unknown): string | null {
  if (typeof raw === 'number' && Number.isInteger(raw) && raw > 0) {
    const s = String(raw);
    return /^\d{1,8}$/.test(s) ? s : null;
  }
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return /^\d{1,8}$/.test(trimmed) ? trimmed : null;
}

export function isAllowedOoklaHost(host: string): boolean {
  if (!host || typeof host !== 'string') return false;
  const trimmed = host.trim().toLowerCase();
  if (trimmed.length > 180) return false;
  // Must be hostname or hostname:port (no path, query, scheme, userinfo)
  if (!/^[a-z0-9.-]+(:\d{2,5})?$/.test(trimmed)) return false;
  const [hostname, portStr] = trimmed.split(':');
  if (!hostname || !hostname.includes('.') || hostname.startsWith('.') || hostname.endsWith('.')) {
    return false;
  }
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)
  ) {
    return false;
  }
  if (portStr) {
    const port = Number.parseInt(portStr, 10);
    if (port !== 443 && port !== 8080) return false;
  }
  return true;
}

export function normalizeOoklaServerList(rawList: unknown): SpeedTestServer[] {
  if (!Array.isArray(rawList)) return [];
  const results: SpeedTestServer[] = [];
  const seen = new Set<string>();
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const id = sanitizeOoklaServerId(obj.id);
    const host = typeof obj.host === 'string' ? obj.host.trim() : '';
    if (!id || seen.has(id) || !isAllowedOoklaHost(host)) continue;
    seen.add(id);
    const dist = typeof obj.distance === 'number' && Number.isFinite(obj.distance) ? Math.round(obj.distance) : null;
    results.push({
      id,
      sponsor: typeof obj.sponsor === 'string' ? obj.sponsor.trim().slice(0, 80) : 'Speedtest Server',
      name: typeof obj.name === 'string' ? obj.name.trim().slice(0, 60) : 'Unknown City',
      country: typeof obj.country === 'string' ? obj.country.trim().slice(0, 60) : '',
      cc: typeof obj.cc === 'string' ? obj.cc.trim().slice(0, 6).toUpperCase() : '',
      host,
      distanceKm: dist,
    });
    if (results.length >= 30) break;
  }
  return results;
}

export function parseOoklaCliJson(raw: unknown): SpeedTestResult | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const dlObj = (obj.download && typeof obj.download === 'object' ? obj.download : {}) as Record<string, unknown>;
  const ulObj = (obj.upload && typeof obj.upload === 'object' ? obj.upload : {}) as Record<string, unknown>;
  const pingObj = (obj.ping && typeof obj.ping === 'object' ? obj.ping : {}) as Record<string, unknown>;
  const srvObj = (obj.server && typeof obj.server === 'object' ? obj.server : {}) as Record<string, unknown>;

  // Official Ookla CLI reports bandwidth in bytes per second
  const dlBytesPerSec = typeof dlObj.bandwidth === 'number' ? dlObj.bandwidth : 0;
  const ulBytesPerSec = typeof ulObj.bandwidth === 'number' ? ulObj.bandwidth : 0;
  const downloadMbps = Number(((dlBytesPerSec * 8) / 1_000_000).toFixed(2));
  const uploadMbps = Number(((ulBytesPerSec * 8) / 1_000_000).toFixed(2));
  const pingMs = Number((typeof pingObj.latency === 'number' ? pingObj.latency : 0).toFixed(1));
  const jitterMs = Number((typeof pingObj.jitter === 'number' ? pingObj.jitter : 0).toFixed(1));
  const packetLossPct = Number((typeof obj.packetLoss === 'number' ? obj.packetLoss : 0).toFixed(1));

  if (downloadMbps <= 0 && uploadMbps <= 0 && pingMs <= 0) return null;

  const sponsor = typeof srvObj.name === 'string' ? srvObj.name : 'Ookla Server';
  const loc = [srvObj.location, srvObj.country].filter((v): v is string => typeof v === 'string' && v.length > 0).join(', ');
  const isp = typeof obj.isp === 'string' ? obj.isp : sponsor;

  return {
    id: `SPD-${Date.now().toString(36).toUpperCase()}`,
    provider: 'ookla',
    serverLabel: sponsor.slice(0, 80),
    serverLocation: (loc || 'Auto-selected').slice(0, 80),
    ispOrEdge: isp.slice(0, 80),
    downloadMbps,
    uploadMbps,
    pingMs,
    jitterMs,
    packetLossPct,
    webTtfbMs: null,
    streamingQuality: classifyStreamingQuality(downloadMbps),
    score: computeQosScore({ downloadMbps, uploadMbps, pingMs, jitterMs, packetLossPct }),
    testedFrom: 'local-cli',
    checkedAt: typeof obj.timestamp === 'string' ? obj.timestamp : new Date().toISOString(),
  };
}

export function buildMptcQosReportText(
  result: SpeedTestResult | null,
  mptcCheck: MptcCheckResult | null
): string {
  const lines: string[] = [
    'CyberVerse — WiFi / Broadband QoS Measurement Report',
    `Generated: ${new Date().toISOString()}`,
    '------------------------------------------------------------',
  ];
  if (result) {
    lines.push(
      `Provider Mode: ${result.provider.toUpperCase()} (${result.testedFrom})`,
      `Server / Edge: ${result.serverLabel} (${result.serverLocation})`,
      `ISP / Network: ${result.ispOrEdge}`,
      `Download Speed: ${result.downloadMbps} Mbps`,
      `Upload Speed: ${result.uploadMbps} Mbps`,
      `Ping Latency: ${result.pingMs} ms`,
      `Jitter: ${result.jitterMs} ms`,
      `Packet Loss: ${result.packetLossPct}%`,
      `Web TTFB: ${result.webTtfbMs !== null ? `${result.webTtfbMs} ms` : 'N/A'}`,
      `Streaming Quality: ${result.streamingQuality}`,
      `Overall QoS Score: ${result.score}/100`,
      `Measured At: ${result.checkedAt}`
    );
  } else {
    lines.push('No throughput test recorded yet.');
  }

  if (mptcCheck && mptcCheck.probes.length > 0) {
    lines.push('', 'Official Cambodia Telecom Endpoint Probes:');
    for (const p of mptcCheck.probes) {
      lines.push(
        `- ${p.label} (${p.url}): ${p.reachable ? 'Reachable' : 'Unreachable'} | HTTP ${p.statusCode ?? 'N/A'} | Ping ${p.avgPingMs ?? 'N/A'} ms | Jitter ${p.jitterMs ?? 'N/A'} ms | Loss ${p.packetLossPct}% | TTFB ${p.ttfbMs ?? 'N/A'} ms`
      );
    }
  }

  lines.push(
    '',
    'Official Contacts:',
    `- MPTC Speed Test Support: ${MPTC_OFFICIAL_INFO.supportEmail}`,
    `- TRC Quality of Service (QoS) Reporting: ${MPTC_OFFICIAL_INFO.trcQosEmail}`,
    `- MPTC Portal: ${MPTC_OFFICIAL_INFO.portalUrl}`
  );
  return lines.join('\n');
}
