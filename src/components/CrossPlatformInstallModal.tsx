import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Clipboard,
  Download,
  FileDown,
  GitBranch,
  Globe,
  Laptop,
  Monitor,
  Package,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Smartphone,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildGitHubUnixOneLiner,
  buildGitHubWindowsOneLiner,
  getShellInstallSpec,
  isUnpublishedPreviewUrl,
  resolveInstallAppUrl,
  sanitizeGitBranch,
  sanitizeGitHubRepoSlug,
  sanitizeInstallUrl,
  type ShellPlatformId,
} from '../lib/desktopInstallers';
import { downloadTextFile } from '../lib/incidentResponse';
import type { Language } from '../lib/types';
import { CyberVerseBrandEmblem } from './CyberVerseLogo';

export type InstallModalTab = ShellPlatformId | 'github' | 'mobile' | 'domain' | 'offline';

export interface CrossPlatformInstallModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  canPrompt?: boolean;
  onTriggerPrompt?: () => Promise<boolean>;
  initialTab?: InstallModalTab;
  onOpenPackager?: () => void;
}

function detectDefaultInstallTab(): InstallModalTab {
  if (typeof navigator === 'undefined') return 'powershell';
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod|android/.test(ua)) return 'mobile';
  if (/mac os x|macintosh/.test(ua)) return 'zsh';
  if (/linux/.test(ua)) return 'bash';
  return 'powershell';
}

export function CrossPlatformInstallModal({
  open,
  onClose,
  lang,
  canPrompt = false,
  onTriggerPrompt,
  initialTab,
  onOpenPackager,
}: CrossPlatformInstallModalProps) {
  const defaultUrl = useMemo(() => resolveInstallAppUrl(), []);
  const detectedTab = useMemo(() => detectDefaultInstallTab(), []);
  const [tab, setTab] = useState<InstallModalTab>(() => initialTab ?? detectedTab);
  const [targetUrlInput, setTargetUrlInput] = useState<string>(defaultUrl);
  const [showUrlEditor, setShowUrlEditor] = useState(false);
  const [githubRepoInput, setGithubRepoInput] = useState<string>('sovatra/CyberVerse-Project');
  const [githubBranchInput, setGithubBranchInput] = useState<string>('main');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [downloadedKey, setDownloadedKey] = useState<string | null>(null);
  const [showScriptPreview, setShowScriptPreview] = useState(false);

  const km = lang === 'km';

  useEffect(() => {
    if (!open) return;
    if (initialTab) setTab(initialTab);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, initialTab, onClose]);

  const urlCheck = useMemo(() => sanitizeInstallUrl(targetUrlInput), [targetUrlInput]);
  const activeUrl = urlCheck.valid ? urlCheck.url : defaultUrl;
  const isPreviewHost = urlCheck.valid && isUnpublishedPreviewUrl(urlCheck.url);

  const repoCheck = useMemo(() => sanitizeGitHubRepoSlug(githubRepoInput), [githubRepoInput]);
  const branchCheck = useMemo(() => sanitizeGitBranch(githubBranchInput), [githubBranchInput]);
  const ghWindowsCmd = useMemo(
    () =>
      repoCheck.valid && branchCheck.valid
        ? buildGitHubWindowsOneLiner(repoCheck.slug, branchCheck.slug)
        : '',
    [repoCheck, branchCheck]
  );
  const ghUnixCmd = useMemo(
    () =>
      repoCheck.valid && branchCheck.valid
        ? buildGitHubUnixOneLiner(repoCheck.slug, branchCheck.slug)
        : '',
    [repoCheck, branchCheck]
  );

  const activeShellSpec = useMemo(() => {
    if (tab === 'powershell' || tab === 'bash' || tab === 'zsh') {
      return getShellInstallSpec(tab, activeUrl);
    }
    return null;
  }, [tab, activeUrl]);

  if (!open || typeof document === 'undefined') return null;

  const primaryOsCards: Array<{
    id: InstallModalTab;
    label: string;
    hint: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'powershell', label: 'Windows', hint: 'PowerShell', icon: Monitor },
    { id: 'bash', label: 'Linux', hint: 'Bash / Fedora', icon: Terminal },
    { id: 'zsh', label: 'macOS', hint: 'Zsh / App', icon: Laptop },
    { id: 'mobile', label: km ? 'ទូរស័ព្ទ' : 'Mobile', hint: 'iOS / Android', icon: Smartphone },
  ];

  const advancedTabs: Array<{
    id: InstallModalTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'github', label: km ? 'GitHub Repo' : 'GitHub Repo', icon: GitBranch },
    { id: 'domain', label: km ? 'Domain ផ្ទាល់ខ្លួន' : 'Own Domain', icon: Globe },
    { id: 'offline', label: km ? 'Build Offline' : 'Offline Build', icon: Package },
  ];

  const handleCopy = async (key: string, text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleDownloadScript = (
    key: string,
    filename: string,
    content: string,
    mimeType: string
  ) => {
    if (!urlCheck.valid) return;
    downloadTextFile(filename, content, mimeType);
    setDownloadedKey(key);
    window.setTimeout(() => setDownloadedKey((prev) => (prev === key ? null : prev)), 2200);
  };

  const offlineCommands = [
    {
      key: 'offline-win',
      label: 'Windows (.exe Installer)',
      command: 'powershell -ExecutionPolicy Bypass -File scripts\\build-windows.ps1',
    },
    {
      key: 'offline-lin',
      label: 'Linux · Fedora / Ubuntu (.AppImage / .deb / .rpm)',
      command: 'bash scripts/build-fedora.sh',
    },
    {
      key: 'offline-mac',
      label: 'macOS (.dmg Apple Silicon & Intel)',
      command: 'bash scripts/build-macos.sh',
    },
  ];

  const showTargetUrlBlock = tab !== 'github' && (showUrlEditor || !urlCheck.valid);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cv-cross-platform-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-950/75 p-0 backdrop-blur-md sm:items-center sm:p-5"
    >
      <div className="lg-glass flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] border border-sky-400/25 bg-[#0A1120]/96 shadow-2xl sm:rounded-[28px]">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <CyberVerseBrandEmblem size={38} />
            <div className="min-w-0">
              <h2
                id="cv-cross-platform-modal-title"
                className="font-display text-base font-semibold text-slate-50 sm:text-lg"
              >
                {km ? 'ដំឡើង CyberVerse លើគ្រប់ឧបករណ៍' : 'Install CyberVerse'}
              </h2>
              <p className="text-xs leading-snug text-slate-400">
                {km
                  ? 'ជ្រើសប្រព័ន្ធប្រតិបត្តិការ — ដំឡើងដោយមិនបាច់ sudo ឬ Admin'
                  : 'Choose your device — clean setup with zero sudo or admin rights'}
              </p>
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

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6">
          {/* Instant Browser PWA Prompt */}
          {canPrompt && onTriggerPrompt && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-400/35 bg-sky-500/12 px-4 py-3 text-xs">
              <div className="flex items-center gap-2.5 text-slate-100">
                <Download className="h-4 w-4 shrink-0 text-sky-400" />
                <span>
                  {km
                    ? 'Browser នេះអាចដំឡើង CyberVerse ជា App ផ្ទាល់ភ្លាមៗ'
                    : 'Your browser can install CyberVerse as an app right now'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void onTriggerPrompt().then((ok) => ok && onClose())}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{km ? 'ដំឡើងឥឡូវ' : 'Install Now'}</span>
              </button>
            </div>
          )}

          {/* Primary 4 OS Cards */}
          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              {km ? 'ជ្រើសឧបករណ៍របស់អ្នក' : 'Select Your Device'}
            </p>
            <div
              role="tablist"
              aria-label={km ? 'ជ្រើសរើសប្រព័ន្ធប្រតិបត្តិការ' : 'Choose platform installer'}
              className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
            >
              {primaryOsCards.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                const isDetected = item.id === detectedTab;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setTab(item.id);
                      setShowScriptPreview(false);
                    }}
                    className={`relative flex flex-col items-start gap-2 rounded-2xl border p-3.5 text-left transition-all ${
                      active
                        ? 'border-sky-400/60 bg-sky-500/18 text-slate-50 shadow-sm ring-1 ring-inset ring-sky-400/30'
                        : 'lg-glass-subtle text-slate-300 hover:border-sky-400/30 hover:text-slate-100'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <Icon className={`h-5 w-5 ${active ? 'text-sky-300' : 'text-slate-400'}`} />
                      {isDetected && (
                        <span className="text-[10px] font-medium text-sky-400">
                          {km ? 'ឧបករណ៍នេះ' : 'Detected'}
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-semibold leading-tight">{item.label}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{item.hint}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Compact Secondary Row */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {advancedTabs.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setTab(item.id);
                        setShowScriptPreview(false);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-sky-500/20 text-sky-200 ring-1 ring-inset ring-sky-400/35'
                          : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {tab !== 'github' && (
                <button
                  type="button"
                  onClick={() => setShowUrlEditor((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium text-slate-400 transition-colors hover:bg-white/5 hover:text-sky-300 whitespace-nowrap"
                >
                  <Settings2 className="h-3.5 w-3.5" />
                  <span>{showTargetUrlBlock ? (km ? 'លាក់ URL' : 'Hide URL') : km ? 'កែ URL' : 'Target URL'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Collapsible Target URL Editor */}
          {showTargetUrlBlock && (
            <div className="lg-glass-subtle space-y-2 rounded-2xl p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="cv-install-target-url"
                  className="text-xs font-semibold text-slate-200"
                >
                  {km ? 'URL កម្មវិធីគោលដៅ' : 'Target App URL'}
                </label>
                {targetUrlInput !== defaultUrl && (
                  <button
                    type="button"
                    onClick={() => setTargetUrlInput(defaultUrl)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-400 hover:text-sky-300"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>{km ? 'ប្រើ URL ដើមវិញ' : 'Reset'}</span>
                  </button>
                )}
              </div>
              <input
                id="cv-install-target-url"
                type="url"
                value={targetUrlInput}
                onChange={(e) => setTargetUrlInput(e.target.value)}
                placeholder="https://sec.yourdomain.com"
                spellCheck={false}
                autoComplete="off"
                className={`lg-glass-input w-full rounded-xl px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                  urlCheck.valid ? 'focus:ring-sky-400/40' : 'ring-1 ring-red-500/70 focus:ring-red-400/50'
                }`}
              />
              {!urlCheck.valid && (
                <p role="alert" className="text-[11px] font-medium text-red-400">
                  {km
                    ? 'សូមបញ្ចូល URL ត្រឹមត្រូវដែលចាប់ផ្តើមដោយ https:// ឬ http://'
                    : 'Enter a valid URL starting with https:// or http:// (no spaces or shell characters).'}
                </p>
              )}
            </div>
          )}

          {/* Subtle preview-host hint */}
          {tab !== 'github' && isPreviewHost && (
            <div className="flex items-start gap-2 rounded-2xl border border-amber-500/30 bg-amber-950/20 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-200">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>
                {km
                  ? 'ចុច Publish ក្នុង AI Studio ជាមុនសិនដើម្បីឱ្យ Link ដំណើរការ ឬចុច "កែ URL" ដើម្បីដាក់ Domain ផ្ទាល់ខ្លួន។'
                  : 'Publish once in AI Studio so this shared URL opens cleanly — or click "Target URL" above to use your own domain.'}
              </span>
            </div>
          )}

          {/* Active Platform Details Card */}
          <div className="lg-glass-subtle space-y-4 rounded-2xl p-4 text-xs leading-relaxed text-slate-300 sm:p-5">
            {activeShellSpec && (
              <>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-100">
                      {activeShellSpec.osName}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {activeShellSpec.id === 'powershell' &&
                        (km
                          ? 'បង្កើត Shortcut លើ Desktop & Start Menu ជា Standalone App (មិនបាច់ Admin)។'
                          : 'Adds Desktop & Start Menu shortcuts in standalone app mode — no Admin needed.')}
                      {activeShellSpec.id === 'bash' &&
                        (km
                          ? 'គាំទ្រ Fedora, Ubuntu, Debian, Arch — បង្កើត Launcher ក្នុងម៉ឺនុយ Apps (មិនបាច់ sudo)។'
                          : 'Works on Fedora, Ubuntu, Debian, and Arch — adds an app launcher with zero sudo.')}
                      {activeShellSpec.id === 'zsh' &&
                        (km
                          ? 'បង្កើត ~/Applications/CyberVerse.app បើកតាម Spotlight ឬ Launchpad។'
                          : 'Creates ~/Applications/CyberVerse.app ready to launch from Spotlight.')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={!urlCheck.valid}
                      onClick={() =>
                        void handleCopy(`${activeShellSpec.id}-oneline`, activeShellSpec.oneLineCommand)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                    >
                      {copiedKey === `${activeShellSpec.id}-oneline` ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>{km ? 'បានចម្លង' : 'Copied'}</span>
                        </>
                      ) : (
                        <>
                          <Clipboard className="h-3.5 w-3.5" />
                          <span>{km ? 'ចម្លង Command' : 'Copy Command'}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={!urlCheck.valid}
                      onClick={() =>
                        handleDownloadScript(
                          `${activeShellSpec.id}-file`,
                          activeShellSpec.scriptFilename,
                          activeShellSpec.scriptContent,
                          activeShellSpec.mimeType
                        )
                      }
                      className="lg-glass-button inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-100 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                    >
                      {downloadedKey === `${activeShellSpec.id}-file` ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span>{km ? 'បានទាញយក' : 'Saved'}</span>
                        </>
                      ) : (
                        <>
                          <FileDown className="h-3.5 w-3.5 text-sky-400" />
                          <span>{activeShellSpec.scriptFilename}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* One-Liner Box */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium text-slate-300">
                    {km
                      ? `ជំហាន ១ · បើក ${activeShellSpec.shellName} រួចបិទភ្ជាប់ Command នេះ`
                      : `Step 1 · Open ${activeShellSpec.shellName} and paste this command`}
                  </span>
                  <pre className="block max-h-24 overflow-auto whitespace-pre-wrap break-all rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2.5 font-mono text-[11px] leading-relaxed text-sky-300">
                    <code>{activeShellSpec.oneLineCommand}</code>
                  </pre>
                </div>

                {/* Offline Script Run Box */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-300">
                      {km
                        ? `ជំហាន ២ · ឬដំណើរការឯកសារ ${activeShellSpec.scriptFilename} ដែលបានទាញយក`
                        : `Step 2 · Or run the downloaded ${activeShellSpec.scriptFilename}`}
                    </span>
                    <button
                      type="button"
                      disabled={!urlCheck.valid}
                      onClick={() =>
                        void handleCopy(
                          `${activeShellSpec.id}-run`,
                          activeShellSpec.runDownloadedCommand
                        )
                      }
                      className="text-[11px] font-medium text-sky-400 hover:text-sky-300 disabled:opacity-45"
                    >
                      {copiedKey === `${activeShellSpec.id}-run` ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លង' : 'Copy'}
                    </button>
                  </div>
                  <pre className="overflow-x-auto whitespace-pre rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2 font-mono text-[11px] text-slate-200">
                    <code>{activeShellSpec.runDownloadedCommand}</code>
                  </pre>
                </div>

                {/* Footer Controls: Inspect Source + Uninstall */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    aria-expanded={showScriptPreview}
                    onClick={() => setShowScriptPreview((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium text-sky-400 hover:text-sky-300"
                  >
                    {showScriptPreview ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    <span>
                      {showScriptPreview
                        ? km
                          ? 'លាក់កូដពេញ'
                          : 'Hide source'
                        : km
                          ? 'ពិនិត្យកូដ Script ពេញ'
                          : 'Inspect script source'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(
                        `${activeShellSpec.id}-uninstall`,
                        activeShellSpec.uninstallCommand
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400 transition-colors hover:text-slate-100"
                  >
                    {copiedKey === `${activeShellSpec.id}-uninstall` ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {copiedKey === `${activeShellSpec.id}-uninstall`
                        ? km
                          ? 'បានចម្លង Uninstall'
                          : 'Uninstall copied'
                        : km
                          ? 'ចម្លង Uninstall'
                          : 'Copy uninstall'}
                    </span>
                  </button>
                </div>

                {showScriptPreview && (
                  <pre className="max-h-48 overflow-auto whitespace-pre rounded-xl border border-white/10 bg-slate-950/70 p-3 font-mono text-[11px] leading-relaxed text-slate-200">
                    <code>{activeShellSpec.scriptContent}</code>
                  </pre>
                )}
              </>
            )}

            {tab === 'github' && (
              <div className="space-y-4" data-testid="github-install-panel">
                <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-950/20 px-3.5 py-2.5 text-[11px] leading-relaxed text-emerald-200">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    {km
                      ? 'បញ្ចូល GitHub repo (owner/repo) របស់អ្នកដើម្បីបង្កើត Command Clone, ពិនិត្យ Firewall ដោយសុវត្ថិភាព និងដំឡើងផ្ទាល់។'
                      : 'Enter your GitHub owner/repo below to generate a safe installer that asks permission and checks firewall status first.'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="space-y-1 sm:col-span-2">
                    <label htmlFor="cv-github-repo" className="block text-[11px] font-medium text-slate-300">
                      GitHub Repository
                    </label>
                    <input
                      id="cv-github-repo"
                      type="text"
                      value={githubRepoInput}
                      onChange={(e) => setGithubRepoInput(e.target.value)}
                      placeholder="sovatra/CyberVerse-Project"
                      spellCheck={false}
                      autoComplete="off"
                      className="lg-glass-input w-full rounded-xl px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="cv-github-branch" className="block text-[11px] font-medium text-slate-300">
                      Branch
                    </label>
                    <input
                      id="cv-github-branch"
                      type="text"
                      value={githubBranchInput}
                      onChange={(e) => setGithubBranchInput(e.target.value)}
                      placeholder="main"
                      spellCheck={false}
                      autoComplete="off"
                      className="lg-glass-input w-full rounded-xl px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
                    />
                  </div>
                </div>

                {(!repoCheck.valid || !branchCheck.valid) && (
                  <p role="alert" className="text-[11px] font-medium text-red-400">
                    {!repoCheck.valid
                      ? 'Use owner/repo (e.g. alice/cyberverse) or a valid GitHub URL.'
                      : 'Invalid branch name.'}
                  </p>
                )}

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-200">Linux & macOS (Bash / Zsh)</span>
                      <button
                        type="button"
                        disabled={!ghUnixCmd}
                        onClick={() => void handleCopy('gh-unix', ghUnixCmd)}
                        className="text-[11px] font-medium text-sky-400 hover:text-sky-300 disabled:opacity-45"
                      >
                        {copiedKey === 'gh-unix' ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លង' : 'Copy'}
                      </button>
                    </div>
                    <pre className="overflow-x-auto whitespace-pre rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2.5 font-mono text-[11px] text-sky-300">
                      <code>{ghUnixCmd || 'Enter a valid owner/repo above'}</code>
                    </pre>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-200">Windows 10 / 11 (PowerShell)</span>
                      <button
                        type="button"
                        disabled={!ghWindowsCmd}
                        onClick={() => void handleCopy('gh-win', ghWindowsCmd)}
                        className="text-[11px] font-medium text-sky-400 hover:text-sky-300 disabled:opacity-45"
                      >
                        {copiedKey === 'gh-win' ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លង' : 'Copy'}
                      </button>
                    </div>
                    <pre className="overflow-x-auto whitespace-pre rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2.5 font-mono text-[11px] text-sky-300">
                      <code>{ghWindowsCmd || 'Enter a valid owner/repo above'}</code>
                    </pre>
                  </div>

                  <p className="rounded-xl border border-emerald-500/20 bg-emerald-950/20 px-3 py-2 text-[11px] text-emerald-200">
                    {km
                      ? 'បន្ទាប់ពី Update លើ Fedora / Ubuntu / Arch / macOS៖ ដំណើរការ ~/.local/bin/cyberverse --restart ដើម្បីបើក Local Diagnostics API ថ្មីបំផុតលើ http://127.0.0.1:3000។'
                      : 'After updating on Fedora, Ubuntu, Arch, or macOS, run ~/.local/bin/cyberverse --restart so the newest local diagnostics backend binds to http://127.0.0.1:3000.'}
                  </p>
                </div>
              </div>
            )}

            {tab === 'mobile' && (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4 space-y-2.5">
                  <h3 className="font-display text-sm font-semibold text-slate-100">
                    iPhone & iPad (Safari)
                  </h3>
                  <ol className="list-decimal space-y-1.5 pl-4 text-slate-300">
                    <li>{km ? 'បើក CyberVerse ក្នុង Safari។' : 'Open CyberVerse in Safari.'}</li>
                    <li>{km ? 'ចុចប៊ូតុង Share។' : 'Tap the Share icon in the toolbar.'}</li>
                    <li>{km ? 'ជ្រើស “Add to Home Screen” រួចចុច Add។' : 'Select “Add to Home Screen” and tap Add.'}</li>
                  </ol>
                </div>

                <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4 space-y-2.5">
                  <h3 className="font-display text-sm font-semibold text-slate-100">
                    Android (Chrome / Edge)
                  </h3>
                  <ol className="list-decimal space-y-1.5 pl-4 text-slate-300">
                    <li>{km ? 'បើក CyberVerse ក្នុង Chrome ឬ Edge។' : 'Open CyberVerse in Chrome or Edge.'}</li>
                    <li>{km ? 'ចុចម៉ឺនុយ (⋮) នៅជ្រុងលើស្តាំ។' : 'Tap the three-dot menu (⋮) in the corner.'}</li>
                    <li>{km ? 'ចុច “Install app” ឬ “Add to Home screen”។' : 'Tap “Install app” or “Add to Home screen”.'}</li>
                  </ol>
                </div>
              </div>
            )}

            {tab === 'domain' && (
              <div className="space-y-3">
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  {km ? 'ភ្ជាប់ Domain ផ្ទាល់ខ្លួនរបស់អ្នក' : 'Use Your Own Domain'}
                </h3>
                <ol className="list-decimal space-y-2 pl-4 text-slate-300">
                  <li>{km ? 'Deploy គម្រោងទៅ Cloud Run, Firebase Hosting ឬ VPS។' : 'Deploy the app to Cloud Run, Firebase Hosting, or your VPS.'}</li>
                  <li>{km ? 'ចង្អុល DNS CNAME / A Record ទៅ Host របស់អ្នក។' : 'Point a DNS CNAME or A record from your subdomain.'}</li>
                  <li>{km ? 'បន្ថែម Domain ក្នុង Firebase Auth → Authorized domains។' : 'Add the domain under Firebase Auth → Authorized domains.'}</li>
                </ol>
              </div>
            )}

            {tab === 'offline' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-400/35 bg-sky-500/10 px-3.5 py-2.5 text-[11px] text-sky-100">
                  <span>
                    {km
                      ? 'សម្រាប់ Fedora Workstation: Build ជា .rpm (dnf install) ឬ .AppImage ផ្ទាល់តាម Desktop App Packager។'
                      : 'Fedora Workstation: Build native .rpm (dnf install) or .AppImage via the Desktop App Packager.'}
                  </span>
                  {onOpenPackager && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPackager();
                      }}
                      className="rounded-lg bg-sky-500 px-3 py-1 font-semibold text-slate-950 hover:bg-sky-400"
                    >
                      {km ? 'បើក Desktop Packager' : 'Open Desktop Packager'}
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-400">
                  {km
                    ? 'ដំណើរការក្នុង Folder គម្រោង CyberVerse ដែលបានពន្លារួច (package.json)៖'
                    : 'Run inside your extracted CyberVerse project directory (containing package.json):'}
                </p>
                {offlineCommands.map((item) => (
                  <div key={item.key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-200">{item.label}</span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(item.key, item.command)}
                        className="text-[11px] font-medium text-sky-400 hover:text-sky-300"
                      >
                        {copiedKey === item.key ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លង' : 'Copy'}
                      </button>
                    </div>
                    <pre className="overflow-x-auto whitespace-pre rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2 font-mono text-[11px] text-sky-300">
                      <code>{item.command}</code>
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
