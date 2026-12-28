import React, { useRef, useState } from 'react';
import { FileUp, FileWarning, Plus } from 'lucide-react';
import { parseSecurityLogs } from '../lib/liveToolsParsers';
import type { UnifiedScanEntry } from '../lib/realWorkspace';
import type { Language, ThreatEvent } from '../lib/types';

interface LogImporterCardProps {
  lang?: Language;
  onImportIncidents: (events: ThreatEvent[]) => void;
  onRecordScan?: (entry: UnifiedScanEntry) => void;
}

export function LogImporterCard({ lang = 'en', onImportIncidents, onRecordScan }: LogImporterCardProps) {
  const km = lang === 'km';
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [hostLabel, setHostLabel] = useState('web-server-01');
  const [logText, setLogText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const processLogs = (text: string) => {
    const parsed = parseSecurityLogs(text, hostLabel.trim() || 'imported-host');
    if (parsed.length === 0) {
      setStatusMsg('');
      setErrorMsg(
        km
          ? 'រកមិនឃើញហេតុការណ៍វាយប្រហារ (SQLi, SSH failed password, UFW BLOCK) ក្នុង Log នេះទេ។'
          : 'No matching security events found (supports Nginx/Apache probes, SSH auth.log, and UFW/iptables BLOCK lines).'
      );
      return;
    }
    setErrorMsg('');
    onImportIncidents(parsed);
    const hasCrit = parsed.some((ev) => ev.severity === 'critical');
    const hasHigh = parsed.some((ev) => ev.severity === 'high');
    onRecordScan?.({
      id: `LOG-${Date.now().toString(36).toUpperCase()}`,
      kind: 'log',
      target: hostLabel.trim() || 'imported-host',
      score: null,
      findingsCount: parsed.length,
      severity: hasCrit ? 'critical' : hasHigh ? 'high' : 'medium',
      summary: `Parsed ${parsed.length} real event(s) from server log`,
      createdAt: new Date().toISOString(),
    });
    setStatusMsg(
      km
        ? `បានបញ្ចូលហេតុការណ៍ពិត ${parsed.length} ទៅកាន់ Threat Feed!`
        : `Imported ${parsed.length} real security event${parsed.length === 1 ? '' : 's'} into the Threat Feed.`
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      setErrorMsg(km ? 'ឯកសារ Log ធំជាង 2 MB ។ សូមជ្រើសឯកសារតូចជាងនេះ។' : 'Log file exceeds 2 MB limit. Trim to the recent section and retry.');
      return;
    }
    const text = await file.text();
    setLogText(text);
    processLogs(text);
    e.target.value = '';
  };

  return (
    <section
      aria-label={km ? 'នាំចូល Log ម៉ាស៊ីន Server ពិត' : 'Import Real Server Security Logs'}
      className="rounded-xl border border-slate-800 bg-[#0E131B] p-5"
      data-testid="real-log-importer"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800/80 pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <FileWarning className="h-4 w-4 text-amber-400" />
            <h2 className="font-display text-sm font-semibold text-slate-100">
              {km ? 'នាំចូល Log ម៉ាស៊ីន Server (Nginx / SSH / UFW)' : 'Import Real Server Logs (Nginx / SSH / UFW)'}
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {km
              ? 'វិភាគក្នុង Browser ផ្ទាល់ (មិនផ្ទុកឯកសារឡើង Server) ដើម្បីទាញយក SQLi, Path Traversal, SSH Brute-Force និង Firewall Block ពិត។'
              : 'Parsed 100% locally in your browser (nothing uploaded) to extract real SQLi probes, path traversal, SSH failures, and firewall blocks.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-3 py-1.5 text-xs font-medium text-cyan-300 hover:bg-slate-800"
        >
          <FileUp className="h-3.5 w-3.5" />
          <span>{km ? 'ជ្រើសឯកសារ Log' : 'Upload .log / .txt'}</span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".log,.txt,.csv"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      <div className="mt-3.5 space-y-2.5">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <label htmlFor="log-host-label" className="block text-[11px] font-medium text-slate-300">
              {km ? 'ឈ្មោះម៉ាស៊ីន Host' : 'Source Host Label'}
            </label>
            <input
              id="log-host-label"
              type="text"
              value={hostLabel}
              onChange={(e) => setHostLabel(e.target.value)}
              placeholder="web-server-01"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-1.5 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div className="flex items-end justify-end sm:col-span-2">
            <button
              type="button"
              disabled={!logText.trim()}
              onClick={() => processLogs(logText)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{km ? 'វិភាគ & បញ្ចូលទៅ Feed' : 'Parse & Import to Feed'}</span>
            </button>
          </div>
        </div>

        <label htmlFor="real-log-textarea" className="sr-only">
          Paste server log lines
        </label>
        <textarea
          id="real-log-textarea"
          rows={3}
          value={logText}
          onChange={(e) => setLogText(e.target.value)}
          placeholder={
            km
              ? 'បិទភ្ជាប់ Nginx/Apache access log, /var/log/auth.log, ឬ UFW BLOCK lines នៅទីនេះ...'
              : 'Paste Nginx/Apache access.log, SSH /var/log/auth.log, or UFW/iptables BLOCK lines here...'
          }
          spellCheck={false}
          className="w-full rounded-lg border border-slate-700 bg-[#090C12] px-3.5 py-2 font-mono text-[11px] text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
        />
      </div>

      {errorMsg && (
        <p role="alert" className="mt-2 text-xs font-medium text-red-400">
          {errorMsg}
        </p>
      )}
      {statusMsg && (
        <p className="mt-2 text-xs font-medium text-emerald-400">
          {statusMsg}
        </p>
      )}
    </section>
  );
}
