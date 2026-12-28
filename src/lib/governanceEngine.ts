import { escapeCsvCell } from './incidentResponse';
import type { AlertRule, Severity } from './types';

export type GovernanceFramework = 'NIST CSF 2.0' | 'ISO 27001:2022' | 'OWASP Top 10';
export type ControlStatus = 'not_started' | 'in_progress' | 'implemented' | 'not_applicable';

export interface GovernanceControl {
  id: string;
  framework: GovernanceFramework;
  code: string;
  domain: string;
  title: string;
  status: ControlStatus;
  owner: string;
  evidenceNote: string;
  updatedAt: string;
}

export interface GovernanceReadiness {
  total: number;
  applicable: number;
  implemented: number;
  inProgress: number;
  notStarted: number;
  notApplicable: number;
  readinessPct: number;
}

export interface RoeEntry {
  id: string;
  targetScope: string;
  authorizedBy: string;
  validFrom: string;
  validUntil: string;
  allowedTests: string;
  emergencyContact: string;
  status: 'active' | 'expired' | 'pending';
  createdAt: string;
}

export interface SlaTier {
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  severity: Severity;
  acknowledgeWithin: string;
  containWithin: string;
  escalationPath: string;
}

export interface WebhookDispatchEntry {
  id: string;
  ruleId: string;
  ruleName: string;
  eventRef: string;
  severity: string;
  outcome: 'delivered' | 'failed' | 'dry_run';
  httpStatus: number | null;
  latencyMs: number | null;
  detail: string;
  dispatchedAt: string;
}

export const SLA_ESCALATION_MATRIX: SlaTier[] = [
  {
    priority: 'P1',
    severity: 'critical',
    acknowledgeWithin: '15 min',
    containWithin: '1 hour',
    escalationPath: 'On-Call SOC Lead -> CISO / Incident Commander',
  },
  {
    priority: 'P2',
    severity: 'high',
    acknowledgeWithin: '1 hour',
    containWithin: '4 hours',
    escalationPath: 'Senior SOC Analyst -> Asset Owner',
  },
  {
    priority: 'P3',
    severity: 'medium',
    acknowledgeWithin: '8 hours',
    containWithin: '24 hours',
    escalationPath: 'Security Operations Queue -> Engineering Ticket',
  },
  {
    priority: 'P4',
    severity: 'low',
    acknowledgeWithin: '24 hours',
    containWithin: '72 hours',
    escalationPath: 'Weekly Hardening Backlog Review',
  },
];

const BASE_TS = '2026-12-27T00:00:00.000Z';

export const DEFAULT_GOVERNANCE_CONTROLS: GovernanceControl[] = [
  {
    id: 'gov-nist-id-1',
    framework: 'NIST CSF 2.0',
    code: 'GV.OC-01',
    domain: 'Govern',
    title: 'Document asset inventory and mission-critical systems',
    status: 'not_started',
    owner: '',
    evidenceNote: '',
    updatedAt: BASE_TS,
  },
  {
    id: 'gov-nist-id-2',
    framework: 'NIST CSF 2.0',
    code: 'ID.RA-01',
    domain: 'Identify',
    title: 'Run scheduled vulnerability & CISA KEV exposure reviews',
    status: 'not_started',
    owner: '',
    evidenceNote: '',
    updatedAt: BASE_TS,
  },
  {
    id: 'gov-nist-pr-1',
    framework: 'NIST CSF 2.0',
    code: 'PR.AA-03',
    domain: 'Protect',
    title: 'Enforce phishing-resistant MFA on admin & cloud accounts',
    status: 'not_started',
    owner: '',
    evidenceNote: '',
    updatedAt: BASE_TS,
  },
  {
    id: 'gov-nist-pr-2',
    framework: 'NIST CSF 2.0',
    code: 'PR.DS-02',
    domain: 'Protect',
    title: 'Enforce TLS 1.2+/1.3, HSTS, and valid certificates across endpoints',
    status: 'not_started',
    owner: '',
    evidenceNote: '',
    updatedAt: BASE_TS,
  },
  {
    id: 'gov-nist-de-1',
    framework: 'NIST CSF 2.0',
    code: 'DE.CM-01',
    domain: 'Detect',
    title: 'Monitor network logs and configure automated webhook alerting',
    status: 'not_started',
    owner: '',
    evidenceNote: '',
    updatedAt: BASE_TS,
  },
  {
    id: 'gov-nist-rs-1',
    framework: 'NIST CSF 2.0',
    code: 'RS.MA-01',
    domain: 'Respond',
    title: 'Maintain documented incident triage playbooks and SLA targets',
    status: 'not_started',
    owner: '',
    evidenceNote: '',
    updatedAt: BASE_TS,
  },
  {
    id: 'gov-nist-rc-1',
    framework: 'NIST CSF 2.0',
    code: 'RC.RP-01',
    domain: 'Recover',
    title: 'Verify encrypted offline backups and quarterly restore tests',
    status: 'not_started',
    owner: '',
    evidenceNote: '',
    updatedAt: BASE_TS,
  },
  {
    id: 'gov-iso-1',
    framework: 'ISO 27001:2022',
    code: 'A.5.15',
    domain: 'Access Control',
    title: 'Apply least-privilege RBAC and quarterly access recertification',
    status: 'not_started',
    owner: '',
    evidenceNote: '',
    updatedAt: BASE_TS,
  },
  {
    id: 'gov-iso-2',
    framework: 'ISO 27001:2022',
    code: 'A.8.8',
    domain: 'Technical Vulns',
    title: 'Patch critical/exploited CVEs within SLA remediation windows',
    status: 'not_started',
    owner: '',
    evidenceNote: '',
    updatedAt: BASE_TS,
  },
  {
    id: 'gov-iso-3',
    framework: 'ISO 27001:2022',
    code: 'A.8.15',
    domain: 'Logging',
    title: 'Retain tamper-evident security audit logs and admin actions',
    status: 'not_started',
    owner: '',
    evidenceNote: '',
    updatedAt: BASE_TS,
  },
  {
    id: 'gov-iso-4',
    framework: 'ISO 27001:2022',
    code: 'A.8.20',
    domain: 'Network Security',
    title: 'Restrict exposed ports with firewall allowlists and Wi-Fi WPA2/WPA3',
    status: 'not_started',
    owner: '',
    evidenceNote: '',
    updatedAt: BASE_TS,
  },
  {
    id: 'gov-owasp-1',
    framework: 'OWASP Top 10',
    code: 'A01:2021',
    domain: 'Access Control',
    title: 'Enforce server-side authorization checks on every API endpoint',
    status: 'not_started',
    owner: '',
    evidenceNote: '',
    updatedAt: BASE_TS,
  },
  {
    id: 'gov-owasp-2',
    framework: 'OWASP Top 10',
    code: 'A03:2021',
    domain: 'Injection',
    title: 'Use parameterized queries / prepared statements for all database access',
    status: 'not_started',
    owner: '',
    evidenceNote: '',
    updatedAt: BASE_TS,
  },
  {
    id: 'gov-owasp-3',
    framework: 'OWASP Top 10',
    code: 'A05:2021',
    domain: 'Misconfig',
    title: 'Configure CSP, HSTS, X-Content-Type-Options, and strict CORS',
    status: 'not_started',
    owner: '',
    evidenceNote: '',
    updatedAt: BASE_TS,
  },
  {
    id: 'gov-owasp-4',
    framework: 'OWASP Top 10',
    code: 'A06:2021',
    domain: 'Components',
    title: 'Track software dependencies and check advisories via OSV.dev',
    status: 'not_started',
    owner: '',
    evidenceNote: '',
    updatedAt: BASE_TS,
  },
];

export function computeGovernanceReadiness(controls: GovernanceControl[]): GovernanceReadiness {
  let implemented = 0;
  let inProgress = 0;
  let notStarted = 0;
  let notApplicable = 0;

  for (const c of controls) {
    if (c.status === 'implemented') implemented += 1;
    else if (c.status === 'in_progress') inProgress += 1;
    else if (c.status === 'not_applicable') notApplicable += 1;
    else notStarted += 1;
  }

  const applicable = Math.max(0, controls.length - notApplicable);
  const readinessPct =
    applicable === 0 ? 0 : Math.round(((implemented + inProgress * 0.5) / applicable) * 100);

  return {
    total: controls.length,
    applicable,
    implemented,
    inProgress,
    notStarted,
    notApplicable,
    readinessPct,
  };
}

export function buildGovernanceCsv(controls: GovernanceControl[]): string {
  const header = ['Framework', 'Code', 'Domain', 'Control', 'Status', 'Owner', 'Evidence', 'UpdatedAt'];
  const rows = [
    header,
    ...controls.map((c) => [
      c.framework,
      c.code,
      c.domain,
      c.title,
      c.status,
      c.owner || 'Unassigned',
      c.evidenceNote || '',
      c.updatedAt,
    ]),
  ];
  return rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(',')).join('\n');
}

export function validateRoeDraft(draft: {
  targetScope: string;
  authorizedBy: string;
  validFrom: string;
  validUntil: string;
  allowedTests: string;
  emergencyContact: string;
}): { ok: true; entry: Omit<RoeEntry, 'id' | 'createdAt' | 'status'> } | { ok: false; error: string } {
  const targetScope = draft.targetScope.trim();
  const authorizedBy = draft.authorizedBy.trim();
  const validFrom = draft.validFrom.trim();
  const validUntil = draft.validUntil.trim();
  const allowedTests = draft.allowedTests.trim() || 'Passive DNS/TLS & Header Audit';
  const emergencyContact = draft.emergencyContact.trim();

  if (!targetScope) return { ok: false, error: 'Enter the authorized domain, IP range, or asset scope.' };
  if (!authorizedBy) return { ok: false, error: 'Enter the name/role of the approving owner.' };
  if (!validFrom || !validUntil) return { ok: false, error: 'Select both valid start and expiration dates.' };
  if (validUntil < validFrom) return { ok: false, error: 'Expiration date must be on or after the start date.' };

  return {
    ok: true,
    entry: {
      targetScope: targetScope.slice(0, 180),
      authorizedBy: authorizedBy.slice(0, 120),
      validFrom,
      validUntil,
      allowedTests: allowedTests.slice(0, 200),
      emergencyContact: emergencyContact.slice(0, 120),
    },
  };
}

export function computeRoeStatus(validFrom: string, validUntil: string, todayIso?: string): RoeEntry['status'] {
  const today = (todayIso ?? new Date().toISOString()).slice(0, 10);
  if (today < validFrom) return 'pending';
  if (today > validUntil) return 'expired';
  return 'active';
}

export function exportRuleAsSigmaYaml(rule: AlertRule): string {
  const safeName = rule.name.replace(/"/g, "'");
  const safeCat = rule.category.replace(/"/g, "'");
  const safeKw = rule.keyword.trim().replace(/"/g, "'");
  const lines = [
    `title: "${safeName}"`,
    `id: ${rule.id.toLowerCase()}`,
    `status: ${rule.enabled ? 'stable' : 'deprecated'}`,
    `description: "CyberVerse SOC alert rule routing ${rule.minSeverity}+ events to ${rule.channel}"`,
    `level: ${rule.minSeverity === 'info' ? 'informational' : rule.minSeverity}`,
    `tags:`,
    `  - category.${safeCat.toLowerCase().replace(/\s+/g, '_')}`,
    ...(rule.autoEscalate ? [`  - sla.auto_escalate`] : []),
    `detection:`,
    `  selection:`,
    `    category: "${safeCat}"`,
    ...(safeKw ? [`    message|contains: "${safeKw}"`] : []),
    `  condition: selection`,
  ];
  return lines.join('\n');
}

export function exportRulesBundleJson(rules: AlertRule[]): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      schema: 'cyberverse-alert-rules/v1',
      slaMatrix: SLA_ESCALATION_MATRIX,
      ruleCount: rules.length,
      rules,
    },
    null,
    2
  );
}
