import { MAC_OUI_DATABASE, type ItsPermission, type ItsRepairAction } from './itsProData';

export interface Ipv4SubnetResult {
  valid: boolean;
  error?: string;
  ip: string;
  prefix: number;
  subnetMask: string;
  wildcardMask: string;
  networkAddress: string;
  broadcastAddress: string;
  firstUsable: string;
  lastUsable: string;
  totalHosts: number;
  usableHosts: number;
  ipClass: 'A' | 'B' | 'C' | 'D (Multicast)' | 'E (Reserved)';
  scope: 'Private (RFC 1918)' | 'Loopback' | 'Link-Local' | 'CGNAT' | 'Public' | 'Multicast' | 'Reserved';
  ipBinary: string;
  maskBinary: string;
  networkBinary: string;
}

function ipToUint32(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const n = Number.parseInt(part, 10);
    if (n < 0 || n > 255) return null;
    value = ((value << 8) | n) >>> 0;
  }
  return value >>> 0;
}

function uint32ToIp(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

function uint32ToBinary(n: number): string {
  return [
    ((n >>> 24) & 255).toString(2).padStart(8, '0'),
    ((n >>> 16) & 255).toString(2).padStart(8, '0'),
    ((n >>> 8) & 255).toString(2).padStart(8, '0'),
    (n & 255).toString(2).padStart(8, '0'),
  ].join('.');
}

function classifyScope(firstOctet: number, secondOctet: number): Ipv4SubnetResult['scope'] {
  if (firstOctet === 10) return 'Private (RFC 1918)';
  if (firstOctet === 172 && secondOctet >= 16 && secondOctet <= 31) return 'Private (RFC 1918)';
  if (firstOctet === 192 && secondOctet === 168) return 'Private (RFC 1918)';
  if (firstOctet === 127) return 'Loopback';
  if (firstOctet === 169 && secondOctet === 254) return 'Link-Local';
  if (firstOctet === 100 && secondOctet >= 64 && secondOctet <= 127) return 'CGNAT';
  if (firstOctet >= 224 && firstOctet <= 239) return 'Multicast';
  if (firstOctet >= 240) return 'Reserved';
  return 'Public';
}

function classifyClass(firstOctet: number): Ipv4SubnetResult['ipClass'] {
  if (firstOctet <= 127) return 'A';
  if (firstOctet <= 191) return 'B';
  if (firstOctet <= 223) return 'C';
  if (firstOctet <= 239) return 'D (Multicast)';
  return 'E (Reserved)';
}

export function calculateIpv4Subnet(input: string, fallbackPrefix = 24): Ipv4SubnetResult {
  const trimmed = input.trim();
  const [ipPart, prefixPart] = trimmed.split('/');
  const prefix =
    prefixPart !== undefined && prefixPart !== ''
      ? /^\d+$/.test(prefixPart)
        ? Number.parseInt(prefixPart, 10)
        : Number.NaN
      : fallbackPrefix;

  const ipInt = ipToUint32(ipPart || '');
  if (ipInt === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
    return {
      valid: false,
      error: 'Enter a valid IPv4 CIDR (e.g. 192.168.1.10/24).',
      ip: ipPart || '',
      prefix: Number.isInteger(prefix) ? prefix : 24,
      subnetMask: '—',
      wildcardMask: '—',
      networkAddress: '—',
      broadcastAddress: '—',
      firstUsable: '—',
      lastUsable: '—',
      totalHosts: 0,
      usableHosts: 0,
      ipClass: 'C',
      scope: 'Private (RFC 1918)',
      ipBinary: '',
      maskBinary: '',
      networkBinary: '',
    };
  }

  const maskInt = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const wildcardInt = (~maskInt) >>> 0;
  const networkInt = (ipInt & maskInt) >>> 0;
  const broadcastInt = (networkInt | wildcardInt) >>> 0;
  const totalHosts = 2 ** (32 - prefix);
  const usableHosts = prefix === 32 ? 1 : prefix === 31 ? 2 : Math.max(0, totalHosts - 2);
  const firstUsableInt = prefix >= 31 ? networkInt : (networkInt + 1) >>> 0;
  const lastUsableInt = prefix >= 31 ? broadcastInt : (broadcastInt - 1) >>> 0;
  const firstOctet = (ipInt >>> 24) & 255;
  const secondOctet = (ipInt >>> 16) & 255;

  return {
    valid: true,
    ip: uint32ToIp(ipInt),
    prefix,
    subnetMask: uint32ToIp(maskInt),
    wildcardMask: uint32ToIp(wildcardInt),
    networkAddress: uint32ToIp(networkInt),
    broadcastAddress: uint32ToIp(broadcastInt),
    firstUsable: uint32ToIp(firstUsableInt),
    lastUsable: uint32ToIp(lastUsableInt),
    totalHosts,
    usableHosts,
    ipClass: classifyClass(firstOctet),
    scope: classifyScope(firstOctet, secondOctet),
    ipBinary: uint32ToBinary(ipInt),
    maskBinary: uint32ToBinary(maskInt),
    networkBinary: uint32ToBinary(networkInt),
  };
}

export type CctvBrand = 'hikvision' | 'dahua' | 'uniview' | 'tapo' | 'reolink' | 'axis' | 'onvif';

export interface RtspOptions {
  brand: CctvBrand;
  host: string;
  port?: number;
  username: string;
  password: string;
  channel?: number;
  stream?: 'main' | 'sub';
}

export interface RtspOutput {
  url: string;
  redactedUrl: string;
  vlcCmd: string;
  ffmpegProbeCmd: string;
  optionsProbeCmd: string;
}

export function buildRtspUrl(opts: RtspOptions): RtspOutput {
  const host = (opts.host || '192.168.1.64').trim().replace(/^rtsp:\/\//i, '').replace(/\/.*$/, '');
  const port = Number.isFinite(opts.port) && (opts.port ?? 0) > 0 ? Math.round(opts.port!) : 554;
  const ch = Math.max(1, Math.round(opts.channel ?? 1));
  const isSub = opts.stream === 'sub';
  const userEnc = encodeURIComponent((opts.username || 'admin').trim());
  const passEnc = encodeURIComponent(opts.password || '');
  const authPrefix = opts.password ? `${userEnc}:${passEnc}@` : `${userEnc}@`;
  const redactedPrefix = `${userEnc}:***@`;

  let path = `/Streaming/Channels/${ch}${isSub ? '02' : '01'}`;
  switch (opts.brand) {
    case 'hikvision':
      path = `/Streaming/Channels/${ch}${isSub ? '02' : '01'}`;
      break;
    case 'dahua':
      path = `/cam/realmonitor?channel=${ch}&subtype=${isSub ? 1 : 0}`;
      break;
    case 'uniview':
      path = `/unicast/c${ch}/s${isSub ? 1 : 0}/live`;
      break;
    case 'tapo':
      path = isSub ? '/stream2' : '/stream1';
      break;
    case 'reolink':
      path = `/h264Preview_${String(ch).padStart(2, '0')}_${isSub ? 'sub' : 'main'}`;
      break;
    case 'axis':
      path = `/axis-media/media.amp?camera=${ch}&videocodec=h264`;
      break;
    case 'onvif':
      path = isSub ? `/onvif${ch}/profile2` : `/onvif${ch}/profile1`;
      break;
  }

  const base = `${host}:${port}${path}`;
  const url = `rtsp://${authPrefix}${base}`;
  const redactedUrl = `rtsp://${redactedPrefix}${base}`;

  return {
    url,
    redactedUrl,
    vlcCmd: `vlc "${url}"`,
    ffmpegProbeCmd: `ffprobe -v error -rtsp_transport tcp -show_streams "${url}"`,
    optionsProbeCmd: `printf "OPTIONS rtsp://${host}:${port}${path} RTSP/1.0\\r\\nCSeq: 1\\r\\n\\r\\n" | nc -w 3 ${host} ${port}`,
  };
}

export interface CctvStorageResult {
  totalGigabytes: number;
  totalTerabytes: number;
  dailyGigabytes: number;
  recommendedDriveTb: number;
  bitratePerCamMbps: number;
}

export function calculateCctvStorage(params: {
  cameras: number;
  bitrateMbps: number;
  hoursPerDay: number;
  days: number;
}): CctvStorageResult {
  const cameras = Math.max(1, Math.min(512, Math.round(params.cameras || 1)));
  const bitrateMbps = Math.max(0.1, Math.min(50, Number(params.bitrateMbps) || 2));
  const hoursPerDay = Math.max(1, Math.min(24, Number(params.hoursPerDay) || 24));
  const days = Math.max(1, Math.min(365, Math.round(params.days || 30)));

  // Megabits/sec -> Megabytes/sec (/8) -> Gigabytes/hour (*3600 / 1000 decimal HDD GB)
  const gbPerCamHour = (bitrateMbps / 8) * 3.6;
  const dailyGigabytes = gbPerCamHour * hoursPerDay * cameras;
  const totalGigabytes = dailyGigabytes * days;
  const totalTerabytes = totalGigabytes / 1000;

  const standardSizes = [1, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 48, 64];
  const recommendedDriveTb =
    standardSizes.find((s) => s >= totalTerabytes * 1.1) ?? Math.ceil(totalTerabytes * 1.15);

  return {
    totalGigabytes: Number(totalGigabytes.toFixed(1)),
    totalTerabytes: Number(totalTerabytes.toFixed(2)),
    dailyGigabytes: Number(dailyGigabytes.toFixed(1)),
    recommendedDriveTb,
    bitratePerCamMbps: bitrateMbps,
  };
}

export interface PoeBudgetResult {
  requiredWatts: number;
  switchBudgetWatts: number;
  headroomWatts: number;
  utilizationPct: number;
  overloaded: boolean;
  warning: boolean;
}

export function calculatePoeBudget(params: {
  cameras: number;
  wattsPerCamera: number;
  switchBudgetWatts: number;
}): PoeBudgetResult {
  const cameras = Math.max(0, Math.round(params.cameras || 0));
  const wattsPerCamera = Math.max(0, Number(params.wattsPerCamera) || 0);
  const switchBudgetWatts = Math.max(1, Number(params.switchBudgetWatts) || 120);

  const requiredWatts = Number((cameras * wattsPerCamera).toFixed(1));
  const headroomWatts = Number((switchBudgetWatts - requiredWatts).toFixed(1));
  const utilizationPct = Number(((requiredWatts / switchBudgetWatts) * 100).toFixed(1));
  return {
    requiredWatts,
    switchBudgetWatts,
    headroomWatts,
    utilizationPct,
    overloaded: requiredWatts > switchBudgetWatts,
    warning: requiredWatts > switchBudgetWatts * 0.8 && requiredWatts <= switchBudgetWatts,
  };
}

export function lookupMacOui(rawMac: string): {
  normalizedPrefix: string;
  vendor: string;
  category: 'CCTV' | 'Network' | 'Endpoint' | 'Unknown';
} {
  const hex = rawMac.replace(/[^a-fA-F0-9]/g, '').toUpperCase();
  if (hex.length < 6) {
    return { normalizedPrefix: '', vendor: 'Enter at least 6 hex digits (e.g. 44:47:CC)', category: 'Unknown' };
  }
  const normalizedPrefix = `${hex.slice(0, 2)}:${hex.slice(2, 4)}:${hex.slice(4, 6)}`;
  const match = MAC_OUI_DATABASE.find((entry) => entry.prefix === normalizedPrefix);
  if (!match) {
    return { normalizedPrefix, vendor: 'Not in built-in camera/network OUI database', category: 'Unknown' };
  }
  return { normalizedPrefix, vendor: match.vendor, category: match.category };
}

export interface ExtensionTrapResult {
  fileName: string;
  risk: 'critical' | 'high' | 'medium' | 'low';
  doubleExtension: boolean;
  rtlOverride: boolean;
  executableExtension: boolean;
  reasons: string[];
}

const EXEC_EXTS = new Set([
  'exe', 'scr', 'bat', 'cmd', 'ps1', 'vbs', 'js', 'jse', 'wsf', 'hta', 'msi', 'com', 'pif', 'lnk', 'reg', 'dll', 'sh', 'apk',
]);
const DOC_EXTS = new Set([
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'jpg', 'jpeg', 'png', 'gif', 'txt', 'csv', 'zip', 'rar', 'mp4',
]);

export function inspectFileExtensionTrap(rawName: string): ExtensionTrapResult {
  const fileName = rawName.trim();
  const reasons: string[] = [];
  const rtlOverride = /[\u202A-\u202E\u2066-\u2069]/.test(fileName);
  if (rtlOverride) {
    reasons.push('Contains Unicode Right-to-Left (RTL) override character used to disguise executable extensions.');
  }

  const parts = fileName.toLowerCase().split('.').filter(Boolean);
  const lastExt = parts.length >= 2 ? parts[parts.length - 1] : '';
  const prevExt = parts.length >= 3 ? parts[parts.length - 2] : '';

  const executableExtension = EXEC_EXTS.has(lastExt);
  const doubleExtension = parts.length >= 3 && executableExtension && DOC_EXTS.has(prevExt);

  if (doubleExtension) {
    reasons.push(`Double-extension trap detected (.${prevExt}.${lastExt}): looks like a document but executes code.`);
  } else if (executableExtension) {
    reasons.push(`Executable or script extension (.${lastExt}) — verify digital signature & SHA-256 before opening.`);
  }

  if (/\s{4,}/.test(fileName)) {
    reasons.push('Contains suspicious excessive whitespace padding designed to hide the real file extension.');
  }

  const risk: ExtensionTrapResult['risk'] =
    doubleExtension || rtlOverride
      ? 'critical'
      : executableExtension
        ? 'high'
        : reasons.length > 0
          ? 'medium'
          : 'low';

  if (reasons.length === 0) {
    reasons.push('No deceptive extension or RTL spoof detected (still scan unknown files with Defender).');
  }

  return { fileName, risk, doubleExtension, rtlOverride, executableExtension, reasons };
}

export type MagicCategory = 'executable' | 'script' | 'archive' | 'document' | 'image' | 'unknown';

export interface MagicByteResult {
  fileName: string;
  detectedFormat: string;
  detectedCategory: MagicCategory;
  expectedCategory: MagicCategory;
  spoofed: boolean;
  risk: 'critical' | 'high' | 'medium' | 'low';
  hexPreview: string;
  explanation: string;
}

const EXT_CATEGORY_MAP: Record<string, MagicCategory> = {
  pdf: 'document',
  doc: 'document',
  docx: 'archive',
  xls: 'document',
  xlsx: 'archive',
  ppt: 'document',
  pptx: 'archive',
  odt: 'archive',
  txt: 'document',
  csv: 'document',
  rtf: 'document',
  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  gif: 'image',
  webp: 'image',
  bmp: 'image',
  zip: 'archive',
  apk: 'archive',
  jar: 'archive',
  exe: 'executable',
  dll: 'executable',
  sys: 'executable',
  scr: 'executable',
  msi: 'executable',
  elf: 'executable',
  so: 'executable',
  dex: 'executable',
  sh: 'script',
  bash: 'script',
  zsh: 'script',
  ps1: 'script',
};

function matchesPrefix(bytes: Uint8Array, seq: number[]): boolean {
  if (bytes.length < seq.length) return false;
  for (let i = 0; i < seq.length; i += 1) {
    if (bytes[i] !== seq[i]) return false;
  }
  return true;
}

export function detectMagicBytes(bytes: Uint8Array, rawFileName: string): MagicByteResult {
  const fileName = rawFileName.trim();
  const ext = fileName.includes('.') ? (fileName.toLowerCase().split('.').pop() ?? '') : '';
  const expectedCategory: MagicCategory = EXT_CATEGORY_MAP[ext] ?? 'unknown';
  const hexPreview = Array.from(bytes.slice(0, 8))
    .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
    .join(' ');

  let detectedFormat = 'Unknown / Plain Text';
  let detectedCategory: MagicCategory = 'unknown';

  if (matchesPrefix(bytes, [0x4d, 0x5a])) {
    detectedFormat = 'Windows PE Executable (MZ)';
    detectedCategory = 'executable';
  } else if (matchesPrefix(bytes, [0x7f, 0x45, 0x4c, 0x46])) {
    detectedFormat = 'Linux ELF Binary (\\x7FELF)';
    detectedCategory = 'executable';
  } else if (
    matchesPrefix(bytes, [0xfe, 0xed, 0xfa, 0xce]) ||
    matchesPrefix(bytes, [0xfe, 0xed, 0xfa, 0xcf]) ||
    matchesPrefix(bytes, [0xcf, 0xfa, 0xed, 0xfe]) ||
    matchesPrefix(bytes, [0xce, 0xfa, 0xed, 0xfe]) ||
    matchesPrefix(bytes, [0xca, 0xfe, 0xba, 0xbe])
  ) {
    detectedFormat = 'macOS Mach-O / Java Binary';
    detectedCategory = 'executable';
  } else if (matchesPrefix(bytes, [0x64, 0x65, 0x78, 0x0a])) {
    detectedFormat = 'Android Dalvik Executable (DEX)';
    detectedCategory = 'executable';
  } else if (matchesPrefix(bytes, [0x23, 0x21])) {
    detectedFormat = 'POSIX Shell Script (#!)';
    detectedCategory = 'script';
  } else if (matchesPrefix(bytes, [0x50, 0x4b, 0x03, 0x04])) {
    detectedFormat = 'ZIP / APK / Office Container (PK)';
    detectedCategory = 'archive';
  } else if (matchesPrefix(bytes, [0x25, 0x50, 0x44, 0x46])) {
    detectedFormat = 'PDF Document (%PDF)';
    detectedCategory = 'document';
  } else if (matchesPrefix(bytes, [0x89, 0x50, 0x4e, 0x47])) {
    detectedFormat = 'PNG Image';
    detectedCategory = 'image';
  } else if (matchesPrefix(bytes, [0xff, 0xd8, 0xff])) {
    detectedFormat = 'JPEG Image';
    detectedCategory = 'image';
  } else if (matchesPrefix(bytes, [0x47, 0x49, 0x46, 0x38])) {
    detectedFormat = 'GIF Image';
    detectedCategory = 'image';
  }

  // Evaluate extension vs real magic-byte mismatch
  if (
    (detectedCategory === 'executable' || detectedCategory === 'script') &&
    (expectedCategory === 'document' || expectedCategory === 'image' || expectedCategory === 'archive')
  ) {
    return {
      fileName,
      detectedFormat,
      detectedCategory,
      expectedCategory,
      spoofed: true,
      risk: 'critical',
      hexPreview: hexPreview || '—',
      explanation: `Extension spoofing detected: .${ext || 'file'} disguises a real ${detectedFormat}. Do NOT open or execute.`,
    };
  }

  if (detectedCategory === 'archive' && (ext === 'pdf' || expectedCategory === 'image' || ext === 'txt' || ext === 'csv')) {
    return {
      fileName,
      detectedFormat,
      detectedCategory,
      expectedCategory,
      spoofed: true,
      risk: 'high',
      hexPreview: hexPreview || '—',
      explanation: `Container mismatch: .${ext} actually starts with a ZIP/APK archive header (PK 03 04). Could hide an APK or dropper.`,
    };
  }

  if (detectedCategory === 'executable' || detectedCategory === 'script') {
    return {
      fileName,
      detectedFormat,
      detectedCategory,
      expectedCategory,
      spoofed: false,
      risk: 'medium',
      hexPreview: hexPreview || '—',
      explanation: `Matches ${detectedFormat}. Verify digital signature and SHA-256 before running.`,
    };
  }

  if (
    (detectedCategory === 'document' || detectedCategory === 'image') &&
    expectedCategory !== 'unknown' &&
    expectedCategory !== detectedCategory &&
    !(expectedCategory === 'archive' && detectedCategory === 'document')
  ) {
    return {
      fileName,
      detectedFormat,
      detectedCategory,
      expectedCategory,
      spoofed: true,
      risk: 'medium',
      hexPreview: hexPreview || '—',
      explanation: `Format mismatch: .${ext} claims to be ${expectedCategory}, but header bytes are ${detectedFormat}.`,
    };
  }

  return {
    fileName,
    detectedFormat,
    detectedCategory,
    expectedCategory,
    spoofed: false,
    risk: 'low',
    hexPreview: hexPreview || '—',
    explanation: `Magic bytes match expected file type (${detectedFormat}).`,
  };
}

export interface DownloadUrlResult {
  valid: boolean;
  risk: 'critical' | 'high' | 'medium' | 'low';
  host: string;
  reasons: string[];
}

const RISKY_TLDS = new Set(['zip', 'mov', 'top', 'xyz', 'click', 'gq', 'tk', 'ml', 'cf', 'work', 'support']);

export function inspectDownloadUrl(rawUrl: string): DownloadUrlResult {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`);
  } catch {
    return { valid: false, risk: 'low', host: '', reasons: ['Invalid URL format.'] };
  }

  const reasons: string[] = [];
  let score = 0;
  const host = parsed.hostname.toLowerCase();

  if (parsed.protocol === 'http:') {
    score += 2;
    reasons.push('Unencrypted HTTP download link (vulnerable to interception/tampering).');
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    score += 3;
    reasons.push('Uses a raw IPv4 address instead of a verified domain (common payload/C2 pattern).');
  }
  const tld = host.split('.').pop() ?? '';
  if (RISKY_TLDS.has(tld)) {
    score += 2;
    reasons.push(`High-abuse TLD (.${tld}) frequently used in phishing/malware droppers.`);
  }
  if (host.includes('xn--')) {
    score += 3;
    reasons.push('Punycode domain (xn--) — inspect carefully for lookalike homograph spoofing.');
  }
  const extCheck = inspectFileExtensionTrap(parsed.pathname.split('/').pop() ?? '');
  if (extCheck.doubleExtension) {
    score += 4;
    reasons.push('URL targets a deceptive double-extension filename.');
  } else if (extCheck.executableExtension) {
    score += 1;
    reasons.push('URL points directly to an executable/script payload.');
  }

  if (reasons.length === 0) {
    reasons.push('No obvious URL spoofing or raw-IP indicators found.');
  }

  const risk: DownloadUrlResult['risk'] =
    score >= 5 ? 'critical' : score >= 3 ? 'high' : score >= 1 ? 'medium' : 'low';

  return { valid: true, risk, host, reasons };
}

export function searchItsRepairs(
  repairs: ItsRepairAction[],
  query: string,
  permissionFilter: 'ALL' | ItsPermission = 'ALL'
): ItsRepairAction[] {
  const q = query.trim().toLowerCase();
  return repairs.filter((r) => {
    if (permissionFilter !== 'ALL' && r.permission !== permissionFilter) return false;
    if (!q) return true;
    const haystack = `${r.num} ${r.titleEn} ${r.titleKm} ${r.summaryEn} ${r.summaryKm} ${r.keywords} ${r.category} ${r.permission}`.toLowerCase();
    return haystack.includes(q);
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildItsTicketSummary(
  repairs: ItsRepairAction[],
  checkedIds: string[],
  hostLabel = 'Workstation'
): string {
  const selected = repairs.filter((r) => checkedIds.includes(r.id));
  const lines = [
    `[CyberVerse System Command Ticket]`,
    `Device: ${hostLabel}`,
    `Generated: ${new Date().toISOString().slice(0, 19).replace('T', ' ')} UTC`,
    `Actions Applied / Queued (${selected.length}):`,
  ];
  if (selected.length === 0) {
    lines.push('- (No specific repair actions selected yet)');
  } else {
    for (const r of selected) {
      lines.push(`- #${r.num} [${r.permission}] ${r.titleEn}`);
    }
  }
  lines.push('SafetyGuard: Zero-Data-Loss presets respected (Layout.ini, .OST/.PST, Browser Logins preserved).');
  return lines.join('\n');
}

export function buildItsHtmlReport(
  repairs: ItsRepairAction[],
  checkedIds: string[],
  meta: { hostLabel: string; technician: string }
): string {
  const selected = repairs.filter((r) => checkedIds.includes(r.id));
  const list = selected.length > 0 ? selected : repairs.slice(0, 10);
  const rows = list
    .map(
      (r) => `<tr>
        <td>#${r.num}</td>
        <td><strong>${escapeHtml(r.titleEn)}</strong><br><small>${escapeHtml(r.summaryEn)}</small></td>
        <td>${escapeHtml(r.permission)}</td>
        <td><code>${escapeHtml(r.winCmd)}</code></td>
      </tr>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>CyberVerse System Command Report</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; margin: 32px; color: #0f172a; background: #f8fafc; }
  h1 { margin: 0 0 6px; font-size: 22px; }
  .meta { color: #475569; font-size: 13px; margin-bottom: 20px; }
  table { width: 100%; border-collapse: collapse; background: #fff; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; }
  th, td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: left; vertical-align: top; font-size: 13px; }
  th { background: #f1f5f9; font-weight: 600; }
  code { font-family: ui-monospace, Menlo, monospace; font-size: 11px; background: #f1f5f9; padding: 2px 4px; border-radius: 4px; word-break: break-all; }
</style>
</head>
<body>
  <h1>CyberVerse System Command Report</h1>
  <p class="meta">Host: ${escapeHtml(meta.hostLabel)} &middot; Technician: ${escapeHtml(meta.technician)} &middot; Generated: ${escapeHtml(new Date().toISOString())}</p>
  <p class="meta">Actions included: ${list.length} (${selected.length > 0 ? 'selected checklist' : 'top 10 preview'}) &middot; SafetyGuard: Zero-Data-Loss active.</p>
  <table>
    <thead><tr><th>#</th><th>Action</th><th>Level</th><th>PowerShell Command</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`;
}
