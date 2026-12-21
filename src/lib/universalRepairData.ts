import { escapeCsvCell } from './incidentResponse.ts';
import type { OsFamily } from './types.ts';

export type RepairDeviceBrandId =
  | 'iphone'
  | 'ipad'
  | 'samsung'
  | 'xiaomi'
  | 'oppo'
  | 'vivo'
  | 'pixel'
  | 'huawei'
  | 'other_phone';

export interface HardwareCombo {
  modeEn: string;
  modeKm: string;
  stepsEn: string;
  stepsKm: string;
}

export interface UniversalDeviceBrand {
  id: RepairDeviceBrandId;
  category: 'phone' | 'tablet' | 'other';
  name: string;
  osLabel: string;
  variantsNoteEn: string;
  variantsNoteKm: string;
  combos: HardwareCombo[];
  extraCodes: Array<{
    code: string;
    labelEn: string;
    labelKm: string;
  }>;
  safetyNoteEn: string;
  safetyNoteKm: string;
}

export interface RepairSymptomGuide {
  id: string;
  scope: 'all' | 'tablet' | 'android' | 'ios';
  titleEn: string;
  titleKm: string;
  symptomEn: string;
  symptomKm: string;
  steps: Array<{
    id: string;
    en: string;
    km: string;
  }>;
}

export interface PcRepairSymptom {
  id: string;
  osFamilies: OsFamily[];
  severity: 'quick' | 'moderate' | 'critical';
  titleEn: string;
  titleKm: string;
  symptomEn: string;
  symptomKm: string;
  steps: Array<{
    id: string;
    en: string;
    km: string;
  }>;
  commands: Array<{
    id: string;
    osFamily: OsFamily;
    labelEn: string;
    labelKm: string;
    command: string;
    requiresAdmin: boolean;
  }>;
}

export interface RepairTicketInput {
  deviceCategory: 'Phone' | 'iPad / Tablet' | 'Computer';
  brandOrOs: string;
  model: string;
  serialLast4?: string;
  symptomTitle: string;
  completedSteps: string[];
  technicianNotes: string;
  createdAt?: string;
}

export const UNIVERSAL_DEVICE_BRANDS: UniversalDeviceBrand[] = [
  {
    id: 'iphone',
    category: 'phone',
    name: 'iPhone',
    osLabel: 'iOS',
    variantsNoteEn: 'Covers iPhone 6s through iPhone 16 / Pro Max (Face ID & Home button).',
    variantsNoteKm: 'គ្របដណ្តប់ iPhone 6s ដល់ iPhone 16 / Pro Max (Face ID និង Home Button)។',
    combos: [
      {
        modeEn: 'Force Restart (iPhone 8 / X–16)',
        modeKm: 'បង្ខំបិទបើកឡើងវិញ (iPhone 8 / X–16)',
        stepsEn: 'Quickly press & release Volume Up, then Volume Down, then hold Side button until Apple logo appears.',
        stepsKm: 'ចុចហើយលែង Volume Up ឱ្យលឿន → ចុចហើយលែង Volume Down → ចុច Side Button ឱ្យជាប់រហូតចេញរូប Apple។',
      },
      {
        modeEn: 'Recovery Mode (Finder / Apple Devices)',
        modeKm: 'Recovery Mode (ភ្ជាប់កុំព្យូទ័រ)',
        stepsEn: 'Connect to Mac/PC via original USB cable, press Vol Up, Vol Down, then hold Side button past the Apple logo until the cable-to-computer icon appears.',
        stepsKm: 'ភ្ជាប់ខ្សែ USB ទៅ Mac/PC → ចុច Vol Up → Vol Down → ចុច Side Button ឱ្យជាប់ឆ្លងរូប Apple រហូតចេញរូបខ្សែភ្ជាប់កុំព្យូទ័រ។',
      },
      {
        modeEn: 'DFU Mode (Deep Firmware Restore)',
        modeKm: 'DFU Mode (ស្ដារ Firmware ជ្រៅ)',
        stepsEn: 'Plug into PC: Vol Up, Vol Down, hold Side 10s (black screen), hold Side + Vol Down 5s, release Side while holding Vol Down 10s. Screen must stay completely black.',
        stepsKm: 'ភ្ជាប់ខ្សែ USB: Vol Up → Vol Down → ចុច Side 10s → ចុច Side+Vol Down 5s → លែង Side តែកាន់ Vol Down 10s (អេក្រង់ត្រូវងងឹតសូន្យ)។',
      },
      {
        modeEn: 'Force Restart (iPhone 7 / 6s)',
        modeKm: 'បង្ខំបិទបើកឡើងវិញ (iPhone 7 / 6s)',
        stepsEn: 'iPhone 7: Hold Side + Volume Down. iPhone 6s/SE 1st gen: Hold Home + Top/Side button for 10 seconds.',
        stepsKm: 'iPhone 7: ចុច Side + Volume Down ជាប់។ iPhone 6s/SE1: ចុច Home + Power ជាប់ 10 វិនាទី។',
      },
    ],
    extraCodes: [
      { code: '*#06#', labelEn: 'IMEI / MEID / EID check', labelKm: 'ពិនិត្យលេខ IMEI / EID' },
      { code: '*3001#12345#*', labelEn: 'Cellular Field Test (dBm & band)', labelKm: 'Field Test ពិនិត្យសេវាទូរស័ព្ទ (dBm)' },
      { code: '*#21#', labelEn: 'Check call forwarding status', labelKm: 'ពិនិត្យការលួចបង្វែរការហៅ' },
    ],
    safetyNoteEn: 'Choose "Update" before "Restore" in Finder/Apple Devices to preserve customer photos and data.',
    safetyNoteKm: 'សូមជ្រើស "Update" មុនពេល "Restore" ក្នុង Finder/Apple Devices ដើម្បីរក្សារូបភាព និងទិន្នន័យអតិថិជន។',
  },
  {
    id: 'ipad',
    category: 'tablet',
    name: 'iPad (All Models)',
    osLabel: 'iPadOS',
    variantsNoteEn: 'Covers iPad Pro (M1–M4), iPad Air, iPad mini, and standard iPad (USB-C & Lightning).',
    variantsNoteKm: 'គ្របដណ្តប់ iPad Pro, iPad Air, iPad mini និង iPad ធម្មតា (USB-C & Lightning)។',
    combos: [
      {
        modeEn: 'Force Restart (No Home Button)',
        modeKm: 'បង្ខំបិទបើក (គ្មាន Home Button)',
        stepsEn: 'Quick-press Volume button closest to Top button, quick-press the other Volume button, then hold Top button until Apple logo appears.',
        stepsKm: 'ចុចហើយលែង Volume ជិត Top Button → ចុច Volume ម្ខាងទៀត → ចុច Top Button ឱ្យជាប់រហូតចេញរូប Apple។',
      },
      {
        modeEn: 'Force Restart (With Home Button)',
        modeKm: 'បង្ខំបិទបើក (មាន Home Button)',
        stepsEn: 'Hold both the Top button and the Home button together for 10–15 seconds until the Apple logo shows.',
        stepsKm: 'ចុច Top Button និង Home Button ព្រមគ្នា 10–15 វិនាទី រហូតចេញរូប Apple។',
      },
      {
        modeEn: 'iPadOS Recovery Mode',
        modeKm: 'iPadOS Recovery Mode (ភ្ជាប់កុំព្យូទ័រ)',
        stepsEn: 'Connect to Mac/PC, perform Force Restart sequence, and keep holding Top (or Home) button past the Apple logo until the computer icon appears.',
        stepsKm: 'ភ្ជាប់កុំព្យូទ័រ → ធ្វើតាមជំហាន Force Restart → បន្តកាន់ប៊ូតុង Top (ឬ Home) រហូតចេញរូបខ្សែភ្ជាប់កុំព្យូទ័រ។',
      },
      {
        modeEn: 'Apple Pencil & Charging Brick Check',
        modeKm: 'ជួសជុល Apple Pencil & ដុំសាក',
        stepsEn: 'Forget Apple Pencil in Bluetooth settings, restart iPad, remove thick magnetic cases, verify 20W–30W USB-C PD adapter.',
        stepsKm: 'Forget Apple Pencil ក្នុង Bluetooth → Restart iPad → ដោះស្រោមម៉ាញេទិកក្រាស់ → ពិនិត្យដុំសាក 20W–30W PD។',
      },
    ],
    extraCodes: [
      { code: 'Settings → General → About', labelEn: 'Verify serial, iPadOS & MDM status', labelKm: 'ពិនិត្យ Serial, iPadOS & MDM' },
      { code: 'Settings → General → VPN & Device Mgmt', labelEn: 'Audit unknown enterprise profiles', labelKm: 'ពិនិត្យ Profile / MDM មិនស្គាល់' },
    ],
    safetyNoteEn: 'Never use a low-wattage 5W phone charger to diagnose a dead iPad Pro—always test with 20W+ USB-C PD for 30 minutes first.',
    safetyNoteKm: 'កុំប្រើដុំសាក 5W ដើម្បីតេស្ត iPad Pro ដែលបើកមិនចេញ — ត្រូវសាកជាមួយដុំ 20W+ PD យ៉ាងតិច 30 នាទីសិន។',
  },
  {
    id: 'samsung',
    category: 'phone',
    name: 'Samsung Galaxy',
    osLabel: 'Android · One UI',
    variantsNoteEn: 'Galaxy S / Note / A / Z Fold / Z Flip / Tab series.',
    variantsNoteKm: 'Galaxy S / Note / A / Z Fold / Z Flip / Tab គ្រប់ជំនាន់។',
    combos: [
      {
        modeEn: 'Force Restart',
        modeKm: 'បង្ខំបិទបើកឡើងវិញ',
        stepsEn: 'Hold Power (Side key) + Volume Down together for 7–10 seconds until the phone vibrates and restarts.',
        stepsKm: 'ចុច Power + Volume Down ព្រមគ្នា 7–10 វិនាទី រហូតទូរស័ព្ទញ័រហើយបើកឡើងវិញ។',
      },
      {
        modeEn: 'Android Recovery (Wipe Cache)',
        modeKm: 'Recovery Mode (សម្អាត Cache Partition)',
        stepsEn: 'Connect USB cable to a PC (required on newer One UI). Power off, hold Side + Volume Up until Samsung logo appears, release Side while holding Vol Up.',
        stepsKm: 'ភ្ជាប់ខ្សែ USB ទៅ PC (សំខាន់សម្រាប់ One UI ថ្មី) → បិទទូរស័ព្ទ → ចុច Power + Vol Up ដល់ចេញ Logo រួចលែង Power។',
      },
      {
        modeEn: 'Safe Mode (Isolate Bad Apps)',
        modeKm: 'Safe Mode (រកកម្មវិធីបង្កបញ្ហា)',
        stepsEn: 'Press & hold Power off icon on screen until "Safe mode" appears, or hold Volume Down while booting after the Samsung logo.',
        stepsKm: 'ចុចឱ្យជាប់លើរូប Power Off លើអេក្រង់រហូតចេញ "Safe mode" ឬកាន់ Volume Down ពេលទូរស័ព្ទកំពុង Boot។',
      },
      {
        modeEn: 'Download / Odin Mode (Info)',
        modeKm: 'Download / Odin Mode',
        stepsEn: 'Power off completely, hold Volume Up + Volume Down together while plugging in a USB cable connected to a computer.',
        stepsKm: 'បិទទូរស័ព្ទ → ចុច Volume Up + Volume Down ព្រមគ្នា ហើយដោតខ្សែ USB ដែលភ្ជាប់កុំព្យូទ័រ។',
      },
    ],
    extraCodes: [
      { code: '*#0*#', labelEn: 'Full Hardware Test Menu (LCD, Touch, Sensor)', labelKm: 'ម៉ឺនុយតេស្ត Hardware ពេញលេញ (អេក្រង់, Touch, Sensor)' },
      { code: '*#0228#', labelEn: 'Battery Status & Voltage (Quick Start)', labelKm: 'ពិនិត្យស្ថានភាពថ្ម និង Voltage' },
      { code: '*#9900#', labelEn: 'SysDump logcat & low-storage cleanup', labelKm: 'ម៉ឺនុយ SysDump ពិនិត្យ Log' },
    ],
    safetyNoteEn: 'Select "Wipe cache partition" (NOT "Wipe data/factory reset") to fix lag or boot bugs without losing user data.',
    safetyNoteKm: 'ជ្រើស "Wipe cache partition" (កុំជ្រើស factory reset) ដើម្បីដោះស្រាយបញ្ហាយឺត ឬគាំងដោយមិនបាត់ទិន្នន័យ។',
  },
  {
    id: 'xiaomi',
    category: 'phone',
    name: 'Xiaomi / Redmi / POCO',
    osLabel: 'HyperOS · MIUI',
    variantsNoteEn: 'Xiaomi 12–15, Redmi Note, POCO X/F/M series & Pad.',
    variantsNoteKm: 'Xiaomi, Redmi Note, POCO និង Xiaomi Pad គ្រប់ម៉ូដែល។',
    combos: [
      {
        modeEn: 'Force Restart',
        modeKm: 'បង្ខំបិទបើកឡើងវិញ',
        stepsEn: 'Hold the Power button continuously for 10–15 seconds until the screen flashes off and reboots.',
        stepsKm: 'ចុចប៊ូតុង Power ឱ្យជាប់ 10–15 វិនាទី រហូតអេក្រង់រលត់ហើយបើកឡើងវិញ។',
      },
      {
        modeEn: 'MIUI / HyperOS Recovery Mode',
        modeKm: 'Recovery Mode',
        stepsEn: 'Power off, then hold Power + Volume Up until the Mi/Redmi/POCO logo appears; navigate using Volume keys.',
        stepsKm: 'បិទទូរស័ព្ទ → ចុច Power + Volume Up ដល់ចេញ Logo ហើយរំកិលដោយប៊ូតុង Volume។',
      },
      {
        modeEn: 'Fastboot Mode',
        modeKm: 'Fastboot Mode',
        stepsEn: 'Power off, then hold Power + Volume Down until the Fastboot screen appears. Hold Power 10s to exit safely.',
        stepsKm: 'បិទទូរស័ព្ទ → ចុច Power + Volume Down។ ចុច Power 10s ដើម្បីចេញវិញដោយសុវត្ថិភាព។',
      },
    ],
    extraCodes: [
      { code: '*#*#6484#*#*', labelEn: 'CIT Full Hardware Diagnostics Menu', labelKm: 'ម៉ឺនុយ CIT តេស្ត Hardware គ្រប់ផ្នែក' },
      { code: '*#*#6485#*#*', labelEn: 'Battery Cycle & Health Info (MB_06 / MF_02)', labelKm: 'ពិនិត្យចំនួន Cycle និងសុខភាពថ្ម' },
    ],
    safetyNoteEn: 'Verify Mi Account / Google FRP status before ever attempting any factory wipe on customer devices.',
    safetyNoteKm: 'ត្រូវពិនិត្យគណនី Mi Account និង Google FRP ជាមុនសិន មុនពេលធ្វើ Factory Reset ជូនអតិថិជន។',
  },
  {
    id: 'oppo',
    category: 'phone',
    name: 'OPPO / Realme / OnePlus',
    osLabel: 'ColorOS · OxygenOS',
    variantsNoteEn: 'Find, Reno, A series, Realme GT/Narzo, OnePlus 8–13.',
    variantsNoteKm: 'OPPO Find/Reno/A, Realme និង OnePlus គ្រប់ម៉ូដែល។',
    combos: [
      {
        modeEn: 'Force Restart',
        modeKm: 'បង្ខំបិទបើកឡើងវិញ',
        stepsEn: 'Hold Power + Volume Up for 8–10 seconds until the device vibrates and shows the brand logo.',
        stepsKm: 'ចុច Power + Volume Up ជាប់ 8–10 វិនាទី រហូតញ័រហើយចេញ Logo។',
      },
      {
        modeEn: 'ColorOS Recovery Mode',
        modeKm: 'Recovery Mode',
        stepsEn: 'Power off, hold Power + Volume Down until the logo displays; select language and choose safe restart or format only with consent.',
        stepsKm: 'បិទទូរស័ព្ទ → ចុច Power + Volume Down ដល់ចេញ Logo → ជ្រើសភាសាដើម្បីពិនិត្យ ឬ Reboot។',
      },
    ],
    extraCodes: [
      { code: '*#899#', labelEn: 'Engineer Mode (Manual LCD/Touch/Sensor Tests)', labelKm: 'Engineer Mode (តេស្តអេក្រង់, Touch, សំឡេង)' },
      { code: '*#6776#', labelEn: 'Software & PCB Version Info', labelKm: 'ពិនិត្យ Version Software & Board' },
    ],
    safetyNoteEn: 'In Engineer Mode (*#899#), only run read-only tests under "Manual Test" and avoid calibration edits unless using official tools.',
    safetyNoteKm: 'ក្នុង Engineer Mode (*#899#) សូមប្រើតែតេស្តអានក្នុង "Manual Test" ប៉ុណ្ណោះ កុំកែ Calibration ដោយគ្មានឧបករណ៍ផ្លូវការ។',
  },
  {
    id: 'vivo',
    category: 'phone',
    name: 'Vivo / iQOO',
    osLabel: 'FuntouchOS · OriginOS',
    variantsNoteEn: 'Vivo V/Y/X series & iQOO gaming smartphones.',
    variantsNoteKm: 'Vivo V/Y/X និង iQOO គ្រប់ម៉ូដែល។',
    combos: [
      {
        modeEn: 'Force Restart',
        modeKm: 'បង្ខំបិទបើកឡើងវិញ',
        stepsEn: 'Hold Power + Volume Down together for 10 seconds until Vivo/iQOO logo appears.',
        stepsKm: 'ចុច Power + Volume Down ជាប់ 10 វិនាទី រហូតចេញ Logo Vivo/iQOO។',
      },
      {
        modeEn: 'Fastboot & Recovery Mode',
        modeKm: 'Fastboot & Recovery Mode',
        stepsEn: 'Power off, hold Power + Volume Up to enter Fastboot menu, then select Recovery Mode using Volume keys and Power.',
        stepsKm: 'បិទទូរស័ព្ទ → ចុច Power + Volume Up ចូល Fastboot រួចជ្រើស Recovery Mode។',
      },
    ],
    extraCodes: [
      { code: '*#558#', labelEn: 'Factory Hardware Test (Engineering)', labelKm: 'តេស្ត Hardware រោងចក្រ' },
      { code: '*#*#4838#*#*', labelEn: 'Network & Usage Statistics', labelKm: 'ពិនិត្យសេវា និងស្ថិតិប្រើប្រាស់' },
    ],
    safetyNoteEn: 'Use "System Repair Mode" in Recovery if FuntouchOS gets stuck after an OTA update before considering a wipe.',
    safetyNoteKm: 'ប្រើ "System Repair Mode" ក្នុង Recovery ប្រសិនបើគាំងក្រោយ Update មុននឹងសម្រេចចិត្ត Reset។',
  },
  {
    id: 'pixel',
    category: 'phone',
    name: 'Google Pixel',
    osLabel: 'Stock Android',
    variantsNoteEn: 'Pixel 4 through Pixel 9 Pro / Fold / Tablet.',
    variantsNoteKm: 'Google Pixel 4 ដល់ Pixel 9 Pro / Fold / Tablet។',
    combos: [
      {
        modeEn: 'Force Restart',
        modeKm: 'បង្ខំបិទបើកឡើងវិញ',
        stepsEn: 'Hold the Power button alone for up to 30 seconds until the screen turns off and Google logo appears.',
        stepsKm: 'ចុចប៊ូតុង Power ឱ្យជាប់រហូត 30 វិនាទី ទាល់តែរលត់ហើយចេញ Logo Google។',
      },
      {
        modeEn: 'Fastboot & Recovery Menu',
        modeKm: 'Fastboot & Recovery Menu',
        stepsEn: 'Power off, hold Power + Volume Down until Fastboot menu shows. Use Volume keys to highlight "Recovery mode", then press Power.',
        stepsKm: 'បិទទូរស័ព្ទ → ចុច Power + Volume Down ចូល Fastboot → ជ្រើស Recovery mode ដោយប៊ូតុង Volume។',
      },
    ],
    extraCodes: [
      { code: '*#*#4636#*#*', labelEn: 'Radio / Wi-Fi / Battery Testing Menu', labelKm: 'ពិនិត្យសេវាទូរស័ព្ទ, Wi-Fi & ថ្ម' },
      { code: '*#06#', labelEn: 'IMEI & EID Verification', labelKm: 'ពិនិត្យលេខ IMEI & EID' },
    ],
    safetyNoteEn: 'Pixel devices support official Android Repair Mode (Settings → System → Repair mode) to protect user data during hardware service.',
    safetyNoteKm: 'Pixel មាន Repair Mode ផ្លូវការ (Settings → System → Repair mode) ដើម្បីការពារទិន្នន័យពេលផ្ញើជួសជុល។',
  },
  {
    id: 'huawei',
    category: 'phone',
    name: 'Huawei / Honor',
    osLabel: 'HarmonyOS · EMUI · MagicOS',
    variantsNoteEn: 'Huawei P/Mate/Nova, MatePad, Honor Magic/X series.',
    variantsNoteKm: 'Huawei P/Mate/Nova, MatePad និង Honor គ្រប់ម៉ូដែល។',
    combos: [
      {
        modeEn: 'Force Restart',
        modeKm: 'បង្ខំបិទបើកឡើងវិញ',
        stepsEn: 'Hold the Power button for 10–12 seconds until the device vibrates and reboots.',
        stepsKm: 'ចុច Power ឱ្យជាប់ 10–12 វិនាទី រហូតទូរស័ព្ទញ័រហើយបើកឡើងវិញ។',
      },
      {
        modeEn: 'eRecovery (Wi-Fi OS Repair)',
        modeKm: 'eRecovery (ទាញយក OS តាម Wi-Fi)',
        stepsEn: 'Power off, connect USB to charger/PC, hold Power + Volume Up until Huawei logo appears to enter eRecovery and download latest official OS.',
        stepsKm: 'បិទទូរស័ព្ទ → ដោតខ្សែ USB → ចុច Power + Volume Up ដល់ចេញ Logo ដើម្បីចូល eRecovery។',
      },
    ],
    extraCodes: [
      { code: '*#*#2846579#*#*', labelEn: 'ProjectMenu (Battery, Network, Background Info)', labelKm: 'ProjectMenu (ពិនិត្យថ្ម, បណ្តាញ, ព័ត៌មានម៉ាស៊ីន)' },
    ],
    safetyNoteEn: 'Try eRecovery over stable Wi-Fi before flashing anything—it restores official firmware cleanly on supported models.',
    safetyNoteKm: 'សាកល្បង eRecovery តាម Wi-Fi ជាមុនសិន ដើម្បីស្ដារ Firmware ផ្លូវការដោយសុវត្ថិភាព។',
  },
  {
    id: 'other_phone',
    category: 'other',
    name: 'Other / Nokia / Motorola / Feature',
    osLabel: 'Other OS · KaiOS · Legacy',
    variantsNoteEn: 'Sony, Asus, Motorola, Nokia, Tecno, Infinix, and keypad/feature phones.',
    variantsNoteKm: 'Sony, Asus, Motorola, Nokia, Tecno, Infinix និងទូរស័ព្ទចុចប៊ូតុង។',
    combos: [
      {
        modeEn: 'Universal Hard Reboot',
        modeKm: 'បង្ខំបិទបើកទូទៅ',
        stepsEn: 'Hold Power for 15 seconds (or Power + Volume Down on Android One/Motorola). On removable-battery phones, remove battery for 60 seconds.',
        stepsKm: 'ចុច Power ឱ្យជាប់ 15 វិនាទី (ឬ Power + Vol Down)។ បើអាចដោះថ្មបាន សូមដោះទុក 60 វិនាទី។',
      },
      {
        modeEn: 'Universal Recovery Check',
        modeKm: 'ពិនិត្យ Recovery ទូទៅ',
        stepsEn: 'Power off and test either Power + Vol Up or Power + Vol Down. Release Power when logo shows while holding Volume key.',
        stepsKm: 'បិទទូរស័ព្ទ រួចសាក Power + Vol Up ឬ Power + Vol Down ហើយលែង Power ពេលចេញ Logo។',
      },
    ],
    extraCodes: [
      { code: '*#06#', labelEn: 'Universal GSM/CDMA IMEI Check', labelKm: 'ពិនិត្យ IMEI ទូទៅគ្រប់ទូរស័ព្ទ' },
      { code: '*#*#4636#*#*', labelEn: 'Android Standard Testing Menu', labelKm: 'ម៉ឺនុយតេស្តស្តង់ដារ Android' },
    ],
    safetyNoteEn: 'Always check battery swelling and charging port debris before powering on damaged legacy phones.',
    safetyNoteKm: 'សូមពិនិត្យថ្មប៉ោង និងធូលីក្នុងរន្ធសាកជាមុនសិន មុនពេលបើកភ្លើងទូរស័ព្ទដែលមានបញ្ហា។',
  },
];

export const UNIVERSAL_PHONE_SYMPTOMS: RepairSymptomGuide[] = [
  {
    id: 'sym-bootloop',
    scope: 'all',
    titleEn: 'Stuck on Logo / Bootloop',
    titleKm: 'គាំងនៅ Logo / បិទបើកជាប់រហូត (Bootloop)',
    symptomEn: 'Device restarts repeatedly or freezes at the brand logo.',
    symptomKm: 'ឧបករណ៍បិទបើកឡើងវិញជាប់ៗ ឬគាំងលើ Logo។',
    steps: [
      { id: 'bl-1', en: 'Remove phone case and verify Power/Volume keys are not physically stuck.', km: 'ដោះស្រោមទូរស័ព្ទ ហើយពិនិត្យថាប៊ូតុង Power/Volume មិនជាប់គាំង។' },
      { id: 'bl-2', en: 'Run the brand-specific Force Restart combo above while plugged into a known-good charger.', km: 'ចុច Force Restart តាមម៉ាកខាងលើ ខណៈពេលដោតដុំសាកល្អ។' },
      { id: 'bl-3', en: 'Android: enter Recovery Mode and clear Cache Partition (no data loss). iOS/iPadOS: use Finder/Apple Devices "Update" first.', km: 'Android: ចូល Recovery → Wipe cache partition។ iOS/iPadOS: ប្រើ "Update" ក្នុង Finder/Apple Devices ជាមុន។' },
      { id: 'bl-4', en: 'If bootloop started after an app install, boot into Safe Mode and uninstall the latest app.', km: 'បើកើតឡើងក្រោយដំឡើងកម្មវិធី សូមចូល Safe Mode ហើយលុបកម្មវិធីថ្មីបំផុត។' },
    ],
  },
  {
    id: 'sym-no-charge',
    scope: 'all',
    titleEn: 'Not Charging / Black Screen',
    titleKm: 'សាកថ្មមិនចូល / អេក្រង់ងងឹតបើកមិនចេញ',
    symptomEn: 'Device shows no charging bolt or stays dark after plugging in.',
    symptomKm: 'ឧបករណ៍មិនឡើងសញ្ញាសាកថ្ម ឬងងឹតឈឹងពេលដោតខ្សែ។',
    steps: [
      { id: 'nc-1', en: 'Swap to a verified USB-C/Lightning cable and 20W+ wall adapter (avoid PC USB ports).', km: 'ប្តូរខ្សែ USB-C/Lightning និងដុំសាក 20W+ ដែលប្រើបានប្រាកដ។' },
      { id: 'nc-2', en: 'Inspect charging port with a flashlight and gently remove compacted lint using a wooden/plastic toothpick.', km: 'ឆ្លុះពិលមើលរន្ធសាក ហើយសម្អាតធូលីដោយឈើចាក់ធ្មេញ ឬផ្លាស្ទិក (កុំប្រើដែក)។' },
      { id: 'nc-3', en: 'Leave plugged in for 30 minutes to revive a deeply discharged battery, then perform Force Restart.', km: 'សាកទុកចោល 30 នាទីសម្រាប់ថ្មអស់ជ្រៅ រួចធ្វើ Force Restart។' },
      { id: 'nc-4', en: 'Check if device heats abnormally or emits burning smell—if so, unplug immediately (hardware short).', km: 'បើក្តៅខុសធម្មតា ឬធុំក្លិនឆ្ងៀម ត្រូវដកខ្សែភ្លាមៗ (សង្ស័យឆ្លង Board)។' },
    ],
  },
  {
    id: 'sym-touch-ghost',
    scope: 'all',
    titleEn: 'Unresponsive Touch / Ghost Touch',
    titleKm: 'Touch មិនដើរ ឬចុចខ្លួនឯង (Ghost Touch)',
    symptomEn: 'Screen ignores taps, jumps randomly, or Apple Pencil stops registering.',
    symptomKm: 'អេក្រង់ចុចមិនឆ្លើយតប លោតចុចខ្លួនឯង ឬ Apple Pencil មិនដើរ។',
    steps: [
      { id: 'tg-1', en: 'Unplug any cheap third-party charger (ground noise often causes ghost touches).', km: 'ដកដុំសាកគ្មានម៉ាកចេញសិន (ភ្លើងមិនស្ថិតស្ថេរបង្ក Ghost Touch)។' },
      { id: 'tg-2', en: 'Clean glass surface and test without a cracked/thick tempered glass protector.', km: 'ជូតអេក្រង់ឱ្យស្អាត ហើយពិនិត្យកញ្ចក់ការពារដែលបែក ឬក្រាស់ពេក។' },
      { id: 'tg-3', en: 'Run the built-in Dead-Pixel & Multi-Touch Pad in the "Live Device & Tests" tab to map dead zones.', km: 'ប្រើតេស្តអេក្រង់ និង Multi-Touch ក្នុង Tab "ឧបករណ៍ផ្ទាល់ & តេស្ត" ដើម្បីរកកន្លែងខូច។' },
      { id: 'tg-4', en: 'iPad: re-pair Apple Pencil, tighten its replaceable tip, and check Bluetooth interference.', km: 'iPad: ភ្ជាប់ Apple Pencil ឡើងវិញ មួលចុង Pencil ឱ្យណែន ហើយពិនិត្យ Bluetooth។' },
    ],
  },
  {
    id: 'sym-overheat',
    scope: 'all',
    titleEn: 'Fast Battery Drain / Overheating',
    titleKm: 'អស់ថ្មលឿន / ទូរស័ព្ទក្តៅខ្លាំង',
    symptomEn: 'Warm idle temperature or rapid % drops during light use.',
    symptomKm: 'ម៉ាស៊ីនក្តៅទោះមិនសូវប្រើ ឬភាគរយថ្មធ្លាក់លឿន។',
    steps: [
      { id: 'oh-1', en: 'Check Battery usage screen for runaway apps, stuck cloud sync, or high background GPS.', km: 'មើលក្នុង Battery Usage រកកម្មវិធីស៊ីថ្មខុសប្រក្រតី ឬ GPS ដើរជាប់។' },
      { id: 'oh-2', en: 'Toggle Airplane Mode for 30s to test if weak cellular signal is draining the modem.', km: 'បើក Airplane Mode 30 វិនាទី ដើម្បីដឹងថាតើសេវាខ្សោយធ្វើឱ្យក្តៅឬអត់។' },
      { id: 'oh-3', en: 'Keep at least 15% free internal storage so OS indexing and cache stay healthy.', km: 'ទុកទំហំផ្ទុកទំនេរយ៉ាងតិច 15% ដើម្បីកុំឱ្យ OS គាំង និងក្តៅ។' },
      { id: 'oh-4', en: 'Inspect back glass / screen frame for any lift—a swollen battery requires immediate safe replacement.', km: 'ពិនិត្យខ្នងក្រោយ ឬអេក្រង់ថាតើហើបឬអត់ (បើថ្មប៉ោងត្រូវប្តូរចេញជាបន្ទាន់)។' },
    ],
  },
  {
    id: 'sym-water',
    scope: 'all',
    titleEn: 'Water / Liquid Exposure First-Aid',
    titleKm: 'ទូរស័ព្ទ/iPad ចូលទឹក (វិធីសង្គ្រោះបឋម)',
    symptomEn: 'Exposed to rain, splash, or liquid near ports/speakers.',
    symptomKm: 'ត្រូវទឹកភ្លៀង ឬធ្លាក់ចូលទឹកជិតរន្ធសាក និង Speaker។',
    steps: [
      { id: 'wt-1', en: 'Power OFF immediately and do NOT plug in a charger or press keys repeatedly.', km: 'បិទម៉ាស៊ីនភ្លាមៗ! កុំដោតសាកថ្មជាដាច់ខាត។' },
      { id: 'wt-2', en: 'Remove SIM tray, SD card, and protective case. Gently blot liquid port-down.', km: 'ដកថាស SIM, កាត SD និងស្រោមទូរស័ព្ទចេញ ហើយផ្កាប់រន្ធសាកចុះក្រោម។' },
      { id: 'wt-3', en: 'Skip rice bags and hair dryers! Use cool airflow (fan) + silica gel packets for 24–48 hours.', km: 'កុំដាក់អង្ករ និងកុំផ្លុំខ្យល់ក្តៅ! ប្រើកង្ហារខ្យល់ត្រជាក់ ឬកញ្ចប់ Silica Gel ទុក 24–48 ម៉ោង។' },
      { id: 'wt-4', en: 'Once dry, play the Speaker Test Tone in CyberVerse to inspect muffled water-logged speakers.', km: 'ពេលស្ងួតហើយ ប្រើ Speaker Test Tone ដើម្បីពិនិត្យសំឡេង Speaker។' },
    ],
  },
];

export const PC_REPAIR_SYMPTOMS: PcRepairSymptom[] = [
  {
    id: 'pc-system-corrupt',
    osFamilies: ['windows', 'macos', 'linux', 'other'],
    severity: 'critical',
    titleEn: 'BSOD / Kernel Panic / Corrupted OS Files',
    titleKm: 'អេក្រង់ខៀវ (BSOD) / Kernel Panic / ឯកសារប្រព័ន្ធខូច',
    symptomEn: 'Random crashes, update rollback errors, or missing system libraries.',
    symptomKm: 'ម៉ាស៊ីនគាំងអេក្រង់ខៀវ Restart ខ្លួនឯង ឬ Update បរាជ័យ។',
    steps: [
      { id: 'pcs-1', en: 'Disconnect non-essential USB hubs/drives and note the exact stop code (e.g. CRITICAL_PROCESS_DIED).', km: 'ដកឧបករណ៍ USB មិនចាំបាច់ចេញ ហើយកត់ឈ្មោះ Error Code។' },
      { id: 'pcs-2', en: 'Back up critical user files to an external drive before running system repair commands.', km: 'Backup ឯកសារសំខាន់ៗទៅ Drive ខាងក្រៅជាមុនសិន។' },
      { id: 'pcs-3', en: 'Run the OS integrity repair commands below in an Administrator/root terminal and reboot.', km: 'ដំណើរការពាក្យបញ្ជាជួសជុល OS ខាងក្រោមក្នុង Admin Terminal រួច Restart។' },
    ],
    commands: [
      {
        id: 'pc-win-dism',
        osFamily: 'windows',
        labelEn: 'Repair Windows Component Store (DISM)',
        labelKm: 'ជួសជុលរូបភាពប្រព័ន្ធ Windows (DISM)',
        command: 'DISM /Online /Cleanup-Image /RestoreHealth',
        requiresAdmin: true,
      },
      {
        id: 'pc-win-sfc',
        osFamily: 'windows',
        labelEn: 'Scan & Fix Corrupted System Files (SFC)',
        labelKm: 'ស្កេន និងជួសជុលឯកសារប្រព័ន្ធ Windows (SFC)',
        command: 'sfc /scannow',
        requiresAdmin: true,
      },
      {
        id: 'pc-mac-disk',
        osFamily: 'macos',
        labelEn: 'Verify macOS Startup Volume Integrity',
        labelKm: 'ពិនិត្យសុខភាព Drive macOS',
        command: 'diskutil verifyVolume /',
        requiresAdmin: false,
      },
      {
        id: 'pc-lin-dpkg',
        osFamily: 'linux',
        labelEn: 'Repair Broken Debian/Ubuntu Packages',
        labelKm: 'ជួសជុល Package ខូចលើ Ubuntu/Debian',
        command: 'sudo dpkg --configure -a && sudo apt --fix-broken install',
        requiresAdmin: true,
      },
      {
        id: 'pc-lin-journal',
        osFamily: 'linux',
        labelEn: 'Read Critical Errors From Current Boot',
        labelKm: 'មើល Error ធ្ងន់ធ្ងរក្នុង Boot នេះ',
        command: 'journalctl -p 3 -xb',
        requiresAdmin: false,
      },
      {
        id: 'pc-oth-bsd',
        osFamily: 'other',
        labelEn: 'Check Package Integrity (FreeBSD / Unix)',
        labelKm: 'ពិនិត្យ Package លើ FreeBSD / Unix',
        command: 'pkg check -da && pkg audit -F',
        requiresAdmin: false,
      },
    ],
  },
  {
    id: 'pc-network-drop',
    osFamilies: ['windows', 'macos', 'linux', 'other'],
    severity: 'quick',
    titleEn: 'No Internet / Wi-Fi Keeps Dropping / DNS Error',
    titleKm: 'អត់អ៊ីនធឺណិត / Wi-Fi ដាច់ៗ / បញ្ហា DNS',
    symptomEn: 'Connected to router but websites fail to load or show DNS errors.',
    symptomKm: 'ភ្ជាប់ Wi-Fi បានតែបើកវេបសាយមិនចេញ ឬឡើង DNS Error។',
    steps: [
      { id: 'pcn-1', en: 'Test if another phone on the same Wi-Fi has internet to isolate router vs PC issue.', km: 'តេស្តទូរស័ព្ទលើ Wi-Fi ដូចគ្នា ដើម្បីដឹងថាខូច Router ឬកុំព្យូទ័រ។' },
      { id: 'pcn-2', en: 'Check system clock/date (wrong time breaks HTTPS/TLS certificates).', km: 'ពិនិត្យម៉ោង និងថ្ងៃខែកុំព្យូទ័រ (ម៉ោងខុសធ្វើឱ្យ HTTPS មិនដើរ)។' },
      { id: 'pcn-3', en: 'Flush DNS cache and reset the network stack using the safe commands below.', km: 'សម្អាត DNS Cache និង Reset Network តាមពាក្យបញ្ជាខាងក្រោម។' },
    ],
    commands: [
      {
        id: 'pc-win-net',
        osFamily: 'windows',
        labelEn: 'Reset Winsock & Flush DNS Cache',
        labelKm: 'Reset Winsock & សម្អាត DNS',
        command: 'ipconfig /flushdns && netsh winsock reset',
        requiresAdmin: true,
      },
      {
        id: 'pc-mac-dns',
        osFamily: 'macos',
        labelEn: 'Flush macOS DNS Cache',
        labelKm: 'សម្អាត DNS Cache លើ macOS',
        command: 'sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder',
        requiresAdmin: true,
      },
      {
        id: 'pc-lin-dns',
        osFamily: 'linux',
        labelEn: 'Restart NetworkManager & Flush DNS',
        labelKm: 'Restart NetworkManager & សម្អាត DNS',
        command: 'sudo systemctl restart NetworkManager && resolvectl flush-caches',
        requiresAdmin: true,
      },
      {
        id: 'pc-oth-route',
        osFamily: 'other',
        labelEn: 'Inspect Active Interfaces & Default Route',
        labelKm: 'ពិនិត្យ Interface និង Gateway',
        command: 'ifconfig -a && netstat -rn',
        requiresAdmin: false,
      },
    ],
  },
  {
    id: 'pc-slow-battery',
    osFamilies: ['windows', 'macos', 'linux', 'other'],
    severity: 'moderate',
    titleEn: 'Slow Boot / Disk Health / Battery Report',
    titleKm: 'ម៉ាស៊ីនយឺត / ពិនិត្យ SSD-HDD / សុខភាពថ្ម Laptop',
    symptomEn: 'Long startup times, loud fan noise, freezing explorer, or short battery life.',
    symptomKm: 'បើកម៉ាស៊ីនយូរ កង្ហារឮខ្លាំង គាំងៗ ឬថ្ម Laptop អស់លឿន។',
    steps: [
      { id: 'pcb-1', en: 'Verify at least 15–20% free disk space on the boot SSD/HDD.', km: 'ទុកទំហំ Disk ទំនេរយ៉ាងតិច 15–20%។' },
      { id: 'pcb-2', en: 'Disable unnecessary startup programs in Task Manager / Login Items / systemd.', km: 'បិទកម្មវិធី Startup មិនចាំបាច់ក្នុង Task Manager ឬ Login Items។' },
      { id: 'pcb-3', en: 'Run the disk SMART or battery diagnostic command below to rule out failing hardware.', km: 'ដំណើរការពាក្យបញ្ជាពិនិត្យ Disk ឬថ្មខាងក្រោម។' },
    ],
    commands: [
      {
        id: 'pc-win-batt',
        osFamily: 'windows',
        labelEn: 'Generate Windows Battery Health HTML Report',
        labelKm: 'បង្កើតរបាយការណ៍សុខភាពថ្ម Laptop',
        command: 'powercfg /batteryreport /output "$env:USERPROFILE\\Desktop\\battery-report.html"',
        requiresAdmin: false,
      },
      {
        id: 'pc-win-chk',
        osFamily: 'windows',
        labelEn: 'Online Disk Health Check (chkdsk /scan)',
        labelKm: 'ពិនិត្យកំហុស Hard Drive/SSD',
        command: 'chkdsk C: /scan',
        requiresAdmin: true,
      },
      {
        id: 'pc-mac-batt',
        osFamily: 'macos',
        labelEn: 'Check Mac Battery Cycle & Health',
        labelKm: 'ពិនិត្យ Cycle & ស្ថានភាពថ្ម Mac',
        command: 'system_profiler SPPowerDataType | grep -E "Cycle|Condition|Maximum"',
        requiresAdmin: false,
      },
      {
        id: 'pc-mac-brew',
        osFamily: 'macos',
        labelEn: 'Audit macOS Developer/CLI Environment',
        labelKm: 'ពិនិត្យបញ្ហា Homebrew លើ macOS',
        command: 'brew doctor',
        requiresAdmin: false,
      },
      {
        id: 'pc-lin-smart',
        osFamily: 'linux',
        labelEn: 'Check Failed Services & SMART Drive Status',
        labelKm: 'ពិនិត្យ Service បរាជ័យ & សុខភាព SSD',
        command: 'systemctl --failed && sudo smartctl -H /dev/sda',
        requiresAdmin: true,
      },
      {
        id: 'pc-oth-top',
        osFamily: 'other',
        labelEn: 'Check Disk Free Space & Load Average',
        labelKm: 'ពិនិត្យទំហំ Disk & CPU Load',
        command: 'df -h && uptime',
        requiresAdmin: false,
      },
    ],
  },
];

export function getBrandById(id: RepairDeviceBrandId): UniversalDeviceBrand {
  return (
    UNIVERSAL_DEVICE_BRANDS.find((b) => b.id === id) ?? UNIVERSAL_DEVICE_BRANDS[0]
  );
}

export function getPcSymptomsForOs(osFamily: OsFamily): PcRepairSymptom[] {
  return PC_REPAIR_SYMPTOMS.filter((s) => s.osFamilies.includes(osFamily));
}

export function getPcCommandsForSymptomAndOs(
  symptom: PcRepairSymptom,
  osFamily: OsFamily
): PcRepairSymptom['commands'] {
  return symptom.commands.filter((c) => c.osFamily === osFamily);
}

export function buildRepairTicketCsv(ticket: RepairTicketInput): string {
  const created = ticket.createdAt ?? new Date().toISOString();
  const header = [
    'CreatedAt',
    'Category',
    'BrandOrOS',
    'Model',
    'SerialOrIMEI_Last4',
    'Symptom',
    'CompletedStepsCount',
    'CompletedSteps',
    'TechnicianNotes',
  ].join(',');

  const row = [
    escapeCsvCell(created),
    escapeCsvCell(ticket.deviceCategory),
    escapeCsvCell(ticket.brandOrOs),
    escapeCsvCell(ticket.model || 'Unspecified'),
    escapeCsvCell((ticket.serialLast4 ?? '').slice(-4)),
    escapeCsvCell(ticket.symptomTitle),
    escapeCsvCell(String(ticket.completedSteps.length)),
    escapeCsvCell(ticket.completedSteps.join(' | ')),
    escapeCsvCell(ticket.technicianNotes),
  ].join(',');

  return `${header}\n${row}`;
}
