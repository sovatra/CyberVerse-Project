import type { Severity, SqliAnalysisResult, SqliMatch } from './types';

interface SqliDetectionRule {
  ruleId: string;
  ruleName: string;
  severity: Severity;
  owaspCategory: string;
  pattern: RegExp;
  explanation: string;
  remediation: string;
}

/**
 * Strictly defensive SQL injection detection signatures for SOC log triage,
 * WAF inspection, and static source-code auditing.
 */
const SQLI_RULES: SqliDetectionRule[] = [
  {
    ruleId: 'SQLI-001',
    ruleName: 'Boolean Tautology Probe',
    severity: 'critical',
    owaspCategory: 'OWASP A03:2021 Injection',
    pattern: /(?:'|")?\s*(?:\bOR\b|\bAND\b)\s+(?:(?:'[^']*'\s*=\s*'[^']*')|(?:\d+\s*=\s*\d+)|\btrue\b)/i,
    explanation: 'Detected a boolean tautology condition commonly used to bypass authentication or row filters.',
    remediation: 'Use parameterized prepared statements ($1, ?) so user input is never parsed as SQL logic.',
  },
  {
    ruleId: 'SQLI-002',
    ruleName: 'UNION SELECT Enumeration Attempt',
    severity: 'critical',
    owaspCategory: 'OWASP A03:2021 Injection',
    pattern: /\bUNION\b(?:\s+\bALL\b)?\s+\bSELECT\b/i,
    explanation: 'Detected a UNION SELECT clause attempting to append unauthorized result sets.',
    remediation: 'Bind query inputs via prepared statements and enforce least-privilege DB read roles.',
  },
  {
    ruleId: 'SQLI-003',
    ruleName: 'Stacked Query / Destructive DDL Pattern',
    severity: 'critical',
    owaspCategory: 'OWASP A03:2021 Injection',
    pattern: /;\s*(?:DROP|DELETE|TRUNCATE|ALTER|EXEC|EXECUTE|INSERT|UPDATE)\b/i,
    explanation: 'Detected a statement separator followed by a privileged DDL/DML SQL verb.',
    remediation: 'Disable multi-statement execution in the database driver and parameterize all queries.',
  },
  {
    ruleId: 'SQLI-004',
    ruleName: 'Time-Based Blind Timing Function',
    severity: 'high',
    owaspCategory: 'OWASP A03:2021 Injection',
    pattern: /\b(?:SLEEP\s*\(|PG_SLEEP\s*\(|WAITFOR\s+DELAY|BENCHMARK\s*\()/i,
    explanation: 'Detected database delay primitives associated with time-based blind SQLi probing.',
    remediation: 'Block timing primitives at WAF edge and enforce strict input schema validation.',
  },
  {
    ruleId: 'SQLI-005',
    ruleName: 'System Schema / Metadata Reconnaissance',
    severity: 'high',
    owaspCategory: 'OWASP A03:2021 Injection',
    pattern: /\b(?:INFORMATION_SCHEMA|SYSOBJECTS|PG_CATALOG|XP_CMDSHELL|LOAD_FILE\s*\()\b/i,
    explanation: 'Detected access to internal database catalog tables or OS command procedures.',
    remediation: 'Revoke application role permissions on catalog metadata and disable extended stored procedures.',
  },
  {
    ruleId: 'SQLI-006',
    ruleName: 'SQL Comment Truncation Sequence',
    severity: 'medium',
    owaspCategory: 'OWASP A03:2021 Injection',
    pattern: /(?:'|")\s*(?:--|#|\x2f\*)/,
    explanation: 'Detected quote termination followed by a SQL comment marker intended to truncate trailing clauses.',
    remediation: 'Reject unexpected comment tokens in request parameters and use typed query builders.',
  },
  {
    ruleId: 'SQLI-007',
    ruleName: 'Unsafe Dynamic SQL String Concatenation (Static Code)',
    severity: 'high',
    owaspCategory: 'OWASP A03:2021 Injection (CWE-89)',
    pattern: /(?:SELECT|INSERT|UPDATE|DELETE)\b[^;\n]*(?:\$\{[^}]+\}|["']\s*\+\s*[a-zA-Z_$][\w$.]*|%s)/i,
    explanation: 'Source code interpolates or concatenates a variable directly into a SQL query string.',
    remediation: 'Refactor to bound query parameters (e.g., `db.query("SELECT * FROM users WHERE id = $1", [userId])`).',
  },
];

export function analyzeForSqlInjection(rawInput: string): SqliAnalysisResult {
  const lines = rawInput.split(/\r?\n/);
  const matches: SqliMatch[] = [];

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    // Decode common URL encodings for accurate defensive log inspection
    let decoded = trimmed;
    try {
      decoded = decodeURIComponent(trimmed.replace(/\+/g, ' '));
    } catch {
      decoded = trimmed;
    }

    for (const rule of SQLI_RULES) {
      const targetText = rule.ruleId === 'SQLI-007' ? trimmed : decoded;
      const m = targetText.match(rule.pattern);
      if (m) {
        matches.push({
          id: `${rule.ruleId}-L${index + 1}`,
          ruleId: rule.ruleId,
          ruleName: rule.ruleName,
          severity: rule.severity,
          owaspCategory: rule.owaspCategory,
          lineNumber: index + 1,
          matchedText: m[0],
          lineContent: trimmed.length > 140 ? `${trimmed.slice(0, 137)}...` : trimmed,
          explanation: rule.explanation,
          remediation: rule.remediation,
        });
      }
    }
  });

  let riskScore = 0;
  for (const match of matches) {
    if (match.severity === 'critical') riskScore += 35;
    else if (match.severity === 'high') riskScore += 22;
    else if (match.severity === 'medium') riskScore += 12;
    else riskScore += 5;
  }
  riskScore = Math.min(100, riskScore);

  let verdict: SqliAnalysisResult['verdict'] = 'Clean';
  if (riskScore >= 70 || matches.some((m) => m.severity === 'critical')) {
    verdict = 'Critical Detection';
  } else if (riskScore >= 35) {
    verdict = 'High Risk';
  } else if (matches.length > 0) {
    verdict = 'Suspicious';
  }

  const safeQueryExample = `// Parameterized query (Node.js / PostgreSQL)
const result = await db.query(
  \`SELECT id, email, role
   FROM accounts
   WHERE org_id = $1 AND username = $2\`,
  [validatedOrgId, sanitizedUsername]
);`;

  return {
    analyzedLines: lines.filter((l) => l.trim().length > 0).length,
    riskScore,
    verdict,
    matches,
    safeQueryExample,
  };
}
