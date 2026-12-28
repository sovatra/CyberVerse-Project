import { escapeCsvCell } from './incidentResponse';

export type WifiOsTarget = 'windows' | 'macos' | 'linux' | 'android' | 'ios';

export interface SavedWifiEntry {
  id: string;
  ssid: string;
  security: string;
  password: string;
  sourceFormat: 'windows-netsh' | 'macos-airport' | 'linux-nmcli' | 'wifi-qr' | 'generic';
  strengthScore: number;
  strengthLabel: string;
  warning: string | null;
}

export interface WifiRecoveryGuide {
  os: WifiOsTarget;
  label: string;
  labelKm: string;
  stepsEn: string[];
  stepsKm: string[];
  commands: Array<{ titleEn: string; titleKm: string; command: string }>;
}

/**
 * Safe read-only OS Wi-Fi encryption & posture guides.
 * Never includes plaintext credential-dumping commands.
 */
export const WIFI_RECOVERY_GUIDES: WifiRecoveryGuide[] = [
  {
    os: 'windows',
    label: 'Windows 10/11',
    labelKm: 'Windows 10/11',
    stepsEn: [
      'Open Settings → Network & Internet → Wi-Fi → Manage known networks to review saved SSIDs.',
      'To verify your own active network encryption (WPA2/WPA3), run the safe read-only command below.',
      'If you legitimately need to view your own network key, use Windows Settings → Wi-Fi properties (protected by your login).',
    ],
    stepsKm: [
      'បើក Settings → Network & Internet → Wi-Fi → Manage known networks ដើម្បីពិនិត្យបញ្ជី Wi-Fi ដែលបានរក្សាទុក។',
      'ដើម្បីឆែកប្រភេទ Encryption (WPA2/WPA3) និងល្បឿនភ្ជាប់ សូមរត់ពាក្យបញ្ជាអាន-តែ-ប៉ុណ្ណោះខាងក្រោម។',
      'បើអ្នកជាម្ចាស់ និងភ្លេចលេខសម្ងាត់ខ្លួនឯង សូមមើលតាម Windows Settings → Wi-Fi Properties (ការពារដោយគណនីរបស់អ្នក)។',
    ],
    commands: [
      {
        titleEn: 'Inspect active Wi-Fi encryption, signal & link speed (read-only)',
        titleKm: 'ពិនិត្យប្រភេទ Encryption, កម្រិត Signal និងល្បឿន Wi-Fi (Read-only)',
        command: 'netsh wlan show interfaces',
      },
      {
        titleEn: 'List saved network profile names only (no keys)',
        titleKm: 'បង្ហាញតែឈ្មោះបណ្តាញ Wi-Fi ដែលបានរក្សាទុក (គ្មានពាក្យសម្ងាត់)',
        command: 'netsh wlan show profiles',
      },
    ],
  },
  {
    os: 'macos',
    label: 'macOS',
    labelKm: 'macOS',
    stepsEn: [
      'Open System Settings → Wi-Fi to inspect known networks and verify WPA2/WPA3 protection.',
      'Manage your own credentials securely inside System Settings or the Apple Passwords app (protected by Touch ID / login).',
      'Run the read-only command below to inspect your active Wi-Fi interface name and network.',
    ],
    stepsKm: [
      'បើក System Settings → Wi-Fi ដើម្បីពិនិត្យបញ្ជីបណ្តាញ និងកម្រិតការពារ WPA2/WPA3។',
      'គ្រប់គ្រងពាក្យសម្ងាត់របស់អ្នកផ្ទាល់ដោយសុវត្ថិភាពក្នុង System Settings ឬកម្មវិធី Passwords (Touch ID)។',
      'រត់ពាក្យបញ្ជាអាន-តែ-ប៉ុណ្ណោះខាងក្រោមដើម្បីពិនិត្យបណ្តាញ Wi-Fi ដែលកំពុងភ្ជាប់។',
    ],
    commands: [
      {
        titleEn: 'List preferred wireless network names only (no keys)',
        titleKm: 'បង្ហាញតែឈ្មោះបណ្តាញ Wi-Fi (គ្មានពាក្យសម្ងាត់)',
        command: 'networksetup -listpreferredwirelessnetworks en0',
      },
      {
        titleEn: 'Show currently joined Wi-Fi network',
        titleKm: 'បង្ហាញឈ្មោះ Wi-Fi ដែលកំពុងភ្ជាប់',
        command: 'networksetup -getairportnetwork en0',
      },
    ],
  },
  {
    os: 'linux',
    label: 'Linux',
    labelKm: 'Linux',
    stepsEn: [
      'Open Settings → Wi-Fi to inspect saved networks and remove unfamiliar public hotspots.',
      'Run the read-only nmcli commands below to audit nearby SSID security types (WPA3/WPA2/WEP/Open) and signal strength.',
      'Always upgrade routers away from WEP, TKIP, or open networks.',
    ],
    stepsKm: [
      'បើក Settings → Wi-Fi ដើម្បីពិនិត្យបណ្តាញដែលបានរក្សាទុក និងលុប Hotspot សាធារណៈដែលមិនស្គាល់។',
      'រត់ពាក្យបញ្ជា nmcli (Read-only) ខាងក្រោមដើម្បីឆែកប្រភេទ Security (WPA3/WPA2/WEP/Open) និង Signal។',
      'គួរតែផ្លាស់ប្តូរ Router ចេញពី WEP, TKIP ឬបណ្តាញគ្មានលេខសម្ងាត់។',
    ],
    commands: [
      {
        titleEn: 'Audit visible Wi-Fi security types & signal (no keys)',
        titleKm: 'ពិនិត្យប្រភេទសុវត្ថិភាព Wi-Fi ជុំវិញ & កម្រិត Signal',
        command: 'nmcli -f IN-USE,SSID,SECURITY,SIGNAL dev wifi list',
      },
      {
        titleEn: 'List saved wireless connection names only',
        titleKm: 'បង្ហាញតែឈ្មោះការភ្ជាប់ Wi-Fi ដែលបានរក្សាទុក',
        command: 'nmcli -t -f NAME,TYPE connection show | grep wireless',
      },
    ],
  },
  {
    os: 'android',
    label: 'Android',
    labelKm: 'Android',
    stepsEn: [
      'Open Settings → Network & Internet → Internet (or Connections → Wi-Fi).',
      'Tap the gear icon on your current network to verify security protocol (prefer WPA2/WPA3-SAE) and enable Private DNS.',
      'Remove old open café/hotel networks you no longer use to prevent auto-join spoofing.',
    ],
    stepsKm: [
      'ចូល Settings → Network & Internet → Internet (ឬ Connections → Wi-Fi)។',
      'ចុចរូបកងលើ Wi-Fi បច្ចុប្បន្នដើម្បីឆែក Security (គួរប្រើ WPA2/WPA3) និងបើក Private DNS។',
      'លុបបណ្តាញ Wi-Fi សាធារណៈចាស់ៗដែលលែងប្រើ ដើម្បីការពារការភ្ជាប់ដោយស្វ័យប្រវត្តិ។',
    ],
    commands: [
      {
        titleEn: 'Check active Wi-Fi link metadata via ADB (read-only)',
        titleKm: 'ពិនិត្យស្ថានភាពតំណភ្ជាប់ Wi-Fi តាម ADB (Read-only)',
        command: 'adb shell cmd wifi status',
      },
    ],
  },
  {
    os: 'ios',
    label: 'iOS / iPadOS',
    labelKm: 'iOS / iPadOS',
    stepsEn: [
      'Open Settings → Wi-Fi and tap the ⓘ icon next to your network to verify Security (WPA2/WPA3) and Private Wi-Fi Address.',
      'Disable "Auto-Join" on public hotspots and keep "Limit IP Address Tracking" turned on.',
      'Manage your own saved network credentials safely inside Apple Passwords (protected by Face ID / Touch ID).',
    ],
    stepsKm: [
      'ចូល Settings → Wi-Fi ហើយចុចរូប ⓘ ដើម្បីឆែក Security (WPA2/WPA3) និងបើក Private Wi-Fi Address។',
      'បិទ "Auto-Join" សម្រាប់ Wi-Fi សាធារណៈ និងបើក "Limit IP Address Tracking"។',
      'គ្រប់គ្រងពាក្យសម្ងាត់ផ្ទាល់ខ្លួនរបស់អ្នកដោយសុវត្ថិភាពក្នុងកម្មវិធី Passwords (Face ID / Touch ID)។',
    ],
    commands: [],
  },
];

export const SAMPLE_SAVED_WIFI_OUTPUT = `Profile Office-HQ-5G on interface Wi-Fi:
    SSID name              : "Office-HQ-5G"
    Authentication         : WPA3-Personal
    Cipher                 : GCMP-256

Profile Guest-Lobby-WiFi on interface Wi-Fi:
    SSID name              : "Guest-Lobby-WiFi"
    Authentication         : WPA2-Personal
    Cipher                 : CCMP

Profile Legacy-Cafe on interface Wi-Fi:
    SSID name              : "Legacy-Cafe"
    Authentication         : WEP
    Cipher                 : WEP

Guest-IoT:wpa2-tkip:signal-72`;

function evaluateEntry(
  idx: number,
  ssid: string,
  security: string,
  sourceFormat: SavedWifiEntry['sourceFormat']
): SavedWifiEntry {
  const secUpper = security.toUpperCase();
  const isOpen = secUpper.includes('OPEN') || secUpper.includes('NONE') || secUpper === 'NOPASS';
  const isWep = secUpper.includes('WEP');
  const isTkip = secUpper.includes('TKIP');
  const isWpa3 = secUpper.includes('WPA3') || secUpper.includes('SAE');
  const isWpa2 = secUpper.includes('WPA2') || secUpper.includes('CCMP') || secUpper.includes('RSN');
  const isEnterprise = secUpper.includes('ENTERPRISE') || secUpper.includes('802.1X') || secUpper.includes('EAP');

  let strengthScore = 50;
  let strengthLabel = 'Standard';
  let warning: string | null = null;

  if (isOpen) {
    strengthScore = 10;
    strengthLabel = 'Open (Unencrypted)';
    warning = 'Open/unencrypted network — traffic can be observed on shared Wi-Fi. Use a trusted VPN or disconnect.';
  } else if (isWep) {
    strengthScore = 15;
    strengthLabel = 'Critical (WEP)';
    warning = 'Legacy WEP encryption is obsolete and easily broken — upgrade router immediately to WPA2-AES or WPA3.';
  } else if (isTkip) {
    strengthScore = 40;
    strengthLabel = 'Weak (TKIP)';
    warning = 'Deprecated TKIP cipher detected — switch router security setting to WPA2-AES (CCMP) or WPA3-SAE.';
  } else if (isWpa3 || isEnterprise) {
    strengthScore = 95;
    strengthLabel = isEnterprise ? 'Strong (Enterprise 802.1X)' : 'Strong (WPA3)';
    warning = null;
  } else if (isWpa2) {
    strengthScore = 82;
    strengthLabel = 'Good (WPA2-AES)';
    warning = null;
  }

  return {
    id: `wifi-audit-${idx}-${ssid.replace(/[^a-z0-9]/gi, '').slice(0, 12)}`,
    ssid: ssid.trim(),
    security: security.trim() || 'Unknown',
    password: '[redacted]',
    sourceFormat,
    strengthScore,
    strengthLabel,
    warning,
  };
}

/**
 * Pure local parser that audits Wi-Fi SSID encryption posture ONLY.
 * Any accidentally pasted password/key fields are immediately discarded and never stored or returned.
 */
export function parseSavedWifiOutput(rawInput: string): SavedWifiEntry[] {
  const raw = rawInput.trim();
  if (!raw) return [];

  const entries: SavedWifiEntry[] = [];
  const seenKeys = new Set<string>();
  const pushUnique = (entry: SavedWifiEntry) => {
    const k = `${entry.ssid.toLowerCase()}::${entry.security.toLowerCase()}`;
    if (!entry.ssid || seenKeys.has(k)) return;
    seenKeys.add(k);
    entries.push(entry);
  };

  // 1. Parse Wi-Fi QR strings (reads SSID & encryption type ONLY; discards P: field)
  const qrMatches = raw.matchAll(/WIFI:([^;\n]*(?:;[^;\n]*)*);;/gi);
  for (const match of qrMatches) {
    const body = match[1];
    const tMatch = body.match(/(?:^|;)T:([^;]*)/i);
    const sMatch = body.match(/(?:^|;)S:([^;]*)/i);
    if (sMatch?.[1]) {
      const tVal = (tMatch?.[1] || 'WPA2').toUpperCase();
      pushUnique(evaluateEntry(entries.length, sMatch[1], tVal, 'wifi-qr'));
    }
  }

  // 2. Parse Windows netsh WLAN profile blocks (ignores any Key Content field)
  const netshBlocks = raw.split(/(?=Profile\s+.+?\s+on\s+interface)/i);
  for (const block of netshBlocks) {
    const ssidMatch = block.match(/SSID\s+name\s*:\s*"?([^"\r\n]+)"?/i);
    const authMatch = block.match(/Authentication\s*:\s*([^\r\n]+)/i);
    const cipherMatch = block.match(/Cipher\s*:\s*([^\r\n]+)/i);
    if (ssidMatch?.[1]) {
      const combinedSec = [authMatch?.[1]?.trim(), cipherMatch?.[1]?.trim()].filter(Boolean).join(' / ');
      pushUnique(
        evaluateEntry(entries.length, ssidMatch[1], combinedSec || 'WPA2-Personal', 'windows-netsh')
      );
    }
  }

  // 3. Parse Linux nmcli colon-separated metadata (reads SSID & security ONLY; discards secrets)
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    if (/^WIFI:/i.test(line)) continue;
    if (/Key\s+Content/i.test(line)) continue;
    if (/^All User Profile\s*:\s*(.+)$/i.test(line)) {
      const m = line.match(/^All User Profile\s*:\s*(.+)$/i);
      if (m?.[1]) {
        pushUnique(evaluateEntry(entries.length, m[1].trim(), 'Saved Profile (check router)', 'windows-netsh'));
      }
      continue;
    }

    const nmParts = line.split(':');
    if (
      nmParts.length >= 2 &&
      !/^(Authentication|Cipher|SSID\s+name|Key\s+Content|Profile\s+)/i.test(line) &&
      /(wpa3|wpa2|wpa-psk|wpa|sae|wep|tkip|ccmp|802\.1x|none|open)/i.test(nmParts[1]) &&
      !/password/i.test(line)
    ) {
      pushUnique(evaluateEntry(entries.length, nmParts[0], nmParts[1].toUpperCase(), 'linux-nmcli'));
    }
  }

  return entries;
}

/** Build a non-secret guest Wi-Fi QR metadata preview (never embeds credentials automatically). */
export function buildWifiQrPayload(ssid: string, security: string, _password?: string): string {
  const esc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');
  const secType = /wep/i.test(security)
    ? 'WEP'
    : /open|none|nopass/i.test(security)
      ? 'nopass'
      : 'WPA';
  return `WIFI:T:${secType};S:${esc(ssid)};P:${secType === 'nopass' ? '' : '<ENTER-YOUR-KEY>'};;`;
}

/** Export formula-safe CSV audit report (credentials are always redacted). */
export function buildSavedWifiCsv(entries: SavedWifiEntry[], _maskPasswords = true): string {
  const header = ['SSID', 'Security', 'Credentials', 'SecurityScore', 'GradeLabel', 'Warning'];
  const rows = [
    header,
    ...entries.map((e) => [
      e.ssid,
      e.security,
      'REDACTED',
      String(e.strengthScore),
      e.strengthLabel,
      e.warning ?? 'None',
    ]),
  ];
  return rows.map((row) => row.map((c) => escapeCsvCell(c)).join(',')).join('\n');
}
