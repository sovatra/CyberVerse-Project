import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  Cpu,
  FolderSearch,
  Globe,
  HardDrive,
  KeyRound,
  Laptop,
  Monitor,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Tablet,
  Upload,
  Wifi,
} from 'lucide-react';
import {
  scanRealLocalFile,
  type DeepFileFinding,
  type RealScanVerdict,
} from '../lib/deepFileScanner';
import {
  detectCurrentRealDevice,
  type RealDeviceProfile,
} from '../lib/realDeviceDetector';
import type { Language } from '../lib/types';

interface RealDeviceHubCardProps {
  lang: Language;
  defaultTab?: 'device' | 'scanner' | 'breach';
  compact?: boolean;
  onDeviceDetected?: (profile: RealDeviceProfile) => void;
}

function verdictStyle(verdict: RealScanVerdict): string {
  if (verdict === 'critical') return 'text-red-400';
  if (verdict === 'high') return 'text-amber-400';
  if (verdict === 'medium') return 'text-sky-400';
  if (verdict === 'low') return 'text-slate-300';
  return 'text-emerald-400';
}

function DeviceKindIcon({ kind }: { kind: RealDeviceProfile['kind'] }) {
  if (kind === 'phone') return <Smartphone className="h-5 w-5 text-sky-400" />;
  if (kind === 'tablet') return <Tablet className="h-5 w-5 text-sky-400" />;
  if (kind === 'laptop') return <Laptop className="h-5 w-5 text-sky-400" />;
  return <Monitor className="h-5 w-5 text-sky-400" />;
}

async function sha1UpperHex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-1', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

export function RealDeviceHubCard({
  lang,
  defaultTab = 'device',
  compact = false,
  onDeviceDetected,
}: RealDeviceHubCardProps) {
  const isKm = lang === 'km';
  const [tab, setTab] = useState<'device' | 'scanner' | 'breach'>(defaultTab);
  const [profile, setProfile] = useState<RealDeviceProfile | null>(null);
  const [detecting, setDetecting] = useState(false);

  // Real local multi-file & folder malware scanner state
  const [scanResults, setScanResults] = useState<DeepFileFinding[]>([]);
  const [scanning, setScanning] = useState(false);
  const [scanNote, setScanNote] = useState('');
  const [scanError, setScanError] = useState('');
  const multiFileRef = useRef<HTMLInputElement | null>(null);

  // HIBP k-anonymity password breach check state
  const [pwInput, setPwInput] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwResult, setPwResult] = useState<{
    checked: boolean;
    count: number;
    prefix: string;
  } | null>(null);

  const runDetect = async () => {
    setDetecting(true);
    try {
      const detected = await detectCurrentRealDevice();
      setProfile(detected);
      onDeviceDetected?.(detected);
    } finally {
      setDetecting(false);
    }
  };

  useEffect(() => {
    void runDetect();
  }, []);

  const handleScanFileList = async (files: File[]) => {
    if (files.length === 0) return;
    setScanError('');
    setScanNote('');
    setScanning(true);
    try {
      const capped = files.slice(0, 60);
      const next: DeepFileFinding[] = [];
      for (const f of capped) {
        if (f.size > 40 * 1024 * 1024) continue; // skip >40MB files to keep browser responsive
        const res = await scanRealLocalFile(f);
        next.push(res);
      }
      next.sort((a, b) => b.riskScore - a.riskScore);
      setScanResults(next);
      setScanNote(
        isKm
          ? `បានស្កេនឯកសារពិត ${next.length} ក្នុង Memory ដោយមិន Upload ចេញក្រៅ។`
          : `Scanned ${next.length} real local file${next.length === 1 ? '' : 's'} in memory (zero bytes uploaded).`
      );
    } catch {
      setScanError(
        isKm
          ? 'មិនអាចអានឯកសារដែលបានជ្រើសរើសបានទេ។'
          : 'Unable to read one or more selected files locally.'
      );
    } finally {
      setScanning(false);
    }
  };

  const handleScanDirectory = async () => {
    setScanError('');
    const winAny = window as unknown as {
      showDirectoryPicker?: (opts?: { mode?: 'read' }) => Promise<{
        values: () => AsyncIterable<{
          kind: 'file' | 'directory';
          name: string;
          getFile?: () => Promise<File>;
        }>;
      }>;
    };
    if (typeof winAny.showDirectoryPicker !== 'function') {
      multiFileRef.current?.click();
      return;
    }
    try {
      const dirHandle = await winAny.showDirectoryPicker({ mode: 'read' });
      const collected: File[] = [];
      for await (const entry of dirHandle.values()) {
        if (collected.length >= 60) break;
        if (entry.kind === 'file' && entry.getFile) {
          collected.push(await entry.getFile());
        }
      }
      if (collected.length === 0) {
        setScanNote(
          isKm
            ? 'ថតនេះមិនមានឯកសារនៅកម្រិតដំបូងទេ។'
            : 'No top-level files found in the selected folder.'
        );
        return;
      }
      await handleScanFileList(collected);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setScanError(
        isKm
          ? 'Browser នេះមិនអនុញ្ញាតឱ្យបើកថតដោយផ្ទាល់ទេ — សូមជ្រើសរើសឯកសារច្រើនជំនួស។'
          : 'Folder picker was blocked or canceled — you can select multiple files instead.'
      );
    }
  };

  const handleCheckPasswordBreach = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwResult(null);
    if (!pwInput) {
      setPwError(isKm ? 'សូមវាយពាក្យសម្ងាត់ដើម្បីពិនិត្យ។' : 'Enter a password to check.');
      return;
    }
    setPwBusy(true);
    try {
      const fullHash = await sha1UpperHex(pwInput);
      const prefix = fullHash.slice(0, 5);
      const suffix = fullHash.slice(5);
      const resp = await fetch('/api/password-breach-prefix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prefix }),
      });
      const data = (await resp.json()) as { suffixes?: string[]; error?: string };
      if (!resp.ok || !Array.isArray(data.suffixes)) {
        setPwError(data.error || 'Could not query breach database right now.');
        return;
      }
      let matchCount = 0;
      for (const line of data.suffixes) {
        const [candSuffix, countStr] = line.split(':');
        if (candSuffix === suffix) {
          matchCount = Number.parseInt(countStr || '0', 10) || 0;
          break;
        }
      }
      setPwResult({ checked: true, count: matchCount, prefix });
      // Clear input immediately after checking for hygiene
      setPwInput('');
    } catch {
      setPwError(
        isKm
          ? 'មិនអាចភ្ជាប់ទៅសេវាពិនិត្យ Breach បានទេ។'
          : 'Unable to reach the breach-check service right now.'
      );
    } finally {
      setPwBusy(false);
    }
  };

  const flaggedCount = scanResults.filter((r) => r.verdict !== 'clean').length;

  return (
    <section
      aria-label={isKm ? 'មជ្ឈមណ្ឌលឧបករណ៍ពិត & ស្កេន' : 'Live Device & Real Security Tools'}
      className="rounded-xl border border-slate-800/90 bg-[#111827] p-4 sm:p-5"
    >
      <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10">
            {profile ? (
              <DeviceKindIcon kind={profile.kind} />
            ) : (
              <ShieldCheck className="h-5 w-5 text-sky-400" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm font-semibold text-slate-100 sm:text-base">
              {isKm ? 'ឧបករណ៍ពិតកំពុងប្រើប្រាស់ & ស្កេនស៊ីជម្រៅ' : 'This Real Device & Live Security Scanner'}
            </h2>
            <p className="truncate font-mono text-xs text-sky-400">
              {profile
                ? profile.fingerprintLabel
                : isKm
                  ? 'កំពុងស្វែងរកព័ត៌មានឧបករណ៍...'
                  : 'Detecting hardware & OS…'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'device', label: isKm ? 'ឧបករណ៍ពិត' : 'My Device', icon: Cpu },
              { id: 'scanner', label: isKm ? 'ស្កេនមេរោគ' : 'Real File Scan', icon: ShieldAlert },
              { id: 'breach', label: isKm ? 'ពិនិត្យ Leak' : 'Breach Check', icon: KeyRound },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'border border-slate-800 bg-[#0B1120] text-slate-300 hover:border-slate-700 hover:text-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: Live Auto-Detected Hardware & OS Specs */}
      {tab === 'device' && (
        <div className="mt-4">
          {profile ? (
            <>
              <div
                className={`grid grid-cols-2 gap-3 ${
                  compact ? 'sm:grid-cols-3 lg:grid-cols-4' : 'sm:grid-cols-3 xl:grid-cols-6'
                }`}
              >
                <div className="rounded-lg border border-slate-800/80 bg-[#0B1120] p-3">
                  <p className="text-[11px] text-slate-400">{isKm ? 'ប្រព័ន្ធ OS' : 'OS & Arch'}</p>
                  <p className="mt-1 truncate font-mono text-xs font-semibold text-slate-100">
                    {profile.osLabel} {profile.osVersion}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {profile.architecture} · {profile.kind}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-800/80 bg-[#0B1120] p-3">
                  <p className="text-[11px] text-slate-400">{isKm ? 'អេក្រង់ & Browser' : 'Screen & Browser'}</p>
                  <p className="mt-1 truncate font-mono text-xs font-semibold text-slate-100">
                    {profile.screenLabel}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                    {profile.browserLabel} · {profile.pixelRatio}x
                  </p>
                </div>

                <div className="rounded-lg border border-slate-800/80 bg-[#0B1120] p-3">
                  <p className="text-[11px] text-slate-400">{isKm ? 'CPU & RAM' : 'CPU & Memory'}</p>
                  <p className="mt-1 font-mono text-xs font-semibold text-slate-100">
                    {profile.cpuCores ? `${profile.cpuCores} Cores` : 'N/A'}
                    {profile.memoryGb ? ` · ${profile.memoryGb} GB+` : ''}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                    {profile.touchPoints > 0 ? `Touch (${profile.touchPoints})` : 'Pointer / Desktop'}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-800/80 bg-[#0B1120] p-3">
                  <p className="flex items-center gap-1 text-[11px] text-slate-400">
                    <Wifi className="h-3 w-3" />
                    <span>{isKm ? 'បណ្តាញ' : 'Network'}</span>
                  </p>
                  <p
                    className={`mt-1 truncate font-mono text-xs font-semibold ${
                      profile.online ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {profile.online ? (isKm ? 'Online' : 'Online') : 'Offline'}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                    {profile.networkType || profile.timezone}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-800/80 bg-[#0B1120] p-3">
                  <p className="flex items-center gap-1 text-[11px] text-slate-400">
                    <BatteryCharging className="h-3 w-3" />
                    <span>{isKm ? 'ថ្ម & ទំហំផ្ទុក' : 'Battery & Storage'}</span>
                  </p>
                  <p className="mt-1 truncate font-mono text-xs font-semibold text-slate-100">
                    {profile.batteryPct !== null
                      ? `${profile.batteryPct}%${profile.batteryCharging ? ' ⚡' : ''}`
                      : profile.storageQuotaMb !== null
                        ? `${Math.round(profile.storageQuotaMb / 1024)} GB Quota`
                        : 'Restricted'}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                    {profile.storageUsageMb !== null ? `Used ${profile.storageUsageMb} MB` : 'Private browser API'}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-800/80 bg-[#0B1120] p-3">
                  <p className="flex items-center gap-1 text-[11px] text-slate-400">
                    <Globe className="h-3 w-3" />
                    <span>{isKm ? 'របៀបដំឡើង' : 'Runtime Mode'}</span>
                  </p>
                  <p className="mt-1 truncate font-mono text-xs font-semibold text-sky-300">
                    {profile.isDesktopShell
                      ? 'Desktop App'
                      : profile.isStandaloneApp
                        ? 'Installed PWA'
                        : 'Web Browser'}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">{profile.language}</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span className="truncate">
                  {profile.gpuRenderer ? (
                    <>
                      <HardDrive className="mr-1 inline h-3.5 w-3.5 text-slate-500" />
                      GPU: <span className="font-mono text-slate-300">{profile.gpuRenderer}</span>
                    </>
                  ) : (
                    <span>
                      {isKm
                        ? 'ទិន្នន័យត្រូវបានអានផ្ទាល់ពី Browser API នៅលើឧបករណ៍នេះ។'
                        : 'Live hardware metadata read directly from this device browser APIs.'}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => void runDetect()}
                  disabled={detecting}
                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B1120] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
                >
                  <RefreshCw className={`h-3 w-3 ${detecting ? 'animate-spin' : ''}`} />
                  <span>{isKm ? 'អាប់ដេតព័ត៌មាន' : 'Refresh Device'}</span>
                </button>
              </div>
            </>
          ) : (
            <p className="py-4 text-xs text-slate-400">
              {isKm ? 'កំពុងអានព័ត៌មានឧបករណ៍...' : 'Reading live device specifications…'}
            </p>
          )}
        </div>
      )}

      {/* TAB 2: Real Local Multi-File / Folder Malware Signature Scanner */}
      {tab === 'scanner' && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-2xl text-xs text-slate-400">
              {isKm
                ? 'ស្កេនឯកសារពិត ឬថតឯកសារផ្ទាល់ក្នុង Memory: ពិនិត្យ SHA-256, Magic Header spoofing (PE/ELF/Mach-O), Double Extension, Shannon Entropy និងកូដ PowerShell/curl|sh/APK spyware។ គ្មានទិន្នន័យ Upload ចេញក្រៅឡើយ។'
                : 'Runs real local static analysis in memory: SHA-256 hashing, magic-byte spoofing (PE/ELF/Mach-O), double extensions, Shannon entropy, and obfuscated PowerShell / curl|sh / Android spyware signatures. Zero bytes leave your device.'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={multiFileRef}
                type="file"
                multiple
                className="sr-only"
                onChange={(e) => {
                  const files = e.target.files ? Array.from(e.target.files) : [];
                  e.target.value = '';
                  void handleScanFileList(files);
                }}
              />
              <button
                type="button"
                disabled={scanning}
                onClick={() => multiFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50 whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{isKm ? 'ជ្រើសឯកសារស្កេន' : 'Scan Files'}</span>
              </button>
              <button
                type="button"
                disabled={scanning}
                onClick={() => void handleScanDirectory()}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
              >
                <FolderSearch className="h-3.5 w-3.5 text-sky-400" />
                <span>{isKm ? 'ស្កេនថត (Read-Only)' : 'Scan Folder'}</span>
              </button>
            </div>
          </div>

          {scanError && (
            <p role="alert" className="text-xs text-red-400">
              {scanError}
            </p>
          )}
          {scanNote && (
            <p className="flex items-center gap-1.5 text-xs text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>
                {scanNote}
                {flaggedCount > 0 ? ` · ${flaggedCount} flagged` : ' · All clean'}
              </span>
            </p>
          )}

          {scanResults.length > 0 && (
            <div className="max-h-64 overflow-auto rounded-lg border border-slate-800 bg-[#0B1120]">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-slate-800 bg-[#0E1626] text-slate-400">
                  <tr>
                    <th className="px-3 py-2">{isKm ? 'ឯកសារ' : 'File'}</th>
                    <th className="px-3 py-2">{isKm ? 'ប្រភេទពិត' : 'Magic Type'}</th>
                    <th className="px-3 py-2">Entropy</th>
                    <th className="px-3 py-2">{isKm ? 'លទ្ធផល' : 'Verdict'}</th>
                    <th className="px-3 py-2">SHA-256</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {scanResults.map((res) => (
                    <tr key={`${res.id}-${res.fileName}`} className="hover:bg-slate-800/30">
                      <td className="px-3 py-2 align-top">
                        <p className="font-mono font-semibold text-slate-100">{res.fileName}</p>
                        {res.matchedSignals.length > 0 && (
                          <p className="mt-0.5 text-[11px] text-amber-300">
                            {res.matchedSignals.join(' · ')}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-2 align-top whitespace-nowrap text-slate-300">
                        {res.magicType}
                      </td>
                      <td className="px-3 py-2 align-top font-mono tabular-nums text-slate-300">
                        {res.entropy}
                      </td>
                      <td className={`px-3 py-2 align-top font-semibold uppercase whitespace-nowrap ${verdictStyle(res.verdict)}`}>
                        {res.verdict} ({res.riskScore})
                      </td>
                      <td className="px-3 py-2 align-top font-mono text-[11px] text-slate-500 whitespace-nowrap" title={res.sha256}>
                        {res.sha256.slice(0, 14)}…
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Real HIBP k-Anonymity Password Breach Check */}
      {tab === 'breach' && (
        <div className="mt-4 space-y-3">
          <p className="max-w-2xl text-xs text-slate-400">
            {isKm
              ? 'ពិនិត្យផ្ទាល់ជាមួយ Have I Been Pwned ដោយប្រើ k-Anonymity: Browser របស់អ្នកគណនា SHA-1 និងផ្ញើតែ 5 តួអក្សរដំបូងទៅ Server ប៉ុណ្ណោះ — ពាក្យសម្ងាត់ពិតមិនដែលចាកចេញពីឧបករណ៍របស់អ្នកទេ។'
              : 'Live check against Have I Been Pwned using k-anonymity: your browser computes SHA-1 locally and sends only the first 5 hex characters. Your password never leaves this device.'}
          </p>

          <form onSubmit={(e) => void handleCheckPasswordBreach(e)} className="flex flex-wrap items-center gap-2">
            <input
              type="password"
              value={pwInput}
              onChange={(e) => setPwInput(e.target.value)}
              placeholder={isKm ? 'វាយពាក្យសម្ងាត់ដើម្បីពិនិត្យ Breach...' : 'Enter a password to check exposure…'}
              autoComplete="off"
              className="w-full max-w-sm rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={pwBusy}
              className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50 whitespace-nowrap"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>{pwBusy ? (isKm ? 'កំពុងពិនិត្យ...' : 'Checking…') : (isKm ? 'ពិនិត្យ Breach ផ្ទាល់' : 'Check Exposure')}</span>
            </button>
          </form>

          {pwError && (
            <p role="alert" className="text-xs text-red-400">
              {pwError}
            </p>
          )}

          {pwResult?.checked && (
            <div
              className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
                pwResult.count > 0
                  ? 'border-red-800/70 bg-red-950/30 text-red-200'
                  : 'border-emerald-800/70 bg-emerald-950/30 text-emerald-200'
              }`}
            >
              {pwResult.count > 0 ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              )}
              <div>
                {pwResult.count > 0 ? (
                  <p>
                    <strong className="font-semibold">
                      {isKm ? 'បានរកឃើញការលេចធ្លាយ!' : 'Password exposed in known breaches:'}
                    </strong>{' '}
                    {pwResult.count.toLocaleString()} {isKm ? 'ដង' : 'times'} (k-anonymity prefix{' '}
                    <span className="font-mono">{pwResult.prefix}</span>).{' '}
                    {isKm ? 'សូមប្តូរពាក្យសម្ងាត់ភ្លាម។' : 'Stop using this password immediately.'}
                  </p>
                ) : (
                  <p>
                    <strong className="font-semibold">
                      {isKm ? 'មិនមានក្នុងបញ្ជីលេចធ្លាយទេ' : 'Not found in known breaches'}
                    </strong>{' '}
                    (checked k-anonymity prefix <span className="font-mono">{pwResult.prefix}</span>).
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
