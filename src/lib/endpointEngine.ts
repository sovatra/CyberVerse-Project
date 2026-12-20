import type {
  EndpointDevice,
  EndpointFileFinding,
  EndpointRiskLevel,
  PersistenceEntry,
  RunningProcessItem,
  ScanDepth,
} from './types';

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

export const INITIAL_ENDPOINT_DEVICES: EndpointDevice[] = [
  {
    id: 'DEV-WIN-01',
    name: 'WORKSTATION-WIN11',
    osFamily: 'windows',
    osVersion: 'Windows 11 Pro 24H2 (Build 26100)',
    architecture: 'x64',
    ip: '10.42.12.104',
    user: 'sovatra.admin',
    lastSeen: '2026-12-19T14:20:00Z',
    firewallEnabled: true,
    realtimeProtection: true,
    diskEncrypted: true,
    pendingPatches: 2,
    kernelIntegrity: 'verified',
    permissionGranted: false,
  },
  {
    id: 'DEV-MAC-01',
    name: 'MacBook-Pro-SecLab',
    osFamily: 'macos',
    osVersion: 'macOS Sequoia 15.2',
    architecture: 'arm64 (Apple Silicon)',
    ip: '10.42.12.118',
    user: 'elena.vance',
    lastSeen: '2026-12-19T14:19:15Z',
    firewallEnabled: true,
    realtimeProtection: true,
    diskEncrypted: true,
    pendingPatches: 0,
    kernelIntegrity: 'verified',
    permissionGranted: false,
  },
  {
    id: 'DEV-LNX-01',
    name: 'prod-jump-ubuntu01',
    osFamily: 'linux',
    osVersion: 'Ubuntu 24.04.1 LTS (Kernel 6.8)',
    architecture: 'x86_64',
    ip: '10.42.8.22',
    user: 'ops-root',
    lastSeen: '2026-12-19T14:21:05Z',
    firewallEnabled: true,
    realtimeProtection: false,
    diskEncrypted: true,
    pendingPatches: 4,
    kernelIntegrity: 'warning',
    permissionGranted: false,
  },
  {
    id: 'DEV-OTH-01',
    name: 'edge-appli-bsd04',
    osFamily: 'other',
    osVersion: 'FreeBSD 14.1 / Custom Appliance',
    architecture: 'amd64',
    ip: '10.42.99.4',
    user: 'net-appliance',
    lastSeen: '2026-12-19T14:17:40Z',
    firewallEnabled: true,
    realtimeProtection: true,
    diskEncrypted: false,
    pendingPatches: 1,
    kernelIntegrity: 'verified',
    permissionGranted: false,
  },
];

export const INITIAL_ENDPOINT_FINDINGS: EndpointFileFinding[] = [
  // Windows
  {
    id: 'FILE-WIN-01',
    deviceId: 'DEV-WIN-01',
    fileName: 'svchost_updater.exe',
    filePath: 'C:\\ProgramData\\SystemCache\\svchost_updater.exe',
    fileSizeKb: 1428,
    riskLevel: 'critical',
    threatType: 'Rootkit / Trojan Dropper',
    detectionLayer: 'kernel',
    signature: 'Win32.Trojan.StealthRootkit.Gen',
    sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    reason: 'Masquerades as a Windows system binary outside System32 and registers an unsigned boot service.',
    recommendation: 'Delete immediately and revoke persistence registry entry.',
    status: 'active',
    detectedAt: '2026-12-19T14:15:10Z',
  },
  {
    id: 'FILE-WIN-02',
    deviceId: 'DEV-WIN-01',
    fileName: 'invoice_2026.pdf.vbs',
    filePath: 'C:\\Users\\sovatra.admin\\Downloads\\invoice_2026.pdf.vbs',
    fileSizeKb: 42,
    riskLevel: 'high',
    threatType: 'Malicious Script',
    detectionLayer: 'filesystem',
    signature: 'VBS.Downloader.Obfuscated.A',
    sha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    reason: 'Double-extension lure containing encoded PowerShell download cradle.',
    recommendation: 'Quarantine or delete after user verification.',
    status: 'active',
    detectedAt: '2026-12-19T14:12:44Z',
  },
  {
    id: 'FILE-WIN-03',
    deviceId: 'DEV-WIN-01',
    fileName: 'win_helper_ext.dll',
    filePath: 'C:\\Users\\sovatra.admin\\AppData\\Local\\Temp\\win_helper_ext.dll',
    fileSizeKb: 312,
    riskLevel: 'medium',
    threatType: 'Adware / PUP',
    detectionLayer: 'startup',
    signature: 'PUP.Optional.BrowserHijack',
    sha256: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
    reason: 'Unsigned DLL modifying default proxy settings during user logon.',
    recommendation: 'Review source application and remove if unrecognized.',
    status: 'active',
    detectedAt: '2026-12-19T13:58:02Z',
  },
  {
    id: 'FILE-WIN-04',
    deviceId: 'DEV-WIN-01',
    fileName: 'old_vpn_setup.tmp',
    filePath: 'C:\\Users\\sovatra.admin\\Downloads\\old_vpn_setup.tmp',
    fileSizeKb: 8920,
    riskLevel: 'low',
    threatType: 'Unverified Installer Cache',
    detectionLayer: 'filesystem',
    signature: 'Heuristic.StaleUnsignedTemp',
    sha256: '6b86b273ff34fce19d6b804eff5a3f5747ada4eaa22f1d49c01e52ddb7875b4b',
    reason: 'Leftover installer fragment with expired code-signing certificate.',
    recommendation: 'Safe to clean up to reduce attack surface.',
    status: 'active',
    detectedAt: '2026-12-19T13:22:18Z',
  },
  // macOS
  {
    id: 'FILE-MAC-01',
    deviceId: 'DEV-MAC-01',
    fileName: 'com.apple.spotlight.syncd',
    filePath: '/Users/elena.vance/Library/LaunchAgents/.hidden/com.apple.spotlight.syncd',
    fileSizeKb: 644,
    riskLevel: 'critical',
    threatType: 'Persistent Info-Stealer',
    detectionLayer: 'startup',
    signature: 'OSX.Stealer.KeychainProbe.B',
    sha256: 'd4735e3a265e16eee03f59718b9b5d03019c07d8b6c51f90da3a666eec13ab35',
    reason: 'Spoofs an Apple LaunchAgent inside a hidden user folder and queries keychain credentials.',
    recommendation: 'Delete immediately and rotate local passwords.',
    status: 'active',
    detectedAt: '2026-12-19T14:09:30Z',
  },
  {
    id: 'FILE-MAC-02',
    deviceId: 'DEV-MAC-01',
    fileName: 'codec_patch.dylib',
    filePath: '/tmp/codec_patch.dylib',
    fileSizeKb: 224,
    riskLevel: 'high',
    threatType: 'Unsigned Dynamic Library',
    detectionLayer: 'memory',
    signature: 'OSX.Adload.DylibInject',
    sha256: '4e07408562bedb8b60ce05c1decfe3ad16b72230967de01f640b7e4729b49fce',
    reason: 'Ad-hoc signed library spawned from /tmp requesting network socket binding.',
    recommendation: 'Quarantine and verify calling process.',
    status: 'active',
    detectedAt: '2026-12-19T13:47:12Z',
  },
  {
    id: 'FILE-MAC-03',
    deviceId: 'DEV-MAC-01',
    fileName: 'promo_toolbar_pkg.dmg',
    filePath: '/Users/elena.vance/Downloads/promo_toolbar_pkg.dmg',
    fileSizeKb: 4310,
    riskLevel: 'medium',
    threatType: 'Potentially Unwanted Package',
    detectionLayer: 'filesystem',
    signature: 'OSX.PUP.Bundler',
    sha256: 'ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d',
    reason: 'Unnotarized disk image downloaded from untrusted mirror.',
    recommendation: 'Remove unused installer image.',
    status: 'active',
    detectedAt: '2026-12-19T12:55:00Z',
  },
  // Linux
  {
    id: 'FILE-LNX-01',
    deviceId: 'DEV-LNX-01',
    fileName: 'libproc_hide.so',
    filePath: '/usr/local/lib/.kcache/libproc_hide.so',
    fileSizeKb: 188,
    riskLevel: 'critical',
    threatType: 'LD_PRELOAD Kernel/Userland Rootkit',
    detectionLayer: 'kernel',
    signature: 'ELF.Rootkit.HiddenSocket.X',
    sha256: '7902699be42c8a8e46fbbb4501726517e86b22c56a189f7625a6da49081b2451',
    reason: 'Referenced in /etc/ld.so.preload to conceal unauthorized TCP listeners and cron jobs.',
    recommendation: 'Delete immediately and rebuild trust on compromised host.',
    status: 'active',
    detectedAt: '2026-12-19T14:19:55Z',
  },
  {
    id: 'FILE-LNX-02',
    deviceId: 'DEV-LNX-01',
    fileName: 'xmrig_worker',
    filePath: '/var/tmp/.systemd-sync/xmrig_worker',
    fileSizeKb: 3820,
    riskLevel: 'high',
    threatType: 'Cryptominer Binary',
    detectionLayer: 'memory',
    signature: 'ELF.CoinMiner.XMRig.Custom',
    sha256: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
    reason: 'Hidden binary consuming 78% CPU and dialing mining pool stratum port 3333.',
    recommendation: 'Terminate process and quarantine or delete file.',
    status: 'active',
    detectedAt: '2026-12-19T14:04:11Z',
  },
  {
    id: 'FILE-LNX-03',
    deviceId: 'DEV-LNX-01',
    fileName: 'debug_ssh_backup.sh',
    filePath: '/tmp/debug_ssh_backup.sh',
    fileSizeKb: 14,
    riskLevel: 'low',
    threatType: 'Insecure World-Readable Script',
    detectionLayer: 'filesystem',
    signature: 'Policy.Perm777Script',
    sha256: 'e7f6c011776e8db7cd330b54174fd76f7d0216b612387a5ffcfb81e6f0919683',
    reason: 'Script has mode 0777 permissions inside shared /tmp directory.',
    recommendation: 'Restrict permissions or delete stale maintenance script.',
    status: 'active',
    detectedAt: '2026-12-19T13:10:08Z',
  },
  // Other OS
  {
    id: 'FILE-OTH-01',
    deviceId: 'DEV-OTH-01',
    fileName: 'snmp_trap_hook.sh',
    filePath: '/var/db/custom/.hooks/snmp_trap_hook.sh',
    fileSizeKb: 26,
    riskLevel: 'high',
    threatType: 'Unauthorized Shell Hook',
    detectionLayer: 'startup',
    signature: 'UNIX.Backdoor.ReverseShell.Sh',
    sha256: '2c624232cdd221771294dfbb310aca000a0df6ac8b66b696d90ef06fdefb64a3',
    reason: 'Spawns outbound netcat tunnel on appliance SNMP trap event.',
    recommendation: 'Delete file and audit appliance cron/rc.conf hooks.',
    status: 'active',
    detectedAt: '2026-12-19T14:02:19Z',
  },
  {
    id: 'FILE-OTH-02',
    deviceId: 'DEV-OTH-01',
    fileName: 'diag_dump_old.tar',
    filePath: '/var/log/diag_dump_old.tar',
    fileSizeKb: 14200,
    riskLevel: 'low',
    threatType: 'Sensitive Diagnostic Archive',
    detectionLayer: 'filesystem',
    signature: 'Policy.StaleLogArchive',
    sha256: '19581e27de7ced00ff1ce50b2047e7a567c76b1cbaebabe5ef03f7c3017bb5b7',
    reason: 'Archived configuration dump may contain plaintext legacy secrets.',
    recommendation: 'Review and purge outdated archive.',
    status: 'active',
    detectedAt: '2026-12-19T11:45:00Z',
  },
];

export const INITIAL_PERSISTENCE_ENTRIES: PersistenceEntry[] = [
  {
    id: 'PER-WIN-01',
    deviceId: 'DEV-WIN-01',
    name: 'SysCacheUpdaterSvc',
    mechanism: 'Windows Service / Run Key',
    path: 'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run\\SysCache',
    riskLevel: 'critical',
    signed: false,
    enabled: true,
  },
  {
    id: 'PER-WIN-02',
    deviceId: 'DEV-WIN-01',
    name: 'DefenderTelemetryAgent',
    mechanism: 'Scheduled Task',
    path: 'C:\\Windows\\System32\\MsMpEng.exe',
    riskLevel: 'low',
    signed: true,
    enabled: true,
  },
  {
    id: 'PER-MAC-01',
    deviceId: 'DEV-MAC-01',
    name: 'com.apple.spotlight.syncd',
    mechanism: 'LaunchAgent (Hidden)',
    path: '~/Library/LaunchAgents/.hidden/com.apple.spotlight.syncd',
    riskLevel: 'critical',
    signed: false,
    enabled: true,
  },
  {
    id: 'PER-LNX-01',
    deviceId: 'DEV-LNX-01',
    name: '/etc/ld.so.preload hook',
    mechanism: 'Dynamic Linker Preload',
    path: '/usr/local/lib/.kcache/libproc_hide.so',
    riskLevel: 'critical',
    signed: false,
    enabled: true,
  },
  {
    id: 'PER-LNX-02',
    deviceId: 'DEV-LNX-01',
    name: 'systemd-sync cron',
    mechanism: 'Crontab Entry',
    path: '/var/tmp/.systemd-sync/xmrig_worker',
    riskLevel: 'high',
    signed: false,
    enabled: true,
  },
  {
    id: 'PER-OTH-01',
    deviceId: 'DEV-OTH-01',
    name: 'snmpd trap hook',
    mechanism: 'rc.d Custom Hook',
    path: '/var/db/custom/.hooks/snmp_trap_hook.sh',
    riskLevel: 'high',
    signed: false,
    enabled: true,
  },
];

export const INITIAL_PROCESSES: RunningProcessItem[] = [
  {
    id: 'PROC-WIN-01',
    deviceId: 'DEV-WIN-01',
    pid: 4820,
    name: 'svchost_updater.exe',
    user: 'SYSTEM',
    cpuPct: 18.4,
    memoryMb: 214,
    networkEndpoint: '198.51.100.14:443',
    riskLevel: 'critical',
    terminated: false,
  },
  {
    id: 'PROC-WIN-02',
    deviceId: 'DEV-WIN-01',
    pid: 1124,
    name: 'explorer.exe',
    user: 'sovatra.admin',
    cpuPct: 2.1,
    memoryMb: 148,
    networkEndpoint: 'Local',
    riskLevel: 'low',
    terminated: false,
  },
  {
    id: 'PROC-MAC-01',
    deviceId: 'DEV-MAC-01',
    pid: 9321,
    name: 'com.apple.spotlight.syncd',
    user: 'elena.vance',
    cpuPct: 11.7,
    memoryMb: 92,
    networkEndpoint: '203.0.113.84:8443',
    riskLevel: 'critical',
    terminated: false,
  },
  {
    id: 'PROC-LNX-01',
    deviceId: 'DEV-LNX-01',
    pid: 17492,
    name: 'xmrig_worker',
    user: 'ops-root',
    cpuPct: 78.2,
    memoryMb: 640,
    networkEndpoint: '192.0.2.211:3333',
    riskLevel: 'high',
    terminated: false,
  },
  {
    id: 'PROC-OTH-01',
    deviceId: 'DEV-OTH-01',
    pid: 604,
    name: 'snmp_trap_hook.sh',
    user: 'root',
    cpuPct: 4.5,
    memoryMb: 24,
    networkEndpoint: '198.51.100.202:4444',
    riskLevel: 'high',
    terminated: false,
  },
];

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

export function generateDeepScanFinding(
  device: EndpointDevice,
  depth: ScanDepth,
  seq: number
): EndpointFileFinding {
  const pathByOs: Record<EndpointDevice['osFamily'], string> = {
    windows: `C:\\Windows\\Temp\\.hidden\\deep_probe_${seq}.sys`,
    macos: `/Library/Extensions/.unverified/deep_kext_${seq}.kext`,
    linux: `/usr/lib/modules/.stealth/mod_hook_${seq}.ko`,
    other: `/boot/modules/.shadow/appliance_hook_${seq}.bin`,
  };

  return {
    id: `FILE-DEEP-${device.osFamily.toUpperCase()}-${seq}`,
    deviceId: device.id,
    fileName: pathByOs[device.osFamily].split(/[\\/]/).pop() ?? `deep_artifact_${seq}`,
    filePath: pathByOs[device.osFamily],
    fileSizeKb: depth === 'deep' ? 764 : 186,
    riskLevel: depth === 'deep' ? 'critical' : 'high',
    threatType:
      depth === 'deep' ? 'Hidden Kernel-Level Rootkit Artifact' : 'Suspicious Temp Payload',
    detectionLayer: depth === 'deep' ? 'kernel' : 'filesystem',
    signature:
      depth === 'deep'
        ? `Heuristic.DeepRootkit.${device.osFamily.toUpperCase()}`
        : `Heuristic.SuspiciousTemp.${device.osFamily.toUpperCase()}`,
    sha256: `a${String(seq).padStart(3, '0')}f92c810e44b197d03c2019f67e41ab28dc9012fe310845c92b7130ae${String(seq % 99).padStart(2, '0')}41`,
    reason:
      depth === 'deep'
        ? 'Detected via deep sector & module integrity sweep outside normal OS directory index.'
        : 'Unsigned executable artifact flagged during rapid system memory and temp sweep.',
    recommendation:
      depth === 'deep'
        ? 'Delete immediately after confirming no legitimate driver depends on it.'
        : 'Quarantine and review file signature.',
    status: 'active',
    detectedAt: new Date().toISOString(),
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
