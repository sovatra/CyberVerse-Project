export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export type IncidentStatus = 'open' | 'investigating' | 'contained' | 'resolved';

export type NavSection =
  | 'cscareers'
  | 'aegis'
  | 'endpoint'
  | 'mobile'
  | 'itspro'
  | 'hub'
  | 'overview'
  | 'threats'
  | 'vulnerabilities'
  | 'network'
  | 'tls'
  | 'sqli'
  | 'toolkit'
  | 'alerts'
  | 'reports'
  | 'settings'
  | 'packager'
  | 'admin';

export interface ThreatEvent {
  id: string;
  timestamp: string;
  severity: Severity;
  category: 'SQL Injection' | 'Port Exposure' | 'TLS Policy' | 'Brute Force' | 'Privilege Escalation' | 'Malware C2' | 'Header Misconfig';
  title: string;
  sourceIp: string;
  targetAsset: string;
  sensor: string;
  status: IncidentStatus;
  assignee: string;
  summary: string;
  recommendedAction: string;
  matchedRuleId?: string;
}

export interface NetworkNode {
  id: string;
  hostname: string;
  ip: string;
  zone: 'Edge' | 'DMZ' | 'Application' | 'Identity' | 'Data' | 'Security';
  role: string;
  os: string;
  status: 'healthy' | 'warning' | 'critical';
  x: number;
  y: number;
  connections: string[];
  openPorts: PortExposure[];
  tlsProfile?: HostTlsProfile;
  sampleHeaders: string;
  sampleDependencies?: string;
}

export interface PortExposure {
  port: number;
  protocol: 'TCP' | 'UDP';
  service: string;
  state: 'open' | 'filtered';
  exposure: 'public' | 'internal' | 'restricted';
  risk: Severity;
  banner: string;
  finding: string;
  remediation: string;
}

export interface VulnerabilityFinding {
  id: string;
  assetName: string;
  title: string;
  category: 'HTTP Headers' | 'Dependencies' | 'Authentication' | 'Exposure' | 'TLS/Crypto' | 'Input Validation';
  severity: Severity;
  cvss: number;
  cve?: string;
  evidence: string;
  remediation: string;
  detectedAt: string;
  status: 'open' | 'remediated' | 'accepted';
}

export interface VulnScanReport {
  id: string;
  targetName: string;
  scannedAt: string;
  score: number;
  counts: Record<Severity, number>;
  findings: VulnerabilityFinding[];
}

export interface HostTlsProfile {
  host: string;
  protocols: string[];
  ciphers: string[];
  keyType: 'RSA-2048' | 'RSA-4096' | 'RSA-1024' | 'ECDSA-P256' | 'ECDSA-P384';
  issuer: string;
  expiresInDays: number;
  hstsEnabled: boolean;
  hstsMaxAge: number;
  ocspStapling: boolean;
  sanList: string[];
}

export interface TlsIssue {
  id: string;
  severity: Severity;
  title: string;
  detail: string;
  remediation: string;
}

export interface TlsAuditResult {
  host: string;
  grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  score: number;
  forwardSecrecy: boolean;
  tls13Supported: boolean;
  deprecatedProtocols: string[];
  weakCiphers: string[];
  pemSummary?: {
    hasCertificateBlock: boolean;
    blockCount: number;
    approxBytes: number;
    keyHint: string;
  };
  issues: TlsIssue[];
  hardenedNginxSnippet: string;
}

export interface SqliMatch {
  id: string;
  ruleId: string;
  ruleName: string;
  severity: Severity;
  owaspCategory: string;
  lineNumber: number;
  matchedText: string;
  lineContent: string;
  explanation: string;
  remediation: string;
}

export interface SqliAnalysisResult {
  analyzedLines: number;
  riskScore: number;
  verdict: 'Clean' | 'Suspicious' | 'High Risk' | 'Critical Detection';
  matches: SqliMatch[];
  safeQueryExample: string;
}

export interface AlertRule {
  id: string;
  name: string;
  enabled: boolean;
  minSeverity: Severity;
  category: ThreatEvent['category'] | 'All';
  keyword: string;
  channel: 'Slack #soc-alerts' | 'PagerDuty On-Call' | 'Email Security Team' | 'SIEM Webhook';
  autoEscalate: boolean;
  createdAt: string;
  triggerCount: number;
}

export interface CollaborationNote {
  id: string;
  author: string;
  role: string;
  timestamp: string;
  relatedRef: string;
  content: string;
}

export interface ReportExportOptions {
  title: string;
  organization: string;
  preparedBy: string;
  executiveSummary: string;
  includeThreats: boolean;
  includeVulnerabilities: boolean;
  includeNetwork: boolean;
  includeTls: boolean;
  includeSqli: boolean;
  includeNotes: boolean;
}

export type Language = 'en' | 'km';

export type BandwidthTimeframe = '5m' | '1h' | '24h';

export type NetworkInterfaceId = 'all' | 'edge-waf-01' | 'dmz-ingress' | 'app-mesh-east';

export interface BandwidthPoint {
  timestamp: string;
  label: string;
  inboundMbps: number;
  outboundMbps: number;
  mitigatedMbps: number;
  packetRateKpps: number;
}

export interface InterfaceUtilization {
  id: Exclude<NetworkInterfaceId, 'all'>;
  name: string;
  zone: string;
  capacityMbps: number;
  inboundMbps: number;
  outboundMbps: number;
  mitigatedMbps: number;
  utilizationPct: number;
  packetRateKpps: number;
}

export interface GeoAttackVector {
  id: string;
  timestamp: string;
  sourceIp: string;
  originCountry: string;
  originCity: string;
  asn: string;
  sourceLat: number;
  sourceLon: number;
  targetHost: string;
  targetCity: string;
  targetLat: number;
  targetLon: number;
  vectorType:
    | 'SYN Flood'
    | 'SQLi Probe'
    | 'TLS Downgrade'
    | 'SSH Brute Force'
    | 'Redis Scan'
    | 'Credential Stuffing'
    | 'Botnet C2'
    | 'Sensor Scan';
  protocol: string;
  severity: Severity;
  action: 'Blocked' | 'Rate-Limited' | 'Quarantined' | 'Alerted';
  throughputMbps: number;
  packetsPerSec: number;
}

export interface CriticalAlertNotification {
  id: string;
  incidentId: string;
  timestamp: string;
  title: string;
  targetAsset: string;
  sourceIp: string;
  category: string;
  acknowledged: boolean;
}

export type AuthProviderKind =
  | 'firebase-google'
  | 'firebase-github'
  | 'firebase-microsoft'
  | 'firebase-apple'
  | 'firebase-email'
  | 'federated-github'
  | 'federated-microsoft'
  | 'federated-apple'
  | 'local';

export function isFirebaseAuthProvider(provider?: string): boolean {
  return Boolean(provider && provider.startsWith('firebase-'));
}

export function isFederatedAuthProvider(provider?: string): boolean {
  return Boolean(
    provider &&
      (provider.startsWith('firebase-') || provider.startsWith('federated-')) &&
      provider !== 'firebase-email'
  );
}

export function getProviderDisplayName(provider?: AuthProviderKind): string {
  if (!provider) return 'Local';
  if (provider === 'firebase-google') return 'Google (Cloud Sync)';
  if (provider === 'firebase-github' || provider === 'federated-github') return 'GitHub';
  if (provider === 'firebase-microsoft' || provider === 'federated-microsoft') return 'Microsoft';
  if (provider === 'firebase-apple' || provider === 'federated-apple') return 'Apple';
  if (provider === 'firebase-email') return 'Firebase Email';
  return 'Local Operator';
}

export interface UserSession {
  mode: 'user';
  id: string;
  name: string;
  email: string;
  role: string;
  signedInAt: string;
  authProvider?: AuthProviderKind;
}

export type OsFamily = 'windows' | 'macos' | 'linux' | 'other';

export type EndpointRiskLevel = 'critical' | 'high' | 'medium' | 'low';

export type ScanDepth = 'quick' | 'deep';

export interface EndpointDevice {
  id: string;
  name: string;
  osFamily: OsFamily;
  osVersion: string;
  architecture: string;
  ip: string;
  user: string;
  lastSeen: string;
  firewallEnabled: boolean;
  realtimeProtection: boolean;
  diskEncrypted: boolean;
  pendingPatches: number;
  kernelIntegrity: 'verified' | 'warning';
  permissionGranted: boolean;
}

export interface EndpointFileFinding {
  id: string;
  deviceId: string;
  fileName: string;
  filePath: string;
  fileSizeKb: number;
  riskLevel: EndpointRiskLevel;
  threatType: string;
  detectionLayer: 'kernel' | 'memory' | 'startup' | 'filesystem';
  signature: string;
  sha256: string;
  reason: string;
  recommendation: string;
  status: 'active' | 'quarantined' | 'deleted';
  detectedAt: string;
}

export interface PersistenceEntry {
  id: string;
  deviceId: string;
  name: string;
  mechanism: string;
  path: string;
  riskLevel: EndpointRiskLevel;
  signed: boolean;
  enabled: boolean;
}

export interface RunningProcessItem {
  id: string;
  deviceId: string;
  pid: number;
  name: string;
  user: string;
  cpuPct: number;
  memoryMb: number;
  networkEndpoint: string;
  riskLevel: EndpointRiskLevel;
  terminated: boolean;
}
