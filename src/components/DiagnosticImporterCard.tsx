import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileJson,
  HardDrive,
  Laptop,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DIAGNOSTIC_SCRIPTS,
  parseDiagnosticReportJson,
  SAMPLE_DIAGNOSTIC_REPORT,
  type DiagnosticOs,
  type ImportedDiagnosticReport,
} from '../lib/diagnosticBundle';
import type { Language } from '../lib/types';

export function DiagnosticImporterCard({ lang }: { lang: Language }) {
  const isKm = lang === 'km';
  const [os, setOs] = useState<DiagnosticOs>('windows');
  const [copied, setCopied] = useState(false);
  const [report, setReport] = useState<ImportedDiagnosticReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeScript = DIAGNOSTIC_SCRIPTS[os];

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(activeScript.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  const handleDownloadScript = () => {
    const blob = new Blob([activeScript.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeScript.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    const text = await file.text();
    const res = parseDiagnosticReportJson(text);
    if (!res.ok) {
      setError(res.error);
      setReport(null);
      return;
    }
    setReport(res.report);
  };

  return (
    <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h3 className="flex items-center gap-2 font-display text-base font-semibold text-slate-100">
            <FileJson className="h-4 w-4 text-cyan-400" />
            <span>
              {isKm
                ? 'ស្ពានពិនិត្យម៉ាស៊ីនពិត (Script → Import JSON)'
                : 'Real OS Diagnostics Bridge (Generate Script → Import JSON)'}
            </span>
          </h3>
          <p className="mt-1 max-w-2xl text-xs text-slate-400">
            {isKm
              ? 'រត់ Script Read-Only លើ Windows, Linux ឬ macOS រួច Upload ឯកសារ cyberverse-report.json មកវិភាគក្នុង Browser (គ្មានពាក្យសម្ងាត់ ឬឯកសារផ្ទាល់ខ្លួនឡើយ)។'
              : 'Run our read-only script on Windows, Linux, or macOS, then import cyberverse-report.json back here to inspect real specs, firewall, RAM hogs, and listening ports.'}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-800 bg-[#090C12] p-0.5 shrink-0">
          {([
            { id: 'windows', label: 'Win PS' },
            { id: 'linux', label: 'Linux Bash' },
            { id: 'macos', label: 'macOS Zsh' },
          ] as const).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setOs(item.id)}
              aria-pressed={os === item.id}
              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                os === item.id
                  ? 'bg-cyan-500/20 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Script Preview & Actions */}
      <div className="mt-4 rounded-xl border border-slate-800 bg-[#090C12] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
          <span className="font-mono text-[11px] text-slate-400">
            {activeScript.fileName} · {isKm ? activeScript.runHintKm : activeScript.runHintEn}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyScript()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/80 px-2.5 py-1.5 text-[11px] font-medium text-slate-100 hover:border-cyan-400/50 hover:text-cyan-300 whitespace-nowrap"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? (isKm ? 'បានចម្លង' : 'Copied') : isKm ? 'ចម្លង Script' : 'Copy Script'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadScript}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-2.5 py-1.5 text-[11px] font-semibold text-slate-950 hover:bg-cyan-300 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isKm ? 'ទាញយក Script' : 'Download'}</span>
            </button>
          </div>
        </div>
        <pre className="max-h-40 overflow-auto whitespace-pre rounded-lg border border-slate-800/80 bg-[#06080D] p-3 font-mono text-[11px] text-cyan-300">
          {activeScript.code}
        </pre>
      </div>

      {/* Import Controls */}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-cyan-400/40 bg-cyan-500/5 px-4 py-3 text-xs font-medium text-slate-100 transition-colors hover:bg-cyan-500/10">
          <Upload className="h-4 w-4 text-cyan-400 shrink-0" />
          <span>
            {isKm ? 'Import ឯកសារ cyberverse-report.json' : 'Import cyberverse-report.json'}
          </span>
          <input
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={(e) => void handleImportFile(e.target.files?.[0])}
          />
        </label>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setReport(SAMPLE_DIAGNOSTIC_REPORT);
          }}
          className="rounded-xl border border-slate-700 bg-[#090C12] hover:bg-slate-800 px-3.5 py-2.5 text-xs font-medium text-slate-200 whitespace-nowrap"
        >
          {isKm ? 'សាកល្បង Sample Preview' : 'Load Sample Preview'}
        </button>
        {report && (
          <button
            type="button"
            onClick={() => setReport(null)}
            aria-label={isKm ? 'សម្អាតរបាយការណ៍' : 'Clear imported report'}
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-700 bg-[#090C12] hover:bg-slate-800 px-3 py-2.5 text-xs text-slate-300 hover:text-red-400 whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{isKm ? 'សម្អាត' : 'Clear'}</span>
          </button>
        )}
      </div>

      {error && <p className="mt-3 text-xs text-red-400">{error}</p>}

      {report && (
        <div className="mt-5 space-y-4 border-t border-slate-700/40 pt-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-[#090C12] p-3">
              <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Laptop className="h-3.5 w-3.5 text-cyan-400" />
                <span>{isKm ? 'ម៉ាស៊ីន / OS' : 'Host & OS'}</span>
              </p>
              <p className="mt-1 truncate text-xs font-semibold text-slate-100">{report.hostname}</p>
              <p className="truncate text-[11px] text-slate-400">{report.osName}</p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#090C12] p-3">
              <p className="text-[11px] text-slate-400">CPU / RAM</p>
              <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-slate-100">
                {report.cpuCount} Threads · {report.ramTotalGb} GB
              </p>
              <p className="font-mono text-[11px] text-slate-400">
                {isKm ? 'ទំនេរ' : 'Free'}: {report.ramFreeGb} GB
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#090C12] p-3">
              <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <HardDrive className="h-3.5 w-3.5 text-cyan-400" />
                <span>{isKm ? 'ទំហំ Disk ទំនេរ' : 'Disk Free'}</span>
              </p>
              <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-slate-100">
                {report.diskFreeGb} GB
              </p>
              <p className="font-mono text-[11px] text-slate-400">
                {report.architecture} · {report.uptimeHours}h
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#090C12] p-3">
              <p className="text-[11px] text-slate-400">Firewall</p>
              <p
                className={`mt-1 flex items-center gap-1.5 text-xs font-semibold ${
                  report.firewallEnabled === true
                    ? 'text-emerald-400'
                    : report.firewallEnabled === false
                      ? 'text-red-400'
                      : 'text-slate-300'
                }`}
              >
                {report.firewallEnabled === true ? (
                  <ShieldCheck className="h-3.5 w-3.5" />
                ) : (
                  <ShieldOff className="h-3.5 w-3.5" />
                )}
                <span>
                  {report.firewallEnabled === true
                    ? isKm
                      ? 'បើកដំណើរការ'
                      : 'Enabled'
                    : report.firewallEnabled === false
                      ? isKm
                        ? 'បានបិទ!'
                        : 'Disabled!'
                      : isKm
                        ? 'មិនអាចពិនិត្យ'
                        : 'Unknown'}
                </span>
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {isKm ? 'អ្នកប្រើ' : 'User'}: {report.user}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-[#090C12] p-3.5">
              <h4 className="text-xs font-semibold text-slate-100">
                {isKm ? 'កម្មវិធីស៊ី RAM ខ្ពស់' : 'Top Memory Processes'}
              </h4>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-700/40 text-slate-400">
                    <tr>
                      <th className="py-1.5 pr-2 font-medium whitespace-nowrap">Process</th>
                      <th className="py-1.5 pr-2 font-medium whitespace-nowrap">PID</th>
                      <th className="py-1.5 font-medium whitespace-nowrap">RAM (MB)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40">
                    {report.topProcesses.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-2 text-slate-400">
                          {isKm ? 'គ្មានទិន្នន័យ' : 'No processes listed'}
                        </td>
                      </tr>
                    ) : (
                      report.topProcesses.map((proc) => (
                        <tr key={`${proc.pid}-${proc.name}`}>
                          <td className="py-1.5 pr-2 font-mono text-slate-200">{proc.name}</td>
                          <td className="py-1.5 pr-2 font-mono tabular-nums text-slate-400">{proc.pid}</td>
                          <td className="py-1.5 font-mono tabular-nums text-cyan-400">{proc.memoryMb}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#090C12] p-3.5">
              <h4 className="text-xs font-semibold text-slate-100">
                {isKm ? 'ច្រក TCP កំពុងបើក (Listening Ports)' : 'Listening TCP Ports'}
              </h4>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-700/40 text-slate-400">
                    <tr>
                      <th className="py-1.5 pr-2 font-medium whitespace-nowrap">Port</th>
                      <th className="py-1.5 pr-2 font-medium whitespace-nowrap">Proto</th>
                      <th className="py-1.5 font-medium whitespace-nowrap">Process</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40">
                    {report.openPorts.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-2 text-slate-400">
                          {isKm ? 'គ្មានច្រកបើក' : 'No listening ports listed'}
                        </td>
                      </tr>
                    ) : (
                      report.openPorts.map((p, idx) => (
                        <tr key={`${p.port}-${idx}`}>
                          <td className="py-1.5 pr-2 font-mono font-semibold tabular-nums text-amber-400">{p.port}</td>
                          <td className="py-1.5 pr-2 font-mono text-slate-400">{p.proto}</td>
                          <td className="py-1.5 font-mono text-slate-200">{p.process}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {report.wifiProfiles.length > 0 && (
            <p className="text-xs text-slate-400">
              {isKm ? 'ឈ្មោះ Wi-Fi Profiles (គ្មានពាក្យសម្ងាត់)' : 'Saved Wi-Fi Profiles (names only)'}:{' '}
              <span className="font-mono text-slate-200">{report.wifiProfiles.join(', ')}</span>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
