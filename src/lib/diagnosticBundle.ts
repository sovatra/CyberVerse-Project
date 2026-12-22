export type DiagnosticOs = 'windows' | 'linux' | 'macos';

export interface DiagnosticProcess {
  name: string;
  pid: number;
  memoryMb: number;
}

export interface DiagnosticOpenPort {
  port: number;
  proto: string;
  process: string;
}

export interface ImportedDiagnosticReport {
  schemaVersion: 1;
  osFamily: DiagnosticOs;
  osName: string;
  hostname: string;
  user: string;
  architecture: string;
  uptimeHours: number;
  cpuCount: number;
  ramTotalGb: number;
  ramFreeGb: number;
  diskFreeGb: number;
  firewallEnabled: boolean | null;
  wifiProfiles: string[];
  topProcesses: DiagnosticProcess[];
  openPorts: DiagnosticOpenPort[];
  collectedAt: string;
}

export type ParseDiagnosticResult =
  | { ok: true; report: ImportedDiagnosticReport }
  | { ok: false; error: string };

export const DIAGNOSTIC_SCRIPTS: Record<
  DiagnosticOs,
  { fileName: string; labelEn: string; labelKm: string; runHintEn: string; runHintKm: string; code: string }
> = {
  windows: {
    fileName: 'cyberverse-diag.ps1',
    labelEn: 'Windows (PowerShell)',
    labelKm: 'Windows (PowerShell)',
    runHintEn: 'Run in PowerShell to save cyberverse-report.json on your Desktop.',
    runHintKm: 'ដំណើរការក្នុង PowerShell ដើម្បីរក្សាទុក cyberverse-report.json លើ Desktop។',
    code: `# CyberVerse Read-Only Diagnostic Script (Windows PowerShell)
# Zero secrets exported — Wi-Fi profile names only, no passwords or private files.
$ErrorActionPreference = "SilentlyContinue"
$os = Get-CimInstance Win32_OperatingSystem
$cs = Get-CimInstance Win32_ComputerSystem
$disk = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='C:'"
$fw = Get-NetFirewallProfile | Where-Object { $_.Enabled -eq $true }
$wifi = @(netsh wlan show profiles | Select-String "All User Profile" | ForEach-Object { ($_ -split ":",2)[1].Trim() } | Where-Object { $_ })
$procs = @(Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 12 | ForEach-Object {
  [ordered]@{ name = $_.ProcessName; pid = [int]$_.Id; memoryMb = [math]::Round($_.WorkingSet64 / 1MB, 1) }
})
$ports = @(Get-NetTCPConnection -State Listen | Select-Object -First 20 | ForEach-Object {
  $p = (Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).ProcessName
  [ordered]@{ port = [int]$_.LocalPort; proto = "TCP"; process = if ($p) { $p } else { "PID $($_.OwningProcess)" } }
})
$report = [ordered]@{
  schemaVersion   = 1
  osFamily        = "windows"
  osName          = "$($os.Caption) $($os.Version)".Trim()
  hostname        = $env:COMPUTERNAME
  user            = $env:USERNAME
  architecture    = $env:PROCESSOR_ARCHITECTURE
  uptimeHours     = [math]::Round(((Get-Date) - $os.LastBootUpTime).TotalHours, 1)
  cpuCount        = [int]$cs.NumberOfLogicalProcessors
  ramTotalGb      = [math]::Round($os.TotalVisibleMemorySize / 1MB, 1)
  ramFreeGb       = [math]::Round($os.FreePhysicalMemory / 1MB, 1)
  diskFreeGb      = [math]::Round($disk.FreeSpace / 1GB, 1)
  firewallEnabled = [bool]($fw.Count -gt 0)
  wifiProfiles    = $wifi | Select-Object -First 15
  topProcesses    = $procs
  openPorts       = $ports
  collectedAt     = (Get-Date).ToUniversalTime().ToString("o")
}
$out = Join-Path ([Environment]::GetFolderPath("Desktop")) "cyberverse-report.json"
$report | ConvertTo-Json -Depth 5 | Set-Content -Path $out -Encoding UTF8
Write-Host "Saved read-only report to: $out" -ForegroundColor Cyan`,
  },
  linux: {
    fileName: 'cyberverse-diag.sh',
    labelEn: 'Linux (Bash)',
    labelKm: 'Linux (Bash)',
    runHintEn: 'Run: bash cyberverse-diag.sh — creates ~/cyberverse-report.json.',
    runHintKm: 'ដំណើរការ: bash cyberverse-diag.sh — បង្កើត ~/cyberverse-report.json។',
    code: `#!/usr/bin/env bash
# CyberVerse Read-Only Diagnostic Script (Linux Bash)
# Exports system snapshot to ~/cyberverse-report.json with zero passwords or personal files.
set -euo pipefail
OUT="$HOME/cyberverse-report.json"
OS_NAME=$(. /etc/os-release 2>/dev/null && echo "\${PRETTY_NAME:-Linux}" || uname -srm)
HOST=$(hostname)
USER_NAME=\${USER:-$(whoami)}
ARCH=$(uname -m)
UP_HRS=$(awk '{printf "%.1f", $1/3600}' /proc/uptime 2>/dev/null || echo 0)
CPUS=$(nproc 2>/dev/null || echo 1)
RAM_TOTAL=$(awk '/MemTotal/ {printf "%.1f", $2/1048576}' /proc/meminfo 2>/dev/null || echo 0)
RAM_FREE=$(awk '/MemAvailable/ {printf "%.1f", $2/1048576}' /proc/meminfo 2>/dev/null || echo 0)
DISK_FREE=$(df -BG / | awk 'NR==2 {gsub("G","",$4); print $4}' 2>/dev/null || echo 0)
FW_STATE="null"
if command -v ufw >/dev/null 2>&1; then
  ufw status 2>/dev/null | grep -qi "active" && FW_STATE="true" || FW_STATE="false"
elif command -v firewall-cmd >/dev/null 2>&1; then
  firewall-cmd --state 2>/dev/null | grep -qi "running" && FW_STATE="true" || FW_STATE="false"
fi
python3 - <<'PY' "$OUT" "$OS_NAME" "$HOST" "$USER_NAME" "$ARCH" "$UP_HRS" "$CPUS" "$RAM_TOTAL" "$RAM_FREE" "$DISK_FREE" "$FW_STATE"
import datetime, json, re, shutil, subprocess, sys
out, os_name, host, user, arch, up_hrs, cpus, ram_t, ram_f, disk_f, fw = sys.argv[1:12]
def run(cmd):
    try:
        return subprocess.check_output(cmd, text=True, stderr=subprocess.DEVNULL, timeout=4)
    except Exception:
        return ""
procs = []
for line in run(["ps", "-eo", "pid,rss,comm", "--sort=-rss"]).splitlines()[1:13]:
    parts = line.split(None, 2)
    if len(parts) == 3:
        procs.append({"pid": int(parts[0]), "memoryMb": round(int(parts[1])/1024, 1), "name": parts[2].strip()})
ports = []
if shutil.which("ss"):
    for line in run(["ss", "-tlnp"]).splitlines()[1:21]:
        m = re.search(r":(\d+)\s", line)
        pm = re.search(r'"([^"]+)"', line)
        if m:
            ports.append({"port": int(m.group(1)), "proto": "TCP", "process": pm.group(1) if pm else "kernel"})
wifi = []
if shutil.which("nmcli"):
    for line in run(["nmcli", "-t", "-f", "TYPE,NAME", "connection", "show"]).splitlines():
        if line.startswith("802-11-wireless:"):
            wifi.append(line.split(":", 1)[1].strip())
data = {
    "schemaVersion": 1,
    "osFamily": "linux",
    "osName": os_name,
    "hostname": host,
    "user": user,
    "architecture": arch,
    "uptimeHours": float(up_hrs or 0),
    "cpuCount": int(cpus or 1),
    "ramTotalGb": float(ram_t or 0),
    "ramFreeGb": float(ram_f or 0),
    "diskFreeGb": float(disk_f or 0),
    "firewallEnabled": None if fw == "null" else (fw == "true"),
    "wifiProfiles": wifi[:15],
    "topProcesses": procs,
    "openPorts": ports,
    "collectedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
}
with open(out, "w", encoding="utf-8") as fh:
    json.dump(data, fh, indent=2)
print(f"Saved read-only report to: {out}")
PY`,
  },
  macos: {
    fileName: 'cyberverse-diag.zsh',
    labelEn: 'macOS (Zsh)',
    labelKm: 'macOS (Zsh)',
    runHintEn: 'Run: zsh cyberverse-diag.zsh — creates ~/Desktop/cyberverse-report.json.',
    runHintKm: 'ដំណើរការ: zsh cyberverse-diag.zsh — បង្កើត ~/Desktop/cyberverse-report.json។',
    code: `#!/usr/bin/env zsh
# CyberVerse Read-Only Diagnostic Script (macOS Zsh)
# Exports system snapshot to ~/Desktop/cyberverse-report.json with zero passwords or personal files.
set -euo pipefail
OUT="$HOME/Desktop/cyberverse-report.json"
python3 - <<'PY' "$OUT"
import datetime, json, os, platform, re, shutil, subprocess, sys
out = sys.argv[1]
def run(cmd):
    try:
        return subprocess.check_output(cmd, text=True, stderr=subprocess.DEVNULL, timeout=5)
    except Exception:
        return ""
os_ver = run(["sw_vers", "-productVersion"]).strip() or platform.mac_ver()[0]
host = run(["scutil", "--get", "LocalHostName"]).strip() or platform.node()
mem_bytes = int(run(["sysctl", "-n", "hw.memsize"]).strip() or "0")
ram_total = round(mem_bytes / (1024**3), 1) if mem_bytes else 0.0
disk_free = round(shutil.disk_usage("/").free / (1024**3), 1)
fw_out = run(["/usr/libexec/ApplicationFirewall/socketfilterfw", "--getglobalstate"])
fw = True if "enabled" in fw_out.lower() else (False if "disabled" in fw_out.lower() else None)
procs = []
for line in run(["ps", "-Ao", "pid,rss,comm", "-m"]).splitlines()[1:13]:
    parts = line.split(None, 2)
    if len(parts) == 3:
        procs.append({"pid": int(parts[0]), "memoryMb": round(int(parts[1])/1024, 1), "name": os.path.basename(parts[2].strip())})
ports = []
for line in run(["lsof", "-nP", "-iTCP", "-sTCP:LISTEN"]).splitlines()[1:21]:
    parts = line.split()
    if len(parts) >= 9:
        m = re.search(r":(\d+)$", parts[8])
        if m:
            ports.append({"port": int(m.group(1)), "proto": "TCP", "process": parts[0]})
data = {
    "schemaVersion": 1,
    "osFamily": "macos",
    "osName": f"macOS {os_ver}".strip(),
    "hostname": host,
    "user": os.environ.get("USER", "user"),
    "architecture": platform.machine(),
    "uptimeHours": 0.0,
    "cpuCount": os.cpu_count() or 1,
    "ramTotalGb": ram_total,
    "ramFreeGb": 0.0,
    "diskFreeGb": disk_free,
    "firewallEnabled": fw,
    "wifiProfiles": [],
    "topProcesses": procs,
    "openPorts": ports,
    "collectedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
}
with open(out, "w", encoding="utf-8") as fh:
    json.dump(data, fh, indent=2)
print(f"Saved read-only report to: {out}")
PY`,
  },
};

export const SAMPLE_DIAGNOSTIC_REPORT: ImportedDiagnosticReport = {
  schemaVersion: 1,
  osFamily: 'windows',
  osName: 'Windows 11 Pro 24H2 (Sample Preview)',
  hostname: 'WORKSTATION-OPS-01',
  user: 'field-tech',
  architecture: 'AMD64',
  uptimeHours: 14.5,
  cpuCount: 16,
  ramTotalGb: 32,
  ramFreeGb: 19.4,
  diskFreeGb: 214.8,
  firewallEnabled: true,
  wifiProfiles: ['Office-Corp-5G', 'SOC-Lab-WPA3'],
  topProcesses: [
    { name: 'chrome', pid: 10420, memoryMb: 1420.4 },
    { name: 'Code', pid: 8824, memoryMb: 865.2 },
    { name: 'MsMpEng', pid: 4192, memoryMb: 412.8 },
    { name: 'explorer', pid: 5110, memoryMb: 284.5 },
  ],
  openPorts: [
    { port: 443, proto: 'TCP', process: 'nginx' },
    { port: 5432, proto: 'TCP', process: 'postgres' },
    { port: 3389, proto: 'TCP', process: 'TermService' },
  ],
  collectedAt: '2026-12-22T06:30:00.000Z',
};

function sanitizeString(val: unknown, fallback: string, maxLen: number): string {
  if (typeof val !== 'string') return fallback;
  const cleaned = val.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  return (cleaned || fallback).slice(0, maxLen);
}

function sanitizeNumber(val: unknown, min: number, max: number, fallback = 0): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Number(Math.max(min, Math.min(max, num)).toFixed(1));
}

export function parseDiagnosticReportJson(raw: string): ParseDiagnosticResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Diagnostic JSON input is empty.' };
  }
  if (trimmed.length > 250_000) {
    return { ok: false, error: 'Report file exceeds the 250 KB safety limit.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Please import cyberverse-report.json.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Report root must be a JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;
  const rawOs = typeof obj.osFamily === 'string' ? obj.osFamily.toLowerCase() : '';
  const osFamily: DiagnosticOs =
    rawOs === 'windows' || rawOs === 'linux' || rawOs === 'macos' ? rawOs : 'linux';

  if (typeof obj.osName !== 'string' && typeof obj.hostname !== 'string') {
    return {
      ok: false,
      error: 'Missing required fields (osName or hostname). Generate a report with the CyberVerse script.',
    };
  }

  const wifiProfiles = Array.isArray(obj.wifiProfiles)
    ? obj.wifiProfiles
        .filter((x): x is string => typeof x === 'string')
        .map((s) => sanitizeString(s, '', 80))
        .filter(Boolean)
        .slice(0, 20)
    : [];

  const topProcesses: DiagnosticProcess[] = Array.isArray(obj.topProcesses)
    ? obj.topProcesses
        .filter((p): p is Record<string, unknown> => Boolean(p) && typeof p === 'object')
        .slice(0, 25)
        .map((p) => ({
          name: sanitizeString(p.name, 'unknown', 80),
          pid: Math.round(sanitizeNumber(p.pid, 0, 9_999_999, 0)),
          memoryMb: sanitizeNumber(p.memoryMb, 0, 1_000_000, 0),
        }))
    : [];

  const openPorts: DiagnosticOpenPort[] = Array.isArray(obj.openPorts)
    ? obj.openPorts
        .filter((p): p is Record<string, unknown> => Boolean(p) && typeof p === 'object')
        .slice(0, 40)
        .map((p) => ({
          port: Math.round(sanitizeNumber(p.port, 1, 65535, 0)),
          proto: sanitizeString(p.proto, 'TCP', 12).toUpperCase(),
          process: sanitizeString(p.process, 'unknown', 80),
        }))
        .filter((p) => p.port >= 1)
    : [];

  const firewallEnabled =
    typeof obj.firewallEnabled === 'boolean' ? obj.firewallEnabled : null;

  return {
    ok: true,
    report: {
      schemaVersion: 1,
      osFamily,
      osName: sanitizeString(obj.osName, 'Unknown OS', 120),
      hostname: sanitizeString(obj.hostname, 'Unknown Host', 100),
      user: sanitizeString(obj.user, 'user', 80),
      architecture: sanitizeString(obj.architecture, 'unknown', 32),
      uptimeHours: sanitizeNumber(obj.uptimeHours, 0, 100_000, 0),
      cpuCount: Math.round(sanitizeNumber(obj.cpuCount, 1, 2048, 1)),
      ramTotalGb: sanitizeNumber(obj.ramTotalGb, 0, 16_384, 0),
      ramFreeGb: sanitizeNumber(obj.ramFreeGb, 0, 16_384, 0),
      diskFreeGb: sanitizeNumber(obj.diskFreeGb, 0, 1_000_000, 0),
      firewallEnabled,
      wifiProfiles,
      topProcesses,
      openPorts,
      collectedAt: sanitizeString(obj.collectedAt, new Date().toISOString(), 48),
    },
  };
}
