export type PermissionStateLabel = 'granted' | 'prompt' | 'denied' | 'unsupported';

export type DevicePermissionId =
  | 'directory'
  | 'usb'
  | 'serial'
  | 'clipboard'
  | 'notifications';

export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface SecurityReadinessInput {
  isSecureContext: boolean;
  isTopLevelWindow: boolean;
  hasWebCrypto: boolean;
  hasServiceWorker: boolean;
  isOnline: boolean;
  httpsReachable: boolean | null;
  httpsLatencyMs: number | null;
  protocol: string;
}

export interface SecurityCheckResult {
  id: 'secure-context' | 'frame-isolation' | 'web-crypto' | 'service-worker' | 'https-firewall';
  status: CheckStatus;
  titleEn: string;
  titleKm: string;
  detailEn: string;
  detailKm: string;
  remediationEn?: string;
  remediationKm?: string;
}

export interface SecurityReadinessSummary {
  score: number;
  passedCount: number;
  totalCount: number;
  checks: SecurityCheckResult[];
}

export interface FirewallGuideSpec {
  id: 'windows' | 'linux' | 'macos';
  label: string;
  summaryEn: string;
  summaryKm: string;
  commands: Array<{
    id: string;
    labelEn: string;
    labelKm: string;
    command: string;
  }>;
}

export interface ApprovedUsbInfo {
  vendorIdHex: string;
  productIdHex: string;
  productName: string;
  manufacturerName: string;
}

export interface ApprovedDirectoryInfo {
  name: string;
  entryCount: number;
  sampleNames: string[];
  mode: 'directory-picker' | 'file-fallback';
}

export const DESKTOP_ALLOWED_PERMISSIONS = [
  'clipboard-sanitized-write',
  'notifications',
  'usb',
  'serial',
  'fileSystem',
] as const;

export type DesktopAllowedPermission = (typeof DESKTOP_ALLOWED_PERMISSIONS)[number];

export function isAllowedDesktopPermission(permission: string): boolean {
  return (DESKTOP_ALLOWED_PERMISSIONS as readonly string[]).includes(permission);
}

/**
 * Pure security & firewall readiness evaluator. Uses honest browser signals—
 * never reports fake "bypassed firewall" claims.
 */
export function evaluateSecurityReadiness(
  input: SecurityReadinessInput
): SecurityReadinessSummary {
  const checks: SecurityCheckResult[] = [];

  const isHttpsProtocol = (input.protocol || '').toLowerCase() === 'https:';
  checks.push({
    id: 'secure-context',
    status: input.isSecureContext ? 'pass' : 'fail',
    titleEn: 'Secure Context (HTTPS / Localhost)',
    titleKm: 'បរិស្ថានសុវត្ថិភាព (HTTPS / Localhost)',
    detailEn: input.isSecureContext
      ? isHttpsProtocol
        ? 'Verified (https:). Encrypted transport satisfies browser & firewall checks.'
        : `Verified local loopback (${input.protocol || 'http:'}). Browsers allow device permissions locally; use https:// when deployed.`
      : `Current protocol (${input.protocol || 'unknown'}) is insecure. Browsers block real device permissions on plain HTTP.`,
    detailKm: input.isSecureContext
      ? isHttpsProtocol
        ? 'បានផ្ទៀងផ្ទាត់ (https:)។ ការតភ្ជាប់អ៊ិនគ្រីបត្រូវតាមស្តង់ដារ Browser & Firewall។'
        : `បានផ្ទៀងផ្ទាត់លើម៉ាស៊ីនផ្ទាល់ (${input.protocol || 'http:'})។ សូមប្រើ https:// ពេលដាក់អនឡាញ។`
      : `ពិធីការ (${input.protocol || 'unknown'}) មិនមានសុវត្ថិភាព។ Browser នឹងបិទសិទ្ធិឧបករណ៍ពិតលើ HTTP ធម្មតា។`,
    remediationEn: input.isSecureContext
      ? undefined
      : 'Open the app over https:// or http://localhost:3000.',
    remediationKm: input.isSecureContext
      ? undefined
      : 'សូមបើកអែបតាម https:// ឬ http://localhost:3000។',
  });

  checks.push({
    id: 'frame-isolation',
    status: input.isTopLevelWindow ? 'pass' : 'warn',
    titleEn: 'Top-Level Window (Permissions Policy)',
    titleKm: 'ផ្ទាំងកម្មវិធីផ្ទាល់ (មិនស្ថិតក្នុង iframe)',
    detailEn: input.isTopLevelWindow
      ? 'Running directly in a top-level window—WebUSB, Web Serial, and folder pickers can prompt normally.'
      : 'Running inside an embedded frame. Some browsers block USB, Serial, or folder access inside iframes.',
    detailKm: input.isTopLevelWindow
      ? 'កំពុងដំណើរការផ្ទាល់លើផ្ទាំងមេ — សិទ្ធិ USB, Serial និង Folder អាចសួរបានធម្មតា។'
      : 'កំពុងបើកក្នុង iframe។ Browser ខ្លះអាចបិទ WebUSB/Serial ក្នុង iframe។',
    remediationEn: input.isTopLevelWindow
      ? undefined
      : 'Launch the standalone installed desktop app or open the published URL directly in its own browser tab.',
    remediationKm: input.isTopLevelWindow
      ? undefined
      : 'សូមបើកអែបដែលបានដំឡើងផ្ទាល់ ឬបើក Link Published ក្នុង Tab ថ្មី។',
  });

  checks.push({
    id: 'web-crypto',
    status: input.hasWebCrypto ? 'pass' : 'fail',
    titleEn: 'Local Web Crypto Engine (SHA-256)',
    titleKm: 'ម៉ាស៊ីនអ៊ិនគ្រីបក្នុងម៉ាស៊ីន (SHA-256)',
    detailEn: input.hasWebCrypto
      ? 'Available. Files are hashed 100% locally in memory with zero cloud upload.'
      : 'Web Crypto Subtle API is unavailable in this runtime.',
    detailKm: input.hasWebCrypto
      ? 'រួចរាល់។ ឯកសារត្រូវបានពិនិត្យ SHA-256 100% ក្នុងម៉ាស៊ីន ដោយមិនផ្ញើឡើង Server។'
      : 'Browser នេះមិនគាំទ្រ Web Crypto API ឡើយ។',
  });

  checks.push({
    id: 'service-worker',
    status: input.hasServiceWorker ? 'pass' : 'warn',
    titleEn: 'Offline Cache & PWA Ready',
    titleKm: 'រួចរាល់សម្រាប់ Offline & PWA',
    detailEn: input.hasServiceWorker
      ? 'Service Worker API supported for cached offline use behind strict corporate networks.'
      : 'Service Worker unavailable; app requires active network access.',
    detailKm: input.hasServiceWorker
      ? 'គាំទ្រ Service Worker ដើម្បីប្រើការងារក្នុងម៉ាស៊ីនពេលគ្មានអ៊ីនធឺណិត។'
      : 'មិនគាំទ្រ Service Worker ទេ — ត្រូវការអ៊ីនធឺណិតពេលបើកអែប។',
  });

  const firewallStatus: CheckStatus =
    input.httpsReachable === true
      ? 'pass'
      : input.httpsReachable === false || !input.isOnline
        ? 'warn'
        : 'warn';

  checks.push({
    id: 'https-firewall',
    status: firewallStatus,
    titleEn: 'Outbound HTTPS (TCP 443) Reachability',
    titleKm: 'ការភ្ជាប់ HTTPS ចេញក្រៅ (TCP 443)',
    detailEn:
      input.httpsReachable === true
        ? `Passed${input.httpsLatencyMs !== null ? ` (${input.httpsLatencyMs} ms)` : ''}. Only standard outbound HTTPS is used—zero inbound firewall ports required.`
        : !input.isOnline
          ? 'Device appears offline. Local file hashing and repair guides remain available.'
          : 'Could not confirm live same-origin HTTPS check. Verify outbound TCP 443 is permitted on your network firewall.',
    detailKm:
      input.httpsReachable === true
        ? `ជោគជ័យ${input.httpsLatencyMs !== null ? ` (${input.httpsLatencyMs} ms)` : ''}។ ប្រើតែ HTTPS ចេញក្រៅធម្មតា មិនបាច់បើក Port ចូលក្នុង Firewall ឡើយ។`
        : !input.isOnline
          ? 'ឧបករណ៍កំពុង Offline — ឧបករណ៍ពិនិត្យឯកសារក្នុងម៉ាស៊ីននៅដំណើរការ។'
          : 'មិនអាចបញ្ជាក់ HTTPS ចេញក្រៅបានទេ។ សូមពិនិត្យថា Firewall អនុញ្ញាត TCP 443។',
    remediationEn:
      input.httpsReachable === true
        ? undefined
        : 'Allow outbound TCP 443 (HTTPS) for this app domain in your firewall or proxy—never disable your firewall.',
    remediationKm:
      input.httpsReachable === true
        ? undefined
        : 'សូមអនុញ្ញាតតែ HTTPS (TCP 443) សម្រាប់ Domain នេះ — កុំបិទ Firewall ឡើយ។',
  });

  const totalCount = checks.length;
  const passedCount = checks.filter((c) => c.status === 'pass').length;
  const score = Math.round(
    (checks.reduce((acc, c) => acc + (c.status === 'pass' ? 1 : c.status === 'warn' ? 0.5 : 0), 0) /
      totalCount) *
      100
  );

  return { score, passedCount, totalCount, checks };
}

export function classifyPermissionError(err: unknown): {
  kind: 'cancelled' | 'denied' | 'blocked_policy' | 'not_found' | 'unknown';
  messageEn: string;
  messageKm: string;
} {
  const name = err instanceof Error ? err.name : '';
  const msg = err instanceof Error ? err.message : String(err ?? '');

  if (name === 'AbortError') {
    return {
      kind: 'cancelled',
      messageEn: 'Permission prompt was dismissed before choosing a device or folder.',
      messageKm: 'ការស្នើសុំសិទ្ធិត្រូវបានបោះបង់មុនពេលជ្រើសឧបករណ៍ ឬ Folder។',
    };
  }
  if (name === 'SecurityError' || /permissions policy|disallowed by feature policy/i.test(msg)) {
    return {
      kind: 'blocked_policy',
      messageEn:
        'Blocked by browser security policy or embedded frame. Open the standalone installed app or published URL in its own tab.',
      messageKm:
        'ត្រូវបានបិទដោយគោលការណ៍សុវត្ថិភាព Browser ឬ iframe។ សូមបើកអែបដែលបានដំឡើងផ្ទាល់ ឬ Tab ថ្មី។',
    };
  }
  if (name === 'NotAllowedError') {
    return {
      kind: 'denied',
      messageEn:
        'Access denied by user or OS permission settings. You can re-allow it anytime via the browser address-bar lock icon.',
      messageKm:
        'សិទ្ធិត្រូវបានបដិសេធ។ អ្នកអាចអនុញ្ញាតវិញបានគ្រប់ពេលតាមរូបសោលើ Address Bar របស់ Browser។',
    };
  }
  if (name === 'NotFoundError') {
    return {
      kind: 'not_found',
      messageEn: 'No compatible device was selected or connected.',
      messageKm: 'រកមិនឃើញឧបករណ៍ដែលត្រូវគ្នា ឬមិនទាន់បានដោត។',
    };
  }
  return {
    kind: 'unknown',
    messageEn: msg || 'Unable to request permission in this browser.',
    messageKm: msg || 'មិនអាចស្នើសុំសិទ្ធិក្នុង Browser នេះបានទេ។',
  };
}

/**
 * Standard, read-only / least-privilege firewall & OS security verification guides.
 * Never instructs users to disable firewalls, Gatekeeper, or SmartScreen.
 */
export const FIREWALL_GUIDES: FirewallGuideSpec[] = [
  {
    id: 'windows',
    label: 'Windows',
    summaryEn:
      'CyberVerse uses outbound HTTPS (TCP 443) only—zero inbound ports and zero admin rights. Verify Defender Firewall status safely with PowerShell.',
    summaryKm:
      'CyberVerse ប្រើតែ HTTPS ចេញក្រៅ (TCP 443) ប៉ុណ្ណោះ — មិនបាច់បើក Port ចូល ឬសិទ្ធិ Admin ឡើយ។',
    commands: [
      {
        id: 'win-fw-status',
        labelEn: 'Check Defender Firewall profiles (read-only)',
        labelKm: 'ពិនិត្យស្ថានភាព Windows Defender Firewall (អានតែ)',
        command: 'Get-NetFirewallProfile | Select-Object Name, Enabled, DefaultOutboundAction',
      },
      {
        id: 'win-https-test',
        labelEn: 'Verify outbound HTTPS (port 443) reaches app',
        labelKm: 'សាកល្បងការភ្ជាប់ HTTPS (Port 443) ទៅអែប',
        command: 'Test-NetConnection -ComputerName ais-pre-hsgnxr7qjm2cikemkeotkb-97130016433.asia-northeast1.run.app -Port 443',
      },
    ],
  },
  {
    id: 'linux',
    label: 'Linux (Fedora / Ubuntu)',
    summaryEn:
      'Verify firewalld or UFW keeps outbound HTTPS active without exposing inbound ports. Standard desktop user access needs no sudo.',
    summaryKm:
      'ពិនិត្យថា firewalld ឬ UFW អនុញ្ញាត HTTPS ចេញក្រៅធម្មតា ដោយមិនបើក Port ចូលឡើយ។',
    commands: [
      {
        id: 'lin-fw-fedora',
        labelEn: 'Fedora: Inspect active firewalld zone (read-only)',
        labelKm: 'Fedora: មើល firewalld zone បច្ចុប្បន្ន',
        command: 'firewall-cmd --state && firewall-cmd --get-active-zones',
      },
      {
        id: 'lin-fw-ubuntu',
        labelEn: 'Ubuntu / Debian: Inspect UFW status',
        labelKm: 'Ubuntu / Debian: មើលស្ថានភាព UFW',
        command: 'sudo ufw status verbose',
      },
      {
        id: 'lin-https-check',
        labelEn: 'Verify HTTPS (443) connection cleanly',
        labelKm: 'ផ្ទៀងផ្ទាត់ការតភ្ជាប់ HTTPS (443)',
        command: 'curl -I --max-time 6 https://ais-pre-hsgnxr7qjm2cikemkeotkb-97130016433.asia-northeast1.run.app',
      },
    ],
  },
  {
    id: 'macos',
    label: 'macOS',
    summaryEn:
      'Keep macOS Application Firewall and Gatekeeper enabled. Approve CyberVerse cleanly via Privacy & Security if prompted.',
    summaryKm:
      'រក្សា macOS Firewall និង Gatekeeper ឲ្យបើកជានិច្ច។ ពិនិត្យស្ថានភាពសុវត្ថិភាពដោយពាក្យបញ្ជាអានតែ។',
    commands: [
      {
        id: 'mac-fw-check',
        labelEn: 'Check macOS Firewall & Gatekeeper status',
        labelKm: 'ពិនិត្យ macOS Firewall & Gatekeeper',
        command: '/usr/libexec/ApplicationFirewall/socketfilterfw --getglobalstate && spctl --status',
      },
      {
        id: 'mac-https-check',
        labelEn: 'Verify outbound HTTPS (443) TLS handshake',
        labelKm: 'ផ្ទៀងផ្ទាត់ការតភ្ជាប់ HTTPS TLS',
        command: 'curl -I --max-time 6 https://ais-pre-hsgnxr7qjm2cikemkeotkb-97130016433.asia-northeast1.run.app',
      },
    ],
  },
];

export async function probeSameOriginHttps(): Promise<{
  reachable: boolean;
  latencyMs: number | null;
}> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { reachable: false, latencyMs: null };
  }
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  try {
    const res = await fetch('./manifest.webmanifest', {
      method: 'HEAD',
      cache: 'no-store',
    });
    const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return { reachable: res.ok, latencyMs: Math.max(1, Math.round(end - start)) };
  } catch {
    return { reachable: false, latencyMs: null };
  }
}

export function checkFeaturePolicyAllowed(feature: string): boolean | null {
  if (typeof document === 'undefined') return null;
  const doc = document as unknown as {
    permissionsPolicy?: { allowsFeature?: (name: string) => boolean };
    featurePolicy?: { allowsFeature?: (name: string) => boolean };
  };
  const policy = doc.permissionsPolicy || doc.featurePolicy;
  if (!policy || typeof policy.allowsFeature !== 'function') return null;
  try {
    return policy.allowsFeature(feature);
  } catch {
    return null;
  }
}

export async function queryBrowserPermissionStates(): Promise<
  Record<DevicePermissionId, PermissionStateLabel>
> {
  const win = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : {};
  const nav = typeof navigator !== 'undefined' ? (navigator as unknown as Record<string, unknown>) : {};

  const usbApi = nav.usb as
    | { requestDevice?: unknown; getDevices?: () => Promise<unknown[]> }
    | undefined;
  const serialApi = nav.serial as
    | { requestPort?: unknown; getPorts?: () => Promise<unknown[]> }
    | undefined;

  const states: Record<DevicePermissionId, PermissionStateLabel> = {
    directory: typeof win.showDirectoryPicker === 'function' ? 'prompt' : 'unsupported',
    usb:
      usbApi && typeof usbApi.requestDevice === 'function'
        ? checkFeaturePolicyAllowed('usb') === false
          ? 'denied'
          : 'prompt'
        : 'unsupported',
    serial:
      serialApi && typeof serialApi.requestPort === 'function'
        ? checkFeaturePolicyAllowed('serial') === false
          ? 'denied'
          : 'prompt'
        : 'unsupported',
    clipboard:
      nav.clipboard && typeof (nav.clipboard as { readText?: unknown }).readText === 'function'
        ? 'prompt'
        : 'unsupported',
    notifications:
      typeof Notification === 'undefined'
        ? 'unsupported'
        : Notification.permission === 'granted'
          ? 'granted'
          : Notification.permission === 'denied'
            ? 'denied'
            : 'prompt',
  };

  if (states.usb === 'prompt' && typeof usbApi?.getDevices === 'function') {
    try {
      const paired = await usbApi.getDevices();
      if (Array.isArray(paired) && paired.length > 0) states.usb = 'granted';
    } catch {
      // Some embedded contexts reject getDevices(); keep prompt.
    }
  }

  if (states.serial === 'prompt' && typeof serialApi?.getPorts === 'function') {
    try {
      const ports = await serialApi.getPorts();
      if (Array.isArray(ports) && ports.length > 0) states.serial = 'granted';
    } catch {
      // Ignore if blocked by context.
    }
  }

  if (navigator.permissions && typeof navigator.permissions.query === 'function') {
    try {
      const res = await navigator.permissions.query({ name: 'clipboard-read' as PermissionName });
      if (states.clipboard !== 'unsupported') {
        states.clipboard =
          res.state === 'granted' || res.state === 'denied' ? res.state : 'prompt';
      }
    } catch {
      // Some browsers (Safari/Firefox) throw on clipboard-read query; keep safe default.
    }
  }

  return states;
}

export async function requestRealDirectoryAccess(): Promise<ApprovedDirectoryInfo> {
  const win = window as unknown as {
    showDirectoryPicker?: (opts?: { mode?: 'read' }) => Promise<{
      name: string;
      values: () => AsyncIterable<{ name: string; kind: string }>;
    }>;
  };
  if (typeof win.showDirectoryPicker !== 'function') {
    throw new Error('Directory picker API is unavailable in this browser.');
  }
  const handle = await win.showDirectoryPicker({ mode: 'read' });
  const sampleNames: string[] = [];
  let entryCount = 0;
  for await (const entry of handle.values()) {
    entryCount += 1;
    if (sampleNames.length < 5) {
      sampleNames.push(entry.name);
    }
    if (entryCount >= 500) break;
  }
  return {
    name: handle.name || 'Selected Folder',
    entryCount,
    sampleNames,
    mode: 'directory-picker',
  };
}

export async function requestRealUsbDevice(): Promise<ApprovedUsbInfo> {
  const nav = navigator as unknown as {
    usb?: {
      requestDevice: (opts: { filters: unknown[] }) => Promise<{
        vendorId: number;
        productId: number;
        productName?: string;
        manufacturerName?: string;
      }>;
    };
  };
  if (!nav.usb || typeof nav.usb.requestDevice !== 'function') {
    throw new Error('WebUSB is unavailable in this browser.');
  }
  const device = await nav.usb.requestDevice({ filters: [] });
  return {
    vendorIdHex: `0x${device.vendorId.toString(16).padStart(4, '0').toUpperCase()}`,
    productIdHex: `0x${device.productId.toString(16).padStart(4, '0').toUpperCase()}`,
    productName: device.productName || 'USB Device',
    manufacturerName: device.manufacturerName || 'Unknown vendor',
  };
}

export async function requestRealSerialPort(): Promise<{ label: string }> {
  const nav = navigator as unknown as {
    serial?: {
      requestPort: () => Promise<{
        getInfo?: () => { usbVendorId?: number; usbProductId?: number };
      }>;
    };
  };
  if (!nav.serial || typeof nav.serial.requestPort !== 'function') {
    throw new Error('Web Serial API is unavailable in this browser.');
  }
  const port = await nav.serial.requestPort();
  const info = typeof port.getInfo === 'function' ? port.getInfo() : {};
  const label =
    info.usbVendorId !== undefined
      ? `USB Serial (0x${info.usbVendorId.toString(16).padStart(4, '0').toUpperCase()}${
          info.usbProductId !== undefined
            ? `:0x${info.usbProductId.toString(16).padStart(4, '0').toUpperCase()}`
            : ''
        })`
      : 'Approved Serial Port';
  return { label };
}

export async function requestRealClipboardRead(): Promise<{ charCount: number }> {
  if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
    throw new Error('Clipboard read API is unavailable in this browser.');
  }
  const text = await navigator.clipboard.readText();
  return { charCount: text.length };
}

export async function requestRealNotifications(): Promise<PermissionStateLabel> {
  if (typeof Notification === 'undefined') {
    return 'unsupported';
  }
  const result = await Notification.requestPermission();
  return result === 'granted' ? 'granted' : result === 'denied' ? 'denied' : 'prompt';
}
