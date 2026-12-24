export type DevicePlatformFamily =
  | 'fedora'
  | 'debian'
  | 'arch'
  | 'opensuse'
  | 'alpine'
  | 'nixos'
  | 'universal'
  | 'macos'
  | 'windows'
  | 'mobile';

export type DistroToolCategory =
  | 'updates'
  | 'security'
  | 'network'
  | 'services'
  | 'storage'
  | 'hardware'
  | 'integrity'
  | 'users';

export type DistroToolPermission = 'READ-ONLY' | 'SAFE' | 'ADMIN';

export interface ParsedOsRelease {
  id: string;
  idLike: string;
  prettyName: string;
  versionId: string;
  distroFamily: DevicePlatformFamily;
  packageManager: string;
}

export interface DistroProfile {
  id: DevicePlatformFamily;
  labelEn: string;
  labelKm: string;
  examples: string;
  packageManager: string;
  initSystem: string;
  firewallCli: string;
  scriptExt: 'sh' | 'zsh' | 'ps1';
  accentClass: string;
}

export interface DistroToolCommand {
  id: string;
  family: DevicePlatformFamily;
  category: DistroToolCategory;
  permission: DistroToolPermission;
  titleEn: string;
  titleKm: string;
  summaryEn: string;
  summaryKm: string;
  command: string;
  liveCheckId?: string;
  keywords: string;
}

export interface LocalReadOnlyCheckMeta {
  id: string;
  labelEn: string;
  labelKm: string;
  category: DistroToolCategory;
  platforms: Array<'linux' | 'darwin' | 'win32'>;
  commandHint: string;
}

export interface DiskUsageSummary {
  mount: string;
  total: string;
  used: string;
  available: string;
  usePercent: string;
}

export const DISTRO_PROFILES: DistroProfile[] = [
  {
    id: 'fedora',
    labelEn: 'Fedora / RHEL / Rocky',
    labelKm: 'Fedora / RHEL / Rocky',
    examples: 'Fedora, RHEL, CentOS Stream, Rocky, Alma, Nobara',
    packageManager: 'dnf / rpm / flatpak',
    initSystem: 'systemd',
    firewallCli: 'firewalld (firewall-cmd)',
    scriptExt: 'sh',
    accentClass: 'text-sky-400',
  },
  {
    id: 'debian',
    labelEn: 'Ubuntu / Debian / Kali',
    labelKm: 'Ubuntu / Debian / Kali',
    examples: 'Ubuntu, Debian, Linux Mint, Pop!_OS, Kali, Parrot',
    packageManager: 'apt / dpkg / snap',
    initSystem: 'systemd',
    firewallCli: 'ufw / nftables',
    scriptExt: 'sh',
    accentClass: 'text-amber-400',
  },
  {
    id: 'arch',
    labelEn: 'Arch / Manjaro',
    labelKm: 'Arch / Manjaro',
    examples: 'Arch Linux, Manjaro, EndeavourOS, CachyOS, Garuda',
    packageManager: 'pacman / yay / paru',
    initSystem: 'systemd',
    firewallCli: 'ufw / firewalld / nftables',
    scriptExt: 'sh',
    accentClass: 'text-cyan-400',
  },
  {
    id: 'opensuse',
    labelEn: 'openSUSE / SLES',
    labelKm: 'openSUSE / SLES',
    examples: 'openSUSE Tumbleweed, Leap, SLES',
    packageManager: 'zypper / rpm',
    initSystem: 'systemd',
    firewallCli: 'firewalld / SuSEfirewall',
    scriptExt: 'sh',
    accentClass: 'text-emerald-400',
  },
  {
    id: 'alpine',
    labelEn: 'Alpine Linux',
    labelKm: 'Alpine Linux',
    examples: 'Alpine, Docker containers, edge routers',
    packageManager: 'apk',
    initSystem: 'OpenRC',
    firewallCli: 'nftables / iptables',
    scriptExt: 'sh',
    accentClass: 'text-blue-400',
  },
  {
    id: 'nixos',
    labelEn: 'NixOS',
    labelKm: 'NixOS',
    examples: 'NixOS, Nix package environments',
    packageManager: 'nix / nixos-rebuild',
    initSystem: 'systemd',
    firewallCli: 'nftables / iptables',
    scriptExt: 'sh',
    accentClass: 'text-indigo-400',
  },
  {
    id: 'universal',
    labelEn: 'All Linux Distros',
    labelKm: 'Linux គ្រប់ Distro',
    examples: 'Works on Fedora, Ubuntu, Debian, Arch, openSUSE, Alpine, Void, Gentoo',
    packageManager: 'POSIX / Flatpak',
    initSystem: 'systemd / OpenRC',
    firewallCli: 'ss / nft / iptables',
    scriptExt: 'sh',
    accentClass: 'text-teal-400',
  },
  {
    id: 'macos',
    labelEn: 'macOS',
    labelKm: 'macOS',
    examples: 'macOS Apple Silicon (M1–M4) & Intel',
    packageManager: 'Homebrew (brew)',
    initSystem: 'launchd',
    firewallCli: 'socketfilterfw / pfctl',
    scriptExt: 'zsh',
    accentClass: 'text-slate-200',
  },
  {
    id: 'windows',
    labelEn: 'Windows 10/11 & Server',
    labelKm: 'Windows 10/11 & Server',
    examples: 'Windows 10, Windows 11, Server 2019–2025',
    packageManager: 'winget',
    initSystem: 'Services (sc.exe)',
    firewallCli: 'netsh / Windows Defender',
    scriptExt: 'ps1',
    accentClass: 'text-sky-300',
  },
  {
    id: 'mobile',
    labelEn: 'Android (ADB) & iOS',
    labelKm: 'Android (ADB) & iOS',
    examples: 'Android phones/tablets via ADB, iPhone & iPad hardening',
    packageManager: 'ADB / App Store',
    initSystem: 'Android / iOS',
    firewallCli: 'Play Protect / Lockdown',
    scriptExt: 'sh',
    accentClass: 'text-rose-400',
  },
];

export function detectPackageManagerFromFamily(family: DevicePlatformFamily): string {
  switch (family) {
    case 'fedora':
      return 'dnf';
    case 'debian':
      return 'apt';
    case 'arch':
      return 'pacman';
    case 'opensuse':
      return 'zypper';
    case 'alpine':
      return 'apk';
    case 'nixos':
      return 'nix';
    case 'macos':
      return 'brew';
    case 'windows':
      return 'winget';
    case 'mobile':
      return 'adb';
    default:
      return 'unknown';
  }
}

export function parseOsRelease(raw: string): ParsedOsRelease {
  const fields: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim().toUpperCase();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    fields[key] = val;
  }

  const id = (fields.ID || 'linux').toLowerCase();
  const idLike = (fields.ID_LIKE || '').toLowerCase();
  const combined = `${id} ${idLike}`;
  const prettyName = (fields.PRETTY_NAME || fields.NAME || 'Linux').slice(0, 120);
  const versionId = (fields.VERSION_ID || '').slice(0, 40);

  let distroFamily: DevicePlatformFamily = 'universal';
  if (/(?:fedora|rhel|centos|rocky|alma|nobara|bazzite|oracle|scientific|amzn)/.test(combined)) {
    distroFamily = 'fedora';
  } else if (/(?:ubuntu|debian|linuxmint|pop|kali|parrot|zorin|elementary|raspbian|mx|antix|tails)/.test(combined)) {
    distroFamily = 'debian';
  } else if (/(?:arch|manjaro|endeavouros|cachyos|garuda|artix|steam|steamos)/.test(combined)) {
    distroFamily = 'arch';
  } else if (/(?:opensuse|suse|sles|tumbleweed|leap)/.test(combined)) {
    distroFamily = 'opensuse';
  } else if (/alpine/.test(combined)) {
    distroFamily = 'alpine';
  } else if (/nixos/.test(combined)) {
    distroFamily = 'nixos';
  }

  return {
    id,
    idLike,
    prettyName,
    versionId,
    distroFamily,
    packageManager: detectPackageManagerFromFamily(distroFamily),
  };
}

export function parseDiskFreeOutput(stdout: string): DiskUsageSummary | null {
  const lines = stdout
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return null;
  const parts = lines[1].split(/\s+/);
  if (parts.length < 6) return null;
  return {
    total: parts[1],
    used: parts[2],
    available: parts[3],
    usePercent: parts[4],
    mount: parts.slice(5).join(' '),
  };
}

export function parseFailedUnitsOutput(stdout: string): string[] {
  const units: string[] = [];
  for (const line of stdout.split(/\r?\n/)) {
    const clean = line.replace(/^[●*•\s]+/, '').trim();
    if (!clean) continue;
    if (/^0 loaded units|^unit\s+load/i.test(clean)) continue;
    const unit = clean.split(/\s+/)[0];
    if (unit && (unit.includes('.') || unit.includes('@'))) {
      units.push(unit.slice(0, 80));
    }
    if (units.length >= 20) break;
  }
  return units;
}

export function parseLoggedUsersOutput(stdout: string): string[] {
  const users: string[] = [];
  const seen = new Set<string>();
  for (const line of stdout.split(/\r?\n/)) {
    const clean = line.trim();
    if (!clean) continue;
    const summary = clean.replace(/\s+/g, ' ').slice(0, 96);
    if (!seen.has(summary)) {
      seen.add(summary);
      users.push(summary);
    }
    if (users.length >= 12) break;
  }
  return users;
}

export const LOCAL_READONLY_CHECKS: LocalReadOnlyCheckMeta[] = [
  {
    id: 'os-release',
    labelEn: 'OS & Kernel Details',
    labelKm: 'ព័ត៌មាន OS & Kernel',
    category: 'hardware',
    platforms: ['linux', 'darwin', 'win32'],
    commandHint: 'uname -a / os-release',
  },
  {
    id: 'firewall-status',
    labelEn: 'Firewall Status',
    labelKm: 'ស្ថានភាព Firewall',
    category: 'security',
    platforms: ['linux', 'darwin', 'win32'],
    commandHint: 'firewall-cmd / ufw / socketfilterfw / netsh',
  },
  {
    id: 'open-ports',
    labelEn: 'Listening TCP Ports',
    labelKm: 'ច្រក TCP កំពុងស្តាប់',
    category: 'network',
    platforms: ['linux', 'darwin', 'win32'],
    commandHint: 'ss -tlnH / lsof / netstat',
  },
  {
    id: 'network-routes',
    labelEn: 'Network IP & Routes',
    labelKm: 'IP & Routing Table',
    category: 'network',
    platforms: ['linux', 'darwin', 'win32'],
    commandHint: 'ip route / netstat -rn / route print',
  },
  {
    id: 'dns-config',
    labelEn: 'DNS Resolvers',
    labelKm: 'DNS Servers សកម្ម',
    category: 'network',
    platforms: ['linux', 'darwin', 'win32'],
    commandHint: 'resolvectl / dns.getServers()',
  },
  {
    id: 'disk-usage',
    labelEn: 'Disk Space Usage',
    labelKm: 'ទំហំ Disk នៅសល់',
    category: 'storage',
    platforms: ['linux', 'darwin', 'win32'],
    commandHint: 'df -h / wmic logicaldisk',
  },
  {
    id: 'block-devices',
    labelEn: 'Drives & Partitions',
    labelKm: 'បញ្ជី Drive & Partition',
    category: 'storage',
    platforms: ['linux', 'darwin'],
    commandHint: 'lsblk / diskutil list',
  },
  {
    id: 'memory-top',
    labelEn: 'Top RAM Processes',
    labelKm: 'កម្មវិធីស៊ី RAM ខ្ពស់',
    category: 'hardware',
    platforms: ['linux', 'darwin', 'win32'],
    commandHint: 'ps --sort=-rss / tasklist',
  },
  {
    id: 'failed-services',
    labelEn: 'Failed System Services',
    labelKm: 'Services មានបញ្ហា',
    category: 'services',
    platforms: ['linux'],
    commandHint: 'systemctl --failed / rc-status',
  },
  {
    id: 'kernel-errors',
    labelEn: 'Recent System Errors',
    labelKm: 'Log កំហុសថ្មីៗ',
    category: 'services',
    platforms: ['linux'],
    commandHint: 'journalctl -p err -b -n 40',
  },
  {
    id: 'boot-time',
    labelEn: 'Boot Performance',
    labelKm: 'ល្បឿនបើកម៉ាស៊ីន (Boot)',
    category: 'services',
    platforms: ['linux'],
    commandHint: 'systemd-analyze',
  },
  {
    id: 'selinux-apparmor',
    labelEn: 'SELinux / AppArmor / MAC',
    labelKm: 'សុវត្ថិភាព SELinux / AppArmor',
    category: 'security',
    platforms: ['linux', 'darwin'],
    commandHint: 'getenforce / aa-status / csrutil',
  },
  {
    id: 'security-updates',
    labelEn: 'Pending Updates (Read-Only)',
    labelKm: 'ពិនិត្យ Update ថ្មីៗ',
    category: 'updates',
    platforms: ['linux', 'darwin'],
    commandHint: 'dnf check-update / apt / pacman / zypper / apk / brew',
  },
  {
    id: 'logged-users',
    labelEn: 'Active Login Sessions',
    labelKm: 'គណនីកំពុង Login',
    category: 'users',
    platforms: ['linux', 'darwin', 'win32'],
    commandHint: 'who / query user',
  },
  {
    id: 'ssh-hardening',
    labelEn: 'SSH Client / Config Check',
    labelKm: 'ពិនិត្យការកំណត់ SSH',
    category: 'security',
    platforms: ['linux', 'darwin'],
    commandHint: 'sshd -T (non-root safe summary)',
  },
  {
    id: 'flatpak-apps',
    labelEn: 'Flatpak / Sandbox Apps',
    labelKm: 'កម្មវិធី Flatpak / Snap',
    category: 'updates',
    platforms: ['linux'],
    commandHint: 'flatpak list --app',
  },
];

export const ALL_DEVICE_TOOL_LIBRARY: DistroToolCommand[] = [
  // ── Fedora / RHEL / CentOS / Rocky / Alma / Nobara ──────────────────────────
  {
    id: 'fed-sec-updates',
    family: 'fedora',
    category: 'updates',
    permission: 'READ-ONLY',
    titleEn: 'Check Fedora/RHEL Security Advisories',
    titleKm: 'ពិនិត្យ Update សុវត្ថិភាព (dnf)',
    summaryEn: 'Lists pending security errata and CVEs without installing anything.',
    summaryKm: 'បង្ហាញបញ្ជី Update សុវត្ថិភាព និង CVE ដែលមិនទាន់ដំឡើង។',
    command: 'dnf updateinfo list security --available || dnf check-update --security',
    liveCheckId: 'security-updates',
    keywords: 'fedora rhel rocky alma dnf security cve update',
  },
  {
    id: 'fed-firewalld',
    family: 'fedora',
    category: 'security',
    permission: 'READ-ONLY',
    titleEn: 'Audit Active firewalld Zones & Services',
    titleKm: 'ពិនិត្យតំបន់ និងច្រក firewalld',
    summaryEn: 'Displays active firewalld zones, allowed ports, and rich rules.',
    summaryKm: 'បង្ហាញ Zones, Services និង Ports ដែលកំពុងបើកលើ firewalld។',
    command: 'firewall-cmd --state && firewall-cmd --list-all',
    liveCheckId: 'firewall-status',
    keywords: 'fedora rhel firewalld firewall zone port',
  },
  {
    id: 'fed-selinux',
    family: 'fedora',
    category: 'security',
    permission: 'READ-ONLY',
    titleEn: 'Inspect SELinux Enforcement Status',
    titleKm: 'ពិនិត្យស្ថានភាព SELinux',
    summaryEn: 'Checks whether SELinux is Enforcing, Permissive, or Disabled.',
    summaryKm: 'ពិនិត្យមើលថា SELinux កំពុងបើក Enforcing ឬបិទ។',
    command: 'getenforce && sestatus',
    liveCheckId: 'selinux-apparmor',
    keywords: 'fedora rhel selinux enforce mac security',
  },
  {
    id: 'fed-rpm-verify',
    family: 'fedora',
    category: 'integrity',
    permission: 'ADMIN',
    titleEn: 'Verify Installed RPM File Integrity',
    titleKm: 'ផ្ទៀងផ្ទាត់សុចរិតភាពឯកសារ RPM',
    summaryEn: 'Detects modified binaries, permissions, or checksum mismatches across system packages.',
    summaryKm: 'រកឯកសារប្រព័ន្ធដែលត្រូវបានកែប្រែ ឬខូចខាត Checksum។',
    command: 'sudo rpm -Va --noconfig | head -n 60',
    keywords: 'fedora rhel rpm verify integrity tamper',
  },
  {
    id: 'fed-apply-sec',
    family: 'fedora',
    category: 'updates',
    permission: 'ADMIN',
    titleEn: 'Install Security Updates & Clean Cache',
    titleKm: 'ដំឡើង Security Updates & សម្អាត Cache',
    summaryEn: 'Applies security patches cleanly and checks unused package metadata.',
    summaryKm: 'ដំឡើង Update សុវត្ថិភាព និងពិនិត្យ Cache ដែលមិនប្រើ។',
    command: 'sudo dnf upgrade --security -y && sudo dnf clean packages',
    keywords: 'fedora rhel dnf upgrade patch clean',
  },
  {
    id: 'fed-journal-err',
    family: 'fedora',
    category: 'services',
    permission: 'READ-ONLY',
    titleEn: 'View Boot Errors & Failed Services',
    titleKm: 'មើលកំហុស Boot & Failed Services',
    summaryEn: 'Shows failed systemd units and priority error messages from the current boot.',
    summaryKm: 'បង្ហាញ Services ដែលដួល និង Error Log ពីការបើកម៉ាស៊ីនលើកនេះ។',
    command: 'systemctl --failed --no-pager && journalctl -p err -b --no-pager -n 40',
    liveCheckId: 'kernel-errors',
    keywords: 'fedora systemd journalctl error boot failed',
  },

  // ── Ubuntu / Debian / Mint / Pop!_OS / Kali ─────────────────────────────────
  {
    id: 'deb-sec-updates',
    family: 'debian',
    category: 'updates',
    permission: 'READ-ONLY',
    titleEn: 'List Upgradable APT Packages',
    titleKm: 'ពិនិត្យកញ្ចប់ Update (apt)',
    summaryEn: 'Checks available updates for Ubuntu, Debian, Mint, Pop!_OS, and Kali.',
    summaryKm: 'ពិនិត្យកញ្ចប់កម្មវិធីដែលមានកំណែថ្មីដោយមិនកែប្រែអ្វីឡើយ។',
    command: 'apt list --upgradable 2>/dev/null',
    liveCheckId: 'security-updates',
    keywords: 'ubuntu debian kali mint pop apt update',
  },
  {
    id: 'deb-ufw',
    family: 'debian',
    category: 'security',
    permission: 'ADMIN',
    titleEn: 'Audit UFW Firewall Rules',
    titleKm: 'ពិនិត្យច្បាប់ UFW Firewall',
    summaryEn: 'Shows UFW state, default policies, and numbered incoming/outgoing rules.',
    summaryKm: 'បង្ហាញស្ថានភាព UFW និងច្បាប់អនុញ្ញាត/ប្លុកច្រកទាំងអស់។',
    command: 'sudo ufw status verbose && sudo ufw status numbered',
    liveCheckId: 'firewall-status',
    keywords: 'ubuntu debian ufw firewall rules port',
  },
  {
    id: 'deb-apparmor',
    family: 'debian',
    category: 'security',
    permission: 'READ-ONLY',
    titleEn: 'Inspect AppArmor Confinement Profiles',
    titleKm: 'ពិនិត្យ AppArmor Profiles',
    summaryEn: 'Verifies how many apps are protected in Enforce or Complain mode.',
    summaryKm: 'ពិនិត្យកម្មវិធីដែលការពារដោយ AppArmor ក្នុងទម្រង់ Enforce។',
    command: 'sudo aa-status 2>/dev/null || cat /sys/module/apparmor/parameters/enabled',
    liveCheckId: 'selinux-apparmor',
    keywords: 'ubuntu debian apparmor mac security profile',
  },
  {
    id: 'deb-dpkg-verify',
    family: 'debian',
    category: 'integrity',
    permission: 'ADMIN',
    titleEn: 'Verify Debian/Ubuntu Package Integrity',
    titleKm: 'ផ្ទៀងផ្ទាត់សុចរិតភាពឯកសារ (dpkg)',
    summaryEn: 'Checks system binaries and configs against installed dpkg checksum manifests.',
    summaryKm: 'ស្វែងរកឯកសារប្រព័ន្ធដែលខូច ឬខុសពី Hash ដើមរបស់ Debian/Ubuntu។',
    command: 'sudo dpkg --verify | head -n 60',
    keywords: 'ubuntu debian kali dpkg verify checksum integrity',
  },
  {
    id: 'deb-upgrade-clean',
    family: 'debian',
    category: 'updates',
    permission: 'ADMIN',
    titleEn: 'Safe System Update & Dry-Run Autoremove',
    titleKm: 'Update ប្រព័ន្ធ & ពិនិត្យកញ្ចប់លើស',
    summaryEn: 'Updates package indexes, upgrades safely, and previews removable packages.',
    summaryKm: 'ធ្វើបច្ចុប្បន្នភាព APT និងមើលបញ្ជីកញ្ចប់មិនប្រើមុនលុប។',
    command: 'sudo apt update && sudo apt upgrade -y && sudo apt autoremove --dry-run',
    keywords: 'ubuntu debian apt upgrade autoremove clean',
  },
  {
    id: 'deb-unattended',
    family: 'debian',
    category: 'security',
    permission: 'ADMIN',
    titleEn: 'Test Automatic Security Patching',
    titleKm: 'សាកល្បង Auto Security Patch',
    summaryEn: 'Dry-runs unattended-upgrades to verify automatic CVE patches are enabled.',
    summaryKm: 'សាកល្បង unattended-upgrades ដើម្បីធានាថា Patch សុវត្ថិភាពដើរស្វ័យប្រវត្តិ។',
    command: 'sudo unattended-upgrade --dry-run --debug | tail -n 30',
    keywords: 'ubuntu debian unattended upgrades auto patch cve',
  },

  // ── Arch / Manjaro / EndeavourOS / CachyOS ──────────────────────────────────
  {
    id: 'arch-updates',
    family: 'arch',
    category: 'updates',
    permission: 'READ-ONLY',
    titleEn: 'Check Pending Arch Updates Safely',
    titleKm: 'ពិនិត្យ Update (pacman / checkupdates)',
    summaryEn: 'Uses checkupdates (or pacman -Qu) without triggering a partial upgrade.',
    summaryKm: 'ពិនិត្យ Update ថ្មីៗដោយសុវត្ថិភាព គ្មានហានិភ័យ Partial Upgrade។',
    command: 'command -v checkupdates >/dev/null && checkupdates || pacman -Qu',
    liveCheckId: 'security-updates',
    keywords: 'arch manjaro endeavour pacman checkupdates',
  },
  {
    id: 'arch-integrity',
    family: 'arch',
    category: 'integrity',
    permission: 'READ-ONLY',
    titleEn: 'Verify Arch Package File Checksums',
    titleKm: 'ពិនិត្យសុចរិតភាពឯកសារ (pacman -Qkk)',
    summaryEn: 'Flags altered system files, missing libraries, or permission drift.',
    summaryKm: 'រកឯកសារខូច ឬត្រូវបានកែប្រែក្នុងកញ្ចប់ Pacman។',
    command: 'pacman -Qkk 2>&1 | grep -v "0 altered files" | head -n 60',
    keywords: 'arch manjaro pacman verify integrity altered',
  },
  {
    id: 'arch-orphans',
    family: 'arch',
    category: 'updates',
    permission: 'READ-ONLY',
    titleEn: 'Review Orphan Packages & Cache Size',
    titleKm: 'ពិនិត្យ Orphan Packages & Cache',
    summaryEn: 'Lists unneeded dependencies and previews pacman cache cleanup (dry-run).',
    summaryKm: 'បង្ហាញកញ្ចប់មិនប្រើ និងទំហំ Cache ដែលអាចសម្អាតបាន។',
    command: 'pacman -Qtdq || echo "No orphans"; command -v paccache >/dev/null && paccache -d || du -sh /var/cache/pacman/pkg',
    keywords: 'arch pacman orphan paccache cleanup',
  },
  {
    id: 'arch-audit',
    family: 'arch',
    category: 'security',
    permission: 'READ-ONLY',
    titleEn: 'Check Arch Known CVEs (arch-audit)',
    titleKm: 'ស្កេន CVE លើ Arch (arch-audit)',
    summaryEn: 'Queries Arch Security Tracker vulnerabilities affecting installed packages.',
    summaryKm: 'ពិនិត្យចំណុចខ្សោយ CVE លើកញ្ចប់ដែលបានដំឡើងក្នុង Arch។',
    command: 'command -v arch-audit >/dev/null && arch-audit -u || echo "Install arch-audit: sudo pacman -S arch-audit"',
    keywords: 'arch manjaro cve vulnerability arch-audit',
  },

  // ── openSUSE / SLES ─────────────────────────────────────────────────────────
  {
    id: 'suse-sec-patches',
    family: 'opensuse',
    category: 'updates',
    permission: 'READ-ONLY',
    titleEn: 'List openSUSE Security Patches (zypper)',
    titleKm: 'ពិនិត្យ Patch សុវត្ថិភាព (zypper)',
    summaryEn: 'Shows available security patches and dependency integrity without modifying disk.',
    summaryKm: 'បង្ហាញ Security Patch ដែលត្រូវដំឡើងលើ openSUSE/SLES។',
    command: 'zypper --non-interactive list-patches --category security',
    liveCheckId: 'security-updates',
    keywords: 'opensuse sles zypper patch security',
  },
  {
    id: 'suse-snapper',
    family: 'opensuse',
    category: 'storage',
    permission: 'ADMIN',
    titleEn: 'Inspect Btrfs Rollback Snapshots',
    titleKm: 'ពិនិត្យ Snapshot Btrfs (Snapper)',
    summaryEn: 'Lists system restore snapshots so you can roll back safely after updates.',
    summaryKm: 'បង្ហាញ Snapshots សម្រាប់ Restore ប្រព័ន្ធពេល Update មានបញ្ហា។',
    command: 'sudo snapper list && sudo zypper verify --dry-run',
    keywords: 'opensuse btrfs snapper snapshot rollback',
  },

  // ── Alpine Linux ────────────────────────────────────────────────────────────
  {
    id: 'alpine-audit',
    family: 'alpine',
    category: 'integrity',
    permission: 'READ-ONLY',
    titleEn: 'Audit Alpine APK Packages & Drift',
    titleKm: 'ពិនិត្យ Update & សុចរិតភាព (apk)',
    summaryEn: 'Checks upgradable packages and modified files on Alpine hosts/containers.',
    summaryKm: 'ពិនិត្យកញ្ចប់ Update និងឯកសារដែលខុសពី APK ដើម។',
    command: "apk version -l '<' && apk audit --quiet | head -n 50",
    liveCheckId: 'security-updates',
    keywords: 'alpine apk docker container audit update',
  },
  {
    id: 'alpine-openrc',
    family: 'alpine',
    category: 'services',
    permission: 'READ-ONLY',
    titleEn: 'OpenRC Services & Listening Ports',
    titleKm: 'មើល Services (OpenRC) & Ports',
    summaryEn: 'Displays active OpenRC services and TCP/UDP listeners on Alpine Linux.',
    summaryKm: 'បង្ហាញ Services ដែលកំពុងរត់ និងច្រក Network លើ Alpine។',
    command: 'rc-status -a && netstat -tulpn 2>/dev/null || ss -tulpn',
    liveCheckId: 'open-ports',
    keywords: 'alpine openrc rc-status netstat port',
  },

  // ── NixOS ───────────────────────────────────────────────────────────────────
  {
    id: 'nix-generations',
    family: 'nixos',
    category: 'updates',
    permission: 'READ-ONLY',
    titleEn: 'List NixOS Generations & Dry-Run GC',
    titleKm: 'ពិនិត្យ NixOS Generations & Garbage',
    summaryEn: 'Shows rollback generations and estimates reclaimable disk space safely.',
    summaryKm: 'បង្ហាញជំនាន់ Rollback និងទំហំ Disk ដែលអាចសម្អាតបាន។',
    command: 'nixos-rebuild list-generations | head -n 20 && nix-collect-garbage --dry-run',
    keywords: 'nixos nix generation rollback garbage',
  },
  {
    id: 'nix-verify',
    family: 'nixos',
    category: 'integrity',
    permission: 'READ-ONLY',
    titleEn: 'Verify /nix/store Integrity',
    titleKm: 'ផ្ទៀងផ្ទាត់សុចរិតភាព /nix/store',
    summaryEn: 'Checks cryptographic integrity of Nix store paths.',
    summaryKm: 'ផ្ទៀងផ្ទាត់សុចរិតភាពឯកសារក្នុង /nix/store ទាំងអស់។',
    command: 'nix-store --verify --check-contents',
    keywords: 'nixos nix-store verify integrity hash',
  },

  // ── Universal Linux (ALL Distros) ───────────────────────────────────────────
  {
    id: 'lin-ports',
    family: 'universal',
    category: 'network',
    permission: 'READ-ONLY',
    titleEn: 'Audit Listening TCP/UDP Sockets',
    titleKm: 'ពិនិត្យច្រក TCP/UDP កំពុងបើក (ss)',
    summaryEn: 'Fast modern replacement for netstat showing bound addresses and ports.',
    summaryKm: 'បង្ហាញច្រក និង IP ដែលកំពុងបើកស្តាប់លើម៉ាស៊ីន Linux គ្រប់ Distro។',
    command: 'ss -tulpn',
    liveCheckId: 'open-ports',
    keywords: 'linux ss netstat listening port tcp udp',
  },
  {
    id: 'lin-ssh-audit',
    family: 'universal',
    category: 'security',
    permission: 'READ-ONLY',
    titleEn: 'Audit Effective SSH Server Hardening',
    titleKm: 'ពិនិត្យសុវត្ថិភាព SSH Config',
    summaryEn: 'Checks root login, password auth, empty passwords, and max auth tries.',
    summaryKm: 'ពិនិត្យថា PermitRootLogin និង PasswordAuthentication បានបិទឬនៅ។',
    command: 'sudo sshd -T 2>/dev/null | grep -E "^(permitrootlogin|passwordauthentication|permitemptypasswords|pubkeyauthentication|port|maxauthtries|x11forwarding)"',
    liveCheckId: 'ssh-hardening',
    keywords: 'linux ssh sshd hardening root password security',
  },
  {
    id: 'lin-disk-smart',
    family: 'universal',
    category: 'storage',
    permission: 'ADMIN',
    titleEn: 'Disk Usage, Block Devices & SMART Health',
    titleKm: 'ទំហំ Disk, Partition & សុខភាព SSD/HDD',
    summaryEn: 'Inspects free space, mounts, NVMe/SATA drives, and SMART wear health.',
    summaryKm: 'ពិនិត្យទំហំទំនេរ បញ្ជី Drive និងសុខភាព SSD/HDD (SMART)។',
    command: 'df -hT -x tmpfs -x devtmpfs && lsblk -o NAME,SIZE,TYPE,FSTYPE,MOUNTPOINT',
    liveCheckId: 'disk-usage',
    keywords: 'linux df lsblk smartctl disk ssd hdd storage',
  },
  {
    id: 'lin-boot-perf',
    family: 'universal',
    category: 'services',
    permission: 'READ-ONLY',
    titleEn: 'Analyze Slow Boot & Top Startup Units',
    titleKm: 'វិភាគមូលហេតុបើកម៉ាស៊ីនយឺត (Boot)',
    summaryEn: 'Pinpoints the exact systemd services slowing down startup.',
    summaryKm: 'រក Services ដែលធ្វើឱ្យកុំព្យូទ័រ Linux បើកយឺត។',
    command: 'systemd-analyze && systemd-analyze blame | head -n 15',
    liveCheckId: 'boot-time',
    keywords: 'linux systemd analyze blame slow boot startup',
  },
  {
    id: 'lin-mem-hogs',
    family: 'universal',
    category: 'hardware',
    permission: 'READ-ONLY',
    titleEn: 'Top 15 Memory & CPU Processes',
    titleKm: 'រកកម្មវិធីស៊ី RAM & CPU ខ្ពស់បំផុត',
    summaryEn: 'Finds runaway apps or leaks slowing down Linux workstations and servers.',
    summaryKm: 'បង្ហាញកម្មវិធីទាំង ១៥ ដែលប្រើ RAM និង CPU ច្រើនជាងគេ។',
    command: 'ps -eo pid,ppid,user,%cpu,%mem,rss,comm --sort=-rss | head -n 16',
    liveCheckId: 'memory-top',
    keywords: 'linux ps top ram cpu memory slow process',
  },
  {
    id: 'lin-users-auth',
    family: 'universal',
    category: 'users',
    permission: 'READ-ONLY',
    titleEn: 'Active Sessions & Recent Logins',
    titleKm: 'ពិនិត្យអ្នកកំពុង Login & ប្រវត្តិចូល',
    summaryEn: 'Reviews who is logged in right now and recent SSH/console logins.',
    summaryKm: 'បង្ហាញគណនីកំពុងប្រើម៉ាស៊ីន និងប្រវត្តិ Login ថ្មីៗ។',
    command: 'who -u && last -n 15',
    liveCheckId: 'logged-users',
    keywords: 'linux who last users login session auth',
  },
  {
    id: 'lin-net-nmcli',
    family: 'universal',
    category: 'network',
    permission: 'READ-ONLY',
    titleEn: 'Network IP, Routes, DNS & Wi-Fi Signal',
    titleKm: 'IP, Route, DNS & កម្លាំងសេវា Wi-Fi',
    summaryEn: 'Inspects routes, DNS resolvers, and NetworkManager interface status.',
    summaryKm: 'ពិនិត្យ Route, DNS និងស្ថានភាព Wi-Fi/Ethernet លើ Linux។',
    command: 'ip -br addr && ip route && (resolvectl status 2>/dev/null || cat /etc/resolv.conf)',
    liveCheckId: 'network-routes',
    keywords: 'linux ip route dns resolvectl nmcli wifi network',
  },
  {
    id: 'lin-cron-timers',
    family: 'universal',
    category: 'security',
    permission: 'READ-ONLY',
    titleEn: 'Audit Scheduled Timers & Cron Persistence',
    titleKm: 'ពិនិត្យ Cron Jobs & Timers (Persistence)',
    summaryEn: 'Lists user cron entries and active systemd timers to catch hidden persistence.',
    summaryKm: 'ពិនិត្យកិច្ចការរត់ស្វ័យប្រវត្តិ (cron/timers) ដើម្បីរក Malware លាក់ខ្លួន។',
    command: 'crontab -l 2>/dev/null || echo "No user crontab"; systemctl list-timers --all --no-pager | head -n 20',
    keywords: 'linux cron crontab systemd timers persistence malware',
  },
  {
    id: 'lin-fail2ban',
    family: 'universal',
    category: 'security',
    permission: 'ADMIN',
    titleEn: 'Check Fail2Ban Intrusion Bans',
    titleKm: 'ពិនិត្យ IP ដែលត្រូវ Ban ដោយ Fail2Ban',
    summaryEn: 'Displays active Fail2Ban jails and brute-force SSH bans on servers.',
    summaryKm: 'បង្ហាញ Jails និងចំនួន IP វាយប្រហារដែល Fail2Ban បានប្លុក។',
    command: 'sudo fail2ban-client status && sudo fail2ban-client status sshd 2>/dev/null || true',
    keywords: 'linux fail2ban brute force ssh ban jail server',
  },
  {
    id: 'lin-flatpak',
    family: 'universal',
    category: 'updates',
    permission: 'READ-ONLY',
    titleEn: 'List Flatpak Apps & Permissions',
    titleKm: 'បញ្ជីកម្មវិធី Flatpak & សិទ្ធិ',
    summaryEn: 'Cross-distro Flatpak app inventory with runtime versions.',
    summaryKm: 'បង្ហាញកម្មវិធី Flatpak ទាំងអស់ដែលបានដំឡើង។',
    command: 'flatpak list --app --columns=application,version,branch',
    liveCheckId: 'flatpak-apps',
    keywords: 'linux flatpak sandbox apps fedora ubuntu arch',
  },

  // ── macOS (Apple Silicon & Intel) ───────────────────────────────────────────
  {
    id: 'mac-security-posture',
    family: 'macos',
    category: 'security',
    permission: 'READ-ONLY',
    titleEn: 'Audit FileVault, Gatekeeper, SIP & Firewall',
    titleKm: 'ពិនិត្យ FileVault, Gatekeeper, SIP & Firewall',
    summaryEn: 'Runs Apple native read-only security posture checks in one command.',
    summaryKm: 'ពិនិត្យស្រទាប់ការពារសំខាន់ៗទាំង ៤ របស់ macOS ក្នុងពេលតែមួយ។',
    command: 'fdesetup status; spctl --status; csrutil status; /usr/libexec/ApplicationFirewall/socketfilterfw --getglobalstate',
    liveCheckId: 'selinux-apparmor',
    keywords: 'macos filevault gatekeeper sip firewall apple',
  },
  {
    id: 'mac-updates',
    family: 'macos',
    category: 'updates',
    permission: 'READ-ONLY',
    titleEn: 'Check macOS & Homebrew Updates',
    titleKm: 'ពិនិត្យ Update macOS & Homebrew',
    summaryEn: 'Lists pending Apple security updates and outdated brew formulas.',
    summaryKm: 'ពិនិត្យកំណែថ្មីរបស់ macOS និងកញ្ចប់ Homebrew។',
    command: 'softwareupdate -l; command -v brew >/dev/null && brew outdated',
    liveCheckId: 'security-updates',
    keywords: 'macos softwareupdate brew homebrew update',
  },
  {
    id: 'mac-ports',
    family: 'macos',
    category: 'network',
    permission: 'READ-ONLY',
    titleEn: 'Listening TCP Ports & Owning Apps',
    titleKm: 'ពិនិត្យច្រក TCP កំពុងបើក (lsof)',
    summaryEn: 'Shows open network listeners and exact app names on macOS.',
    summaryKm: 'បង្ហាញកម្មវិធីដែលកំពុងបើកច្រក Network លើ macOS។',
    command: 'lsof -nP -iTCP -sTCP:LISTEN',
    liveCheckId: 'open-ports',
    keywords: 'macos lsof port listen tcp network',
  },
  {
    id: 'mac-battery-disk',
    family: 'macos',
    category: 'hardware',
    permission: 'READ-ONLY',
    titleEn: 'Battery Cycle Health & Disk Free Space',
    titleKm: 'សុខភាពថ្ម MacBook & ទំហំ Disk',
    summaryEn: 'Reports MacBook charge state, battery condition, and APFS free space.',
    summaryKm: 'ពិនិត្យស្ថានភាពថ្ម និងទំហំទំនេរលើ MacBook/iMac។',
    command: 'pmset -g batt; system_profiler SPPowerDataType | grep -E "Cycle Count|Condition"; df -h /',
    liveCheckId: 'disk-usage',
    keywords: 'macos battery cycle health disk apfs pmset',
  },

  // ── Windows 10/11 & Server ──────────────────────────────────────────────────
  {
    id: 'win-sec-posture',
    family: 'windows',
    category: 'security',
    permission: 'READ-ONLY',
    titleEn: 'Audit Defender, Firewall & BitLocker',
    titleKm: 'ពិនិត្យ Defender, Firewall & BitLocker',
    summaryEn: 'Checks real-time antivirus, all firewall profiles, and BitLocker status.',
    summaryKm: 'ពិនិត្យស្ថានភាព Microsoft Defender, Firewall និង BitLocker។',
    command: 'Get-MpComputerStatus | Select AntivirusEnabled,RealTimeProtectionEnabled,AntivirusSignatureAge; Get-NetFirewallProfile | Select Name,Enabled; manage-bde -status',
    liveCheckId: 'firewall-status',
    keywords: 'windows defender firewall bitlocker security',
  },
  {
    id: 'win-winget-audit',
    family: 'windows',
    category: 'updates',
    permission: 'READ-ONLY',
    titleEn: 'List Outdated Windows Apps (winget)',
    titleKm: 'ពិនិត្យកម្មវិធីមិនទាន់ Update (winget)',
    summaryEn: 'Lists outdated browsers, runtimes, and tools without changing anything.',
    summaryKm: 'បង្ហាញបញ្ជីកម្មវិធីដែលមានកំណែថ្មីតាមរយៈ winget។',
    command: 'winget upgrade',
    keywords: 'windows winget upgrade update apps',
  },
  {
    id: 'win-sfc-dism',
    family: 'windows',
    category: 'integrity',
    permission: 'ADMIN',
    titleEn: 'Verify Windows System File Integrity',
    titleKm: 'ពិនិត្យឯកសារប្រព័ន្ធ (DISM & SFC)',
    summaryEn: 'Read-only health check for Windows component store and protected system files.',
    summaryKm: 'ពិនិត្យឯកសារខូចរបស់ Windows ដោយមិនបាត់បង់ទិន្នន័យឡើយ។',
    command: 'DISM /Online /Cleanup-Image /CheckHealth; sfc /verifyonly',
    keywords: 'windows dism sfc integrity repair check',
  },
  {
    id: 'win-listening',
    family: 'windows',
    category: 'network',
    permission: 'READ-ONLY',
    titleEn: 'Open Listening Ports & Owning PIDs',
    titleKm: 'ពិនិត្យច្រក TCP កំពុងបើក & PID',
    summaryEn: 'Lists every listening TCP port and owning executable name.',
    summaryKm: 'បង្ហាញច្រក TCP និងឈ្មោះកម្មវិធីដែលកំពុងស្តាប់លើ Windows។',
    command: 'Get-NetTCPConnection -State Listen | Select-Object LocalAddress,LocalPort,OwningProcess,@{N="Process";E={(Get-Process -Id $_.OwningProcess -EA SilentlyContinue).ProcessName}} | Sort-Object LocalPort | Format-Table -AutoSize',
    liveCheckId: 'open-ports',
    keywords: 'windows netstat port tcp listen process',
  },

  // ── Android (ADB) & iOS ─────────────────────────────────────────────────────
  {
    id: 'mob-adb-audit',
    family: 'mobile',
    category: 'security',
    permission: 'READ-ONLY',
    titleEn: 'Android Security Patch & Third-Party Apps (ADB)',
    titleKm: 'ពិនិត្យ Security Patch & App ក្រៅ (ADB)',
    summaryEn: 'Reads Android OS security patch date, encryption state, and user-installed apps.',
    summaryKm: 'ពិនិត្យថ្ងៃ Security Patch និងបញ្ជីកម្មវិធីដែលបានដំឡើងលើទូរស័ព្ទ Android។',
    command: 'adb devices -l && adb shell getprop ro.build.version.security_patch && adb shell pm list packages -3',
    keywords: 'android adb security patch apps mobile usb',
  },
  {
    id: 'mob-adb-battery',
    family: 'mobile',
    category: 'hardware',
    permission: 'READ-ONLY',
    titleEn: 'Android Battery Health & Storage Check (ADB)',
    titleKm: 'ពិនិត្យថ្ម & ទំហំផ្ទុក Android (ADB)',
    summaryEn: 'Checks live battery temperature, voltage, charge level, and /data free space.',
    summaryKm: 'ពិនិត្យសីតុណ្ហភាពថ្ម កម្រិតសាក និងទំហំទំនេរលើ Android។',
    command: 'adb shell dumpsys battery && adb shell df -h /data',
    keywords: 'android adb battery temperature storage mobile',
  },
  {
    id: 'mob-adb-debloat',
    family: 'mobile',
    category: 'updates',
    permission: 'SAFE',
    titleEn: 'Find Disabled / Background High-Risk Packages',
    titleKm: 'ពិនិត្យកម្មវិធីប្រើសិទ្ធិពិសេស (ADB)',
    summaryEn: 'Lists apps granted Device Admin or Accessibility privileges on Android.',
    summaryKm: 'រកកម្មវិធីដែលមានសិទ្ធិ Device Admin ឬ Accessibility ដើម្បីការពារ Spyware។',
    command: 'adb shell dpm list-owners; adb shell settings get secure enabled_accessibility_services',
    keywords: 'android adb spyware accessibility admin mobile security',
  },
];

export function filterDistroTools(
  tools: DistroToolCommand[],
  family: DevicePlatformFamily | 'all',
  category: DistroToolCategory | 'all',
  query: string
): DistroToolCommand[] {
  const q = query.trim().toLowerCase();
  return tools.filter((tool) => {
    if (family !== 'all' && tool.family !== family) return false;
    if (category !== 'all' && tool.category !== category) return false;
    if (!q) return true;
    const hay = `${tool.titleEn} ${tool.titleKm} ${tool.summaryEn} ${tool.summaryKm} ${tool.command} ${tool.keywords} ${tool.family}`.toLowerCase();
    return hay.includes(q);
  });
}

export function buildDistroDiagnosticScript(family: DevicePlatformFamily): {
  fileName: string;
  mimeType: string;
  content: string;
} {
  const tools = ALL_DEVICE_TOOL_LIBRARY.filter(
    (t) => t.permission === 'READ-ONLY' && (t.family === family || (family !== 'windows' && family !== 'macos' && family !== 'mobile' && t.family === 'universal'))
  );

  if (family === 'windows') {
    const body = tools
      .map((t) => `Write-Host "\n=== ${t.titleEn} ===" -ForegroundColor Cyan\n${t.command}`)
      .join('\n\n');
    return {
      fileName: 'cyberverse-windows-audit.ps1',
      mimeType: 'text/plain;charset=utf-8',
      content: `# CyberVerse Read-Only Windows Diagnostic Bundle\n# Safe inspection only — zero modifications.\n$ErrorActionPreference = "SilentlyContinue"\n${body}\n`,
    };
  }

  const shellHeader = family === 'macos' ? '#!/usr/bin/env zsh' : '#!/usr/bin/env bash';
  const ext = family === 'macos' ? 'zsh' : 'sh';
  const body = tools
    .map((t) => `echo ""\necho "=== ${t.titleEn} ==="\n(${t.command}) 2>&1 || echo "  (tool unavailable or needs permission)"`)
    .join('\n\n');
  return {
    fileName: `cyberverse-${family}-audit.${ext}`,
    mimeType: 'text/x-shellscript;charset=utf-8',
    content: `${shellHeader}\n# CyberVerse Read-Only Diagnostic Bundle (${family})\n# Safe inspection only — zero modifications to system files or firewall.\nset -u\n${body}\n`,
  };
}
