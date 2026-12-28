import React from 'react';
import type { LucideIcon } from 'lucide-react';

export interface WorkspaceTabItem<T extends string = string> {
  id: T;
  label: string;
  count?: number | string;
  icon?: LucideIcon | React.ComponentType<{ className?: string }>;
}

export interface WorkspaceMetaStat {
  label: string;
  value: string | number;
  tone?: 'neutral' | 'emerald' | 'cyan' | 'amber' | 'rose';
}

interface WorkspaceSectionHeaderProps<T extends string = string> {
  kicker: string;
  title: string;
  subtitle: string;
  icon?: LucideIcon | React.ComponentType<{ className?: string }>;
  stats?: WorkspaceMetaStat[];
  actions?: React.ReactNode;
  tabs?: WorkspaceTabItem<T>[];
  activeTab?: T;
  onSelectTab?: (tabId: T) => void;
  tabAriaLabel?: string;
}

const TONE_CLASS: Record<NonNullable<WorkspaceMetaStat['tone']>, string> = {
  neutral: 'text-slate-100',
  emerald: 'text-emerald-400',
  cyan: 'text-cyan-400',
  amber: 'text-amber-300',
  rose: 'text-rose-400',
};

export function WorkspaceSectionHeader<T extends string>({
  kicker,
  title,
  subtitle,
  icon: HeaderIcon,
  stats = [],
  actions,
  tabs = [],
  activeTab,
  onSelectTab,
  tabAriaLabel,
}: WorkspaceSectionHeaderProps<T>) {
  return (
    <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 max-w-3xl space-y-2">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-400">
            {HeaderIcon && <HeaderIcon className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />}
            <span>{kicker}</span>
          </div>

          <h2 className="font-display text-xl font-bold tracking-tight text-slate-50 sm:text-2xl">
            {title}
          </h2>

          <p className="text-xs leading-relaxed text-slate-400 sm:text-[13px]">{subtitle}</p>

          {stats.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 pt-1 text-xs text-slate-400">
              {stats.map((stat, idx) => (
                <React.Fragment key={`${stat.label}-${idx}`}>
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-slate-700">
                      ·
                    </span>
                  )}
                  <span className="inline-flex items-baseline gap-1.5 font-mono tabular-nums">
                    <strong className={TONE_CLASS[stat.tone ?? 'neutral']}>{stat.value}</strong>
                    <span>{stat.label}</span>
                  </span>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>

        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>

      {tabs.length > 0 && onSelectTab && (
        <div
          role="tablist"
          aria-label={tabAriaLabel || title}
          className="mt-5 flex flex-wrap gap-1.5 border-t border-slate-800/85 pt-4"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#172130] text-slate-50 ring-1 ring-inset ring-cyan-400/45'
                    : 'border border-slate-800 bg-[#090C12] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                {Icon && (
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-cyan-400' : 'text-slate-500'}`}
                    aria-hidden="true"
                  />
                )}
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
