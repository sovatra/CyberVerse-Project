import type { EndpointFileFinding, EndpointRiskLevel } from './types';

export interface EndpointRiskSummary {
  total: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  quarantined: number;
  deleted: number;
  active: number;
  healthScore: number;
}

export interface LocalFileAnalysis {
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  sha256: string;
  entropy: number;
  riskLevel: EndpointRiskLevel;
  indicators: string[];
  recommendation: string;
}

export function summarizeEndpointFindings(
  findings: EndpointFileFinding[]
): EndpointRiskSummary {
  let critical = 0;
  let high = 0;
  let medium = 0;
  let low = 0;
  let quarantined = 0;
  let deleted = 0;

  for (const item of findings) {
    if (item.status === 'quarantined') {
      quarantined += 1;
      continue;
    }
    if (item.status === 'deleted') {
      deleted += 1;
      continue;
    }
    if (item.riskLevel === 'critical') critical += 1;
    else if (item.riskLevel === 'high') high += 1;
    else if (item.riskLevel === 'medium') medium += 1;
    else low += 1;
  }

  const active = critical + high + medium + low;
  const penalty = critical * 28 + high * 14 + medium * 6 + low * 2;
  const healthScore = Math.max(0, Math.min(100, 100 - penalty));

  return {
    total: findings.length,
    critical,
    high,
    medium,
    low,
    quarantined,
    deleted,
    active,
    healthScore,
  };
}

/**
 * Calculates Shannon entropy (0..8 bits/byte) to highlight packed/encrypted payloads.
 */
export function calculateByteEntropy(bytes: Uint8Array): number {
  if (bytes.length === 0) return 0;
  const counts = new Uint32Array(256);
  for (let i = 0; i < bytes.length; i += 1) {
    counts[bytes[i]] += 1;
  }
  let entropy = 0;
  const len = bytes.length;
  for (let i = 0; i < 256; i += 1) {
    if (counts[i] === 0) continue;
    const p = counts[i] / len;
    entropy -= p * Math.log2(p);
  }
  return Number(entropy.toFixed(2));
}

const HIGH_RISK_EXTENSIONS = [
  '.exe',
  '.dll',
  '.sys',
  '.scr',
  '.bat',
  '.cmd',
  '.vbs',
  '.ps1',
  '.hta',
  '.jar',
  '.msi',
  '.sh',
  '.dmg',
  '.pkg',
  '.elf',
  '.bin',
];

const SUSPICIOUS_TEXT_PATTERNS = [
  { regex: /powershell\s+-(?:enc|encodedcommand|w\s+hidden)/i, label: 'Encoded/hidden PowerShell execution pattern' },
  { regex: /eval\s*\(\s*(?:atob|base64_decode|fromCharCode)/i, label: 'Obfuscated dynamic script evaluation' },
  { regex: /\/etc\/ld\.so\.preload/i, label: 'References Linux LD_PRELOAD hooking path' },
  { regex: /curl\s+[^|\n]+\|\s*(?:sh|bash)/i, label: 'Piped remote shell download-and-execute pattern' },
  { regex: /mimikatz|keylogger|ransom|cryptolocker/i, label: 'Contains high-risk threat tool keyword' },
];

export function evaluateLocalFileSignals(params: {
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  sha256: string;
  bytes: Uint8Array;
}): LocalFileAnalysis {
  const lowerName = params.fileName.toLowerCase();
  const indicators: string[] = [];
  let riskScore = 0;

  // Double extension check (e.g., invoice.pdf.exe)
  const parts = lowerName.split('.');
  if (parts.length >= 3) {
    const finalExt = `.${parts[parts.length - 1]}`;
    const prevExt = `.${parts[parts.length - 2]}`;
    if (
      HIGH_RISK_EXTENSIONS.includes(finalExt) &&
      ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.jpg', '.png', '.txt'].includes(prevExt)
    ) {
      indicators.push(`Double-extension lure detected (${prevExt}${finalExt}).`);
      riskScore += 4;
    }
  }

  if (HIGH_RISK_EXTENSIONS.some((ext) => lowerName.endsWith(ext))) {
    indicators.push('Executable or script extension requires verification before launching.');
    riskScore += 2;
  }

  const entropy = calculateByteEntropy(params.bytes);
  if (entropy >= 7.35 && params.fileSizeBytes > 2048) {
    indicators.push(`Very high byte entropy (${entropy} / 8.0) suggesting packed or encrypted content.`);
    riskScore += 2;
  }

  // Inspect first 64KB as text for known suspicious script patterns
  const sampleSlice = params.bytes.subarray(0, Math.min(params.bytes.length, 65536));
  try {
    const text = new TextDecoder('utf-8', { fatal: false }).decode(sampleSlice);
    for (const pattern of SUSPICIOUS_TEXT_PATTERNS) {
      if (pattern.regex.test(text)) {
        indicators.push(pattern.label);
        riskScore += 3;
      }
    }
  } catch {
    // Ignore decode failures for binary blobs
  }

  let riskLevel: EndpointRiskLevel = 'low';
  let recommendation = 'No obvious malware indicators found locally. Always verify trusted source signatures.';

  if (riskScore >= 5) {
    riskLevel = 'critical';
    recommendation = 'Do not execute this file. Delete immediately or move to quarantine for forensics.';
  } else if (riskScore >= 3) {
    riskLevel = 'high';
    recommendation = 'Treat with caution. Verify publisher signature and inspect in an isolated sandbox.';
  } else if (riskScore >= 2) {
    riskLevel = 'medium';
    recommendation = 'Confirm the origin and hash match the official vendor release before opening.';
  }

  return {
    fileName: params.fileName,
    fileSizeBytes: params.fileSizeBytes,
    mimeType: params.mimeType || 'application/octet-stream',
    sha256: params.sha256,
    entropy,
    riskLevel,
    indicators,
    recommendation,
  };
}
