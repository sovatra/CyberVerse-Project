import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clipboard,
  FileDown,
  Play,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import { downloadTextFile } from '../lib/incidentResponse';
import type { ItsPermission } from '../lib/itsProData';
import type { Language } from '../lib/types';

export interface ToolRunRequest {
  id: string;
  title: string;
  summary: string;
  command: string;
  osLabel: string;
  scriptExt: 'ps1' | 'sh' | 'command';
  permission: ItsPermission;
  safetyNote: string;
}

interface ToolRunnerModalProps {
  request: ToolRunRequest | null;
  lang: Language;
  onClose: () => void;
}

function getPermissionTone(permission: ItsPermission) {
  switch (permission) {
    case 'SAFE':
      return {
        text: 'text-emerald-300',
        border: 'border-emerald-500/35 bg-emerald-950/25',
        needsAck: false,
      };
    case 'SAFE/ADM':
      return {
        text: 'text-sky-300',
        border: 'border-sky-500/35 bg-sky-950/25',
        needsAck: true,
      };
    case 'ADMIN':
      return {
        text: 'text-amber-300',
        border: 'border-amber-500/35 bg-amber-950/25',
        needsAck: true,
      };
    case 'CYBER':
      return {
        text: 'text-rose-300',
        border: 'border-rose-500/35 bg-rose-950/25',
        needsAck: true,
      };
  }
}

export function ToolRunnerModal({ request, lang, onClose }: ToolRunnerModalProps) {
  const km = lang === 'km';
  const [consentChecked, setConsentChecked] = useState(false);
  const [stage, setStage] = useState<'confirm' | 'running' | 'ready'>('confirm');
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    if (!request) return;
    setConsentChecked(false);
    setStage('confirm');
    setCopied(false);
    setDownloaded(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [request, onClose]);

  if (!request) return null;

  const tone = getPermissionTone(request.permission);
  const canAuthorize = !tone.needsAck || consentChecked;

  const handleAuthorizeAndRun = async () => {
    if (!canAuthorize) return;
    setStage('running');
    try {
      await navigator.clipboard.writeText(request.command);
      setCopied(true);
    } catch {
      setCopied(false);
    }
    window.setTimeout(() => {
      setStage('ready');
    }, 450);
  };

  const handleDownloadScript = () => {
    const safeSlug = request.id.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase();
    const header =
      request.scriptExt === 'ps1'
        ? `# CyberVerse Authorized Tool Runner: ${request.title}\n# Permission Level: ${request.permission}\n# Safety Note: ${request.safetyNote}\n\n`
        : `#!/usr/bin/env bash\n# CyberVerse Authorized Tool Runner: ${request.title}\n# Permission Level: ${request.permission}\n# Safety Note: ${request.safetyNote}\nset -euo pipefail\n\n`;
    const filename = `cyberverse-${safeSlug}.${request.scriptExt}`;
    downloadTextFile(filename, `${header}${request.command}\n`, 'text/plain;charset=utf-8');
    setDownloaded(true);
  };

  const handleCopyOnly = async () => {
    try {
      await navigator.clipboard.writeText(request.command);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cv-tool-runner-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[75] flex items-end justify-center bg-slate-950/70 p-0 backdrop-blur-md sm:items-center sm:p-4"
    >
      <div className="lg-glass max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-[28px] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-[28px] sm:pb-6">
        <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-start gap-3">
            <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${tone.border}`}>
              {request.permission === 'SAFE' ? (
                <ShieldCheck className={`h-5 w-5 ${tone.text}`} />
              ) : (
                <ShieldAlert className={`h-5 w-5 ${tone.text}`} />
              )}
            </div>
            <div className="min-w-0">
              <p className={`text-[11px] font-mono font-semibold ${tone.text}`}>
                {request.permission} · {request.osLabel}
              </p>
              <h2
                id="cv-tool-runner-title"
                className="mt-0.5 font-display text-base font-semibold text-slate-50"
              >
                {request.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={km ? 'បិទ' : 'Close'}
            className="lg-glass-button inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-5 sm:px-6">
          <p className="text-xs leading-relaxed text-slate-300">{request.summary}</p>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Terminal className="h-3.5 w-3.5 text-sky-400" />
                <span>{km ? 'ពាក្យបញ្ជាដែលនឹងរៀបចំដំណើរការ' : 'Command Preview'}</span>
              </span>
              <span className="font-mono text-slate-400">{request.osLabel}</span>
            </div>
            <pre className="max-h-36 overflow-auto whitespace-pre-wrap break-all rounded-2xl border border-white/10 bg-slate-950/65 px-3.5 py-3 font-mono text-[11px] leading-relaxed text-sky-300">
              <code>{request.command}</code>
            </pre>
          </div>

          <div className={`rounded-2xl border px-3.5 py-3 text-xs leading-relaxed ${tone.border}`}>
            <p className="font-semibold text-slate-100">
              {km ? 'ការការពារសុវត្ថិភាព (Device Safety Check)' : 'Device Permission & Safety Check'}
            </p>
            <p className="mt-1 text-slate-200">{request.safetyNote}</p>
            <p className="mt-1.5 text-[11px] text-slate-300/90">
              {km
                ? 'Browser មិនអនុញ្ញាតឱ្យកែប្រែ Kernel/OS ដោយស្ងាត់ៗទេ។ បន្ទាប់ពីអ្នកអនុញ្ញាត CyberVerse នឹងចម្លង និងរៀបចំ Script ឱ្យអ្នកដំណើរការដោយសុវត្ថិភាពលើ Terminal របស់ម៉ាស៊ីន។'
                : 'For OS security, browsers block silent system execution. Once authorized, CyberVerse copies and prepares the verified script so you can launch it directly in your device terminal.'}
            </p>
          </div>

          {stage === 'confirm' && tone.needsAck && (
            <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-white/10 bg-slate-950/35 px-3.5 py-3 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded accent-sky-400"
              />
              <span>
                {km
                  ? 'ខ្ញុំយល់ព្រម និងអនុញ្ញាតឱ្យរៀបចំដំណើរការពាក្យបញ្ជានេះលើឧបករណ៍របស់ខ្ញុំ។'
                  : 'I understand what this command does and authorize preparing it for my device.'}
              </span>
            </label>
          )}

          {stage !== 'confirm' && (
            <div className="lg-glass-subtle space-y-2 rounded-2xl p-3.5 text-xs">
              <div className="flex items-center gap-2 text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  {km ? 'បានផ្ទៀងផ្ទាត់ការអនុញ្ញាតពីអ្នកប្រើប្រាស់' : 'Explicit user permission verified'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sky-300">
                <CheckCircle2 className={`h-4 w-4 shrink-0 ${stage === 'running' ? 'opacity-50' : ''}`} />
                <span>
                  {copied
                    ? km
                      ? 'បានចម្លង Command ទៅ Clipboard រួចរាល់'
                      : 'Authorized command copied to clipboard'
                    : km
                      ? 'Command រួចរាល់ — ចុចទាញយក Script ឬ Copy'
                      : 'Script ready — download or copy manually below'}
                </span>
              </div>
              {stage === 'ready' && (
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleDownloadScript}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    <span>
                      {downloaded
                        ? km
                          ? 'បានទាញយក Script'
                          : 'Script Saved'
                        : km
                          ? `ទាញយក (.${request.scriptExt})`
                          : `Download .${request.scriptExt}`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyOnly()}
                    className="lg-glass-button inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-100"
                  >
                    <Clipboard className="h-3.5 w-3.5" />
                    <span>{copied ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លងម្តងទៀត' : 'Copy Again'}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="lg-glass-button rounded-xl px-4 py-2 text-xs font-medium text-slate-200"
            >
              {stage === 'ready' ? (km ? 'រួចរាល់' : 'Done') : km ? 'បោះបង់' : 'Cancel'}
            </button>
            {stage === 'confirm' && (
              <button
                type="button"
                disabled={!canAuthorize}
                onClick={() => void handleAuthorizeAndRun()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-all hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{km ? 'អនុញ្ញាត & ដំណើរការ' : 'Authorize & Run'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
