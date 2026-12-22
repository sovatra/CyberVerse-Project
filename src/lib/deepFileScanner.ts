export type RealScanVerdict = 'clean' | 'low' | 'medium' | 'high' | 'critical';

export interface DeepFileFinding {
  id: string;
  fileName: string;
  sizeBytes: number;
  sha256: string;
  entropy: number;
  magicType: string;
  doubleExtension: boolean;
  disguisedExecutable: boolean;
  matchedSignals: string[];
  riskScore: number;
  verdict: RealScanVerdict;
  scannedAt: string;
}

const EXEC_EXTENSIONS = /\.(exe|dll|bat|cmd|ps1|vbs|js|jse|wsf|scr|msi|hta|apk|sh|elf|app|dmg|pkg|deb|rpm)$/i;
const DOC_EXTENSIONS = /\.(pdf|docx?|xlsx?|pptx?|jpg|jpeg|png|gif|webp|txt|csv|mp3|mp4|zip)$/i;

const SUSPICIOUS_TEXT_PATTERNS: Array<{ id: string; label: string; score: number; re: RegExp }> = [
  { id: 'ps-encoded', label: 'Obfuscated PowerShell (-enc / FromBase64String)', score: 35, re: /powershell(?:\.exe)?[\s\S]{0,60}(?:-enc|-encodedcommand|frombase64string)/i },
  { id: 'curl-pipe-sh', label: 'Remote shell pipe execution (curl/wget | sh)', score: 38, re: /(?:curl|wget)[^\n]{0,120}\|\s*(?:sudo\s+)?(?:ba)?sh\b/i },
  { id: 'eval-b64', label: 'Dynamic obfuscated eval/atob payload', score: 26, re: /\beval\s*\(\s*(?:atob|unescape|decodeuricomponent|String\.fromCharCode)/i },
  { id: 'cred-dump', label: 'Credential dumping indicator (mimikatz / sekurlsa / lsass)', score: 45, re: /\b(?:mimikatz|sekurlsa|lsass\.exe\s+dump|procdump\s+-ma)\b/i },
  { id: 'rev-shell', label: 'Potential reverse shell invocation', score: 42, re: /(?:\/dev\/tcp\/\d+\.\d+|nc\s+-e\s+\/bin\/|bash\s+-i\s+>&)/i },
  { id: 'android-risky', label: 'High-risk Android spyware permissions', score: 28, re: /(?:BIND_ACCESSIBILITY_SERVICE|READ_SMS|RECEIVE_SMS|SYSTEM_ALERT_WINDOW|REQUEST_INSTALL_PACKAGES)/ },
  { id: 'win-persist', label: 'Persistence registry/task command', score: 22, re: /(?:CurrentVersion\\Run|schtasks\s+\/create|HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion)/i },
  { id: 'susp-url', label: 'Suspicious direct IP HTTP download URL', score: 18, re: /http:\/\/\d{1,3}(?:\.\d{1,3}){3}[:/]/ },
];

export function computeShannonEntropy(bytes: Uint8Array): number {
  if (bytes.length === 0) return 0;
  const counts = new Uint32Array(256);
  const sampleLen = Math.min(bytes.length, 262_144); // cap 256KB for instant responsiveness
  for (let i = 0; i < sampleLen; i += 1) {
    counts[bytes[i]] += 1;
  }
  let entropy = 0;
  for (let i = 0; i < 256; i += 1) {
    if (counts[i] === 0) continue;
    const p = counts[i] / sampleLen;
    entropy -= p * Math.log2(p);
  }
  return Number(entropy.toFixed(2));
}

export function detectMagicSignature(bytes: Uint8Array): { type: string; isExecutable: boolean } {
  if (bytes.length < 4) return { type: 'Tiny/Text', isExecutable: false };
  const b0 = bytes[0];
  const b1 = bytes[1];
  const b2 = bytes[2];
  const b3 = bytes[3];

  if (b0 === 0x4d && b1 === 0x5a) return { type: 'Windows PE (MZ)', isExecutable: true };
  if (b0 === 0x7f && b1 === 0x45 && b2 === 0x4c && b3 === 0x46) return { type: 'Linux ELF Binary', isExecutable: true };
  if (
    (b0 === 0xfe && b1 === 0xed && b2 === 0xfa && (b3 === 0xce || b3 === 0xcf)) ||
    (b0 === 0xcf && b1 === 0xfa && b2 === 0xed && b3 === 0xfe) ||
    (b0 === 0xca && b1 === 0xfe && b2 === 0xba && b3 === 0xbe)
  ) {
    return { type: 'macOS Mach-O Binary', isExecutable: true };
  }
  if (b0 === 0x25 && b1 === 0x50 && b2 === 0x44 && b3 === 0x46) return { type: 'PDF Document', isExecutable: false };
  if (b0 === 0x50 && b1 === 0x4b && b2 === 0x03 && b3 === 0x04) return { type: 'ZIP / APK / Office Archive', isExecutable: false };
  if (b0 === 0x89 && b1 === 0x50 && b2 === 0x4e && b3 === 0x47) return { type: 'PNG Image', isExecutable: false };
  if (b0 === 0xff && b1 === 0xd8 && b2 === 0xff) return { type: 'JPEG Image', isExecutable: false };
  if (b0 === 0x23 && b1 === 0x21) return { type: 'Shell / Script Shebang (#!)', isExecutable: true };
  return { type: 'Generic / Text', isExecutable: false };
}

export function detectDoubleExtension(fileName: string): boolean {
  const parts = fileName.trim().split('.');
  if (parts.length < 3) return false;
  const last = `.${parts[parts.length - 1]}`;
  const prev = `.${parts[parts.length - 2]}`;
  return DOC_EXTENSIONS.test(prev) && EXEC_EXTENSIONS.test(last);
}

/**
 * Pure static analyzer run 100% locally in memory (zero file upload).
 */
export function analyzeFileBuffer(
  fileName: string,
  buffer: ArrayBuffer,
  sha256: string
): DeepFileFinding {
  const bytes = new Uint8Array(buffer);
  const entropy = computeShannonEntropy(bytes);
  const magic = detectMagicSignature(bytes);
  const doubleExtension = detectDoubleExtension(fileName);
  const claimsSafeDoc = DOC_EXTENSIONS.test(fileName) && !/\.zip$/i.test(fileName);
  const disguisedExecutable = magic.isExecutable && claimsSafeDoc && magic.type !== 'Shell / Script Shebang (#!)';

  let riskScore = 0;
  const matchedSignals: string[] = [];

  if (disguisedExecutable) {
    riskScore += 55;
    matchedSignals.push(`Disguised executable header (${magic.type}) inside non-executable filename`);
  }
  if (doubleExtension) {
    riskScore += 35;
    matchedSignals.push('Suspicious double extension (e.g. .pdf.exe or .jpg.apk)');
  }
  if (magic.isExecutable && EXEC_EXTENSIONS.test(fileName)) {
    riskScore += 10;
    matchedSignals.push(`Executable binary type (${magic.type})`);
  }
  if (entropy >= 7.5 && bytes.length >= 2048 && !/\.(png|jpg|jpeg|webp|gif|mp4|mp3|zip|pdf|apk)$/i.test(fileName)) {
    riskScore += 28;
    matchedSignals.push(`High Shannon entropy (${entropy} / 8.0) — possible packed or encrypted payload`);
  }

  // Decode up to 256 KB safely as UTF-8/latin text for signature inspection
  const slice = bytes.subarray(0, Math.min(bytes.length, 262_144));
  let text = '';
  try {
    text = new TextDecoder('utf-8', { fatal: false }).decode(slice);
  } catch {
    text = '';
  }
  if (text) {
    for (const rule of SUSPICIOUS_TEXT_PATTERNS) {
      if (rule.re.test(text)) {
        riskScore += rule.score;
        matchedSignals.push(rule.label);
      }
    }
  }

  riskScore = Math.max(0, Math.min(100, riskScore));
  let verdict: RealScanVerdict = 'clean';
  if (riskScore >= 70) verdict = 'critical';
  else if (riskScore >= 45) verdict = 'high';
  else if (riskScore >= 25) verdict = 'medium';
  else if (riskScore >= 10) verdict = 'low';

  return {
    id: `SCAN-${sha256.slice(0, 10) || Date.now().toString(36)}`,
    fileName,
    sizeBytes: bytes.length,
    sha256,
    entropy,
    magicType: magic.type,
    doubleExtension,
    disguisedExecutable,
    matchedSignals,
    riskScore,
    verdict,
    scannedAt: new Date().toISOString(),
  };
}

export async function scanRealLocalFile(file: File): Promise<DeepFileFinding> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  const sha256 = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return analyzeFileBuffer(file.name, buf, sha256);
}
