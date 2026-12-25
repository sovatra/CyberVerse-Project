import type { EndpointRiskLevel, Language } from './types';

export interface CyberVerseCopy {
  landing: {
    navSystems: string;
    navEndpoint: string;
    navSuite: string;
    navSignIn: string;
    kicker: string;
    headline: string;
    subhead: string;
    signInBtn: string;
    guestBtn: string;
    guestNote: string;
    globeCaption: string;
    mapCaption: string;
    viewGlobe3D: string;
    viewWorldMap: string;
    styleSatellite: string;
    styleTactical: string;
    pauseGlobe: string;
    resumeGlobe: string;
    metrics: Array<{ label: string; value: string; note: string }>;
    endpointSectionTitle: string;
    endpointSectionDesc: string;
    endpointHighlights: string[];
    suiteSectionTitle: string;
    suiteSectionDesc: string;
    suiteHighlights: string[];
    commandHubTitle: string;
    commandHubDesc: string;
    commandHubHighlights: string[];
    mobileSectionTitle: string;
    mobileSectionDesc: string;
    mobileHighlights: string[];
    footerNote: string;
  };
  auth: {
    signInTab: string;
    createTab: string;
    modalGuestTitle: string;
    modalGuestDesc: string;
    nameLabel: string;
    emailLabel: string;
    passwordLabel: string;
    roleLabel: string;
    submitSignIn: string;
    submitCreate: string;
    demoHintTitle: string;
    demoFillBtn: string;
    close: string;
    guestBadge: string;
    loginRequired: string;
    signOut: string;
    globalHub: string;
  };
  endpoint: {
    deviceSelectorTitle: string;
    deviceSelectorSub: string;
    permissionTitle: string;
    permissionSubtitle: string;
    permissionNote: string;
    permissionScopes: Array<{ title: string; desc: string }>;
    authorizeBtn: string;
    declineBtn: string;
    permissionDeclinedMsg: string;
    tabScanner: string;
    tabLocalFile: string;
    tabHardening: string;
    tabVault: string;
    quickScanBtn: string;
    deepScanBtn: string;
    scanningText: string;
    deleteAllCriticalBtn: string;
    healthScoreLabel: string;
    activeThreatsLabel: string;
    quarantinedLabel: string;
    deletedLabel: string;
    riskLabels: Record<EndpointRiskLevel, string>;
    riskActionHints: Record<EndpointRiskLevel, string>;
    filterAll: string;
    quarantineBtn: string;
    deleteBtn: string;
    restoreBtn: string;
    purgeBtn: string;
    confirmDeleteTitle: string;
    confirmDeleteDesc: string;
    confirmDeleteBtn: string;
    cancelBtn: string;
    localFileTitle: string;
    localFileSub: string;
    localFilePickBtn: string;
    localFilePrivacy: string;
    hardeningTitle: string;
    hardeningSub: string;
    persistenceTitle: string;
    disableEntryBtn: string;
    enableEntryBtn: string;
    processTitle: string;
    terminateBtn: string;
    vaultTitle: string;
    vaultEmpty: string;
    osNames: {
      windows: string;
      macos: string;
      linux: string;
      other: string;
    };
  };
}

const EN_COPY: CyberVerseCopy = {
  landing: {
    navSystems: 'Global Systems',
    navEndpoint: 'Endpoint Shield',
    navSuite: 'SOC Suite',
    navSignIn: 'Sign In',
    kicker: 'Cross-Platform Cyber Defense & Field Ops',
    headline: 'Unified Endpoint Protection, Field Repairs & SOC Defense.',
    subhead:
      'Defend websites, APIs, and personal devices from autonomous AI attackers with AEGIS ZERO. Package standalone native apps for Windows (.exe), Fedora Linux (.rpm / .AppImage), and macOS (.dmg), test WiFi via Speedtest & MPTC APIs, run 43 safe repairs, and customize across 12 logos (#04 Orbital Core Sphere default).',
    signInBtn: 'Sign In to CyberVerse',
    guestBtn: 'Explore as Guest',
    guestNote:
      'Guest mode opens diagnostics and calculators right away with local saving. Sign in to sync workspaces to the cloud, customize alert rules, delete flagged files, and export PDF reports.',
    globeCaption: 'Realistic 3D Earth · Drag to rotate · Scroll to zoom · Click a hub to focus',
    mapCaption: 'Real World Map (Natural Earth) · Drag to pan · Scroll to zoom · Hover any country',
    viewGlobe3D: '3D Earth',
    viewWorldMap: 'World Map',
    styleSatellite: 'Satellite',
    styleTactical: 'Dark Atlas',
    pauseGlobe: 'Pause',
    resumeGlobe: 'Rotate',
    metrics: [
      { label: 'Anti-AI Defense Probes', value: 'AEGIS', note: 'Live URL, logs & prompt guard' },
      { label: 'Native Desktop Formats', value: '5', note: '.exe · .rpm · .AppImage · .deb · .dmg' },
      { label: 'Zero-Data-Loss Repairs', value: '43', note: 'Win PS · Fedora/Linux · macOS' },
      { label: 'SOC Tools & Brand Logos', value: '9 / 12', note: 'Speedtest, TLS, SQLi & #04 Logo' },
    ],
    endpointSectionTitle: '01. CyberVerse Endpoint Shield',
    endpointSectionDesc:
      'Request explicit permission before connecting to any device. Run quick or deep rootkit sweeps, classify suspicious files across four risk tiers, inspect real local file SHA-256 hashes in your browser, and approve every file deletion before it executes.',
    endpointHighlights: [
      'Windows, macOS, Linux & appliance OS profiles',
      'Mandatory permission consent before every action',
      'Risk-ranked files: Low, Medium, High, Critical',
      '100% private in-browser SHA-256 & entropy scan',
    ],
    commandHubTitle: '02. System Command Hub (43 Safe Repairs)',
    commandHubDesc:
      'Built for IT support and field engineers: search 43 non-destructive repairs in English or Khmer, launch commands with permission verification, inspect real file magic bytes (MZ, ELF, APK) against fake .pdf.exe traps, import OS JSON diagnostic snapshots, and save tickets, IPv4 presets, and CCTV site profiles.',
    commandHubHighlights: [
      '43 Zero-Data-Loss repairs with Run & permission prompt',
      'Magic-byte spoofing & double-extension detector',
      'OS script generator + JSON diagnostic importer',
      'IPv4 CIDR/RJ45 & CCTV/RTSP/PoE calculators',
    ],
    mobileSectionTitle: '03. Mobile Shield & Repair Hub',
    mobileSectionDesc:
      'Diagnose iPhone, iPad, and Android security posture with permission-first checklists, privacy hardening guides, battery/storage optimization steps, and saved Wi-Fi hygiene.',
    mobileHighlights: [
      'iOS, iPadOS & Android posture checks',
      'Permission risk review & hardening checklist',
      'Guided repair workflow with progress sync',
      'Cross-device responsive mobile dock',
    ],
    suiteSectionTitle: '04. Unified SOC Defense Suite (9 Tools)',
    suiteSectionDesc:
      'All 9 specialized security tools organized cleanly inside one Liquid Glass hub — pivot smoothly between live threat streams, GeoIP threat heatmaps, port audits, SSL/TLS grading, SQLi detection, email/password forensics, alert rules, and executive PDF reports.',
    suiteHighlights: [
      'Overview, live threat stream & critical alerts',
      '3D Earth, World Map & continent GeoIP heatmap',
      'Vulnerability, port, TLS & SQLi engines',
      'Hygiene forensics, alert rules & PDF reports',
    ],
    footerNote: 'CyberVerse · Permission-first cross-platform security diagnostics and field operations.',
  },
  auth: {
    signInTab: 'Sign In',
    createTab: 'Create Account',
    modalGuestTitle: 'Sign In Required for This Action',
    modalGuestDesc:
      'You are currently exploring in Guest Mode. Sign in or create a local CyberVerse account to unlock file deletion, quarantine actions, alert rule management, and PDF report exports.',
    nameLabel: 'Full Name',
    emailLabel: 'Email Address',
    passwordLabel: 'Password',
    roleLabel: 'Security Role',
    submitSignIn: 'Sign In',
    submitCreate: 'Create Account & Enter',
    demoHintTitle: 'Local offline operator credentials',
    demoFillBtn: 'Fill Local Operator',
    close: 'Close',
    guestBadge: 'Guest Mode',
    loginRequired: 'Login required',
    signOut: 'Sign Out',
    globalHub: 'Global Hub',
  },
  endpoint: {
    deviceSelectorTitle: 'Managed Computer Systems',
    deviceSelectorSub: 'Supports Windows, macOS, Linux, and other operating systems',
    permissionTitle: 'Device Security Permission Request',
    permissionSubtitle:
      'Before CyberVerse inspects this device, explicit authorization is required from the device owner.',
    permissionNote:
      'Transparent security mode: live OS host & browser hardware telemetry is paired with real in-browser SHA-256 local file inspection. Nothing is uploaded outside your device.',
    permissionScopes: [
      {
        title: 'Deep File System & Hidden Sector Audit',
        desc: 'Scan temp folders, hidden directories, drivers, and system libraries for malware signatures.',
      },
      {
        title: 'Kernel, Startup & Persistence Inspection',
        desc: 'Review Windows Run keys, macOS LaunchAgents, Linux ld.so.preload hooks, and cron entries.',
      },
      {
        title: 'Active Process & Socket Monitoring',
        desc: 'Inspect suspicious high-CPU processes and unexpected outbound network connections.',
      },
      {
        title: 'Permission-Based Quarantine & Deletion',
        desc: 'Every suspicious file removal asks for your explicit approval before taking action.',
      },
    ],
    authorizeBtn: 'Authorize & Connect Device',
    declineBtn: 'Decline Access',
    permissionDeclinedMsg:
      'Access denied for this device. Authorization is required before CyberVerse can scan or manage system security.',
    tabScanner: 'Malware & File Scanner',
    tabLocalFile: 'Local File SHA-256 Check',
    tabHardening: 'System & Startup Audit',
    tabVault: 'Processes & Quarantine',
    quickScanBtn: 'Quick Scan',
    deepScanBtn: 'Full Deep Scan',
    scanningText: 'Scanning system layers and persistence hooks...',
    deleteAllCriticalBtn: 'Delete All Critical',
    healthScoreLabel: 'Device Health',
    activeThreatsLabel: 'Active Findings',
    quarantinedLabel: 'Quarantined',
    deletedLabel: 'Removed Files',
    riskLabels: {
      critical: 'Critical · Delete Immediately',
      high: 'High Risk',
      medium: 'Medium Risk',
      low: 'Low Risk',
    },
    riskActionHints: {
      critical: 'Immediate removal recommended',
      high: 'Quarantine or remove',
      medium: 'Review and clean',
      low: 'Optional cleanup',
    },
    filterAll: 'All Risks',
    quarantineBtn: 'Quarantine',
    deleteBtn: 'Delete File',
    restoreBtn: 'Restore',
    purgeBtn: 'Delete Permanently',
    confirmDeleteTitle: 'Confirm File Deletion Permission',
    confirmDeleteDesc:
      'CyberVerse needs your permission before deleting the selected suspicious file(s) from this device record.',
    confirmDeleteBtn: 'Authorize & Delete',
    cancelBtn: 'Cancel',
    localFileTitle: 'Real Local File Security Inspector',
    localFileSub:
      'Select any file from your computer to compute its real SHA-256 fingerprint, byte entropy, double-extension risks, and script indicators right inside your browser.',
    localFilePickBtn: 'Choose File to Inspect',
    localFilePrivacy: '100% client-side analysis — your file is never uploaded to any server.',
    hardeningTitle: 'Real-Time Computer Security Controls',
    hardeningSub: 'Manage firewall, real-time protection, disk encryption posture, and OS patches',
    persistenceTitle: 'Deep Startup & Persistence Entries',
    disableEntryBtn: 'Disable Hook',
    enableEntryBtn: 'Re-enable',
    processTitle: 'Running Processes & Network Sockets',
    terminateBtn: 'Terminate',
    vaultTitle: 'Isolated Quarantine Vault',
    vaultEmpty: 'No files are currently in quarantine for this device.',
    osNames: {
      windows: 'Windows',
      macos: 'macOS',
      linux: 'Linux',
      other: 'Other OS',
    },
  },
};

const KM_COPY: CyberVerseCopy = {
  landing: {
    navSystems: 'ប្រព័ន្ធសកល',
    navEndpoint: 'ការពារកុំព្យូទ័រ',
    navSuite: 'បណ្តុំឧបករណ៍ SOC',
    navSignIn: 'ចូលប្រើប្រាស់',
    kicker: 'វេទិកាការពារសាយប័រ & ប្រតិបត្តិការបច្ចេកទេស',
    headline: 'ការពារប្រព័ន្ធ ជួសជុលឧបករណ៍ និងមជ្ឈមណ្ឌល SOC ក្នុងកន្លែងតែមួយ។',
    subhead:
      'ការពារ Website, API និងឧបករណ៍ផ្ទាល់ខ្លួនពីការវាយប្រហារដោយ AI ស្វ័យប្រវត្តិជាមួយ AEGIS ZERO។ បង្កើតកម្មវិធីដំឡើងពិតសម្រាប់ Windows (.exe), Fedora Linux (.rpm / .AppImage), និង macOS (.dmg), វាស់ល្បឿន WiFi (Speedtest & MPTC), ជួសជុលសុវត្ថិភាព 43 មុខ, និងប្តូរឡូហ្គោបាន 12 ម៉ូដ (លំនាំដើម #04 Orbital Core Sphere)។',
    signInBtn: 'ចូលប្រើ CyberVerse (Login)',
    guestBtn: 'សាកប្រើជា Guest',
    guestNote:
      'មុខងារ Guest អនុញ្ញាតឱ្យប្រើឧបករណ៍ពិនិត្យ និងរក្សាទុកក្នុងម៉ាស៊ីនភ្លាមៗ។ ចូលប្រើគណនីដើម្បី Sync ទៅ Cloud កំណត់ច្បាប់ជូនដំណឹង លុបឯកសារសង្ស័យ និងទាញយករបាយការណ៍ PDF។',
    globeCaption: 'ផែនដី 3D ពិតប្រាកដ · ទាញដើម្បីបង្វិល · រមូរដើម្បីពង្រីក · ចុចមជ្ឈមណ្ឌលដើម្បីមើល',
    mapCaption: 'ផែនទីពិភពលោកពិត (Natural Earth) · ទាញដើម្បីផ្លាស់ទី · ដាក់ Mouse លើប្រទេសណាមួយ',
    viewGlobe3D: 'ផែនដី 3D',
    viewWorldMap: 'ផែនទីពិភពលោក',
    styleSatellite: 'រូបភាពផ្កាយរណប',
    styleTactical: 'ផែនទីងងឹត',
    pauseGlobe: 'ផ្អាក',
    resumeGlobe: 'បង្វិល',
    metrics: [
      { label: 'ការពារប្រឆាំង AI Hack', value: 'AEGIS', note: 'ស្កេន URL, Logs & Prompt Guard' },
      { label: 'ទម្រង់ដំឡើង Native App', value: '5', note: '.exe · .rpm · .AppImage · .deb · .dmg' },
      { label: 'មុខងារជួសជុលសុវត្ថិភាព', value: '43', note: 'Win PS · Fedora/Linux · macOS' },
      { label: 'ឧបករណ៍ SOC & ឡូហ្គោ', value: '9 / 12', note: 'Speedtest, TLS, SQLi & #04' },
    ],
    endpointSectionTitle: '01. ឧបករណ៍ការពារប្រព័ន្ធកុំព្យូទ័រ (Endpoint Shield)',
    endpointSectionDesc:
      'សុំការអនុញ្ញាតពីឧបករណ៍ជាមុនសិន រួចស្កេនរកមេរោគ និង Rootkit ជ្រៅៗលើ Windows, macOS, Linux និង OS ផ្សេងៗ។ ចែកកម្រិតឯកសារសង្ស័យជា 4 កម្រិត និងពិនិត្យ SHA-256 ផ្ទាល់ក្នុង Browser ដោយសុវត្ថិភាព។',
    endpointHighlights: [
      'គាំទ្រ Windows, macOS, Linux និង OS ផ្សេងៗ',
      'សុំការអនុញ្ញាតពី Device ជាមុនរាល់ពេលដំណើរការ',
      'ចែកកម្រិតឯកសារ៖ ទាប, មធ្យម, ខ្ពស់, ធ្ងន់ធ្ងរ',
      'ពិនិត្យ SHA-256 និង Entropy ផ្ទាល់ក្នុងម៉ាស៊ីន',
    ],
    commandHubTitle: '02. មជ្ឈមណ្ឌលបច្ចេកទេស (43 មុខងារជួសជុល)',
    commandHubDesc:
      'បង្កើតឡើងសម្រាប់អ្នកបច្ចេកទេស IT និងសន្តិសុខ៖ ស្វែងរកមុខងារជួសជុល 43 មុខជាភាសាខ្មែរ/EN ចុចដំណើរការដោយសុំការអនុញ្ញាតជាមុន ពិនិត្យ Magic Bytes (MZ, ELF, APK) ប្រឆាំងឯកសារក្លែងក្លាយ .pdf.exe នាំចូល JSON Diagnostics និងរក្សាទុក Ticket/Subnet/CCTV។',
    commandHubHighlights: [
      '43 មុខងារជួសជុលសុវត្ថិភាព មានប៊ូតុងដំណើរការ',
      'រកមើលឯកសារក្លែងបន្លំ Magic Bytes & .pdf.exe',
      'បង្កើត Script វិភាគ OS និងនាំចូលលទ្ធផល JSON',
      'គណនា IPv4 CIDR/RJ45 និង CCTV/RTSP/PoE',
    ],
    mobileSectionTitle: '03. មជ្ឈមណ្ឌលការពារ & ជួសជុលទូរស័ព្ទ',
    mobileSectionDesc:
      'ត្រួតពិនិត្យសុវត្ថិភាព iPhone, iPad និង Android តាមរយៈបញ្ជីផ្ទៀងផ្ទាត់សិទ្ធិ ការណែនាំពង្រឹងសុវត្ថិភាព ជំហានជួសជុល និងការពិនិត្យ Wi-Fi។',
    mobileHighlights: [
      'គាំទ្រ iOS, iPadOS និង Android',
      'ពិនិត្យហានិភ័យសិទ្ធិកម្មវិធី & Hardening',
      'ជំហានជួសជុលតាមលំដាប់ មានរក្សាទុកវឌ្ឍនភាព',
      'រចនាសមស្របនឹងអេក្រង់ទូរស័ព្ទ & Tablet',
    ],
    suiteSectionTitle: '04. បណ្តុំឧបករណ៍ SOC ទាំងអស់ (9 ឧបករណ៍)',
    suiteSectionDesc:
      'រាល់ឧបករណ៍សន្តិសុខទាំង 9 ត្រូវបានរៀបចំយ៉ាងមានរបៀបក្នុងប្រអប់ Liquid Glass តែមួយ ដើម្បីងាយស្រួលតាមដាន 24/7 រួមមាន ផែនទីកម្តៅ GeoIP, វិភាគ TLS, SQLi, សវនកម្មច្រកបណ្តាញ និងរបាយការណ៍ PDF។',
    suiteHighlights: [
      'ទិដ្ឋភាពរួម លំហូរការគំរាមកំហែង & ដំណឹងបន្ទាន់',
      'ផែនដី 3D, ផែនទីពិភពលោក & ស្រទាប់កម្តៅ GeoIP',
      'ស្កេនចំណុចខ្សោយ ច្រកបណ្តាញ TLS & SQLi',
      'ឧបករណ៍ពាក្យសម្ងាត់/អ៊ីមែល ច្បាប់ដំណឹង & PDF',
    ],
    footerNote: 'CyberVerse · វេទិកាសន្តិសុខ និងប្រតិបត្តិការបច្ចេកទេសដែលសុំការអនុញ្ញាតជាមុនជានិច្ច។',
  },
  auth: {
    signInTab: 'ចូលប្រើ (Sign In)',
    createTab: 'បង្កើតគណនីថ្មី',
    modalGuestTitle: 'ត្រូវការ Login ជាមុនដើម្បីប្រើមុខងារនេះ',
    modalGuestDesc:
      'អ្នកកំពុងសាកប្រើជា Guest។ សូម Login ឬបង្កើតគណនី User ដើម្បីអាចលុបឯកសារមេរោគ បើកការកំណត់ច្បាប់ជូនដំណឹង និងទាញយករបាយការណ៍ PDF បាន។',
    nameLabel: 'ឈ្មោះពេញ',
    emailLabel: 'អាសយដ្ឋានអ៊ីមែល',
    passwordLabel: 'ពាក្យសម្ងាត់',
    roleLabel: 'តួនាទីសុវត្ថិភាព',
    submitSignIn: 'ចូលប្រើប្រាស់',
    submitCreate: 'បង្កើតគណនី & ចូលប្រើ',
    demoHintTitle: 'គណនីប្រតិបត្តិការក្នុងម៉ាស៊ីន',
    demoFillBtn: 'បំពេញគណនីក្នុងម៉ាស៊ីន',
    close: 'បិទ',
    guestBadge: 'Guest Mode',
    loginRequired: 'ត្រូវ Login',
    signOut: 'ចាកចេញ',
    globalHub: 'ទំព័រផែនដីសកល',
  },
  endpoint: {
    deviceSelectorTitle: 'ប្រព័ន្ធកុំព្យូទ័រដែលបានភ្ជាប់',
    deviceSelectorSub: 'គាំទ្រ Windows, macOS, Linux និងប្រព័ន្ធប្រតិបត្តិការផ្សេងៗ',
    permissionTitle: 'សំណើសុំការអនុញ្ញាតពីឧបករណ៍',
    permissionSubtitle:
      'មុនពេល CyberVerse ចូលឆែក និងការពារសុវត្ថិភាពលើកុំព្យូទ័រនេះ ត្រូវការការអនុញ្ញាតពីម្ចាស់ឧបករណ៍ជាមុនសិន។',
    permissionNote:
      'របៀបដំណើរការប្រកបដោយតម្លាភាព៖ ទិន្នន័យពិតពី Host OS និង Browser រួមជាមួយឧបករណ៍ពិនិត្យ SHA-256 ឯកសារពិតផ្ទាល់ក្នុង Browser ដោយមិនបញ្ជូនទិន្នន័យចេញក្រៅឡើយ។',
    permissionScopes: [
      {
        title: 'ឆែកមើលឯកសារ និងតំបន់លាក់ខ្លួនកម្រិតជ្រៅ',
        desc: 'ស្កេនរកមេរោគ ឯកសារលាក់ខ្លួន Driver និងបណ្ណាល័យប្រព័ន្ធ។',
      },
      {
        title: 'ពិនិត្យ Kernel, Startup & Persistence',
        desc: 'ត្រួតពិនិត្យ Windows Run keys, macOS LaunchAgents, Linux preload hooks និង cron។',
      },
      {
        title: 'តាមដានដំណើរការ (Processes) និងការភ្ជាប់បណ្តាញ',
        desc: 'រកមើលកម្មវិធីសង្ស័យដែលប្រើ CPU ខ្ពស់ ឬភ្ជាប់ទៅកាន់ IP មិនស្គាល់។',
      },
      {
        title: 'សុំការអនុញ្ញាតមុនពេលដាក់ដាច់ដោយឡែក ឬលុបឯកសារ',
        desc: 'រាល់ការលុបឯកសារសង្ស័យ នឹងសួរការបញ្ជាក់ពីអ្នកប្រើប្រាស់ជាមុនជានិច្ច។',
      },
    ],
    authorizeBtn: 'អនុញ្ញាត & ភ្ជាប់ឧបករណ៍',
    declineBtn: 'បដិសេធការចូល',
    permissionDeclinedMsg:
      'ការអនុញ្ញាតត្រូវបានបដិសេធ។ ត្រូវការការអនុញ្ញាតពីឧបករណ៍ជាមុន ទើប CyberVerse អាចស្កេន និងការពារបាន។',
    tabScanner: 'ស្កេនមេរោគ & ឯកសារ',
    tabLocalFile: 'ឆែកឯកសារពិត (SHA-256)',
    tabHardening: 'ប្រព័ន្ធ & Startup',
    tabVault: 'ដំណើរការ & កន្លែងឃុំឯកសារ',
    quickScanBtn: 'ស្កេនរហ័ស',
    deepScanBtn: 'ស្កេនកម្រិតជ្រៅ (Deep Scan)',
    scanningText: 'កំពុងស្កេនប្រព័ន្ធ និងឯកសារលាក់ខ្លួន...',
    deleteAllCriticalBtn: 'លុបកម្រិតធ្ងន់ធ្ងរទាំងអស់',
    healthScoreLabel: 'សុខភាពឧបករណ៍',
    activeThreatsLabel: 'ឯកសារសង្ស័យសកម្ម',
    quarantinedLabel: 'ដាក់ដាច់ដោយឡែក',
    deletedLabel: 'បានលុបរួច',
    riskLabels: {
      critical: 'ធ្ងន់ធ្ងរ · ត្រូវលុបជាបន្ទាន់',
      high: 'ហានិភ័យខ្ពស់',
      medium: 'ហានិភ័យមធ្យម',
      low: 'ហានិភ័យទាប',
    },
    riskActionHints: {
      critical: 'គួរលុបចោលជាបន្ទាន់',
      high: 'ដាក់ដាច់ដោយឡែក ឬលុប',
      medium: 'ពិនិត្យ និងសម្អាត',
      low: 'អាចសម្អាតតាមតម្រូវការ',
    },
    filterAll: 'គ្រប់កម្រិត',
    quarantineBtn: 'ឃុំទុកដាច់ដោយឡែក',
    deleteBtn: 'លុបឯកសារ',
    restoreBtn: 'ស្តារឡើងវិញ',
    purgeBtn: 'លុបជារៀងរហូត',
    confirmDeleteTitle: 'សុំការអនុញ្ញាតលុបឯកសារសង្ស័យ',
    confirmDeleteDesc:
      'CyberVerse ត្រូវការការបញ្ជាក់ពីអ្នកជាមុន មុនពេលលុបឯកសារសង្ស័យខាងក្រោមចេញពីឧបករណ៍។',
    confirmDeleteBtn: 'អនុញ្ញាត & លុប',
    cancelBtn: 'បោះបង់',
    localFileTitle: 'ឧបករណ៍ឆែកឯកសារពិតផ្ទាល់លើកុំព្យូទ័រ',
    localFileSub:
      'ជ្រើសរើសឯកសារណាមួយលើកុំព្យូទ័ររបស់អ្នក ដើម្បីគណនាលេខសម្គាល់ SHA-256 កម្រិត Entropy និងសញ្ញាសង្ស័យផ្សេងៗផ្ទាល់ក្នុង Browser។',
    localFilePickBtn: 'ជ្រើសរើសឯកសារដើម្បីឆែក',
    localFilePrivacy: 'វិភាគផ្ទាល់លើឧបករណ៍ 100% — គ្មានការបញ្ជូនឯកសារទៅ Server ឡើយ។',
    hardeningTitle: 'ការគ្រប់គ្រងសុវត្ថិភាពកុំព្យូទ័រ',
    hardeningSub: 'គ្រប់គ្រង Firewall ការការពារពេលវេលាជាក់ស្តែង ការអ៊ិនគ្រីប និងបច្ចុប្បន្នភាព OS',
    persistenceTitle: 'បញ្ជី Startup & Persistence កម្រិតជ្រៅ',
    disableEntryBtn: 'បិទដំណើរការ',
    enableEntryBtn: 'បើកឡើងវិញ',
    processTitle: 'ដំណើរការកំពុងរត់ និងការភ្ជាប់បណ្តាញ',
    terminateBtn: 'បញ្ឈប់',
    vaultTitle: 'កន្លែងរក្សាទុកឯកសារមេរោគដាច់ដោយឡែក',
    vaultEmpty: 'មិនមានឯកសារត្រូវបានឃុំទុកដាច់ដោយឡែកលើឧបករណ៍នេះទេ។',
    osNames: {
      windows: 'Windows',
      macos: 'macOS',
      linux: 'Linux',
      other: 'OS ផ្សេងៗ',
    },
  },
};

export function getCyberVerseCopy(lang: Language): CyberVerseCopy {
  return lang === 'km' ? KM_COPY : EN_COPY;
}
