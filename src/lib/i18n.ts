import type { IncidentStatus, Language, NavSection, Severity } from './types';

export interface TranslationDictionary {
  langLabel: string;
  switchLanguageAria: string;
  navGroups: {
    endpoint: string;
    socSuite: string;
    operations: string;
    assessment: string;
    governance: string;
  };
  navItems: Record<NavSection, string>;
  sectionTitles: Record<NavSection, string>;
  header: {
    exportPdf: string;
    criticalAlertsLabel: string;
    feedLive: string;
    feedPaused: string;
    openMenu: string;
    closeMenu: string;
  };
  criticalBanner: {
    heading: string;
    acknowledge: string;
    acknowledgeAll: string;
    inspectIncident: string;
    soundOn: string;
    soundMuted: string;
    simulateCritical: string;
  };
  overview: {
    postureScore: string;
    openFindings: string;
    criticalLabel: string;
    activeIncidents: string;
    containedLabel: string;
    resolvedLabel: string;
    networkTlsExposure: string;
    highRiskPortSingular: string;
    highRiskPortPlural: string;
    monitoredHosts: string;
    weakTlsGrades: string;
    activeAlertRules: string;
    ofRules: string;
    realtimeCorrelation: string;
    streamActive: string;
    streamPaused: string;
    threatStreamTitle: string;
    threatStreamSub: string;
    pauseStream: string;
    resumeStream: string;
    openQueue: string;
    colTime: string;
    colSeverity: string;
    colEvent: string;
    colTarget: string;
    colStatus: string;
    detectionsByCategory: string;
    detectionsSub: string;
    monitoredTlsHosts: string;
    inspectGrades: string;
    toolkitTitle: string;
    toolkitSub: string;
    toolVulnTitle: string;
    toolVulnSummary: string;
    toolNetTitle: string;
    toolNetSummary: string;
    toolTlsTitle: string;
    toolTlsSummary: string;
    toolSqliTitle: string;
    toolSqliSummary: string;
  };
  bandwidth: {
    title: string;
    subtitle: string;
    inbound: string;
    outbound: string;
    mitigated: string;
    peakUtilization: string;
    packetRate: string;
    interfaceBreakdown: string;
    allInterfaces: string;
    capacityLabel: string;
  };
  network: {
    viewGlobe: string;
    viewWorldMap: string;
    viewTopology: string;
    styleSatellite: string;
    styleTactical: string;
    globeTitle: string;
    globeSubtitle: string;
    worldMapTitle: string;
    worldMapSubtitle: string;
    autoRotate: string;
    pauseRotate: string;
    simulateInbound: string;
    geoTelemetryTitle: string;
    geoTelemetrySub: string;
    colOrigin: string;
    colAsnIp: string;
    colVector: string;
    colThroughput: string;
    colAction: string;
    topologyTitle: string;
    topologySub: string;
    healthy: string;
    warning: string;
    critical: string;
    monitoredPorts: string;
    portAuditorTitle: string;
    portAuditorSub: string;
    auditButton: string;
    resetSample: string;
    heatmapToggle: string;
    heatmapTitle: string;
    heatmapSubtitle: string;
    heatmapLegendLow: string;
    heatmapLegendHigh: string;
    heatmapFilterHint: string;
  };
  severities: Record<Severity, string>;
  statuses: Record<IncidentStatus, string>;
}

const EN_DICT: TranslationDictionary = {
  langLabel: 'English',
  switchLanguageAria: 'Switch interface language',
  navGroups: {
    endpoint: 'Endpoint Protection',
    socSuite: 'SOC Defense Suite',
    operations: 'Operations',
    assessment: 'Security Assessment',
    governance: 'Governance',
  },
  navItems: {
    cscareers: 'CS Careers & Toolkit',
    aegis: 'AEGIS ZERO',
    endpoint: 'Endpoint Shield',
    mobile: 'Mobile Shield & Repair',
    itspro: 'System Command Hub',
    hub: 'SOC Tools Hub',
    overview: 'SOC Overview',
    threats: 'Threat Feed',
    vulnerabilities: 'Vulnerability Scanner',
    network: 'Network & Ports',
    tls: 'SSL / TLS Analyzer',
    sqli: 'SQLi Detector',
    toolkit: 'Hygiene & Forensics',
    alerts: 'Alert Rules',
    reports: 'Reports & Team',
    settings: 'Profile & Settings',
    packager: 'Web App & Backend',
    admin: 'Admin Console',
  },
  sectionTitles: {
    cscareers: 'CS Careers & Engineering Toolkit',
    aegis: 'AEGIS ZERO — Anti-AI Attack Defense',
    endpoint: 'CyberVerse Endpoint Shield',
    mobile: 'Mobile Shield & Repair Hub',
    itspro: 'System Command Hub',
    hub: 'SOC Defense Tools Hub',
    overview: 'SOC Overview',
    threats: 'Real-Time Threat Feed',
    vulnerabilities: 'Automated Vulnerability Scanner',
    network: 'Network Mapping & Geo-IP Telemetry',
    tls: 'SSL / TLS Posture Analyzer',
    sqli: 'SQL Injection Detection Engine',
    toolkit: 'Hygiene & Forensics Utilities',
    alerts: 'Customizable Alert Rules',
    reports: 'PDF Reports & Team Collaboration',
    settings: 'Profile & App Settings',
    packager: 'Web App & Backend Status',
    admin: 'Owner Admin Dashboard',
  },
  header: {
    exportPdf: 'Export PDF Report',
    criticalAlertsLabel: 'Critical Alerts',
    feedLive: 'Feed live',
    feedPaused: 'Feed paused',
    openMenu: 'Open navigation menu',
    closeMenu: 'Close navigation menu',
  },
  criticalBanner: {
    heading: 'Real-Time Critical Security Alert',
    acknowledge: 'Acknowledge',
    acknowledgeAll: 'Dismiss All',
    inspectIncident: 'Triage Incident',
    soundOn: 'Audio Alert On',
    soundMuted: 'Audio Muted',
    simulateCritical: 'Trigger Critical Alert',
  },
  overview: {
    postureScore: 'Overall Posture Score',
    openFindings: 'open findings',
    criticalLabel: 'critical',
    activeIncidents: 'Active Threat Incidents',
    containedLabel: 'contained',
    resolvedLabel: 'resolved',
    networkTlsExposure: 'Network & TLS Exposure',
    highRiskPortSingular: 'high-risk port',
    highRiskPortPlural: 'high-risk ports',
    monitoredHosts: 'monitored hosts',
    weakTlsGrades: 'weak TLS grades',
    activeAlertRules: 'Active Alert Rules',
    ofRules: 'of',
    realtimeCorrelation: 'Real-time correlation',
    streamActive: 'Stream active',
    streamPaused: 'Stream paused',
    threatStreamTitle: 'Real-Time Threat Stream',
    threatStreamSub: 'Live SIEM, WAF, and host telemetry prioritized for analyst triage',
    pauseStream: 'Pause Stream',
    resumeStream: 'Resume Stream',
    openQueue: 'Open Queue',
    colTime: 'Time',
    colSeverity: 'Severity',
    colEvent: 'Event',
    colTarget: 'Target Asset',
    colStatus: 'Status',
    detectionsByCategory: 'Detections by Category',
    detectionsSub: 'Distribution across active telemetry sensors',
    monitoredTlsHosts: 'Monitored TLS Hosts',
    inspectGrades: 'Inspect Grades',
    toolkitTitle: 'Security Assessment Toolkit',
    toolkitSub: 'Select a module to run passive audits and inspect live configurations',
    toolVulnTitle: 'Vulnerability Scanner',
    toolVulnSummary: 'Audit HTTP headers, cookie flags, CORS policies, and package manifests.',
    toolNetTitle: 'Network & Geo-IP Map',
    toolNetSummary: 'Inspect live 3D inbound Geo-IP attack vectors, topology, and exposed ports.',
    toolTlsTitle: 'SSL / TLS Analyzer',
    toolTlsSummary: 'Grade protocol versions, cipher suites, certificate expiry, and PEM chains.',
    toolSqliTitle: 'SQLi Detection Engine',
    toolSqliSummary: 'Detect SQL injection patterns in WAF logs and unsafe concatenated SQL code.',
  },
  bandwidth: {
    title: 'Bandwidth Utilization & Traffic Telemetry',
    subtitle: 'Real-time ingress, egress, and WAF-mitigated attack throughput across monitored interfaces',
    inbound: 'Inbound Traffic',
    outbound: 'Outbound Traffic',
    mitigated: 'Mitigated Attack Flood',
    peakUtilization: 'Peak Link Load',
    packetRate: 'Packet Rate',
    interfaceBreakdown: 'Interface Capacity & Link Utilization',
    allInterfaces: 'All Interfaces',
    capacityLabel: 'Capacity',
  },
  network: {
    viewGlobe: '3D Earth',
    viewWorldMap: 'Real World Map',
    viewTopology: 'Segmented Topology',
    styleSatellite: 'Satellite',
    styleTactical: 'Dark Atlas',
    globeTitle: 'Live Inbound Attack Vectors & 3D Earth',
    globeSubtitle: 'Drag to rotate · Scroll to zoom · Realistic Earth with ASN origin tracking arcs',
    worldMapTitle: 'Real World Map · Live Inbound Attack Vectors',
    worldMapSubtitle: 'Natural Earth country borders · Drag to pan · Scroll to zoom · Hover any country',
    autoRotate: 'Auto-Rotate',
    pauseRotate: 'Pause Globe',
    simulateInbound: 'Simulate Critical Vector',
    geoTelemetryTitle: 'Live Geo-IP Telemetry Feed',
    geoTelemetrySub: 'Inbound attack vectors correlated by origin ASN, coordinates, and edge action',
    colOrigin: 'Origin Location',
    colAsnIp: 'Source IP / ASN',
    colVector: 'Attack Vector',
    colThroughput: 'Volume',
    colAction: 'Mitigation',
    topologyTitle: 'Segmented Infrastructure Topology',
    topologySub: 'Select any monitored host node to inspect zone isolation and listening ports',
    healthy: 'Healthy',
    warning: 'Warning',
    critical: 'Critical',
    monitoredPorts: 'Monitored Listening Ports',
    portAuditorTitle: 'Port & Firewall Exposure Auditor',
    portAuditorSub: 'Audit internal port inventory output locally and generate defensive firewall rules',
    auditButton: 'Audit Port Manifest',
    resetSample: 'Reset Sample',
    heatmapToggle: 'Heatmap Layer',
    heatmapTitle: 'GeoIP Threat Intensity Heatmap (By Continent)',
    heatmapSubtitle: 'Attack traffic density aggregated across all 6 continents by volume and severity weight — click any continent to filter',
    heatmapLegendLow: 'Low',
    heatmapLegendHigh: 'Critical',
    heatmapFilterHint: 'Showing continent',
  },
  severities: {
    critical: 'Critical',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
    info: 'Nominal',
  },
  statuses: {
    open: 'Open',
    investigating: 'Investigating',
    contained: 'Contained',
    resolved: 'Resolved',
  },
};

const KM_DICT: TranslationDictionary = {
  langLabel: 'ភាសាខ្មែរ',
  switchLanguageAria: 'ប្តូរភាសាកម្មវិធី',
  navGroups: {
    endpoint: 'ការការពារកុំព្យូទ័រ',
    socSuite: 'បណ្តុំឧបករណ៍ SOC ទាំងអស់',
    operations: 'ប្រតិបត្តិការសន្តិសុខ',
    assessment: 'ការវាយតម្លៃសុវត្ថិភាព',
    governance: 'ការគ្រប់គ្រង និងរបាយការណ៍',
  },
  navItems: {
    cscareers: 'អាជីព & ឧបករណ៍ CS',
    aegis: 'AEGIS ZERO',
    endpoint: 'ការពារប្រព័ន្ធ & មេរោគ',
    mobile: 'ការពារ & ជួសជុលទូរស័ព្ទ',
    itspro: 'មជ្ឈមណ្ឌលបច្ចេកទេស',
    hub: 'បណ្តុំឧបករណ៍ SOC',
    overview: 'ទិដ្ឋភាពរួម SOC',
    threats: 'លំហូរការគំរាមកំហែង',
    vulnerabilities: 'ស្កេនចំណុចខ្សោយ',
    network: 'ផែនទីបណ្តាញ & ច្រក',
    tls: 'វិភាគ SSL / TLS',
    sqli: 'រកមើល SQL Injection',
    toolkit: 'សុវត្ថិភាពពាក្យសម្ងាត់ & អ៊ីមែល',
    alerts: 'ច្បាប់ជូនដំណឹង',
    reports: 'របាយការណ៍ PDF & ក្រុម',
    settings: 'ប្រវត្តិរូប & ការកំណត់',
    packager: 'Web App & Backend',
    admin: 'ផ្ទាំងគ្រប់គ្រង Admin',
  },
  sectionTitles: {
    cscareers: 'មគ្គុទ្ទេសក៍អាជីព & ឧបករណ៍ CS',
    aegis: 'AEGIS ZERO · ការពារពីអា AI ចង្រៃ',
    endpoint: 'ការពារប្រព័ន្ធ & មេរោគ',
    mobile: 'ការពារ & ជួសជុលទូរស័ព្ទ',
    itspro: 'មជ្ឈមណ្ឌលបច្ចេកទេស',
    hub: 'បណ្តុំឧបករណ៍ SOC',
    overview: 'ទិដ្ឋភាពរួម SOC',
    threats: 'លំហូរការគំរាមកំហែង',
    vulnerabilities: 'ស្កេនចំណុចខ្សោយ',
    network: 'ផែនទីបណ្តាញ & ច្រក',
    tls: 'វិភាគ SSL / TLS',
    sqli: 'រកមើល SQL Injection',
    toolkit: 'ពាក្យសម្ងាត់, អ៊ីមែល & Wi-Fi',
    alerts: 'ច្បាប់ជូនដំណឹង',
    reports: 'របាយការណ៍ & ក្រុម',
    settings: 'ប្រវត្តិរូប & ការកំណត់',
    packager: 'Web App & ស្ថានភាព Backend',
    admin: 'ផ្ទាំងគ្រប់គ្រង Admin',
  },
  header: {
    exportPdf: 'ទាញយករបាយការណ៍ PDF',
    criticalAlertsLabel: 'ការជូនដំណឹងបន្ទាន់',
    feedLive: 'កំពុងតាមដានផ្ទាល់',
    feedPaused: 'បានផ្អាកលំហូរ',
    openMenu: 'បើកម៉ឺនុយរុករក',
    closeMenu: 'បិទម៉ឺនុយរុករក',
  },
  criticalBanner: {
    heading: 'ការជូនដំណឹងសន្តិសុខកម្រិតធ្ងន់ធ្ងរ (Critical)',
    acknowledge: 'ទទួលដឹង',
    acknowledgeAll: 'បិទទាំងអស់',
    inspectIncident: 'ពិនិត្យឧប្បត្តិហេតុ',
    soundOn: 'បើកសំឡេងរោទ៍',
    soundMuted: 'បិទសំឡេង',
    simulateCritical: 'សាកល្បងការជូនដំណឹងបន្ទាន់',
  },
  overview: {
    postureScore: 'ពិន្ទុសុវត្ថិភាពសរុប',
    openFindings: 'បញ្ហាមិនទាន់ដោះស្រាយ',
    criticalLabel: 'ធ្ងន់ធ្ងរ',
    activeIncidents: 'ឧប្បត្តិហេតុកំពុងកើតឡើង',
    containedLabel: 'បានទប់ស្កាត់',
    resolvedLabel: 'បានដោះស្រាយ',
    networkTlsExposure: 'ហានិភ័យបណ្តាញ & TLS',
    highRiskPortSingular: 'ច្រកហានិភ័យខ្ពស់',
    highRiskPortPlural: 'ច្រកហានិភ័យខ្ពស់',
    monitoredHosts: 'ម៉ាស៊ីនមេតាមដាន',
    weakTlsGrades: 'កម្រិត TLS ខ្សោយ',
    activeAlertRules: 'ច្បាប់ជូនដំណឹងសកម្ម',
    ofRules: 'នៃច្បាប់សរុប',
    realtimeCorrelation: 'ការវិភាគពេលវេលាជាក់ស្តែង',
    streamActive: 'កំពុងដំណើរការ',
    streamPaused: 'បានផ្អាក',
    threatStreamTitle: 'លំហូរការគំរាមកំហែងពេលវេលាជាក់ស្តែង',
    threatStreamSub: 'ទិន្នន័យផ្ទាល់ពី SIEM, WAF និងម៉ាស៊ីនមេ សម្រាប់អ្នកវិភាគ SOC',
    pauseStream: 'ផ្អាកលំហូរ',
    resumeStream: 'បន្តលំហូរ',
    openQueue: 'បើកបញ្ជីទាំងអស់',
    colTime: 'ម៉ោង',
    colSeverity: 'កម្រិតហានិភ័យ',
    colEvent: 'ព្រឹត្តិការណ៍សន្តិសុខ',
    colTarget: 'គោលដៅប្រព័ន្ធ',
    colStatus: 'ស្ថានភាព',
    detectionsByCategory: 'ការរកឃើញតាមប្រភេទ',
    detectionsSub: 'សមាមាត្រនៃការវាយប្រហារតាមឧបករណ៍ចាប់សញ្ញា',
    monitoredTlsHosts: 'ស្ថានភាពវិញ្ញាបនបត្រ TLS',
    inspectGrades: 'ពិនិត្យលម្អិត',
    toolkitTitle: 'បណ្តុំឧបករណ៍ត្រួតពិនិត្យសន្តិសុខ',
    toolkitSub: 'ជ្រើសរើសឧបករណ៍ដើម្បីធ្វើសវនកម្មសុវត្ថិភាព និងពិនិត្យការកំណត់ប្រព័ន្ធ',
    toolVulnTitle: 'ស្កេនចំណុចខ្សោយ',
    toolVulnSummary: 'ត្រួតពិនិត្យ HTTP headers, Cookie, CORS និងកញ្ចប់បណ្ណាល័យកម្មវិធី។',
    toolNetTitle: 'ផែនទីបណ្តាញ & Geo-IP',
    toolNetSummary: 'មើលផែនទីពិភពលោក 3D នៃទិសដៅវាយប្រហារ Geo-IP និងសវនកម្មច្រកបណ្តាញ។',
    toolTlsTitle: 'វិភាគ SSL / TLS',
    toolTlsSummary: 'វាយតម្លៃកម្រិតសុវត្ថិភាព TLS, Cipher suites និងថ្ងៃផុតកំណត់វិញ្ញាបនបត្រ។',
    toolSqliTitle: 'រកមើល SQL Injection',
    toolSqliSummary: 'ស្វែងរកទម្រង់វាយប្រហារ SQLi ក្នុងកំណត់ហេតុ WAF និងកូដកម្មវិធី។',
  },
  bandwidth: {
    title: 'ក្រាហ្វិកការប្រើប្រាស់កម្រិតបញ្ជូនបណ្តាញ (Bandwidth Utilization)',
    subtitle: 'ទិន្នន័យចរាចរណ៍ចូល ចេញ និងចរាចរណ៍វាយប្រហារដែលត្រូវបានទប់ស្កាត់ដោយ WAF',
    inbound: 'ចរាចរណ៍ចូល (Inbound)',
    outbound: 'ចរាចរណ៍ចេញ (Outbound)',
    mitigated: 'ចរាចរណ៍វាយប្រហារបានទប់ស្កាត់',
    peakUtilization: 'បន្ទុកអតិបរមា',
    packetRate: 'ល្បឿនកញ្ចប់ទិន្នន័យ',
    interfaceBreakdown: 'ការប្រើប្រាស់តាមច្រកភ្ជាប់បណ្តាញ (Interfaces)',
    allInterfaces: 'គ្រប់ច្រកបណ្តាញ',
    capacityLabel: 'សមត្ថភាពសរុប',
  },
  network: {
    viewGlobe: 'ផែនដី 3D Geo-IP',
    viewWorldMap: 'ផែនទីពិភពលោកពិត',
    viewTopology: 'រចនាសម្ព័ន្ធបណ្តាញ',
    styleSatellite: 'រូបភាពផ្កាយរណប',
    styleTactical: 'ផែនទីងងឹត',
    globeTitle: 'ផែនដី 3D បង្ហាញទិសដៅវាយប្រហារចូលផ្ទាល់',
    globeSubtitle: 'ទាញដើម្បីបង្វិល · រមូរដើម្បីពង្រីក · តាមដានប្រភព IP/ASN និងការទប់ស្កាត់ Edge WAF',
    worldMapTitle: 'ផែនទីពិភពលោកពិត · ទិសដៅវាយប្រហារចូលផ្ទាល់',
    worldMapSubtitle: 'ព្រំប្រទេសពិត Natural Earth · ទាញដើម្បីផ្លាស់ទី · ដាក់ Mouse លើប្រទេសណាមួយ',
    autoRotate: 'បង្វិលស្វ័យប្រវត្តិ',
    pauseRotate: 'ផ្អាកការបង្វិល',
    simulateInbound: 'សាកល្បងការវាយប្រហារចូល',
    geoTelemetryTitle: 'តារាងទិន្នន័យប្រភព Geo-IP ផ្ទាល់',
    geoTelemetrySub: 'ទិសដៅវាយប្រហារចូលតាមប្រទេស លេខ ASN និងវិធានការទប់ស្កាត់',
    colOrigin: 'ប្រទេស / ទីក្រុងដើម',
    colAsnIp: 'អាសយដ្ឋាន IP / ASN',
    colVector: 'ប្រភេទវាយប្រហារ',
    colThroughput: 'ទំហំចរាចរណ៍',
    colAction: 'វិធានការ',
    topologyTitle: 'ផែនទីរចនាសម្ព័ន្ធបណ្តាញតាមតំបន់សុវត្ថិភាព',
    topologySub: 'ចុចលើម៉ាស៊ីនមេណាមួយដើម្បីពិនិត្យតំបន់សុវត្ថិភាព និងច្រកកំពុងបើក',
    healthy: 'ប្រក្រតី',
    warning: 'ប្រុងប្រយ័ត្ន',
    critical: 'ធ្ងន់ធ្ងរ',
    monitoredPorts: 'ច្រកបណ្តាញកំពុងបើកដំណើរការ',
    portAuditorTitle: 'ឧបករណ៍សវនកម្មច្រកបណ្តាញ និងជញ្ជាំងភ្លើង (Firewall)',
    portAuditorSub: 'វិភាគបញ្ជីច្រកបណ្តាញ និងបង្កើតច្បាប់ការពារ Firewall ដោយស្វ័យប្រវត្តិ',
    auditButton: 'វិភាគបញ្ជីច្រកបណ្តាញ',
    resetSample: 'កំណត់គំរូដើមវិញ',
    heatmapToggle: 'ស្រទាប់កម្តៅ GeoIP',
    heatmapTitle: 'ផែនទីកម្តៅអាំងតង់ស៊ីតេការគំរាមកំហែង GeoIP (តាមទ្វីប)',
    heatmapSubtitle: 'ដង់ស៊ីតេចរាចរណ៍វាយប្រហារសរុបតាមទ្វីបទាំង ៦ គិតតាមទំហំ Mbps និងកម្រិតហានិភ័យ — ចុចលើទ្វីបណាមួយដើម្បីតម្រង',
    heatmapLegendLow: 'ទាប',
    heatmapLegendHigh: 'ធ្ងន់ធ្ងរ',
    heatmapFilterHint: 'កំពុងបង្ហាញទ្វីប',
  },
  severities: {
    critical: 'ធ្ងន់ធ្ងរ',
    high: 'ខ្ពស់',
    medium: 'មធ្យម',
    low: 'ទាប',
    info: 'ធម្មតា',
  },
  statuses: {
    open: 'កំពុងបើក',
    investigating: 'កំពុងស៊ើបអង្កេត',
    contained: 'បានទប់ស្កាត់',
    resolved: 'បានដោះស្រាយ',
  },
};

export function getTranslations(lang: Language): TranslationDictionary {
  return lang === 'km' ? KM_DICT : EN_DICT;
}
