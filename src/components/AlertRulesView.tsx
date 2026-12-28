import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  Check,
  Clock,
  Copy,
  Download,
  FileCode2,
  Loader2,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { matchesAlertRule } from '../lib/alertEngine';
import {
  exportRuleAsSigmaYaml,
  exportRulesBundleJson,
  SLA_ESCALATION_MATRIX,
  type WebhookDispatchEntry,
} from '../lib/governanceEngine';
import { downloadTextFile } from '../lib/incidentResponse';
import { validateWebhookUrl, type WebhookAlertConfig } from '../lib/realWorkspace';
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
  onSaveWebhookConfig?: (next: WebhookAlertConfig) => void;
}

const DISPATCH_LOG_KEY = 'cv_alert_dispatch_log_v1';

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
  'SIEM Webhook',
  'Slack #soc-alerts',
  'PagerDuty On-Call',
  'Email Security Team',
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
  onSaveWebhookConfig,
}: AlertRulesViewProps) {
  const isKm = lang === 'km';
  const [name, setName] = useState('');
  const [minSeverity, setMinSeverity] = useState<Severity>('high');
  const [category, setCategory] = useState<AlertRule['category']>('SQL Injection');
  const [keyword, setKeyword] = useState('');
  const [channel, setChannel] = useState<AlertRule['channel']>('SIEM Webhook');
  const [autoEscalate, setAutoEscalate] = useState(true);
  const [formError, setFormError] = useState('');

  const [dispatchingId, setDispatchingId] = useState<string | null>(null);
  const [copiedRuleId, setCopiedRuleId] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState('');
  const [dispatchLog, setDispatchLog] = useState<WebhookDispatchEntry[]>(() => {
    try {
      const raw = localStorage.getItem(DISPATCH_LOG_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 40) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(DISPATCH_LOG_KEY, JSON.stringify(dispatchLog.slice(0, 40)));
    } catch {
      // Ignore quota errors
    }
  }, [dispatchLog]);

  const webhookValid = webhookConfig?.url ? validateWebhookUrl(webhookConfig.url).ok : false;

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

  const evaluateAndDispatchRule = async (rule: AlertRule) => {
    const matched = threats.filter((t) => matchesAlertRule(t, rule));
    const sampleEvent = matched[0];
    setDispatchingId(rule.id);
    setStatusNote('');

    const eventRef = sampleEvent
      ? `${sampleEvent.id} · ${sampleEvent.title}`
      : isKm
        ? 'តេស្តវាយតម្លៃ (គ្មានហេតុការណ៍ត្រូវគ្នា)'
        : 'Rule Evaluation Test (0 active matches)';

    try {
      if (!webhookConfig?.url || !webhookValid) {
        const entry: WebhookDispatchEntry = {
          id: `DSP-${Date.now().toString(36).toUpperCase()}`,
          ruleId: rule.id,
          ruleName: rule.name,
          eventRef,
          severity: sampleEvent?.severity ?? rule.minSeverity,
          outcome: 'dry_run',
          httpStatus: null,
          latencyMs: null,
          detail: isKm
            ? `បានវាយតម្លៃ ${matched.length} ត្រូវគ្នា (មិនទាន់ភ្ជាប់ HTTPS Webhook URL)`
            : `Evaluated ${matched.length} matching incident(s) — configure an HTTPS webhook URL above for live delivery.`,
          dispatchedAt: new Date().toISOString(),
        };
        setDispatchLog((prev) => [entry, ...prev].slice(0, 40));
        setStatusNote(entry.detail);
        return;
      }

      const resp = await fetch('/api/alerts/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: webhookConfig.url,
          severity: (sampleEvent?.severity ?? rule.minSeverity).toUpperCase(),
          title: `[${rule.name}] ${sampleEvent ? sampleEvent.title : 'Manual Rule Dispatch Check'}`,
          category: sampleEvent?.category ?? rule.category,
          target: sampleEvent?.targetAsset ?? webhookConfig.label ?? 'CyberVerse SOC',
          summary: sampleEvent
            ? sampleEvent.summary
            : `Rule ${rule.id} evaluated cleanly against ${threats.length} queued event(s).`,
        }),
      });
      const json = (await resp.json()) as {
        ok?: boolean;
        statusCode?: number;
        latencyMs?: number;
        provider?: string;
        error?: string;
      };

      const delivered = resp.ok && Boolean(json.ok);
      const entry: WebhookDispatchEntry = {
        id: `DSP-${Date.now().toString(36).toUpperCase()}`,
        ruleId: rule.id,
        ruleName: rule.name,
        eventRef,
        severity: sampleEvent?.severity ?? rule.minSeverity,
        outcome: delivered ? 'delivered' : 'failed',
        httpStatus: json.statusCode ?? resp.status,
        latencyMs: json.latencyMs ?? null,
        detail: delivered
          ? `Delivered via ${json.provider ?? 'HTTPS'} (${matched.length} queue match(es))`
          : json.error || `HTTP ${resp.status}`,
        dispatchedAt: new Date().toISOString(),
      };
      setDispatchLog((prev) => [entry, ...prev].slice(0, 40));
      setStatusNote(
        delivered
          ? `Delivered HTTP ${entry.httpStatus} · ${entry.latencyMs ?? 0}ms`
          : `Delivery failed: ${entry.detail}`
      );
    } catch {
      const entry: WebhookDispatchEntry = {
        id: `DSP-${Date.now().toString(36).toUpperCase()}`,
        ruleId: rule.id,
        ruleName: rule.name,
        eventRef,
        severity: sampleEvent?.severity ?? rule.minSeverity,
        outcome: 'failed',
        httpStatus: null,
        latencyMs: null,
        detail: 'Network error contacting /api/alerts/webhook',
        dispatchedAt: new Date().toISOString(),
      };
      setDispatchLog((prev) => [entry, ...prev].slice(0, 40));
      setStatusNote(entry.detail);
    } finally {
      setDispatchingId(null);
    }
  };

  const handleCopySigma = async (rule: AlertRule) => {
    try {
      await navigator.clipboard.writeText(exportRuleAsSigmaYaml(rule));
      setCopiedRuleId(rule.id);
      window.setTimeout(() => setCopiedRuleId((prev) => (prev === rule.id ? null : prev)), 1600);
    } catch {
      setCopiedRuleId(null);
    }
  };

  const handleExportAllJson = () => {
    const filename = `CyberVerse-Alert-Rules-${new Date().toISOString().slice(0, 10)}.json`;
    downloadTextFile(filename, exportRulesBundleJson(rules), 'application/json');
    setStatusNote(isKm ? `បាននាំចេញ ${filename}` : `Exported ${filename}`);
  };

  return (
    <div className="space-y-6">
      {webhookConfig && onSaveWebhookConfig && (
        <WebhookAlertConfigCard
          config={webhookConfig}
          isCloudSynced={isCloudSynced}
          lang={lang}
          onSaveConfig={onSaveWebhookConfig}
        />
      )}

      {/* Honest Delivery Mode Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#090C12] px-4 py-3 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <Activity className={`h-4 w-4 ${webhookValid ? 'text-emerald-400' : 'text-amber-400'}`} />
          <span>
            {webhookValid
              ? isKm
                ? `ការផ្ញើផ្ទាល់សកម្ម៖ កំពុងបញ្ជូនទៅ Webhook URL ដែលបានផ្ទៀងផ្ទាត់ (${webhookConfig?.label || 'HTTPS'})`
                : `Live Delivery Active: matching rules dispatch to ${webhookConfig?.label || 'HTTPS Webhook'}.`
              : isKm
                ? 'ទម្រង់ Dry-Run៖ មិនទាន់បានកំណត់ HTTPS Webhook URL ទេ — ការចុច “Evaluate / Test” នឹងកត់ត្រាតែលទ្ធផលវាយតម្លៃក្នុងម៉ាស៊ីន។'
                : 'Dry-Run Mode: No HTTPS webhook URL is configured yet. Rule evaluation runs accurately in-browser without claiming external delivery.'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleExportAllJson}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0E131B] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5 text-sky-400" />
          <span>{isKm ? 'នាំចេញច្បាប់ JSON' : 'Export Rules JSON'}</span>
        </button>
      </div>

      {statusNote && (
        <p role="status" className="text-xs font-medium text-sky-300">
          {statusNote}
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Rule Builder Form */}
        <section
          aria-label={isKm ? 'បង្កើតច្បាប់ជូនដំណឹងផ្ទាល់ខ្លួន' : 'Create custom alert rule'}
          className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 xl:col-span-5"
        >
          <div className="border-b border-slate-800/80 pb-4">
            <h2 className="font-display text-base font-semibold text-slate-100">
              {isKm ? 'បង្កើតច្បាប់ជូនដំណឹងថ្មី' : 'Create Custom Alert Rule'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {isKm
                ? 'កំណត់លក្ខខណ្ឌចាប់សញ្ញាហេតុការណ៍សុវត្ថិភាព និងនាំចេញជា Sigma YAML / JSON'
                : 'Define correlation triggers mapped to SLA escalation tiers and exportable as Sigma YAML'}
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
                className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="rule-min-severity" className="block text-xs font-medium text-slate-300">
                  {isKm ? 'កម្រិតហានិភ័យអប្បបរមា' : 'Minimum Severity'}
                </label>
                <select
                  id="rule-min-severity"
                  value={minSeverity}
                  onChange={(e) => setMinSeverity(e.target.value as Severity)}
                  className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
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
                  className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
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
                placeholder="e.g. invoices, ssh, api"
                className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#090C12] px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="rule-channel" className="block text-xs font-medium text-slate-300">
                {isKm ? 'ប៉ុស្តិ៍គោលដៅ (Mapping Label)' : 'Routing Target Label'}
              </label>
              <select
                id="rule-channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value as AlertRule['channel'])}
                className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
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
                className="h-4 w-4 rounded border-slate-600 bg-[#090C12] text-sky-500 focus:ring-cyan-400"
              />
              <span>
                {isKm
                  ? 'ភ្ជាប់ស្លាក SLA Auto-Escalation (P1 15m / P2 1h)'
                  : 'Tag for SLA auto-escalation (P1 15m / P2 1h)'}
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
          className="rounded-xl border border-slate-800 bg-[#0E131B] xl:col-span-7"
        >
          <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                {isKm ? `ច្បាប់ចាប់សញ្ញាដែលបានកំណត់ (${rules.length})` : `Configured Detection Rules (${rules.length})`}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {isKm
                  ? 'ចុច Evaluate ដើម្បីផ្ទៀងផ្ទាត់ ឬផ្ញើតាម Webhook ហើយចម្លងជា Sigma YAML'
                  : 'Test evaluation against your real incident queue, dispatch via webhook, or copy as Sigma YAML'}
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
                const isBusy = dispatchingId === rule.id;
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
                        <span className="font-mono tabular-nums text-sky-300">
                          {liveMatches} {isKm ? 'ត្រូវគ្នាផ្ទាល់' : 'live queue match(es)'}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void evaluateAndDispatchRule(rule)}
                        title={webhookValid ? 'Evaluate & dispatch to HTTPS webhook' : 'Dry-run evaluate rule'}
                        className="inline-flex items-center gap-1 rounded-md border border-sky-700/60 bg-sky-950/35 px-2.5 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-900/50 disabled:opacity-50 whitespace-nowrap"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Play className="h-3.5 w-3.5" />
                        )}
                        <span>{webhookValid ? (isKm ? 'ផ្ញើ' : 'Dispatch') : isKm ? 'សាកល្បង' : 'Evaluate'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleCopySigma(rule)}
                        aria-label={`Copy Sigma YAML for ${rule.name}`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800 whitespace-nowrap"
                      >
                        {copiedRuleId === rule.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            <span className="text-emerald-300">YAML</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <FileCode2 className="h-3.5 w-3.5" />
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleRule(rule.id)}
                        aria-label={`${rule.enabled ? 'Disable' : 'Enable'} rule ${rule.name}`}
                        className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          rule.enabled
                            ? 'border-emerald-700/60 bg-emerald-950/35 text-emerald-300 hover:bg-emerald-950/60'
                            : 'border-slate-700 bg-slate-800/70 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {rule.enabled ? (isKm ? 'បើក' : 'On') : isKm ? 'បិទ' : 'Off'}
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

      {/* SLA Escalation Matrix + Real Delivery History */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 xl:col-span-5">
          <div className="flex items-center gap-2 border-b border-slate-800/80 pb-3">
            <Clock className="h-4 w-4 text-sky-400" />
            <h2 className="font-display text-sm font-semibold text-slate-100">
              {isKm ? 'គោលនយោបាយឆ្លើយតប SLA' : 'SOC SLA Escalation Matrix'}
            </h2>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-2">Tier</th>
                  <th className="py-2 pr-2">Ack</th>
                  <th className="py-2 pr-2">Contain</th>
                  <th className="py-2">Escalation Path</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {SLA_ESCALATION_MATRIX.map((tier) => (
                  <tr key={tier.priority}>
                    <td className="py-2.5 pr-2 font-mono font-semibold text-slate-100">
                      {tier.priority}
                    </td>
                    <td className="py-2.5 pr-2 font-mono text-sky-300">{tier.acknowledgeWithin}</td>
                    <td className="py-2.5 pr-2 font-mono text-slate-300">{tier.containWithin}</td>
                    <td className="py-2.5 text-slate-400">{tier.escalationPath}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 xl:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <h2 className="font-display text-sm font-semibold text-slate-100">
              {isKm ? `ប្រវត្តិវាយតម្លៃ & ផ្ញើ Webhook (${dispatchLog.length})` : `Evaluation & Delivery Log (${dispatchLog.length})`}
            </h2>
            {dispatchLog.length > 0 && (
              <button
                type="button"
                onClick={() => setDispatchLog([])}
                className="text-xs text-slate-400 hover:text-red-300"
              >
                {isKm ? 'សម្អាត' : 'Clear Log'}
              </button>
            )}
          </div>
          {dispatchLog.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              {isKm
                ? 'មិនទាន់មានប្រវត្តិផ្ញើទេ។ ចុច Evaluate ឬ Dispatch លើច្បាប់ណាមួយខាងលើ។'
                : 'No rule evaluations logged yet. Click Evaluate or Dispatch on any rule above.'}
            </p>
          ) : (
            <div className="mt-2 max-h-60 divide-y divide-slate-800/70 overflow-y-auto text-xs">
              {dispatchLog.map((entry) => (
                <div key={entry.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-mono text-[10px] font-semibold uppercase ${
                          entry.outcome === 'delivered'
                            ? 'text-emerald-400'
                            : entry.outcome === 'failed'
                              ? 'text-red-400'
                              : 'text-amber-300'
                        }`}
                      >
                        {entry.outcome.replace('_', ' ')}
                        {entry.httpStatus ? ` ${entry.httpStatus}` : ''}
                      </span>
                      <span className="font-semibold text-slate-100">{entry.ruleName}</span>
                      {entry.latencyMs !== null && (
                        <span className="font-mono text-[10px] text-slate-500">{entry.latencyMs}ms</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">{entry.detail}</p>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-slate-500">
                    {new Date(entry.dispatchedAt).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
