import React, { useState } from 'react';
import { CheckCircle2, Send, Webhook, AlertTriangle } from 'lucide-react';
import { validateWebhookUrl, type WebhookAlertConfig } from '../lib/realWorkspace';
import type { Language } from '../lib/types';

interface WebhookAlertConfigCardProps {
  config: WebhookAlertConfig;
  isCloudSynced: boolean;
  isGuest: boolean;
  lang: Language;
  onSaveConfig: (next: WebhookAlertConfig) => void;
  onRequireLogin: (reason: string) => void;
}

export function WebhookAlertConfigCard({
  config,
  isCloudSynced,
  isGuest,
  lang,
  onSaveConfig,
  onRequireLogin,
}: WebhookAlertConfigCardProps) {
  const isKm = lang === 'km';
  const [url, setUrl] = useState(config.url);
  const [label, setLabel] = useState(config.label);
  const [minSeverity, setMinSeverity] = useState<'critical' | 'high'>(config.minSeverity);
  const [enabled, setEnabled] = useState(config.enabled);
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest) {
      onRequireLogin(
        isKm
          ? 'សូមចូលប្រើដើម្បីរក្សាទុកការកំណត់ Webhook'
          : 'Sign in to save outbound HTTPS webhook alert settings.'
      );
      return;
    }
    if (url.trim()) {
      const check = validateWebhookUrl(url);
      if (!check.ok) {
        setStatusMsg({ kind: 'err', text: check.error });
        return;
      }
      onSaveConfig({
        ...config,
        url: check.url,
        label: label.trim() || 'SOC Critical Alerts',
        minSeverity,
        enabled,
      });
      setStatusMsg({
        kind: 'ok',
        text: isKm
          ? `បានរក្សាទុក (${check.provider.toUpperCase()}) ជោគជ័យ`
          : `Saved ${check.provider.toUpperCase()} webhook settings.`,
      });
    } else {
      onSaveConfig({
        ...config,
        url: '',
        label: label.trim() || 'SOC Critical Alerts',
        minSeverity,
        enabled: false,
      });
      setEnabled(false);
      setStatusMsg({
        kind: 'ok',
        text: isKm ? 'បានបិទ និងសម្អាត Webhook URL' : 'Webhook disabled and cleared.',
      });
    }
  };

  const handleSendTest = async () => {
    setStatusMsg(null);
    const check = validateWebhookUrl(url);
    if (!check.ok) {
      setStatusMsg({ kind: 'err', text: check.error });
      return;
    }
    setTesting(true);
    try {
      const resp = await fetch('/api/alerts/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: check.url,
          severity: 'HIGH',
          title: 'CyberVerse Test Webhook Alert',
          category: 'Configuration Check',
          target: label.trim() || 'CyberVerse Workspace',
          summary: 'Connectivity verified. Critical security alerts will route to this HTTPS webhook.',
        }),
      });
      const data = (await resp.json()) as { ok?: boolean; provider?: string; statusCode?: number; latencyMs?: number; error?: string };
      if (!resp.ok || !data.ok) {
        setStatusMsg({
          kind: 'err',
          text: data.error || (isKm ? 'មិនអាចផ្ញើសាកល្បងបានទេ' : 'Webhook test failed.'),
        });
        return;
      }
      const note = `HTTP ${data.statusCode} · ${data.latencyMs}ms (${data.provider})`;
      setStatusMsg({
        kind: 'ok',
        text: isKm ? `ផ្ញើសាកល្បងជោគជ័យ: ${note}` : `Test alert delivered: ${note}`,
      });
      onSaveConfig({
        ...config,
        url: check.url,
        label: label.trim() || 'SOC Critical Alerts',
        minSeverity,
        enabled,
        lastDispatchedAt: new Date().toISOString(),
        lastStatus: note,
      });
    } catch {
      setStatusMsg({
        kind: 'err',
        text: isKm ? 'មានបញ្ហាក្នុងការភ្ជាប់ទៅ Server' : 'Unable to reach server webhook dispatcher.',
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <section
      aria-label={isKm ? 'ការជូនដំណឹង Webhook ផ្ទាល់' : 'Outbound HTTPS Webhook Alerts'}
      className="rounded-lg border border-slate-800/90 bg-[#111827] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800/80 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Webhook className="h-4 w-4 text-sky-400 shrink-0" />
            <h2 className="font-display text-base font-semibold text-slate-100">
              {isKm ? 'ផ្ញើការជូនដំណឹងទៅ Webhook (Slack / Discord / HTTPS)' : 'Custom HTTPS Webhook Alerts (Slack / Discord / JSON)'}
            </h2>
            <span
              className={`font-mono text-[10px] font-semibold uppercase ${
                isCloudSynced ? 'text-emerald-400' : 'text-slate-400'
              }`}
            >
              {isCloudSynced ? 'CLOUD SYNCED' : 'LOCAL'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {isKm
              ? 'ផ្ញើសារស្វ័យប្រវត្តិពេលមានហេតុការណ៍កម្រិត Critical/High (គាំទ្រតែ HTTPS សាធារណៈ និងរាំងខ្ទប់ IP ឯកជន)'
              : 'Auto-dispatch real critical/high findings via public HTTPS only (private/loopback IPs and redirects are blocked).'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="mt-4 space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <label htmlFor="cv-webhook-url" className="block text-xs font-medium text-slate-300">
              {isKm ? 'HTTPS Webhook URL' : 'HTTPS Webhook URL'}
            </label>
            <input
              id="cv-webhook-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://hooks.slack.com/services/... or https://discord.com/api/webhooks/..."
              className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="cv-webhook-sev" className="block text-xs font-medium text-slate-300">
              {isKm ? 'កម្រិតអប្បបរមា' : 'Minimum Severity'}
            </label>
            <select
              id="cv-webhook-sev"
              value={minSeverity}
              onChange={(e) => setMinSeverity(e.target.value === 'high' ? 'high' : 'critical')}
              className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
            >
              <option value="critical">{isKm ? 'Critical តែប៉ុណ្ណោះ' : 'Critical Only'}</option>
              <option value="high">{isKm ? 'High & Critical' : 'High & Critical'}</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-slate-600 bg-[#0B1120] text-sky-500"
              />
              <span>{isKm ? 'បើកផ្ញើស្វ័យប្រវត្តិពេលមានហេតុការណ៍ថ្មី' : 'Auto-dispatch on new matching alerts'}</span>
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              aria-label={isKm ? 'ឈ្មោះ Channel' : 'Channel label'}
              placeholder="SOC Critical Alerts"
              className="w-44 rounded-md border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={testing || !url.trim()}
              onClick={handleSendTest}
              className="inline-flex items-center gap-1.5 rounded-md border border-sky-700/60 bg-sky-950/40 px-3 py-2 text-xs font-medium text-sky-200 transition-colors hover:bg-sky-900/50 disabled:opacity-40 whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{testing ? (isKm ? 'កំពុងផ្ញើ...' : 'Sending…') : isKm ? 'ផ្ញើសាកល្បង' : 'Send Test Alert'}</span>
            </button>
            <button
              type="submit"
              className="rounded-md bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
            >
              {isKm ? 'រក្សាទុក' : 'Save Webhook'}
            </button>
          </div>
        </div>

        {statusMsg && (
          <p
            role={statusMsg.kind === 'err' ? 'alert' : 'status'}
            className={`inline-flex items-center gap-1.5 text-xs ${
              statusMsg.kind === 'ok' ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {statusMsg.kind === 'ok' ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </p>
        )}
      </form>
    </section>
  );
}
