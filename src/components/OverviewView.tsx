import {
  ArrowRight,
  Code2,
  Lock,
  Network,
  Pause,
  Play,
  ShieldAlert,
} from 'lucide-react';
import { computeThreatStats } from '../lib/alertEngine';
import { getTranslations } from '../lib/i18n';
import { auditTlsProfile } from '../lib/tlsAnalyzer';
import type {
  AlertRule,
  Language,
  NavSection,
  NetworkNode,
  ThreatEvent,
  VulnerabilityFinding,
} from '../lib/types';
import { BandwidthChartsPanel } from './BandwidthChartsPanel';
import { formatUtcTime, SeverityText, StatusText } from './SeverityText';

interface OverviewViewProps {
  postureScore: number;
  threats: ThreatEvent[];
  vulnerabilities: VulnerabilityFinding[];
  nodes: NetworkNode[];
  rules: AlertRule[];
  streamActive: boolean;
  onToggleStream: () => void;
  onNavigate: (section: NavSection) => void;
  onInspectThreat: (threatId: string) => void;
  lang: Language;
  bandwidthTick: number;
}

export function OverviewView({
  postureScore,
  threats,
  vulnerabilities,
  nodes,
  rules,
  streamActive,
  onToggleStream,
  onNavigate,
  onInspectThreat,
  lang,
  bandwidthTick,
}: OverviewViewProps) {
  const t = getTranslations(lang);
  const threatStats = computeThreatStats(threats);
  const openVulns = vulnerabilities.filter((v) => v.status !== 'remediated');
  const criticalVulns = openVulns.filter((v) => v.severity === 'critical').length;
  const enabledRules = rules.filter((r) => r.enabled).length;

  const tlsSummary = nodes
    .filter((n) => n.tlsProfile)
    .map((n) => ({ node: n, audit: auditTlsProfile(n.tlsProfile!) }));
  const weakTlsCount = tlsSummary.filter((item) =>
    ['C', 'D', 'F'].includes(item.audit.grade)
  ).length;

  const exposedCriticalPorts = nodes.reduce(
    (acc, n) => acc + n.openPorts.filter((p) => p.risk === 'critical' || p.risk === 'high').length,
    0
  );

  const categories = Object.entries(threatStats.byCategory).sort((a, b) => b[1] - a[1]);
  const maxCategoryCount = Math.max(1, ...categories.map(([, c]) => c));

  return (
    <div className="space-y-8">
      {/* Executive KPI Strip */}
      <section aria-label="Security posture metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg border border-slate-800/90 bg-[#111827] p-5">
            <p className="text-xs font-medium text-slate-400">{t.overview.postureScore}</p>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className={`font-mono text-3xl font-semibold tabular-nums ${
                  postureScore >= 80
                    ? 'text-emerald-400'
                    : postureScore >= 50
                      ? 'text-amber-400'
                      : 'text-red-400'
                }`}
              >
                {postureScore}
              </span>
              <span className="font-mono text-sm tabular-nums text-slate-500">/ 100</span>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {openVulns.length} {t.overview.openFindings} · {criticalVulns}{' '}
              {t.overview.criticalLabel}
            </p>
          </div>

          <div className="rounded-lg border border-slate-800/90 bg-[#111827] p-5">
            <p className="text-xs font-medium text-slate-400">{t.overview.activeIncidents}</p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-semibold tabular-nums text-slate-50">
                {threatStats.openCount}
              </span>
              <span className="text-xs font-medium text-red-400">
                {threatStats.criticalOpen} {t.overview.criticalLabel}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {threatStats.containedCount} {t.overview.containedLabel} ·{' '}
              {threatStats.resolvedCount} {t.overview.resolvedLabel}
            </p>
          </div>

          <div className="rounded-lg border border-slate-800/90 bg-[#111827] p-5">
            <p className="text-xs font-medium text-slate-400">{t.overview.networkTlsExposure}</p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-semibold tabular-nums text-slate-50">
                {exposedCriticalPorts}
              </span>
              <span className="text-xs text-slate-400">
                {exposedCriticalPorts === 1
                  ? t.overview.highRiskPortSingular
                  : t.overview.highRiskPortPlural}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {nodes.length} {t.overview.monitoredHosts} · {weakTlsCount}{' '}
              {t.overview.weakTlsGrades}
            </p>
          </div>

          <div className="rounded-lg border border-slate-800/90 bg-[#111827] p-5">
            <p className="text-xs font-medium text-slate-400">{t.overview.activeAlertRules}</p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-semibold tabular-nums text-slate-50">
                {enabledRules}
              </span>
              <span className="text-xs text-slate-400">
                {t.overview.ofRules} {rules.length}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {t.overview.realtimeCorrelation} ·{' '}
              {streamActive ? t.overview.streamActive : t.overview.streamPaused}
            </p>
          </div>
        </div>
      </section>

      {/* Real-Time Bandwidth Utilization & Interface Capacity Charts */}
      <BandwidthChartsPanel lang={lang} tickOffset={bandwidthTick} />

      {/* Main Split: Live Threat Triage Queue + Category Distribution */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section
          aria-label="Recent real-time threat events"
          className="rounded-lg border border-slate-800/90 bg-[#111827] xl:col-span-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-5 py-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                {t.overview.threatStreamTitle}
              </h2>
              <p className="text-xs text-slate-400">{t.overview.threatStreamSub}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onToggleStream}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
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
                onClick={() => onNavigate('threats')}
                className="inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium text-sky-400 transition-colors hover:bg-slate-800/70 hover:text-sky-300 whitespace-nowrap shrink-0"
              >
                <span>{t.overview.openQueue}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800/80 text-xs font-medium text-slate-400">
                  <th className="px-5 py-3">{t.overview.colTime}</th>
                  <th className="px-4 py-3">{t.overview.colSeverity}</th>
                  <th className="px-4 py-3">{t.overview.colEvent}</th>
                  <th className="px-4 py-3">{t.overview.colTarget}</th>
                  <th className="px-5 py-3 text-right">{t.overview.colStatus}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {threats.slice(0, 6).map((event) => (
                  <tr
                    key={event.id}
                    className="transition-colors hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap">
                      {formatUtcTime(event.timestamp)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <SeverityText severity={event.severity} lang={lang} />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onInspectThreat(event.id)}
                        className="text-left font-medium text-slate-100 hover:text-sky-400 focus-visible:outline-2 focus-visible:outline-sky-400"
                      >
                        {event.title}
                      </button>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {event.id} · {event.category} · {event.sensor}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300 whitespace-nowrap">
                      {event.targetAsset}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <StatusText status={event.status} lang={lang} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Threat Vector Distribution & Asset Health */}
        <section
          aria-label="Threat vector distribution"
          className="flex flex-col justify-between rounded-lg border border-slate-800/90 bg-[#111827] p-5"
        >
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              {t.overview.detectionsByCategory}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">{t.overview.detectionsSub}</p>

            <div className="mt-5 space-y-4">
              {categories.map(([category, count]) => {
                const pct = Math.round((count / maxCategoryCount) * 100);
                return (
                  <div key={category}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">{category}</span>
                      <span className="font-mono tabular-nums text-slate-400">{count}</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-sm bg-slate-800">
                      <div
                        className="h-full rounded-sm bg-sky-500/80 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 border-t border-slate-800/80 pt-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{t.overview.monitoredTlsHosts}</span>
              <button
                type="button"
                onClick={() => onNavigate('tls')}
                className="font-medium text-sky-400 hover:text-sky-300"
              >
                {t.overview.inspectGrades}
              </button>
            </div>
            <ul className="mt-3 space-y-2">
              {tlsSummary.slice(0, 4).map(({ node, audit }) => (
                <li
                  key={node.id}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="truncate font-mono text-slate-300">{node.hostname}</span>
                  <span
                    className={`ml-3 font-mono font-semibold tabular-nums shrink-0 ${
                      audit.grade.startsWith('A')
                        ? 'text-emerald-400'
                        : audit.grade === 'B'
                          ? 'text-sky-400'
                          : audit.grade === 'C'
                            ? 'text-amber-400'
                            : 'text-red-400'
                    }`}
                  >
                    Grade {audit.grade}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Security Assessment Workbench Shortcuts */}
      <section aria-label="Security assessment tools">
        <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-base font-semibold text-slate-100">
            {t.overview.toolkitTitle}
          </h2>
          <p className="text-xs text-slate-400">{t.overview.toolkitSub}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            {
              id: 'vulnerabilities' as NavSection,
              title: t.overview.toolVulnTitle,
              summary: t.overview.toolVulnSummary,
              meta: `${openVulns.length} ${t.overview.openFindings}`,
              icon: ShieldAlert,
            },
            {
              id: 'network' as NavSection,
              title: t.overview.toolNetTitle,
              summary: t.overview.toolNetSummary,
              meta: `${nodes.length} hosts · ${exposedCriticalPorts} ${
                exposedCriticalPorts === 1
                  ? t.overview.highRiskPortSingular
                  : t.overview.highRiskPortPlural
              }`,
              icon: Network,
            },
            {
              id: 'tls' as NavSection,
              title: t.overview.toolTlsTitle,
              summary: t.overview.toolTlsSummary,
              meta: `${weakTlsCount} ${t.overview.weakTlsGrades}`,
              icon: Lock,
            },
            {
              id: 'sqli' as NavSection,
              title: t.overview.toolSqliTitle,
              summary: t.overview.toolSqliSummary,
              meta: '7 OWASP A03 detection rules',
              icon: Code2,
            },
          ].map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onNavigate(tool.id)}
                className="group flex flex-col justify-between rounded-lg border border-slate-800/90 bg-[#111827] p-5 text-left transition-colors hover:border-slate-700 hover:bg-[#162032] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <Icon className="h-5 w-5 text-sky-400" />
                    <ArrowRight className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-sky-400" />
                  </div>
                  <h3 className="mt-3 font-display text-sm font-semibold text-slate-100">
                    {tool.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {tool.summary}
                  </p>
                </div>
                <p className="mt-4 font-mono text-xs tabular-nums text-slate-300">
                  {tool.meta}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
