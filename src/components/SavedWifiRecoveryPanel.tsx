import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clipboard,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  QrCode,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import { downloadTextFile } from '../lib/incidentResponse';
import {
  buildSavedWifiCsv,
  buildWifiQrPayload,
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
  const [selectedOs, setSelectedOs] = useState<WifiOsTarget>('windows');
  const [ownerConsent, setOwnerConsent] = useState(false);
  const [rawInput, setRawInput] = useState('');
  const [entries, setEntries] = useState<SavedWifiEntry[]>([]);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [maskOnExport, setMaskOnExport] = useState(true);
  const [qrPreviewId, setQrPreviewId] = useState<string | null>(null);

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

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleParse = () => {
    if (!ownerConsent) return;
    setEntries(parseSavedWifiOutput(rawInput));
  };

  const handleLoadSample = () => {
    setOwnerConsent(true);
    setRawInput(SAMPLE_SAVED_WIFI_OUTPUT);
    setEntries(parseSavedWifiOutput(SAMPLE_SAVED_WIFI_OUTPUT));
  };

  const handleExportCsv = () => {
    if (entries.length === 0) return;
    const csv = buildSavedWifiCsv(entries, maskOnExport);
    downloadTextFile(
      `CyberVerse-Saved-WiFi-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
  };

  return (
    <div className="space-y-5">
      {/* Honest Browser Privacy Notice + Owner Consent */}
      <section className="rounded-lg border border-sky-700/40 bg-sky-950/20 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Wifi className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-semibold text-slate-100">
              {lang === 'km'
                ? 'ពិនិត្យ និងទាញយកពាក្យសម្ងាត់ Wi-Fi ដែលធ្លាប់ភ្ជាប់ពីមុន'
                : 'Saved Wi-Fi Password Recovery & Security Viewer'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {lang === 'km'
                ? 'ដើម្បីសុវត្ថិភាព Browser មិនអាចលួចអាន Keychain Wi-Fi ផ្ទាល់ពីម៉ាស៊ីនបានទេ។ សូមរត់ពាក្យបញ្ជាផ្លូវការខាងក្រោមលើឧបករណ៍របស់អ្នក ហើយ Paste លទ្ធផលមកវិភាគ 100% ក្នុង Browser (គ្មានទិន្នន័យផ្ញើទៅ Server ឡើយ)។'
                : 'For security, web browsers cannot read your operating system Wi-Fi keychain silently. Run the official command on your own device below, then paste the output here to inspect SSIDs, reveal/copy passwords, and audit encryption strength 100% locally in your browser.'}
            </p>
            <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-100">
              <input
                type="checkbox"
                checked={ownerConsent}
                onChange={(e) => setOwnerConsent(e.target.checked)}
                className="h-4 w-4 rounded border-slate-600 bg-[#0B1120] accent-sky-500"
              />
              <span>
                {lang === 'km'
                  ? 'ខ្ញុំជាម្ចាស់ ឬមានការអនុញ្ញាតដើម្បីពិនិត្យពាក្យសម្ងាត់ Wi-Fi លើឧបករណ៍នេះ'
                  : 'I confirm I own or am authorized to recover saved Wi-Fi credentials on this device'}
              </span>
            </label>
          </div>
        </div>
      </section>

      {/* OS Recovery Guide & Commands */}
      <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-5">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Select OS for Wi-Fi recovery">
          {WIFI_RECOVERY_GUIDES.map((guide) => (
            <button
              key={guide.os}
              type="button"
              role="tab"
              aria-selected={selectedOs === guide.os}
              onClick={() => setSelectedOs(guide.os)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                selectedOs === guide.os
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'bg-[#0B1120] text-slate-400 hover:bg-slate-800 hover:text-slate-100'
              }`}
            >
              {lang === 'km' ? guide.labelKm : guide.label}
            </button>
          ))}
        </div>

        <ol className="mt-4 space-y-1.5 text-xs text-slate-300">
          {(lang === 'km' ? activeGuide.stepsKm : activeGuide.stepsEn).map((step, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="font-mono text-sky-400">{idx + 1}.</span>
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
                  className="flex flex-col gap-2 rounded-md border border-slate-800 bg-[#0B1120] p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-slate-300">
                      {lang === 'km' ? cmd.titleKm : cmd.titleEn}
                    </p>
                    <code className="mt-1 block overflow-x-auto font-mono text-[11px] text-sky-300">
                      {cmd.command}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy(key, cmd.command)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                  >
                    {copiedKey === key ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Clipboard className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Local Output Parser */}
      <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-100">
              {lang === 'km'
                ? 'ប្រអប់វិភាគលទ្ធផល Wi-Fi (Windows / macOS / Linux / QR)'
                : 'Local Saved Wi-Fi Output Parser'}
            </h3>
            <p className="text-xs text-slate-400">
              Supports Windows <code className="font-mono">netsh</code>, Linux{' '}
              <code className="font-mono">nmcli</code>, macOS Keychain lines, and{' '}
              <code className="font-mono">WIFI:T:WPA;...;;</code> QR text.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadSample}
            className="shrink-0 rounded-md border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-xs font-medium text-sky-400 hover:bg-slate-800 whitespace-nowrap"
          >
            {lang === 'km' ? 'សាកល្បងទិន្នន័យគំរូ' : 'Load Sample Output'}
          </button>
        </div>

        <textarea
          rows={6}
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          placeholder='Paste netsh wlan show profile key=clear output, nmcli output, or WIFI:T:WPA;S:Name;P:Pass;; ...'
          className="mt-3 w-full rounded-md border border-slate-700 bg-[#0B1120] p-3 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              {lang === 'km'
                ? 'ដំណើរការក្នុងម៉ាស៊ីន 100% — មិនរក្សាទុកក្នុង Cloud ទេ'
                : 'Processed locally in memory — never uploaded or synced to Cloud'}
            </span>
          </span>
          <button
            type="button"
            disabled={!ownerConsent || !rawInput.trim()}
            onClick={handleParse}
            className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>{lang === 'km' ? 'ស្វែងរក & វិភាគ' : 'Extract & Audit Wi-Fi'}</span>
          </button>
        </div>

        {entries.length > 0 && (
          <div className="mt-5 space-y-3 border-t border-slate-800/80 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium text-slate-200">
                {entries.length} {lang === 'km' ? 'បណ្តាញ Wi-Fi ត្រូវបានរកឃើញ' : 'saved network(s) recovered'}
              </p>
              <div className="flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-400">
                  <input
                    type="checkbox"
                    checked={maskOnExport}
                    onChange={(e) => setMaskOnExport(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-600 accent-sky-500"
                  />
                  <span>Mask passwords in CSV</span>
                </label>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-[#0B1120]">
              {entries.map((entry) => {
                const revealed = revealedIds.includes(entry.id);
                const qrString = buildWifiQrPayload(entry.ssid, entry.security, entry.password);
                const showQr = qrPreviewId === entry.id;
                return (
                  <div key={entry.id} className="p-4">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-semibold text-slate-100">
                            {entry.ssid}
                          </span>
                          <span className="font-mono text-[11px] text-sky-400">
                            {entry.security}
                          </span>
                          <span
                            className={`text-[11px] font-medium ${
                              entry.strengthScore >= 75
                                ? 'text-emerald-400'
                                : entry.strengthScore >= 45
                                  ? 'text-amber-400'
                                  : 'text-red-400'
                            }`}
                          >
                            {entry.strengthLabel}
                          </span>
                        </div>

                        <div className="mt-1.5 flex items-center gap-2">
                          <code className="rounded border border-slate-800 bg-[#111827] px-2.5 py-1 font-mono text-xs text-slate-100">
                            {entry.password
                              ? revealed
                                ? entry.password
                                : '•'.repeat(Math.min(18, Math.max(8, entry.password.length)))
                              : '(no password)'}
                          </code>
                        </div>

                        {entry.warning && (
                          <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-amber-400">
                            <AlertTriangle className="h-3 w-3 shrink-0" />
                            <span>{entry.warning}</span>
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {entry.password && (
                          <>
                            <button
                              type="button"
                              onClick={() => toggleReveal(entry.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
                            >
                              {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                              <span>{revealed ? 'Hide' : 'Show'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleCopy(`pw-${entry.id}`, entry.password)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
                            >
                              {copiedKey === `pw-${entry.id}` ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Clipboard className="h-3.5 w-3.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setQrPreviewId(showQr ? null : entry.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs text-sky-300 hover:bg-slate-800"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          <span>QR String</span>
                        </button>
                      </div>
                    </div>

                    {showQr && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded border border-slate-800 bg-[#111827] px-3 py-2 text-xs">
                        <code className="break-all font-mono text-[11px] text-sky-300">
                          {qrString}
                        </code>
                        <button
                          type="button"
                          onClick={() => void handleCopy(`qr-${entry.id}`, qrString)}
                          className="shrink-0 text-[11px] font-medium text-sky-400 hover:text-sky-300"
                        >
                          {copiedKey === `qr-${entry.id}` ? 'Copied!' : 'Copy QR Payload'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
