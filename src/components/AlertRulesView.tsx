import React, { useState } from 'react';
import { Bell, Plus, Trash2 } from 'lucide-react';
import { matchesAlertRule } from '../lib/alertEngine';
import type { WebhookAlertConfig } from '../lib/realWorkspace';
import type { AlertRule, Language, Severity, ThreatEvent } from '../lib/types';
import { SeverityText } from './SeverityText';
import { WebhookAlertConfigCard } from './WebhookAlertConfigCard';

interface AlertRulesViewProps {
  rules: AlertRule[];
  threats: ThreatEvent[];
  onCreateRule: (rule: Omit<AlertRule, 'id' | 'createdAt' | 'triggerCount'>) => void;
  onToggleRule: (id: string) => void;
  onDeleteRule: (id: string) => void;
  lang?: Language;
  webhookConfig?: WebhookAlertConfig;
  isCloudSynced?: boolean;
  isGuest?: boolean;
  onSaveWebhookConfig?: (next: WebhookAlertConfig) => void;
  onRequireLogin?: (reason: string) => void;
}

const CATEGORIES: Array<AlertRule['category']> = [
  'All',
  'SQL Injection',
  'Port Exposure',
  'TLS Policy',
  'Brute Force',
  'Privilege Escalation',
  'Malware C2',
  'Header Misconfig',
];

const CHANNELS: Array<AlertRule['channel']> = [
  'PagerDuty On-Call',
  'Slack #soc-alerts',
  'Email Security Team',
  'SIEM Webhook',
];

export function AlertRulesView({
  rules,
  threats,
  onCreateRule,
  onToggleRule,
  onDeleteRule,
  lang = 'en',
  webhookConfig,
  isCloudSynced = false,
  isGuest = false,
  onSaveWebhookConfig,
  onRequireLogin,
}: AlertRulesViewProps) {
  const isKm = lang === 'km';
  const [name, setName] = useState('');
  const [minSeverity, setMinSeverity] = useState<Severity>('high');
  const [category, setCategory] = useState<AlertRule['category']>('SQL Injection');
  const [keyword, setKeyword] = useState('');
  const [channel, setChannel] = useState<AlertRule['channel']>('Slack #soc-alerts');
  const [autoEscalate, setAutoEscalate] = useState(true);
  const [formError, setFormError] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError(isKm ? 'សូមបញ្ចូលឈ្មោះច្បាប់ជូនដំណឹង។' : 'Enter a descriptive rule name.');
      return;
    }
    setFormError('');
    onCreateRule({
      name: name.trim(),
      enabled: true,
      minSeverity,
      category,
      keyword: keyword.trim(),
      channel,
      autoEscalate,
    });
    setName('');
    setKeyword('');
  };

  return (
    <div className="space-y-6">
      {webhookConfig && onSaveWebhookConfig && onRequireLogin && (
        <WebhookAlertConfigCard
          config={webhookConfig}
          isCloudSynced={isCloudSynced}
          isGuest={isGuest}
          lang={lang}
          onSaveConfig={onSaveWebhookConfig}
          onRequireLogin={onRequireLogin}
        />
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Rule Builder Form */}
        <section
          aria-label={isKm ? 'បង្កើតច្បាប់ជូនដំណឹងផ្ទាល់ខ្លួន' : 'Create custom alert rule'}
          className="rounded-lg border border-slate-800/90 bg-[#111827] p-5 xl:col-span-5"
        >
          <div className="border-b border-slate-800/80 pb-4">
            <h2 className="font-display text-base font-semibold text-slate-100">
              {isKm ? 'បង្កើតច្បាប់ជូនដំណឹងថ្មី' : 'Create Custom Alert Rule'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {isKm
                ? 'កំណត់លក្ខខណ្ឌស្វ័យប្រវត្តិសម្រាប់ចាប់សញ្ញាហេតុការណ៍សុវត្ថិភាព និងបញ្ជូនទៅប៉ុស្តិ៍ជូនដំណឹង'
                : 'Define automated SIEM correlation triggers and routing channels for incoming security telemetry'}
            </p>
          </div>

          <form onSubmit={handleCreate} className="mt-4 space-y-4">
            <div>
              <label htmlFor="rule-name" className="block text-xs font-medium text-slate-300">
                {isKm ? 'ឈ្មោះច្បាប់' : 'Rule Name'}
              </label>
              <input
                id="rule-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder={isKm ? 'ឧ. ការជូនដំណឹង SQLi កម្រិតធ្ងន់ធ្ងរ' : 'e.g. Critical SQLi Production Page'}
                className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="rule-min-severity"
                  className="block text-xs font-medium text-slate-300"
                >
                  {isKm ? 'កម្រិតហានិភ័យអប្បបរមា' : 'Minimum Severity'}
                </label>
                <select
                  id="rule-min-severity"
                  value={minSeverity}
                  onChange={(e) => setMinSeverity(e.target.value as Severity)}
                  className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                >
                  <option value="critical">{isKm ? 'ធ្ងន់ធ្ងរ (Critical)' : 'Critical'}</option>
                  <option value="high">{isKm ? 'ខ្ពស់ឡើងទៅ (High+)' : 'High & above'}</option>
                  <option value="medium">{isKm ? 'មធ្យមឡើងទៅ (Medium+)' : 'Medium & above'}</option>
                  <option value="low">{isKm ? 'ទាបឡើងទៅ (Low+)' : 'Low & above'}</option>
                </select>
              </div>

              <div>
                <label htmlFor="rule-category" className="block text-xs font-medium text-slate-300">
                  {isKm ? 'ប្រភេទការគំរាមកំហែង' : 'Threat Category'}
                </label>
                <select
                  id="rule-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AlertRule['category'])}
                  className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="rule-keyword" className="block text-xs font-medium text-slate-300">
                {isKm ? 'ពាក្យគន្លឹះ ឬឈ្មោះម៉ាស៊ីន (ស្រេចចិត្ត)' : 'Asset or Keyword Filter (optional)'}
              </label>
              <input
                id="rule-keyword"
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="e.g. invoices, ssh, 10.30.4"
                className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="rule-channel" className="block text-xs font-medium text-slate-300">
                {isKm ? 'ប៉ុស្តិ៍ជូនដំណឹង' : 'Notification Channel'}
              </label>
              <select
                id="rule-channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value as AlertRule['channel'])}
                className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              >
                {CHANNELS.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={autoEscalate}
                onChange={(e) => setAutoEscalate(e.target.checked)}
                className="h-4 w-4 rounded border-slate-600 bg-[#0B1120] text-sky-500 focus:ring-sky-400"
              />
              <span>
                {isKm
                  ? 'បញ្ជូនបន្តស្វ័យប្រវត្តិសម្រាប់ឧប្បត្តិហេតុធ្ងន់ធ្ងរ'
                  : 'Auto-escalate unmatched critical incidents to Tier 3 on-call'}
              </span>
            </label>

            {formError && (
              <p role="alert" className="text-xs text-red-400">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>{isKm ? 'បន្ថែមច្បាប់ជូនដំណឹង' : 'Add Alert Rule'}</span>
            </button>
          </form>
        </section>

        {/* Active Rules Inventory */}
        <section
          aria-label={isKm ? 'ច្បាប់ជូនដំណឹងដែលបានកំណត់' : 'Configured alert rules'}
          className="rounded-lg border border-slate-800/90 bg-[#111827] xl:col-span-7"
        >
          <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                {isKm ? `ច្បាប់ចាប់សញ្ញាដែលបានកំណត់ (${rules.length})` : `Configured Detection Rules (${rules.length})`}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {isKm
                  ? 'ពិនិត្យផ្ទៀងផ្ទាត់ជាមួយទិន្នន័យសុវត្ថិភាពដែលចូលមកថ្មីៗ'
                  : 'Evaluated continuously against incoming telemetry events'}
              </p>
            </div>
            <Bell className="h-4 w-4 text-slate-500" />
          </div>

          {rules.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-slate-400">
              {isKm
                ? 'មិនទាន់មានច្បាប់ជូនដំណឹងទេ។ សូមបង្កើតច្បាប់ដំបូងនៅខាងឆ្វេង។'
                : 'No custom alert rules configured yet. Create your first correlation rule on the left.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {rules.map((rule) => {
                const liveMatches = threats.filter((t) => matchesAlertRule(t, rule)).length;
                return (
                  <article
                    key={rule.id}
                    className={`flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
                      rule.enabled ? '' : 'opacity-60'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className="font-mono text-slate-300">{rule.id}</span>
                        <span aria-hidden="true">·</span>
                        <SeverityText severity={rule.minSeverity} lang={lang} />
                        <span aria-hidden="true">·</span>
                        <span>{rule.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rule.channel}</span>
                      </div>
                      <h3 className="mt-1 font-display text-sm font-semibold text-slate-100">
                        {rule.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">
                        {rule.keyword ? (
                          <>
                            {isKm ? 'ពាក្យគន្លឹះ:' : 'Keyword:'}{' '}
                            <span className="font-mono text-slate-300">{rule.keyword}</span> ·{' '}
                          </>
                        ) : null}
                        {rule.autoEscalate
                          ? isKm
                            ? 'បញ្ជូនបន្តស្វ័យប្រវត្តិ'
                            : 'Auto-escalate enabled'
                          : isKm
                            ? 'ជូនដំណឹងធម្មតា'
                            : 'Standard notification'}{' '}
                        ·{' '}
                        <span className="font-mono tabular-nums text-slate-300">
                          {liveMatches} {isKm ? 'ត្រូវគ្នា' : 'active queue matches'}
                        </span>{' '}
                        ·{' '}
                        <span className="font-mono tabular-nums text-slate-400">
                          {rule.triggerCount} {isKm ? 'ដង' : 'historical triggers'}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleRule(rule.id)}
                        aria-label={`${rule.enabled ? 'Disable' : 'Enable'} rule ${rule.name}`}
                        className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          rule.enabled
                            ? 'border-emerald-700/60 bg-emerald-950/35 text-emerald-300 hover:bg-emerald-950/60'
                            : 'border-slate-700 bg-slate-800/70 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {rule.enabled ? (isKm ? 'កំពុងបើក' : 'Enabled') : isKm ? 'បានបិទ' : 'Disabled'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteRule(rule.id)}
                        aria-label={`Delete rule ${rule.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-800 text-slate-400 transition-colors hover:border-red-900/60 hover:bg-red-950/40 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
