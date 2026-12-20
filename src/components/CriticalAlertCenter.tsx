import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  FileDown,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getTranslations } from '../lib/i18n';
import {
  buildIncidentCsv,
  buildIncidentTimeline,
  downloadTextFile,
  getChecklistForIncident,
  getChecklistLabel,
} from '../lib/incidentResponse';
import { generateSingleIncidentPdf } from '../lib/pdfExporter';
import type {
  CollaborationNote,
  CriticalAlertNotification,
  Language,
  ThreatEvent,
} from '../lib/types';
import { formatUtcTime } from './SeverityText';

interface CriticalAlertCenterProps {
  alerts: CriticalAlertNotification[];
  threats?: ThreatEvent[];
  notes?: CollaborationNote[];
  completedStepsByIncident?: Record<string, string[]>;
  onToggleChecklistStep?: (incidentId: string, stepId: string) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onAcknowledge: (alertId: string) => void;
  onAcknowledgeAll: () => void;
  onInspectIncident: (incidentId: string) => void;
  onSimulateCriticalAlert: () => void;
  lang: Language;
  open?: boolean;
  onOpenChange?: (next: boolean) => void;
}

export function playCriticalAlertChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(660, now + 0.12);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  } catch {
    // Ignore audio context restrictions if user has not interacted yet
  }
}

export function CriticalAlertCenter({
  alerts,
  threats = [],
  notes = [],
  completedStepsByIncident = {},
  onToggleChecklistStep,
  soundEnabled,
  onToggleSound,
  onAcknowledge,
  onAcknowledgeAll,
  onInspectIncident,
  onSimulateCriticalAlert,
  lang,
  open: controlledOpen,
  onOpenChange,
}: CriticalAlertCenterProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };
  const [expandedAlertId, setExpandedAlertId] = useState<string | null>(null);
  const t = getTranslations(lang);
  const unacknowledged = alerts.filter((a) => !a.acknowledged);
  const unreadCount = unacknowledged.length;

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleInspect = (incidentId: string) => {
    setOpen(false);
    onInspectIncident(incidentId);
  };

  const resolveThreatForAlert = (alert: CriticalAlertNotification): ThreatEvent => {
    return (
      threats.find((ev) => ev.id === alert.incidentId) ?? {
        id: alert.incidentId,
        timestamp: alert.timestamp,
        severity: 'critical',
        category: (alert.category as ThreatEvent['category']) || 'Port Exposure',
        title: alert.title,
        sourceIp: alert.sourceIp,
        targetAsset: alert.targetAsset,
        sensor: 'CyberVerse-Edge',
        status: 'open',
        assignee: 'Elena Vance',
        summary: alert.title,
        recommendedAction: 'Investigate source IP telemetry and validate containment controls.',
      }
    );
  };

  return (
    <>
      {/* Compact Top-Bar Notification Button */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`${t.header.criticalAlertsLabel} (${unreadCount})`}
        title={t.header.criticalAlertsLabel}
        className={`relative inline-flex h-9 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
          unreadCount > 0
            ? 'border-red-800/70 bg-red-950/30 text-red-200 hover:bg-red-950/55'
            : 'border-slate-800 bg-[#0B1120] text-slate-300 hover:bg-slate-800 hover:text-slate-100'
        }`}
      >
        <Bell
          className={`h-4 w-4 shrink-0 ${unreadCount > 0 ? 'text-red-400' : 'text-slate-400'}`}
        />
        {unreadCount > 0 && (
          <span className="font-mono text-xs font-semibold tabular-nums text-red-300">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Slide-Over Critical Alerts Drawer (portaled out of sticky backdrop-blur header) */}
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label={t.header.criticalAlertsLabel}
          >
            <div
              className="fixed inset-0 bg-slate-950/65"
              onClick={() => setOpen(false)}
            />

            <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-800 bg-[#0E1626] shadow-2xl">
              {/* Drawer Header */}
              <div className="flex items-center justify-between gap-3 border-b border-slate-800/90 px-5 py-4">
                <div className="min-w-0">
                  <h2 className="font-display text-base font-semibold text-slate-100 truncate">
                    {t.header.criticalAlertsLabel}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {unreadCount > 0
                      ? lang === 'km'
                        ? `មាន ${unreadCount} ករណីមិនទាន់បានទទួលដឹង`
                        : `${unreadCount} unacknowledged critical ${
                            unreadCount === 1 ? 'alert' : 'alerts'
                          }`
                      : lang === 'km'
                        ? 'មិនមានការជូនដំណឹងបន្ទាន់ថ្មីទេ'
                        : 'All critical alerts acknowledged'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={lang === 'km' ? 'បិទ' : 'Close alerts panel'}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-800 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Drawer Action Bar */}
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-800/80 bg-[#0B1120] px-5 py-3">
                <button
                  type="button"
                  onClick={onToggleSound}
                  aria-pressed={soundEnabled}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 whitespace-nowrap"
                >
                  {soundEnabled ? (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-sky-400" />
                      <span>{t.criticalBanner.soundOn}</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3.5 w-3.5 text-slate-400" />
                      <span>{t.criticalBanner.soundMuted}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onSimulateCriticalAlert}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-red-700/70 hover:text-red-300 whitespace-nowrap"
                >
                  <AlertTriangle className="h-3.5 w-3.5 text-red-400" />
                  <span>{t.criticalBanner.simulateCritical}</span>
                </button>

                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onAcknowledgeAll}
                    className="ml-auto inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{t.criticalBanner.acknowledgeAll}</span>
                  </button>
                )}
              </div>

              {/* Alert List */}
              <div className="flex-1 overflow-y-auto px-5 py-4">
                {unreadCount === 0 ? (
                  <div className="flex flex-col items-center justify-center py-14 text-center">
                    <ShieldCheck className="h-9 w-9 text-emerald-400/85" />
                    <p className="mt-3 text-sm font-medium text-slate-200">
                      {lang === 'km'
                        ? 'ប្រព័ន្ធស្ងប់ស្ងាត់ល្អ'
                        : 'No active critical alerts'}
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-slate-400">
                      {lang === 'km'
                        ? 'រាល់ការជូនដំណឹងបន្ទាន់ថ្មីៗនឹងបង្ហាញនៅក្នុងផ្ទាំងនេះដោយមិនរំខានការងាររបស់អ្នក។'
                        : 'New critical events appear quietly here without pushing down your workspace tools.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {unacknowledged.map((alert) => {
                      const expanded = expandedAlertId === alert.id;
                      const incident = resolveThreatForAlert(alert);
                      const checklist = getChecklistForIncident(incident);
                      const completedIds = completedStepsByIncident[incident.id] ?? [];
                      const doneCount = checklist.filter((s) => completedIds.includes(s.id)).length;
                      const timeline = expanded
                        ? buildIncidentTimeline(incident, notes, completedIds, lang)
                        : [];

                      return (
                        <article
                          key={alert.id}
                          className="rounded-lg border border-red-800/65 bg-red-950/25 p-3.5"
                        >
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-red-300">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-400" />
                            <span className="font-mono font-medium text-red-200">
                              {alert.incidentId}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{alert.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums text-red-200/80">
                              {formatUtcTime(alert.timestamp)}
                            </span>
                          </div>

                          <p className="mt-1.5 text-sm font-semibold leading-snug text-slate-50">
                            {alert.title}
                          </p>
                          <p className="mt-1 font-mono text-[11px] text-red-200/80">
                            {alert.sourceIp} → {alert.targetAsset}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleInspect(alert.incidentId)}
                              className="inline-flex items-center gap-1 rounded-md bg-red-500 px-2.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-red-400 whitespace-nowrap"
                            >
                              <span>{t.criticalBanner.inspectIncident}</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onAcknowledge(alert.id)}
                              aria-label={`${t.criticalBanner.acknowledge} ${alert.incidentId}`}
                              className="inline-flex items-center gap-1 rounded-md border border-red-800/75 bg-[#0B1120]/80 px-2.5 py-1.5 text-xs font-medium text-red-100 transition-colors hover:bg-red-950/60 whitespace-nowrap"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>{t.criticalBanner.acknowledge}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedAlertId((prev) => (prev === alert.id ? null : alert.id))
                              }
                              aria-expanded={expanded}
                              className="ml-auto inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-[#0B1120]/80 px-2 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-slate-800 whitespace-nowrap"
                            >
                              <span className="font-mono">
                                {doneCount}/{checklist.length}
                              </span>
                              {expanded ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>

                          {expanded && (
                            <div className="mt-3 space-y-3 border-t border-red-800/40 pt-3">
                              {/* Mini Incident Timeline */}
                              <div>
                                <p className="text-[11px] font-semibold text-slate-200">
                                  {lang === 'km' ? 'លំដាប់ពេលវេលា' : 'Incident Timeline'}
                                </p>
                                <ol className="mt-1.5 space-y-1.5 border-l border-slate-700 pl-3 text-[11px]">
                                  {timeline.map((step) => (
                                    <li key={step.id} className="relative">
                                      <p className="font-medium text-slate-200">{step.title}</p>
                                      <p className="text-slate-400">{step.detail}</p>
                                    </li>
                                  ))}
                                </ol>
                              </div>

                              {/* Interactive Response Checklist */}
                              <div>
                                <p className="text-[11px] font-semibold text-slate-200">
                                  {lang === 'km' ? 'បញ្ជីឆ្លើយតប' : 'Response Checklist'}
                                </p>
                                <ul className="mt-1.5 space-y-1.5">
                                  {checklist.map((item) => {
                                    const checked = completedIds.includes(item.id);
                                    return (
                                      <li key={item.id}>
                                        <label className="flex cursor-pointer items-start gap-2 text-[11px] text-slate-300">
                                          <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() =>
                                              onToggleChecklistStep?.(incident.id, item.id)
                                            }
                                            className="mt-0.5 h-3.5 w-3.5 rounded border-slate-600 bg-[#0B1120] accent-sky-500"
                                          />
                                          <span className={checked ? 'line-through text-slate-500' : ''}>
                                            <span className="font-mono text-[10px] text-sky-400 mr-1">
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

                              {/* One-Click CSV / PDF Export */}
                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const csv = buildIncidentCsv(incident, completedIds, lang);
                                    downloadTextFile(
                                      `CyberVerse-${incident.id}.csv`,
                                      csv,
                                      'text/csv;charset=utf-8'
                                    );
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-[#0B1120] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800"
                                >
                                  <Download className="h-3 w-3 text-sky-400" />
                                  <span>Export CSV</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    generateSingleIncidentPdf(
                                      incident,
                                      checklist,
                                      completedIds,
                                      notes
                                    )
                                  }
                                  className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-[#0B1120] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800"
                                >
                                  <FileDown className="h-3 w-3 text-sky-400" />
                                  <span>Export PDF</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </aside>
          </div>,
          document.body
        )}
    </>
  );
}
