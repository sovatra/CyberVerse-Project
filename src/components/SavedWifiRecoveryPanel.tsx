import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clipboard,
  Download,
  Lock,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import { downloadTextFile } from '../lib/incidentResponse';
import {
  buildSavedWifiCsv,
  parseSavedWifiOutput,
  SAMPLE_SAVED_WIFI_OUTPUT,
  WIFI_RECOVERY_GUIDES,
  type SavedWifiEntry,
  type WifiOsTarget,
} from '../lib/wifiRecovery';
import type { Language } from '../lib/types';

interface SavedWifiRecoveryPanelProps {
  lang: Language;
}

export function SavedWifiRecoveryPanel({ lang }: SavedWifiRecoveryPanelProps) {
  const km = lang === 'km';
  const [selectedOs, setSelectedOs] = useState<WifiOsTarget>('windows');
  const [rawInput, setRawInput] = useState('');
  const [entries, setEntries] = useState<SavedWifiEntry[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const activeGuide =
    WIFI_RECOVERY_GUIDES.find((g) => g.os === selectedOs) ?? WIFI_RECOVERY_GUIDES[0];

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleParse = () => {
    setEntries(parseSavedWifiOutput(rawInput));
  };

  const handleLoadSample = () => {
    setRawInput(SAMPLE_SAVED_WIFI_OUTPUT);
    setEntries(parseSavedWifiOutput(SAMPLE_SAVED_WIFI_OUTPUT));
  };

  const handleExportCsv = () => {
    if (entries.length === 0) return;
    const csv = buildSavedWifiCsv(entries, true);
    downloadTextFile(
      `CyberVerse-WiFi-Encryption-Audit-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
  };

  return (
    <div className="space-y-5">
      {/* Ethical Defensive Notice */}
      <section className="rounded-xl border border-emerald-700/40 bg-emerald-950/30 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-semibold text-slate-100">
              {km
                ? 'សវនកម្មប្រភេទ Encryption & សុវត្ថិភាពបណ្តាញ Wi-Fi (Read-Only)'
                : 'Wi-Fi Encryption & Network Hygiene Audit (Read-Only)'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {km
                ? 'ដើម្បីគោរពក្រមសីលធម៌ និងឯកជនភាព ឧបករណ៍នេះមិនទាញយក ឬបង្ហាញពាក្យសម្ងាត់ Wi-Fi ជាអក្សរធម្មតា (Plaintext) ឡើយ។ វាជួយពិនិត្យតែកម្រិតការពារ WPA3 / WPA2 / TKIP / WEP / Open ដើម្បីរកបណ្តាញខ្សោយ និងណែនាំការការពារ Router របស់អ្នក។'
                : 'For security and ethics, CyberVerse never extracts or displays plaintext Wi-Fi passwords. This module audits encryption posture only (WPA3, WPA2-AES, deprecated TKIP/WEP, or Open networks) so you can harden your own devices and routers safely.'}
            </p>
          </div>
        </div>
      </section>

      {/* Safe Read-Only OS Guides */}
      <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Select OS for Wi-Fi posture guide">
          {WIFI_RECOVERY_GUIDES.map((guide) => (
            <button
              key={guide.os}
              type="button"
              role="tab"
              aria-selected={selectedOs === guide.os}
              onClick={() => setSelectedOs(guide.os)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                selectedOs === guide.os
                  ? 'bg-[#172130] text-slate-50 ring-1 ring-inset ring-cyan-400/40'
                  : 'border border-slate-800 bg-[#090C12] text-slate-400 hover:text-slate-100'
              }`}
            >
              {km ? guide.labelKm : guide.label}
            </button>
          ))}
        </div>

        <ol className="mt-4 space-y-1.5 text-xs text-slate-300">
          {(km ? activeGuide.stepsKm : activeGuide.stepsEn).map((step, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="font-mono text-cyan-400">{idx + 1}.</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        {activeGuide.commands.length > 0 && (
          <div className="mt-4 space-y-2.5 border-t border-slate-800/80 pt-4">
            {activeGuide.commands.map((cmd, i) => {
              const key = `${activeGuide.os}-${i}`;
              return (
                <div
                  key={key}
                  className="flex flex-col gap-2 rounded-lg border border-slate-800 bg-[#090C12] p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-slate-300">
                      {km ? cmd.titleKm : cmd.titleEn}
                    </p>
                    <code className="mt-1 block overflow-x-auto font-mono text-[11px] text-cyan-400">
                      {cmd.command}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy(key, cmd.command)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0E131B] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                  >
                    {copiedKey === key ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span>{km ? 'បានចម្លង' : 'Copied'}</span>
                      </>
                    ) : (
                      <>
                        <Clipboard className="h-3.5 w-3.5" />
                        <span>{km ? 'ចម្លង' : 'Copy'}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Local Encryption Posture Parser */}
      <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-100">
              <Wifi className="h-4 w-4 text-cyan-400" />
              <span>
                {km
                  ? 'វិភាគកម្រិតការពារ Encryption របស់ Wi-Fi (គ្មានទាញយកពាក្យសម្ងាត់)'
                  : 'Local Wi-Fi Encryption Posture Auditor'}
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              {km
                ? 'គាំទ្រ Windows netsh interfaces/profiles និង Linux nmcli list — ទិន្នន័យសម្ងាត់ត្រូវបានលុបចោលដោយស្វ័យប្រវត្តិ។'
                : 'Accepts read-only netsh profiles/interfaces or nmcli security lists. Any secret fields are automatically discarded.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadSample}
            className="shrink-0 rounded-lg border border-slate-700 bg-[#090C12] px-3 py-1.5 text-xs font-medium text-cyan-400 hover:bg-slate-800 whitespace-nowrap"
          >
            {km ? 'សាកល្បងទិន្នន័យគំរូ' : 'Load Sample Posture'}
          </button>
        </div>

        <textarea
          rows={5}
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          placeholder={
            km
              ? 'Paste លទ្ធផល netsh wlan show profiles ឬ nmcli -f IN-USE,SSID,SECURITY,SIGNAL dev wifi list ...'
              : 'Paste read-only netsh wlan show profiles or nmcli security list output...'
          }
          className="mt-3 w-full rounded-lg border border-slate-700 bg-[#090C12] p-3 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              {km
                ? 'ដំណើរការក្នុងម៉ាស៊ីន 100% — មិនរក្សាទុក ឬផ្ញើពាក្យសម្ងាត់ឡើយ'
                : '100% local in-browser audit — credentials are redacted and never uploaded'}
            </span>
          </span>
          <button
            type="button"
            disabled={!rawInput.trim()}
            onClick={handleParse}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{km ? 'វិភាគ Encryption' : 'Audit Encryption'}</span>
          </button>
        </div>

        {entries.length > 0 && (
          <div className="mt-5 space-y-3 border-t border-slate-800/80 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium text-slate-200">
                {entries.length} {km ? 'បណ្តាញត្រូវបានវិភាគ' : 'network(s) audited (secrets redacted)'}
              </p>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{km ? 'នាំចេញ CSV' : 'Export Redacted CSV'}</span>
              </button>
            </div>

            <div className="divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-[#090C12]">
              {entries.map((entry) => (
                <div key={entry.id} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-semibold text-slate-100">
                        {entry.ssid}
                      </span>
                      <span className="font-mono text-[11px] text-cyan-400">
                        {entry.security}
                      </span>
                    </div>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        entry.strengthScore >= 75
                          ? 'text-emerald-400'
                          : entry.strengthScore >= 40
                            ? 'text-amber-400'
                            : 'text-red-400'
                      }`}
                    >
                      {entry.strengthLabel} ({entry.strengthScore}/100)
                    </span>
                  </div>
                  {entry.warning && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-amber-400">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{entry.warning}</span>
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
