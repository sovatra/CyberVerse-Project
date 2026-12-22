export type RealDeviceKind = 'desktop' | 'laptop' | 'tablet' | 'phone';

export interface RealDeviceProfile {
  kind: RealDeviceKind;
  osFamily: 'windows' | 'macos' | 'linux' | 'ios' | 'android' | 'other';
  osLabel: string;
  osVersion: string;
  architecture: string;
  browserLabel: string;
  screenLabel: string;
  pixelRatio: number;
  cpuCores: number | null;
  memoryGb: number | null;
  gpuRenderer: string | null;
  touchPoints: number;
  language: string;
  timezone: string;
  online: boolean;
  networkType: string | null;
  batteryPct: number | null;
  batteryCharging: boolean | null;
  storageUsageMb: number | null;
  storageQuotaMb: number | null;
  isStandaloneApp: boolean;
  isDesktopShell: boolean;
  detectedAt: string;
  fingerprintLabel: string;
}

export interface ParsedUserAgentInfo {
  kind: RealDeviceKind;
  osFamily: RealDeviceProfile['osFamily'];
  osLabel: string;
  osVersion: string;
  architecture: string;
  browserLabel: string;
}

/**
 * Pure user-agent and platform parser so device detection works deterministically
 * across Windows, macOS, Linux (Fedora/Ubuntu/Arch), iPhone, iPad, Android, ChromeOS, and others.
 */
export function parseDeviceFromAgent(
  uaRaw: string,
  platformRaw = '',
  maxTouchPoints = 0
): ParsedUserAgentInfo {
  const ua = uaRaw || '';
  const low = ua.toLowerCase();
  const plat = (platformRaw || '').toLowerCase();

  let osFamily: RealDeviceProfile['osFamily'] = 'other';
  let osLabel = 'Unknown OS';
  let osVersion = '';
  let kind: RealDeviceKind = 'desktop';
  let architecture = 'Unknown';

  // Detect architecture hints
  if (/arm64|aarch64|armv8/.test(low) || /arm64/.test(plat)) {
    architecture = 'ARM64';
  } else if (/x86_64|win64|wow64|amd64|x64/.test(low) || /win64|linux x86_64/.test(plat)) {
    architecture = 'x64';
  } else if (/armv7|arm/.test(low)) {
    architecture = 'ARM';
  }

  // OS detection (iPadOS 13+ reports Macintosh with touch points > 1)
  if (/ipad/.test(low) || (plat.includes('mac') && maxTouchPoints > 1)) {
    osFamily = 'ios';
    osLabel = 'iPadOS';
    kind = 'tablet';
    const match = /os (\d+[_.]\d+(?:[_.]\d+)?)/i.exec(ua);
    osVersion = match ? match[1].replace(/_/g, '.') : '';
    if (architecture === 'Unknown') architecture = 'ARM64';
  } else if (/iphone|ipod/.test(low)) {
    osFamily = 'ios';
    osLabel = /ipod/.test(low) ? 'iOS (iPod)' : 'iOS (iPhone)';
    kind = 'phone';
    const match = /os (\d+[_.]\d+(?:[_.]\d+)?)/i.exec(ua);
    osVersion = match ? match[1].replace(/_/g, '.') : '';
    if (architecture === 'Unknown') architecture = 'ARM64';
  } else if (/android/.test(low)) {
    osFamily = 'android';
    const match = /android (\d+(?:\.\d+)?)/i.exec(ua);
    osVersion = match ? match[1] : '';
    kind = /tablet|sm-t|pad|tab/i.test(ua) || !/mobile/i.test(ua) ? 'tablet' : 'phone';
    if (/samsung|sm-/.test(low)) osLabel = 'Android (Samsung)';
    else if (/pixel/.test(low)) osLabel = 'Android (Pixel)';
    else if (/xiaomi|redmi|poco/.test(low)) osLabel = 'Android (Xiaomi)';
    else if (/oppo|cph/.test(low)) osLabel = 'Android (OPPO)';
    else if (/vivo/.test(low)) osLabel = 'Android (vivo)';
    else if (/huawei|honor/.test(low)) osLabel = 'Android (Huawei/Honor)';
    else osLabel = 'Android';
    if (architecture === 'Unknown') architecture = 'ARM64';
  } else if (/windows nt/.test(low)) {
    osFamily = 'windows';
    osLabel = 'Windows';
    kind = maxTouchPoints > 0 ? 'laptop' : 'desktop';
    const match = /windows nt (\d+\.\d+)/i.exec(ua);
    const nt = match ? match[1] : '';
    osVersion = nt === '10.0' ? '10/11' : nt === '6.3' ? '8.1' : nt === '6.1' ? '7' : nt;
  } else if (/mac os x|macintosh/.test(low)) {
    osFamily = 'macos';
    osLabel = 'macOS';
    kind = 'laptop';
    const match = /mac os x (\d+[_.]\d+(?:[_.]\d+)?)/i.exec(ua);
    osVersion = match ? match[1].replace(/_/g, '.') : '';
  } else if (/cros/.test(low)) {
    osFamily = 'linux';
    osLabel = 'ChromeOS';
    kind = 'laptop';
  } else if (/fedora/.test(low)) {
    osFamily = 'linux';
    osLabel = 'Fedora Linux';
  } else if (/ubuntu/.test(low)) {
    osFamily = 'linux';
    osLabel = 'Ubuntu Linux';
  } else if (/debian/.test(low)) {
    osFamily = 'linux';
    osLabel = 'Debian Linux';
  } else if (/arch/.test(low)) {
    osFamily = 'linux';
    osLabel = 'Arch Linux';
  } else if (/linux/.test(low) || plat.includes('linux')) {
    osFamily = 'linux';
    osLabel = 'Linux';
  }

  // Browser detection (order matters because Edge/Opera/Brave include Chrome)
  let browserLabel = 'Web Browser';
  const edg = /edg(?:a|ios)?\/(\d+(?:\.\d+)?)/i.exec(ua);
  const opr = /opr\/(\d+(?:\.\d+)?)/i.exec(ua);
  const fx = /(?:firefox|fxios)\/(\d+(?:\.\d+)?)/i.exec(ua);
  const samsung = /samsungbrowser\/(\d+(?:\.\d+)?)/i.exec(ua);
  const chrome = /(?:chrome|crios)\/(\d+(?:\.\d+)?)/i.exec(ua);
  const safari = /version\/(\d+(?:\.\d+)?).*safari/i.exec(ua);

  if (edg) browserLabel = `Edge ${edg[1]}`;
  else if (opr) browserLabel = `Opera ${opr[1]}`;
  else if (samsung) browserLabel = `Samsung Internet ${samsung[1]}`;
  else if (fx) browserLabel = `Firefox ${fx[1]}`;
  else if (chrome) browserLabel = `Chrome ${chrome[1]}`;
  else if (safari) browserLabel = `Safari ${safari[1]}`;

  return { kind, osFamily, osLabel, osVersion, architecture, browserLabel };
}

export function buildDeviceFingerprintLabel(profile: Pick<
  RealDeviceProfile,
  'osLabel' | 'osVersion' | 'architecture' | 'browserLabel'
>): string {
  const osFull = [profile.osLabel, profile.osVersion].filter(Boolean).join(' ');
  const archPart = profile.architecture && profile.architecture !== 'Unknown' ? ` (${profile.architecture})` : '';
  return `${osFull}${archPart} · ${profile.browserLabel}`;
}

function readGpuRenderer(): string | null {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) return null;
    const ext = (gl as WebGLRenderingContext).getExtension('WEBGL_debug_renderer_info');
    if (!ext) return null;
    const raw = (gl as WebGLRenderingContext).getParameter(ext.UNMASKED_RENDERER_WEBGL);
    return typeof raw === 'string' && raw.trim() ? raw.trim().slice(0, 90) : null;
  } catch {
    return null;
  }
}

export async function detectCurrentRealDevice(): Promise<RealDeviceProfile> {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const platform = typeof navigator !== 'undefined' ? navigator.platform || '' : '';
  const touchPoints = typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0;

  const parsed = parseDeviceFromAgent(ua, platform, touchPoints);

  // Refine Windows 10 vs Windows 11 and exact architecture via User-Agent Client Hints if granted
  const navAny = navigator as unknown as {
    userAgentData?: {
      platform?: string;
      getHighEntropyValues?: (hints: string[]) => Promise<{
        platform?: string;
        platformVersion?: string;
        architecture?: string;
        bitness?: string;
      }>;
    };
    deviceMemory?: number;
    connection?: { effectiveType?: string; downlink?: number };
    getBattery?: () => Promise<{ level: number; charging: boolean }>;
  };

  if (navAny.userAgentData?.getHighEntropyValues) {
    try {
      const hints = await navAny.userAgentData.getHighEntropyValues([
        'platform',
        'platformVersion',
        'architecture',
        'bitness',
      ]);
      if (hints.platform?.toLowerCase() === 'windows' && hints.platformVersion) {
        const major = Number.parseInt(hints.platformVersion.split('.')[0], 10);
        if (Number.isFinite(major)) {
          parsed.osVersion = major >= 13 ? '11' : '10';
        }
      } else if (hints.platform?.toLowerCase() === 'macos' && hints.platformVersion) {
        parsed.osVersion = hints.platformVersion.split('.').slice(0, 2).join('.');
      }
      if (hints.architecture === 'arm') {
        parsed.architecture = hints.bitness === '64' ? 'ARM64' : 'ARM';
      } else if (hints.architecture === 'x86') {
        parsed.architecture = hints.bitness === '64' ? 'x64' : 'x86';
      }
    } catch {
      // Ignore client-hints restrictions
    }
  }

  let batteryPct: number | null = null;
  let batteryCharging: boolean | null = null;
  if (typeof navAny.getBattery === 'function') {
    try {
      const bat = await navAny.getBattery();
      batteryPct = Math.round(bat.level * 100);
      batteryCharging = Boolean(bat.charging);
    } catch {
      // Ignore battery API blocks
    }
  }

  let storageUsageMb: number | null = null;
  let storageQuotaMb: number | null = null;
  if (navigator.storage && typeof navigator.storage.estimate === 'function') {
    try {
      const est = await navigator.storage.estimate();
      if (typeof est.usage === 'number') {
        storageUsageMb = Math.round((est.usage / (1024 * 1024)) * 10) / 10;
      }
      if (typeof est.quota === 'number') {
        storageQuotaMb = Math.round(est.quota / (1024 * 1024));
      }
    } catch {
      // Ignore storage estimate blocks
    }
  }

  const networkType = navAny.connection?.effectiveType
    ? `${navAny.connection.effectiveType.toUpperCase()}${
        typeof navAny.connection.downlink === 'number' ? ` · ${navAny.connection.downlink} Mbps` : ''
      }`
    : null;

  const isStandaloneApp =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true);

  const isDesktopShell =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { cyberverseDesktop?: { isDesktop?: boolean } }).cyberverseDesktop?.isDesktop);

  const profile: RealDeviceProfile = {
    ...parsed,
    screenLabel:
      typeof window !== 'undefined' ? `${window.screen.width} × ${window.screen.height}` : 'Unknown',
    pixelRatio: typeof window !== 'undefined' ? Number((window.devicePixelRatio || 1).toFixed(2)) : 1,
    cpuCores: typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : null,
    memoryGb: typeof navAny.deviceMemory === 'number' ? navAny.deviceMemory : null,
    gpuRenderer: typeof document !== 'undefined' ? readGpuRenderer() : null,
    touchPoints,
    language: typeof navigator !== 'undefined' ? navigator.language || 'en' : 'en',
    timezone: (() => {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      } catch {
        return 'UTC';
      }
    })(),
    online: typeof navigator !== 'undefined' ? navigator.onLine : true,
    networkType,
    batteryPct,
    batteryCharging,
    storageUsageMb,
    storageQuotaMb,
    isStandaloneApp,
    isDesktopShell,
    detectedAt: new Date().toISOString(),
    fingerprintLabel: '',
  };
  profile.fingerprintLabel = buildDeviceFingerprintLabel(profile);
  return profile;
}
