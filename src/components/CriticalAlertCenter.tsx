import { AlertTriangle, ArrowRight, BellRing, Check, Volume2, VolumeX } from 'lucide-react';
import { getTranslations } from '../lib/i18n';
import type { CriticalAlertNotification, Language } from '../lib/types';
import { formatUtcTime } from './SeverityText';

interface CriticalAlertCenterProps {
  alerts: CriticalAlertNotification[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onAcknowledge: (alertId: string) => void;
  onAcknowledgeAll: () => void;
  onInspectIncident: (incidentId: string) => void;
  onSimulateCriticalAlert: () => void;
  lang: Language;
}

export function playCriticalAlertChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
  soundEnabled,
  onToggleSound,
  onAcknowledge,
  onAcknowledgeAll,
  onInspectIncident,
  onSimulateCriticalAlert,
  lang,
}: CriticalAlertCenterProps) {
  const t = getTranslations(lang);
  const unacknowledged = alerts.filter((a) => !a.acknowledged);

  return (
    <section
      aria-label={t.header.criticalAlertsLabel}
      className="mb-6 space-y-3"
    >
      {/* Compact Real-Time Critical Alert Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800/90 bg-[#111827] px-4 py-2.5">
        <div className="flex items-center gap-2.5 text-xs">
          <BellRing
            className={`h-4 w-4 shrink-0 ${
              unacknowledged.length > 0 ? 'text-red-400' : 'text-slate-400'
            }`}
          />
          <span className="font-medium text-slate-200">
            {t.header.criticalAlertsLabel}:
          </span>
          <span
            className={`font-mono font-semibold tabular-nums ${
              unacknowledged.length > 0 ? 'text-red-400' : 'text-emerald-400'
            }`}
          >
            {unacknowledged.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 whitespace-nowrap"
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
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-red-700/70 hover:text-red-300 whitespace-nowrap"
          >
            <AlertTriangle className="h-3.5 w-3.5 text-red-400" />
            <span>{t.criticalBanner.simulateCritical}</span>
          </button>

          {unacknowledged.length > 1 && (
            <button
              type="button"
              onClick={onAcknowledgeAll}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{t.criticalBanner.acknowledgeAll}</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Assertive Critical Alert Banners */}
      {unacknowledged.length > 0 && (
        <div
          role="alert"
          aria-live="assertive"
          className="space-y-2"
        >
          {unacknowledged.slice(0, 2).map((alert) => (
            <div
              key={alert.id}
              className="flex flex-col gap-3 rounded-lg border border-red-800/75 bg-red-950/35 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-red-300">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-400" />
                  <span className="font-semibold">{t.criticalBanner.heading}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-red-200">{alert.incidentId}</span>
                  <span aria-hidden="true">·</span>
                  <span>{alert.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-red-200/80">
                    {formatUtcTime(alert.timestamp)}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-50">
                  {alert.title}
                </p>
                <p className="mt-0.5 font-mono text-xs text-red-200/85">
                  {alert.sourceIp} → {alert.targetAsset}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onInspectIncident(alert.incidentId)}
                  className="inline-flex items-center gap-1 rounded-md bg-red-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-red-400 whitespace-nowrap"
                >
                  <span>{t.criticalBanner.inspectIncident}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onAcknowledge(alert.id)}
                  aria-label={`${t.criticalBanner.acknowledge} ${alert.incidentId}`}
                  className="inline-flex items-center gap-1 rounded-md border border-red-800/80 bg-[#0B1120]/80 px-3 py-1.5 text-xs font-medium text-red-100 transition-colors hover:bg-red-950/60 whitespace-nowrap"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{t.criticalBanner.acknowledge}</span>
                </button>
              </div>
            </div>
          ))}
          {unacknowledged.length > 2 && (
            <p className="px-1 font-mono text-xs tabular-nums text-red-300/90">
              +{unacknowledged.length - 2} additional critical {unacknowledged.length - 2 === 1 ? 'event' : 'events'} queued
            </p>
          )}
        </div>
      )}
    </section>
  );
}
