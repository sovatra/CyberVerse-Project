import React, { useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Bell,
  Code2,
  FileText,
  KeyRound,
  Laptop,
  LayoutDashboard,
  Lock,
  Network,
  Package,
  Settings,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type { Language, NavSection } from '../lib/types';
import {
  WORKSPACE_PILLARS,
  WORKSPACE_TOOLS,
  type PillarId,
} from '../lib/workspaceCatalog';

interface SocToolsHubProps {
  lang: Language;
  isGuest: boolean;
  openIncidentCount: number;
  openVulnCount: number;
  activeRuleCount: number;
  activeEndpointThreats?: number;
  activeMobileFindings?: number;
  liveDomainAuditEnabled?: boolean;
  wifiRecoveryEnabled?: boolean;
  onSelectSection: (section: NavSection) => void;
}

const TOOL_ICONS: Record<NavSection, React.ComponentType<{ className?: string }>> = {
  aegis: Sparkles,
  overview: LayoutDashboard,
  threats: Activity,
  endpoint: Laptop,
  mobile: Smartphone,
  itspro: Wrench,
  network: Network,
  tls: Lock,
  vulnerabilities: ShieldAlert,
  sqli: Code2,
  toolkit: KeyRound,
  alerts: Bell,
  reports: FileText,
  packager: Package,
  settings: Settings,
  hub: LayoutDashboard,
  admin: ShieldAlert,
};

export function SocToolsHub({
  lang,
  isGuest,
  openIncidentCount,
  openVulnCount,
  activeRuleCount,
  activeEndpointThreats = 0,
  activeMobileFindings = 0,
  liveDomainAuditEnabled = true,
  wifiRecoveryEnabled = true,
  onSelectSection,
}: SocToolsHubProps) {
  const isKm = lang === 'km';
  const [pillarFilter, setPillarFilter] = useState<'all' | PillarId>('all');

  const getBadgeText = (id: NavSection): string | undefined => {
    if (id === 'threats' && openIncidentCount > 0) {
      return isKm ? `${openIncidentCount} សកម្ម` : `${openIncidentCount} open`;
    }
    if (id === 'vulnerabilities' && openVulnCount > 0) {
      return isKm ? `${openVulnCount} រកឃើញ` : `${openVulnCount} open`;
    }
    if (id === 'endpoint' && activeEndpointThreats > 0) {
      return isKm ? `${activeEndpointThreats} គំរាម` : `${activeEndpointThreats} alerts`;
    }
    if (id === 'mobile' && activeMobileFindings > 0) {
      return `${activeMobileFindings}`;
    }
    if (id === 'itspro') {
      return '43';
    }
    if (id === 'alerts' && activeRuleCount > 0) {
      return isKm ? `${activeRuleCount} ច្បាប់` : `${activeRuleCount} active`;
    }
    return undefined;
  };

  const getPausedNote = (id: NavSection): string | undefined => {
    if (id === 'tls' && !liveDomainAuditEnabled) {
      return isKm ? 'បានផ្អាកបណ្តោះអាសន្ន' : 'Temporarily paused';
    }
    if (id === 'toolkit' && !wifiRecoveryEnabled) {
      return isKm ? 'Wi-Fi Guide ផ្អាកបណ្តោះអាសន្ន' : 'Temporarily unavailable';
    }
    return undefined;
  };

  const visiblePillars =
    pillarFilter === 'all'
      ? WORKSPACE_PILLARS
      : WORKSPACE_PILLARS.filter((p) => p.id === pillarFilter);

  return (
    <div className="space-y-6">
      <section className="lg-glass rounded-[24px] p-5 sm:p-6">
        <div className="flex flex-col gap-4 border-b border-slate-700/40 pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-sky-400">
              {isKm ? 'ស្ថាបត្យកម្ម ៤ ផ្នែកបច្ចេកទេស' : '4-Pillar Security Architecture'}
            </p>
            <h2 className="mt-1 font-display text-lg font-bold text-slate-50 sm:text-xl">
              {isKm ? 'បណ្តុំឧបករណ៍ CyberVerse ទាំង ១៥ មុខងារ' : 'CyberVerse Unified Command Directory'}
            </h2>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              {isKm
                ? 'មុខងារ និងឧបករណ៍ទាំងអស់ត្រូវបានរៀបចំតាមក្រុមជំនាញយ៉ាងច្បាស់លាស់ងាយស្រួលស្វែងរក និងប្រើប្រាស់។'
                : 'Every defensive scanner, device repair toolkit, and governance control organized by operational domain.'}
            </p>
          </div>

          <div
            role="group"
            aria-label={isKm ? 'ច្រោះតាមផ្នែកបច្ចេកទេស' : 'Filter by security pillar'}
            className="lg-glass-input inline-flex flex-wrap gap-1 rounded-xl p-1"
          >
            <button
              type="button"
              onClick={() => setPillarFilter('all')}
              aria-pressed={pillarFilter === 'all'}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                pillarFilter === 'all'
                  ? 'bg-sky-500/20 text-sky-300 ring-1 ring-inset ring-sky-400/35'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {isKm ? `ទាំងអស់ (${WORKSPACE_TOOLS.length})` : `All (${WORKSPACE_TOOLS.length})`}
            </button>
            {WORKSPACE_PILLARS.map((pillar) => (
              <button
                key={pillar.id}
                type="button"
                onClick={() => setPillarFilter(pillar.id)}
                aria-pressed={pillarFilter === pillar.id}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  pillarFilter === pillar.id
                    ? 'bg-sky-500/20 text-sky-300 ring-1 ring-inset ring-sky-400/35'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <span className="font-mono opacity-75">{pillar.code}</span>{' '}
                {isKm ? pillar.labelKm : pillar.labelEn}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 space-y-8">
          {visiblePillars.map((pillar) => {
            const tools = WORKSPACE_TOOLS.filter((tool) => tool.pillar === pillar.id);
            return (
              <div key={pillar.id} className="space-y-3.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-700/30 pb-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-sky-400">{pillar.code}</span>
                    <h3 className="font-display text-sm font-bold text-slate-100 sm:text-base">
                      {isKm ? pillar.labelKm : pillar.labelEn}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-400">
                    {isKm ? pillar.summaryKm : pillar.summaryEn}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {tools.map((tool) => {
                    const Icon = TOOL_ICONS[tool.id] ?? LayoutDashboard;
                    const badgeText = getBadgeText(tool.id);
                    const pausedNote = getPausedNote(tool.id);
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => onSelectSection(tool.id)}
                        className={`lg-glass-subtle group flex flex-col justify-between rounded-[20px] p-4 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                          tool.flagship
                            ? 'border-emerald-500/40 hover:border-emerald-400/70'
                            : 'hover:border-sky-400/50'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                                tool.flagship
                                  ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                                  : 'border-white/10 bg-sky-500/10 text-sky-400 group-hover:border-sky-400/40 group-hover:bg-sky-500/20'
                              }`}
                            >
                              <Icon className="h-5 w-5" />
                            </div>
                            <div className="flex items-center gap-2">
                              {isGuest && tool.guestLocked && (
                                <Lock
                                  className="h-3.5 w-3.5 text-amber-400"
                                  aria-label={isKm ? 'ត្រូវការ Login' : 'Sign in required'}
                                />
                              )}
                              {badgeText && (
                                <span className="font-mono text-[11px] font-semibold tabular-nums text-amber-400">
                                  {badgeText}
                                </span>
                              )}
                              <ArrowUpRight className="h-4 w-4 text-slate-600 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-sky-400" />
                            </div>
                          </div>

                          <h4 className="mt-3.5 font-display text-sm font-semibold text-slate-100 group-hover:text-white">
                            {isKm ? tool.titleKm : tool.titleEn}
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-slate-400">
                            {isKm ? tool.descKm : tool.descEn}
                          </p>
                        </div>

                        {pausedNote && (
                          <p className="mt-3 font-mono text-[11px] text-amber-400">{pausedNote}</p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
