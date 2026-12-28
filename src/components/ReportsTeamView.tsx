import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileDown,
  FileSignature,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  buildGovernanceCsv,
  computeGovernanceReadiness,
  computeRoeStatus,
  DEFAULT_GOVERNANCE_CONTROLS,
  validateRoeDraft,
  type ControlStatus,
  type GovernanceControl,
  type GovernanceFramework,
  type RoeEntry,
} from '../lib/governanceEngine';
import { downloadTextFile } from '../lib/incidentResponse';
import { generateSecurityPdfReport } from '../lib/pdfExporter';
import type { UnifiedScanEntry } from '../lib/realWorkspace';
import type { LiveThreatIntelPayload } from '../lib/threatIntelLive';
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
  onDeleteNote?: (noteId: string) => void;
  currentUserName?: string;
  lang?: Language;
  unifiedScans?: UnifiedScanEntry[];
  isCloudSynced?: boolean;
  liveIntel?: LiveThreatIntelPayload | null;
}

type GovTab = 'report' | 'compliance' | 'roe' | 'notes';

const CONTROLS_KEY = 'cv_governance_controls_v1';
const ROE_KEY = 'cv_roe_authorizations_v1';

export function ReportsTeamView({
  postureScore,
  threats,
  vulnerabilities,
  nodes,
  sqliResult,
  notes,
  onAddNote,
  onDeleteNote,
  currentUserName = 'Security Analyst',
  lang = 'en',
  unifiedScans = [],
  isCloudSynced = false,
}: ReportsTeamViewProps) {
  const isKm = lang === 'km';
  const [activeTab, setActiveTab] = useState<GovTab>('report');

  // Persisted Governance Controls
  const [controls, setControls] = useState<GovernanceControl[]>(() => {
    try {
      const raw = localStorage.getItem(CONTROLS_KEY);
      if (!raw) return DEFAULT_GOVERNANCE_CONTROLS;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_GOVERNANCE_CONTROLS;
    } catch {
      return DEFAULT_GOVERNANCE_CONTROLS;
    }
  });
  const [frameworkFilter, setFrameworkFilter] = useState<GovernanceFramework | 'ALL'>('ALL');

  // Persisted Rules of Engagement (Written Authorization Log)
  const [roeEntries, setRoeEntries] = useState<RoeEntry[]>(() => {
    try {
      const raw = localStorage.getItem(ROE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [roeDraft, setRoeDraft] = useState({
    targetScope: '',
    authorizedBy: '',
    validFrom: new Date().toISOString().slice(0, 10),
    validUntil: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
    allowedTests: 'Read-only TLS, DNS & HTTP header audit',
    emergencyContact: '',
  });
  const [roeError, setRoeError] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(CONTROLS_KEY, JSON.stringify(controls));
    } catch {
      // Ignore quota errors
    }
  }, [controls]);

  useEffect(() => {
    try {
      localStorage.setItem(ROE_KEY, JSON.stringify(roeEntries));
    } catch {
      // Ignore quota errors
    }
  }, [roeEntries]);

  const readiness = useMemo(() => computeGovernanceReadiness(controls), [controls]);
  const visibleControls = useMemo(
    () => (frameworkFilter === 'ALL' ? controls : controls.filter((c) => c.framework === frameworkFilter)),
    [controls, frameworkFilter]
  );

  const openThreats = threats.filter((t) => t.status !== 'resolved').length;
  const openVulns = vulnerabilities.filter((v) => v.status !== 'remediated').length;
  const criticalVulns = vulnerabilities.filter(
    (v) => v.status !== 'remediated' && v.severity === 'critical'
  ).length;

  const autoSummary = useMemo(
    () =>
      `Security posture stands at ${postureScore}/100 with ${readiness.readinessPct}% governance control readiness (${readiness.implemented}/${readiness.applicable} implemented), ${openThreats} open incident(s), ${openVulns} open vulnerability finding(s) (${criticalVulns} critical), ${nodes.length} scanned domain(s), ${roeEntries.length} documented RoE authorization(s), and ${unifiedScans.length} saved scan record(s).`,
    [postureScore, readiness, openThreats, openVulns, criticalVulns, nodes.length, roeEntries.length, unifiedScans.length]
  );

  const [options, setOptions] = useState<ReportExportOptions>({
    title: 'SOC Cyber Defense & Governance Assessment',
    organization: 'Enterprise Security Operations',
    preparedBy: currentUserName,
    executiveSummary: '',
    includeThreats: true,
    includeVulnerabilities: true,
    includeNetwork: true,
    includeTls: true,
    includeSqli: true,
    includeNotes: true,
  });

  useEffect(() => {
    setOptions((prev) => ({
      ...prev,
      preparedBy: prev.preparedBy === 'CyberVerse Analyst' || !prev.preparedBy ? currentUserName : prev.preparedBy,
    }));
  }, [currentUserName]);

  const [exportConfirmation, setExportConfirmation] = useState<string | null>(null);
  const [noteAuthor, setNoteAuthor] = useState(currentUserName);
  const [noteRef, setNoteRef] = useState('Shift Handoff');
  const [noteContent, setNoteContent] = useState('');
  const [noteError, setNoteError] = useState('');

  useEffect(() => {
    setNoteAuthor(currentUserName);
  }, [currentUserName]);

  const effectiveSummary = options.executiveSummary.trim() || autoSummary;

  const handleUpdateControl = (id: string, patch: Partial<Pick<GovernanceControl, 'status' | 'owner' | 'evidenceNote'>>) => {
    setControls((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c))
    );
  };

  const handleExportGovernanceCsv = () => {
    const filename = `CyberVerse-Governance-Matrix-${new Date().toISOString().slice(0, 10)}.csv`;
    downloadTextFile(filename, buildGovernanceCsv(controls), 'text/csv;charset=utf-8');
    setExportConfirmation(isKm ? `បានទាញយក ${filename}` : `Downloaded ${filename}`);
  };

  const handleAddRoe = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateRoeDraft(roeDraft);
    if (!check.ok) {
      setRoeError(check.error);
      return;
    }
    setRoeError('');
    const newEntry: RoeEntry = {
      id: `ROE-${Date.now().toString(36).toUpperCase()}`,
      ...check.entry,
      status: computeRoeStatus(check.entry.validFrom, check.entry.validUntil),
      createdAt: new Date().toISOString(),
    };
    setRoeEntries((prev) => [newEntry, ...prev]);
    setRoeDraft((prev) => ({ ...prev, targetScope: '', authorizedBy: '', emergencyContact: '' }));
  };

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
      unifiedScans,
      governanceControls: controls,
      roeEntries,
    });
    setExportConfirmation(isKm ? `បានទាញយក ${filename}` : `Downloaded ${filename}`);
  };

  const handleExportJson = () => {
    const filename = `cyberverse-governance-report-${new Date().toISOString().slice(0, 10)}.json`;
    const payload = {
      generatedAt: new Date().toISOString(),
      title: options.title,
      organization: options.organization,
      preparedBy: options.preparedBy,
      executiveSummary: effectiveSummary,
      cloudSynced: isCloudSynced,
      metrics: {
        postureScore,
        governanceReadinessPct: readiness.readinessPct,
        openThreats,
        openVulns,
        criticalVulns,
        scannedDomains: nodes.length,
        savedScans: unifiedScans.length,
        roeCount: roeEntries.length,
      },
      governanceControls: controls,
      roeAuthorizations: roeEntries,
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
      setNoteError(isKm ? 'សូមបញ្ចូលកំណត់ចំណាំវេនការងារ។' : 'Enter a handoff note or remediation update.');
      return;
    }
    setNoteError('');
    onAddNote(noteRef.trim() || 'General SOC', noteContent.trim(), noteAuthor.trim() || currentUserName);
    setNoteContent('');
  };

  const tabClass = (id: GovTab) =>
    `inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
      activeTab === id
        ? 'bg-sky-500/15 text-sky-300 ring-1 ring-inset ring-sky-500/40'
        : 'bg-[#090C12] text-slate-400 hover:bg-slate-800 hover:text-slate-100'
    }`;

  return (
    <div className="space-y-6">
      {/* Executive GRC Summary Strip */}
      <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-md border border-slate-800 bg-[#090C12] p-3">
            <p className="text-[11px] text-slate-400">{isKm ? 'អនុលោមភាព GRC' : 'Control Readiness'}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-sky-400">
              {readiness.readinessPct}%
            </p>
            <p className="text-[10px] text-slate-500">
              {readiness.implemented}/{readiness.applicable} implemented
            </p>
          </div>
          <div className="rounded-md border border-slate-800 bg-[#090C12] p-3">
            <p className="text-[11px] text-slate-400">{isKm ? 'ពិន្ទុសុវត្ថិភាព' : 'Security Posture'}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-100">
              {postureScore}/100
            </p>
            <p className="text-[10px] text-slate-500">{openThreats} open incident(s)</p>
          </div>
          <div className="rounded-md border border-slate-800 bg-[#090C12] p-3">
            <p className="text-[11px] text-slate-400">{isKm ? 'អនុញ្ញាត RoE សកម្ម' : 'Active RoE Scopes'}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-400">
              {roeEntries.filter((r) => computeRoeStatus(r.validFrom, r.validUntil) === 'active').length}
            </p>
            <p className="text-[10px] text-slate-500">{roeEntries.length} total recorded</p>
          </div>
          <div className="rounded-md border border-slate-800 bg-[#090C12] p-3">
            <p className="text-[11px] text-slate-400">{isKm ? 'កំណត់ត្រាវេនការងារ' : 'Shift Handoff Notes'}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-100">
              {notes.length}
            </p>
            <p className="text-[10px] text-slate-500">{unifiedScans.length} saved scan(s)</p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-800/80 pt-4" role="tablist" aria-label="Governance sections">
          <button type="button" role="tab" aria-selected={activeTab === 'report'} onClick={() => setActiveTab('report')} className={tabClass('report')}>
            <FileDown className="h-3.5 w-3.5" />
            <span>{isKm ? 'របាយការណ៍ PDF & JSON' : 'Executive PDF & JSON'}</span>
          </button>
          <button type="button" role="tab" aria-selected={activeTab === 'compliance'} onClick={() => setActiveTab('compliance')} className={tabClass('compliance')}>
            <ClipboardCheck className="h-3.5 w-3.5" />
            <span>{isKm ? 'តារាង NIST / ISO / OWASP' : 'Compliance Matrix'}</span>
          </button>
          <button type="button" role="tab" aria-selected={activeTab === 'roe'} onClick={() => setActiveTab('roe')} className={tabClass('roe')}>
            <FileSignature className="h-3.5 w-3.5" />
            <span>{isKm ? 'កំណត់ត្រាអនុញ្ញាត (RoE)' : 'Authorization / RoE Log'}</span>
          </button>
          <button type="button" role="tab" aria-selected={activeTab === 'notes'} onClick={() => setActiveTab('notes')} className={tabClass('notes')}>
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{isKm ? 'កំណត់ត្រាវេនការងារ' : 'Shift Handoff Notes'}</span>
          </button>
        </div>
      </section>

      {/* TAB 1: Executive PDF & JSON Report Builder */}
      {activeTab === 'report' && (
        <section
          aria-label={isKm ? 'ឧបករណ៍បង្កើតរបាយការណ៍ PDF & JSON' : 'Exportable PDF and JSON report builder'}
          className="rounded-xl border border-slate-800 bg-[#0E131B] p-5"
        >
          <div className="border-b border-slate-800/80 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-slate-100">
                {isKm ? 'បង្កើតរបាយការណ៍សុវត្ថិភាព (PDF & JSON)' : 'Executive & Governance Report Builder'}
              </h2>
              <span className={`font-mono text-[10px] font-semibold uppercase ${isCloudSynced ? 'text-emerald-400' : 'text-slate-400'}`}>
                {isCloudSynced ? 'CLOUD SYNCED' : 'LOCAL WORKSPACE'}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {isKm
                ? 'រួមបញ្ចូលទិន្នន័យពិតពី Threat Feed, CVE, TLS, GRC Controls, កំណត់ត្រា RoE, ប្រវត្តិស្កេន និងកំណត់ចំណាំវេន។ (PDF ប្រើពុម្ពអក្សរឡាតាំង ASCII ស្តង់ដារ)'
                : 'Compiles threats, vulnerabilities, TLS domains, NIST/ISO/OWASP readiness, RoE authorizations, recent scans, and shift notes into a board-ready PDF or JSON.'}
            </p>
          </div>

          <form onSubmit={handleExportPdf} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="report-title" className="block text-xs font-medium text-slate-300">
                  {isKm ? 'ចំណងជើងរបាយការណ៍' : 'Report Title'}
                </label>
                <input
                  id="report-title"
                  type="text"
                  value={options.title}
                  onChange={(e) => setOptions({ ...options, title: e.target.value })}
                  className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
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
                  className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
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
                  className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
              </div>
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
                className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#090C12] p-3 text-xs leading-relaxed text-slate-200 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <fieldset className="border-t border-slate-800/80 pt-4">
              <legend className="text-xs font-semibold text-slate-300">
                {isKm ? 'ផ្នែកដែលត្រូវបញ្ចូល (Compliance, RoE & Scans ត្រូវបានបញ្ចូលស្វ័យប្រវត្តិ)' : 'Optional Sections (GRC Matrix, RoE & Scans always included)'}
              </legend>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {[
                  { key: 'includeThreats', label: `Threat Incidents (${threats.length})` },
                  { key: 'includeVulnerabilities', label: `Vulnerability Findings (${vulnerabilities.length})` },
                  { key: 'includeNetwork', label: `Scanned Domains (${nodes.length})` },
                  { key: 'includeTls', label: 'SSL / TLS Certificate Grades' },
                  { key: 'includeSqli', label: 'SQLi Detection Audit' },
                  { key: 'includeNotes', label: `Shift Notes (${notes.length})` },
                ].map((item) => (
                  <label key={item.key} className="flex items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={Boolean(options[item.key as keyof ReportExportOptions])}
                      onChange={(e) =>
                        setOptions({ ...options, [item.key]: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-slate-600 bg-[#090C12] text-sky-500 focus:ring-cyan-400"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-wrap items-center gap-3 pt-1">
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
                className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-[#090C12] px-4 py-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
              >
                <Download className="h-4 w-4 text-sky-400" />
                <span>{isKm ? 'នាំចេញ JSON' : 'Export JSON Bundle'}</span>
              </button>
              {exportConfirmation && (
                <span role="status" className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{exportConfirmation}</span>
                </span>
              )}
            </div>
          </form>
        </section>
      )}

      {/* TAB 2: Corporate GRC Compliance & Control Matrix */}
      {activeTab === 'compliance' && (
        <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 space-y-4">
          <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                {isKm ? 'តារាងអនុលោមភាពសុវត្ថិភាព (NIST / ISO / OWASP)' : 'Security Governance & Compliance Control Matrix'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {isKm
                  ? 'តាមដានវឌ្ឍនភាពអនុវត្តវិធានការពារ អ្នកទទួលខុសត្រូវ និងភស្តុតាង (រក្សាទុកក្នុងម៉ាស៊ីន និងនាំចេញទៅ CSV/PDF)'
                  : 'Track control ownership, implementation status, and audit evidence across NIST CSF 2.0, ISO 27001:2022, and OWASP Top 10.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(['ALL', 'NIST CSF 2.0', 'ISO 27001:2022', 'OWASP Top 10'] as const).map((fw) => (
                <button
                  key={fw}
                  type="button"
                  onClick={() => setFrameworkFilter(fw)}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
                    frameworkFilter === fw
                      ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                      : 'border-slate-700 bg-[#090C12] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {fw}
                </button>
              ))}
              <button
                type="button"
                onClick={handleExportGovernanceCsv}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1 text-[11px] font-medium text-emerald-300 hover:bg-slate-800 whitespace-nowrap"
              >
                <Download className="h-3 w-3" />
                <span>CSV</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="px-2 py-2.5">Code</th>
                  <th className="px-2 py-2.5">Control</th>
                  <th className="px-2 py-2.5">Status</th>
                  <th className="px-2 py-2.5">Owner</th>
                  <th className="px-2 py-2.5">Evidence / Ticket</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {visibleControls.map((ctrl) => (
                  <tr key={ctrl.id}>
                    <td className="px-2 py-3 align-top whitespace-nowrap">
                      <p className="font-mono font-semibold text-sky-300">{ctrl.code}</p>
                      <p className="text-[10px] text-slate-500">{ctrl.framework}</p>
                    </td>
                    <td className="px-2 py-3 align-top">
                      <p className="font-medium text-slate-100">{ctrl.title}</p>
                      <p className="text-[10px] text-slate-500">{ctrl.domain}</p>
                    </td>
                    <td className="px-2 py-3 align-top">
                      <select
                        value={ctrl.status}
                        onChange={(e) =>
                          handleUpdateControl(ctrl.id, { status: e.target.value as ControlStatus })
                        }
                        aria-label={`Status for ${ctrl.code}`}
                        className="rounded border border-slate-700 bg-[#090C12] px-2 py-1 text-[11px] text-slate-100 focus:border-cyan-400 focus:outline-none"
                      >
                        <option value="not_started">Not Started</option>
                        <option value="in_progress">In Progress</option>
                        <option value="implemented">Implemented</option>
                        <option value="not_applicable">N/A</option>
                      </select>
                    </td>
                    <td className="px-2 py-3 align-top">
                      <input
                        type="text"
                        value={ctrl.owner}
                        onChange={(e) => handleUpdateControl(ctrl.id, { owner: e.target.value })}
                        placeholder="Owner name"
                        aria-label={`Owner for ${ctrl.code}`}
                        className="w-32 rounded border border-slate-700 bg-[#090C12] px-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                      />
                    </td>
                    <td className="px-2 py-3 align-top">
                      <input
                        type="text"
                        value={ctrl.evidenceNote}
                        onChange={(e) => handleUpdateControl(ctrl.id, { evidenceNote: e.target.value })}
                        placeholder="e.g. JIRA-104 / SSO Screenshot"
                        aria-label={`Evidence for ${ctrl.code}`}
                        className="w-48 rounded border border-slate-700 bg-[#090C12] px-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: Written Authorization / Rules of Engagement (RoE) */}
      {activeTab === 'roe' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 xl:col-span-5">
            <h2 className="font-display text-base font-semibold text-slate-100">
              {isKm ? 'កត់ត្រាការអនុញ្ញាតជាលាយលក្ខណ៍អក្សរ (RoE)' : 'Log Written Authorization (RoE)'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {isKm
                ? 'រក្សាទុកភស្តុតាងថាគ្រប់ការត្រួតពិនិត្យសុវត្ថិភាពសុទ្ធតែមានការអនុញ្ញាតស្របច្បាប់ពីម្ចាស់ប្រព័ន្ធ។'
                : 'Keep a clear ethical-hacking audit trail of written permission, approved scope, and validity dates before assessing any system.'}
            </p>
            <form onSubmit={handleAddRoe} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs text-slate-300">Authorized Domain / Scope</label>
                <input
                  type="text"
                  value={roeDraft.targetScope}
                  onChange={(e) => setRoeDraft({ ...roeDraft, targetScope: e.target.value })}
                  placeholder="e.g. app.mycompany.com"
                  className="mt-1 w-full rounded-md border border-slate-700 bg-[#090C12] px-3 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">Approving Owner / Role</label>
                <input
                  type="text"
                  value={roeDraft.authorizedBy}
                  onChange={(e) => setRoeDraft({ ...roeDraft, authorizedBy: e.target.value })}
                  placeholder="e.g. Head of IT / CTO"
                  className="mt-1 w-full rounded-md border border-slate-700 bg-[#090C12] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300">Valid From</label>
                  <input
                    type="date"
                    value={roeDraft.validFrom}
                    onChange={(e) => setRoeDraft({ ...roeDraft, validFrom: e.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300">Valid Until</label>
                  <input
                    type="date"
                    value={roeDraft.validUntil}
                    onChange={(e) => setRoeDraft({ ...roeDraft, validUntil: e.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-xs text-slate-100"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-300">Allowed Defensive Checks</label>
                <input
                  type="text"
                  value={roeDraft.allowedTests}
                  onChange={(e) => setRoeDraft({ ...roeDraft, allowedTests: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-700 bg-[#090C12] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">Emergency Contact (optional)</label>
                <input
                  type="text"
                  value={roeDraft.emergencyContact}
                  onChange={(e) => setRoeDraft({ ...roeDraft, emergencyContact: e.target.value })}
                  placeholder="soc@mycompany.com"
                  className="mt-1 w-full rounded-md border border-slate-700 bg-[#090C12] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              {roeError && <p role="alert" className="text-xs text-red-400">{roeError}</p>}
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isKm ? 'រក្សាទុក RoE' : 'Record Authorization'}</span>
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 xl:col-span-7">
            <h2 className="font-display text-base font-semibold text-slate-100">
              {isKm ? `បញ្ជីការអនុញ្ញាត (${roeEntries.length})` : `Authorization Registry (${roeEntries.length})`}
            </h2>
            {roeEntries.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-500">
                No written authorizations logged yet. Record your approved scope on the left before exporting compliance reports.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-800/70">
                {roeEntries.map((r) => {
                  const status = computeRoeStatus(r.validFrom, r.validUntil);
                  return (
                    <article key={r.id} className="flex items-start justify-between gap-3 py-3.5">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-semibold text-slate-100">{r.targetScope}</span>
                          <span
                            className={`font-mono text-[10px] font-semibold uppercase ${
                              status === 'active'
                                ? 'text-emerald-400'
                                : status === 'pending'
                                  ? 'text-sky-400'
                                  : 'text-red-400'
                            }`}
                          >
                            {status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-300">
                          Approved by: <strong>{r.authorizedBy}</strong> · {r.validFrom} → {r.validUntil}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-400">{r.allowedTests}</p>
                        {r.emergencyContact && (
                          <p className="mt-0.5 text-[11px] text-slate-500">Contact: {r.emergencyContact}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setRoeEntries((prev) => prev.filter((item) => item.id !== r.id))}
                        aria-label={`Remove authorization ${r.targetScope}`}
                        className="rounded-md border border-slate-800 p-1.5 text-slate-400 hover:border-red-900/60 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: Shift Handoff & Analyst Notes */}
      {activeTab === 'notes' && (
        <section
          aria-label={isKm ? 'កំណត់ហេតុសហការក្រុម SOC' : 'Team collaboration and shift handoff log'}
          className="rounded-xl border border-slate-800 bg-[#0E131B] p-5"
        >
          <div className="border-b border-slate-800/80 pb-4">
            <h2 className="font-display text-base font-semibold text-slate-100">
              {isKm ? 'កំណត់ហេតុផ្ទេរវេនការងារ SOC' : 'SOC Shift Handoff & Analyst Log'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {isKm
                ? 'កត់ត្រាការផ្ទេរវេនការងារ និងបច្ចុប្បន្នភាពដោះស្រាយសម្រាប់ដាក់ក្នុងរបាយការណ៍ PDF'
                : 'Shift handoff notes, ticket references, and remediation updates included in PDF/JSON exports.'}
            </p>
          </div>

          <form onSubmit={handlePostNote} className="mt-4 space-y-3 border-b border-slate-800/80 pb-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="collab-author" className="block text-xs font-medium text-slate-300">
                  {isKm ? 'អ្នកវិភាគ' : 'Analyst Name'}
                </label>
                <input
                  id="collab-author"
                  type="text"
                  value={noteAuthor}
                  onChange={(e) => setNoteAuthor(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-700 bg-[#090C12] px-3 py-1.5 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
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
                  className="mt-1 w-full rounded-md border border-slate-700 bg-[#090C12] px-3 py-1.5 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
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
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#090C12] p-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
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
              <span>{isKm ? 'បន្ថែមកំណត់ចំណាំ' : 'Add Shift Note'}</span>
            </button>
          </form>

          {notes.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              {isKm ? 'មិនទាន់មានកំណត់ចំណាំក្រុមទេ។' : 'No shift handoff notes logged yet.'}
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-800/70">
              {notes.map((note) => (
                <li key={note.id} className="flex items-start justify-between gap-3 py-3 first:pt-0">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <strong className="font-medium text-slate-200">{note.author}</strong>
                      <span>·</span>
                      <span className="font-mono text-sky-400">{note.relatedRef}</span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">
                        {formatShortDateTime(note.timestamp)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{note.content}</p>
                  </div>
                  {onDeleteNote && (
                    <button
                      type="button"
                      onClick={() => onDeleteNote(note.id)}
                      aria-label={`Delete note ${note.relatedRef}`}
                      className="shrink-0 rounded p-1 text-slate-500 hover:bg-red-950/40 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
