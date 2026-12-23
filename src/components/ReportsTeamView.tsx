import React, { useMemo, useState } from 'react';
import { CheckCircle2, Download, FileDown, Send } from 'lucide-react';
import { downloadTextFile } from '../lib/incidentResponse';
import { generateSecurityPdfReport } from '../lib/pdfExporter';
import type { UnifiedScanEntry } from '../lib/realWorkspace';
import { TEAM_ANALYSTS } from '../lib/seedData';
import type {
  CollaborationNote,
  Language,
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
  lang?: Language;
  unifiedScans?: UnifiedScanEntry[];
  isCloudSynced?: boolean;
}

export function ReportsTeamView({
  postureScore,
  threats,
  vulnerabilities,
  nodes,
  sqliResult,
  notes,
  onAddNote,
  lang = 'en',
  unifiedScans = [],
  isCloudSynced = false,
}: ReportsTeamViewProps) {
  const isKm = lang === 'km';
  const openThreats = threats.filter((t) => t.status !== 'resolved').length;
  const openVulns = vulnerabilities.filter((v) => v.status !== 'remediated').length;
  const criticalVulns = vulnerabilities.filter(
    (v) => v.status !== 'remediated' && v.severity === 'critical'
  ).length;

  const autoSummary = useMemo(
    () =>
      isKm
        ? `ពិន្ទុសុវត្ថិភាពបច្ចុប្បន្ន ${postureScore}/100។ មានឧប្បត្តិហេតុកំពុងបើក ${openThreats}, ចំណុចខ្សោយមិនទាន់ដោះស្រាយ ${openVulns} (${criticalVulns} កម្រិតធ្ងន់ធ្ងរ), Domain TLS បានស្កេន ${nodes.length} និងប្រវត្តិស្កេនពិត ${unifiedScans.length} ដង។`
        : `Live security posture stands at ${postureScore}/100 with ${openThreats} open incident(s), ${openVulns} open vulnerability finding(s) (${criticalVulns} critical), ${nodes.length} scanned domain(s), and ${unifiedScans.length} saved scan record(s).`,
    [isKm, postureScore, openThreats, openVulns, criticalVulns, nodes.length, unifiedScans.length]
  );

  const [options, setOptions] = useState<ReportExportOptions>({
    title: 'SOC Cyber Defense & Posture Assessment',
    organization: 'Enterprise Security Operations',
    preparedBy: 'CyberVerse Analyst',
    executiveSummary: '',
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

  const effectiveSummary = options.executiveSummary.trim() || autoSummary;

  const handleExportPdf = (e: React.FormEvent) => {
    e.preventDefault();
    const filename = generateSecurityPdfReport({
      options: { ...options, executiveSummary: effectiveSummary },
      postureScore,
      threats,
      vulnerabilities,
      nodes,
      sqliResult,
      notes,
    });
    setExportConfirmation(isKm ? `បានទាញយក ${filename}` : `Downloaded ${filename}`);
  };

  const handleExportJson = () => {
    const filename = `cyberverse-report-${new Date().toISOString().slice(0, 10)}.json`;
    const payload = {
      generatedAt: new Date().toISOString(),
      title: options.title,
      organization: options.organization,
      preparedBy: options.preparedBy,
      executiveSummary: effectiveSummary,
      cloudSynced: isCloudSynced,
      metrics: {
        postureScore,
        openThreats,
        openVulns,
        criticalVulns,
        scannedDomains: nodes.length,
        savedScans: unifiedScans.length,
      },
      threats: options.includeThreats ? threats : [],
      vulnerabilities: options.includeVulnerabilities ? vulnerabilities : [],
      nodes: options.includeNetwork || options.includeTls ? nodes : [],
      unifiedScans,
      sqliResult: options.includeSqli ? sqliResult : null,
      notes: options.includeNotes ? notes : [],
    };
    downloadTextFile(filename, JSON.stringify(payload, null, 2), 'application/json');
    setExportConfirmation(isKm ? `បាននាំចេញ ${filename}` : `Exported ${filename}`);
  };

  const handlePostNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) {
      setNoteError(
        isKm ? 'សូមបញ្ចូលកំណត់ចំណាំវេនការងារ។' : 'Enter a handoff note or remediation update.'
      );
      return;
    }
    setNoteError('');
    onAddNote(noteRef.trim() || 'General SOC', noteContent.trim(), noteAuthor);
    setNoteContent('');
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* PDF & JSON Report Builder */}
      <section
        aria-label={isKm ? 'ឧបករណ៍បង្កើតរបាយការណ៍ PDF & JSON' : 'Exportable PDF and JSON report builder'}
        className="rounded-lg border border-slate-800/90 bg-[#111827] p-5 xl:col-span-7"
      >
        <div className="border-b border-slate-800/80 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-100">
              {isKm ? 'បង្កើតរបាយការណ៍សុវត្ថិភាព (PDF & JSON)' : 'Exportable Executive & Technical Report'}
            </h2>
            <span
              className={`font-mono text-[10px] font-semibold uppercase ${
                isCloudSynced ? 'text-emerald-400' : 'text-slate-400'
              }`}
            >
              {isCloudSynced ? 'CLOUD SYNCED' : 'LOCAL ONLY'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {isKm
              ? 'ចងក្រងទិន្នន័យពិតពី Threat Feed, CVE, TLS, ប្រវត្តិស្កេន និងកំណត់ចំណាំក្រុមទៅជា PDF ឬ JSON'
              : 'Compile live threat triage, vulnerability findings, scanned TLS domains, saved history, and shift notes into PDF or JSON'}
          </p>
        </div>

        <form onSubmit={handleExportPdf} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="report-title" className="block text-xs font-medium text-slate-300">
                {isKm ? 'ចំណងជើងរបាយការណ៍' : 'Report Title'}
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
                {isKm ? 'អង្គភាព / ក្រុមហ៊ុន' : 'Organization / Unit'}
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
              {isKm ? 'រៀបចំដោយ' : 'Prepared By'}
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
              {isKm ? 'សេចក្តីសង្ខេបប្រតិបត្តិ (ទុកទំនេរដើម្បីប្រើទិន្នន័យផ្ទាល់)' : 'Executive Summary (leave blank for live auto-summary)'}
            </label>
            <textarea
              id="report-summary"
              rows={3}
              value={options.executiveSummary}
              placeholder={autoSummary}
              onChange={(e) => setOptions({ ...options, executiveSummary: e.target.value })}
              className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] p-3 text-xs leading-relaxed text-slate-200 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <fieldset className="border-t border-slate-800/80 pt-4">
            <legend className="text-xs font-semibold text-slate-300">
              {isKm ? 'ផ្នែកដែលត្រូវបញ្ចូល' : 'Included Report Sections'}
            </legend>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {[
                { key: 'includeThreats', label: isKm ? `ឧប្បត្តិហេតុ (${threats.length})` : `Threat Incidents (${threats.length})` },
                {
                  key: 'includeVulnerabilities',
                  label: isKm ? `ចំណុចខ្សោយ (${vulnerabilities.length})` : `Vulnerability Findings (${vulnerabilities.length})`,
                },
                {
                  key: 'includeNetwork',
                  label: isKm ? `Domain បានស្កេន (${nodes.length})` : `Network & Scanned Domains (${nodes.length})`,
                },
                { key: 'includeTls', label: isKm ? 'ពិន្ទុ SSL / TLS' : 'SSL / TLS Certificate Grades' },
                { key: 'includeSqli', label: isKm ? 'សវនកម្ម SQL Injection' : 'SQLi Detection Audit' },
                { key: 'includeNotes', label: isKm ? `កំណត់ចំណាំក្រុម (${notes.length})` : `Team Shift Notes (${notes.length})` },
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
            <p className="font-semibold text-slate-200">
              {isKm ? 'សង្ខេបទិន្នន័យផ្ទាល់' : 'Live Report Snapshot'}
            </p>
            <p className="mt-1 font-mono tabular-nums text-slate-400">
              Posture {postureScore}/100 · {openThreats} {isKm ? 'បើក' : 'Open Incidents'} · {openVulns}{' '}
              {isKm ? 'ចំណុចខ្សោយ' : 'Open Findings'} · {nodes.length} {isKm ? 'Domain' : 'Domains'} ·{' '}
              {unifiedScans.length} {isKm ? 'ស្កេន' : 'Saved Scans'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-md bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
            >
              <FileDown className="h-4 w-4" />
              <span>{isKm ? 'ទាញយក PDF' : 'Generate & Download PDF'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-[#0B1120] px-4 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              <Download className="h-4 w-4 text-sky-400" />
              <span>{isKm ? 'នាំចេញ JSON' : 'Export JSON Report'}</span>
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
        aria-label={isKm ? 'កំណត់ហេតុសហការក្រុម SOC' : 'Team collaboration and shift handoff log'}
        className="flex flex-col justify-between rounded-lg border border-slate-800/90 bg-[#111827] p-5 xl:col-span-5"
      >
        <div>
          <div className="border-b border-slate-800/80 pb-4">
            <h2 className="font-display text-base font-semibold text-slate-100">
              {isKm ? 'កំណត់ហេតុសហការក្រុម SOC' : 'SOC Team Collaboration Log'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {isKm
                ? 'កត់ត្រាការផ្ទេរវេនការងារ និងបច្ចុប្បន្នភាពដោះស្រាយសម្រាប់ដាក់ក្នុងរបាយការណ៍'
                : 'Shift handoff notes, incident updates, and remediation tickets included in exports'}
            </p>
          </div>

          <form onSubmit={handlePostNote} className="mt-4 space-y-3 border-b border-slate-800/80 pb-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="collab-author" className="block text-xs font-medium text-slate-300">
                  {isKm ? 'អ្នកវិភាគ' : 'Analyst'}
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
                  {isKm ? 'យោងឧប្បត្តិហេតុ / ម៉ាស៊ីន' : 'Incident / Asset Ref'}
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
                {isKm ? 'ព័ត៌មានផ្ទេរវេន' : 'Handoff Update'}
              </label>
              <textarea
                id="collab-content"
                rows={3}
                value={noteContent}
                onChange={(e) => {
                  setNoteContent(e.target.value);
                  if (noteError) setNoteError('');
                }}
                placeholder={
                  isKm
                    ? 'កត់ត្រាវិធានការទប់ស្កាត់ ឬការណែនាំសម្រាប់វេនបន្ទាប់...'
                    : 'Document containment actions, change ticket IDs, or next-shift instructions...'
                }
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
              <span>{isKm ? 'បន្ថែមកំណត់ចំណាំ' : 'Add Team Note'}</span>
            </button>
          </form>

          {notes.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              {isKm ? 'មិនទាន់មានកំណត់ចំណាំក្រុមទេ។' : 'No team handoff notes logged yet.'}
            </p>
          ) : (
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
          )}
        </div>
      </section>
    </div>
  );
}
