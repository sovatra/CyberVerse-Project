import type { PortExposure, Severity } from './types';

interface PortPolicyRule {
  port: number;
  service: string;
  protocol: 'TCP' | 'UDP';
  risk: Severity;
  finding: string;
  remediation: string;
}

const PORT_POLICY_DB: Record<number, PortPolicyRule> = {
  21: {
    port: 21,
    service: 'FTP',
    protocol: 'TCP',
    risk: 'high',
    finding: 'Cleartext FTP transmits credentials and payloads unencrypted.',
    remediation: 'Disable FTP (21/tcp) and migrate file transfers to SFTP (SSH subsystem) or FTPS.',
  },
  22: {
    port: 22,
    service: 'SSH',
    protocol: 'TCP',
    risk: 'medium',
    finding: 'Administrative SSH service exposed; susceptible to credential stuffing if public.',
    remediation: 'Restrict 22/tcp to VPN/bastion CIDRs, disable password auth, enforce Ed25519 keys + MFA.',
  },
  23: {
    port: 23,
    service: 'Telnet',
    protocol: 'TCP',
    risk: 'critical',
    finding: 'Legacy Telnet transmits all session traffic and credentials in plaintext.',
    remediation: 'Immediately block 23/tcp at the firewall and decommission the telnetd daemon.',
  },
  25: {
    port: 25,
    service: 'SMTP',
    protocol: 'TCP',
    risk: 'low',
    finding: 'SMTP relay endpoint reachable; verify SPF/DKIM/DMARC and prevent open relay.',
    remediation: 'Enforce STARTTLS and restrict relay permissions to authorized internal hosts.',
  },
  53: {
    port: 53,
    service: 'DNS',
    protocol: 'UDP',
    risk: 'low',
    finding: 'DNS resolver service detected; check recursion controls to prevent amplification.',
    remediation: 'Disable open recursion on external interfaces and enable DNSSEC validation.',
  },
  80: {
    port: 80,
    service: 'HTTP',
    protocol: 'TCP',
    risk: 'low',
    finding: 'Unencrypted HTTP listener active; should only issue 301 redirects to HTTPS.',
    remediation: 'Configure permanent HTTPS redirect and enforce HSTS.',
  },
  443: {
    port: 443,
    service: 'HTTPS',
    protocol: 'TCP',
    risk: 'info',
    finding: 'Primary TLS-encrypted HTTPS service active.',
    remediation: 'Maintain TLS 1.2/1.3 modern cipher profile and automated cert rotation.',
  },
  445: {
    port: 445,
    service: 'SMB',
    protocol: 'TCP',
    risk: 'critical',
    finding: 'SMB file-sharing port exposed; high-value lateral movement and ransomware vector.',
    remediation: 'Block 445/tcp at perimeter and segment internal SMB behind VLAN ACLs with SMBv3 signing.',
  },
  1433: {
    port: 1433,
    service: 'MSSQL',
    protocol: 'TCP',
    risk: 'high',
    finding: 'Microsoft SQL Server listener exposed beyond isolated database subnet.',
    remediation: 'Bind MSSQL to private VPC subnet only and enforce TLS encrypted connections.',
  },
  3306: {
    port: 3306,
    service: 'MySQL',
    protocol: 'TCP',
    risk: 'high',
    finding: 'MySQL database port accessible; databases should never face untrusted subnets.',
    remediation: 'Restrict 3306/tcp to application tier security groups and require TLS client certs.',
  },
  3389: {
    port: 3389,
    service: 'RDP',
    protocol: 'TCP',
    risk: 'critical',
    finding: 'Remote Desktop Protocol exposed; prime target for brute-force and BlueKeep-class attacks.',
    remediation: 'Remove direct RDP exposure; place behind Zero Trust VPN or RD Gateway with NLA + MFA.',
  },
  5432: {
    port: 5432,
    service: 'PostgreSQL',
    protocol: 'TCP',
    risk: 'high',
    finding: 'PostgreSQL listener reachable; confirm host-based pg_hba.conf isolation.',
    remediation: 'Isolate 5432/tcp inside private database subnet and enforce scram-sha-256 + SSL.',
  },
  6379: {
    port: 6379,
    service: 'Redis',
    protocol: 'TCP',
    risk: 'critical',
    finding: 'Redis in-memory datastore exposed; often runs without TLS or ACL authentication.',
    remediation: 'Bind Redis to loopback/private network, enable ACL auth + TLS, and block 6379 externally.',
  },
  8080: {
    port: 8080,
    service: 'HTTP-Alt',
    protocol: 'TCP',
    risk: 'medium',
    finding: 'Alternate HTTP/admin port open; frequently hosts debug consoles or unproxied APIs.',
    remediation: 'Terminate TLS at reverse proxy and restrict 8080/tcp to internal load balancer IPs.',
  },
  9200: {
    port: 9200,
    service: 'Elasticsearch',
    protocol: 'TCP',
    risk: 'high',
    finding: 'Elasticsearch HTTP API port exposed; risk of unauthenticated data exfiltration.',
    remediation: 'Enable X-Pack/OpenSearch security TLS + RBAC and block external access to 9200/tcp.',
  },
  27017: {
    port: 27017,
    service: 'MongoDB',
    protocol: 'TCP',
    risk: 'critical',
    finding: 'MongoDB listener exposed; unauthorized document store exposure risk.',
    remediation: 'Bind to private interface, require SCRAM authentication, and isolate via firewall rules.',
  },
};

export interface PortAuditSummary {
  totalParsed: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowOrInfoCount: number;
  exposures: PortExposure[];
  firewallRules: string[];
}

/**
 * Strictly defensive offline parser for port manifests, firewall logs, or Nmap/ss output.
 * Performs zero outbound network connections.
 */
export function auditPortManifest(rawInput: string): PortAuditSummary {
  const seen = new Set<string>();
  const exposures: PortExposure[] = [];

  const tokens = rawInput
    .split(/[\r\n,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  for (const line of tokens) {
    // Matches patterns like "22/tcp open ssh", "tcp 0 0 0.0.0.0:6379", or plain "443"
    const portProtoMatch = line.match(/\b(\d{1,5})\/(tcp|udp)\b/i);
    const listenAddrMatch = line.match(/(?:\*|0\.0\.0\.0|::|[\d.]+):(\d{1,5})\b/);
    const bareNumberMatch = line.match(/^(\d{1,5})$/);

    const portNum = portProtoMatch
      ? Number(portProtoMatch[1])
      : listenAddrMatch
        ? Number(listenAddrMatch[1])
        : bareNumberMatch
          ? Number(bareNumberMatch[1])
          : NaN;

    if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) continue;

    const protocol: 'TCP' | 'UDP' =
      portProtoMatch && portProtoMatch[2].toUpperCase() === 'UDP'
        ? 'UDP'
        : /\budp\b/i.test(line)
          ? 'UDP'
          : 'TCP';

    const key = `${portNum}/${protocol}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const rule = PORT_POLICY_DB[portNum];
    const isInternalOnly = /\b(127\.0\.0\.1|localhost|internal|private)\b/i.test(line);
    const state: 'open' | 'filtered' = /\bfiltered\b/i.test(line) ? 'filtered' : 'open';
    const exposure: 'public' | 'internal' | 'restricted' = isInternalOnly
      ? 'internal'
      : state === 'filtered'
        ? 'restricted'
        : 'public';

    const baseRisk: Severity = rule ? rule.risk : portNum >= 1024 ? 'low' : 'medium';
    const adjustedRisk: Severity =
      exposure === 'internal' && baseRisk === 'critical'
        ? 'medium'
        : exposure === 'internal' && baseRisk === 'high'
          ? 'low'
          : baseRisk;

    exposures.push({
      port: portNum,
      protocol,
      service: rule?.service ?? `Custom-${portNum}`,
      state,
      exposure,
      risk: adjustedRisk,
      banner: line.length > 60 ? `${line.slice(0, 57)}...` : line,
      finding:
        rule?.finding ??
        `Non-standard ${protocol} listener on port ${portNum}; confirm business justification and TLS wrapping.`,
      remediation:
        rule?.remediation ??
        `Verify owning service for port ${portNum}/${protocol.toLowerCase()} and restrict source CIDRs via host firewall.`,
    });
  }

  const severityRank: Record<Severity, number> = {
    critical: 5,
    high: 4,
    medium: 3,
    low: 2,
    info: 1,
  };
  exposures.sort((a, b) => severityRank[b.risk] - severityRank[a.risk] || a.port - b.port);

  const firewallRules = exposures
    .filter((e) => e.risk === 'critical' || e.risk === 'high')
    .map(
      (e) =>
        `ufw deny in on eth0 proto ${e.protocol.toLowerCase()} to any port ${e.port} comment "Block exposed ${e.service}"`
    );

  return {
    totalParsed: exposures.length,
    criticalCount: exposures.filter((e) => e.risk === 'critical').length,
    highCount: exposures.filter((e) => e.risk === 'high').length,
    mediumCount: exposures.filter((e) => e.risk === 'medium').length,
    lowOrInfoCount: exposures.filter((e) => e.risk === 'low' || e.risk === 'info').length,
    exposures,
    firewallRules,
  };
}
