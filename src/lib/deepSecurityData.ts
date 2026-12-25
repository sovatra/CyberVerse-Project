import type { OsFamily } from './types';
import type { MobileOsFamily } from './mobileEngine';

export interface EndpointSocketItem {
  id: string;
  deviceId: string;
  process: string;
  protocol: 'TCP' | 'UDP';
  localAddr: string;
  remoteAddr: string;
  state: 'LISTEN' | 'ESTABLISHED' | 'TIME_WAIT';
  risk: 'critical' | 'high' | 'medium' | 'low';
  note: string;
  blocked: boolean;
}

export interface EndpointHardwareDriverItem {
  id: string;
  deviceId: string;
  kind: 'USB' | 'Driver' | 'Firmware' | 'Boot';
  name: string;
  vendor: string;
  signed: boolean;
  risk: 'critical' | 'high' | 'medium' | 'low';
  detail: string;
  status: 'active' | 'blocked' | 'trusted';
}

export interface OsForensicCommand {
  id: string;
  osFamily: OsFamily;
  titleEn: string;
  titleKm: string;
  command: string;
  risk: 'read-only' | 'safe-fix';
  noteEn: string;
  noteKm: string;
}

export const OS_FORENSIC_COMMANDS: OsForensicCommand[] = [
  {
    id: 'fc-win-1',
    osFamily: 'windows',
    titleEn: 'Inspect active outbound TCP connections & owning PIDs',
    titleKm: 'ពិនិត្យការតភ្ជាប់ TCP សកម្ម និងលេខ PID (Windows)',
    command: 'Get-NetTCPConnection -State Established | Select LocalPort,RemoteAddress,RemotePort,OwningProcess',
    risk: 'read-only',
    noteEn: 'Run in PowerShell to spot suspicious reverse shells or miners.',
    noteKm: 'ដំណើរការក្នុង PowerShell ដើម្បីរកការតភ្ជាប់មិនប្រក្រតី។',
  },
  {
    id: 'fc-win-2',
    osFamily: 'windows',
    titleEn: 'Verify system file integrity & flush DNS cache',
    titleKm: 'ពិនិត្យឯកសារប្រព័ន្ធ Windows និងសម្អាត DNS Cache',
    command: 'sfc /scannow && ipconfig /flushdns',
    risk: 'safe-fix',
    noteEn: 'Repairs corrupted OS files and clears poisoned DNS entries.',
    noteKm: 'ជួសជុលឯកសារប្រព័ន្ធខូច និងសម្អាត DNS ចាស់។',
  },
  {
    id: 'fc-win-3',
    osFamily: 'windows',
    titleEn: 'Run Microsoft Defender full offline signature scan',
    titleKm: 'ដំណើរការស្កេនមេរោគពេញលេញដោយ Defender',
    command: 'Start-MpScan -ScanType FullScan',
    risk: 'read-only',
    noteEn: 'Performs a deep on-disk antivirus scan without deleting files silently.',
    noteKm: 'ស្កេនរកមេរោគស៊ីជម្រៅលើ Disk ទាំងមូល។',
  },
  {
    id: 'fc-mac-1',
    osFamily: 'macos',
    titleEn: 'List hidden LaunchAgents & startup persistence items',
    titleKm: 'បង្ហាញ LaunchAgents ដែលលាក់ខ្លួន (macOS)',
    command: 'ls -la ~/Library/LaunchAgents /Library/LaunchAgents /Library/LaunchDaemons',
    risk: 'read-only',
    noteEn: 'Reveals persistent scripts or spyware auto-starting on boot.',
    noteKm: 'រកមើលកម្មវិធីដែលលួចបើកដោយស្វ័យប្រវត្តិ។',
  },
  {
    id: 'fc-mac-2',
    osFamily: 'macos',
    titleEn: 'Verify SIP status & flush DNS cache',
    titleKm: 'ពិនិត្យ SIP និងសម្អាត DNS Cache (macOS)',
    command: 'csrutil status && sudo dscacheutil -flushcache',
    risk: 'safe-fix',
    noteEn: 'Confirms macOS System Integrity Protection is enabled.',
    noteKm: 'បញ្ជាក់ថាប្រព័ន្ធការពារស្នូល macOS កំពុងបើក។',
  },
  {
    id: 'fc-lnx-1',
    osFamily: 'linux',
    titleEn: 'List all listening TCP/UDP sockets with process names',
    titleKm: 'ពិនិត្យច្រក TCP/UDP កំពុងបើក (Linux)',
    command: 'sudo ss -tulpn',
    risk: 'read-only',
    noteEn: 'Quickly reveals unauthorized daemons bound to 0.0.0.0.',
    noteKm: 'រកមើលសេវាបើក Port មិនប្រក្រតី។',
  },
  {
    id: 'fc-lnx-2',
    osFamily: 'linux',
    titleEn: 'Audit LD_PRELOAD rootkit hooks & cron jobs',
    titleKm: 'ពិនិត្យ /etc/ld.so.preload និង Cron Jobs',
    command: 'cat /etc/ld.so.preload 2>/dev/null; crontab -l 2>/dev/null',
    risk: 'read-only',
    noteEn: 'Detects userland rootkit injection and hidden scheduled tasks.',
    noteKm: 'រកមើល Rootkit ឬ Task លាក់ខ្លួន។',
  },
  {
    id: 'fc-oth-1',
    osFamily: 'other',
    titleEn: 'Inspect listening sockets on FreeBSD / appliance',
    titleKm: 'ពិនិត្យ Socket កំពុងបើកលើ FreeBSD / Appliance',
    command: 'sockstat -4 -6 -l',
    risk: 'read-only',
    noteEn: 'Verifies only authorized management services are exposed.',
    noteKm: 'បញ្ជាក់ថាមានតែសេវាចាំបាច់ប៉ុណ្ណោះដែលបើក។',
  },
];

export interface MobileSecretCode {
  id: string;
  osFamily: MobileOsFamily;
  code: string;
  titleEn: string;
  titleKm: string;
  safety: 'safe-info' | 'caution';
  noteEn: string;
  noteKm: string;
}

export const MOBILE_DIAGNOSTIC_CODES: MobileSecretCode[] = [
  {
    id: 'mc-all-imei',
    osFamily: 'ios',
    code: '*#06#',
    titleEn: 'Display IMEI / Serial / EID numbers',
    titleKm: 'បង្ហាញលេខ IMEI / Serial / EID',
    safety: 'safe-info',
    noteEn: 'Use to verify authenticity or report a lost/stolen iPhone.',
    noteKm: 'ប្រើសម្រាប់ផ្ទៀងផ្ទាត់ម៉ាស៊ីនពិត ឬរាយការណ៍បាត់ទូរស័ព្ទ។',
  },
  {
    id: 'mc-ios-ftm',
    osFamily: 'ios',
    code: '*3001#12345#*',
    titleEn: 'iOS Field Test Mode (cellular signal dBm & tower)',
    titleKm: 'បើក Field Test Mode (មើលកម្លាំងសេវា dBm)',
    safety: 'safe-info',
    noteEn: 'Displays real signal strength, LTE/5G bands, and cell tower diagnostics.',
    noteKm: 'មើលកម្លាំងសេវាពិតប្រាកដ និងប្រភេទ 4G/5G។',
  },
  {
    id: 'mc-ios-cf',
    osFamily: 'ios',
    code: '*#21#',
    titleEn: 'Check Call & SMS Forwarding status (Spyware/SIM check)',
    titleKm: 'ពិនិត្យការបង្វែរការហៅ/SMS (រកការលួចស្តាប់)',
    safety: 'safe-info',
    noteEn: 'Confirms calls or OTP SMS are not silently forwarded to an unknown number.',
    noteKm: 'បញ្ជាក់ថាកូដ OTP ឬការហៅមិនត្រូវបានបង្វែរទៅលេខផ្សេង។',
  },
  {
    id: 'mc-and-imei',
    osFamily: 'android',
    code: '*#06#',
    titleEn: 'Display Android IMEI & Hardware Serial',
    titleKm: 'បង្ហាញលេខ IMEI របស់ Android',
    safety: 'safe-info',
    noteEn: 'Works on nearly every GSM/5G Android device.',
    noteKm: 'ដំណើរការលើទូរស័ព្ទ Android ស្ទើរតែទាំងអស់។',
  },
  {
    id: 'mc-and-info',
    osFamily: 'android',
    code: '*#*#4636#*#*',
    titleEn: 'Phone Info, Battery Health & Wi-Fi/Usage Stats',
    titleKm: 'ព័ត៌មានទូរស័ព្ទ, ថ្ម និងស្ថិតិប្រើប្រាស់ Wi-Fi',
    safety: 'caution',
    noteEn: 'Read-only inspection is safe; avoid changing preferred radio bands blindly.',
    noteKm: 'ពិនិត្យមើលបានដោយសុវត្ថិភាព តែកុំកែ Radio Bands ដោយគ្មានចំណេះដឹង។',
  },
  {
    id: 'mc-and-sam',
    osFamily: 'android',
    code: '*#0*#',
    titleEn: 'Samsung Hardware Test (Display, Touch, Speaker, Sensors)',
    titleKm: 'តេស្ត Hardware Samsung (អេក្រង់, Touch, Speaker)',
    safety: 'safe-info',
    noteEn: 'Tests RGB dead pixels, touch grid, vibration, and cameras safely.',
    noteKm: 'តេស្តអេក្រង់ Touch រំញ័រ និងកាមេរ៉ា។',
  },
  {
    id: 'mc-and-cf',
    osFamily: 'android',
    code: '*#21#',
    titleEn: 'Verify Call Forwarding status',
    titleKm: 'ពិនិត្យការបង្វែរការហៅចូល (*#21#)',
    safety: 'safe-info',
    noteEn: 'Detects unauthorized call redirections linked to account takeover.',
    noteKm: 'រកមើលការលួចបង្វែរលេខទូរស័ព្ទ។',
  },
  {
    id: 'mc-oth-imei',
    osFamily: 'other',
    code: '*#06#',
    titleEn: 'Show IMEI / MEID Device Identity',
    titleKm: 'បង្ហាញលេខ IMEI / MEID',
    safety: 'safe-info',
    noteEn: 'Standard across HarmonyOS, KaiOS, and custom ROMs.',
    noteKm: 'ដំណើរការលើ HarmonyOS និង OS ផ្សេងៗ។',
  },
  {
    id: 'mc-oth-cf',
    osFamily: 'other',
    code: '*#62#',
    titleEn: 'Check Unreachable Call Forwarding number',
    titleKm: 'ពិនិត្យការបង្វែរពេលទាក់ទងមិនបាន (*#62#)',
    safety: 'safe-info',
    noteEn: 'Ensure forwarding points only to your official carrier voicemail.',
    noteKm: 'ត្រូវប្រាកដថាវាបង្វែរទៅកាន់ Voicemail ក្រុមហ៊ុនទូរស័ព្ទផ្លូវការប៉ុណ្ណោះ។',
  },
];

export interface SimNetworkCheckItem {
  id: string;
  labelEn: string;
  labelKm: string;
  tipEn: string;
  tipKm: string;
}

export const SIM_NETWORK_SECURITY_CHECKS: SimNetworkCheckItem[] = [
  {
    id: 'sim-pin',
    labelEn: 'SIM / eSIM Lock PIN enabled (prevents stolen-SIM OTP theft)',
    labelKm: 'បានបើក SIM / eSIM PIN Lock (ការពារចោរលួចកាត SIM យក OTP)',
    tipEn: 'Change the default carrier PIN (usually 0000 or 1234).',
    tipKm: 'ប្តូរលេខ PIN ដើម (0000/1234) ទៅលេខផ្ទាល់ខ្លួន។',
  },
  {
    id: 'sim-port',
    labelEn: 'Carrier Number-Lock / SIM-Swap protection requested',
    labelKm: 'បានស្នើសុំការពារ SIM-Swap ពីក្រុមហ៊ុនទូរស័ព្ទ',
    tipEn: 'Blocks attackers from transferring your phone number to another SIM.',
    tipKm: 'ទប់ស្កាត់ការលួចប្តូរលេខទូរស័ព្ទទៅកាន់ SIM ផ្សេង។',
  },
  {
    id: 'sim-cf',
    labelEn: 'Dialed *#21# and confirmed zero unknown call/SMS forwards',
    labelKm: 'បានចុច *#21# ផ្ទៀងផ្ទាត់ថាគ្មានការបង្វែរការហៅ/SMS ចម្លែក',
    tipEn: 'If unexpected forwarding appears, disable with ##002#.',
    tipKm: 'បើមានការបង្វែរចម្លែក សូមបិទវិញដោយចុច ##002#។',
  },
  {
    id: 'sim-dns',
    labelEn: 'Encrypted DNS / Private DNS active to prevent public Wi-Fi spoofing',
    labelKm: 'បើក Encrypted DNS / Private DNS ការពារ Wi-Fi សាធារណៈ',
    tipEn: 'Use Cloudflare/Quad9 DNS-over-TLS/HTTPS for mobile browsing.',
    tipKm: 'ប្រើ DNS-over-TLS/HTTPS ពេលភ្ជាប់ Wi-Fi ខាងក្រៅ។',
  },
];

export interface BrowserLiveDeviceTelemetry {
  platform: string;
  userAgentShort: string;
  screenSpec: string;
  touchPoints: number;
  cpuCores: number | null;
  memoryGb: number | null;
  connectionType: string;
  online: boolean;
  language: string;
}

export function readBrowserDeviceTelemetry(): BrowserLiveDeviceTelemetry {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      platform: 'Unknown',
      userAgentShort: 'Unavailable',
      screenSpec: 'N/A',
      touchPoints: 0,
      cpuCores: null,
      memoryGb: null,
      connectionType: 'Unknown',
      online: true,
      language: 'en',
    };
  }
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { effectiveType?: string; downlink?: number };
  };
  const ua = nav.userAgent || '';
  const detectedOs = /iPhone|iPad|iPod/i.test(ua)
    ? 'iOS / iPadOS'
    : /Android/i.test(ua)
      ? 'Android'
      : /Windows/i.test(ua)
        ? 'Windows'
        : /Mac OS X/i.test(ua)
          ? 'macOS'
          : /Linux/i.test(ua)
            ? 'Linux'
            : nav.platform || 'Unknown OS';

  return {
    platform: detectedOs,
    userAgentShort: ua.slice(0, 72) + (ua.length > 72 ? '…' : ''),
    screenSpec: `${window.screen.width}×${window.screen.height} @${window.devicePixelRatio || 1}x`,
    touchPoints: nav.maxTouchPoints || 0,
    cpuCores: typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : null,
    memoryGb: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null,
    connectionType: nav.connection?.effectiveType
      ? `${nav.connection.effectiveType.toUpperCase()}${
          nav.connection.downlink ? ` · ~${nav.connection.downlink} Mbps` : ''
        }`
      : 'Standard',
    online: nav.onLine,
    language: nav.language || 'en',
  };
}
