/**
 * Strictly legal, defensive ISP & CERT abuse-contact lookup parser and incident report drafter.
 * Uses public RDAP (Registration Data Access Protocol) records so defenders can formally report
 * abusive traffic to the responsible network operator — zero retaliation or offensive action.
 */

export interface AbuseContactResult {
  ip: string;
  reverseDns: string | null;
  networkHandle: string;
  networkName: string;
  country: string;
  cidr: string;
  abuseEmails: string[];
  abusePhone: string | null;
  rdapUrl: string;
  reportSubject: string;
  reportBody: string;
  source: 'rdap.arin.net';
  checkedAt: string;
}

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}$/;

interface RdapEntity {
  roles?: unknown;
  vcardArray?: unknown;
  entities?: unknown;
}

function collectVcardContact(
  vcardArray: unknown,
  emails: Set<string>,
  phones: string[]
): void {
  if (!Array.isArray(vcardArray) || vcardArray.length < 2) return;
  const fields = vcardArray[1];
  if (!Array.isArray(fields)) return;
  for (const field of fields) {
    if (!Array.isArray(field) || field.length < 4) continue;
    const type = String(field[0] || '').toLowerCase();
    const rawValue = String(field[3] || '').trim();
    if (type === 'email') {
      const cleaned = rawValue.replace(/^mailto:/i, '').trim().toLowerCase();
      if (EMAIL_RE.test(cleaned) && emails.size < 6) {
        emails.add(cleaned);
      }
    } else if (type === 'tel' && phones.length < 2) {
      const cleaned = rawValue.replace(/^tel:/i, '').replace(/[^\d+().\s-]/g, '').trim();
      if (cleaned.length >= 6) phones.push(cleaned.slice(0, 32));
    }
  }
}

function walkRdapEntities(
  entities: unknown,
  abuseEmails: Set<string>,
  fallbackEmails: Set<string>,
  phones: string[],
  depth = 0
): void {
  if (!Array.isArray(entities) || depth > 4) return;
  for (const raw of entities) {
    if (!raw || typeof raw !== 'object') continue;
    const entity = raw as RdapEntity;
    const roles = Array.isArray(entity.roles)
      ? entity.roles.map((r) => String(r).toLowerCase())
      : [];
    const isAbuse = roles.includes('abuse');
    const targetEmails = isAbuse ? abuseEmails : fallbackEmails;
    collectVcardContact(entity.vcardArray, targetEmails, phones);
    if (Array.isArray(entity.entities)) {
      walkRdapEntities(entity.entities, abuseEmails, fallbackEmails, phones, depth + 1);
    }
  }
}

function sanitizeHeaderLine(text: string, maxLen = 120): string {
  return text.replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen);
}

/**
 * Generates a lawful, evidence-focused abuse notification draft for the network operator or CERT.
 */
export function buildLegalAbuseReportDraft(input: {
  ip: string;
  networkName: string;
  reverseDns: string | null;
  checkedAt: string;
  incidentNote?: string;
}): { subject: string; body: string } {
  const safeIp = sanitizeHeaderLine(input.ip, 64);
  const safeNote = sanitizeHeaderLine(
    input.incidentNote || 'Suspicious unauthorized scanning / repeated failed authentication attempts observed.',
    280
  );
  const subject = `[Abuse Report] Unauthorized activity from ${safeIp}`;
  const body = [
    `Hello ${input.networkName || 'Network Abuse'} Team,`,
    '',
    `We are reporting observed suspicious/unauthorized network activity originating from an IP address registered in your network space.`,
    '',
    `Source IP: ${safeIp}`,
    `Reverse DNS (PTR): ${input.reverseDns || 'None'}`,
    `Observation Timestamp (UTC): ${input.checkedAt}`,
    `Summary: ${safeNote}`,
    '',
    `Recommended Defensive Action:`,
    `- Please review your logs for this host and check whether the system is compromised or violating your Acceptable Use Policy.`,
    `- Let us know if you need sanitized packet timestamps or server log excerpts for investigation.`,
    '',
    `Note: Prepared via lawful defensive logging and public RDAP lookup (zero retaliatory traffic sent).`,
  ].join('\n');
  return { subject, body };
}

/**
 * Safely parses a public RDAP IP lookup JSON payload into a normalized defensive abuse-contact record.
 */
export function parseRdapAbuseInfo(
  ip: string,
  rdapJson: unknown,
  reverseDns: string | null = null,
  incidentNote?: string
): AbuseContactResult {
  const data = rdapJson && typeof rdapJson === 'object' ? (rdapJson as Record<string, unknown>) : {};
  const networkHandle = typeof data.handle === 'string' ? data.handle.slice(0, 64) : 'Unknown';
  const networkName = typeof data.name === 'string' ? data.name.slice(0, 120) : 'Unknown Network';
  const country = typeof data.country === 'string' ? data.country.slice(0, 8) : '';

  let cidr = '';
  if (Array.isArray(data.cidr0_cidrs) && data.cidr0_cidrs.length > 0) {
    const first = data.cidr0_cidrs[0] as Record<string, unknown>;
    const prefix = typeof first.v4prefix === 'string' ? first.v4prefix : typeof first.v6prefix === 'string' ? first.v6prefix : '';
    const len = typeof first.length === 'number' ? first.length : null;
    if (prefix && len !== null) cidr = `${prefix}/${len}`;
  }

  const abuseEmails = new Set<string>();
  const fallbackEmails = new Set<string>();
  const phones: string[] = [];
  walkRdapEntities(data.entities, abuseEmails, fallbackEmails, phones);

  const chosenEmails = abuseEmails.size > 0 ? Array.from(abuseEmails) : Array.from(fallbackEmails);
  const checkedAt = new Date().toISOString();
  const draft = buildLegalAbuseReportDraft({
    ip,
    networkName,
    reverseDns,
    checkedAt,
    incidentNote,
  });

  return {
    ip,
    reverseDns,
    networkHandle,
    networkName,
    country,
    cidr,
    abuseEmails: chosenEmails.slice(0, 6),
    abusePhone: phones[0] ?? null,
    rdapUrl: `https://rdap.arin.net/registry/ip/${encodeURIComponent(ip)}`,
    reportSubject: draft.subject,
    reportBody: draft.body,
    source: 'rdap.arin.net',
    checkedAt,
  };
}
