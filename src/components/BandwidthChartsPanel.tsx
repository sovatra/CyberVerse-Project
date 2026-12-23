import { Activity } from 'lucide-react';
import { getTranslations } from '../lib/i18n';
import type { Language } from '../lib/types';

interface BandwidthChartsPanelProps {
  lang: Language;
  tickOffset: number;
}

export function BandwidthChartsPanel({ lang }: BandwidthChartsPanelProps) {
  const t = getTranslations(lang);
  const km = lang === 'km';

  return (
    <section
      aria-label={t.bandwidth.title}
      className="lg-glass rounded-2xl p-5"
      data-testid="real-bandwidth-empty"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-slate-400" />
            <h2 className="font-display text-base font-semibold text-slate-100">
              {t.bandwidth.title}
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {km
              ? 'ទិន្នន័យក្លែងក្លាយ (Demo waves) ត្រូវបានដកចេញហើយ។ បង្ហាញតែទិន្នន័យពិតពី Live Host Telemetry ខាងលើ ឬពេលភ្ជាប់ Router/WAF Agent។'
              : 'Simulated bandwidth waves have been removed. View real host metrics above in Live Host Telemetry, or connect a live router/WAF exporter.'}
          </p>
        </div>
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          {km ? 'របៀបទិន្នន័យពិត' : 'REAL DATA ONLY'}
        </span>
      </div>
    </section>
  );
}
