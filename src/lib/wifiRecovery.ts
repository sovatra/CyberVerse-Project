import { escapeCsvCell } from './incidentResponse';
import { analyzePasswordStrength } from './securityUtilities';

export type WifiOsTarget = 'windows' | 'macos' | 'linux' | 'android' | 'ios';

export interface SavedWifiEntry {
  id: string;
  ssid: string;
  security: string;
  password: string;
  sourceFormat: 'windows-netsh' | 'macos-security' | 'linux-nmcli' | 'wifi-qr' | 'generic';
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

export const WIFI_RECOVERY_GUIDES: WifiRecoveryGuide[] = [
  {
    os: 'windows',
    label: 'Windows 10/11',
    labelKm: 'Windows 10/11',
    stepsEn: [
      'Open Command Prompt (cmd) or PowerShell as Administrator on your own PC.',
      'Run the list command to see every saved Wi-Fi profile name.',
      'Run the reveal command (or batch command) and paste the output into the local parser below.',
    ],
    stepsKm: [
      'បើក Command Prompt (cmd) ឬ PowerShell (Run as Administrator) លើកុំព្យូទ័ររបស់អ្នក។',
      'ដំណើរការពាក្យបញ្ជាទី១ ដើម្បីមើលឈ្មោះ Wi-Fi ដែលធ្លាប់ភ្ជាប់ទាំងអស់។',
      'ដំណើរការពាក្យបញ្ជាទី២ ហើយ Paste លទ្ធផលចូលក្នុងប្រអប់វិភាគខាងក្រោម។',
    ],
    commands: [
      {
        titleEn: 'List all saved Wi-Fi profiles',
        titleKm: 'បង្ហាញឈ្មោះ Wi-Fi ទាំងអស់ដែលធ្លាប់ភ្ជាប់',
        command: 'netsh wlan show profiles',
      },
      {
        titleEn: 'Reveal password for one Wi-Fi network',
        titleKm: 'បង្ហាញពាក្យសម្ងាត់ Wi-Fi មួយ',
        command: 'netsh wlan show profile name="YOUR_WIFI_NAME" key=clear',
      },
      {
        titleEn: 'Show all saved Wi-Fi passwords (PowerShell)',
        titleKm: 'បង្ហាញពាក្យសម្ងាត់ Wi-Fi ទាំងអស់ (PowerShell)',
        command:
          '(netsh wlan show profiles) | Select-String "All User Profile" | ForEach-Object { $n = ($_ -split ":")[1].Trim(); netsh wlan show profile name="$n" key=clear }',
      },
    ],
  },
  {
    os: 'macos',
    label: 'macOS',
    labelKm: 'macOS',
    stepsEn: [
      'Open Terminal on your Mac (or System Settings → Wi-Fi → ⋯ → Copy Password).',
      'Run the security command below and enter your Mac login password when prompted.',
      'Paste the output below to audit password strength or generate a sharing QR string.',
    ],
    stepsKm: [
      'បើក Terminal លើ Mac (ឬចូល System Settings → Wi-Fi → ⋯ → Copy Password)។',
      'ដំណើរការពាក្យបញ្ជាខាងក្រោម និងវាយលេខសម្ងាត់ចូល Mac របស់អ្នក។',
      'Paste លទ្ធផលខាងក្រោមដើម្បីពិនិត្យកម្រិតសុវត្ថិភាពពាក្យសម្ងាត់។',
    ],
    commands: [
      {
        titleEn: 'List preferred saved Wi-Fi networks',
        titleKm: 'បង្ហាញបញ្ជី Wi-Fi ដែលបានរក្សាទុក',
        command: 'networksetup -listpreferredwirelessnetworks en0',
      },
      {
        titleEn: 'Reveal password from Keychain',
        titleKm: 'បង្ហាញពាក្យសម្ងាត់ពី Keychain',
        command: 'security find-generic-password -wa "YOUR_WIFI_NAME"',
      },
    ],
  },
  {
    os: 'linux',
    label: 'Linux',
    labelKm: 'Linux',
    stepsEn: [
      'Open Terminal on your Linux machine using NetworkManager.',
      'Run the nmcli command to list saved Wi-Fi connections and reveal PSKs.',
      'Paste the output below to inspect and check security grade.',
    ],
    stepsKm: [
      'បើក Terminal លើ Linux (NetworkManager)។',
      'ដំណើរការពាក្យបញ្ជា nmcli ដើម្បីមើល Wi-Fi និងពាក្យសម្ងាត់។',
      'Paste លទ្ធផលខាងក្រោមដើម្បីពិនិត្យកម្រិតសុវត្ថិភាព។',
    ],
    commands: [
      {
        titleEn: 'List saved Wi-Fi connections',
        titleKm: 'បង្ហាញការភ្ជាប់ Wi-Fi ដែលបានរក្សាទុក',
        command: 'nmcli -t -f NAME,TYPE connection show | grep wireless',
      },
      {
        titleEn: 'Show saved Wi-Fi passwords (nmcli)',
        titleKm: 'បង្ហាញពាក្យសម្ងាត់ Wi-Fi (nmcli)',
        command: 'nmcli -s -g 802-11-wireless.ssid,802-11-wireless-security.key-mgmt,802-11-wireless-security.psk connection show "YOUR_WIFI_NAME"',
      },
    ],
  },
  {
    os: 'android',
    label: 'Android',
    labelKm: 'Android',
    stepsEn: [
      'Open Settings → Network & Internet → Internet (or Connections → Wi-Fi).',
      'Tap the gear icon on any saved Wi-Fi network, then tap "Share" and verify fingerprint/PIN.',
      'Copy the plain password shown under the QR code (or paste WIFI:T:... string below).',
    ],
    stepsKm: [
      'ចូល Settings → Network & Internet → Wi-Fi។',
      'ចុចរូបកងលើ Wi-Fi ដែលធ្លាប់ភ្ជាប់ រួចចុច "Share" ហើយផ្ទៀងផ្ទាត់ស្នាមម្រាមដៃ/PIN។',
      'ចម្លងពាក្យសម្ងាត់ក្រោម QR Code ឬ Paste ទម្រង់ WIFI:T:... ខាងក្រោម។',
    ],
    commands: [
      {
        titleEn: 'Check saved Wi-Fi via rooted/debug shell (read-only)',
        titleKm: 'ពិនិត្យ Wi-Fi តាម ADB (ត្រូវការសិទ្ធិ)',
        command: 'adb shell cmd wifi list-networks',
      },
    ],
  },
  {
    os: 'ios',
    label: 'iOS / iPadOS',
    labelKm: 'iOS / iPadOS',
    stepsEn: [
      'Open Settings → Wi-Fi → tap "Edit" in the top-right corner (or open the Passwords app on iOS 18+).',
      'Unlock with Face ID / Touch ID to view every previously connected Wi-Fi network.',
      'Tap the ⓘ icon next to any network and tap "Password" to reveal & copy securely.',
    ],
    stepsKm: [
      'ចូល Settings → Wi-Fi → ចុច "Edit" ខាងស្តាំលើ (ឬបើកកម្មវិធី Passwords លើ iOS 18+)។',
      'ដោះសោដោយ Face ID / Touch ID ដើម្បីមើល Wi-Fi ដែលធ្លាប់ភ្ជាប់ទាំងអស់។',
      'ចុចរូប ⓘ នៅជាប់ឈ្មោះ Wi-Fi ហើយចុច "Password" ដើម្បីបង្ហាញ និងចម្លង។',
    ],
    commands: [],
  },
];

export const SAMPLE_SAVED_WIFI_OUTPUT = `Profile Office-HQ-5G on interface Wi-Fi:
    SSID name              : "Office-HQ-5G"
    Authentication         : WPA2-Personal
    Key Content            : Mekong!Secure#2026

Profile Guest-Lobby-WiFi on interface Wi-Fi:
    SSID name              : "Guest-Lobby-WiFi"
    Authentication         : WPA2-Personal
    Key Content            : welcome123

Profile Legacy-Cafe on interface Wi-Fi:
    SSID name              : "Legacy-Cafe"
    Authentication         : WEP
    Key Content            : 1234567890

WIFI:T:WPA;S:Studio-Backup;P:Cedar!River_98*Drift;;`;

function evaluateEntry(
  idx: number,
  ssid: string,
  security: string,
  password: string,
  sourceFormat: SavedWifiEntry['sourceFormat']
): SavedWifiEntry {
  const secUpper = security.toUpperCase();
  const isOpen = secUpper.includes('OPEN') || secUpper.includes('NONE') || (!password && !secUpper.includes('WPA'));
  const isWep = secUpper.includes('WEP') || secUpper.includes('TKIP');
  const audit = analyzePasswordStrength(password);

  let warning: string | null = null;
  if (isOpen) {
    warning = 'Open/unencrypted network — traffic can be intercepted on shared Wi-Fi.';
  } else if (isWep) {
    warning = 'Legacy WEP/TKIP cipher — upgrade router to WPA2-AES or WPA3.';
  } else if (audit.score < 50) {
    warning = `Weak Wi-Fi password (${audit.label}) — consider changing to 14+ random characters.`;
  }

  return {
    id: `wifi-saved-${idx}-${ssid.replace(/[^a-z0-9]/gi, '').slice(0, 12)}`,
    ssid: ssid.trim(),
    security: security.trim() || (password ? 'WPA2/WPA3' : 'Open'),
    password,
    sourceFormat,
    strengthScore: isOpen ? 0 : audit.score,
    strengthLabel: isOpen ? 'Open (No Password)' : audit.label,
    warning,
  };
}

/** Pure local parser for Windows netsh, macOS security, Linux nmcli, or Wi-Fi QR payloads. */
export function parseSavedWifiOutput(rawInput: string): SavedWifiEntry[] {
  const raw = rawInput.trim();
  if (!raw) return [];

  const entries: SavedWifiEntry[] = [];
  const seenKeys = new Set<string>();
  const pushUnique = (entry: SavedWifiEntry) => {
    const k = `${entry.ssid.toLowerCase()}::${entry.password}`;
    if (!entry.ssid || seenKeys.has(k)) return;
    seenKeys.add(k);
    entries.push(entry);
  };

  // 1. Parse Wi-Fi QR strings (WIFI:T:WPA;S:MyNet;P:Secret;;)
  const qrMatches = raw.matchAll(/WIFI:([^;\n]*(?:;[^;\n]*)*);;/gi);
  for (const match of qrMatches) {
    const body = match[1];
    const tMatch = body.match(/(?:^|;)T:([^;]*)/i);
    const sMatch = body.match(/(?:^|;)S:([^;]*)/i);
    const pMatch = body.match(/(?:^|;)P:([^;]*)/i);
    if (sMatch?.[1]) {
      pushUnique(
        evaluateEntry(entries.length, sMatch[1], tMatch?.[1] || 'WPA', pMatch?.[1] || '', 'wifi-qr')
      );
    }
  }

  // 2. Parse Windows netsh WLAN profile blocks
  const netshBlocks = raw.split(/(?=Profile\s+.+?\s+on\s+interface)/i);
  for (const block of netshBlocks) {
    const ssidMatch = block.match(/SSID\s+name\s*:\s*"?([^"\r\n]+)"?/i);
    const authMatch = block.match(/Authentication\s*:\s*([^\r\n]+)/i);
    const keyMatch = block.match(/Key\s+Content\s*:\s*([^\r\n]+)/i);
    if (ssidMatch?.[1]) {
      pushUnique(
        evaluateEntry(
          entries.length,
          ssidMatch[1],
          authMatch?.[1] || 'WPA2-Personal',
          keyMatch?.[1]?.trim() || '',
          'windows-netsh'
        )
      );
    }
  }

  // 3. Parse Linux nmcli colon-separated lines (SSID:wpa-psk:secret) or key:value lines
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    if (/^WIFI:/i.test(line)) continue;
    if (/^802-11-wireless\.ssid:/i.test(line)) continue;
    const nmParts = line.split(':');
    if (
      nmParts.length >= 3 &&
      /(wpa-psk|sae|wep|none|open)/i.test(nmParts[1]) &&
      !/Authentication|SSID name|Key Content/i.test(line)
    ) {
      pushUnique(
        evaluateEntry(
          entries.length,
          nmParts[0],
          nmParts[1].toUpperCase(),
          nmParts.slice(2).join(':'),
          'linux-nmcli'
        )
      );
      continue;
    }

    // macOS security find-generic-password single line ("password: \"secret\"")
    const macMatch = line.match(/acct".*?"([^"]+)".*password:\s*"([^"]+)"/i);
    if (macMatch?.[1]) {
      pushUnique(evaluateEntry(entries.length, macMatch[1], 'WPA2/WPA3', macMatch[2], 'macos-security'));
    }
  }

  return entries;
}

/** Build standard Wi-Fi share QR string. */
export function buildWifiQrPayload(ssid: string, security: string, password: string): string {
  const esc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');
  const secType = /wep/i.test(security) ? 'WEP' : /open|none/i.test(security) || !password ? 'nopass' : 'WPA';
  return `WIFI:T:${secType};S:${esc(ssid)};P:${secType === 'nopass' ? '' : esc(password)};;`;
}

/** Export formula-safe CSV of recovered Wi-Fi networks (with option to mask passwords). */
export function buildSavedWifiCsv(entries: SavedWifiEntry[], maskPasswords: boolean): string {
  const header = ['SSID', 'Security', 'Password', 'StrengthScore', 'StrengthLabel', 'Warning'];
  const rows = [
    header,
    ...entries.map((e) => [
      e.ssid,
      e.security,
      maskPasswords ? (e.password ? '••••••••' : '') : e.password,
      String(e.strengthScore),
      e.strengthLabel,
      e.warning ?? 'None',
    ]),
  ];
  return rows.map((row) => row.map((c) => escapeCsvCell(c)).join(',')).join('\n');
}
