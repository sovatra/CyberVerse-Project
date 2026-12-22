export type ItsPermission = 'SAFE' | 'SAFE/ADM' | 'ADMIN' | 'CYBER';

export type ItsRepairCategory =
  | 'cleanup'
  | 'system'
  | 'network'
  | 'printer'
  | 'office'
  | 'hardware'
  | 'security';

export interface ItsRepairAction {
  id: string;
  num: number;
  category: ItsRepairCategory;
  permission: ItsPermission;
  titleEn: string;
  titleKm: string;
  summaryEn: string;
  summaryKm: string;
  safetyNoteEn: string;
  safetyNoteKm: string;
  keywords: string;
  winCmd: string;
  linuxCmd?: string;
  macCmd?: string;
}

export interface BsodStopCode {
  code: string;
  hex: string;
  severity: 'critical' | 'high' | 'medium';
  causeEn: string;
  causeKm: string;
  fixEn: string;
  fixKm: string;
  command: string;
}

export interface WindowsConsoleItem {
  cmd: string;
  titleEn: string;
  titleKm: string;
  purposeEn: string;
  purposeKm: string;
}

export interface Rj45Pin {
  pin: number;
  t568bColor: string;
  t568bHex: string;
  t568bStripe?: boolean;
  t568aColor: string;
  t568aHex: string;
  t568aStripe?: boolean;
  signal: string;
}

export interface OsiLayerItem {
  layer: number;
  name: string;
  pdu: string;
  protocols: string;
  hardware: string;
  troubleshootEn: string;
  troubleshootKm: string;
}

export interface EssentialPortItem {
  port: string;
  proto: string;
  service: string;
  noteEn: string;
  noteKm: string;
}

export interface CctvPortItem {
  port: string;
  vendor: string;
  protocol: string;
  purposeEn: string;
  purposeKm: string;
}

export interface MacOuiVendor {
  prefix: string;
  vendor: string;
  category: 'CCTV' | 'Network' | 'Endpoint';
}

export interface EffectivenessReview {
  id: string;
  moduleEn: string;
  moduleKm: string;
  executionMode: 'browser' | 'script' | 'hybrid';
  privilegeEn: string;
  privilegeKm: string;
  effectivenessScore: number; // 1–5 real-world rating
  strengthEn: string;
  strengthKm: string;
  limitationEn: string;
  limitationKm: string;
}

export interface FieldPlaybook {
  id: string;
  roleEn: string;
  roleKm: string;
  stepsEn: string[];
  stepsKm: string[];
}

export const ITS_REPAIR_ACTIONS: ItsRepairAction[] = [
  // ── Cleanup & Zero-Data-Loss (1–7) ──────────────────────────────────
  {
    id: 'safe-temp',
    num: 1,
    category: 'cleanup',
    permission: 'SAFE',
    titleEn: 'Safe User Temp Cleaner',
    titleKm: 'សម្អាតឯកសារបណ្ដោះអាសន្ន (%TEMP%)',
    summaryEn: 'Clears stale user %TEMP% files older than 24h without touching Documents, Desktop, or Downloads.',
    summaryKm: 'លុបឯកសារ %TEMP% ចាស់លើស 24 ម៉ោង ដោយមិនប៉ះពាល់ Documents, Desktop ឬ Downloads ឡើយ។',
    safetyNoteEn: 'Zero-Data-Loss: skips locked files and user profile folders.',
    safetyNoteKm: 'Zero-Data-Loss: រំលងឯកសារកំពុងប្រើ និងថតឯកសារផ្ទាល់ខ្លួន។',
    keywords: 'temp cleanup cache disk space zero data loss safe',
    winCmd:
      'Get-ChildItem -Path $env:TEMP -Force -ErrorAction SilentlyContinue | Where-Object { $_.LastWriteTime -lt (Get-Date).AddHours(-24) } | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue',
    linuxCmd: 'find /tmp -maxdepth 1 -user "$USER" -mtime +1 -delete 2>/dev/null || true',
    macCmd: 'find "$TMPDIR" -maxdepth 1 -mtime +1 -delete 2>/dev/null || true',
  },
  {
    id: 'deep-temp-prefetch',
    num: 2,
    category: 'cleanup',
    permission: 'SAFE/ADM',
    titleEn: 'Deep Temp + Prefetch (Keep Layout.ini)',
    titleKm: 'សម្អាត Deep Temp + Prefetch (រក្សា Layout.ini)',
    summaryEn: 'Cleans Windows\\Temp and Prefetch cache while preserving Layout.ini for fast boot optimization.',
    summaryKm: 'សម្អាត Windows\\Temp និង Prefetch ដោយរក្សាទុក Layout.ini 100% មិនឱ្យ Windows យឺតពេលបើក។',
    safetyNoteEn: 'Explicitly excludes Layout.ini and user data directories.',
    safetyNoteKm: 'ដកចេញ Layout.ini និងមិនប៉ះពាល់ទិន្នន័យអ្នកប្រើឡើយ។',
    keywords: 'deep temp prefetch layout.ini disk space slow pc',
    winCmd:
      'Get-ChildItem "C:\\Windows\\Temp" -Force -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue; Get-ChildItem "C:\\Windows\\Prefetch" -Exclude "Layout.ini" -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue',
  },
  {
    id: 'cleanmgr-sage',
    num: 3,
    category: 'cleanup',
    permission: 'ADMIN',
    titleEn: 'Official Disk Cleanup (Cleanmgr)',
    titleKm: 'បើក Disk Cleanup ផ្លូវការ (Cleanmgr)',
    summaryEn: 'Launches Windows official Disk Cleanup wizard for safe system cache reclamation.',
    summaryKm: 'បើកកម្មវិធី Disk Cleanup ផ្លូវការរបស់ Windows ដើម្បីទាញយកទំហំថាសមកវិញដោយសុវត្ថិភាព។',
    safetyNoteEn: 'User reviews checkboxes before removing Windows.old or update caches.',
    safetyNoteKm: 'អ្នកប្រើអាចជ្រើសរើសធាតុមុនពេលលុប។',
    keywords: 'cleanmgr disk cleanup storage full c drive',
    winCmd: 'Start-Process cleanmgr.exe -ArgumentList "/d C:"',
  },
  {
    id: 'winsxs-cleanup',
    num: 4,
    category: 'cleanup',
    permission: 'ADMIN',
    titleEn: 'WinSxS Component Store Cleanup',
    titleKm: 'សម្អាត WinSxS Component Update Backups',
    summaryEn: 'Removes superseded Windows Update component backups to safely free several GB.',
    summaryKm: 'លុបឯកសារបម្រុង Windows Update ចាស់ៗក្នុង WinSxS ដើម្បីសន្សំទំហំ Drive C។',
    safetyNoteEn: 'Supported Microsoft DISM cleanup; never deletes active system files.',
    safetyNoteKm: 'ប្រើពាក្យបញ្ជា DISM ផ្លូវការរបស់ Microsoft ដោយសុវត្ថិភាព។',
    keywords: 'winsxs dism update backup storage cleanup',
    winCmd: 'dism.exe /Online /Cleanup-Image /StartComponentCleanup',
  },
  {
    id: 'recycle-bin',
    num: 5,
    category: 'cleanup',
    permission: 'SAFE',
    titleEn: 'Check Recycle Bin Size (Read-Only)',
    titleKm: 'ពិនិត្យទំហំ Recycle Bin (Read-Only)',
    summaryEn: 'Inspects how much disk space is sitting in the Recycle Bin before emptying.',
    summaryKm: 'មើលទំហំសរុបក្នុង Recycle Bin មុនសម្រេចចិត្តលុប។',
    safetyNoteEn: 'Read-only preview — does not delete any file.',
    safetyNoteKm: 'ត្រឹមតែពិនិត្យប៉ុណ្ណោះ មិនលុបឯកសារឡើយ។',
    keywords: 'recycle bin trash size storage',
    winCmd:
      '$sh = New-Object -ComObject Shell.Application; $rb = $sh.NameSpace(0x0a); ($rb.Items() | Measure-Object -Property Size -Sum).Sum / 1MB',
  },
  {
    id: 'thumb-cache',
    num: 6,
    category: 'cleanup',
    permission: 'SAFE',
    titleEn: 'Rebuild Explorer Thumbnail Cache',
    titleKm: 'ជួសជុល Thumbnail Cache របស់ File Explorer',
    summaryEn: 'Fixes blank or corrupted image preview icons by refreshing Windows thumbnail DB.',
    summaryKm: 'ដោះស្រាយបញ្ហារូបភាព Preview មិនបង្ហាញ ឬខូចក្នុង File Explorer។',
    safetyNoteEn: 'Only clears auto-regenerated thumbcache_*.db files.',
    safetyNoteKm: 'សម្អាតតែឯកសារ thumbcache_*.db ប៉ុណ្ណោះ។',
    keywords: 'thumbnail icon explorer preview cache blank',
    winCmd:
      'Remove-Item "$env:LOCALAPPDATA\\Microsoft\\Windows\\Explorer\\thumbcache_*.db" -Force -ErrorAction SilentlyContinue',
  },
  {
    id: 'shader-cache',
    num: 7,
    category: 'cleanup',
    permission: 'SAFE',
    titleEn: 'Clear DirectX Shader Cache',
    titleKm: 'សម្អាត DirectX Shader Cache',
    summaryEn: 'Resolves micro-stutter and visual glitches after GPU driver updates.',
    summaryKm: 'កែបញ្ហាក្រាហ្វិកទាក់ៗ បន្ទាប់ពីអាប់ដេត GPU Driver។',
    safetyNoteEn: 'Safe to remove; GPU drivers rebuild shaders automatically.',
    safetyNoteKm: 'មានសុវត្ថិភាព 100% ប្រព័ន្ធបង្កើតឡើងវិញស្វ័យប្រវត្តិ។',
    keywords: 'gpu directx shader cache stutter graphics',
    winCmd:
      'Remove-Item "$env:LOCALAPPDATA\\D3DSCache\\*" -Recurse -Force -ErrorAction SilentlyContinue',
  },

  // ── System & OS Repair (8–16) ───────────────────────────────────────
  {
    id: 'sfc-scannow',
    num: 8,
    category: 'system',
    permission: 'ADMIN',
    titleEn: 'SFC System File Repair',
    titleKm: 'ជួសជុលឯកសារ Windows (SFC /scannow)',
    summaryEn: 'Verifies and restores corrupted or missing protected Windows system files.',
    summaryKm: 'ពិនិត្យ និងជួសជុលឯកសារស្នូល Windows ដែលខូច ឬបាត់បង់។',
    safetyNoteEn: 'Zero-Data-Loss: repairs OS binaries without affecting personal files.',
    safetyNoteKm: 'Zero-Data-Loss: មិនប៉ះពាល់ឯកសារផ្ទាល់ខ្លួនឡើយ។',
    keywords: 'sfc scannow corrupt system files dll repair',
    winCmd: 'sfc /scannow',
  },
  {
    id: 'dism-restore',
    num: 9,
    category: 'system',
    permission: 'ADMIN',
    titleEn: 'DISM RestoreHealth Image Repair',
    titleKm: 'ជួសជុល Windows Image (DISM RestoreHealth)',
    summaryEn: 'Repairs the underlying Windows component image before running SFC.',
    summaryKm: 'ជួសជុល Windows Image ពីប្រភពផ្លូវការ Microsoft ដើម្បីឱ្យ SFC ជួសជុលបានពេញលេញ។',
    safetyNoteEn: 'Safe official Windows servicing command (requires Internet).',
    safetyNoteKm: 'ពាក្យបញ្ជាផ្លូវការរបស់ Microsoft (ត្រូវការ Internet)។',
    keywords: 'dism restorehealth component store windows update',
    winCmd: 'DISM /Online /Cleanup-Image /RestoreHealth',
  },
  {
    id: 'chkdsk-scan',
    num: 10,
    category: 'system',
    permission: 'ADMIN',
    titleEn: 'CHKDSK Online NTFS Scan',
    titleKm: 'ពិនិត្យកំហុស NTFS Disk (CHKDSK /scan)',
    summaryEn: 'Scans the NTFS file system online with minimal downtime for bad metadata.',
    summaryKm: 'ស្កេនពិនិត្យកំហុសថាស NTFS ផ្ទាល់ ដោយមិនចាំបាច់ Restart ម៉ាស៊ីនភ្លាមៗ។',
    safetyNoteEn: 'Uses /scan (online check) instead of forced offline dismount.',
    safetyNoteKm: 'ប្រើ /scan ដើម្បីជៀសវាងការបិទ Disk ភ្លាមៗ។',
    keywords: 'chkdsk ntfs disk bad sector filesystem scan',
    winCmd: 'chkdsk C: /scan',
    linuxCmd: 'sudo fsck -N /dev/sda1',
    macCmd: 'diskutil verifyVolume /',
  },
  {
    id: 'gpupdate-force',
    num: 11,
    category: 'system',
    permission: 'SAFE/ADM',
    titleEn: 'Group Policy Force Refresh',
    titleKm: 'ទាញយក Group Policy ថ្មី (gpupdate /force)',
    summaryEn: 'Forces refresh of domain and local Group Policy settings without rebooting.',
    summaryKm: 'បង្ខំឱ្យទាញយក Group Policy ថ្មីពី Domain ដោយមិនចាំបាច់ Restart។',
    safetyNoteEn: 'Standard Active Directory workstation refresh.',
    safetyNoteKm: 'ពាក្យបញ្ជាស្តង់ដារសម្រាប់កុំព្យូទ័រក្រុមហ៊ុន (AD)។',
    keywords: 'gpupdate force group policy ad domain',
    winCmd: 'gpupdate /force',
  },
  {
    id: 'time-sync',
    num: 12,
    category: 'system',
    permission: 'ADMIN',
    titleEn: 'Windows Time Resync (HTTPS / M365 Fix)',
    titleKm: 'ធ្វើសមកាលកម្មម៉ោង Windows (ដោះស្រាយ HTTPS / M365)',
    summaryEn: 'Fixes clock drift causing TLS certificate errors, VPN drops, and Office 365 login failures.',
    summaryKm: 'កែបញ្ហាម៉ោងខុស ដែលបណ្ដាលឱ្យ HTTPS Error, VPN ដាច់ ឬ Login Office 365 មិនចូល។',
    safetyNoteEn: 'Restarts Windows Time service and queries NTP server.',
    safetyNoteKm: 'ទាញម៉ោងពិតពី NTP server ដោយសុវត្ថិភាព។',
    keywords: 'time sync w32tm clock https ssl vpn office 365 login',
    winCmd: 'net start w32time 2>$null; w32tm /resync /force',
    linuxCmd: 'sudo timedatectl set-ntp true && timedatectl status',
    macCmd: 'sudo sntp -sS time.apple.com',
  },
  {
    id: 'explorer-restart',
    num: 13,
    category: 'system',
    permission: 'SAFE',
    titleEn: 'Restart Taskbar & File Explorer',
    titleKm: 'ចាប់ផ្ដើម Taskbar & Explorer ឡើងវិញ',
    summaryEn: 'Fixes frozen taskbar, Start menu, or desktop icons without closing your apps.',
    summaryKm: 'ដោះស្រាយ Taskbar/Start Menu គាំង ដោយមិនបិទកម្មវិធីការងារឡើយ។',
    safetyNoteEn: 'Zero-Data-Loss: open Word/Excel/browser windows remain intact.',
    safetyNoteKm: 'មិនបិទឯកសារឬ Browser ដែលកំពុងបើកទេ។',
    keywords: 'explorer taskbar frozen start menu desktop restart',
    winCmd: 'Stop-Process -Name explorer -Force; Start-Process explorer.exe',
  },
  {
    id: 'audio-restart',
    num: 14,
    category: 'system',
    permission: 'ADMIN',
    titleEn: 'Restart Windows Audio Service',
    titleKm: 'ជួសជុលសេវាកម្មសំឡេង (Audio Service)',
    summaryEn: 'Recovers missing sound output or frozen microphone without rebooting.',
    summaryKm: 'ស្ដារសំឡេង Speaker ឬ Microphone ដែលគាំង ដោយមិនបាច់ Restart។',
    safetyNoteEn: 'Safe restart of Audiosrv and AudioEndpointBuilder.',
    safetyNoteKm: 'មានសុវត្ថិភាព មិនប៉ះពាល់កម្មវិធីផ្សេងទេ។',
    keywords: 'audio sound mic speaker mute service restart',
    winCmd: 'Restart-Service AudioEndpointBuilder, Audiosrv -Force',
    linuxCmd: 'systemctl --user restart pipewire pipewire-pulse wireplumber',
    macCmd: 'sudo killall coreaudiod',
  },
  {
    id: 'bt-restart',
    num: 15,
    category: 'system',
    permission: 'ADMIN',
    titleEn: 'Restart Bluetooth Support Service',
    titleKm: 'ជួសជុលសេវាកម្ម Bluetooth (bthserv)',
    summaryEn: 'Fixes Bluetooth headsets or mice refusing to reconnect after sleep.',
    summaryKm: 'កែបញ្ហាកាស ឬ Mouse Bluetooth មិនភ្ជាប់ឡើងវិញបន្ទាប់ពី Sleep។',
    safetyNoteEn: 'Does not remove paired Bluetooth devices.',
    safetyNoteKm: 'មិនលុបឧបករណ៍ដែលបាន Pair រួចឡើយ។',
    keywords: 'bluetooth bthserv headset mouse disconnect sleep',
    winCmd: 'Restart-Service bthserv -Force',
    linuxCmd: 'sudo systemctl restart bluetooth',
  },
  {
    id: 'search-index-restart',
    num: 16,
    category: 'system',
    permission: 'ADMIN',
    titleEn: 'Restart Windows Search Service',
    titleKm: 'ជួសជុល Windows Search គាំង',
    summaryEn: 'Fixes Start menu search returning blank results or high disk I/O.',
    summaryKm: 'កែបញ្ហាស្វែងរកក្នុង Start Menu មិនឃើញលទ្ធផល ឬស៊ី Disk ខ្ពស់។',
    safetyNoteEn: 'Preserves your index without forcing a slow full rebuild.',
    safetyNoteKm: 'មិនលុប Index ដើមឡើយ។',
    keywords: 'windows search wsearch blank start menu slow disk',
    winCmd: 'Restart-Service WSearch -Force',
  },

  // ── Network & Connectivity (17–25) ──────────────────────────────────
  {
    id: 'flush-dns',
    num: 17,
    category: 'network',
    permission: 'SAFE',
    titleEn: 'Flush DNS Resolver Cache',
    titleKm: 'សម្អាត DNS Cache (Clear-DnsClientCache)',
    summaryEn: 'Fixes stale website IPs and DNS_PROBE_FINISHED_NXDOMAIN errors immediately.',
    summaryKm: 'ដោះស្រាយបញ្ហាបើកវេបសាយមិនចេញ ឬ DNS Cache ចាស់ (មិនបាច់ Admin)។',
    safetyNoteEn: 'No elevation needed in PowerShell on Windows 10/11.',
    safetyNoteKm: 'មិនចាំបាច់ Admin នៅលើ Windows 10/11 ទេ។',
    keywords: 'dns flush cache nxdomain internet website slow',
    winCmd: 'Clear-DnsClientCache',
    linuxCmd: 'sudo resolvectl flush-caches',
    macCmd: 'sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder',
  },
  {
    id: 'renew-dhcp',
    num: 18,
    category: 'network',
    permission: 'SAFE/ADM',
    titleEn: 'Release & Renew DHCP IP Lease',
    titleKm: 'ស្នើសុំអាសយដ្ឋាន IP ថ្មីពី DHCP',
    summaryEn: 'Resolves 169.254.x.x APIPA addresses and duplicate IP conflicts.',
    summaryKm: 'ដោះស្រាយបញ្ហា IP 169.254.x.x ឬជាន់ IP គ្នាក្នុងបណ្តាញ។',
    safetyNoteEn: 'Briefly drops network (~2–5s) while fetching a fresh lease.',
    safetyNoteKm: 'ដាច់បណ្តាញ 2-5 វិនាទីដើម្បីទទួល IP ថ្មី។',
    keywords: 'dhcp ip renew release 169.254 apipa conflict wifi',
    winCmd: 'ipconfig /release; ipconfig /renew',
    linuxCmd: 'sudo nmcli device reapply "$(nmcli -t -f DEVICE,STATE dev | awk -F: \'$2==\"connected\"{print $1; exit}\')"',
    macCmd: 'sudo ipconfig set en0 DHCP',
  },
  {
    id: 'winsock-reset',
    num: 19,
    category: 'network',
    permission: 'ADMIN',
    titleEn: 'Reset Winsock Network Stack',
    titleKm: 'កំណត់ Winsock Network Stack ឡើងវិញ',
    summaryEn: 'Repairs broken network sockets left behind by VPN clients or malware.',
    summaryKm: 'ជួសជុល Socket បណ្តាញដែលខូចដោយសារ VPN ឬមេរោគ (Reboot ក្រោយរត់)។',
    safetyNoteEn: 'Requires reboot afterwards; keep Wi-Fi credentials handy.',
    safetyNoteKm: 'ត្រូវ Restart កុំព្យូទ័រក្រោយដំណើរការ។',
    keywords: 'winsock netsh reset vpn socket malware no internet',
    winCmd: 'netsh winsock reset && netsh int ip reset',
  },
  {
    id: 'flush-arp',
    num: 20,
    category: 'network',
    permission: 'ADMIN',
    titleEn: 'Flush ARP Neighbor Table',
    titleKm: 'សម្អាតតារាង ARP Neighbor Cache',
    summaryEn: 'Clears stale MAC-to-IP mappings after router swap or ARP spoofing alert.',
    summaryKm: 'លុបកំណត់ត្រា MAC-IP ចាស់ៗ បន្ទាប់ពីប្ដូរ Router ឬមាន ARP Spoofing។',
    safetyNoteEn: 'Rebuilds cleanly on next packet exchange.',
    safetyNoteKm: 'ប្រព័ន្ធបង្កើតឡើងវិញភ្លាមៗដោយស្វ័យប្រវត្តិ។',
    keywords: 'arp flush mac router spoofing lan table',
    winCmd: 'netsh interface ip delete arpcache',
    linuxCmd: 'sudo ip -s -s neigh flush all',
    macCmd: 'sudo arp -a -d',
  },
  {
    id: 'disable-proxy',
    num: 21,
    category: 'network',
    permission: 'SAFE',
    titleEn: 'Disable Stuck System Proxy',
    titleKm: 'បិទ Proxy ក្លែងក្លាយ ឬជាប់គាំង',
    summaryEn: 'Clears hijacked or leftover corporate HTTP proxy settings breaking browsers.',
    summaryKm: 'ដោះ Proxy ដែលជាប់គាំង (ឧ. ក្រោយបិទ VPN ឬមេរោគ) ឱ្យបើកវេបសាយបានធម្មតា។',
    safetyNoteEn: 'Only disables WinINET manual proxy; does not delete browser data.',
    safetyNoteKm: 'បិទតែ Proxy កំណត់ដោយដៃ មិនប៉ះពាល់ទិន្នន័យ Browser។',
    keywords: 'proxy stuck hijack wininet browser no internet vpn',
    winCmd:
      'Set-ItemProperty -Path "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings" -Name ProxyEnable -Value 0; netsh winhttp reset proxy',
  },
  {
    id: 'enable-lan-sharing',
    num: 22,
    category: 'network',
    permission: 'ADMIN',
    titleEn: 'Enable LAN File & Printer Sharing Rules',
    titleKm: 'បើក Firewall File & Printer Sharing (LAN)',
    summaryEn: 'Enables standard Private-profile firewall rules for office file/printer sharing.',
    summaryKm: 'បើកច្បាប់ Firewall សម្រាប់ Private LAN ដើម្បីចែករំលែកឯកសារ និងម៉ាស៊ីនព្រីន។',
    safetyNoteEn: 'Scoped strictly to Private profile — never opens Public Wi-Fi!',
    safetyNoteKm: 'បើកតែ Private LAN ប៉ុណ្ណោះ មិនបើកនៅលើ Public Wi-Fi ទេ។',
    keywords: 'lan sharing firewall file printer private network',
    winCmd:
      'Enable-NetFirewallRule -DisplayGroup "File and Printer Sharing" -Profile Private',
  },
  {
    id: 'clear-smb',
    num: 23,
    category: 'network',
    permission: 'SAFE/ADM',
    titleEn: 'Clear Stuck SMB Connections (net use)',
    titleKm: 'សម្អាត SMB Login ជាប់គាំង (net use)',
    summaryEn: 'Drops stuck mapped drive credentials causing Error 1219 multiple-connection blocks.',
    summaryKm: 'ដកចេញ SMB Session ជាប់គាំង ដែលបណ្ដាលឱ្យភ្ជាប់ Shared Folder មិនចូល (Error 1219)។',
    safetyNoteEn: 'Save open network documents before disconnecting sessions.',
    safetyNoteKm: 'រក្សាទុកឯកសារនៅលើ Shared Drive មុនពេលដក។',
    keywords: 'smb net use mapped drive error 1219 login share',
    winCmd: 'net use * /delete /y',
  },
  {
    id: 'rdp-clipboard',
    num: 24,
    category: 'network',
    permission: 'SAFE',
    titleEn: 'Fix RDP Copy/Paste (Restart rdpclip)',
    titleKm: 'ជួសជុល Copy/Paste ក្នុង RDP (rdpclip.exe)',
    summaryEn: 'Restores broken clipboard copy/paste inside Remote Desktop sessions.',
    summaryKm: 'ស្ដារមុខងារ Copy/Paste ដែលគាំងក្នុង Remote Desktop ភ្លាមៗ។',
    safetyNoteEn: 'Does not disconnect your active RDP session.',
    safetyNoteKm: 'មិនផ្ដាច់ Remote Desktop ឡើយ។',
    keywords: 'rdp copy paste clipboard rdpclip remote desktop',
    winCmd: 'Stop-Process -Name rdpclip -Force -ErrorAction SilentlyContinue; Start-Process rdpclip.exe',
  },
  {
    id: 'winhttp-tls',
    num: 25,
    category: 'network',
    permission: 'ADMIN',
    titleEn: 'Verify Network Adapter Link & Speed',
    titleKm: 'ពិនិត្យល្បឿន និងស្ថានភាព Network Adapter',
    summaryEn: 'Prints live link speed, duplex state, and MAC address for all active NICs.',
    summaryKm: 'មើលល្បឿនតំណភ្ជាប់ (1Gbps/100Mbps) និង MAC Address របស់ Network Card។',
    safetyNoteEn: 'Read-only hardware diagnostic command.',
    safetyNoteKm: 'ត្រឹមតែពិនិត្យព័ត៌មានប៉ុណ្ណោះ។',
    keywords: 'nic adapter link speed ethernet wifi mac read-only',
    winCmd: 'Get-NetAdapter | Format-Table Name,Status,LinkSpeed,MacAddress -AutoSize',
    linuxCmd: 'ip -brief link show',
    macCmd: 'networksetup -listallhardwareports',
  },

  // ── Printer & Peripherals (26–30) ───────────────────────────────────
  {
    id: 'print-spooler',
    num: 26,
    category: 'printer',
    permission: 'ADMIN',
    titleEn: 'Clear Stuck Print Queue & Restart Spooler',
    titleKm: 'សម្អាត Print Queue គាំង & Restart Spooler',
    summaryEn: 'Stops Spooler, wipes stuck .SPL/.SHD jobs, and restarts printing immediately.',
    summaryKm: 'បញ្ឈប់ Spooler លុបឯកសារព្រីនជាប់គាំង រួចបើកឡើងវិញភ្លាមៗ។',
    safetyNoteEn: 'Only removes pending spool queue files, never printer drivers.',
    safetyNoteKm: 'មិនលុប Driver ម៉ាស៊ីនព្រីនឡើយ។',
    keywords: 'printer spooler queue stuck print job clear',
    winCmd:
      'Stop-Service Spooler -Force; Remove-Item "C:\\Windows\\System32\\spool\\PRINTERS\\*" -Force -ErrorAction SilentlyContinue; Start-Service Spooler',
    linuxCmd: 'cancel -a && sudo systemctl restart cups',
    macCmd: 'cancel -a && sudo launchctl kickstart -k system/org.cups.cupsd',
  },
  {
    id: 'printer-0x11b',
    num: 27,
    category: 'printer',
    permission: 'ADMIN',
    titleEn: 'Fix Shared Printer Error 0x0000011b',
    titleKm: 'កែ Error Shared Printer 0x0000011b',
    summaryEn: 'Applies Microsoft RpcAuthnLevelPrivacyEnabled compatibility fix for shared LAN printers.',
    summaryKm: 'ដោះស្រាយ Error 0x0000011b ពេលភ្ជាប់ Shared Printer ក្នុង Windows 10/11។',
    safetyNoteEn: 'Only apply on trusted internal office LANs; restarts Spooler.',
    safetyNoteKm: 'ប្រើសម្រាប់តែបណ្តាញការិយាល័យដែលទុកចិត្តប៉ុណ្ណោះ។',
    keywords: 'printer 0x0000011b 0x11b shared rpc network',
    winCmd:
      'New-ItemProperty -Path "HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Print" -Name "RpcAuthnLevelPrivacyEnabled" -PropertyType DWord -Value 0 -Force; Restart-Service Spooler -Force',
  },
  {
    id: 'printer-0x709',
    num: 28,
    category: 'printer',
    permission: 'ADMIN',
    titleEn: 'Fix Printer Error 0x00000709 (RPC Named Pipes)',
    titleKm: 'កែ Error Printer 0x00000709 (RPC Named Pipes)',
    summaryEn: 'Configures RPC over Named Pipes to restore Windows 11 22H2+ shared printing.',
    summaryKm: 'ដោះស្រាយ Error 0x00000709 នៅលើ Windows 11 ពេលភ្ជាប់ម៉ាស៊ីនព្រីន។',
    safetyNoteEn: 'Reversible registry policy; restarts Spooler.',
    safetyNoteKm: 'អាចកែត្រឡប់ក្រោយវិញបានគ្រប់ពេល។',
    keywords: 'printer 0x00000709 0x709 windows 11 rpc named pipes',
    winCmd:
      'New-Item -Path "HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows NT\\Printers\\RPC" -Force | Out-Null; New-ItemProperty -Path "HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows NT\\Printers\\RPC" -Name "RpcUseNamedPipeProtocol" -PropertyType DWord -Value 1 -Force; Restart-Service Spooler -Force',
  },
  {
    id: 'usb-write-unlock',
    num: 29,
    category: 'printer',
    permission: 'ADMIN',
    titleEn: 'Unlock USB Write-Protect Policy',
    titleKm: 'ដោះសោ USB Write-Protected (Policy)',
    summaryEn: 'Resets Windows StorageDevicePolicies WriteProtect registry flag back to 0.',
    summaryKm: 'ដោះសោ USB Flash Drive ដែលជាប់ Write-Protected ដោយសារ Policy Windows។',
    safetyNoteEn: 'Does not touch files on the USB drive.',
    safetyNoteKm: 'មិនលុបទិន្នន័យលើ USB ឡើយ។',
    keywords: 'usb write protect read only flash drive unlock',
    winCmd:
      'New-Item -Path "HKLM:\\SYSTEM\\CurrentControlSet\\Control\\StorageDevicePolicies" -Force | Out-Null; Set-ItemProperty -Path "HKLM:\\SYSTEM\\CurrentControlSet\\Control\\StorageDevicePolicies" -Name "WriteProtect" -Value 0 -Type DWord',
  },
  {
    id: 'list-printers',
    num: 30,
    category: 'printer',
    permission: 'SAFE',
    titleEn: 'Export Installed Printers & Drivers',
    titleKm: 'បញ្ជីម៉ាស៊ីនព្រីន និង Driver ទាំងអស់',
    summaryEn: 'Lists printer names, ports, drivers, and shared status for quick diagnostics.',
    summaryKm: 'បង្ហាញឈ្មោះម៉ាស៊ីនព្រីន Port និង Driver ទាំងអស់ដែលបានដំឡើង។',
    safetyNoteEn: 'Read-only inventory command.',
    safetyNoteKm: 'ត្រឹមតែពិនិត្យប៉ុណ្ណោះ។',
    keywords: 'printer list driver port inventory',
    winCmd: 'Get-Printer | Format-Table Name,DriverName,PortName,Shared,PrinterStatus -AutoSize',
  },

  // ── Office, Apps & Browser Caches (31–36) ───────────────────────────
  {
    id: 'teams-cache',
    num: 31,
    category: 'office',
    permission: 'SAFE',
    titleEn: 'Clear Microsoft Teams Cache (Keep Chats)',
    titleKm: 'សម្អាត Cache Microsoft Teams (រក្សា Chat 100%)',
    summaryEn: 'Clears New/Classic Teams UI cache to fix lag, blank screen, or broken call audio.',
    summaryKm: 'ជួសជុល Teams យឺត ឬអេក្រង់ស ដោយរក្សាប្រវត្តិ Chat និង Files នៅលើ Cloud 100%។',
    safetyNoteEn: 'Zero-Data-Loss: chats & meetings are stored in Microsoft 365 cloud.',
    safetyNoteKm: 'មិនបាត់បង់សារ Chat ឡើយ។',
    keywords: 'teams cache slow blank call office 365',
    winCmd:
      'Get-Process *teams* -ErrorAction SilentlyContinue | Stop-Process -Force; Remove-Item "$env:LOCALAPPDATA\\Packages\\MSTeams_8wekyb3d8bbwe\\LocalCache\\Microsoft\\MSTeams\\*" -Recurse -Force -ErrorAction SilentlyContinue',
  },
  {
    id: 'outlook-roamcache',
    num: 32,
    category: 'office',
    permission: 'SAFE',
    titleEn: 'Clear Outlook RoamCache (Keep .OST/.PST)',
    titleKm: 'សម្អាត Outlook RoamCache (រក្សា .OST/.PST 100%)',
    summaryEn: 'Fixes Outlook autocomplete glitches and stuck add-in UI without touching mail files.',
    summaryKm: 'ជួសជុល Outlook គាំង ដោយមិនប៉ះពាល់ប្រអប់សំបុត្រ .OST / .PST ឡើយ។',
    safetyNoteEn: 'Zero-Data-Loss: only clears RoamCache UI folder.',
    safetyNoteKm: 'មិនប៉ះពាល់អ៊ីមែល .OST / .PST ទេ។',
    keywords: 'outlook roamcache ost pst email office',
    winCmd:
      'Get-Process outlook -ErrorAction SilentlyContinue | Stop-Process -Force; Remove-Item "$env:LOCALAPPDATA\\Microsoft\\Outlook\\RoamCache\\*" -Force -ErrorAction SilentlyContinue',
  },
  {
    id: 'onedrive-reset',
    num: 33,
    category: 'office',
    permission: 'SAFE',
    titleEn: 'Reset Stuck OneDrive Sync Engine',
    titleKm: 'Reset OneDrive ដែលជាប់គាំង Sync',
    summaryEn: 'Resets OneDrive sync metadata to resolve red X errors without deleting files.',
    summaryKm: 'ជួសជុល OneDrive មិនព្រម Sync ដោយមិនលុបឯកសារឡើយ។',
    safetyNoteEn: 'Zero-Data-Loss: OneDrive re-indexes existing local & cloud files.',
    safetyNoteKm: 'មិនលុបឯកសារក្នុងម៉ាស៊ីន ឬ Cloud ទេ។',
    keywords: 'onedrive reset sync stuck office',
    winCmd:
      '& "$env:LOCALAPPDATA\\Microsoft\\OneDrive\\OneDrive.exe" /reset; Start-Sleep 2; Start-Process "$env:LOCALAPPDATA\\Microsoft\\OneDrive\\OneDrive.exe"',
  },
  {
    id: 'chrome-cache',
    num: 34,
    category: 'office',
    permission: 'SAFE',
    titleEn: 'Clear Chrome/Edge Web Cache (Keep Logins)',
    titleKm: 'សម្អាត Cache Chrome/Edge (រក្សា Login & Password)',
    summaryEn: 'Removes ONLY HTTP Cache folders — keeps Cookies, Logins, Bookmarks & History 100%.',
    summaryKm: 'លុបតែ Cache ប៉ុណ្ណោះ — រក្សា Login, Password, Cookies និង Bookmark 100%។',
    safetyNoteEn: 'Zero-Data-Loss: explicitly excludes Login Data, Cookies, Bookmarks.',
    safetyNoteKm: 'មិន Logout គណនី ឬលុបពាក្យសម្ងាត់ទេ។',
    keywords: 'chrome edge cache browser slow keep password login',
    winCmd:
      'Remove-Item "$env:LOCALAPPDATA\\Google\\Chrome\\User Data\\Default\\Cache\\*","$env:LOCALAPPDATA\\Microsoft\\Edge\\User Data\\Default\\Cache\\*" -Recurse -Force -ErrorAction SilentlyContinue',
  },
  {
    id: 'winget-update-check',
    num: 35,
    category: 'office',
    permission: 'SAFE',
    titleEn: 'Check Outdated Apps via Winget',
    titleKm: 'ពិនិត្យកម្មវិធីចាស់ៗតាម Winget',
    summaryEn: 'Lists all installed apps with newer patched versions available via Windows Package Manager.',
    summaryKm: 'ស្វែងរកកម្មវិធីដែលត្រូវការ Update ដើម្បីបិទចំណុចខ្សោយសុវត្ថិភាព។',
    safetyNoteEn: 'Read-only preview; run winget upgrade --all when ready.',
    safetyNoteKm: 'ត្រឹមតែបង្ហាញបញ្ជីប៉ុណ្ណោះ។',
    keywords: 'winget update software upgrade patch',
    winCmd: 'winget upgrade',
    linuxCmd: 'sudo dnf check-update || sudo apt list --upgradable',
    macCmd: 'brew outdated',
  },
  {
    id: 'export-software-csv',
    num: 36,
    category: 'office',
    permission: 'SAFE',
    titleEn: 'Export Installed Programs to CSV',
    titleKm: 'នាំចេញបញ្ជីកម្មវិធីទាំងអស់ជា CSV',
    summaryEn: 'Saves a complete installed-software audit list directly to Desktop.',
    summaryKm: 'បង្កើតរបាយការណ៍ CSV នៃកម្មវិធីទាំងអស់ទុកនៅលើ Desktop។',
    safetyNoteEn: 'Read-only export.',
    safetyNoteKm: 'ត្រឹមតែអាន និងនាំចេញរបាយការណ៍។',
    keywords: 'software inventory csv export programs audit',
    winCmd:
      'Get-ItemProperty HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\* | Select-Object DisplayName,DisplayVersion,Publisher | Where-Object DisplayName | Export-Csv "$env:USERPROFILE\\Desktop\\Installed_Software.csv" -NoTypeInformation',
  },

  // ── Hardware, Assets & Slow PC (37–39) ──────────────────────────────
  {
    id: 'slow-pc-hogs',
    num: 37,
    category: 'hardware',
    permission: 'SAFE',
    titleEn: 'Find Top CPU & RAM Hog Processes',
    titleKm: 'រកមើលកម្មវិធីស៊ី RAM & CPU ខ្ពស់ (Slow PC)',
    summaryEn: 'Lists the top 15 memory/CPU-consuming processes to immediately pinpoint lag.',
    summaryKm: 'បង្ហាញកម្មវិធី 15 ដែលស៊ី RAM និង CPU ច្រើនបំផុត។',
    safetyNoteEn: 'Read-only live process snapshot.',
    safetyNoteKm: 'ត្រឹមតែពិនិត្យប៉ុណ្ណោះ។',
    keywords: 'slow pc ram cpu hog process lag task manager',
    winCmd:
      'Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 15 Name,Id,@{N="RAM_MB";E={[math]::Round($_.WorkingSet64/1MB,1)}},CPU | Format-Table -AutoSize',
    linuxCmd: 'ps aux --sort=-%mem | head -n 16',
    macCmd: 'ps aux -m | head -n 16',
  },
  {
    id: 'asset-bios-license',
    num: 38,
    category: 'hardware',
    permission: 'ADMIN',
    titleEn: 'Read Serial, BIOS, BitLocker & Windows Key',
    titleKm: 'ពិនិត្យ Serial, BIOS, BitLocker & OS License',
    summaryEn: 'Retrieves hardware serial number, BIOS version, BitLocker protection, and OEM key.',
    summaryKm: 'មើលលេខ Serial, BIOS, ស្ថានភាព BitLocker និង License Key ដើមរបស់ម៉ាស៊ីន។',
    safetyNoteEn: 'Read-only hardware & license check for IT asset records.',
    safetyNoteKm: 'ត្រឹមតែអានព័ត៌មានសម្រាប់កំណត់ត្រា IT។',
    keywords: 'serial bios bitlocker license key asset oem windows',
    winCmd:
      'Get-CimInstance Win32_BIOS | Select-Object SerialNumber,SMBIOSBIOSVersion; (Get-CimInstance SoftwareLicensingService).OA3xOriginalProductKey; manage-bde -status C:',
  },
  {
    id: 'domain-entra-status',
    num: 39,
    category: 'hardware',
    permission: 'SAFE',
    titleEn: 'Check Domain / Entra ID Join Status',
    titleKm: 'ពិនិត្យស្ថានភាព Domain & Entra ID (Azure AD)',
    summaryEn: 'Verifies workstation AD domain join, Azure AD / Entra ID registration, and SSO health.',
    summaryKm: 'ពិនិត្យម៉ាស៊ីនភ្ជាប់ Domain ឬ Entra ID / Azure AD និងស្ថានភាព SSO។',
    safetyNoteEn: 'Read-only identity diagnostic.',
    safetyNoteKm: 'ត្រឹមតែពិនិត្យព័ត៌មានប៉ុណ្ណោះ។',
    keywords: 'domain entra azure ad dsregcmd join sso workplace',
    winCmd: 'dsregcmd /status | Select-String "AzureAdJoined|DomainJoined|EnterpriseJoined|DeviceAuthStatus"',
  },

  // ── Cyber & Anti-Hack Hardening (40–43) ─────────────────────────────
  {
    id: 'defender-pua',
    num: 40,
    category: 'security',
    permission: 'CYBER',
    titleEn: 'Enable Defender PUA Block & Real-Time Shield',
    titleKm: 'បើក Defender PUA Block (ទប់ស្កាត់កម្មវិធីបង្កប់)',
    summaryEn: 'Activates Potentially Unwanted Application blocking in Microsoft Defender.',
    summaryKm: 'បើកការការពារ PUA ដើម្បីទប់ស្កាត់ Adware, Coin-miners និង Bundled Installers។',
    safetyNoteEn: 'Safe built-in Microsoft Defender hardening.',
    safetyNoteKm: 'ការការពារដើមរបស់ Microsoft Defender។',
    keywords: 'defender pua block anti-hack adware security shield',
    winCmd: 'Set-MpPreference -PUAProtection Enabled -DisableRealtimeMonitoring $false',
  },
  {
    id: 'show-ext-disable-autorun',
    num: 41,
    category: 'security',
    permission: 'CYBER',
    titleEn: 'Show File Extensions & Disable USB AutoRun',
    titleKm: 'បង្ហាញកន្ទុយ .exe & បិទ USB AutoRun',
    summaryEn: 'Reveals deceptive .pdf.exe double extensions and blocks USB AutoRun malware.',
    summaryKm: 'បង្ហាញកន្ទុយឯកសារពិត (.pdf.exe) និងបិទមេរោគឆ្លងតាម USB AutoRun។',
    safetyNoteEn: 'Restarts Explorer to apply extension visibility immediately.',
    safetyNoteKm: 'បង្ហាញកន្ទុយឯកសារភ្លាមៗដោយសុវត្ថិភាព។',
    keywords: 'extension .pdf.exe autorun usb anti-hack cyber',
    winCmd:
      'Set-ItemProperty -Path "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced" -Name "HideFileExt" -Value 0; Set-ItemProperty -Path "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies\\Explorer" -Name "NoDriveTypeAutoRun" -Value 255 -ErrorAction SilentlyContinue',
  },
  {
    id: 'block-remote-registry',
    num: 42,
    category: 'security',
    permission: 'CYBER',
    titleEn: 'Disable Remote Registry Service',
    titleKm: 'បិទ Remote Registry (ការពារកែ Registry ពីចម្ងាយ)',
    summaryEn: 'Stops and disables RemoteRegistry to prevent lateral-movement tampering.',
    summaryKm: 'បិទសេវាកម្ម RemoteRegistry ដើម្បីការពារ Hacker លួចកែប្រែពីចម្ងាយ។',
    safetyNoteEn: 'Recommended CIS benchmark hardening for endpoints.',
    safetyNoteKm: 'ណែនាំតាមស្តង់ដារ CIS Benchmark។',
    keywords: 'remote registry lateral movement anti-hack harden',
    winCmd: 'Stop-Service RemoteRegistry -Force -ErrorAction SilentlyContinue; Set-Service RemoteRegistry -StartupType Disabled',
  },
  {
    id: 'clear-clipboard-c2',
    num: 43,
    category: 'security',
    permission: 'CYBER',
    titleEn: 'Clear Clipboard Passwords & Audit Outbound C2',
    titleKm: 'លុប Password ក្នុង Clipboard & ពិនិត្យ Outbound C2',
    summaryEn: 'Wipes copied secrets from clipboard and lists active external TCP connections with owning PIDs.',
    summaryKm: 'លុបពាក្យសម្ងាត់ចេញពី Clipboard និងត្រួតពិនិត្យតំណភ្ជាប់ TCP ចេញក្រៅ (C2 Radar)។',
    safetyNoteEn: 'Does not kill processes; lists owning executable for review.',
    safetyNoteKm: 'មិនបិទកម្មវិធីភ្លាមៗទេ គ្រាន់តែបង្ហាញឱ្យត្រួតពិនិត្យ។',
    keywords: 'clipboard password clear outbound c2 radar tcp infostealer hack',
    winCmd:
      'Set-Clipboard -Value $null; Get-NetTCPConnection -State Established | Where-Object { $_.RemoteAddress -notmatch "^(127\\.|10\\.|192\\.168\\.|172\\.(1[6-9]|2[0-9]|3[0-1])\\.)" } | Select-Object RemoteAddress,RemotePort,OwningProcess,@{N="Process";E={(Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).Name}} | Format-Table -AutoSize',
    linuxCmd: 'ss -tunp state established',
    macCmd: 'lsof -iTCP -sTCP:ESTABLISHED -n -P',
  },
];

export const BSOD_STOP_CODES: BsodStopCode[] = [
  {
    code: 'CRITICAL_PROCESS_DIED',
    hex: '0x000000EF',
    severity: 'critical',
    causeEn: 'Core Windows process (csrss/wininit) terminated due to corrupt OS files or failing drive.',
    causeKm: 'ដំណើរការស្នូល Windows បានបិទភ្លាមៗ ដោយសារឯកសារប្រព័ន្ធខូច ឬ SSD/HDD មានបញ្ហា។',
    fixEn: 'Boot Safe Mode → run DISM RestoreHealth & SFC /scannow → check SMART disk health.',
    fixKm: 'ចូល Safe Mode → រត់ DISM & SFC /scannow → ពិនិត្យសុខភាព SSD/HDD។',
    command: 'DISM /Online /Cleanup-Image /RestoreHealth && sfc /scannow',
  },
  {
    code: 'MEMORY_MANAGEMENT',
    hex: '0x0000001A',
    severity: 'high',
    causeEn: 'Bad RAM stick, unstable XMP overclock, or corrupt pagefile.',
    causeKm: 'RAM ខូច, XMP Overclock មិនស្ថិតស្ថេរ ឬ Pagefile ខូច។',
    fixEn: 'Disable XMP in BIOS, run Windows Memory Diagnostic (mdsched.exe) or MemTest86.',
    fixKm: 'បិទ XMP ក្នុង BIOS រួចតេស្ត RAM តាម mdsched.exe។',
    command: 'mdsched.exe',
  },
  {
    code: 'IRQL_NOT_LESS_OR_EQUAL',
    hex: '0x0000000A',
    severity: 'high',
    causeEn: 'Buggy kernel-mode driver (GPU, Wi-Fi, antivirus) accessing invalid memory.',
    causeKm: 'Driver (GPU, Wi-Fi ឬ Antivirus) មានបញ្ហាប៉ះពាល់ Memory។',
    fixEn: 'Update/roll back latest driver via Device Manager; check Event Viewer.',
    fixKm: 'Update ឬ Roll back Driver ថ្មីៗបំផុត ហើយពិនិត្យ Event Viewer។',
    command: 'Get-WinEvent -LogName System -MaxEvents 25 | Where-Object {$_.LevelDisplayName -eq "Error"}',
  },
  {
    code: 'INACCESSIBLE_BOOT_DEVICE',
    hex: '0x0000007B',
    severity: 'critical',
    causeEn: 'BIOS switched AHCI/RAID/VMD mode, corrupt bootloader, or missing NVMe driver.',
    causeKm: 'BIOS ប្ដូរ AHCI/RAID/VMD mode, Bootloader ខូច ឬខ្វះ NVMe Driver។',
    fixEn: 'Check SATA/VMD controller mode in BIOS; rebuild BCD from WinRE if unchanged.',
    fixKm: 'ពិនិត្យ AHCI/VMD ក្នុង BIOS; បើនៅតែខូច សូម Rebuild BCD ពី WinRE។',
    command: 'bcdedit /enum',
  },
  {
    code: 'PAGE_FAULT_IN_NONPAGED_AREA',
    hex: '0x00000050',
    severity: 'high',
    causeEn: 'Faulty third-party driver, failing RAM, or NTFS file system corruption.',
    causeKm: 'Driver ភាគីទីបីខូច, RAM មានបញ្ហា ឬ NTFS File System ខូច។',
    fixEn: 'Run chkdsk /scan, SFC /scannow, and test RAM sticks individually.',
    fixKm: 'រត់ chkdsk /scan, SFC /scannow និងតេស្ត RAM។',
    command: 'chkdsk C: /scan && sfc /scannow',
  },
  {
    code: 'VIDEO_TDR_FAILURE',
    hex: '0x00000116',
    severity: 'medium',
    causeEn: 'Graphics driver stopped responding (timeout detection & recovery failed).',
    causeKm: 'Driver កាតអេក្រង់ (GPU) គាំងមិនឆ្លើយតប។',
    fixEn: 'Perform clean GPU driver reinstall (NVIDIA/AMD/Intel) and verify cooling fans.',
    fixKm: 'ដំឡើង GPU Driver ឡើងវិញឱ្យស្អាត និងពិនិត្យសីតុណ្ហភាព GPU។',
    command: 'Get-PnpDevice -Class Display | Format-Table FriendlyName,Status,InstanceId',
  },
  {
    code: 'DRIVER_POWER_STATE_FAILURE',
    hex: '0x0000009F',
    severity: 'medium',
    causeEn: 'Device driver stuck during sleep/wake power transition.',
    causeKm: 'Driver ជាប់គាំងពេល Sleep / Wake ពីរបៀបសន្សំភ្លើង។',
    fixEn: 'Run powercfg -energy, update chipset/Wi-Fi drivers, disable Fast Startup.',
    fixKm: 'រត់ powercfg /energy និង Update Chipset / Wi-Fi Driver។',
    command: 'powercfg /lastwake && powercfg /requests',
  },
];

export const WINDOWS_CONSOLES: WindowsConsoleItem[] = [
  { cmd: 'compmgmt.msc', titleEn: 'Computer Management', titleKm: 'គ្រប់គ្រងកុំព្យូទ័រ', purposeEn: 'Disks, Event Viewer, Users & Services', purposeKm: 'Disk, Event Viewer, Users & Services' },
  { cmd: 'services.msc', titleEn: 'Services Console', titleKm: 'សេវាកម្ម Windows', purposeEn: 'Start/stop Spooler, Audio, WSearch, VPN', purposeKm: 'បើក/បិទ Spooler, Audio, WSearch, VPN' },
  { cmd: 'eventvwr.msc', titleEn: 'Event Viewer', titleKm: 'កំណត់ហេតុប្រព័ន្ធ', purposeEn: 'Inspect crashes, BSOD, login audits', purposeKm: 'ពិនិត្យ Crash, BSOD និងការចូលប្រើ' },
  { cmd: 'devmgmt.msc', titleEn: 'Device Manager', titleKm: 'គ្រប់គ្រង Hardware', purposeEn: 'Drivers, USB, GPU, Network adapters', purposeKm: 'Driver, USB, GPU និង Network Card' },
  { cmd: 'wf.msc', titleEn: 'Windows Firewall', titleKm: 'ជញ្ជាំងភ្លើង Firewall', purposeEn: 'Inbound/outbound port & LAN rules', purposeKm: 'ច្បាប់ Port ចូល/ចេញ និង LAN Sharing' },
  { cmd: 'diskmgmt.msc', titleEn: 'Disk Management', titleKm: 'គ្រប់គ្រងថាស', purposeEn: 'Partitions, drive letters, NTFS format', purposeKm: 'Partition, អក្សរ Drive និង NTFS' },
  { cmd: 'secpol.msc', titleEn: 'Local Security Policy', titleKm: 'គោលការណ៍សុវត្ថិភាព', purposeEn: 'Password policies & audit logs (Pro)', purposeKm: 'គោលការណ៍ពាក្យសម្ងាត់ (Pro/Ent)' },
  { cmd: 'lusrmgr.msc', titleEn: 'Local Users & Groups', titleKm: 'អ្នកប្រើ & ក្រុម', purposeEn: 'Manage local Administrators group', purposeKm: 'គ្រប់គ្រងគណនី Administrators ក្នុងម៉ាស៊ីន' },
];

export const RJ45_PINOUTS: Rj45Pin[] = [
  { pin: 1, t568bColor: 'White/Orange', t568bHex: '#f97316', t568bStripe: true, t568aColor: 'White/Green', t568aHex: '#22c55e', t568aStripe: true, signal: 'TX+' },
  { pin: 2, t568bColor: 'Orange', t568bHex: '#f97316', t568aColor: 'Green', t568aHex: '#22c55e', signal: 'TX-' },
  { pin: 3, t568bColor: 'White/Green', t568bHex: '#22c55e', t568bStripe: true, t568aColor: 'White/Orange', t568aHex: '#f97316', t568aStripe: true, signal: 'RX+' },
  { pin: 4, t568bColor: 'Blue', t568bHex: '#3b82f6', t568aColor: 'Blue', t568aHex: '#3b82f6', signal: 'PoE+' },
  { pin: 5, t568bColor: 'White/Blue', t568bHex: '#3b82f6', t568bStripe: true, t568aColor: 'White/Blue', t568aHex: '#3b82f6', t568aStripe: true, signal: 'PoE+' },
  { pin: 6, t568bColor: 'Green', t568bHex: '#22c55e', t568aColor: 'Orange', t568aHex: '#f97316', signal: 'RX-' },
  { pin: 7, t568bColor: 'White/Brown', t568bHex: '#92400e', t568bStripe: true, t568aColor: 'White/Brown', t568aHex: '#92400e', t568aStripe: true, signal: 'PoE-' },
  { pin: 8, t568bColor: 'Brown', t568bHex: '#92400e', t568aColor: 'Brown', t568aHex: '#92400e', signal: 'PoE-' },
];

export const OSI_LAYERS: OsiLayerItem[] = [
  { layer: 7, name: 'Application', pdu: 'Data', protocols: 'HTTP/S, DNS, SSH, SMTP, RTSP', hardware: 'WAF, Proxy', troubleshootEn: 'Check URL, TLS cert, DNS record, API status.', troubleshootKm: 'ពិនិត្យ URL, វិញ្ញាបនបត្រ TLS, DNS និង API។' },
  { layer: 6, name: 'Presentation', pdu: 'Data', protocols: 'TLS/SSL, AES, JPEG, H.265', hardware: 'TLS Offloader', troubleshootEn: 'Verify cipher suite, encoding, certificate expiry.', troubleshootKm: 'ពិនិត្យ Cipher, ការបំលែងទិន្នន័យ និងថ្ងៃផុតកំណត់ TLS។' },
  { layer: 5, name: 'Session', pdu: 'Data', protocols: 'NetBIOS, SMB, RPC, SIP', hardware: 'Session Gateway', troubleshootEn: 'Reset stuck SMB (net use) or RPC auth errors.', troubleshootKm: 'សម្អាត SMB ជាប់គាំង ឬកំហុស RPC Auth។' },
  { layer: 4, name: 'Transport', pdu: 'Segment / Datagram', protocols: 'TCP, UDP', hardware: 'Firewall, Load Balancer', troubleshootEn: 'Check open ports (Test-NetConnection), firewall rules.', troubleshootKm: 'ពិនិត្យ Port កំពុងបើក និងច្បាប់ Firewall។' },
  { layer: 3, name: 'Network', pdu: 'Packet', protocols: 'IPv4, IPv6, ICMP, IPSec', hardware: 'Router, L3 Switch', troubleshootEn: 'Verify IP/Subnet mask, gateway, ping, traceroute.', troubleshootKm: 'ពិនិត្យ IP/Subnet, Gateway, Ping និង Traceroute។' },
  { layer: 2, name: 'Data Link', pdu: 'Frame', protocols: 'Ethernet, Wi-Fi 802.11, ARP, VLAN', hardware: 'Switch, AP, NIC', troubleshootEn: 'Check MAC table, VLAN tag, ARP cache, duplex.', troubleshootKm: 'ពិនិត្យ MAC, VLAN, ARP និង Link Duplex។' },
  { layer: 1, name: 'Physical', pdu: 'Bit', protocols: 'Cat6, Fiber, PoE 802.3af/at/bt', hardware: 'Cable, RJ45, SFP', troubleshootEn: 'Check T568B crimp, cable tester, link LED, PoE power.', troubleshootKm: 'ពិនិត្យខ្សែ T568B, ឧបករណ៍តេស្តខ្សែ, ភ្លើង LED និង PoE។' },
];

export const ESSENTIAL_PORTS: EssentialPortItem[] = [
  { port: '22', proto: 'TCP', service: 'SSH / SFTP', noteEn: 'Encrypted Linux/router remote shell', noteKm: 'ភ្ជាប់ Linux/Router ដោយសុវត្ថិភាព' },
  { port: '53', proto: 'UDP/TCP', service: 'DNS', noteEn: 'Domain name resolution', noteKm: 'បំលែងឈ្មោះ Domain ទៅ IP' },
  { port: '80 / 443', proto: 'TCP', service: 'HTTP / HTTPS', noteEn: 'Web apps & camera admin panels', noteKm: 'វេបសាយ និងផ្ទាំងកាមេរ៉ា' },
  { port: '445', proto: 'TCP', service: 'SMB', noteEn: 'Windows file & printer sharing (LAN only)', noteKm: 'ចែករំលែកឯកសារ/ម៉ាស៊ីនព្រីន (LAN)' },
  { port: '554', proto: 'TCP/UDP', service: 'RTSP', noteEn: 'IP camera live video stream', noteKm: 'ស្ទ្រីមវីដេអូផ្ទាល់ពីកាមេរ៉ា IP' },
  { port: '3389', proto: 'TCP/UDP', service: 'RDP', noteEn: 'Windows Remote Desktop (VPN only)', noteKm: 'Remote Desktop (គួរប្រើតាម VPN)' },
  { port: '3702', proto: 'UDP', service: 'ONVIF WS-Discovery', noteEn: 'Auto-discover IP cameras on LAN', noteKm: 'ស្វែងរកកាមេរ៉ា IP លើ LAN' },
  { port: '8000', proto: 'TCP', service: 'Hikvision SDK', noteEn: 'Hikvision NVR/iVMS control port', noteKm: 'ច្រកគ្រប់គ្រង Hikvision NVR' },
  { port: '37777', proto: 'TCP', service: 'Dahua TCP', noteEn: 'Dahua NVR/SmartPSS control port', noteKm: 'ច្រកគ្រប់គ្រង Dahua NVR' },
];

export const CCTV_DISCOVERY_PORTS: CctvPortItem[] = [
  { port: '554', vendor: 'Universal', protocol: 'RTSP', purposeEn: 'Live H.264/H.265 video stream', purposeKm: 'ចាក់វីដេអូផ្ទាល់ H.264/H.265' },
  { port: '8000', vendor: 'Hikvision / Ezviz', protocol: 'TCP SDK', purposeEn: 'NVR management & iVMS playback', purposeKm: 'គ្រប់គ្រង NVR និងមើលវីដេអូឡើងវិញ' },
  { port: '37777', vendor: 'Dahua / IMOU', protocol: 'TCP SDK', purposeEn: 'SmartPSS / DMSS control port', purposeKm: 'គ្រប់គ្រង SmartPSS / DMSS' },
  { port: '3702', vendor: 'ONVIF', protocol: 'UDP Multicast', purposeEn: 'WS-Discovery auto camera search', purposeKm: 'ស្វែងរកកាមេរ៉ាស្វ័យប្រវត្តិលើ LAN' },
  { port: '8899', vendor: 'ONVIF / Uniview', protocol: 'TCP/HTTP', purposeEn: 'ONVIF device service endpoint', purposeKm: 'ចំណុចភ្ជាប់សេវាកម្ម ONVIF' },
  { port: '9000', vendor: 'Reolink', protocol: 'TCP', purposeEn: 'Reolink proprietary media/control', purposeKm: 'ច្រកគ្រប់គ្រងកាមេរ៉ា Reolink' },
  { port: '2020', vendor: 'TP-Link Tapo', protocol: 'TCP', purposeEn: 'Tapo local ONVIF service port', purposeKm: 'ច្រក ONVIF សម្រាប់ Tapo' },
];

export const MAC_OUI_DATABASE: MacOuiVendor[] = [
  { prefix: '44:47:CC', vendor: 'Hikvision Digital', category: 'CCTV' },
  { prefix: 'BC:AD:28', vendor: 'Hikvision Digital', category: 'CCTV' },
  { prefix: 'C0:56:E3', vendor: 'Hikvision Digital', category: 'CCTV' },
  { prefix: '28:57:BE', vendor: 'Hikvision Digital', category: 'CCTV' },
  { prefix: '18:68:CB', vendor: 'Hikvision Digital', category: 'CCTV' },
  { prefix: 'A0:BD:1D', vendor: 'Dahua Technology', category: 'CCTV' },
  { prefix: '3C:EF:8C', vendor: 'Dahua Technology', category: 'CCTV' },
  { prefix: 'E0:50:8B', vendor: 'Dahua Technology', category: 'CCTV' },
  { prefix: '90:02:A9', vendor: 'Dahua Technology', category: 'CCTV' },
  { prefix: '48:EA:63', vendor: 'Zhejiang Uniview (UNV)', category: 'CCTV' },
  { prefix: 'C4:79:05', vendor: 'Zhejiang Uniview (UNV)', category: 'CCTV' },
  { prefix: 'AC:CC:8E', vendor: 'Axis Communications', category: 'CCTV' },
  { prefix: 'B8:A4:4F', vendor: 'Axis Communications', category: 'CCTV' },
  { prefix: 'EC:71:DB', vendor: 'Reolink Innovation', category: 'CCTV' },
  { prefix: '50:C7:BF', vendor: 'TP-Link / Tapo', category: 'CCTV' },
  { prefix: 'AC:84:C6', vendor: 'TP-Link / Tapo', category: 'CCTV' },
  { prefix: '00:09:18', vendor: 'Hanwha Vision (Samsung Techwin)', category: 'CCTV' },
  { prefix: '78:8A:20', vendor: 'Ubiquiti UniFi', category: 'Network' },
  { prefix: 'FC:EC:DA', vendor: 'Ubiquiti UniFi', category: 'Network' },
  { prefix: 'D4:CA:6D', vendor: 'MikroTik RouterBOARD', category: 'Network' },
  { prefix: '64:D1:54', vendor: 'MikroTik RouterBOARD', category: 'Network' },
  { prefix: '00:1A:A1', vendor: 'Cisco Systems', category: 'Network' },
  { prefix: 'A4:83:E7', vendor: 'Apple Inc.', category: 'Endpoint' },
  { prefix: '3C:22:FB', vendor: 'Apple Inc.', category: 'Endpoint' },
  { prefix: 'DC:A6:32', vendor: 'Raspberry Pi Foundation', category: 'Endpoint' },
  { prefix: 'E4:5F:01', vendor: 'Raspberry Pi Foundation', category: 'Endpoint' },
];

export const ITS_EFFECTIVENESS_REVIEWS: EffectivenessReview[] = [
  {
    id: 'repairs-43',
    moduleEn: '43 Quick Repairs + Search + Report',
    moduleKm: 'ជួសជុលរហ័ស 43 មុខងារ + ស្វែងរក + របាយការណ៍',
    executionMode: 'script',
    privilegeEn: 'SAFE to ADMIN',
    privilegeKm: 'SAFE ដល់ ADMIN',
    effectivenessScore: 5,
    strengthEn: 'Real OS commands with Zero-Data-Loss guards (keeps Layout.ini, .OST/.PST, logins). Exports clean HTML reports & ticket summaries.',
    strengthKm: 'ប្រើពាក្យបញ្ជាពិត Zero-Data-Loss (រក្សា Layout.ini, .OST/.PST, Login) និងនាំចេញ HTML Report/Ticket បានពិតៗ។',
    limitationEn: 'Browsers cannot run local PowerShell silently — copy & paste into elevated terminal.',
    limitationKm: 'Web Browser មិនអាចរត់ PowerShell ក្នុងម៉ាស៊ីនដោយស្ងាត់ទេ — ត្រូវ Copy រត់ក្នុង Terminal Admin។',
  },
  {
    id: 'desktop-bsod',
    moduleEn: 'Desktop Support, Wi-Fi Keys & BSOD',
    moduleKm: 'Desktop Support, Wi-Fi & ដោះស្រាយ BSOD',
    executionMode: 'hybrid',
    privilegeEn: 'SAFE to ADMIN',
    privilegeKm: 'SAFE ដល់ ADMIN',
    effectivenessScore: 5,
    strengthEn: 'Instant interactive BSOD Stop Code lookup plus real commands for Wi-Fi keys, CPU/RAM hogs, BitLocker, and Entra ID.',
    strengthKm: 'ស្វែងរកមូលហេតុ BSOD ភ្លាមៗ និងមានពាក្យបញ្ជាពិតមើល Wi-Fi Key, CPU/RAM, BitLocker និង Entra ID។',
    limitationEn: 'Revealing saved Wi-Fi keys & OEM license keys requires local administrator rights.',
    limitationKm: 'ការមើល Wi-Fi Key និង Windows License ទាមទារសិទ្ធិ Admin លើម៉ាស៊ីន។',
  },
  {
    id: 'anti-hack',
    moduleEn: 'Anti-Hack File Verifier & Shield',
    moduleKm: 'Anti-Hack ពិនិត្យឯកសារ & Hardening',
    executionMode: 'hybrid',
    privilegeEn: 'Browser + CYBER',
    privilegeKm: 'Browser + CYBER',
    effectivenessScore: 4,
    strengthEn: 'Computes real SHA-256 hashes inside the browser via Web Crypto API and flags deceptive .pdf.exe / RTL traps without uploading files.',
    strengthKm: 'គណនា SHA-256 ផ្ទាល់ក្នុង Browser ដោយមិន Upload ឯកសារ និងរកឃើញកន្ទុយ .pdf.exe ក្លែងក្លាយភ្លាមៗ។',
    limitationEn: 'Cannot replace full kernel-level EDR/antivirus scanning; pair with Microsoft Defender.',
    limitationKm: 'មិនអាចជំនួស Antivirus/EDR កម្រិត Kernel ទាំងស្រុងបានទេ គួរប្រើរួមជាមួយ Defender។',
  },
  {
    id: 'net-calc',
    moduleEn: 'IPv4 Subnet, T568B & OSI Reference',
    moduleKm: 'គណនា IPv4 Subnet, T568B & OSI',
    executionMode: 'browser',
    privilegeEn: '100% Native',
    privilegeKm: '100% ក្នុង Browser',
    effectivenessScore: 5,
    strengthEn: 'Exact real-time bitwise subnetting, binary masks, visual RJ45 pinouts, and live DNS-over-HTTPS queries — zero install needed.',
    strengthKm: 'គណនា Subnet/Binary ពិត 100%, រូបខ្សែ RJ45 T568B/A និងតេស្ត DNS ផ្ទាល់ដោយមិនបាច់ដំឡើងអ្វីឡើយ។',
    limitationEn: 'LAN /24 ICMP ping sweep requires the exported local PowerShell/Bash script.',
    limitationKm: 'ការស្កេន LAN /24 ត្រូវការរត់ Script PowerShell/Bash ក្នុងបណ្តាញផ្ទាល់។',
  },
  {
    id: 'cctv-suite',
    moduleEn: 'CCTV RTSP, HDD Storage & PoE Suite',
    moduleKm: 'ឧបករណ៍ CCTV RTSP, HDD & PoE',
    executionMode: 'browser',
    privilegeEn: '100% Native',
    privilegeKm: '100% ក្នុង Browser',
    effectivenessScore: 5,
    strengthEn: 'Production-accurate RTSP URLs, storage TB estimates, PoE wattage safety warnings, and MAC OUI vendor lookup for field engineers.',
    strengthKm: 'បង្កើត RTSP URL ត្រូវតាមម៉ាក, គណនា HDD (TB), PoE (W) និងស្វែងរកម៉ាកតាម MAC បានយ៉ាងត្រឹមត្រូវ។',
    limitationEn: 'Direct RTSP OPTIONS TCP socket probe requires VLC/FFmpeg or local script (browser blocks raw TCP).',
    limitationKm: 'ការតេស្ត RTSP OPTIONS ផ្ទាល់ត្រូវការ VLC/FFmpeg ឬ Script ក្នុងម៉ាស៊ីន។',
  },
];

export const ITS_FIELD_PLAYBOOKS: FieldPlaybook[] = [
  {
    id: 'pb-desktop',
    roleEn: 'Desktop & IT Support Technician',
    roleKm: 'អ្នកបច្ចេកទេស Desktop & IT Support',
    stepsEn: [
      'Open 43 Quick Repairs → filter SAFE and run Temp + DNS + Browser Cache (Zero-Data-Loss).',
      'Slow PC? Run Find Top CPU & RAM Hog Processes, then clear Teams/Outlook RoamCache if needed.',
      'Printer 0x0000011b / 0x00000709? Apply the matching RPC fix and clear stuck Print Spooler.',
      'Check BSOD Stop Code tab for instant cause & copy Ticket Summary or export HTML Report.',
    ],
    stepsKm: [
      'ចូល 43 Quick Repairs → ជ្រើស SAFE រត់សម្អាត Temp + DNS + Browser Cache (Zero-Data-Loss)។',
      'ម៉ាស៊ីនយឺត? ពិនិត្យ Top CPU & RAM Processes រួចសម្អាត Teams/Outlook RoamCache។',
      'ម៉ាស៊ីនព្រីន Error 0x0000011b / 0x00000709? ប្រើ Fix RPC និងសម្អាត Print Spooler។',
      'ពិនិត្យ BSOD Stop Code រួចចម្លង Ticket ឬទាញយក HTML Report។',
    ],
  },
  {
    id: 'pb-network-cctv',
    roleEn: 'Network Admin & CCTV Specialist',
    roleKm: 'អ្នកគ្រប់គ្រង Network & ជាង CCTV',
    stepsEn: [
      'Use IPv4 Subnet Calculator to plan /24 or /26 VLANs and verify RJ45 T568B wire order.',
      'Test domain resolution via live DNS-over-HTTPS, then copy LAN /24 script for local camera sweep.',
      'Look up camera MAC OUI prefix to identify Hikvision, Dahua, Uniview, Tapo, or Reolink hardware.',
      'Generate RTSP URL + VLC/FFmpeg probe, size NVR HDD (TB), and verify PoE switch wattage headroom.',
    ],
    stepsKm: [
      'ប្រើ IPv4 Subnet Calculator រៀបចំ VLAN /24 ឬ /26 និងផ្ទៀងផ្ទាត់ពណ៌ខ្សែ RJ45 T568B។',
      'តេស្ត DNS ផ្ទាល់ រួចចម្លង Script LAN /24 ស្កេនកាមេរ៉ាក្នុងបណ្តាញផ្ទាល់។',
      'បញ្ចូល MAC Address ដើម្បីស្គាល់ម៉ាក Hikvision, Dahua, Uniview, Tapo ឬ Reolink។',
      'បង្កើត RTSP URL + VLC/FFmpeg, គណនា HDD (TB) និងពិនិត្យថាមពល PoE Switch (W)។',
    ],
  },
];
