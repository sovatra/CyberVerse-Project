import type { Language, NavSection } from './types';

export type PillarId = 'command' | 'endpoints' | 'defense' | 'governance';

export interface WorkspacePillarMeta {
  id: PillarId;
  code: string;
  sectionHeaderEn: string;
  sectionHeaderKm: string;
  labelEn: string;
  labelKm: string;
  summaryEn: string;
  summaryKm: string;
}

export interface WorkspaceToolEntry {
  id: NavSection;
  pillar: PillarId;
  titleEn: string;
  titleKm: string;
  shortEn: string;
  shortKm: string;
  descEn: string;
  descKm: string;
  keywords: string;
  adminOnly?: boolean;
  flagship?: boolean;
}

export const WORKSPACE_PILLARS: WorkspacePillarMeta[] = [
  {
    id: 'command',
    code: '01',
    sectionHeaderEn: 'COMMAND',
    sectionHeaderKm: 'មជ្ឈមណ្ឌលបញ្ជា',
    labelEn: 'Command & AI Defense',
    labelKm: 'មជ្ឈមណ្ឌលបញ្ជា & ការពារ AI',
    summaryEn: 'Real-time autonomous AI attack protection, executive posture, and incident triage.',
    summaryKm: 'ការពារការវាយប្រហារដោយ AI ស្វ័យប្រវត្តិ ទិដ្ឋភាពរួម SOC និងការដោះស្រាយឧប្បត្តិហេតុ។',
  },
  {
    id: 'endpoints',
    code: '02',
    sectionHeaderEn: 'ENDPOINTS',
    sectionHeaderKm: 'ឧបករណ៍ & ជួសជុល',
    labelEn: 'Endpoint & Field Lab',
    labelKm: 'ឧបករណ៍ & មជ្ឈមណ្ឌលជួសជុល',
    summaryEn: 'Cross-OS malware audits, iOS/Android repair, 43 safe OS repairs, and subnet/CCTV calculators.',
    summaryKm: 'ការពារកុំព្យូទ័រ (Win/macOS/Linux), ជួសជុលទូរស័ព្ទ និងជួសជុលសុវត្ថិភាព ៤៣ មុខ។',
  },
  {
    id: 'defense',
    code: '03',
    sectionHeaderEn: 'DEFENSE LAB',
    sectionHeaderKm: 'បន្ទប់ការពារ & បណ្តាញ',
    labelEn: 'Network & App Security',
    labelKm: 'បណ្តាញ & ការវាយតម្លៃសុវត្ថិភាព',
    summaryEn: '3D Earth GeoIP telemetry, live SSL/TLS grading, OSV vulnerability scans, SQLi & WiFi speed tests.',
    summaryKm: 'ផែនដី 3D Geo-IP, វិភាគ SSL/TLS ផ្ទាល់, ស្កេន CVE, SQLi និងវាស់ល្បឿន WiFi។',
  },
  {
    id: 'governance',
    code: '04',
    sectionHeaderEn: 'GOVERNANCE',
    sectionHeaderKm: 'អភិបាលកិច្ច & របាយការណ៍',
    labelEn: 'Governance & Delivery',
    labelKm: 'ការគ្រប់គ្រង, PDF & Web App',
    summaryEn: 'Automated escalation rules, executive PDF reporting, live web-app backend hub & workspace studio.',
    summaryKm: 'ច្បាប់ជូនដំណឹង, របាយការណ៍ PDF, ស្ថានភាព Web Backend និងការកំណត់។',
  },
];

export const WORKSPACE_TOOLS: WorkspaceToolEntry[] = [
  // 01 Command & AI Defense
  {
    id: 'cscareers',
    pillar: 'command',
    titleEn: 'CS Careers & Toolkit',
    titleKm: 'អាជីព & ឧបករណ៍ CS',
    shortEn: '12 Jobs · 9 Tools · Quiz · PDF',
    shortKm: '១២ ការងារ · ៩ ឧបករណ៍ · តេស្ត',
    descEn: 'Computer Science course-to-career guide (12 jobs), interactive role readiness quiz (36 Qs), bilingual PDF handbook, and 9 live engineering tools.',
    descKm: 'មគ្គុទ្ទេសក៍មុខវិជ្ជា CS ទៅអាជីពពិត ១២ វិថី តេស្តវាស់សមត្ថភាព ៣៦ សំណួរ សៀវភៅ PDF និងឧបករណ៍វិស្វកម្មផ្ទាល់ ៩ មុខ។',
    keywords: 'computer science cs career jobs quiz test readiness pdf handbook big-o sorting sql regex jwt base64 chmod subnet courses student',
    flagship: true,
  },
  {
    id: 'overview',
    pillar: 'command',
    titleEn: 'Overview',
    titleKm: 'ទិដ្ឋភាពរួម SOC',
    shortEn: 'Command Grid',
    shortKm: 'ទិដ្ឋភាពរួម',
    descEn: 'AEGIS ZERO posture, real threat activity telemetry, 3D global map, and endpoint inventory status.',
    descKm: 'ស្ថានភាព AEGIS ZERO, សកម្មភាពគំរាមកំហែងផ្ទាល់, ផែនដី 3D និងស្ថានភាពឧបករណ៍។',
    keywords: 'overview dashboard posture telemetry command grid',
  },
  {
    id: 'aegis',
    pillar: 'command',
    titleEn: 'AEGIS Monitor',
    titleKm: 'AEGIS ZERO',
    shortEn: 'Anti-AI Defense',
    shortKm: 'ការពារពី AI Hack',
    descEn: 'Live website/API exposure probe, AI-agent crawler detector, prompt-injection shield & hardening rules.',
    descKm: 'ស្កេន Website/API ផ្ទាល់ រក AI Bot ក្នុង Logs ការពារ Prompt Injection និងបង្កើតច្បាប់បិទ។',
    keywords: 'aegis zero ai anti-bot prompt injection waf scanner',
    flagship: true,
  },
  {
    id: 'threats',
    pillar: 'command',
    titleEn: 'Threat Feed',
    titleKm: 'លំហូរគំរាមកំហែង',
    shortEn: 'Live Incidents',
    shortKm: 'ឧប្បត្តិហេតុផ្ទាល់',
    descEn: 'Live GeoIP lookup & real server log import with SLA triage checklists and analyst assignment.',
    descKm: 'ពិនិត្យ IP ផ្ទាល់ នាំចូល Log ពិត និងដោះស្រាយតាមជំហាន SLA។',
    keywords: 'threats incident feed triage siem checklist analyst logs',
  },
  // 02 Endpoint & Field Lab
  {
    id: 'endpoint',
    pillar: 'endpoints',
    titleEn: 'Endpoint Shield',
    titleKm: 'ការពារកុំព្យូទ័រ',
    shortEn: 'PC & OS Audit',
    shortKm: 'ស្កេនមេរោគ PC',
    descEn: 'Windows, macOS, Linux & appliance protection with local in-browser SHA-256 & entropy analysis.',
    descKm: 'ការពារ Windows, macOS, Linux រួមទាំងឆែកឯកសារ SHA-256 ផ្ទាល់ក្នុង Browser។',
    keywords: 'endpoint malware rootkit sha256 windows macos linux quarantine',
  },
  {
    id: 'mobile',
    pillar: 'endpoints',
    titleEn: 'Mobile Shield & Repair',
    titleKm: 'ការពារ & ជួសជុលទូរស័ព្ទ',
    shortEn: 'iOS & Android',
    shortKm: 'iOS & Android',
    descEn: 'iOS, iPadOS & Android posture checks, APK/QR/SMS link screening, and guided repair workflows.',
    descKm: 'ត្រួតពិនិត្យសុវត្ថិភាព iPhone, iPad, Android និងជំហានជួសជុលដោយសុវត្ថិភាព។',
    keywords: 'mobile ios android ipad apk qr sms adb repair',
  },
  {
    id: 'itspro',
    pillar: 'endpoints',
    titleEn: 'System Command Hub',
    titleKm: 'មជ្ឈមណ្ឌលបច្ចេកទេស (43)',
    shortEn: '43 Safe Repairs',
    shortKm: '៤៣ មុខងារជួសជុល',
    descEn: '43 non-destructive repairs, magic-byte file verifier, IPv4 CIDR/RJ45 & CCTV/RTSP calculators.',
    descKm: '៤៣ មុខងារជួសជុលឥតបាត់ទិន្នន័យ ឆែក Magic Bytes គណនា Subnet/RJ45 និង CCTV។',
    keywords: 'itspro repairs 43 magic byte subnet cctv rtsp poe bsod',
  },
  // 03 Network & App Security
  {
    id: 'network',
    pillar: 'defense',
    titleEn: 'Network & 3D Geo-IP',
    titleKm: 'ផែនដី 3D & ច្រកបណ្តាញ',
    shortEn: 'Globe & Ports',
    shortKm: 'ផែនដី 3D & Ports',
    descEn: 'Live legal threat feeds (Feodo Tracker, SANS DShield, CISA KEV), 3D Earth Geo-IP globe, world map, and port auditor.',
    descKm: 'ទិន្នន័យគំរាមកំហែងស្របច្បាប់ផ្ទាល់ (Feodo, DShield, CISA KEV), ផែនដី 3D Geo-IP និងសវនកម្មច្រក Firewall។',
    keywords: 'network 3d globe geoip heatmap topology ports firewall',
  },
  {
    id: 'tls',
    pillar: 'defense',
    titleEn: 'SSL / TLS & DNS Audit',
    titleKm: 'វិភាគ SSL / TLS & DNS',
    shortEn: 'Live HTTPS Grade',
    shortKm: 'វិភាគ HTTPS ផ្ទាល់',
    descEn: 'Live TLS handshake inspection, cipher grading, HSTS/CSP headers, and DNS SPF/DMARC/CAA check.',
    descKm: 'ពិនិត្យវិញ្ញាបនបត្រ HTTPS/TLS ផ្ទាល់ Security Headers និងកំណត់ត្រា DNS។',
    keywords: 'tls ssl https certificate headers dns spf dmarc caa',
  },
  {
    id: 'vulnerabilities',
    pillar: 'defense',
    titleEn: 'Vulnerability Scanner',
    titleKm: 'ស្កេនចំណុចខ្សោយ CVE',
    shortEn: 'Headers & OSV',
    shortKm: 'ស្កេន CVE & CORS',
    descEn: 'Audit HTTP headers, cookie/CORS policies, and bulk-scan manifests against Google OSV.dev CVEs.',
    descKm: 'ត្រួតពិនិត្យ Headers, CORS និងស្កេនបណ្ណាល័យកម្មវិធីធៀបនឹងទិន្នន័យ OSV.dev CVE។',
    keywords: 'vulnerability cve osv scanner headers cors cookies',
  },
  {
    id: 'sqli',
    pillar: 'defense',
    titleEn: 'SQLi Detection Engine',
    titleKm: 'រកមើល SQL Injection',
    shortEn: 'Code & WAF Audit',
    shortKm: 'វិភាគកូដ SQLi',
    descEn: 'Static SQL concatenation analyzer and WAF log inspector with parameterized query fixes.',
    descKm: 'វិភាគកូដ SQL និងកំណត់ហេតុ WAF ដើម្បីរកចំណុច SQL Injection ព្រមទាំងដំណោះស្រាយ។',
    keywords: 'sqli sql injection waf static analyzer parameterized',
  },
  {
    id: 'toolkit',
    pillar: 'defense',
    titleEn: 'WiFi Speed & Forensics',
    titleKm: 'ល្បឿន WiFi & សវនកម្ម',
    shortEn: 'Speedtest & Audit',
    shortKm: 'ល្បឿន WiFi & Email',
    descEn: 'Live Speedtest + MPTC Cambodia check, Wi-Fi encryption audit (read-only), email header & k-anonymity breach check.',
    descKm: 'តេស្តល្បឿន WiFi + MPTC, សវនកម្ម Encryption Wi-Fi, វិភាគ Email Header និងឆែកពាក្យសម្ងាត់បែកធ្លាយ។',
    keywords: 'wifi speedtest mptc password breach email header forensics',
  },
  // 04 Governance & Delivery
  {
    id: 'alerts',
    pillar: 'governance',
    titleEn: 'Alert Rules & Webhooks',
    titleKm: 'ច្បាប់ជូនដំណឹង & Webhook',
    shortEn: 'Rules & Dispatch',
    shortKm: 'ច្បាប់ & Dispatch',
    descEn: 'Correlation rules, SLA escalation policy, real HTTPS webhook dispatch with delivery history, and YAML/JSON rule export.',
    descKm: 'ច្បាប់ចាប់សញ្ញា, គោលនយោបាយ SLA, ផ្ញើ Webhook ផ្ទាល់ជាមួយប្រវត្តិផ្ញើ និងនាំចេញច្បាប់ YAML/JSON។',
    keywords: 'alert rules webhook slack discord siem escalation sla yaml',
  },
  {
    id: 'reports',
    pillar: 'governance',
    titleEn: 'Governance, PDF & Notes',
    titleKm: 'អភិបាលកិច្ច, PDF & កំណត់ត្រា',
    shortEn: 'GRC · RoE · PDF',
    shortKm: 'GRC · RoE · PDF',
    descEn: 'NIST CSF / ISO 27001 / OWASP control matrix, written authorization (RoE) log, executive PDF/JSON export & shift handoff notes.',
    descKm: 'តារាងអនុលោមភាព NIST/ISO/OWASP, កំណត់ត្រាអនុញ្ញាត (RoE), នាំចេញ PDF/JSON និងកំណត់ត្រាផ្ទេរវេន។',
    keywords: 'governance grc nist iso27001 owasp roe authorization reports pdf export notes handoff',
  },
  {
    id: 'packager',
    pillar: 'governance',
    titleEn: 'Web App & Backend Hub',
    titleKm: 'Web App & ស្ថានភាព Backend',
    shortEn: 'PWA · APIs · Health',
    shortKm: 'PWA · APIs · Health',
    descEn: 'Monitor live web-app backend readiness, security headers, caching, RDAP abuse lookup, and optional self-hosting configs.',
    descKm: 'ពិនិត្យស្ថានភាព Backend Web App, Security Headers, Cache, របាយការណ៍ RDAP និងការដំឡើង Self-Host ជម្រើស។',
    keywords: 'web app pwa backend api health self host deployment status',
  },
  {
    id: 'settings',
    pillar: 'governance',
    titleEn: 'Workspace, Themes & Logos',
    titleKm: 'ការកំណត់, UI & ឡូហ្គោ',
    shortEn: '3 UIs · 12 Logos',
    shortKm: 'ប្លង់ 3 & ឡូហ្គោ 12',
    descEn: 'Manage your account, Cloudflare verification security, 3 selectable UI themes, and 12 brand logos.',
    descKm: 'គ្រប់គ្រងគណនី ភាសា ទម្រង់ UI ទាំង ៣ ប្លង់ និងស្ទូឌីយ៉ូឡូហ្គោទាំង ១២ ម៉ូដ។',
    keywords: 'settings profile theme ui obsidian daylight sovereign logo security',
  },
];

export function getToolsByPillar(pillar: PillarId): WorkspaceToolEntry[] {
  return WORKSPACE_TOOLS.filter((tool) => tool.pillar === pillar);
}

export function getToolEntry(section: NavSection): WorkspaceToolEntry | undefined {
  return WORKSPACE_TOOLS.find((tool) => tool.id === section);
}

export function getPillarForSection(section: NavSection): PillarId {
  return getToolEntry(section)?.pillar ?? 'command';
}

export function getPillarLabel(pillar: PillarId, lang: Language): string {
  const found = WORKSPACE_PILLARS.find((p) => p.id === pillar);
  if (!found) return pillar;
  return lang === 'km' ? found.labelKm : found.labelEn;
}
