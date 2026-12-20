import React, { useState } from 'react';
import { CheckCircle2, FileDown, Send } from 'lucide-react';
import { generateSecurityPdfReport } from '../lib/pdfExporter';
import { TEAM_ANALYSTS } from '../lib/seedData';
import type {
  CollaborationNote,
  NetworkNode,
  ReportExportOptions,
  SqliAnalysisResult,
  ThreatEvent,
  VulnerabilityFinding,
} from '../lib/types';
import { formatShortDateTime } from './SeverityText';

interface ReportsTeamViewProps {
  postureScore: number;
  threats: ThreatEvent[];
  vulnerabilities: VulnerabilityFinding[];
  nodes: NetworkNode[];
  sqliResult: SqliAnalysisResult | null;
  notes: CollaborationNote[];
  onAddNote: (relatedRef: string, content: string, author: string) => void;
}

export function ReportsTeamView({
  postureScore,
  threats,
  vulnerabilities,
  nodes,
  sqliResult,
  notes,
  onAddNote,
}: ReportsTeamViewProps) {
  const [options, setOptions] = useState<ReportExportOptions>({
    title: 'SOC Cyber Defense & Posture Assessment',
    organization: 'Enterprise Security Operations',
    preparedBy: 'Elena Vance (Lead SOC Analyst)',
    executiveSummary:
      'Automated posture monitoring identified 2 critical findings requiring immediate remediation: Redis 6379/tcp lateral exposure and a wildcard CORS configuration on api-core-01. WAF signatures successfully mitigated 14 SQL injection attempts with zero unauthorized data access.',
    includeThreats: true,
    includeVulnerabilities: true,
    includeNetwork: true,
    includeTls: true,
    includeSqli: true,
    includeNotes: true,
  });

  const [exportConfirmation, setExportConfirmation] = useState<string | null>(null);
  const [noteAuthor, setNoteAuthor] = useState(TEAM_ANALYSTS[0].name);
  const [noteRef, setNoteRef] = useState('Shift Handoff');
  const [noteContent, setNoteContent] = useState('');
  const [noteError, setNoteError] = useState('');

  const handleExportPdf = (e: React.FormEvent) => {
    e.preventDefault();
    const filename = generateSecurityPdfReport({
      options,
      postureScore,
      threats,
      vulnerabilities,
      nodes,
      sqliResult,
      notes,
    });
    setExportConfirmation(`Downloaded ${filename}`);
  };

  const handlePostNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) {
      setNoteError('Enter a handoff note or remediation update.');
      return;
    }
    setNoteError('');
    onAddNote(noteRef.trim() || 'General SOC', noteContent.trim(), noteAuthor);
    setNoteContent('');
  };

  const openThreats = threats.filter((t) => t.status !== 'resolved').length;
  const openVulns = vulnerabilities.filter((v) => v.status !== 'remediated').length;

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* PDF Report Builder */}
      <section
        aria-label="Exportable PDF report builder"
        className="rounded-lg border border-slate-800/90 bg-[#111827] p-5 xl:col-span-7"
      >
        <div className="border-b border-slate-800/80 pb-4">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Exportable Executive & Technical PDF Report
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Compile live threat triage, vulnerability findings, network exposure, TLS grades, and analyst shift notes into a shareable PDF report
          </p>
        </div>

        <form onSubmit={handleExportPdf} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="report-title" className="block text-xs font-medium text-slate-300">
                Report Title
              </label>
              <input
                id="report-title"
                type="text"
                value={options.title}
                onChange={(e) => setOptions({ ...options, title: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="report-org" className="block text-xs font-medium text-slate-300">
                Organization / Unit
              </label>
              <input
                id="report-org"
                type="text"
                value={options.organization}
                onChange={(e) => setOptions({ ...options, organization: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="report-author" className="block text-xs font-medium text-slate-300">
              Prepared By
            </label>
            <input
              id="report-author"
              type="text"
              value={options.preparedBy}
              onChange={(e) => setOptions({ ...options, preparedBy: e.target.value })}
              className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="report-summary" className="block text-xs font-medium text-slate-300">
              Executive Summary
            </label>
            <textarea
              id="report-summary"
              rows={3}
              value={options.executiveSummary}
              onChange={(e) => setOptions({ ...options, executiveSummary: e.target.value })}
              className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] p-3 text-xs leading-relaxed text-slate-200 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <fieldset className="border-t border-slate-800/80 pt-4">
            <legend className="text-xs font-semibold text-slate-300">
              Included Report Sections
            </legend>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {[
                { key: 'includeThreats', label: `Threat Incidents (${threats.length})` },
                {
                  key: 'includeVulnerabilities',
                  label: `Vulnerability Findings (${vulnerabilities.length})`,
                },
                { key: 'includeNetwork', label: `Network & Port Exposure (${nodes.length} hosts)` },
                { key: 'includeTls', label: 'SSL / TLS Certificate Grades' },
                { key: 'includeSqli', label: 'SQLi Detection Audit' },
                { key: 'includeNotes', label: `Team Shift Notes (${notes.length})` },
              ].map((item) => (
                <label key={item.key} className="flex items-center gap-2.5 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={Boolean(options[item.key as keyof ReportExportOptions])}
                    onChange={(e) =>
                      setOptions({
                        ...options,
                        [item.key]: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-600 bg-[#0B1120] text-sky-500 focus:ring-sky-400"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Compact Report Preview Summary */}
          <div className="rounded-md border border-slate-800 bg-[#0B1120] p-4 text-xs">
            <p className="font-semibold text-slate-200">Live Report Snapshot</p>
            <p className="mt-1 font-mono tabular-nums text-slate-400">
              Posture {postureScore}/100 · {openThreats} Open Incidents · {openVulns} Open Findings ·{' '}
              {nodes.length} Mapped Hosts · {notes.length} Team Notes
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-md bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
            >
              <FileDown className="h-4 w-4" />
              <span>Generate & Download PDF</span>
            </button>

            {exportConfirmation && (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{exportConfirmation}</span>
              </span>
            )}
          </div>
        </form>
      </section>

      {/* Team Collaboration & Shift Handoff Log */}
      <section
        aria-label="Team collaboration and shift handoff log"
        className="flex flex-col justify-between rounded-lg border border-slate-800/90 bg-[#111827] p-5 xl:col-span-5"
      >
        <div>
          <div className="border-b border-slate-800/80 pb-4">
            <h2 className="font-display text-base font-semibold text-slate-100">
              SOC Team Collaboration Log
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Shift handoff notes, incident updates, and remediation tickets included in PDF exports
            </p>
          </div>

          <form onSubmit={handlePostNote} className="mt-4 space-y-3 border-b border-slate-800/80 pb-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="collab-author" className="block text-xs font-medium text-slate-300">
                  Analyst
                </label>
                <select
                  id="collab-author"
                  value={noteAuthor}
                  onChange={(e) => setNoteAuthor(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
                >
                  {TEAM_ANALYSTS.map((a) => (
                    <option key={a.name} value={a.name}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="collab-ref" className="block text-xs font-medium text-slate-300">
                  Incident / Asset Ref
                </label>
                <input
                  id="collab-ref"
                  type="text"
                  value={noteRef}
                  onChange={(e) => setNoteRef(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-1.5 font-mono text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="collab-content" className="block text-xs font-medium text-slate-300">
                Handoff Update
              </label>
              <textarea
                id="collab-content"
                rows={3}
                value={noteContent}
                onChange={(e) => {
                  setNoteContent(e.target.value);
                  if (noteError) setNoteError('');
                }}
                placeholder="Document containment actions, change ticket IDs, or next-shift instructions..."
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#0B1120] p-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            {noteError && (
              <p role="alert" className="text-xs text-red-400">
                {noteError}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-700"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Add Team Note</span>
            </button>
          </form>

          <ul className="mt-4 divide-y divide-slate-800/70">
            {notes.map((note) => (
              <li key={note.id} className="py-3 first:pt-0">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span>
                    <strong className="font-medium text-slate-200">{note.author}</strong> ·{' '}
                    <span className="font-mono text-sky-400">{note.relatedRef}</span>
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatShortDateTime(note.timestamp)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{note.content}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
