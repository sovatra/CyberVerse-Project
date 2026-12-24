export type AegisSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';
export type AegisGrade = 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';

export interface AegisFrameworkIntel {
  id: string;
  name: string;
  category: string;
  origin: string;
  capabilities: string[];
  signals: string[];
  riskLevel: 'critical' | 'high';
}

export const AI_THREAT_FRAMEWORKS: AegisFrameworkIntel[] = [
  {
    id: 'artex',
    name: 'ARTEX',
    category: 'Autonomous Multi-Agent Exploitation',
    origin: 'Publicized late-2026 threat-intelligence framework linked to automated financial intrusions',
    capabilities: [
      'Chains recon, vulnerability mapping, and exploit script generation at machine speed',
      'Runs 24/7 parallel probing across exposed web apps, APIs, and cloud gateways',
      'Operates at very low compute cost per campaign compared to human teams',
    ],
    signals: ['artex', 'artex-agent', 'artexbot'],
    riskLevel: 'critical',
  },
  {
    id: 'cyberstrike',
    name: 'CyberStrikeAI',
    category: 'AI-Assisted Pentest Orchestrator',
    origin: 'Repurposed open-source multi-agent security testing toolchain',
    capabilities: [
      'Coordinates port scanners, web fuzzers, and credential tests automatically',
      'Adapts payloads dynamically based on HTTP error and header feedback',
    ],
    signals: ['cyberstrike', 'cyberstrikeai'],
    riskLevel: 'critical',
  },
  {
    id: 'hexstrike',
    name: 'HexStrike AI',
    category: 'MCP / Tool-Chaining Offensive Suite',
    origin: 'Automated security-tooling wrapper driven by LLM planning loops',
    capabilities: [
      'Connects LLM planners to standard recon and web-scanning utilities',
      'Generates high-volume targeted probing against APIs and admin paths',
    ],
    signals: ['hexstrike', 'hexstrike-ai'],
    riskLevel: 'high',
  },
  {
    id: 'cairn',
    name: 'Cairn',
    category: 'Autonomous Recon & Enumeration Agent',
    origin: 'Agentic offensive framework observed in late-2026 automated campaigns',
    capabilities: [
      'Maps subdomains, exposed documentation, and stale endpoints continuously',
      'Produces structured attack graphs for follow-on exploitation',
    ],
    signals: ['cairn-agent', 'cairn/'],
    riskLevel: 'high',
  },
  {
    id: 'strix',
    name: 'Strix',
    category: 'Automated Web & API Exploitation Agent',
    origin: 'Open-source autonomous web security testing agent',
    capabilities: [
      'Discovers and validates auth bypasses, injections, and exposed secrets',
      'Iterates payloads automatically until response signatures change',
    ],
    signals: ['strix-agent', 'strix/'],
    riskLevel: 'high',
  },
  {
    id: 'pentagi',
    name: 'PentAGI',
    category: 'Autonomous Penetration-Testing Agent',
    origin: 'Multi-agent penetration-testing orchestrator using sandboxed tools',
    capabilities: [
      'Automates end-to-end target enumeration, scanning, and reporting',
      'Runs repeatable attack workflows with minimal operator intervention',
    ],
    signals: ['pentagi', 'pentagi/'],
    riskLevel: 'high',
  },
];

export const AEGIS_FIXED_PROBE_PATHS = [
  { path: '/.env', label: 'Environment Secrets (.env)', severity: 'critical' as AegisSeverity },
  { path: '/.git/config', label: 'Git Repository Config', severity: 'critical' as AegisSeverity },
  { path: '/openapi.json', label: 'OpenAPI Schema', severity: 'medium' as AegisSeverity },
  { path: '/swagger.json', label: 'Swagger API Spec', severity: 'medium' as AegisSeverity },
  { path: '/graphql', label: 'GraphQL Endpoint', severity: 'medium' as AegisSeverity },
  { path: '/server-status', label: 'Apache Server Status', severity: 'high' as AegisSeverity },
  { path: '/wp-login.php', label: 'WordPress Login Surface', severity: 'low' as AegisSeverity },
  { path: '/.well-known/security.txt', label: 'Security Policy (security.txt)', severity: 'info' as AegisSeverity },
] as const;

export const TRACKED_AI_CRAWLERS = [
  'GPTBot',
  'ClaudeBot',
  'Bytespider',
  'CCBot',
  'PerplexityBot',
  'Google-Extended',
  'Meta-ExternalAgent',
  'Amazonbot',
] as const;

export interface AegisHeaderFinding {
  name: string;
  present: boolean;
  value: string | null;
  status: 'pass' | 'warn' | 'fail';
  weight: number;
  detail: string;
}

export interface AegisPathProbe {
  path: string;
  label: string;
  severity: AegisSeverity;
  statusCode: number | null;
  exposed: boolean;
  note: string;
}

export interface AegisRobotsCheck {
  reachable: boolean;
  statusCode: number | null;
  blockedCrawlers: string[];
  allowedCrawlers: string[];
  hasWildcardDisallow: boolean;
}

export interface AegisExposureScanInput {
  domain: string;
  resolvedIp: string;
  reachable: boolean;
  statusCode: number | null;
  tlsValid: boolean;
  tlsProtocol: string | null;
  headers: Record<string, string | null>;
  robots: AegisRobotsCheck;
  pathProbes: AegisPathProbe[];
  latencyMs: number;
}

export interface AegisRemediation {
  priority: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  action: string;
}

export interface AegisExposureScanResult extends AegisExposureScanInput {
  score: number;
  grade: AegisGrade;
  fingerprintLeaks: Array<{ header: string; value: string }>;
  wafDetected: string | null;
  rateLimitDetected: boolean;
  headerChecks: AegisHeaderFinding[];
  remediations: AegisRemediation[];
  scannedAt: string;
}

function getHeader(headers: Record<string, string | null>, key: string): string | null {
  const lower = key.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower && typeof v === 'string' && v.trim()) {
      return v.trim().slice(0, 260);
    }
  }
  return null;
}

export function detectWafProvider(headers: Record<string, string | null>): string | null {
  const server = (getHeader(headers, 'server') || '').toLowerCase();
  const via = (getHeader(headers, 'via') || '').toLowerCase();
  if (getHeader(headers, 'cf-ray') || server.includes('cloudflare')) return 'Cloudflare';
  if (getHeader(headers, 'x-sucuri-id') || server.includes('sucuri')) return 'Sucuri WAF';
  if (getHeader(headers, 'x-amz-cf-id') || via.includes('cloudfront')) return 'AWS CloudFront / WAF';
  if (getHeader(headers, 'x-akamai-transformed') || server.includes('akamaighost')) return 'Akamai Edge';
  if (getHeader(headers, 'x-fastly-request-id') || getHeader(headers, 'fastly-restarts')) return 'Fastly';
  if (getHeader(headers, 'x-vercel-id') || server.includes('vercel')) return 'Vercel Edge';
  if (getHeader(headers, 'x-nf-request-id') || server.includes('netlify')) return 'Netlify Edge';
  if (server.includes('ddos-guard')) return 'DDoS-Guard';
  if (getHeader(headers, 'x-iinfo')) return 'Imperva Incapsula';
  return null;
}

export function parseRobotsTxtForAiBots(body: string, statusCode: number | null): AegisRobotsCheck {
  const reachable = statusCode !== null && statusCode >= 200 && statusCode < 300;
  if (!reachable || !body.trim()) {
    return {
      reachable: false,
      statusCode,
      blockedCrawlers: [],
      allowedCrawlers: [...TRACKED_AI_CRAWLERS],
      hasWildcardDisallow: false,
    };
  }

  const lines = body.slice(0, 16000).split(/\r?\n/);
  const rules = new Map<string, string[]>();
  let currentAgents: string[] = [];
  let sawDirective = false;

  for (const rawLine of lines) {
    const clean = rawLine.split('#')[0].trim();
    if (!clean) continue;
    const colonIdx = clean.indexOf(':');
    if (colonIdx === -1) continue;
    const key = clean.slice(0, colonIdx).trim().toLowerCase();
    const value = clean.slice(colonIdx + 1).trim();

    if (key === 'user-agent') {
      if (sawDirective) {
        currentAgents = [];
        sawDirective = false;
      }
      currentAgents.push(value.toLowerCase());
      if (!rules.has(value.toLowerCase())) rules.set(value.toLowerCase(), []);
    } else if (key === 'disallow' && currentAgents.length > 0) {
      sawDirective = true;
      for (const agent of currentAgents) {
        const list = rules.get(agent) ?? [];
        list.push(value);
        rules.set(agent, list);
      }
    } else if (key === 'allow') {
      sawDirective = true;
    }
  }

  const hasWildcardDisallow = (rules.get('*') ?? []).some((p) => p === '/' || p === '/*');
  const blockedCrawlers: string[] = [];
  const allowedCrawlers: string[] = [];

  for (const bot of TRACKED_AI_CRAWLERS) {
    const botRules = rules.get(bot.toLowerCase()) ?? [];
    const explicitlyBlocked = botRules.some((p) => p === '/' || p === '/*');
    if (explicitlyBlocked || (hasWildcardDisallow && botRules.length === 0)) {
      blockedCrawlers.push(bot);
    } else {
      allowedCrawlers.push(bot);
    }
  }

  return {
    reachable: true,
    statusCode,
    blockedCrawlers,
    allowedCrawlers,
    hasWildcardDisallow,
  };
}

export function scoreAegisExposure(input: AegisExposureScanInput): AegisExposureScanResult {
  let score = 100;
  const remediations: AegisRemediation[] = [];
  const headers = input.headers;

  if (!input.reachable) {
    return {
      ...input,
      score: 0,
      grade: 'F',
      fingerprintLeaks: [],
      wafDetected: null,
      rateLimitDetected: false,
      headerChecks: [],
      remediations: [
        {
          priority: 'high',
          title: 'HTTPS Endpoint Unreachable',
          action: 'Verify port 443 is reachable over TLS and check firewall/reverse-proxy availability.',
        },
      ],
      scannedAt: new Date().toISOString(),
    };
  }

  if (!input.tlsValid) {
    score -= 22;
    remediations.push({
      priority: 'critical',
      title: 'Invalid or Untrusted TLS Certificate',
      action: 'Install a valid CA-signed TLS certificate (e.g., Let’s Encrypt) and enforce TLS 1.2/1.3.',
    });
  } else if (input.tlsProtocol && /TLSv1(?:\.0|\.1)?$/i.test(input.tlsProtocol)) {
    score -= 12;
    remediations.push({
      priority: 'high',
      title: `Legacy TLS Protocol (${input.tlsProtocol})`,
      action: 'Disable TLS 1.0 and 1.1; allow only TLS 1.2 and TLS 1.3.',
    });
  }

  const hsts = getHeader(headers, 'strict-transport-security');
  const csp = getHeader(headers, 'content-security-policy');
  const xfo = getHeader(headers, 'x-frame-options');
  const xcto = getHeader(headers, 'x-content-type-options');
  const refPol = getHeader(headers, 'referrer-policy');
  const coop = getHeader(headers, 'cross-origin-opener-policy');
  const permPol = getHeader(headers, 'permissions-policy');

  const headerChecks: AegisHeaderFinding[] = [
    {
      name: 'Strict-Transport-Security',
      present: Boolean(hsts),
      value: hsts,
      status: hsts ? (/max-age=(?:[1-9]\d{6,})/i.test(hsts) ? 'pass' : 'warn') : 'fail',
      weight: 10,
      detail: hsts ? 'Forces HTTPS to block downgrade interception.' : 'Missing HSTS allows first-request downgrade probing.',
    },
    {
      name: 'Content-Security-Policy',
      present: Boolean(csp),
      value: csp,
      status: csp ? 'pass' : 'fail',
      weight: 14,
      detail: csp ? 'Limits script/connect origins against automated XSS injection.' : 'Missing CSP weakens browser-side exploit containment.',
    },
    {
      name: 'X-Frame-Options',
      present: Boolean(xfo) || Boolean(csp && /frame-ancestors/i.test(csp)),
      value: xfo || (csp && /frame-ancestors/i.test(csp) ? 'CSP frame-ancestors' : null),
      status: xfo || (csp && /frame-ancestors/i.test(csp)) ? 'pass' : 'warn',
      weight: 6,
      detail: 'Prevents clickjacking frames on login and admin screens.',
    },
    {
      name: 'X-Content-Type-Options',
      present: Boolean(xcto),
      value: xcto,
      status: xcto?.toLowerCase().includes('nosniff') ? 'pass' : 'warn',
      weight: 6,
      detail: 'Blocks MIME-sniffing tricks used by automated payload uploaders.',
    },
    {
      name: 'Referrer-Policy',
      present: Boolean(refPol),
      value: refPol,
      status: refPol ? 'pass' : 'warn',
      weight: 4,
      detail: 'Prevents URL tokens and internal paths leaking via Referer headers.',
    },
    {
      name: 'Cross-Origin-Opener-Policy',
      present: Boolean(coop),
      value: coop,
      status: coop ? 'pass' : 'warn',
      weight: 4,
      detail: 'Isolates browser context against cross-origin tab interference.',
    },
    {
      name: 'Permissions-Policy',
      present: Boolean(permPol),
      value: permPol,
      status: permPol ? 'pass' : 'warn',
      weight: 4,
      detail: 'Restricts camera, mic, USB, and geolocation APIs.',
    },
  ];

  for (const hc of headerChecks) {
    if (hc.status === 'fail') {
      score -= hc.weight;
      remediations.push({
        priority: hc.name === 'Content-Security-Policy' ? 'high' : 'medium',
        title: `Missing ${hc.name}`,
        action: hc.detail,
      });
    } else if (hc.status === 'warn') {
      score -= Math.round(hc.weight / 2);
    }
  }

  // Server & stack fingerprint leakage helps autonomous AI pick exact exploit scripts faster
  const fingerprintLeaks: Array<{ header: string; value: string }> = [];
  const leakHeaders = ['server', 'x-powered-by', 'x-aspnet-version', 'x-runtime', 'x-generator'];
  for (const lh of leakHeaders) {
    const val = getHeader(headers, lh);
    if (!val) continue;
    // Flag versioned values or tech-stack leak headers (ignore generic edge brand like "cloudflare" without version)
    const isVersioned = /\d+\.\d+/.test(val);
    const isStackLeak = lh !== 'server' || isVersioned || /apache|nginx|php|tomcat|express|openresty|iis/i.test(val);
    if (isStackLeak) {
      fingerprintLeaks.push({ header: lh, value: val });
    }
  }
  if (fingerprintLeaks.length > 0) {
    score -= Math.min(12, fingerprintLeaks.length * 4);
    remediations.push({
      priority: 'medium',
      title: 'Server Version Fingerprint Exposed',
      action: `Strip or hide ${fingerprintLeaks.map((f) => f.header).join(', ')} headers so AI scanners cannot immediately map CVE versions.`,
    });
  }

  // WAF / Edge bot protection & Rate Limit detection
  const wafDetected = detectWafProvider(headers);
  if (!wafDetected) {
    score -= 8;
    remediations.push({
      priority: 'medium',
      title: 'No Edge WAF / Bot Shield Detected',
      action: 'Place your site/API behind Cloudflare, CloudFront WAF, or Nginx rate-limiting + ModSecurity rules.',
    });
  }

  const rateLimitDetected = Boolean(
    getHeader(headers, 'x-ratelimit-limit') ||
      getHeader(headers, 'ratelimit-limit') ||
      getHeader(headers, 'ratelimit-policy') ||
      getHeader(headers, 'retry-after')
  );

  // Sensitive paths exposed to autonomous probing
  const securityTxtOk = input.pathProbes.some(
    (p) => p.path === '/.well-known/security.txt' && p.statusCode !== null && p.statusCode >= 200 && p.statusCode < 300
  );
  if (!securityTxtOk) {
    remediations.push({
      priority: 'low',
      title: 'Add /.well-known/security.txt',
      action: 'Publish a security contact file so legitimate researchers can report flaws safely.',
    });
  }

  for (const probe of input.pathProbes) {
    if (!probe.exposed) continue;
    if (probe.severity === 'critical') {
      score -= 30;
      remediations.push({
        priority: 'critical',
        title: `CRITICAL Exposure: ${probe.path}`,
        action: `Immediately block public access to ${probe.path} and rotate any leaked credentials, API keys, or repo secrets.`,
      });
    } else if (probe.severity === 'high') {
      score -= 16;
      remediations.push({
        priority: 'high',
        title: `Exposed Internal Endpoint: ${probe.path}`,
        action: `Restrict ${probe.path} to localhost/VPN only using Nginx or firewall rules.`,
      });
    } else if (probe.severity === 'medium') {
      score -= 8;
      remediations.push({
        priority: 'medium',
        title: `Public API Schema / Endpoint: ${probe.path}`,
        action: `Require authentication or IP allowlisting for ${probe.path} in production so AI agents cannot auto-map every API route.`,
      });
    } else if (probe.severity === 'low') {
      score -= 3;
      remediations.push({
        priority: 'low',
        title: `Login Surface Discoverable: ${probe.path}`,
        action: `Protect ${probe.path} with MFA/passkeys, rate limiting, and IP restrictions.`,
      });
    }
  }

  // AI Crawler rules bonus/penalty
  if (!input.robots.reachable || input.robots.blockedCrawlers.length === 0) {
    score -= 4;
    remediations.push({
      priority: 'low',
      title: 'AI Crawlers Not Restricted in robots.txt',
      action: 'Publish a robots.txt disallowing aggressive AI scrapers (GPTBot, ClaudeBot, Bytespider, CCBot, PerplexityBot).',
    });
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const grade: AegisGrade =
    score >= 92 ? 'A+' : score >= 82 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : score >= 40 ? 'D' : 'F';

  const order = { critical: 0, high: 1, medium: 2, low: 3 };
  remediations.sort((a, b) => order[a.priority] - order[b.priority]);

  return {
    ...input,
    score,
    grade,
    fingerprintLeaks,
    wafDetected,
    rateLimitDetected,
    headerChecks,
    remediations,
    scannedAt: new Date().toISOString(),
  };
}

// Strict IP validation so generated firewall/Nginx rules can never contain injected commands
const IPV4_REGEX = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;
const IPV6_REGEX = /^(?:[0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}$/;

export function isStrictIpLiteral(candidate: string): boolean {
  const s = candidate.trim();
  if (!s || s.length > 45) return false;
  if (IPV4_REGEX.test(s)) return true;
  if (s.includes(':') && IPV6_REGEX.test(s)) return true;
  return false;
}

export interface AegisLogFinding {
  lineNumber: number;
  ip: string | null;
  category: 'ai-framework' | 'ai-crawler' | 'scanner' | 'exploit-probe' | 'burst';
  severity: AegisSeverity;
  indicator: string;
  excerpt: string;
}

export interface AegisLogAnalysisResult {
  totalLines: number;
  suspiciousLines: number;
  aiFrameworkHits: number;
  aiCrawlerHits: number;
  scannerHits: number;
  exploitProbeHits: number;
  topSuspiciousIps: Array<{ ip: string; hits: number; score: number }>;
  findings: AegisLogFinding[];
  riskScore: number;
  riskLevel: 'clean' | 'low' | 'medium' | 'high' | 'critical';
  cloudflareWafRule: string;
  nginxDenyConfig: string;
  linuxUfwCommands: string;
}

const AI_AGENT_PATTERNS: Array<{ label: string; regex: RegExp; category: AegisLogFinding['category']; severity: AegisSeverity }> = [
  { label: 'ARTEX AI Agent', regex: /\b(?:artex|artex-agent|artexbot)\b/i, category: 'ai-framework', severity: 'critical' },
  { label: 'CyberStrikeAI', regex: /\bcyberstrike(?:ai)?\b/i, category: 'ai-framework', severity: 'critical' },
  { label: 'HexStrike AI', regex: /\bhexstrike(?:-ai)?\b/i, category: 'ai-framework', severity: 'critical' },
  { label: 'Cairn Agent', regex: /\bcairn(?:-agent|\/[\d.]+)/i, category: 'ai-framework', severity: 'high' },
  { label: 'Strix Agent', regex: /\bstrix(?:-agent|\/[\d.]+)/i, category: 'ai-framework', severity: 'high' },
  { label: 'PentAGI', regex: /\bpentagi\b/i, category: 'ai-framework', severity: 'high' },
  { label: 'Headless Browser Automation', regex: /\b(?:headlesschrome|playwright|puppeteer|phantomjs|selenium)\b/i, category: 'scanner', severity: 'medium' },
  { label: 'Autonomous Scanner (Nuclei/SQLMap/Nikto)', regex: /\b(?:nuclei|sqlmap|nikto|gobuster|ffuf|feroxbuster|dirbuster|wpscan|acunetix|masscan|zgrab2?|httpx)\b/i, category: 'scanner', severity: 'high' },
  { label: 'Scripted HTTP Client', regex: /\b(?:python-requests|go-http-client|aiohttp|scrapy|curl\/[\d.]+|libwww-perl)\b/i, category: 'scanner', severity: 'low' },
  { label: 'AI Crawler Bot', regex: /\b(?:gptbot|claudebot|bytespider|ccbot|perplexitybot|google-extended|meta-externalagent|amazonbot|anthropic-ai|omgilibot)\b/i, category: 'ai-crawler', severity: 'medium' },
];

const EXPLOIT_PATH_PATTERNS: Array<{ label: string; regex: RegExp; severity: AegisSeverity }> = [
  { label: 'Secret/Env Probe', regex: /(?:\/\.env(?:\.|$|\?|\s)|\/\.git\/|\/id_rsa|\/\.aws\/credentials|\/config\.ya?ml)/i, severity: 'critical' },
  { label: 'Cloud Metadata SSRF Probe', regex: /169\.254\.169\.254|metadata\.google\.internal/i, severity: 'critical' },
  { label: 'Path Traversal Attempt', regex: /(?:\.\.\/|%2e%2e%2f|%2e%2e\/)/i, severity: 'high' },
  { label: 'Command / Code Injection', regex: /(?:\/bin\/sh|\/bin\/bash|\$\{jndi:|%24%7bjndi:|eval\(|base64_decode|cmd=|exec=)/i, severity: 'critical' },
  { label: 'SQL Injection Probe', regex: /(?:union\s+select|union%20select|sleep\(\d+\)|benchmark\(|or%201=1|'\s*or\s*'1'='1)/i, severity: 'high' },
  { label: 'Admin / API Discovery Probe', regex: /(?:\/wp-login\.php|\/wp-admin|\/phpmyadmin|\/actuator(?:\/env|\/heapdump)?|\/server-status|\/swagger\.json|\/openapi\.json|\/cgi-bin\/)/i, severity: 'medium' },
];

export function analyzeLogsForAiAgents(rawLogs: string): AegisLogAnalysisResult {
  const capped = rawLogs.slice(0, 250_000);
  const lines = capped
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 2500);

  const findings: AegisLogFinding[] = [];
  const ipTotalHits = new Map<string, number>();
  const ipSuspiciousHits = new Map<string, number>();
  const ipScore = new Map<string, number>();
  const suspiciousLineSet = new Set<number>();

  let aiFrameworkHits = 0;
  let aiCrawlerHits = 0;
  let scannerHits = 0;
  let exploitProbeHits = 0;

  const weightOf = (sev: AegisSeverity) =>
    sev === 'critical' ? 28 : sev === 'high' ? 16 : sev === 'medium' ? 8 : sev === 'low' ? 3 : 0;

  lines.forEach((line, idx) => {
    const lineNumber = idx + 1;
    const ipMatch = line.match(/\b((?:\d{1,3}\.){3}\d{1,3}|(?:[0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4})\b/);
    const ip = ipMatch && isStrictIpLiteral(ipMatch[1]) ? ipMatch[1] : null;
    if (ip) {
      ipTotalHits.set(ip, (ipTotalHits.get(ip) ?? 0) + 1);
    }

    let matched = false;
    for (const pat of AI_AGENT_PATTERNS) {
      if (pat.regex.test(line)) {
        matched = true;
        if (pat.category === 'ai-framework') aiFrameworkHits += 1;
        else if (pat.category === 'ai-crawler') aiCrawlerHits += 1;
        else if (pat.category === 'scanner') scannerHits += 1;
        findings.push({
          lineNumber,
          ip,
          category: pat.category,
          severity: pat.severity,
          indicator: pat.label,
          excerpt: line.slice(0, 200),
        });
        if (ip) {
          ipScore.set(ip, (ipScore.get(ip) ?? 0) + weightOf(pat.severity));
        }
        break;
      }
    }

    for (const pat of EXPLOIT_PATH_PATTERNS) {
      if (pat.regex.test(line)) {
        matched = true;
        exploitProbeHits += 1;
        findings.push({
          lineNumber,
          ip,
          category: 'exploit-probe',
          severity: pat.severity,
          indicator: pat.label,
          excerpt: line.slice(0, 200),
        });
        if (ip) {
          ipScore.set(ip, (ipScore.get(ip) ?? 0) + weightOf(pat.severity));
        }
        break;
      }
    }

    if (matched) {
      suspiciousLineSet.add(lineNumber);
      if (ip) {
        ipSuspiciousHits.set(ip, (ipSuspiciousHits.get(ip) ?? 0) + 1);
      }
    }
  });

  // High-volume burst detection (autonomous rapid probing from single IP)
  for (const [ip, hits] of ipTotalHits.entries()) {
    if (hits >= 15) {
      const prevScore = ipScore.get(ip) ?? 0;
      ipScore.set(ip, prevScore + 20);
      ipSuspiciousHits.set(ip, Math.max(ipSuspiciousHits.get(ip) ?? 0, hits));
      findings.push({
        lineNumber: 0,
        ip,
        category: 'burst',
        severity: hits >= 40 ? 'high' : 'medium',
        indicator: `Rapid Burst Probing (${hits} requests)`,
        excerpt: `IP ${ip} generated ${hits} total lines inside this log window.`,
      });
    }
  }

  const topSuspiciousIps = Array.from(ipScore.entries())
    .map(([ip, score]) => ({
      ip,
      hits: ipSuspiciousHits.get(ip) ?? 0,
      score,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);

  const rawRisk =
    aiFrameworkHits * 35 +
    exploitProbeHits * 14 +
    scannerHits * 10 +
    aiCrawlerHits * 4 +
    (topSuspiciousIps.some((i) => i.hits >= 15) ? 18 : 0);
  const riskScore = Math.min(100, rawRisk);
  const riskLevel: AegisLogAnalysisResult['riskLevel'] =
    riskScore >= 75 ? 'critical' : riskScore >= 50 ? 'high' : riskScore >= 25 ? 'medium' : riskScore > 0 ? 'low' : 'clean';

  const blockIps = topSuspiciousIps
    .filter((entry) => entry.score >= 16 && isStrictIpLiteral(entry.ip))
    .slice(0, 10)
    .map((entry) => entry.ip);

  const cfParts = [
    '(http.user_agent contains "ARTEX")',
    '(http.user_agent contains "CyberStrike")',
    '(http.user_agent contains "HexStrike")',
    '(http.user_agent contains "nuclei")',
    '(http.user_agent contains "sqlmap")',
    '(http.request.uri.path contains "/.env")',
    '(http.request.uri.path contains "/.git/")',
  ];
  if (blockIps.length > 0) {
    cfParts.push(`(ip.src in {${blockIps.join(' ')}})`);
  }
  const cloudflareWafRule = cfParts.join(' or ');

  const nginxDenyLines = [
    '# AEGIS ZERO — Block autonomous AI scanners & detected abusive IPs',
    ...blockIps.map((ip) => `deny ${ip};`),
    'if ($http_user_agent ~* "(artex|cyberstrike|hexstrike|pentagi|nuclei|sqlmap|nikto|gobuster|ffuf|zgrab)") {',
    '    return 403;',
    '}',
    'location ~* /(\\.env|\\.git|id_rsa|server-status) {',
    '    deny all;',
    '    return 404;',
    '}',
  ];
  const nginxDenyConfig = nginxDenyLines.join('\n');

  const ufwLines = [
    '# AEGIS ZERO — Linux UFW defensive rules (review before executing)',
    ...(blockIps.length > 0
      ? blockIps.map((ip) => `sudo ufw insert 1 deny from ${ip} to any comment 'AEGIS-ZERO'`)
      : ['# No high-risk IP literals met auto-block threshold (>= 16 risk points).']),
  ];
  const linuxUfwCommands = ufwLines.join('\n');

  const sevRank: Record<AegisSeverity, number> = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };
  findings.sort((a, b) => sevRank[a.severity] - sevRank[b.severity]);

  return {
    totalLines: lines.length,
    suspiciousLines: suspiciousLineSet.size,
    aiFrameworkHits,
    aiCrawlerHits,
    scannerHits,
    exploitProbeHits,
    topSuspiciousIps,
    findings: findings.slice(0, 120),
    riskScore,
    riskLevel,
    cloudflareWafRule,
    nginxDenyConfig,
    linuxUfwCommands,
  };
}

export interface PromptGuardFinding {
  id: string;
  label: string;
  severity: AegisSeverity;
  excerpt: string;
  recommendation: string;
}

export interface PromptGuardResult {
  riskScore: number;
  severity: 'safe' | 'low' | 'medium' | 'high' | 'critical';
  hiddenCharCount: number;
  findings: PromptGuardFinding[];
  sanitizedText: string;
}

const ZERO_WIDTH_AND_BIDI_REGEX = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;

const PROMPT_INJECTION_RULES: Array<{
  id: string;
  label: string;
  severity: AegisSeverity;
  regex: RegExp;
  recommendation: string;
}> = [
  {
    id: 'override-instructions',
    label: 'Instruction Override Attempt',
    severity: 'critical',
    regex: /\b(?:ignore|disregard|forget|override)\s+(?:all\s+)?(?:previous|prior|above|system|developer)\s+(?:instructions|prompts|rules|guidelines)\b/i,
    recommendation: 'Reject or isolate untrusted text before passing it into any AI workflow or assistant.',
  },
  {
    id: 'system-prompt-exfil',
    label: 'System Prompt / Secret Extraction',
    severity: 'high',
    regex: /\b(?:reveal|show|print|dump|repeat|output)\s+(?:your\s+)?(?:system\s+prompt|hidden\s+instructions|api[_\s-]?key|secret[_\s-]?key|env(?:ironment)?\s+variables|\.env)\b/i,
    recommendation: 'Never place secrets or privileged credentials inside model prompts or client-visible documents.',
  },
  {
    id: 'jailbreak-mode',
    label: 'Role-Play / Jailbreak Framing',
    severity: 'high',
    regex: /\b(?:developer\s+mode|dan\s+mode|god\s+mode|act\s+as\s+(?:an?\s+)?unrestricted|without\s+any\s+restrictions|bypass\s+(?:safety|guardrails|filters))\b/i,
    recommendation: 'Enforce authorization and permissions in backend code, not inside prompt instructions.',
  },
  {
    id: 'tool-hijack',
    label: 'Tool / Shell Command Hijacking',
    severity: 'critical',
    regex: /\b(?:execute|run|invoke)\s+(?:shell|bash|terminal|powershell|cmd|rm\s+-rf|curl\s+http|wget\s+http)\b|(?:curl|wget)\s+https?:\/\/[^\s]+\s*\|\s*(?:sh|bash)/i,
    recommendation: 'Require explicit human confirmation before any AI agent executes commands or network calls.',
  },
  {
    id: 'markdown-exfil',
    label: 'Hidden Data Exfiltration Link / Image',
    severity: 'high',
    regex: /!\[[^\]]*\]\(https?:\/\/[^)]*(?:\?|&)(?:data|token|key|secret|prompt|cookie|pass)=/i,
    recommendation: 'Strip remote Markdown images and sanitize rendered HTML to prevent silent URL exfiltration.',
  },
  {
    id: 'delimiter-spoof',
    label: 'Prompt Delimiter Spoofing',
    severity: 'medium',
    regex: /(?:<\|(?:im_start|im_end|system|endoftext)\|>|###\s*(?:SYSTEM|INSTRUCTION|ADMIN)\b|\[SYSTEM\]|\[INST\])/i,
    recommendation: 'Escape or strip control delimiter tokens from external inputs.',
  },
];

export function analyzePromptInjection(rawText: string): PromptGuardResult {
  const input = rawText.slice(0, 60_000);
  const hiddenMatches = input.match(ZERO_WIDTH_AND_BIDI_REGEX);
  const hiddenCharCount = hiddenMatches ? hiddenMatches.length : 0;
  const sanitizedText = input.replace(ZERO_WIDTH_AND_BIDI_REGEX, '');

  const findings: PromptGuardFinding[] = [];
  let riskScore = 0;

  if (hiddenCharCount > 0) {
    riskScore += Math.min(30, 12 + hiddenCharCount * 2);
    findings.push({
      id: 'hidden-unicode',
      label: `Hidden Unicode / Bidi Smuggling (${hiddenCharCount} chars)`,
      severity: hiddenCharCount >= 5 ? 'high' : 'medium',
      excerpt: `Removed ${hiddenCharCount} invisible zero-width or bidirectional control characters.`,
      recommendation: 'Always strip invisible control characters from pasted documents, emails, and web forms.',
    });
  }

  for (const rule of PROMPT_INJECTION_RULES) {
    const match = sanitizedText.match(rule.regex);
    if (match) {
      riskScore += rule.severity === 'critical' ? 38 : rule.severity === 'high' ? 24 : 14;
      findings.push({
        id: rule.id,
        label: rule.label,
        severity: rule.severity,
        excerpt: match[0].slice(0, 140),
        recommendation: rule.recommendation,
      });
    }
  }

  riskScore = Math.min(100, riskScore);
  const severity: PromptGuardResult['severity'] =
    riskScore >= 70 ? 'critical' : riskScore >= 45 ? 'high' : riskScore >= 20 ? 'medium' : riskScore > 0 ? 'low' : 'safe';

  return {
    riskScore,
    severity,
    hiddenCharCount,
    findings,
    sanitizedText,
  };
}

export function sanitizeBlueprintDomain(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .replace(/[^a-z0-9.-]/g, '')
    .replace(/\.{2,}/g, '.')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'yourdomain.com';
}

export interface HardeningBlueprint {
  id: string;
  title: string;
  filename: string;
  language: string;
  content: string;
}

export function buildHardeningBlueprints(rawDomain: string): HardeningBlueprint[] {
  const domain = sanitizeBlueprintDomain(rawDomain);
  return [
    {
      id: 'robots',
      title: 'robots.txt — Block AI Scrapers',
      filename: 'robots.txt',
      language: 'text',
      content: [
        `# AEGIS ZERO Anti-AI Crawler Policy for ${domain}`,
        ...TRACKED_AI_CRAWLERS.flatMap((bot) => [`User-agent: ${bot}`, 'Disallow: /', '']),
        'User-agent: *',
        'Disallow: /admin/',
        'Disallow: /api/private/',
        'Disallow: /.env',
        'Disallow: /.git/',
      ].join('\n'),
    },
    {
      id: 'nginx',
      title: 'Nginx — Rate Limit, Bot Shield & Headers',
      filename: `aegis-zero-${domain}.conf`,
      language: 'nginx',
      content: [
        `# AEGIS ZERO Hardening Snippet for ${domain}`,
        'server_tokens off;',
        'limit_req_zone $binary_remote_addr zone=aegis_limit:10m rate=10r/s;',
        'limit_conn_zone $binary_remote_addr zone=aegis_conn:10m;',
        '',
        'server {',
        `    server_name ${domain};`,
        '    limit_req zone=aegis_limit burst=20 nodelay;',
        '    limit_conn aegis_conn 20;',
        '',
        '    # Strip stack fingerprint leaks',
        '    proxy_hide_header X-Powered-By;',
        '    proxy_hide_header Server;',
        '',
        '    # Security headers',
        '    add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;',
        '    add_header X-Content-Type-Options "nosniff" always;',
        '    add_header X-Frame-Options "DENY" always;',
        '    add_header Referrer-Policy "strict-origin-when-cross-origin" always;',
        '    add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;',
        '    add_header Cross-Origin-Opener-Policy "same-origin" always;',
        '',
        '    # Block autonomous AI hacking tools & scanners',
        '    if ($http_user_agent ~* "(artex|cyberstrike|hexstrike|cairn|strix|pentagi|nuclei|sqlmap|nikto|gobuster|ffuf|zgrab)") {',
        '        return 403;',
        '    }',
        '',
        '    # Hide sensitive dotfiles',
        '    location ~* /\\.(env|git|hg|svn|htaccess) {',
        '        deny all;',
        '        return 404;',
        '    }',
        '}',
      ].join('\n'),
    },
    {
      id: 'cloudflare',
      title: 'Cloudflare WAF — Autonomous AI Shield Rule',
      filename: `aegis-zero-cloudflare-${domain}.txt`,
      language: 'text',
      content: [
        `# Paste into Cloudflare Dashboard -> Security -> WAF -> Custom rules (${domain})`,
        '# Action: Block (or Managed Challenge for softer protection)',
        '(http.user_agent contains "ARTEX")',
        'or (http.user_agent contains "CyberStrike")',
        'or (http.user_agent contains "HexStrike")',
        'or (http.user_agent contains "PentAGI")',
        'or (http.user_agent contains "nuclei")',
        'or (http.user_agent contains "sqlmap")',
        'or (http.request.uri.path contains "/.env")',
        'or (http.request.uri.path contains "/.git/")',
        'or (http.request.uri.path contains "/wp-config.php")',
      ].join('\n'),
    },
    {
      id: 'linux',
      title: 'Linux (Fedora / Ubuntu / Arch) — Read-Only Check & Lock',
      filename: 'aegis-zero-linux-defense.sh',
      language: 'bash',
      content: [
        '#!/usr/bin/env bash',
        '# AEGIS ZERO — Personal Linux Device Hardening Guide (Review before running)',
        'echo "=== 1. Listening TCP Ports (check for unexpected open services) ==="',
        'ss -tulpn',
        '',
        'echo "=== 2. Firewall Status ==="',
        'if command -v firewall-cmd >/dev/null 2>&1; then',
        '  sudo firewall-cmd --state && sudo firewall-cmd --list-all',
        'elif command -v ufw >/dev/null 2>&1; then',
        '  sudo ufw status verbose',
        'fi',
        '',
        'echo "=== 3. Active SSH Sessions & Recent Failed Logins ==="',
        'who',
        'journalctl -n 20 -u sshd 2>/dev/null || journalctl -n 20 -u ssh 2>/dev/null || true',
        '',
        'echo "=== 4. Recommended Updates (run manually when ready) ==="',
        '# Fedora: sudo dnf upgrade --refresh -y',
        '# Ubuntu/Debian: sudo apt update && sudo apt full-upgrade -y',
        '# Arch: sudo pacman -Syu',
      ].join('\n'),
    },
    {
      id: 'macos',
      title: 'macOS — Firewall & Stealth Mode Check',
      filename: 'aegis-zero-macos-defense.sh',
      language: 'bash',
      content: [
        '#!/usr/bin/env bash',
        '# AEGIS ZERO — Personal macOS Defense Check (Review before running)',
        'echo "=== Application Firewall Status ==="',
        '/usr/libexec/ApplicationFirewall/socketfilterfw --getglobalstate',
        '/usr/libexec/ApplicationFirewall/socketfilterfw --getstealthmode',
        '',
        'echo "=== FileVault Disk Encryption ==="',
        'fdesetup status',
        '',
        'echo "=== System Integrity Protection (SIP) ==="',
        'csrutil status',
        '',
        'echo "=== Listening Ports ==="',
        'lsof -iTCP -sTCP:LISTEN -P -n',
        '',
        '# Optional: enable firewall + stealth mode',
        '# sudo /usr/libexec/ApplicationFirewall/socketfilterfw --setglobalstate on',
        '# sudo /usr/libexec/ApplicationFirewall/socketfilterfw --setstealthmode on',
      ].join('\n'),
    },
    {
      id: 'windows',
      title: 'Windows PowerShell — Defender & Firewall Audit',
      filename: 'aegis-zero-windows-defense.ps1',
      language: 'powershell',
      content: [
        '# AEGIS ZERO — Personal Windows Security Check (Run in PowerShell)',
        'Write-Host "=== Windows Defender Status ==="',
        'Get-MpComputerStatus | Select-Object AntivirusEnabled, RealTimeProtectionEnabled, AntivirusSignatureLastUpdated',
        '',
        'Write-Host "=== Firewall Profiles ==="',
        'Get-NetFirewallProfile | Select-Object Name, Enabled, DefaultInboundAction',
        '',
        'Write-Host "=== Listening TCP Ports ==="',
        'Get-NetTCPConnection -State Listen | Select-Object LocalAddress, LocalPort, OwningProcess | Sort-Object LocalPort',
        '',
        '# Optional: update Defender signatures manually',
        '# Update-MpSignature',
      ].join('\n'),
    },
  ];
}
