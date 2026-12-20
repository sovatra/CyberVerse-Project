import type { CollaborationNote, Language, ThreatEvent } from './types';

export interface ResponseChecklistItem {
  id: string;
  phase: 'Triage' | 'Contain' | 'Eradicate' | 'Verify';
  labelEn: string;
  labelKm: string;
}

export interface TimelineEntry {
  id: string;
  timestamp: string;
  title: string;
  detail: string;
  kind: 'detected' | 'rule' | 'status' | 'checklist' | 'note';
}

const CATEGORY_PLAYBOOKS: Record<ThreatEvent['category'], ResponseChecklistItem[]> = {
  'SQL Injection': [
    {
      id: 'sqli-waf',
      phase: 'Contain',
      labelEn: 'Verify edge WAF blocked payload & source IP',
      labelKm: 'ផ្ទៀងផ្ទាត់ថា WAF បានទប់ស្កាត់ Payload និង IP ប្រភព',
    },
    {
      id: 'sqli-logs',
      phase: 'Triage',
      labelEn: 'Inspect DB audit logs for unusual SELECT/UNION queries',
      labelKm: 'ពិនិត្យ Log មូលដ្ឋានទិន្នន័យរកសំណួរ UNION/SELECT មិនប្រក្រតី',
    },
    {
      id: 'sqli-param',
      phase: 'Eradicate',
      labelEn: 'Confirm parameterized query fix on affected endpoint',
      labelKm: 'បញ្ជាក់ការកែសម្រួល Parameterized Query លើ Endpoint',
    },
    {
      id: 'sqli-verify',
      phase: 'Verify',
      labelEn: 'Re-run SQLi probe verification & close ticket',
      labelKm: 'តេស្តផ្ទៀងផ្ទាត់ឡើងវិញ និងបិទករណី',
    },
  ],
  'Port Exposure': [
    {
      id: 'port-fw',
      phase: 'Contain',
      labelEn: 'Restrict exposed port to internal VLAN / VPN',
      labelKm: 'ដាក់កម្រិតច្រកដែលបើកឲ្យប្រើតែក្នុង VLAN/VPN ខាងក្នុង',
    },
    {
      id: 'port-conn',
      phase: 'Triage',
      labelEn: 'Review active sessions & lateral connection logs',
      labelKm: 'ពិនិត្យ Session សកម្ម និង Log ការភ្ជាប់ផ្ទៃក្នុង',
    },
    {
      id: 'port-auth',
      phase: 'Eradicate',
      labelEn: 'Rotate service credentials & bind daemon to loopback',
      labelKm: 'ប្តូរពាក្យសម្ងាត់សេវា និងចង Daemon ទៅកាន់ Loopback',
    },
    {
      id: 'port-verify',
      phase: 'Verify',
      labelEn: 'Confirm external port scan reports filtered/closed',
      labelKm: 'បញ្ជាក់ថាស្កេនខាងក្រៅបង្ហាញថាបិទ ឬច្រោះរួចរាល់',
    },
  ],
  'TLS Policy': [
    {
      id: 'tls-proto',
      phase: 'Triage',
      labelEn: 'Identify clients still negotiating TLS 1.0/1.1 or weak ciphers',
      labelKm: 'កំណត់ Client ដែលនៅប្រើ TLS 1.0/1.1 ឬ Cipher ខ្សោយ',
    },
    {
      id: 'tls-cfg',
      phase: 'Contain',
      labelEn: 'Enforce TLS 1.2/1.3 & AEAD ciphers on edge proxy',
      labelKm: 'បង្ខំឲ្យប្រើ TLS 1.2/1.3 និង AEAD Cipher លើ Proxy',
    },
    {
      id: 'tls-hsts',
      phase: 'Eradicate',
      labelEn: 'Renew expiring certificate & enable HSTS + OCSP stapling',
      labelKm: 'បន្តសុពលភាពវិញ្ញាបនបត្រ និងបើក HSTS + OCSP Stapling',
    },
    {
      id: 'tls-verify',
      phase: 'Verify',
      labelEn: 'Run Live Domain Diagnostics & confirm A/A+ grade',
      labelKm: 'រត់ការវិភាគ Domain ផ្ទាល់ និងបញ្ជាក់ចំណាត់ថ្នាក់ A/A+',
    },
  ],
  'Brute Force': [
    {
      id: 'bf-rate',
      phase: 'Contain',
      labelEn: 'Enable rate limit / temporary ASN ban on auth endpoint',
      labelKm: 'បើកការកំណត់អត្រា ឬបិទ ASN ជាបណ្តោះអាសន្ន',
    },
    {
      id: 'bf-mfa',
      phase: 'Triage',
      labelEn: 'Check whether any targeted account succeeded login',
      labelKm: 'ពិនិត្យថាតើមានគណនីណាត្រូវបានចូលបានសម្រេចឬទេ',
    },
    {
      id: 'bf-reset',
      phase: 'Eradicate',
      labelEn: 'Enforce MFA & revoke stale refresh sessions',
      labelKm: 'បង្ខំឲ្យប្រើ MFA និងលុប Session ចាស់ៗ',
    },
    {
      id: 'bf-verify',
      phase: 'Verify',
      labelEn: 'Monitor failed-auth spike drops back to baseline',
      labelKm: 'តាមដានឲ្យចំនួនការចូលបរាជ័យធ្លាក់មកកម្រិតធម្មតា',
    },
  ],
  'Privilege Escalation': [
    {
      id: 'priv-iso',
      phase: 'Contain',
      labelEn: 'Suspend elevated token / isolate affected host',
      labelKm: 'ផ្អាក Token សិទ្ធិខ្ពស់ និងដាក់ Host ឲ្យនៅដាច់ដោយឡែក',
    },
    {
      id: 'priv-audit',
      phase: 'Triage',
      labelEn: 'Trace sudoers, IAM policy, or role assignment delta',
      labelKm: 'តាមដានការផ្លាស់ប្តូរ sudoers ឬ IAM/Role Policy',
    },
    {
      id: 'priv-revoke',
      phase: 'Eradicate',
      labelEn: 'Revert unauthorized privilege change & rotate keys',
      labelKm: 'ដកហូតសិទ្ធិខុសច្បាប់ និងប្តូរ Key សុវត្ថិភាព',
    },
    {
      id: 'priv-verify',
      phase: 'Verify',
      labelEn: 'Confirm least-privilege baseline restored',
      labelKm: 'បញ្ជាក់ថាសិទ្ធិត្រូវបានកំណត់ត្រឹមកម្រិតចាំបាច់',
    },
  ],
  'Malware C2': [
    {
      id: 'mal-iso',
      phase: 'Contain',
      labelEn: 'Quarantine flagged file & isolate host outbound network',
      labelKm: 'ដាក់ឯកសារសង្ស័យឲ្យនៅដាច់ដោយឡែក និងកាត់ផ្តាច់បណ្តាញចេញក្រៅ',
    },
    {
      id: 'mal-hash',
      phase: 'Triage',
      labelEn: 'Inspect SHA-256 hash & check startup persistence hooks',
      labelKm: 'ពិនិត្យ SHA-256 និងកន្លែងលាក់ខ្លួន Startup/Persistence',
    },
    {
      id: 'mal-del',
      phase: 'Eradicate',
      labelEn: 'Remove malicious binary & terminate linked process',
      labelKm: 'លុបឯកសារមេរោគ និងបញ្ឈប់ដំណើរការដែលពាក់ព័ន្ធ',
    },
    {
      id: 'mal-verify',
      phase: 'Verify',
      labelEn: 'Run Full Deep Scan across endpoint to confirm clean state',
      labelKm: 'រត់ Deep Scan ពេញលេញដើម្បីបញ្ជាក់ថាម៉ាស៊ីនស្អាត',
    },
  ],
  'Header Misconfig': [
    {
      id: 'hdr-review',
      phase: 'Triage',
      labelEn: 'Capture missing CSP, HSTS, X-Frame-Options headers',
      labelKm: 'កត់ត្រា Header ដែលខ្វះ (CSP, HSTS, X-Frame-Options)',
    },
    {
      id: 'hdr-apply',
      phase: 'Contain',
      labelEn: 'Deploy hardened security headers at CDN / reverse proxy',
      labelKm: 'ដាក់ Security Headers លើ CDN ឬ Reverse Proxy',
    },
    {
      id: 'hdr-verify',
      phase: 'Verify',
      labelEn: 'Re-run Live Domain Diagnostics to confirm score upgrade',
      labelKm: 'រត់ការវិភាគ Domain ផ្ទាល់ឡើងវិញដើម្បីបញ្ជាក់ពិន្ទុ',
    },
  ],
};

export function getChecklistForIncident(incident: ThreatEvent): ResponseChecklistItem[] {
  return CATEGORY_PLAYBOOKS[incident.category] ?? CATEGORY_PLAYBOOKS['Port Exposure'];
}

export function getChecklistLabel(item: ResponseChecklistItem, lang: Language): string {
  return lang === 'km' ? item.labelKm : item.labelEn;
}

export function buildIncidentTimeline(
  incident: ThreatEvent,
  notes: CollaborationNote[],
  completedStepIds: string[],
  lang: Language
): TimelineEntry[] {
  const entries: TimelineEntry[] = [
    {
      id: `tl-detect-${incident.id}`,
      timestamp: incident.timestamp,
      title: lang === 'km' ? `រកឃើញដោយ ${incident.sensor}` : `Detected by ${incident.sensor}`,
      detail: `${incident.sourceIp} → ${incident.targetAsset}`,
      kind: 'detected',
    },
  ];

  if (incident.matchedRuleId) {
    entries.push({
      id: `tl-rule-${incident.id}`,
      timestamp: incident.timestamp,
      title:
        lang === 'km'
          ? `ត្រូវគ្នានឹងច្បាប់ជូនដំណឹង ${incident.matchedRuleId}`
          : `Matched alert rule ${incident.matchedRuleId}`,
      detail: `${incident.severity.toUpperCase()} · ${incident.category}`,
      kind: 'rule',
    });
  }

  const relatedNotes = notes.filter(
    (n) => n.relatedRef === incident.id || n.relatedRef === incident.targetAsset
  );
  for (const note of relatedNotes.slice(0, 4)) {
    entries.push({
      id: `tl-note-${note.id}`,
      timestamp: note.timestamp,
      title: note.author,
      detail: note.content,
      kind: 'note',
    });
  }

  const playbook = getChecklistForIncident(incident);
  const doneCount = playbook.filter((s) => completedStepIds.includes(s.id)).length;
  if (doneCount > 0) {
    entries.push({
      id: `tl-check-${incident.id}`,
      timestamp: incident.timestamp,
      title:
        lang === 'km'
          ? `បញ្ជីឆ្លើយតបបានបញ្ចប់ ${doneCount}/${playbook.length}`
          : `Response checklist ${doneCount}/${playbook.length} completed`,
      detail:
        doneCount === playbook.length
          ? lang === 'km'
            ? 'គ្រប់ជំហានឆ្លើយតបទាំងអស់ត្រូវបានបញ្ចប់'
            : 'All playbook steps completed'
          : lang === 'km'
            ? 'កំពុងអនុវត្តជំហានការពារបន្ថែម'
            : 'Remediation steps in progress',
      kind: 'checklist',
    });
  }

  entries.push({
    id: `tl-status-${incident.id}`,
    timestamp: incident.timestamp,
    title:
      lang === 'km'
        ? `ស្ថានភាពបច្ចុប្បន្ន៖ ${incident.status}`
        : `Current status: ${incident.status}`,
    detail: lang === 'km' ? `អ្នកទទួលបន្ទុក៖ ${incident.assignee}` : `Assigned to ${incident.assignee}`,
    kind: 'status',
  });

  return entries;
}

/**
 * Neutralize spreadsheet formula-injection characters before RFC-4180 CSV quoting.
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? '');
  const trimmed = str.replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function buildIncidentCsv(
  incident: ThreatEvent,
  completedStepIds: string[],
  lang: Language = 'en'
): string {
  const checklist = getChecklistForIncident(incident);
  const completedLabels = checklist
    .filter((item) => completedStepIds.includes(item.id))
    .map((item) => getChecklistLabel(item, lang))
    .join('; ');

  const headers = [
    'Incident ID',
    'Timestamp',
    'Severity',
    'Category',
    'Status',
    'Title',
    'Source IP',
    'Target Asset',
    'Sensor',
    'Assignee',
    'Matched Rule',
    'Summary',
    'Recommended Action',
    'Checklist Completed',
    'Completed Steps',
  ];

  const row = [
    incident.id,
    incident.timestamp,
    incident.severity.toUpperCase(),
    incident.category,
    incident.status,
    incident.title,
    incident.sourceIp,
    incident.targetAsset,
    incident.sensor,
    incident.assignee,
    incident.matchedRuleId ?? '',
    incident.summary,
    incident.recommendedAction,
    `${completedStepIds.filter((id) => checklist.some((c) => c.id === id)).length}/${checklist.length}`,
    completedLabels,
  ];

  return `${headers.map(escapeCsvCell).join(',')}\r\n${row.map(escapeCsvCell).join(',')}\r\n`;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
