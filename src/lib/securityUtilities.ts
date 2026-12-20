export interface PasswordAuditResult {
  length: number;
  entropyBits: number;
  score: number; // 0-100
  label: 'Very Weak' | 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
  crackTimeLabel: string;
  warnings: string[];
  tips: string[];
  hasLower: boolean;
  hasUpper: boolean;
  hasDigit: boolean;
  hasSymbol: boolean;
}

const COMMON_WEAK_TOKENS = [
  'password',
  '123456',
  'qwerty',
  'admin',
  'welcome',
  'letmein',
  'iloveyou',
  'dragon',
  'monkey',
  'football',
  'cyber',
  'cambodia',
  'phnompenh',
];

function formatCrackTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 1) return 'Instant';
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  const mins = seconds / 60;
  if (mins < 60) return `${Math.round(mins)} minutes`;
  const hours = mins / 60;
  if (hours < 24) return `${Math.round(hours)} hours`;
  const days = hours / 24;
  if (days < 365) return `${Math.round(days)} days`;
  const years = days / 365;
  if (years < 1_000) return `${Math.round(years)} years`;
  if (years < 1_000_000) return `${Math.round(years / 1_000)}k years`;
  return 'Millions+ years';
}

/** 100% local in-browser password hygiene analyzer (never transmitted anywhere). */
export function analyzePasswordStrength(password: string): PasswordAuditResult {
  if (!password) {
    return {
      length: 0,
      entropyBits: 0,
      score: 0,
      label: 'Very Weak',
      crackTimeLabel: 'Instant',
      warnings: [],
      tips: ['Use a unique passphrase of 14+ characters or a password manager.'],
      hasLower: false,
      hasUpper: false,
      hasDigit: false,
      hasSymbol: false,
    };
  }

  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);

  let pool = 0;
  if (hasLower) pool += 26;
  if (hasUpper) pool += 26;
  if (hasDigit) pool += 10;
  if (hasSymbol) pool += 33;

  let entropyBits = password.length * Math.log2(Math.max(1, pool));
  const warnings: string[] = [];
  const tips: string[] = [];

  const lower = password.toLowerCase();
  const matchedWord = COMMON_WEAK_TOKENS.find((t) => lower.includes(t));
  if (matchedWord) {
    entropyBits = Math.max(8, entropyBits - 24);
    warnings.push(`Contains a predictable word or pattern ("${matchedWord}").`);
  }

  if (/(.)\1{2,}/.test(password)) {
    entropyBits = Math.max(8, entropyBits - 14);
    warnings.push('Contains 3+ repeated characters in a row.');
  }

  if (/(012|123|234|345|456|567|678|789|abc|bcd|cde|def|qwe|asd|zxc)/i.test(password)) {
    entropyBits = Math.max(8, entropyBits - 16);
    warnings.push('Contains a simple keyboard or sequential pattern.');
  }

  if (/(19\d\d|20[0-2]\d)/.test(password)) {
    entropyBits = Math.max(8, entropyBits - 10);
    warnings.push('Includes a recognizable year (easy to guess in targeted attacks).');
  }

  if (password.length < 12) {
    tips.push('Aim for at least 12–16 characters (length beats complex short words).');
  }
  if (!hasSymbol || !hasUpper) {
    tips.push('Mix uppercase letters, numbers, and symbols—or chain 4 random words.');
  }
  tips.push('Enable Passkeys or hardware/app 2FA so a leaked password alone cannot break in.');

  const clampedEntropy = Math.max(0, Math.round(entropyBits));
  // Assume 10^10 offline GPU guesses/sec
  const crackSeconds = Math.pow(2, clampedEntropy) / 1e10;

  let score = Math.min(100, Math.round((clampedEntropy / 85) * 100));
  if (password.length < 8) score = Math.min(score, 28);
  if (matchedWord && password.length < 14) score = Math.min(score, 40);

  const label: PasswordAuditResult['label'] =
    score >= 85
      ? 'Very Strong'
      : score >= 68
        ? 'Strong'
        : score >= 48
          ? 'Fair'
          : score >= 25
            ? 'Weak'
            : 'Very Weak';

  return {
    length: password.length,
    entropyBits: clampedEntropy,
    score,
    label,
    crackTimeLabel: formatCrackTime(crackSeconds),
    warnings,
    tips,
    hasLower,
    hasUpper,
    hasDigit,
    hasSymbol,
  };
}

export interface EmailHeaderForensicsResult {
  fromAddress: string | null;
  replyToAddress: string | null;
  returnPathAddress: string | null;
  subject: string | null;
  spfStatus: 'pass' | 'fail' | 'softfail' | 'none';
  dkimStatus: 'pass' | 'fail' | 'none';
  dmarcStatus: 'pass' | 'fail' | 'none';
  relayHops: string[];
  senderMismatch: boolean;
  riskScore: number; // 0-100 higher = riskier
  verdict: 'likely-legit' | 'suspicious' | 'likely-spoofed';
  findings: Array<{ severity: 'low' | 'medium' | 'high' | 'critical'; detail: string }>;
}

function extractDomain(address: string | null): string | null {
  if (!address) return null;
  const match = address.match(/@([a-z0-9.-]+\.[a-z]{2,})/i);
  return match ? match[1].toLowerCase() : null;
}

function extractHeaderValue(raw: string, headerName: string): string | null {
  const regex = new RegExp(`^${headerName}:\\s*(.+)$`, 'im');
  const match = raw.match(regex);
  return match ? match[1].trim() : null;
}

function extractAuthResult(raw: string, key: 'spf' | 'dkim' | 'dmarc'): 'pass' | 'fail' | 'softfail' | 'none' {
  const regex = new RegExp(`${key}=(pass|fail|softfail|neutral|temperror|permerror|none)`, 'i');
  const match = raw.match(regex);
  if (!match) return 'none';
  const val = match[1].toLowerCase();
  if (val === 'pass') return 'pass';
  if (val === 'softfail' || val === 'neutral') return 'softfail';
  if (val === 'fail' || val === 'permerror') return 'fail';
  return 'none';
}

export const SAMPLE_PHISHING_HEADERS = `From: "IT Security Desk" <alert@paypa1-support.xyz>
Reply-To: verify-now@dropmail-box.top
Return-Path: <bounce@bulk-mailer-91.xyz>
Subject: Urgent: Verify your SSO password within 24 hours
Received: from mail.suspicious-relay.xyz (203.0.113.77) by mx.company.org; Sat, 20 Dec 2026 07:12:04 +0000
Received: from unknown (198.51.100.19) by mail.suspicious-relay.xyz; Sat, 20 Dec 2026 07:11:58 +0000
Authentication-Results: mx.company.org; spf=fail (sender IP unauthorized); dkim=fail; dmarc=fail (p=none)`;

/** Parse raw email headers locally to inspect SPF/DKIM/DMARC, relay hops, and sender spoofing. */
export function analyzeEmailHeaders(rawHeaders: string): EmailHeaderForensicsResult {
  const raw = rawHeaders.trim();
  const fromAddress = extractHeaderValue(raw, 'From');
  const replyToAddress = extractHeaderValue(raw, 'Reply-To');
  const returnPathAddress = extractHeaderValue(raw, 'Return-Path');
  const subject = extractHeaderValue(raw, 'Subject');

  const spfStatus = extractAuthResult(raw, 'spf');
  const dkimStatus = extractAuthResult(raw, 'dkim') === 'softfail' ? 'fail' : (extractAuthResult(raw, 'dkim') as 'pass' | 'fail' | 'none');
  const dmarcStatus = extractAuthResult(raw, 'dmarc') === 'softfail' ? 'fail' : (extractAuthResult(raw, 'dmarc') as 'pass' | 'fail' | 'none');

  const relayHops = Array.from(raw.matchAll(/^Received:\s*(.+)$/gim)).map((m) => m[1].trim());

  const fromDomain = extractDomain(fromAddress);
  const replyDomain = extractDomain(replyToAddress);
  const returnDomain = extractDomain(returnPathAddress);

  const senderMismatch = Boolean(
    (fromDomain && replyDomain && fromDomain !== replyDomain) ||
      (fromDomain && returnDomain && fromDomain !== returnDomain)
  );

  const findings: EmailHeaderForensicsResult['findings'] = [];
  let riskScore = 0;

  if (spfStatus === 'fail') {
    riskScore += 30;
    findings.push({ severity: 'high', detail: 'SPF failed: sending IP is not authorized for the sender domain.' });
  } else if (spfStatus === 'softfail') {
    riskScore += 15;
    findings.push({ severity: 'medium', detail: 'SPF returned softfail/neutral—verify sender carefully.' });
  }

  if (dkimStatus === 'fail') {
    riskScore += 28;
    findings.push({ severity: 'high', detail: 'DKIM signature failed or was altered in transit.' });
  }

  if (dmarcStatus === 'fail') {
    riskScore += 30;
    findings.push({ severity: 'critical', detail: 'DMARC alignment failed—strong indicator of sender spoofing.' });
  }

  if (senderMismatch) {
    riskScore += 22;
    findings.push({
      severity: 'high',
      detail: `Domain mismatch detected (From: ${fromDomain ?? 'unknown'} vs Reply-To/Return-Path: ${replyDomain ?? returnDomain ?? 'unknown'}).`,
    });
  }

  if (subject && /(urgent|verify|suspended|password|wire transfer|invoice overdue)/i.test(subject)) {
    riskScore += 12;
    findings.push({ severity: 'medium', detail: 'Subject line uses pressure/urgency language common in phishing.' });
  }

  if (spfStatus === 'none' && dkimStatus === 'none' && dmarcStatus === 'none' && raw.length > 0) {
    riskScore += 10;
    findings.push({ severity: 'low', detail: 'No Authentication-Results header present—unable to confirm cryptographic origin.' });
  }

  const clamped = Math.min(100, riskScore);
  const verdict: EmailHeaderForensicsResult['verdict'] =
    clamped >= 60 ? 'likely-spoofed' : clamped >= 25 ? 'suspicious' : 'likely-legit';

  return {
    fromAddress,
    replyToAddress,
    returnPathAddress,
    subject,
    spfStatus,
    dkimStatus,
    dmarcStatus,
    relayHops,
    senderMismatch,
    riskScore: clamped,
    verdict,
    findings,
  };
}

export interface WifiCheckItem {
  id: string;
  labelEn: string;
  labelKm: string;
  tipEn: string;
  tipKm: string;
  weight: number;
}

export const WIFI_HARDENING_CHECKS: WifiCheckItem[] = [
  {
    id: 'wifi-wpa3',
    labelEn: 'Encryption set to WPA3-Personal or WPA2-AES (no WEP/TKIP)',
    labelKm: 'ប្រើការអ៊ិនគ្រីប WPA3 ឬ WPA2-AES (បិទ WEP/TKIP)',
    tipEn: 'Old WEP/TKIP ciphers can be cracked in minutes.',
    tipKm: 'WEP/TKIP ចាស់ងាយត្រូវបានបំបែក។',
    weight: 20,
  },
  {
    id: 'wifi-admin',
    labelEn: 'Default router admin password & username changed',
    labelKm: 'បានប្តូរពាក្យសម្ងាត់ Admin ដើមរបស់ Router',
    tipEn: 'Factory passwords allow anyone on LAN to hijack DNS.',
    tipKm: 'ពាក្យសម្ងាត់ដើមអនុញ្ញាតឲ្យអ្នកដទៃកែប្រែ DNS។',
    weight: 18,
  },
  {
    id: 'wifi-wps',
    labelEn: 'WPS (Wi-Fi Protected Setup) completely disabled',
    labelKm: 'បានបិទមុខងារ WPS ទាំងស្រុង',
    tipEn: '8-digit WPS PIN is vulnerable to rapid brute-force attacks.',
    tipKm: 'WPS PIN ងាយរងការវាយប្រហារ Brute-force។',
    weight: 14,
  },
  {
    id: 'wifi-wan',
    labelEn: 'Remote WAN admin management disabled',
    labelKm: 'បិទការគ្រប់គ្រង Router ពីខាងក្រៅ (WAN)',
    tipEn: 'Prevents internet bots from attacking your router login page.',
    tipKm: 'ការពារ Bot ពីអ៊ីនធឺណិតចូលទំព័រ Login របស់ Router។',
    weight: 14,
  },
  {
    id: 'wifi-fw',
    labelEn: 'Router firmware updated & auto-update enabled',
    labelKm: 'Firmware Router ថ្មីបំផុត និងបើក Auto-update',
    tipEn: 'Closes known botnet exploits targeting home/office routers.',
    tipKm: 'បិទចំណុចខ្សោយ Botnet លើ Router។',
    weight: 12,
  },
  {
    id: 'wifi-guest',
    labelEn: 'Separate Guest Wi-Fi & IoT isolation enabled',
    labelKm: 'បំបែក Guest Wi-Fi និងឧបករណ៍ IoT ដាច់ដោយឡែក',
    tipEn: 'Keeps smart cameras and visitor phones off your main laptops.',
    tipKm: 'ការពារកុំព្យូទ័រការងារពីទូរស័ព្ទភ្ញៀវ ឬកាមេរ៉ា។',
    weight: 12,
  },
  {
    id: 'wifi-upnp',
    labelEn: 'UPnP disabled & encrypted DNS (DoH/DoT) configured',
    labelKm: 'បិទ UPnP និងកំណត់ Encrypted DNS (DoH/DoT)',
    tipEn: 'Stops malware from silently opening router port forwards.',
    tipKm: 'រារាំងមេរោគមិនឲ្យបើក Port Forwarding ដោយស្ងាត់ៗ។',
    weight: 10,
  },
];

export function computeWifiSecurityScore(checkedIds: string[]): {
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  checkedCount: number;
  totalCount: number;
} {
  const totalWeight = WIFI_HARDENING_CHECKS.reduce((sum, i) => sum + i.weight, 0);
  const earned = WIFI_HARDENING_CHECKS.reduce(
    (sum, i) => sum + (checkedIds.includes(i.id) ? i.weight : 0),
    0
  );
  const score = totalWeight > 0 ? Math.round((earned / totalWeight) * 100) : 0;
  const grade: 'A' | 'B' | 'C' | 'D' | 'F' =
    score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F';

  return {
    score,
    grade,
    checkedCount: checkedIds.filter((id) => WIFI_HARDENING_CHECKS.some((c) => c.id === id)).length,
    totalCount: WIFI_HARDENING_CHECKS.length,
  };
}
