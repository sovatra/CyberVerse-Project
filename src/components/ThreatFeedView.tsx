import React, { useMemo, useState } from 'react';
import { Download, FileDown, Pause, Play, Plus, Search, Send } from 'lucide-react';
import { getTranslations } from '../lib/i18n';
import {
  buildIncidentCsv,
  buildIncidentTimeline,
  downloadTextFile,
  getChecklistForIncident,
  getChecklistLabel,
} from '../lib/incidentResponse';
import { generateSingleIncidentPdf } from '../lib/pdfExporter';
import type { LiveGeoIpResult } from '../lib/liveSecurityApis';
import { TEAM_ANALYSTS } from '../lib/seedData';
import type {
  CollaborationNote,
  IncidentStatus,
  Language,
  Severity,
  ThreatEvent,
} from '../lib/types';
import type { UnifiedScanEntry } from '../lib/realWorkspace';
import { LiveGeoIpLookupCard } from './LiveGeoIpLookupCard';
import { LogImporterCard } from './LogImporterCard';
import { formatShortDateTime, formatUtcTime, SeverityText, StatusText } from './SeverityText';

interface ThreatFeedViewProps {
  threats: ThreatEvent[];
  selectedThreatId: string | null;
  onSelectThreat: (id: string) => void;
  onUpdateThreatStatus: (id: string, status: IncidentStatus) => void;
  onUpdateThreatAssignee: (id: string, assignee: string) => void;
  completedStepsByIncident?: Record<string, string[]>;
  onToggleChecklistStep?: (incidentId: string, stepId: string) => void;
  streamActive: boolean;
  onToggleStream: () => void;
  onSimulateEvent: () => void;
  notes: CollaborationNote[];
  onAddNote: (relatedRef: string, content: string, author: string) => void;
  onLogRealIpIncident?: (result: LiveGeoIpResult) => void;
  onImportParsedIncidents?: (events: ThreatEvent[]) => void;
  onRecordScan?: (entry: UnifiedScanEntry) => void;
  lang?: Language;
}

export function ThreatFeedView({
  threats,
  selectedThreatId,
  onSelectThreat,
  onUpdateThreatStatus,
  onUpdateThreatAssignee,
  completedStepsByIncident = {},
  onToggleChecklistStep,
  streamActive,
  onToggleStream,
  onSimulateEvent,
  notes,
  onAddNote,
  onLogRealIpIncident,
  onImportParsedIncidents,
  onRecordScan,
  lang = 'en',
}: ThreatFeedViewProps) {
  const km = lang === 'km';
  const t = getTranslations(lang);
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<Severity | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<IncidentStatus | 'all'>('all');
  const [noteInput, setNoteInput] = useState('');
  const [noteError, setNoteError] = useState('');

  const filteredThreats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return threats.filter((t) => {
      if (severityFilter !== 'all' && t.severity !== severityFilter) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.targetAsset.toLowerCase().includes(q) ||
        t.sourceIp.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [threats, searchQuery, severityFilter, statusFilter]);

  const activeThreat =
    threats.find((t) => t.id === selectedThreatId) ?? filteredThreats[0] ?? null;

  const relatedNotes = useMemo(() => {
    if (!activeThreat) return [];
    return notes.filter(
      (n) => n.relatedRef === activeThreat.id || n.relatedRef === activeThreat.targetAsset
    );
  }, [notes, activeThreat]);

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThreat) return;
    if (!noteInput.trim()) {
      setNoteError('Enter a triage note before posting.');
      return;
    }
    setNoteError('');
    onAddNote(activeThreat.id, noteInput.trim(), 'Elena Vance');
    setNoteInput('');
  };

  return (
    <div className="space-y-6">
      {/* Live Real IP Intelligence & Reverse DNS Lookup */}
      <LiveGeoIpLookupCard
        lang={lang}
        onLogRealIpIncident={onLogRealIpIncident}
        onRecordScan={onRecordScan}
      />

      {/* Real Server Security Log Importer (Nginx / Apache / SSH / UFW) */}
      {onImportParsedIncidents && (
        <LogImporterCard
          lang={lang}
          onImportIncidents={onImportParsedIncidents}
          onRecordScan={onRecordScan}
        />
      )}

      {/* Controls & Filtering Bar */}
      <div className="flex flex-col gap-4 rounded-lg border border-slate-800/90 bg-[#111827] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <label htmlFor="threat-search" className="sr-only">
              Search threat incidents
            </label>
            <input
              id="threat-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={km ? 'ស្វែងរកតាម ID, IP, ម៉ាស៊ីន...' : 'Filter by ID, asset, IP, or category...'}
              className="w-full rounded-md border border-slate-700/90 bg-[#0B1120] py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="severity-filter" className="sr-only">
              {km ? 'តម្រងតាមកម្រិតហានិភ័យ' : 'Filter by severity'}
            </label>
            <select
              id="severity-filter"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as Severity | 'all')}
              className="rounded-md border border-slate-700/90 bg-[#0B1120] px-3 py-2 text-xs font-medium text-slate-200 focus:border-sky-400 focus:outline-none"
            >
              <option value="all">{km ? 'គ្រប់កម្រិត' : 'All Severities'}</option>
              <option value="critical">{km ? 'ធ្ងន់ធ្ងរ (Critical)' : 'Critical'}</option>
              <option value="high">{km ? 'ខ្ពស់ (High)' : 'High'}</option>
              <option value="medium">{km ? 'មធ្យម (Medium)' : 'Medium'}</option>
              <option value="low">{km ? 'ទាប (Low)' : 'Low'}</option>
            </select>

            <label htmlFor="status-filter" className="sr-only">
              {km ? 'តម្រងតាមស្ថានភាព' : 'Filter by status'}
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as IncidentStatus | 'all')}
              className="rounded-md border border-slate-700/90 bg-[#0B1120] px-3 py-2 text-xs font-medium text-slate-200 focus:border-sky-400 focus:outline-none"
            >
              <option value="all">{km ? 'គ្រប់ស្ថានភាព' : 'All Statuses'}</option>
              <option value="open">{km ? 'កំពុងបើក' : 'Open'}</option>
              <option value="investigating">{km ? 'កំពុងស៊ើបអង្កេត' : 'Investigating'}</option>
              <option value="contained">{km ? 'បានទប់ស្កាត់' : 'Contained'}</option>
              <option value="resolved">{km ? 'បានដោះស្រាយ' : 'Resolved'}</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleStream}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            {streamActive ? (
              <>
                <Pause className="h-3.5 w-3.5 text-amber-400" />
                <span>{t.overview.pauseStream}</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-emerald-400" />
                <span>{t.overview.resumeStream}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onSimulateEvent}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-sky-500/60 hover:text-sky-300 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{km ? 'សាកល្បងព្រឹត្តិការណ៍' : 'Simulate Event'}</span>
          </button>
        </div>
      </div>

      {/* Split Triage Table + Inspector Panel */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section
          aria-label="Threat event queue"
          className="rounded-lg border border-slate-800/90 bg-[#111827] xl:col-span-7"
        >
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
            <h2 className="font-display text-sm font-semibold text-slate-100">
              {km ? 'បញ្ជីហេតុការណ៍ (Incident Queue)' : 'Incident Queue'}
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-400">
              {filteredThreats.length} / {threats.length}
            </span>
          </div>

          {filteredThreats.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-200">
                {threats.length === 0
                  ? km
                    ? 'មិនទាន់មានហេតុការណ៍សុវត្ថិភាពទេ'
                    : 'No real security incidents yet'
                  : km
                    ? 'គ្មានហេតុការណ៍ត្រូវនឹងតម្រងទេ'
                    : 'No matching threat events'}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {threats.length === 0
                  ? km
                    ? 'ពិនិត្យ IP ផ្ទាល់ ឬនាំចូល Log ពិតពី Nginx / SSH / UFW ខាងលើដើម្បីចាប់ផ្តើម។'
                    : 'Run a live IP lookup or import real Nginx, SSH, or UFW logs above to populate your queue.'
                  : km
                    ? 'សូមសាកល្បងកែប្រែពាក្យស្វែងរក ឬកម្រិតហានិភ័យ។'
                    : 'Adjust your search or severity filters to view active telemetry.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSeverityFilter('all');
                  setStatusFilter('all');
                }}
                className="mt-4 rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                {km ? 'កំណត់តម្រងឡើងវិញ' : 'Reset Filters'}
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800/80 text-xs font-medium text-slate-400">
                    <th className="px-4 py-3">ID / Time</th>
                    <th className="px-3 py-3">Severity</th>
                    <th className="px-3 py-3">Incident</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredThreats.map((event) => {
                    const isSelected = activeThreat?.id === event.id;
                    return (
                      <tr
                        key={event.id}
                        className={`transition-colors ${
                          isSelected ? 'bg-slate-800/75' : 'hover:bg-slate-800/35'
                        }`}
                      >
                        <td className="px-4 py-3 whitespace-nowrap">
                          <p className="font-mono text-xs font-medium text-slate-200">
                            {event.id}
                          </p>
                          <p className="font-mono text-[11px] tabular-nums text-slate-500">
                            {formatUtcTime(event.timestamp)}
                          </p>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <SeverityText severity={event.severity} lang={lang} />
                        </td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() => onSelectThreat(event.id)}
                            className="text-left text-sm font-medium text-slate-100 hover:text-sky-400 focus-visible:outline-2 focus-visible:outline-sky-400"
                          >
                            {event.title}
                          </button>
                          <p className="mt-0.5 font-mono text-xs text-slate-400">
                            {event.sourceIp} → {event.targetAsset}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <StatusText status={event.status} lang={lang} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right Incident Detail & Triage Workbench */}
        <section
          aria-label="Selected incident triage details"
          className="rounded-lg border border-slate-800/90 bg-[#111827] p-5 xl:col-span-5"
        >
          {activeThreat ? (
            <div className="space-y-5">
              <div className="border-b border-slate-800/80 pb-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="font-mono font-semibold text-slate-200">
                    {activeThreat.id}
                  </span>
                  <span aria-hidden="true">·</span>
                  <SeverityText severity={activeThreat.severity} lang={lang} />
                  <span aria-hidden="true">·</span>
                  <span>{activeThreat.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatShortDateTime(activeThreat.timestamp)}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-lg font-semibold text-slate-50">
                  {activeThreat.title}
                </h2>
              </div>

              <dl className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <dt className="text-slate-400">Source IP</dt>
                  <dd className="mt-1 font-mono text-slate-200">{activeThreat.sourceIp}</dd>
                </div>
                <div>
                  <dt className="text-slate-400">Target Asset</dt>
                  <dd className="mt-1 font-mono text-slate-200">{activeThreat.targetAsset}</dd>
                </div>
                <div>
                  <dt className="text-slate-400">Detecting Sensor</dt>
                  <dd className="mt-1 font-mono text-slate-200">{activeThreat.sensor}</dd>
                </div>
                <div>
                  <dt className="text-slate-400">Matched Alert Rule</dt>
                  <dd className="mt-1 font-mono text-slate-200">
                    {activeThreat.matchedRuleId ?? 'Baseline Telemetry'}
                  </dd>
                </div>
              </dl>

              <div className="space-y-3 border-y border-slate-800/80 py-4 text-sm">
                <div>
                  <h3 className="text-xs font-semibold text-slate-400">Telemetry Summary</h3>
                  <p className="mt-1 leading-relaxed text-slate-200">{activeThreat.summary}</p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-400">Recommended Defensive Action</h3>
                  <p className="mt-1 leading-relaxed text-slate-300">
                    {activeThreat.recommendedAction}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const doneIds = completedStepsByIncident[activeThreat.id] ?? [];
                      const csv = buildIncidentCsv(activeThreat, doneIds, lang);
                      downloadTextFile(
                        `CyberVerse-${activeThreat.id}.csv`,
                        csv,
                        'text/csv;charset=utf-8'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5 text-sky-400" />
                    <span>Export CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const checklist = getChecklistForIncident(activeThreat);
                      const doneIds = completedStepsByIncident[activeThreat.id] ?? [];
                      generateSingleIncidentPdf(activeThreat, checklist, doneIds, notes);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    <FileDown className="h-3.5 w-3.5 text-sky-400" />
                    <span>Export PDF</span>
                  </button>
                </div>
              </div>

              {/* Response Checklist & Timeline */}
              {(() => {
                const checklist = getChecklistForIncident(activeThreat);
                const doneIds = completedStepsByIncident[activeThreat.id] ?? [];
                const doneCount = checklist.filter((c) => doneIds.includes(c.id)).length;
                const timeline = buildIncidentTimeline(activeThreat, notes, doneIds, lang);
                return (
                  <div className="space-y-4 rounded-md border border-slate-800 bg-[#0B1120] p-3.5">
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <h3 className="font-semibold text-slate-200">
                          {lang === 'km' ? 'បញ្ជីឆ្លើយតបឧប្បត្តិហេតុ' : 'Response Checklist'}
                        </h3>
                        <span className="font-mono text-[11px] tabular-nums text-sky-400">
                          {doneCount}/{checklist.length}
                        </span>
                      </div>
                      <ul className="mt-2 space-y-2">
                        {checklist.map((item) => {
                          const checked = doneIds.includes(item.id);
                          return (
                            <li key={item.id}>
                              <label className="flex cursor-pointer items-start gap-2 text-xs text-slate-300">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    onToggleChecklistStep?.(activeThreat.id, item.id)
                                  }
                                  className="mt-0.5 h-3.5 w-3.5 rounded border-slate-600 bg-[#111827] accent-sky-500"
                                />
                                <span className={checked ? 'line-through text-slate-500' : ''}>
                                  <span className="mr-1 font-mono text-[10px] text-sky-400">
                                    [{item.phase}]
                                  </span>
                                  {getChecklistLabel(item, lang)}
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </div>

                    <div className="border-t border-slate-800/80 pt-3">
                      <h3 className="text-xs font-semibold text-slate-200">
                        {lang === 'km' ? 'លំដាប់ពេលវេលា' : 'Incident Timeline'}
                      </h3>
                      <ol className="mt-2 space-y-1.5 border-l border-slate-700 pl-3 text-[11px]">
                        {timeline.map((step) => (
                          <li key={step.id}>
                            <p className="font-medium text-slate-200">{step.title}</p>
                            <p className="text-slate-400">{step.detail}</p>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                );
              })()}

              {/* Triage Status & Assignee Controls */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="incident-status-select"
                    className="block text-xs font-medium text-slate-400"
                  >
                    Triage Status
                  </label>
                  <select
                    id="incident-status-select"
                    value={activeThreat.status}
                    onChange={(e) =>
                      onUpdateThreatStatus(activeThreat.id, e.target.value as IncidentStatus)
                    }
                    className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  >
                    <option value="open">Open</option>
                    <option value="investigating">Investigating</option>
                    <option value="contained">Contained</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="incident-assignee-select"
                    className="block text-xs font-medium text-slate-400"
                  >
                    Assigned Analyst
                  </label>
                  <select
                    id="incident-assignee-select"
                    value={activeThreat.assignee}
                    onChange={(e) => onUpdateThreatAssignee(activeThreat.id, e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  >
                    {TEAM_ANALYSTS.map((analyst) => (
                      <option key={analyst.name} value={analyst.name}>
                        {analyst.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Analyst Collaboration Notes for this Incident */}
              <div className="border-t border-slate-800/80 pt-4">
                <h3 className="text-xs font-semibold text-slate-300">
                  Team Investigation Notes ({relatedNotes.length})
                </h3>
                {relatedNotes.length > 0 ? (
                  <ul className="mt-3 space-y-3">
                    {relatedNotes.map((note) => (
                      <li key={note.id} className="border-b border-slate-800/60 pb-2.5 last:border-b-0">
                        <div className="flex items-center justify-between text-xs text-slate-400">
                          <span className="font-medium text-slate-200">{note.author}</span>
                          <span className="font-mono tabular-nums">
                            {formatUtcTime(note.timestamp)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          {note.content}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">
                    No analyst notes logged for this incident yet.
                  </p>
                )}

                <form onSubmit={handleNoteSubmit} className="mt-3 space-y-2">
                  <label htmlFor="incident-note-input" className="sr-only">
                    Add investigation note
                  </label>
                  <textarea
                    id="incident-note-input"
                    rows={2}
                    value={noteInput}
                    onChange={(e) => {
                      setNoteInput(e.target.value);
                      if (noteError) setNoteError('');
                    }}
                    placeholder={`Log triage update for ${activeThreat.id}...`}
                    className="w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                  {noteError && (
                    <p role="alert" className="text-xs text-red-400">
                      {noteError}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-700"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Post Analyst Note</span>
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-400">
              {km ? 'សូមជ្រើសរើសឧប្បត្តិហេតុដើម្បីពិនិត្យព័ត៌មានលម្អិត។' : 'Select an incident to inspect telemetry details.'}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
