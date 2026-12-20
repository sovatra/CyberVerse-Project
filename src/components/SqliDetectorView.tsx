import React, { useState } from 'react';
import { CheckCircle2, Play, ShieldAlert } from 'lucide-react';
import { analyzeForSqlInjection } from '../lib/sqliDetector';
import type { SqliAnalysisResult } from '../lib/types';
import { SeverityText } from './SeverityText';

interface SqliDetectorViewProps {
  latestResult: SqliAnalysisResult | null;
  onSaveResult: (result: SqliAnalysisResult) => void;
}

const PRESETS: Array<{ id: string; label: string; sample: string }> = [
  {
    id: 'waf-logs',
    label: 'WAF Access Logs',
    sample: `203.0.113.84 - GET /api/v2/invoices?account_id=42 HTTP/1.1 200
203.0.113.84 - GET /api/v2/invoices?account_id=42%27%20OR%201%3D1-- HTTP/1.1 403
203.0.113.84 - GET /api/v2/invoices?account_id=42%20UNION%20SELECT%20email,role%20FROM%20users HTTP/1.1 403
198.51.100.51 - GET /api/v2/search?q=ledger;DROP%20TABLE%20audit_logs HTTP/1.1 403
198.51.100.51 - GET /api/v2/orders?sort=pg_sleep(5) HTTP/1.1 403`,
  },
  {
    id: 'static-code',
    label: 'Static SQL Code',
    sample: `// Express route handler under review
async function findCustomer(req, res) {
  const email = req.query.email;
  const query = "SELECT id, tier FROM customers WHERE email = '" + email + "'";
  const rows = await db.query(query);
  return res.json(rows);
}`,
  },
  {
    id: 'clean-queries',
    label: 'Clean Queries',
    sample: `192.0.2.15 - GET /api/v2/invoices?page=1&limit=25 HTTP/1.1 200
const result = await db.query('SELECT id, total FROM invoices WHERE org_id = $1', [orgId]);
const user = await db.query('SELECT id, email FROM accounts WHERE id = ?', [userId]);`,
  },
];

export function SqliDetectorView({ latestResult, onSaveResult }: SqliDetectorViewProps) {
  const [inputText, setInputText] = useState(PRESETS[0].sample);
  const [result, setResult] = useState<SqliAnalysisResult>(
    () => latestResult ?? analyzeForSqlInjection(PRESETS[0].sample)
  );
  const [inputError, setInputError] = useState('');

  const handleAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) {
      setInputError('Paste HTTP access logs, query parameters, or source code to inspect.');
      return;
    }
    setInputError('');
    const analysis = analyzeForSqlInjection(inputText);
    setResult(analysis);
    onSaveResult(analysis);
  };

  const handleLoadPreset = (sample: string) => {
    setInputText(sample);
    setInputError('');
    const analysis = analyzeForSqlInjection(sample);
    setResult(analysis);
    onSaveResult(analysis);
  };

  const verdictColor = (verdict: SqliAnalysisResult['verdict']) => {
    if (verdict === 'Critical Detection') return 'text-red-400';
    if (verdict === 'High Risk') return 'text-amber-400';
    if (verdict === 'Suspicious') return 'text-sky-400';
    return 'text-emerald-400';
  };

  return (
    <div className="space-y-6">
      <section
        aria-label="SQL injection detection analyzer"
        className="rounded-lg border border-slate-800/90 bg-[#111827] p-5"
      >
        <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              Defensive SQL Injection Detection Engine
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Inspect WAF access logs, query strings, or source code for OWASP A03 injection signatures and unsafe dynamic SQL concatenation
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleLoadPreset(preset.sample)}
                className="rounded-md border border-slate-700/90 bg-[#0B1120] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-sky-500/60 hover:text-sky-200 whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAnalyze} className="mt-4 space-y-4">
          <div>
            <label htmlFor="sqli-input" className="block text-xs font-medium text-slate-300">
              HTTP Access Logs, Query Strings, or Source Code Snippet
            </label>
            <textarea
              id="sqli-input"
              rows={7}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Paste raw WAF/access log lines or SQL query code to scan..."
              className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] p-3 font-mono text-xs leading-relaxed text-slate-200 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>

          {inputError && (
            <p role="alert" className="text-xs text-red-400">
              {inputError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-md bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Run SQLi Detection</span>
            </button>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="text-slate-400">
                Lines Scanned:{' '}
                <strong className="font-mono tabular-nums text-slate-200">
                  {result.analyzedLines}
                </strong>
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="text-slate-400">
                Risk Score:{' '}
                <strong className="font-mono tabular-nums text-slate-200">
                  {result.riskScore}/100
                </strong>
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className={`font-semibold ${verdictColor(result.verdict)}`}>
                {result.verdict}
              </span>
            </div>
          </div>
        </form>
      </section>

      {/* Detection Output & Remediation */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section
          aria-label="Detected SQL injection rules"
          className="rounded-lg border border-slate-800/90 bg-[#111827] xl:col-span-8"
        >
          <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
            <h2 className="font-display text-sm font-semibold text-slate-100">
              Signature Matches ({result.matches.length})
            </h2>
            <span className={`text-xs font-semibold ${verdictColor(result.verdict)}`}>
              {result.verdict}
            </span>
          </div>

          {result.matches.length === 0 ? (
            <div className="flex items-start gap-3 px-5 py-8 text-sm text-emerald-300">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-medium text-emerald-200">No SQL Injection Patterns Detected</p>
                <p className="mt-1 text-xs text-slate-400">
                  Scanned {result.analyzedLines} non-empty lines against 7 defensive OWASP A03 detection rules with zero matches.
                </p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {result.matches.map((match) => (
                <article key={match.id} className="space-y-2 px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <SeverityText severity={match.severity} />
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-slate-200">{match.ruleId}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-100">{match.ruleName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Line {match.lineNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{match.owaspCategory}</span>
                  </div>

                  <div className="rounded border border-slate-800 bg-[#0B1120] px-3 py-2 font-mono text-xs text-slate-300 overflow-x-auto">
                    <code>{match.lineContent}</code>
                  </div>

                  <p className="text-xs text-slate-400">
                    Matched token:{' '}
                    <span className="font-mono text-red-300">{match.matchedText}</span> —{' '}
                    {match.explanation}
                  </p>
                  <p className="text-xs text-slate-300">
                    <span className="font-medium text-slate-200">Defensive Remediation: </span>
                    {match.remediation}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        <section
          aria-label="Parameterized query guidance"
          className="rounded-lg border border-slate-800/90 bg-[#111827] p-5 xl:col-span-4"
        >
          <div className="flex items-center gap-2 border-b border-slate-800/80 pb-3">
            <ShieldAlert className="h-4 w-4 text-sky-400" />
            <h2 className="font-display text-sm font-semibold text-slate-100">
              Secure Query Hardening Pattern
            </h2>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-400">
            Always separate SQL structure from untrusted input using bound parameters (
            <code className="text-slate-300">$1</code>, <code className="text-slate-300">?</code>)
            and strict allowlist validation for dynamic column or sort identifiers.
          </p>

          <pre className="mt-4 overflow-x-auto rounded-md border border-slate-800 bg-[#0B1120] p-3 font-mono text-[11px] leading-relaxed text-slate-200">
            {result.safeQueryExample}
          </pre>

          <div className="mt-5 border-t border-slate-800/80 pt-4">
            <h3 className="text-xs font-semibold text-slate-200">Active Detection Rules</h3>
            <ul className="mt-2.5 space-y-1.5 font-mono text-[11px] text-slate-400">
              <li>SQLI-001 · Boolean Tautology Probe</li>
              <li>SQLI-002 · UNION SELECT Enumeration</li>
              <li>SQLI-003 · Stacked Query / DDL Verb</li>
              <li>SQLI-004 · Time-Based Blind Delay</li>
              <li>SQLI-005 · System Schema Probing</li>
              <li>SQLI-006 · Comment Truncation Sequence</li>
              <li>SQLI-007 · Unsafe Static Concatenation</li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
