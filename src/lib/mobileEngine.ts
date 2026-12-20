import { escapeCsvCell } from './incidentResponse';
import type { Language, Severity } from './types';

export type MobileOsFamily = 'ios' | 'android' | 'other';

export interface MobileDeviceProfile {
  id: string;
  name: string;
  model: string;
  osFamily: MobileOsFamily;
  osVersion: string;
  latestOsVersion: string;
  patchLagDays: number;
  authorized: boolean;
  rootedOrJailbroken: boolean;
  developerModeEnabled: boolean;
  unknownProfilesCount: number;
  batteryHealthPct: number;
  batteryCycles: number;
  storageUsedGb: number;
  storageTotalGb: number;
  backgroundDrainScore: number; // 0-100 higher = worse drain
  lastCheckedAt: string;
}

export interface MobilePermissionFinding {
  id: string;
  deviceId: string;
  osFamily: MobileOsFamily;
  risk: Exclude<Severity, 'info'>;
  kind: 'spyware' | 'permission' | 'profile' | 'stalkerware';
  appName: string;
  packageOrBundle: string;
  permission: string;
  summary: string;
  remediation: string;
  status: 'active' | 'revoked' | 'removed';
}

export interface MobileRepairStep {
  id: string;
  labelEn: string;
  labelKm: string;
  tipEn: string;
  tipKm: string;
}

export interface MobileRepairPlaybook {
  id: string;
  osFamily: MobileOsFamily;
  titleEn: string;
  titleKm: string;
  issueEn: string;
  issueKm: string;
  severity: 'safe' | 'caution';
  steps: MobileRepairStep[];
}

export interface SafeAdbCommand {
  id: string;
  category: 'Diagnostics' | 'Battery & Perf' | 'Security Audit' | 'Safe Cleanup';
  titleEn: string;
  titleKm: string;
  command: string;
  risk: 'read-only' | 'safe-fix';
  warningEn: string;
  warningKm: string;
}

export interface MobileHardeningItem {
  id: string;
  osFamily: MobileOsFamily;
  labelEn: string;
  labelKm: string;
  weight: number;
}

export interface MobileLinkRiskResult {
  score: number; // 0-100 higher = riskier
  verdict: 'safe' | 'caution' | 'high' | 'critical';
  urlsFound: string[];
  signals: Array<{ severity: Exclude<Severity, 'info'>; message: string }>;
  recommendation: string;
}

export interface MobileFileInspectionResult {
  fileName: string;
  sizeBytes: number;
  extension: string;
  entropy: number;
  extractedUrls: string[];
  riskIndicators: Array<{ severity: Exclude<Severity, 'info'>; label: string; detail: string }>;
  verdict: 'clean' | 'suspicious' | 'high-risk';
}

export const INITIAL_MOBILE_DEVICES: MobileDeviceProfile[] = [
  {
    id: 'mob-ios-01',
    name: 'iPhone 16 Pro (Executive)',
    model: 'iPhone17,1',
    osFamily: 'ios',
    osVersion: 'iOS 18.1',
    latestOsVersion: 'iOS 18.3.2',
    patchLagDays: 42,
    authorized: false,
    rootedOrJailbroken: false,
    developerModeEnabled: false,
    unknownProfilesCount: 1,
    batteryHealthPct: 91,
    batteryCycles: 214,
    storageUsedGb: 186,
    storageTotalGb: 256,
    backgroundDrainScore: 34,
    lastCheckedAt: '2026-12-20T06:40:00Z',
  },
  {
    id: 'mob-and-01',
    name: 'Pixel 9 Pro (Field Ops)',
    model: 'Google Pixel 9 Pro',
    osFamily: 'android',
    osVersion: 'Android 15 (Oct Patch)',
    latestOsVersion: 'Android 15 (Dec Patch)',
    patchLagDays: 58,
    authorized: false,
    rootedOrJailbroken: false,
    developerModeEnabled: true,
    unknownProfilesCount: 0,
    batteryHealthPct: 86,
    batteryCycles: 348,
    storageUsedGb: 98,
    storageTotalGb: 128,
    backgroundDrainScore: 68,
    lastCheckedAt: '2026-12-20T07:15:00Z',
  },
  {
    id: 'mob-oth-01',
    name: 'Mate 60 Pro (HarmonyOS)',
    model: 'HarmonyOS 4.2 Device',
    osFamily: 'other',
    osVersion: 'HarmonyOS 4.2.0.145',
    latestOsVersion: 'HarmonyOS 4.2.0.172',
    patchLagDays: 31,
    authorized: false,
    rootedOrJailbroken: false,
    developerModeEnabled: false,
    unknownProfilesCount: 1,
    batteryHealthPct: 89,
    batteryCycles: 192,
    storageUsedGb: 142,
    storageTotalGb: 512,
    backgroundDrainScore: 41,
    lastCheckedAt: '2026-12-20T08:05:00Z',
  },
];

export const INITIAL_MOBILE_FINDINGS: MobilePermissionFinding[] = [
  {
    id: 'MOB-F01',
    deviceId: 'mob-and-01',
    osFamily: 'android',
    risk: 'critical',
    kind: 'stalkerware',
    appName: 'BatteryBoost Service',
    packageOrBundle: 'com.sys.helper.batteryopt',
    permission: 'BIND_ACCESSIBILITY_SERVICE + READ_SMS',
    summary: 'Sideloaded app holds Accessibility Service control alongside SMS reading—common stalkerware/OTP interception pattern.',
    remediation: 'Disable Accessibility permission immediately, revoke SMS access, and remove the package.',
    status: 'active',
  },
  {
    id: 'MOB-F02',
    deviceId: 'mob-ios-01',
    osFamily: 'ios',
    risk: 'high',
    kind: 'profile',
    appName: 'Unknown MDM Config Profile',
    packageOrBundle: 'net.proxy-config.enterprise.mobileconfig',
    permission: 'Root Certificate Trust + Global HTTP Proxy',
    summary: 'Unverified configuration profile routes HTTPS traffic through an external proxy host.',
    remediation: 'Remove profile under Settings > General > VPN & Device Management and verify trusted root certificates.',
    status: 'active',
  },
  {
    id: 'MOB-F03',
    deviceId: 'mob-and-01',
    osFamily: 'android',
    risk: 'high',
    kind: 'permission',
    appName: 'QR Flash Scanner',
    packageOrBundle: 'com.quick.flashqr.free',
    permission: 'ACCESS_BACKGROUND_LOCATION + RECORD_AUDIO',
    summary: 'Utility app requests continuous background GPS and microphone access while screen is locked.',
    remediation: 'Switch permissions to "While using app" or remove microphone access completely.',
    status: 'active',
  },
  {
    id: 'MOB-F04',
    deviceId: 'mob-oth-01',
    osFamily: 'other',
    risk: 'medium',
    kind: 'permission',
    appName: 'QuickShare Bridge',
    packageOrBundle: 'org.bridge.quicktransfer',
    permission: 'INSTALL_UNKNOWN_PACKAGES',
    summary: 'Allowed to sideload external installers outside the verified app store.',
    remediation: 'Disable unknown app installation permission unless actively deploying signed enterprise packages.',
    status: 'active',
  },
  {
    id: 'MOB-F05',
    deviceId: 'mob-ios-01',
    osFamily: 'ios',
    risk: 'low',
    kind: 'permission',
    appName: 'Weather Glance',
    packageOrBundle: 'com.weather.glance.app',
    permission: 'Precise Location (Always)',
    summary: 'Location accuracy set to Precise Always instead of Approximate While Using.',
    remediation: 'Lower to Approximate location while using app to reduce tracking exposure and battery drain.',
    status: 'active',
  },
];

export const MOBILE_REPAIR_PLAYBOOKS: MobileRepairPlaybook[] = [
  {
    id: 'ios-dfu',
    osFamily: 'ios',
    titleEn: 'iOS Stuck Apple Logo & Recovery / DFU Repair',
    titleKm: 'ជួសជុល iPhone ជាប់ Logo Apple & Recovery / DFU',
    issueEn: 'Bootloop, frozen update, or unresponsive screen after iOS update',
    issueKm: 'ជាប់ Loop បើកមិនចេញ ឬគាំងអេក្រង់ក្រោយ Update iOS',
    severity: 'caution',
    steps: [
      {
        id: 'ios-dfu-1',
        labelEn: 'Force restart first (Volume Up, Volume Down, hold Side button)',
        labelKm: 'សាកល្បង Force Restart មុន (ចុច + លែង, - លែង, សង្កត់ប៊ូតុង Power)',
        tipEn: 'Clears hung springboard processes without erasing user data.',
        tipKm: 'ជួយដោះស្រាយការគាំងដោយមិនលុបទិន្នន័យឡើយ។',
      },
      {
        id: 'ios-dfu-2',
        labelEn: 'Connect via certified USB cable to Finder / Apple Devices',
        labelKm: 'ភ្ជាប់ខ្សែ USB សុទ្ធទៅកាន់ Finder ឬ Apple Devices',
        tipEn: 'Avoid loose hubs that interrupt firmware verification.',
        tipKm: 'ជៀសវាងប្រើ USB Hub ដែលអាចដាច់ការតភ្ជាប់។',
      },
      {
        id: 'ios-dfu-3',
        labelEn: 'Choose "Update" (not Restore) to reinstall iOS safely',
        labelKm: 'ជ្រើសរើស "Update" (កុំជ្រើស Restore) ដើម្បីរក្សាទិន្នន័យ',
        tipEn: 'Rewrites system files while preserving apps and photos.',
        tipKm: 'វាដំឡើងប្រព័ន្ធឡើងវិញដោយរក្សារូបថត និងកម្មវិធី។',
      },
      {
        id: 'ios-dfu-4',
        labelEn: 'Verify Apple ID / Find My status & confirm latest patch',
        labelKm: 'ផ្ទៀងផ្ទាត់ Apple ID និងបញ្ជាក់ជំនាន់ iOS ថ្មីបំផុត',
        tipEn: 'Keep backup encrypted before retrying any full restore.',
        tipKm: 'ត្រូវ Backup ទុកជាមុនជានិច្ចមុនធ្វើ Restore ពេញលេញ។',
      },
    ],
  },
  {
    id: 'ios-net',
    osFamily: 'ios',
    titleEn: 'iOS Cellular, Wi-Fi & Profile Cleanup',
    titleKm: 'ជួសជុលសេវា Wi-Fi, 4G/5G និងលុប Profile ចម្លែក',
    issueEn: 'Dropped calls, proxy interception warnings, or slow DNS',
    issueKm: 'ដាច់សេវា, ជាប់ Proxy ឬអ៊ីនធឺណិតយឺតខុសធម្មតា',
    severity: 'safe',
    steps: [
      {
        id: 'ios-net-1',
        labelEn: 'Remove untrusted profiles in VPN & Device Management',
        labelKm: 'លុប Profile មិនស្គាល់ប្រភពក្នុង VPN & Device Management',
        tipEn: 'Unknown MDM profiles can silently force custom DNS or proxies.',
        tipKm: 'Profile ចម្លែកអាចបង្វែរទិន្នន័យតាម Proxy ក្រៅ។',
      },
      {
        id: 'ios-net-2',
        labelEn: 'Toggle Airplane Mode for 20 seconds and disable unused VPNs',
        labelKm: 'បើក Airplane Mode 20 វិនាទី និងបិទ VPN ដែលមិនប្រើ',
        tipEn: 'Refreshes baseband carrier registration cleanly.',
        tipKm: 'ជួយ Reset ការចាប់សេវាទូរស័ព្ទឡើងវិញ។',
      },
      {
        id: 'ios-net-3',
        labelEn: 'Reset Network Settings if DNS or Wi-Fi drops persist',
        labelKm: 'Reset Network Settings បើបញ្ហា Wi-Fi នៅតែកើតមាន',
        tipEn: 'Clears stale Wi-Fi caches without deleting personal files.',
        tipKm: 'លុបតែការកំណត់ Wi-Fi ចាស់ៗដោយមិនប៉ះទិន្នន័យ។',
      },
    ],
  },
  {
    id: 'and-safe',
    osFamily: 'android',
    titleEn: 'Android Safe Mode Malware Removal & Cache Repair',
    titleKm: 'ចូល Android Safe Mode លុបមេរោគ & សម្អាត Cache',
    issueEn: 'Pop-up ads, severe overheating, or malicious app blocking uninstall',
    issueKm: 'លោតផ្ទាំងពាណិជ្ជកម្ម, ក្តៅម៉ាស៊ីន ឬកម្មវិធីមេរោគលុបមិនចេញ',
    severity: 'safe',
    steps: [
      {
        id: 'and-safe-1',
        labelEn: 'Boot into Safe Mode (long-press Restart / Power Off prompt)',
        labelKm: 'ចូល Safe Mode (ចុចសង្កត់លើ Restart / Power Off)',
        tipEn: 'Disables all third-party apps so spyware cannot lock Settings.',
        tipKm: 'បិទកម្មវិធីខាងក្រៅទាំងអស់ ងាយស្រួលលុបមេរោគ។',
      },
      {
        id: 'and-safe-2',
        labelEn: 'Revoke Device Admin & Accessibility rights for unknown apps',
        labelKm: 'ដកសិទ្ធិ Device Admin និង Accessibility ពីកម្មវិធីសង្ស័យ',
        tipEn: 'Required before Android allows uninstalling persistent malware.',
        tipKm: 'ត្រូវដកសិទ្ធិនេះសិនទើបអាចលុបកម្មវិធីមេរោគបាន។',
      },
      {
        id: 'and-safe-3',
        labelEn: 'Uninstall flagged APKs & reboot normally',
        labelKm: 'លុបកម្មវិធី APK គួរសង្ស័យ និង Restart ធម្មតា',
        tipEn: 'Check Chrome/Files downloads folder for leftover APK files.',
        tipKm: 'ពិនិត្យ Folder Downloads រកឯកសារ .apk ដែលនៅសេសសល់។',
      },
      {
        id: 'and-safe-4',
        labelEn: 'Run Google Play Protect scan & disable USB debugging',
        labelKm: 'ស្កេន Play Protect និងបិទ USB Debugging',
        tipEn: 'Closes remote ADB attack surface after cleanup.',
        tipKm: 'ជួយបិទច្រក ADB កុំឲ្យគេភ្ជាប់ដោយគ្មានការអនុញ្ញាត។',
      },
    ],
  },
  {
    id: 'and-boot',
    osFamily: 'android',
    titleEn: 'Android Recovery / Fastboot Bootloop Triage',
    titleKm: 'ដោះស្រាយ Android ជាប់ Bootloop (Recovery / Fastboot)',
    issueEn: 'Stuck on OEM splash screen or crashing after OTA update',
    issueKm: 'ជាប់លើ Logo ម៉ាស៊ីន ឬ Restart ឡើងវិញជាប់ៗ',
    severity: 'caution',
    steps: [
      {
        id: 'and-boot-1',
        labelEn: 'Hold Power + Volume Up/Down to enter stock Recovery Mode',
        labelKm: 'ចុច Power + Volume Up/Down ដើម្បីចូល Recovery Mode',
        tipEn: 'Key combo varies slightly by OEM (Pixel, Samsung, Xiaomi).',
        tipKm: 'ប៊ូតុងអាចខុសគ្នាបន្តិចតាមម៉ាកទូរស័ព្ទ។',
      },
      {
        id: 'and-boot-2',
        labelEn: 'Select "Wipe cache partition" (keeps personal files safe)',
        labelKm: 'ជ្រើស "Wipe cache partition" (មិនលុបទិន្នន័យឡើយ)',
        tipEn: 'Resolves corrupted OTA cache mismatches cleanly.',
        tipKm: 'ជួយសម្អាត Cache Update ដែលខូច។',
      },
      {
        id: 'and-boot-3',
        labelEn: 'Verify bootloader lock state before flashing stock OTA',
        labelKm: 'ពិនិត្យស្ថានភាព Bootloader Lock មុន Flash Firmware',
        tipEn: 'Never flash unsigned third-party images onto primary devices.',
        tipKm: 'កុំប្រើ Firmware មិនផ្លូវការលើទូរស័ព្ទប្រើប្រាស់ផ្ទាល់ខ្លួន។',
      },
    ],
  },
  {
    id: 'oth-erec',
    osFamily: 'other',
    titleEn: 'HarmonyOS eRecovery & Custom ROM Integrity Check',
    titleKm: 'ជួសជុល HarmonyOS eRecovery & ផ្ទៀងផ្ទាត់ Custom ROM',
    issueEn: 'System instability, verified boot warning, or sideload audit',
    issueKm: 'ប្រព័ន្ធមិនស្ថិតស្ថេរ ឬមានសារព្រមាន Verified Boot',
    severity: 'caution',
    steps: [
      {
        id: 'oth-1',
        labelEn: 'Back up encrypted contacts & authenticator seeds offline',
        labelKm: 'Backup លេខទំនាក់ទំនង និង 2FA Codes ទុកដោយសុវត្ថិភាព',
        tipEn: 'Prevents account lockout during firmware repair.',
        tipKm: 'ការពារការបាត់បង់គណនីពេលជួសជុលប្រព័ន្ធ។',
      },
      {
        id: 'oth-2',
        labelEn: 'Verify SHA-256 checksum of official recovery image',
        labelKm: 'ផ្ទៀងផ្ទាត់កូដ SHA-256 នៃឯកសារ Recovery ផ្លូវការ',
        tipEn: 'Use the local APK/Profile inspector tab to confirm hash integrity.',
        tipKm: 'ប្រើផ្ទាំង Inspector ដើម្បីពិនិត្យ SHA-256 ផ្ទាល់។',
      },
      {
        id: 'oth-3',
        labelEn: 'Boot eRecovery over trusted WPA3/WPA2 Wi-Fi only',
        labelKm: 'ដំណើរការ eRecovery លើ Wi-Fi សុវត្ថិភាពផ្ទាល់ខ្លួនប៉ុណ្ណោះ',
        tipEn: 'Avoid public Wi-Fi when pulling system recovery packages.',
        tipKm: 'ជៀសវាងប្រើ Wi-Fi សាធារណៈពេលទាញយក System Image។',
      },
    ],
  },
];

export const SAFE_ADB_COMMANDS: SafeAdbCommand[] = [
  {
    id: 'adb-dev',
    category: 'Diagnostics',
    titleEn: 'List connected devices & connection state',
    titleKm: 'បង្ហាញឧបករណ៍ដែលបានភ្ជាប់តាម ADB',
    command: 'adb devices -l',
    risk: 'read-only',
    warningEn: 'Read-only check. Confirms USB authorization prompt was accepted.',
    warningKm: 'គ្រាន់តែអានទិន្នន័យ មិនកែប្រែប្រព័ន្ធឡើយ។',
  },
  {
    id: 'adb-patch',
    category: 'Security Audit',
    titleEn: 'Read OS version & security patch date',
    titleKm: 'ពិនិត្យជំនាន់ OS និងថ្ងៃ Security Patch',
    command: 'adb shell getprop ro.build.version.security_patch',
    risk: 'read-only',
    warningEn: 'Helps confirm whether the phone is missing recent critical patches.',
    warningKm: 'ជួយដឹងថាទូរស័ព្ទខ្វះ Security Patch ថ្មីៗឬអត់។',
  },
  {
    id: 'adb-3p',
    category: 'Security Audit',
    titleEn: 'List all user-installed / sideloaded apps',
    titleKm: 'បង្ហាញកម្មវិធីដែលបានដំឡើងខាងក្រៅទាំងអស់',
    command: 'adb shell pm list packages -3 -f',
    risk: 'read-only',
    warningEn: 'Shows APK paths so you can spot hidden or unfamiliar packages.',
    warningKm: 'បង្ហាញទីតាំង APK ដើម្បីរកកម្មវិធីលាក់ខ្លួន។',
  },
  {
    id: 'adb-access',
    category: 'Security Audit',
    titleEn: 'Inspect active Accessibility Services (stalkerware check)',
    titleKm: 'ពិនិត្យសេវា Accessibility សកម្ម (រកមើល Stalkerware)',
    command: 'adb shell settings get secure enabled_accessibility_services',
    risk: 'read-only',
    warningEn: 'Verify every listed package is a trusted screen reader or tool.',
    warningKm: 'ពិនិត្យឲ្យច្បាស់ថាគ្មានកម្មវិធីចម្លែកប្រើសិទ្ធិនេះ។',
  },
  {
    id: 'adb-batt',
    category: 'Battery & Perf',
    titleEn: 'Check battery health, temperature & voltage',
    titleKm: 'ពិនិត្យសុខភាពថ្ម កំដៅ និងតង់ស្យុង',
    command: 'adb shell dumpsys battery',
    risk: 'read-only',
    warningEn: 'Spots abnormal heat or fast drain caused by background miners.',
    warningKm: 'ជួយរកកំដៅមិនប្រក្រតី ឬការស៊ីថ្មខុសធម្មតា។',
  },
  {
    id: 'adb-trim',
    category: 'Safe Cleanup',
    titleEn: 'Safely trim stale app cache storage',
    titleKm: 'សម្អាត Cache កម្មវិធីចាស់ៗដោយសុវត្ថិភាព',
    command: 'adb shell pm trim-caches 5G',
    risk: 'safe-fix',
    warningEn: 'Reclaims temporary cache only; does not delete personal files or logins.',
    warningKm: 'លុបតែ Cache បណ្តោះអាសន្ន មិនប៉ះឯកសារផ្ទាល់ខ្លួនទេ។',
  },
  {
    id: 'adb-logcat',
    category: 'Diagnostics',
    titleEn: 'Capture last 200 crash/error log lines',
    titleKm: 'ទាញយក Log Error/Crash 200 បន្ទាត់ចុងក្រោយ',
    command: 'adb logcat -d -t 200 *:E',
    risk: 'read-only',
    warningEn: 'Useful for identifying repeatedly crashing apps or failed services.',
    warningKm: 'ល្អសម្រាប់រកមើលកម្មវិធីដែល Crash ជាប្រចាំ។',
  },
];

export const MOBILE_HARDENING_CHECKLIST: MobileHardeningItem[] = [
  // iOS
  { id: 'h-ios-upd', osFamily: 'ios', labelEn: 'Automatic iOS Security Responses & System Updates enabled', labelKm: 'បើក Automatic iOS Security Responses & Updates', weight: 20 },
  { id: 'h-ios-sdp', osFamily: 'ios', labelEn: 'Stolen Device Protection & 6+ digit passcode enabled', labelKm: 'បើក Stolen Device Protection & លេខកូដ 6 ខ្ទង់+', weight: 20 },
  { id: 'h-ios-mdm', osFamily: 'ios', labelEn: 'Zero unknown VPN, MDM, or Root Certificate profiles installed', labelKm: 'គ្មាន VPN/MDM/Certificate Profile មិនស្គាល់ប្រភព', weight: 20 },
  { id: 'h-ios-2fa', osFamily: 'ios', labelEn: 'Two-factor authentication / Passkeys active on Apple Account', labelKm: 'បើក 2FA ឬ Passkey លើគណនី Apple', weight: 20 },
  { id: 'h-ios-lock', osFamily: 'ios', labelEn: 'USB Accessories blocked while locked & Lockdown Mode reviewed', labelKm: 'បិទ USB Accessories ពេលចាក់សោអេក្រង់', weight: 20 },
  // Android
  { id: 'h-and-play', osFamily: 'android', labelEn: 'Google Play Protect active & verified app install enforced', labelKm: 'បើក Google Play Protect ជាប្រចាំ', weight: 20 },
  { id: 'h-and-unk', osFamily: 'android', labelEn: 'Install Unknown Apps disabled for browsers & chat apps', labelKm: 'បិទ Install Unknown Apps ក្នុង Browser & Chat', weight: 20 },
  { id: 'h-and-adb', osFamily: 'android', labelEn: 'USB Debugging & Developer Options turned off when not repairing', labelKm: 'បិទ USB Debugging ពេលមិនត្រូវការជួសជុល', weight: 20 },
  { id: 'h-and-dns', osFamily: 'android', labelEn: 'Private DNS (DNS-over-TLS) configured to block phishing domains', labelKm: 'កំណត់ Private DNS (DNS-over-TLS)', weight: 20 },
  { id: 'h-and-acc', osFamily: 'android', labelEn: 'Accessibility Service list audited (no suspicious helpers)', labelKm: 'បានពិនិត្យបញ្ជី Accessibility Services រួចរាល់', weight: 20 },
  // Other OS
  { id: 'h-oth-sig', osFamily: 'other', labelEn: 'Verified Boot / official signed firmware checksum confirmed', labelKm: 'ផ្ទៀងផ្ទាត់ Verified Boot & Firmware ផ្លូវការ', weight: 25 },
  { id: 'h-oth-upd', osFamily: 'other', labelEn: 'OS security patches checked within the last 30 days', labelKm: 'បានពិនិត្យ Security Patch ក្នុងរយៈពេល 30 ថ្ងៃ', weight: 25 },
  { id: 'h-oth-enc', osFamily: 'other', labelEn: 'Full-disk device encryption & strong unlock passcode enabled', labelKm: 'បើកការអ៊ិនគ្រីបឧបករណ៍ និងលេខកូដខ្លាំង', weight: 25 },
  { id: 'h-oth-dns', osFamily: 'other', labelEn: 'Encrypted DNS & app sideload restrictions enabled', labelKm: 'បើក Encrypted DNS & រឹតត្បិតការដំឡើងកម្មវិធីក្រៅ', weight: 25 },
];

const SUSPICIOUS_TLDS = ['.xyz', '.top', '.click', '.tk', '.ml', '.gq', '.cf', '.zip', '.mov', '.rest', '.monster', '.shop'];
const SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'rb.gy', 'is.gd', 'cutt.ly', 'shorturl.at'];
const BRAND_SPOOF_PATTERNS = [
  { brand: 'Apple', regex: /(app1e|appl3|icloud-verify|apple-support-login|appleid-alert)/i },
  { brand: 'Google', regex: /(g00gle|goog1e|google-security-check|gmail-unlock)/i },
  { brand: 'Bank/Payment', regex: /(aba-verify|wing-claim|paypal-secure|binance-airdrop|chase-alert)/i },
  { brand: 'Telegram/Meta', regex: /(te1egram|t-login|facebook-verify|whatsapp-update-apk)/i },
];

/** Pure heuristic scanner for suspicious mobile SMS messages, QR payloads, or URLs. */
export function analyzeMobileMessageOrUrl(input: string): MobileLinkRiskResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      score: 0,
      verdict: 'safe',
      urlsFound: [],
      signals: [],
      recommendation: 'Paste an SMS message, QR payload, or suspicious URL to inspect.',
    };
  }

  const urlRegex = /(https?:\/\/[^\s<>")]+|(?:[a-z0-9-]+\.)+(?:com|net|org|xyz|top|click|tk|ml|gq|cf|zip|io|me|ly|info|biz|cc|app|shop|rest|monster)(?:\/[^\s<>")]*)?)/gi;
  const rawMatches = trimmed.match(urlRegex) ?? [];
  const urlsFound = Array.from(new Set(rawMatches.map((u) => u.replace(/[.,;!?]+$/, '')))).slice(0, 8);

  const signals: MobileLinkRiskResult['signals'] = [];
  let score = 0;

  if (/(urgent|suspended|locked|verify immediately|claim prize|otp|security code|24 hours|account disabled)/i.test(trimmed)) {
    score += 20;
    signals.push({
      severity: 'medium',
      message: 'Urgency or account-threat phrasing detected (common social engineering lure).',
    });
  }

  if (/(download.*apk|install.*profile|\.apk\b|\.mobileconfig\b)/i.test(trimmed)) {
    score += 35;
    signals.push({
      severity: 'critical',
      message: 'Mentions sideloaded Android (.apk) or iOS configuration (.mobileconfig) installer.',
    });
  }

  for (const rawUrl of urlsFound) {
    const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `http://${rawUrl}`;
    let hostname = '';
    let pathname = '';
    try {
      const parsed = new URL(normalized);
      hostname = parsed.hostname.toLowerCase();
      pathname = parsed.pathname.toLowerCase();
    } catch {
      continue;
    }

    if (/^http:\/\//i.test(rawUrl)) {
      score += 12;
      signals.push({ severity: 'low', message: `Unencrypted HTTP link found: ${hostname}` });
    }

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
      score += 35;
      signals.push({
        severity: 'critical',
        message: `Raw IP address URL detected (${hostname}) instead of a verified domain.`,
      });
    }

    if (hostname.includes('xn--')) {
      score += 30;
      signals.push({
        severity: 'high',
        message: `Internationalized punycode domain (${hostname}) may disguise a look-alike site.`,
      });
    }

    if (SHORTENERS.includes(hostname)) {
      score += 18;
      signals.push({
        severity: 'medium',
        message: `URL shortener (${hostname}) hides the real destination domain.`,
      });
    }

    const badTld = SUSPICIOUS_TLDS.find((tld) => hostname.endsWith(tld));
    if (badTld) {
      score += 22;
      signals.push({
        severity: 'high',
        message: `High-abuse top-level domain (${badTld}) found in ${hostname}.`,
      });
    }

    if (/\.(apk|ipa|mobileconfig|exe|scr)$/.test(pathname)) {
      score += 32;
      signals.push({
        severity: 'critical',
        message: `Direct executable/installer download path detected in ${rawUrl}.`,
      });
    }

    for (const pattern of BRAND_SPOOF_PATTERNS) {
      if (pattern.regex.test(rawUrl)) {
        score += 30;
        signals.push({
          severity: 'high',
          message: `Possible ${pattern.brand} look-alike or phishing keyword inside link.`,
        });
      }
    }
  }

  const clamped = Math.min(100, score);
  const verdict: MobileLinkRiskResult['verdict'] =
    clamped >= 65 ? 'critical' : clamped >= 40 ? 'high' : clamped >= 18 ? 'caution' : 'safe';

  const recommendation =
    verdict === 'critical'
      ? 'Do not open this link or install any downloaded file. Delete the message and block the sender.'
      : verdict === 'high'
        ? 'High phishing risk. Verify directly inside the official app instead of tapping the link.'
        : verdict === 'caution'
          ? 'Treat cautiously. Preview the real domain before entering any credentials.'
          : 'No obvious phishing or sideload patterns detected, but always verify unexpected senders.';

  return { score: clamped, verdict, urlsFound, signals, recommendation };
}

/** Pure byte entropy calculator (0–8 bits/byte). */
export function computeByteEntropy(bytes: Uint8Array): number {
  if (bytes.length === 0) return 0;
  const freq = new Uint32Array(256);
  for (let i = 0; i < bytes.length; i++) freq[bytes[i]]++;
  let entropy = 0;
  const len = bytes.length;
  for (let i = 0; i < 256; i++) {
    if (freq[i] === 0) continue;
    const p = freq[i] / len;
    entropy -= p * Math.log2(p);
  }
  return Number(entropy.toFixed(2));
}

/** Pure local inspector for APK, IPA, or iOS .mobileconfig files (no server upload). */
export function inspectMobileBuffer(fileName: string, bytes: Uint8Array): MobileFileInspectionResult {
  const sampleLimit = Math.min(bytes.length, 512_000);
  const sample = bytes.subarray(0, sampleLimit);
  const entropy = computeByteEntropy(sample);
  const extMatch = fileName.toLowerCase().match(/\.[a-z0-9]+$/);
  const extension = extMatch ? extMatch[0] : 'unknown';

  // Extract printable ASCII text slice safely
  let ascii = '';
  for (let i = 0; i < sample.length; i++) {
    const b = sample[i];
    ascii += b >= 32 && b <= 126 ? String.fromCharCode(b) : ' ';
  }

  const urlMatches = ascii.match(/https?:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/[^\s"'<>]*)?/gi) ?? [];
  const extractedUrls = Array.from(new Set(urlMatches)).slice(0, 10);

  const riskIndicators: MobileFileInspectionResult['riskIndicators'] = [];

  if (extension === '.mobileconfig' || ascii.includes('PayloadType')) {
    if (/com\.apple\.security\.root|com\.apple\.vpn\.managed|com\.apple\.proxy\.http/i.test(ascii)) {
      riskIndicators.push({
        severity: 'high',
        label: 'Privileged iOS Configuration Payload',
        detail: 'Contains root certificate, VPN, or global HTTP proxy configuration keys.',
      });
    }
    if (/mdm|removable.*false/i.test(ascii)) {
      riskIndicators.push({
        severity: 'critical',
        label: 'Non-removable MDM enrollment hint',
        detail: 'Profile may attempt to lock management controls on iOS.',
      });
    }
  }

  if (/BIND_ACCESSIBILITY_SERVICE|SYSTEM_ALERT_WINDOW|READ_SMS|RECEIVE_BOOT_COMPLETED/.test(ascii)) {
    riskIndicators.push({
      severity: 'critical',
      label: 'Sensitive Android permissions referenced',
      detail: 'Found Accessibility, overlay, SMS reading, or persistence permission strings.',
    });
  }

  if (/su\b|magisk|frida|substrate|cydia/i.test(ascii)) {
    riskIndicators.push({
      severity: 'high',
      label: 'Root / Jailbreak instrumentation strings',
      detail: 'File references privilege escalation or runtime hooking frameworks.',
    });
  }

  if (entropy >= 7.6) {
    riskIndicators.push({
      severity: 'medium',
      label: `High byte entropy (${entropy} / 8.0)`,
      detail: 'Dense compression or potential packed/encrypted payload. Normal for compressed APK/IPA assets, verify source carefully.',
    });
  }

  if (extractedUrls.some((u) => /^http:\/\//i.test(u))) {
    riskIndicators.push({
      severity: 'medium',
      label: 'Hardcoded unencrypted HTTP URL',
      detail: 'Contains plaintext HTTP endpoint(s) inside package strings.',
    });
  }

  const hasCritical = riskIndicators.some((r) => r.severity === 'critical');
  const hasHigh = riskIndicators.some((r) => r.severity === 'high');
  const verdict: MobileFileInspectionResult['verdict'] = hasCritical
    ? 'high-risk'
    : hasHigh || riskIndicators.length >= 2
      ? 'suspicious'
      : 'clean';

  return {
    fileName,
    sizeBytes: bytes.length,
    extension,
    entropy,
    extractedUrls,
    riskIndicators,
    verdict,
  };
}

/** Build formula-safe CSV handoff report for mobile devices & findings. */
export function buildMobileRepairCsv(
  devices: MobileDeviceProfile[],
  findings: MobilePermissionFinding[],
  lang: Language
): string {
  const header =
    lang === 'km'
      ? ['Device', 'OS', 'Version', 'PatchLagDays', 'BatteryPct', 'Risk', 'Finding', 'Status']
      : ['Device', 'OS', 'Version', 'PatchLagDays', 'BatteryPct', 'Risk', 'Finding', 'Status'];

  const rows: string[][] = [header];
  for (const device of devices) {
    const related = findings.filter((f) => f.deviceId === device.id);
    if (related.length === 0) {
      rows.push([
        device.name,
        device.osFamily.toUpperCase(),
        device.osVersion,
        String(device.patchLagDays),
        `${device.batteryHealthPct}%`,
        'info',
        'No active findings',
        device.authorized ? 'authorized' : 'pending-consent',
      ]);
    } else {
      for (const f of related) {
        rows.push([
          device.name,
          device.osFamily.toUpperCase(),
          device.osVersion,
          String(device.patchLagDays),
          `${device.batteryHealthPct}%`,
          f.risk,
          `${f.appName} (${f.permission})`,
          f.status,
        ]);
      }
    }
  }

  return rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(',')).join('\n');
}

export function computeMobileHardeningScore(
  osFamily: MobileOsFamily,
  completedIds: string[]
): { score: number; completed: number; total: number } {
  const list = MOBILE_HARDENING_CHECKLIST.filter((i) => i.osFamily === osFamily);
  if (list.length === 0) return { score: 100, completed: 0, total: 0 };
  let totalWeight = 0;
  let earned = 0;
  let completed = 0;
  for (const item of list) {
    totalWeight += item.weight;
    if (completedIds.includes(item.id)) {
      earned += item.weight;
      completed += 1;
    }
  }
  return {
    score: totalWeight > 0 ? Math.round((earned / totalWeight) * 100) : 0,
    completed,
    total: list.length,
  };
}
