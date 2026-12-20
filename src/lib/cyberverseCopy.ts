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
    kicker: 'Global Cyber Defense Platform',
    headline: 'Unified Security Systems and Deep Endpoint Protection.',
    subhead:
      'Monitor global defense nodes on a live security globe, inspect Windows, macOS, Linux, and other operating systems for hidden malware, and operate the complete CyberVerse SOC suite from one workspace.',
    signInBtn: 'Sign In to CyberVerse',
    guestBtn: 'Try as Guest',
    guestNote:
      'Guest mode opens monitoring and inspection tools right away. Destructive actions like file deletion, quarantine purge, alert rule editing, and PDF export require signing in.',
    globeCaption: 'Realistic 3D Earth · Drag to rotate · Scroll to zoom · Click a hub to focus',
    mapCaption: 'Real World Map (Natural Earth) · Drag to pan · Scroll to zoom · Hover any country',
    viewGlobe3D: '3D Earth',
    viewWorldMap: 'World Map',
    styleSatellite: 'Satellite',
    styleTactical: 'Dark Atlas',
    pauseGlobe: 'Pause',
    resumeGlobe: 'Rotate',
    metrics: [
      { label: 'Global Defense Hubs', value: '6', note: 'Cross-continental telemetry' },
      { label: 'Supported OS Families', value: '4', note: 'Windows · macOS · Linux · Other' },
      { label: 'Malware Risk Tiers', value: '4', note: 'Low to Critical removal' },
      { label: 'Integrated SOC Tools', value: '8', note: 'Unified under one suite' },
    ],
    endpointSectionTitle: '01. CyberVerse Endpoint Shield',
    endpointSectionDesc:
      'Request explicit permission before connecting to any device. Run quick or deep rootkit sweeps, classify suspicious files across four risk tiers, inspect real local file SHA-256 hashes in your browser, and approve every file deletion before it executes.',
    endpointHighlights: [
      'Windows, macOS, Linux & appliance OS profiles',
      'Mandatory first-time device permission consent',
      'Risk-ranked files: Low, Medium, High, Critical',
      'Real in-browser SHA-256 & byte entropy checker',
    ],
    suiteSectionTitle: '02. Unified SOC Defense Suite',
    suiteSectionDesc:
      'Every previously built CyberVerse tool now sits cleanly inside one collapsible workspace suite so teams can pivot seamlessly between global threat feeds, network maps, vulnerability audits, SSL/TLS grading, SQLi detection, alert rules, and PDF reports.',
    suiteHighlights: [
      'Real-time threat stream & critical event banners',
      '3D Geo-IP attack globe & bandwidth charts',
      'Automated vulnerability, port, TLS & SQLi analyzers',
      'Custom alert rules & exportable PDF reports',
    ],
    footerNote: 'CyberVerse · Browser-safe security diagnostics and posture workbench.',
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
    demoHintTitle: 'Quick demo user credentials',
    demoFillBtn: 'Fill Demo Account',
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
      'Transparent security mode: simulated OS telemetry is paired with real in-browser SHA-256 local file inspection. Nothing is uploaded outside your device.',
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
    kicker: 'វេទិកាការពារសន្តិសុខសាយប័រសកល',
    headline: 'ប្រព័ន្ធសន្តិសុខសកល និងការការពារកុំព្យូទ័រកម្រិតជ្រៅ។',
    subhead:
      'តាមដានប្រព័ន្ធសន្តិសុខជុំវិញពិភពលោកលើផែនដី 3D ទំនើប ត្រួតពិនិត្យ និងកម្ចាត់មេរោគលើ Windows, macOS, Linux និង OS ផ្សេងៗ ព្រមទាំងប្រើប្រាស់បណ្តុំឧបករណ៍ SOC របស់ CyberVerse នៅកន្លែងតែមួយ។',
    signInBtn: 'ចូលប្រើប្រាស់ CyberVerse (Login)',
    guestBtn: 'សាកប្រើដោយមិនចាំបាច់ Login',
    guestNote:
      'មុខងារ Guest អនុញ្ញាតឲ្យសាកមើល និងពិនិត្យទិន្នន័យសុវត្ថិភាពបានភ្លាមៗ។ ប៉ុន្តែមុខងារសំខាន់ៗដូចជា លុបឯកសារមេរោគ កំណត់ច្បាប់ជូនដំណឹង និងទាញយករបាយការណ៍ PDF ត្រូវ Login ជា User សិន។',
    globeCaption: 'ផែនដី 3D ពិតប្រាកដ · ទាញដើម្បីបង្វិល · រមូរដើម្បីពង្រីក · ចុចមជ្ឈមណ្ឌលដើម្បីមើល',
    mapCaption: 'ផែនទីពិភពលោកពិត (Natural Earth) · ទាញដើម្បីផ្លាស់ទី · ដាក់ Mouse លើប្រទេសណាមួយ',
    viewGlobe3D: 'ផែនដី 3D',
    viewWorldMap: 'ផែនទីពិភពលោក',
    styleSatellite: 'រូបភាពផ្កាយរណប',
    styleTactical: 'ផែនទីងងឹត',
    pauseGlobe: 'ផ្អាក',
    resumeGlobe: 'បង្វិល',
    metrics: [
      { label: 'មជ្ឈមណ្ឌលសន្តិសុខសកល', value: '6', note: 'តាមដានជុំវិញពិភពលោក' },
      { label: 'ប្រព័ន្ធប្រតិបត្តិការគាំទ្រ', value: '4', note: 'Windows · macOS · Linux · Other' },
      { label: 'កម្រិតហានិភ័យមេរោគ', value: '4', note: 'ទាប ដល់ ធ្ងន់ធ្ងរលុបបន្ទាន់' },
      { label: 'ឧបករណ៍ SOC រួមបញ្ចូល', value: '8', note: 'បង្រួមចូលជាផ្នែកតែមួយ' },
    ],
    endpointSectionTitle: '01. ឧបករណ៍ការពារប្រព័ន្ធកុំព្យូទ័រ (Endpoint Shield)',
    endpointSectionDesc:
      'សុំការអនុញ្ញាតពីឧបករណ៍ជាមុនសិន រួចស្កេនរកមេរោគ និង Rootkit ជ្រៅៗលើ Windows, macOS, Linux និង OS ផ្សេងៗ។ បង្ហាញឯកសារសង្ស័យតាមកម្រិត ទាប មធ្យម ខ្ពស់ និងធ្ងន់ធ្ងរត្រូវលុបជាបន្ទាន់ ដោយសុំការអនុញ្ញាតមុនពេលលុបជានិច្ច។',
    endpointHighlights: [
      'គាំទ្រ Windows, macOS, Linux និង OS ផ្សេងៗ',
      'សុំការអនុញ្ញាតពី Device ជាមុនពេលចូលឆែក',
      'ចែកកម្រិតឯកសារ៖ ទាប, មធ្យម, ខ្ពស់, ធ្ងន់ធ្ងរ',
      'ពិនិត្យ SHA-256 ឯកសារផ្ទាល់ក្នុង Browser ដោយសុវត្ថិភាព',
    ],
    suiteSectionTitle: '02. បណ្តុំឧបករណ៍ SOC ទាំងអស់',
    suiteSectionDesc:
      'រាល់មុខងារដែលបានបង្កើតពីមុនទាំងអស់ ត្រូវបានបង្រួមចូលក្នុងផ្នែក SOC Defense Suite តែមួយ ដើម្បីងាយស្រួលគ្រប់គ្រង និងតាមដានសុវត្ថិភាព ២៤/៧។',
    suiteHighlights: [
      'លំហូរការគំរាមកំហែង និងការជូនដំណឹងបន្ទាន់ផ្ទាល់',
      'ផែនទី Geo-IP 3D និងក្រាហ្វិក Bandwidth',
      'ស្កេនចំណុចខ្សោយ, ច្រកបណ្តាញ, TLS និង SQLi',
      'ច្បាប់ជូនដំណឹងផ្ទាល់ខ្លួន និងរបាយការណ៍ PDF',
    ],
    footerNote: 'CyberVerse · វេទិកាត្រួតពិនិត្យ និងការពារសុវត្ថិភាពប្រព័ន្ធ។',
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
    demoHintTitle: 'គណនីសាកល្បងរហ័ស',
    demoFillBtn: 'បំពេញគណនីសាកល្បង',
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
      'របៀបដំណើរការប្រកបដោយតម្លាភាព៖ ទិន្នន័យ OS ត្រូវបានសាកល្បងសម្រាប់ការគ្រប់គ្រង រួមជាមួយឧបករណ៍ពិនិត្យ SHA-256 ឯកសារពិតផ្ទាល់ក្នុង Browser ដោយមិនបញ្ជូនទិន្នន័យចេញក្រៅឡើយ។',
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
