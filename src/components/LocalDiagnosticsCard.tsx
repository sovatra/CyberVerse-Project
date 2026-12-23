import { useState } from 'react';
import { Loader2, Lock, ServerCog, ShieldCheck } from 'lucide-react';
import type { LocalListeningPort } from '../lib/liveToolsParsers';
import type { Language } from '../lib/types';

interface LocalDiagnosticsResult {
  localOnly: boolean;
  platform: string;
  hostname: string;
  firewallStatus: string;
  dnsServers: string[];
  listeningPorts: LocalListeningPort[];
  checkedAt: string;
}

interface LocalDiagnosticsCardProps {
  lang?: Language;
}

export function LocalDiagnosticsCard({ lang = 'en' }: LocalDiagnosticsCardProps) {
  const km = lang === 'km';
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [localOnlyBlocked, setLocalOnlyBlocked] = useState(false);
  const [data, setData] = useState<LocalDiagnosticsResult | null>(null);

  const handleRun = async () => {
    if (!consent) return;
    setLoading(true);
    setError('');
    setLocalOnlyBlocked(false);
    try {
      const res = await fetch('/api/local/diagnostics', { cache: 'no-store' });
      const json = (await res.json()) as LocalDiagnosticsResult & { error?: string };
      if (!res.ok) {
        if (json.localOnly) setLocalOnlyBlocked(true);
        setError(json.error || `Diagnostic failed (HTTP ${res.status}).`);
        return;
      }
      setData(json);
    } catch {
      setError(km ? 'មិនអាចភ្ជាប់ទៅ Local Diagnostics API បានទេ។' : 'Unable to reach /api/local/diagnostics.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-label={km ? 'វិភាគម៉ាស៊ីនផ្ទាល់ (Read-Only Localhost)' : 'Safe Local OS Diagnostics'}
      className="lg-glass rounded-2xl p-5"
      data-testid="local-os-diagnostics"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ServerCog className="h-4 w-4 text-emerald-400" />
            <h2 className="font-display text-sm font-semibold text-slate-100">
              {km
                ? 'វិភាគ Firewall, DNS & Ports ម៉ាស៊ីនផ្ទាល់ (Localhost Read-Only)'
                : 'Local OS Firewall, DNS & Listening Ports (Read-Only)'}
            </h2>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sky-400">
              127.0.0.1 ONLY
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {km
              ? 'ដំណើរការតែពេលបើកផ្ទាល់លើ localhost (127.0.0.1) បន្ទាប់ពីដំឡើងពី GitHub លើ Fedora, Ubuntu, macOS ឬ Windows។ គ្មានការកែប្រែប្រព័ន្ធឡើយ។'
              : 'Runs strictly read-only inspections when accessed directly on localhost (127.0.0.1) after installing from GitHub on Windows, macOS, or Linux.'}
          </p>
        </div>

        <button
          type="button"
          disabled={!consent || loading}
          onClick={() => void handleRun()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-45"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
          <span>{km ? 'ពិនិត្យម៉ាស៊ីននេះ' : 'Run Local Read-Only Check'}</span>
        </button>
      </div>

      <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-slate-300">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="h-3.5 w-3.5 rounded border-slate-600 accent-emerald-500"
        />
        <span>
          {km
            ? 'ខ្ញុំអនុញ្ញាតឱ្យ CyberVerse អានស្ថានភាព Firewall, DNS និង TCP Ports ដែលកំពុងស្តាប់ (read-only)'
            : 'I grant permission for a read-only check of local firewall status, DNS servers, and listening TCP ports.'}
        </span>
      </label>

      {error && (
        <div
          role="alert"
          className={`mt-3 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
            localOnlyBlocked
              ? 'border-sky-500/30 bg-sky-950/20 text-sky-200'
              : 'border-red-500/30 bg-red-950/20 text-red-200'
          }`}
        >
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {data && (
        <div className="mt-4 space-y-3 rounded-xl border border-emerald-500/25 bg-slate-950/40 p-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <p className="text-[11px] text-slate-400">{km ? 'ម៉ាស៊ីន (Host)' : 'Host / OS'}</p>
              <p className="mt-0.5 font-mono font-semibold text-slate-100">
                {data.hostname} ({data.platform})
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">{km ? 'ស្ថានភាព Firewall' : 'Firewall Status'}</p>
              <p className="mt-0.5 font-mono text-emerald-300">{data.firewallStatus}</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">DNS Servers</p>
              <p className="mt-0.5 font-mono text-sky-300">
                {data.dnsServers.length > 0 ? data.dnsServers.join(', ') : 'Default'}
              </p>
            </div>
          </div>

          {data.listeningPorts.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-white/10">
              <table className="w-full text-left text-[11px]">
                <thead className="border-b border-white/10 bg-slate-900/55 text-slate-400">
                  <tr>
                    <th className="px-3 py-1.5">Proto</th>
                    <th className="px-3 py-1.5">Address</th>
                    <th className="px-3 py-1.5">Port</th>
                    <th className="px-3 py-1.5">Process / PID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono text-slate-200">
                  {data.listeningPorts.slice(0, 12).map((p, idx) => (
                    <tr key={`${p.address}-${p.port}-${idx}`}>
                      <td className="px-3 py-1.5 text-slate-400">{p.proto}</td>
                      <td className="px-3 py-1.5">{p.address}</td>
                      <td className="px-3 py-1.5 font-semibold text-sky-300">{p.port}</td>
                      <td className="px-3 py-1.5 text-slate-400">{p.process || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
