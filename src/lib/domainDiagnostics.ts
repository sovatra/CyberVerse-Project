export interface LiveHeaderCheck {
  name: string;
  present: boolean;
  value: string | null;
  status: 'pass' | 'warn' | 'fail';
  note: string;
}

export interface LiveDomainDiagnosticResult {
  domain: string;
  resolvedIp: string;
  checkedAt: string;
  latencyMs: number;
  tls: {
    authorized: boolean;
    authorizationError: string | null;
    protocol: string;
    cipher: string;
    subject: string;
    issuer: string;
    validFrom: string;
    validTo: string;
    expiresInDays: number;
    sanList: string[];
    keyBits: number | null;
    grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
    score: number;
  };
  http: {
    statusCode: number | null;
    reachable: boolean;
    headerScore: number;
    headers: LiveHeaderCheck[];
  };
  dns: {
    a: string[];
    aaaa: string[];
    ns: string[];
    mx: Array<{ exchange: string; priority: number }>;
    caa: string[];
    hasSpf: boolean;
    hasDmarc: boolean;
    dmarcRecord: string | null;
  };
  recommendations: string[];
}

export function normalizeDomainInput(raw: string): string {
  let clean = raw.trim().toLowerCase();
  clean = clean.replace(/^https?:\/\//i, '');
  clean = clean.split(/[/?#]/)[0] ?? '';
  clean = clean.replace(/:\d+$/, '');
  clean = clean.replace(/\.$/, '');
  return clean;
}

const HOSTNAME_RE =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export function isValidPublicDomainSyntax(raw: string): { ok: true; domain: string } | { ok: false; error: string } {
  if (raw.includes('@')) {
    return { ok: false, error: 'Domain must not include user credentials.' };
  }
  const domain = normalizeDomainInput(raw);
  if (!domain || domain.length > 253) {
    return { ok: false, error: 'Enter a valid public domain name (e.g., example.com).' };
  }
  if (
    domain === 'localhost' ||
    domain.endsWith('.local') ||
    domain.endsWith('.internal') ||
    domain.endsWith('.localhost')
  ) {
    return { ok: false, error: 'Local and internal hostnames are not permitted.' };
  }
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(domain) || domain.includes(':')) {
    return { ok: false, error: 'Enter a domain name rather than a raw IP address.' };
  }
  if (!HOSTNAME_RE.test(domain)) {
    return { ok: false, error: 'Invalid domain format. Example: example.com' };
  }
  return { ok: true, domain };
}
