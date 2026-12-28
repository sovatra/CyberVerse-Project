import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  GitBranch,
  Globe,
  HardDrive,
  Info,
  Laptop,
  Monitor,
  Package,
  RefreshCw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  DEFAULT_PACKAGER_CONFIG,
  buildFedoraQuickCommand,
  buildFedoraRpmSteps,
  buildTargetDownloadBundles,
  generateAllPackagerFiles,
  normalizePackagerConfig,
  type DesktopPackagerConfig,
  type LinuxTarget,
  type MacArch,
  type MacTarget,
  type WindowsTarget,
} from '../lib/desktopPackagerEngine';
import { downloadTextFile } from '../lib/incidentResponse';
import { findBrandLogo } from '../lib/logoCatalog';
import type { Language } from '../lib/types';
import { CyberVerseBrandEmblem, useSelectedBrandLogoId } from './CyberVerseLogo';
import { CrossPlatformInstallModal } from './CrossPlatformInstallModal';

interface BackendCapabilities {
  status: string;
  mode: string;
  nodeVersion: string;
  platform: string;
  arch: string;
  compression: string;
  securityHeaders?: boolean;
  rateLimiter?: string;
  legalAbuseLookup?: string;
  turnstileConfigured?: boolean;
  cachedFeeds?: Record<string, boolean>;
  checkedAt?: string;
}

interface DesktopPackagerViewProps {
  lang: Language;
}

export function DesktopPackagerView({ lang }: DesktopPackagerViewProps) {
  const isKm = lang === 'km';
  const activeLogoId = useSelectedBrandLogoId();
  const activeLogo = findBrandLogo(activeLogoId);

  const [config, setConfig] = useState<DesktopPackagerConfig>(DEFAULT_PACKAGER_CONFIG);
  const [selectedFileId, setSelectedFileId] = useState<string>('electron-builder');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [capabilities, setCapabilities] = useState<BackendCapabilities | null>(null);
  const [capLoading, setCapLoading] = useState(false);

  const loadCapabilities = useCallback(async () => {
    setCapLoading(true);
    try {
      const res = await fetch('/api/system/capabilities', { cache: 'no-store' });
      if (res.ok) {
        setCapabilities((await res.json()) as BackendCapabilities);
      }
    } catch {
      setCapabilities(null);
    } finally {
      setCapLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCapabilities();
  }, [loadCapabilities]);

  const normalized = useMemo(() => normalizePackagerConfig(config), [config]);
  const files = useMemo(() => generateAllPackagerFiles(config), [config]);
  const activeFile = useMemo(
    () => files.find((f) => f.id === selectedFileId) ?? files[0],
    [files, selectedFileId]
  );
  const fedoraQuickCmd = useMemo(() => buildFedoraQuickCommand(config), [config]);
  const fedoraSteps = useMemo(() => buildFedoraRpmSteps(config), [config]);
  const targetDownloads = useMemo(() => buildTargetDownloadBundles(config), [config]);

  const toggleItem = <T extends string>(arr: T[], value: T): T[] => {
    if (arr.includes(value)) {
      return arr.length > 1 ? arr.filter((v) => v !== value) : arr;
    }
    return [...arr, value];
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadAll = () => {
    const bundle = {
      generatedAt: new Date().toISOString(),
      product: normalized.productName,
      version: normalized.version,
      selectedLogo: `${activeLogo.number} — ${activeLogo.name}`,
      files: files.map((f) => ({ path: f.path, content: f.content })),
    };
    downloadTextFile(
      `${normalized.executableName}-desktop-packager-v${normalized.version}.json`,
      JSON.stringify(bundle, null, 2),
      'application/json'
    );
  };

  return (
    <div className="space-y-6">
      {/* Live Web App & Backend Status Banner */}
      <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5">
            <CyberVerseBrandEmblem size={48} className="rounded-2xl" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  <Globe className="h-3.5 w-3.5 shrink-0" />
                  {isKm ? 'Web App ពេញលេញ' : 'Web App & Backend Hub'}
                </span>
                <span className="rounded-md border border-sky-400/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[11px] text-sky-300">
                  {capabilities?.mode || 'web-app'}
                </span>
              </div>
              <h2 className="mt-1.5 text-xl font-bold text-slate-50 sm:text-2xl">
                {isKm
                  ? 'ស្ថានភាព Backend & ការដាក់ពង្រាយ Web App'
                  : 'Live Web App Backend & Optional Self-Hosting'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {isKm
                  ? 'CyberVerse ដំណើរការជា Web App 100% ជាមួយ Backend API ការពារស្របច្បាប់។ ពិនិត្យស្ថានភាព Security Headers, Rate Limiter, Gzip និង RDAP Abuse Lookup ខាងក្រោម។'
                  : 'CyberVerse runs completely as a browser-first web application backed by defensive APIs. Inspect live runtime safeguards below; optional self-hosting templates remain available further down.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadCapabilities()}
            disabled={capLoading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/25 disabled:opacity-55"
          >
            <RefreshCw className={`h-4 w-4 ${capLoading ? 'animate-spin' : ''}`} />
            {isKm ? 'ពិនិត្យឡើងវិញ' : 'Refresh Status'}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950/55 p-3">
            <p className="text-[11px] text-slate-400">API Runtime</p>
            <p className="mt-1 font-mono text-xs font-semibold text-emerald-300">
              {capabilities ? `${capabilities.nodeVersion} · ${capabilities.compression}` : 'Checking...'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/55 p-3">
            <p className="text-[11px] text-slate-400">Security Headers</p>
            <p className="mt-1 inline-flex items-center gap-1 font-mono text-xs font-semibold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              {capabilities?.securityHeaders ? 'Active (nosniff)' : 'Standard'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/55 p-3">
            <p className="text-[11px] text-slate-400">Rate Limiter</p>
            <p className="mt-1 font-mono text-xs font-semibold text-sky-300">
              {capabilities?.rateLimiter ? 'Bounded Sliding' : 'Active'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/55 p-3">
            <p className="text-[11px] text-slate-400">Lawful Abuse Lookup</p>
            <p className="mt-1 font-mono text-xs font-semibold text-amber-300">
              {capabilities?.legalAbuseLookup || 'rdap.arin.net (RIR)'}
            </p>
          </div>
        </div>
      </section>

      {/* Optional Self-Hosted / Config Export Section */}
      <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-sky-400/35 bg-sky-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-sky-300">
                <Package className="h-3.5 w-3.5 shrink-0" />
                {isKm ? 'ជម្រើសបន្ថែម' : 'Optional Self-Host Templates'}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {isKm
                ? 'ទោះបីជា CyberVerse ជា Web App 100% ក៏ដោយ អ្នកអាចទាញយកឯកសារ config ទាំងនេះសម្រាប់ការដាក់ពង្រាយផ្ទាល់ខ្លួនក្នុងអង្គភាព។'
                : 'No installation is needed to use CyberVerse. Optional packaging configs remain available below for organizations that choose to self-host.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setInstallModalOpen(true)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-sky-400/50 bg-sky-500/15 px-4 py-2.5 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/25"
            >
              <Package className="h-4 w-4" />
              {isKm ? 'ការណែនាំ Self-Host' : 'Self-Host Guide'}
            </button>
            <button
              type="button"
              onClick={handleDownloadAll}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400"
            >
              <Download className="h-4 w-4" />
              {isKm ? 'ទាញយក Config ទាំង 5 (JSON)' : 'Export All 5 Configs'}
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-950/25 px-3.5 py-2.5 text-xs text-amber-100">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <span>
            {isKm
              ? 'ចំណាំ៖ ការប្រើប្រាស់ទូទៅមិនតម្រូវឱ្យដំឡើងអ្វីទាំងអស់។ ប្រើ CyberVerse Web App ផ្ទាល់ក្នុង Browser។'
              : 'Note: For everyday use, stay right inside the CyberVerse Web App—zero downloads or local builds are required.'}
          </span>
        </div>
      </section>

      <CrossPlatformInstallModal
        open={installModalOpen}
        lang={lang}
        onClose={() => setInstallModalOpen(false)}
      />

      {/* Dedicated Fedora Workstation Card */}
      <section className="relative overflow-hidden rounded-[22px] border border-emerald-400/35 bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.16),transparent_60%),rgba(9,18,29,0.9)] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Terminal className="h-4 w-4 shrink-0 text-emerald-300" />
              <h3 className="text-sm font-bold text-slate-50 sm:text-base">
                {isKm
                  ? 'សម្រាប់ Fedora Workstation — ដំឡើងជា Native App (.rpm / .AppImage)'
                  : 'Fedora Workstation — Native .rpm & .AppImage Build'}
              </h3>
              <span className="rounded border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-300">
                Recommended
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              {isKm
                ? 'រត់ command មួយបន្ទាត់នេះក្នុង Terminal លើ Fedora Workstation — វានឹងដំឡើង rpm-build (បើមិនទាន់មាន), bundle backend 100%, រួចបង្កើតឯកសារ .rpm និង .AppImage ក្នុង folder release/។'
                : 'Run this one command in Fedora Terminal to install rpm-build (if missing), bundle the local backend, and build native .rpm & .AppImage installers into release/.'}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                downloadTextFile('build-fedora.sh', files.find((f) => f.id === 'fedora-script')?.content || '', 'text/x-shellscript')
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <Download className="h-3.5 w-3.5" />
              {isKm ? 'ទាញយក build-fedora.sh' : 'Download build-fedora.sh'}
            </button>
            <a
              href={`https://github.com/${normalized.githubRepo}/actions`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/75 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-sky-200"
            >
              <GitBranch className="h-3.5 w-3.5" />
              GitHub Actions
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <pre className="min-w-0 flex-1 overflow-x-auto rounded-xl border border-emerald-400/20 bg-slate-950/75 px-3.5 py-2.5 font-mono text-[11px] text-emerald-200">
            <code>{fedoraQuickCmd}</code>
          </pre>
          <button
            type="button"
            onClick={() => void copyText('fedora-quick', fedoraQuickCmd)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:border-emerald-400/50"
          >
            {copiedKey === 'fedora-quick' ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedKey === 'fedora-quick' ? (isKm ? 'បានចម្លង' : 'Copied') : isKm ? 'ចម្លង' : 'Copy'}
          </button>
        </div>

        <p className="mt-2.5 text-[11px] text-slate-400">
          {isKm ? 'ក្រោយ build ចប់ ដំឡើង .rpm លើ Fedora ដោយ៖ ' : 'After building, install the .rpm natively on Fedora with: '}
          <code className="rounded bg-slate-950/80 px-1.5 py-0.5 font-mono text-sky-300">
            sudo dnf install -y ./release/{normalized.productName}-{normalized.version}-linux-x64.rpm
          </code>
        </p>

        {/* Detailed Step-by-Step Fedora .rpm Build Guide */}
        <div className="mt-4 space-y-2.5 border-t border-emerald-400/20 pt-4">
          <p className="text-xs font-semibold text-emerald-200">
            {isKm
              ? 'ជំហានលម្អិតសម្រាប់ Build & ដំឡើង Fedora Linux (.rpm)'
              : 'Fedora Linux (.rpm) Step-by-Step Build & Install Guide'}
          </p>
          <div className="grid min-w-0 gap-2.5">
            {fedoraSteps.map((step) => (
              <div
                key={step.id}
                className="min-w-0 rounded-xl border border-slate-800/90 bg-slate-950/65 p-3"
              >
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-100">
                      <span className="mr-1.5 font-mono text-emerald-300">{step.stepNumber}.</span>
                      {isKm ? step.titleKm : step.titleEn}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {isKm ? step.noteKm : step.noteEn}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyText(step.id, step.command)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/80 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-emerald-400/50"
                  >
                    {copiedKey === step.id ? (
                      <Check className="h-3 w-3 text-emerald-300" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    {copiedKey === step.id ? (isKm ? 'បានចម្លង' : 'Copied') : isKm ? 'ចម្លង' : 'Copy'}
                  </button>
                </div>
                <pre className="mt-2 w-full max-w-full overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-[11px] text-emerald-200/95">
                  <code>{step.command}</code>
                </pre>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Per-Target Packaging Download Options */}
      <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100 sm:text-base">
              <Download className="h-4 w-4 text-sky-400" />
              {isKm
                ? 'ទាញយកឯកសារ Packaging តាមប្រព័ន្ធនីមួយៗ (Target Downloads)'
                : 'Packaging Target Download Options'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {isKm
                ? 'ទាញយក script ឬ config សម្រាប់ Fedora (.rpm), Ubuntu (.deb), Windows (.exe), និង macOS (.dmg) ឬទៅទំព័រ Releases ដើម្បីទាញយក installer ពិតដែលបាន compile រួច។'
                : 'Download tailored build scripts and configs per OS target, or open GitHub Releases to grab compiled native installers.'}
            </p>
          </div>
          <a
            href={`https://github.com/${normalized.githubRepo}/releases`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/12 px-3.5 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/20"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {isKm ? 'GitHub Releases (Installers)' : 'GitHub Releases'}
          </a>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {targetDownloads.map((item) => {
            const accent =
              item.platform === 'fedora'
                ? 'border-emerald-400/35 hover:border-emerald-400/60'
                : item.platform === 'windows'
                  ? 'border-sky-400/30 hover:border-sky-400/55'
                  : item.platform === 'macos'
                    ? 'border-cyan-400/30 hover:border-cyan-400/55'
                    : 'border-slate-800 hover:border-sky-400/40';
            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between gap-3 rounded-2xl border bg-slate-950/60 p-4 transition-colors ${accent}`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100">
                      {isKm ? item.titleKm : item.titleEn}
                    </span>
                    <span className="shrink-0 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                      {item.formats}
                    </span>
                  </div>
                  <p className="truncate font-mono text-[11px] text-slate-400" title={item.artifactExample}>
                    {item.artifactExample}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadTextFile(item.filename, item.content, item.mimeType)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-800/90 px-3 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-sky-500 hover:text-slate-950"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{item.filename}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main 2-Column Packager Workspace */}
      <div className="grid gap-5 xl:grid-cols-12">
        {/* Left: Settings Form */}
        <div className="space-y-4 xl:col-span-5">
          <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 space-y-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <HardDrive className="h-4 w-4 text-sky-400" />
              {isKm ? 'ព័ត៌មានកម្មវិធី & សុវត្ថិភាព' : 'Application Identity & Bundle'}
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-xs">
                <span className="text-slate-400">{isKm ? 'ឈ្មោះកម្មវិធី' : 'Product Name'}</span>
                <input
                  type="text"
                  value={config.productName}
                  onChange={(e) => setConfig((c) => ({ ...c, productName: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700/80 bg-[#090C12] px-3 py-2 text-xs text-slate-100 focus:border-sky-400/60 focus:outline-none"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-slate-400">Version (SemVer)</span>
                <input
                  type="text"
                  value={config.version}
                  onChange={(e) => setConfig((c) => ({ ...c, version: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700/80 bg-[#090C12] px-3 py-2 font-mono text-xs text-slate-100 focus:border-sky-400/60 focus:outline-none"
                />
              </label>
              <label className="block space-y-1 text-xs sm:col-span-2">
                <span className="text-slate-400">App ID (Reverse Domain)</span>
                <input
                  type="text"
                  value={config.appId}
                  onChange={(e) => setConfig((c) => ({ ...c, appId: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700/80 bg-[#090C12] px-3 py-2 font-mono text-xs text-slate-100 focus:border-sky-400/60 focus:outline-none"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-slate-400">{isKm ? 'អ្នកបង្កើត' : 'Author / Org'}</span>
                <input
                  type="text"
                  value={config.author}
                  onChange={(e) => setConfig((c) => ({ ...c, author: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700/80 bg-[#090C12] px-3 py-2 text-xs text-slate-100 focus:border-sky-400/60 focus:outline-none"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-slate-400">Linux Binary Name</span>
                <input
                  type="text"
                  value={config.executableName}
                  onChange={(e) => setConfig((c) => ({ ...c, executableName: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700/80 bg-[#090C12] px-3 py-2 font-mono text-xs text-slate-100 focus:border-sky-400/60 focus:outline-none"
                />
              </label>
              <label className="block space-y-1 text-xs sm:col-span-2">
                <span className="text-slate-400">GitHub Repository (owner/repo)</span>
                <input
                  type="text"
                  value={config.githubRepo}
                  onChange={(e) => setConfig((c) => ({ ...c, githubRepo: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700/80 bg-[#090C12] px-3 py-2 font-mono text-xs text-slate-100 focus:border-sky-400/60 focus:outline-none"
                />
              </label>
            </div>

            <div className="space-y-2 border-t border-slate-800/80 pt-3">
              {[
                {
                  key: 'includeEmbeddedBackend' as const,
                  label: isKm
                    ? 'បញ្ចូល Local Backend (100% Standalone មិនបាច់ Node.js)'
                    : 'Embed Local Backend (100% Standalone server.bundle.cjs)',
                },
                {
                  key: 'asar' as const,
                  label: isKm ? 'វេចខ្ចប់កូដជា ASAR archive' : 'Pack resources into ASAR archive',
                },
                {
                  key: 'createDesktopShortcut' as const,
                  label: isKm ? 'បង្កើត Desktop Shortcut ស្វ័យប្រវត្តិ (Windows)' : 'Create Desktop Shortcut (Windows NSIS)',
                },
              ].map((opt) => (
                <label key={opt.key} className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-200">
                  <input
                    type="checkbox"
                    checked={config[opt.key]}
                    onChange={(e) => setConfig((c) => ({ ...c, [opt.key]: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-600 accent-emerald-400"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Target Format Selectors */}
          <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-100">
              {isKm ? 'ជ្រើសទម្រង់ឯកសារដំឡើង (Targets)' : 'Installer Target Formats'}
            </h3>

            {/* Linux (Fedora first) */}
            <div className="space-y-1.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <Terminal className="h-3.5 w-3.5" /> Linux (Fedora / Ubuntu / Arch)
              </p>
              <div className="flex flex-wrap gap-2">
                {(['rpm', 'AppImage', 'deb'] as LinuxTarget[]).map((t) => {
                  const active = config.linuxTargets.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, linuxTargets: toggleItem(c.linuxTargets, t) }))}
                      className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                        active
                          ? 'border-emerald-400/55 bg-emerald-500/15 text-emerald-200'
                          : 'border-slate-700 bg-[#090C12] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      .{t} {t === 'rpm' ? '(Fedora)' : t === 'deb' ? '(Ubuntu)' : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Windows */}
            <div className="space-y-1.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-sky-300">
                <Monitor className="h-3.5 w-3.5" /> Windows (.exe)
              </p>
              <div className="flex flex-wrap gap-2">
                {(['nsis', 'portable'] as WindowsTarget[]).map((t) => {
                  const active = config.winTargets.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, winTargets: toggleItem(c.winTargets, t) }))}
                      className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                        active
                          ? 'border-sky-400/55 bg-sky-500/15 text-sky-200'
                          : 'border-slate-700 bg-[#090C12] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {t === 'nsis' ? 'NSIS Setup .exe' : 'Portable .exe'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* macOS */}
            <div className="space-y-1.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-cyan-300">
                <Laptop className="h-3.5 w-3.5" /> macOS (.app / .dmg)
              </p>
              <div className="flex flex-wrap gap-2">
                {(['dmg', 'zip'] as MacTarget[]).map((t) => {
                  const active = config.macTargets.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, macTargets: toggleItem(c.macTargets, t) }))}
                      className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                        active
                          ? 'border-cyan-400/55 bg-cyan-500/15 text-cyan-200'
                          : 'border-slate-700 bg-[#090C12] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      .{t}
                    </button>
                  );
                })}
                {(['arm64', 'x64'] as MacArch[]).map((arch) => {
                  const active = config.macArchs.includes(arch);
                  return (
                    <button
                      key={arch}
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, macArchs: toggleItem(c.macArchs, arch) }))}
                      className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                        active
                          ? 'border-indigo-400/55 bg-indigo-500/15 text-indigo-200'
                          : 'border-slate-700 bg-[#090C12] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {arch === 'arm64' ? 'arm64 (M1–M4)' : 'x64 (Intel)'}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Generated Config & Script Viewer */}
        <div className="rounded-xl border border-slate-800 bg-[#0E131B] flex flex-col p-5 xl:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <FileCode2 className="h-4 w-4 text-emerald-300" />
              {isKm ? 'ឯកសារ Build ដែលបានបង្កើតស្វ័យប្រវត្តិ' : 'Generated Packaging Files'}
            </h3>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void copyText(activeFile.id, activeFile.content)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/75 px-3 py-1.5 text-xs text-slate-200 hover:border-emerald-400/50"
              >
                {copiedKey === activeFile.id ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === activeFile.id ? (isKm ? 'បានចម្លង' : 'Copied') : isKm ? 'ចម្លង' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile(activeFile.filename, activeFile.content, 'text/plain')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
              >
                <Download className="h-3.5 w-3.5" />
                {activeFile.filename}
              </button>
            </div>
          </div>

          <div className="mb-3 flex flex-wrap gap-1.5">
            {files.map((file) => {
              const active = file.id === activeFile.id;
              return (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => setSelectedFileId(file.id)}
                  className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-sky-400/55 bg-sky-500/18 text-sky-200'
                      : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {file.label}
                </button>
              );
            })}
          </div>

          <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-mono">{activeFile.path}</span>
            <span>{activeFile.content.split('\n').length} lines</span>
          </div>

          <pre className="max-h-[460px] flex-1 overflow-auto rounded-xl border border-slate-800 bg-slate-950/85 p-4 font-mono text-[11px] leading-relaxed text-emerald-100/90">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
