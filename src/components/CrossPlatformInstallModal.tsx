import { useEffect, useMemo, useState } from 'react';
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

export type InstallModalTab = ShellPlatformId | 'github' | 'mobile' | 'domain' | 'offline';

export interface CrossPlatformInstallModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  canPrompt?: boolean;
  onTriggerPrompt?: () => Promise<boolean>;
  initialTab?: InstallModalTab;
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
}: CrossPlatformInstallModalProps) {
  const defaultUrl = useMemo(() => resolveInstallAppUrl(), []);
  const [tab, setTab] = useState<InstallModalTab>(() => initialTab ?? detectDefaultInstallTab());
  const [targetUrlInput, setTargetUrlInput] = useState<string>(defaultUrl);
  const [githubRepoInput, setGithubRepoInput] = useState<string>('your-username/cyberverse');
  const [githubBranchInput, setGithubBranchInput] = useState<string>('main');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [downloadedKey, setDownloadedKey] = useState<string | null>(null);
  const [showScriptPreview, setShowScriptPreview] = useState(false);

  const km = lang === 'km';

  useEffect(() => {
    if (!open) return;
    if (initialTab) setTab(initialTab);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, initialTab, onClose]);

  const urlCheck = useMemo(() => sanitizeInstallUrl(targetUrlInput), [targetUrlInput]);
  const activeUrl = urlCheck.valid ? urlCheck.url : defaultUrl;
  const isPreviewHost = urlCheck.valid && isUnpublishedPreviewUrl(urlCheck.url);

  const repoCheck = useMemo(() => sanitizeGitHubRepoSlug(githubRepoInput), [githubRepoInput]);
  const branchCheck = useMemo(() => sanitizeGitBranch(githubBranchInput), [githubBranchInput]);
  const ghWindowsCmd = useMemo(
    () => (repoCheck.valid && branchCheck.valid ? buildGitHubWindowsOneLiner(repoCheck.slug, branchCheck.slug) : ''),
    [repoCheck, branchCheck]
  );
  const ghUnixCmd = useMemo(
    () => (repoCheck.valid && branchCheck.valid ? buildGitHubUnixOneLiner(repoCheck.slug, branchCheck.slug) : ''),
    [repoCheck, branchCheck]
  );

  const activeShellSpec = useMemo(() => {
    if (tab === 'powershell' || tab === 'bash' || tab === 'zsh') {
      return getShellInstallSpec(tab, activeUrl);
    }
    return null;
  }, [tab, activeUrl]);

  if (!open) return null;

  const tabs: Array<{
    id: InstallModalTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'github', label: 'GitHub', icon: GitBranch },
    { id: 'powershell', label: 'PowerShell', icon: Monitor },
    { id: 'bash', label: 'Bash (Linux)', icon: Terminal },
    { id: 'zsh', label: 'Zsh (macOS)', icon: Laptop },
    { id: 'mobile', label: km ? 'ទូរស័ព្ទ' : 'Mobile', icon: Smartphone },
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

  const renderUrlValidationMessage = () => {
    if (urlCheck.valid) return null;
    if (urlCheck.reason === 'unsafe_chars') {
      return km
        ? 'URL មិនអាចមានចន្លោះ ឬសញ្ញាពិសេសដូចជា quotes, ;, |, $, & ឡើយ។'
        : 'URL cannot contain spaces, quotes, or shell characters (;, |, $, &, <, >).';
    }
    return km
      ? 'សូមបញ្ចូល URL ដែលចាប់ផ្តើមដោយ https:// ឬ http://'
      : 'Enter a valid URL starting with https:// or http://';
  };

  const offlineCommands = [
    {
      key: 'offline-win',
      label: km ? 'Windows (.exe Installer)' : 'Windows (.exe Installer)',
      command: 'powershell -ExecutionPolicy Bypass -File scripts\\build-windows.ps1',
    },
    {
      key: 'offline-lin',
      label: km ? 'Linux · Fedora / Ubuntu (.AppImage / .deb / .rpm)' : 'Linux · Fedora / Ubuntu (.AppImage / .deb / .rpm)',
      command: 'bash scripts/build-fedora.sh',
    },
    {
      key: 'offline-mac',
      label: km ? 'macOS (.dmg Apple Silicon & Intel)' : 'macOS (.dmg Apple Silicon & Intel)',
      command: 'bash scripts/build-macos.sh',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cv-cross-platform-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 sm:p-5 backdrop-blur-sm"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#0E1626] shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-800/80 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="cv-cross-platform-modal-title"
              className="font-display text-lg font-semibold text-slate-50"
            >
              {km
                ? 'ដំឡើង CyberVerse លើគ្រប់ប្រព័ន្ធ'
                : 'Cross-Platform Install'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              {km
                ? 'ជ្រើសរើស Script តែ 1 ចុចសម្រាប់ PowerShell (Windows), Bash (Linux), ឬ Zsh (macOS) — ប្រើបានភ្លាមៗពី Folder ណាក៏បាន ដោយមិនបាច់ទាញ ZIP ឬ sudo។'
                : 'One-click installer scripts for PowerShell (Windows), Bash (Linux/Fedora/Ubuntu), and Zsh (macOS). Run from any folder with zero ZIP export, npm build, or sudo.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={km ? 'បិទ' : 'Close'}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 space-y-4">
          {/* Instant Browser PWA Prompt */}
          {canPrompt && onTriggerPrompt && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-700/40 bg-sky-950/20 px-3.5 py-2.5 text-xs">
              <span className="text-slate-200">
                {km
                  ? 'Browser នេះគាំទ្រការដំឡើងផ្ទាល់ភ្លាមៗ (1-Click)។'
                  : 'Your browser supports instant 1-click installation.'}
              </span>
              <button
                type="button"
                onClick={() => void onTriggerPrompt().then((ok) => ok && onClose())}
                className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{km ? 'ដំឡើងឥឡូវ' : 'Install Now'}</span>
              </button>
            </div>
          )}

          {/* Target App URL Control (shown for hosted shortcut tabs) */}
          {tab !== 'github' && (
          <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="cv-install-target-url"
                className="text-xs font-semibold text-slate-200"
              >
                {km ? 'URL កម្មវិធីគោលដៅ (Target App URL)' : 'Target App URL'}
              </label>
              {targetUrlInput !== defaultUrl && (
                <button
                  type="button"
                  onClick={() => setTargetUrlInput(defaultUrl)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-400 hover:text-sky-300"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>{km ? 'ប្រើ URL ដើមវិញ' : 'Reset to default URL'}</span>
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
              className={`w-full rounded-md border bg-[#111827] px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                urlCheck.valid
                  ? 'border-slate-700 focus:border-sky-500 focus:ring-sky-500/30'
                  : 'border-red-700/70 focus:border-red-500 focus:ring-red-500/30'
              }`}
            />
            {!urlCheck.valid && (
              <p role="alert" className="text-[11px] font-medium text-red-400">
                {renderUrlValidationMessage()}
              </p>
            )}
            {isPreviewHost && (
              <div className="flex items-start gap-2 rounded-md border border-amber-700/45 bg-amber-950/20 px-2.5 py-2 text-[11px] leading-relaxed text-amber-200">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>
                  {km
                    ? 'Link នេះត្រូវចុច Publish ក្នុង AI Studio ជាមុនសិន ដើម្បីកុំឱ្យចេញ HTTP 404 ពេលបើកអែប។ អ្នកក៏អាចដាក់ Domain ផ្ទាល់ខ្លួនខាងលើបានដែរ។'
                    : 'Publish your app once in AI Studio so this shared URL loads instead of HTTP 404—or paste your own deployed domain above.'}
                </span>
              </div>
            )}
          </div>
          )}

          {/* Platform Tabs */}
          <div
            role="tablist"
            aria-label={km ? 'ជ្រើសរើសប្រព័ន្ធប្រតិបត្តិការ' : 'Choose platform installer'}
            className="flex flex-wrap gap-1.5"
          >
            {tabs.map((item) => {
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
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-sky-500/15 text-sky-300 ring-1 ring-inset ring-sky-500/40'
                      : 'bg-[#0B1120] text-slate-400 border border-slate-800 hover:bg-slate-800 hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Active Tab Panel */}
          <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-4 text-xs leading-relaxed text-slate-300 space-y-4">
            {activeShellSpec && (
              <>
                <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100">
                      {activeShellSpec.osName}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {activeShellSpec.id === 'powershell' &&
                        (km
                          ? 'ទាញយក Icon ពិត និងបង្កើត Shortcut លើ Desktop + Start Menu ដោយមិនបាច់ Admin។'
                          : 'Downloads the CyberVerse .ico and adds Desktop + Start Menu shortcuts in standalone app mode (no Admin needed).')}
                      {activeShellSpec.id === 'bash' &&
                        (km
                          ? 'ដំណើរការលើ Fedora, Ubuntu, Debian, និង Arch — បង្កើត Launcher ក្នុងម៉ឺនុយ Apps ដោយមិនបាច់ sudo។'
                          : 'Works on Fedora, Ubuntu, Debian, and Arch—creates a desktop launcher in your Apps menu with no sudo and safe icon fallback.')}
                      {activeShellSpec.id === 'zsh' &&
                        (km
                          ? 'បង្កើត ~/Applications/CyberVerse.app ភ្លាមៗ — បើកបានតាម Spotlight ឬ Launchpad។'
                          : 'Creates ~/Applications/CyberVerse.app using Chrome/Brave/Edge app mode (or Safari fallback) so it launches from Spotlight.')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={!urlCheck.valid}
                      onClick={() =>
                        void handleCopy(`${activeShellSpec.id}-oneline`, activeShellSpec.oneLineCommand)
                      }
                      className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                    >
                      {copiedKey === `${activeShellSpec.id}-oneline` ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>{km ? 'បានចម្លង!' : 'Copied!'}</span>
                        </>
                      ) : (
                        <>
                          <Clipboard className="h-3.5 w-3.5" />
                          <span>{km ? 'ចម្លង One-Liner' : 'Copy One-Liner'}</span>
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
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                    >
                      {downloadedKey === `${activeShellSpec.id}-file` ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span>{km ? 'បានទាញយក!' : 'Saved!'}</span>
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

                {/* One-Line Command Preview */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-200">
                      {km
                        ? `1) បើក ${activeShellSpec.shellName} រួចបិទភ្ជាប់ពាក្យបញ្ជានេះ`
                        : `1) Paste into ${activeShellSpec.shellName} (any folder)`}
                    </span>
                  </div>
                  <pre className="block max-h-28 overflow-auto whitespace-pre-wrap break-all rounded-md border border-slate-800 bg-[#111827] px-3 py-2.5 font-mono text-[11px] leading-relaxed text-sky-300">
                    <code>{activeShellSpec.oneLineCommand}</code>
                  </pre>
                </div>

                {/* Downloaded Script Execution */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-200">
                      {km
                        ? `2) ឬទាញយក ${activeShellSpec.scriptFilename} ហើយដំណើរការ`
                        : `2) Or run the downloaded ${activeShellSpec.scriptFilename}`}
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
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-700 bg-[#111827] px-2 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:bg-slate-800 disabled:opacity-45"
                    >
                      {copiedKey === `${activeShellSpec.id}-run` ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Clipboard className="h-3 w-3" />
                      )}
                      <span>{copiedKey === `${activeShellSpec.id}-run` ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លង' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="overflow-x-auto whitespace-pre rounded-md border border-slate-800 bg-[#111827] px-3 py-2 font-mono text-[11px] text-slate-200">
                    <code>{activeShellSpec.runDownloadedCommand}</code>
                  </pre>
                </div>

                {/* Collapsible Full Script Inspection */}
                <div className="border-t border-slate-800/80 pt-3">
                  <button
                    type="button"
                    aria-expanded={showScriptPreview}
                    onClick={() => setShowScriptPreview((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 hover:text-sky-300"
                  >
                    {showScriptPreview ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {showScriptPreview
                        ? km
                          ? 'លាក់កូដ Script ពេញ'
                          : 'Hide full script source'
                        : km
                          ? `មើលកូដ ${activeShellSpec.scriptFilename} ពេញ`
                          : `Inspect full ${activeShellSpec.scriptFilename} source`}
                    </span>
                  </button>
                  {showScriptPreview && (
                    <pre className="mt-2 max-h-56 overflow-auto whitespace-pre rounded-md border border-slate-800 bg-[#111827] p-3 font-mono text-[11px] leading-relaxed text-slate-200">
                      <code>{activeShellSpec.scriptContent}</code>
                    </pre>
                  )}
                </div>

                {/* Clean Uninstall Row */}
                <div className="border-t border-slate-800/80 pt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <Trash2 className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                    <span>
                      {km
                        ? 'ចង់លុប Shortcut នេះវិញពេលក្រោយ?'
                        : 'Need to remove this shortcut cleanly later?'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(
                        `${activeShellSpec.id}-uninstall`,
                        activeShellSpec.uninstallCommand
                      )
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-slate-700 bg-[#111827] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:bg-slate-800 whitespace-nowrap"
                  >
                    {copiedKey === `${activeShellSpec.id}-uninstall` ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        <span>{km ? 'បានចម្លង Uninstall' : 'Copied Uninstall'}</span>
                      </>
                    ) : (
                      <>
                        <Clipboard className="h-3 w-3" />
                        <span>{km ? 'ចម្លងពាក្យបញ្ជា Uninstall' : 'Copy Uninstall Command'}</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            )}

            {tab === 'github' && (
              <div className="space-y-4" data-testid="github-install-panel">
                <div className="flex items-start gap-2.5 rounded-md border border-emerald-700/45 bg-emerald-950/20 px-3 py-2.5 text-[11px] leading-relaxed text-emerald-200">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    {km
                      ? 'បន្ទាប់ពីចុចប៊ូតុង GitHub ក្នុង Chat ដើម្បី Push កូដឡើង GitHub របស់អ្នក សូមបញ្ចូល owner/repo ខាងក្រោម។ ពាក្យបញ្ជាទាំងនេះនឹងស្នើសុំការអនុញ្ញាតពីអ្នកមុនដំឡើង និងពិនិត្យ Firewall ដោយមិនកែប្រែច្បាប់ឡើយ។'
                      : 'After pushing this project to your GitHub repo using the GitHub button in chat, enter your owner/repo below. Each command asks explicit device permission first and performs a read-only firewall check before building and installing locally.'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label htmlFor="cv-github-repo" className="block text-[11px] font-semibold text-slate-200">
                      {km ? 'GitHub Repository (owner/repo)' : 'GitHub Repository (owner/repo)'}
                    </label>
                    <input
                      id="cv-github-repo"
                      type="text"
                      value={githubRepoInput}
                      onChange={(e) => setGithubRepoInput(e.target.value)}
                      placeholder="username/cyberverse"
                      spellCheck={false}
                      autoComplete="off"
                      className={`w-full rounded-md border bg-[#111827] px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                        repoCheck.valid
                          ? 'border-slate-700 focus:border-sky-500 focus:ring-sky-500/30'
                          : 'border-red-700/70 focus:border-red-500 focus:ring-red-500/30'
                      }`}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="cv-github-branch" className="block text-[11px] font-semibold text-slate-200">
                      {km ? 'Branch' : 'Branch'}
                    </label>
                    <input
                      id="cv-github-branch"
                      type="text"
                      value={githubBranchInput}
                      onChange={(e) => setGithubBranchInput(e.target.value)}
                      placeholder="main"
                      spellCheck={false}
                      autoComplete="off"
                      className={`w-full rounded-md border bg-[#111827] px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                        branchCheck.valid
                          ? 'border-slate-700 focus:border-sky-500 focus:ring-sky-500/30'
                          : 'border-red-700/70 focus:border-red-500 focus:ring-red-500/30'
                      }`}
                    />
                  </div>
                </div>

                {(!repoCheck.valid || !branchCheck.valid) && (
                  <p role="alert" className="text-[11px] font-medium text-red-400">
                    {!repoCheck.valid
                      ? km
                        ? 'ទម្រង់ Repository មិនត្រឹមត្រូវ។ សូមប្រើ owner/repo (ឧទាហរណ៍ alice/cyberverse)។'
                        : 'Invalid repository format. Use owner/repo (e.g. alice/cyberverse) or a valid https://github.com/owner/repo URL.'
                      : km
                        ? 'ឈ្មោះ Branch មិនត្រឹមត្រូវ។'
                        : 'Invalid branch name.'}
                  </p>
                )}

                <div className="space-y-3">
                  {/* Linux (All Distros) & macOS */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-200">
                        {km
                          ? 'Linux (Fedora / Ubuntu / Debian / Arch / openSUSE / Alpine) & macOS'
                          : 'Linux (All Distros) & macOS (Bash / Zsh)'}
                      </span>
                      <button
                        type="button"
                        disabled={!ghUnixCmd}
                        onClick={() => void handleCopy('gh-unix', ghUnixCmd)}
                        className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-700 bg-[#111827] px-2.5 py-1 text-[11px] font-medium text-sky-300 transition-colors hover:bg-slate-800 disabled:opacity-45"
                      >
                        {copiedKey === 'gh-unix' ? (
                          <Check className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <Clipboard className="h-3 w-3" />
                        )}
                        <span>{copiedKey === 'gh-unix' ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លង' : 'Copy'}</span>
                      </button>
                    </div>
                    <pre className="block overflow-x-auto whitespace-pre rounded-md border border-slate-800 bg-[#111827] px-3 py-2.5 font-mono text-[11px] leading-relaxed text-sky-300">
                      <code>{ghUnixCmd || 'Enter a valid owner/repo above'}</code>
                    </pre>
                  </div>

                  {/* Windows PowerShell */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-200">
                        {km ? 'Windows 10 / 11 (PowerShell)' : 'Windows 10 / 11 (PowerShell)'}
                      </span>
                      <button
                        type="button"
                        disabled={!ghWindowsCmd}
                        onClick={() => void handleCopy('gh-win', ghWindowsCmd)}
                        className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-700 bg-[#111827] px-2.5 py-1 text-[11px] font-medium text-sky-300 transition-colors hover:bg-slate-800 disabled:opacity-45"
                      >
                        {copiedKey === 'gh-win' ? (
                          <Check className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <Clipboard className="h-3 w-3" />
                        )}
                        <span>{copiedKey === 'gh-win' ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លង' : 'Copy'}</span>
                      </button>
                    </div>
                    <pre className="block overflow-x-auto whitespace-pre rounded-md border border-slate-800 bg-[#111827] px-3 py-2.5 font-mono text-[11px] leading-relaxed text-sky-300">
                      <code>{ghWindowsCmd || 'Enter a valid owner/repo above'}</code>
                    </pre>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400">
                  {km
                    ? 'តម្រូវឱ្យមាន git និង Node.js (npm) លើម៉ាស៊ីន។ Script នឹង clone កូដផ្ទាល់ពី GitHub, build app ក្នុង ~/.local/share/cyberverse-app (ឬ %LOCALAPPDATA%\\CyberVerse) និងបង្កើត Launcher ក្នុងម៉ឺនុយ Apps ដោយមិនបាច់ sudo/Admin។'
                    : 'Requires git and Node.js (npm). Clones directly from your GitHub repository into ~/.local/share/cyberverse-app (or %LOCALAPPDATA%\\CyberVerse), builds locally, and creates a native desktop/menu launcher with no sudo or Admin rights required.'}
                </p>
              </div>
            )}

            {tab === 'mobile' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-md border border-slate-800 bg-[#111827] p-3.5 space-y-2">
                  <h3 className="font-semibold text-slate-100">
                    {km ? 'iPhone & iPad (Safari)' : 'iPhone & iPad (Safari)'}
                  </h3>
                  <ol className="list-decimal space-y-1.5 pl-4 text-slate-300">
                    <li>
                      {km
                        ? 'បើក CyberVerse ក្នុង Safari លើ iPhone ឬ iPad។'
                        : 'Open CyberVerse in Safari on your iPhone or iPad.'}
                    </li>
                    <li>
                      {km
                        ? 'ចុចប៊ូតុង Share (ប្រអប់មានព្រួញឡើងលើ)។'
                        : 'Tap the Share icon in the Safari toolbar.'}
                    </li>
                    <li>
                      {km
                        ? 'ជ្រើស “Add to Home Screen” រួចចុច Add។'
                        : 'Choose “Add to Home Screen”, then tap Add.'}
                    </li>
                  </ol>
                </div>

                <div className="rounded-md border border-slate-800 bg-[#111827] p-3.5 space-y-2">
                  <h3 className="font-semibold text-slate-100">
                    {km ? 'Android (Chrome / Edge)' : 'Android (Chrome / Edge)'}
                  </h3>
                  <ol className="list-decimal space-y-1.5 pl-4 text-slate-300">
                    <li>
                      {km
                        ? 'បើក CyberVerse ក្នុង Chrome, Edge ឬ Samsung Internet។'
                        : 'Open CyberVerse in Chrome, Edge, or Samsung Internet.'}
                    </li>
                    <li>
                      {km
                        ? 'ចុច Menu (ចំណុច 3) នៅខាងលើស្តាំ។'
                        : 'Tap the three-dot menu in the top-right corner.'}
                    </li>
                    <li>
                      {km
                        ? 'ចុច “Install app” ឬ “Add to Home screen”។'
                        : 'Tap “Install app” or “Add to Home screen”.'}
                    </li>
                  </ol>
                </div>
              </div>
            )}

            {tab === 'domain' && (
              <div className="space-y-3">
                <h3 className="font-semibold text-slate-100">
                  {km
                    ? 'ភ្ជាប់ Domain ផ្ទាល់ខ្លួនរបស់អ្នកពេលណាក៏បាន'
                    : 'Attach Your Own Domain Whenever Ready'}
                </h3>
                <p className="text-slate-400">
                  {km
                    ? 'អ្នកអាចប្រើ Link បច្ចុប្បន្នបានភ្លាមៗ ដោយមិនបាច់ទិញ Domain ថ្មី។ ពេលចង់ដាក់លើ Domain ផ្ទាល់ខ្លួន៖'
                    : 'Keep using the current link right now at zero extra cost. When moving to your existing domain (e.g. sec.yourdomain.com):'}
                </p>
                <ol className="list-decimal space-y-1.5 pl-4 text-slate-300">
                  <li>
                    {km
                      ? 'Deploy គម្រោងនេះទៅ Cloud Run, Firebase Hosting ឬ VPS របស់អ្នក។'
                      : 'Deploy the built app to Cloud Run, Firebase Hosting, or your VPS.'}
                  </li>
                  <li>
                    {km
                      ? 'ចង្អុល DNS CNAME ឬ A Record ពី Subdomain ទៅកាន់ Hosting។'
                      : 'Point a DNS CNAME or A record from your subdomain to the host.'}
                  </li>
                  <li>
                    {km
                      ? 'បន្ថែម Domain ថ្មីក្នុង Firebase Console → Authentication → Settings → Authorized domains។'
                      : 'Add the domain in Firebase Console → Authentication → Settings → Authorized domains.'}
                  </li>
                </ol>
              </div>
            )}

            {tab === 'offline' && (
              <div className="space-y-3">
                <div>
                  <h3 className="font-semibold text-slate-100">
                    {km
                      ? 'បង្កើតឯកសារ .exe / .AppImage / .dmg Offline'
                      : 'Build Offline Installers From Extracted Project ZIP'}
                  </h3>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {km
                      ? 'ដំណើរការពាក្យបញ្ជាខាងក្រោមនៅខាងក្នុង Folder គម្រោង CyberVerse ដែលបានពន្លារួច (មិនមែននៅក្នុង Home ~ ទេ)។'
                      : 'Run these only inside the extracted CyberVerse project folder (where package.json and electron-builder.yml live).'}
                  </p>
                </div>

                {offlineCommands.map((item) => (
                  <div key={item.key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-200">{item.label}</span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(item.key, item.command)}
                        className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-700 bg-[#111827] px-2 py-1 text-[11px] font-medium text-sky-300 transition-colors hover:bg-slate-800"
                      >
                        {copiedKey === item.key ? (
                          <Check className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <Clipboard className="h-3 w-3" />
                        )}
                        <span>{copiedKey === item.key ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លង' : 'Copy'}</span>
                      </button>
                    </div>
                    <pre className="overflow-x-auto whitespace-pre rounded-md border border-slate-800 bg-[#111827] px-3 py-2 font-mono text-[11px] text-sky-300">
                      <code>{item.command}</code>
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-800/80 px-5 py-3 sm:px-6">
          <span className="text-[11px] text-slate-500">
            {km
              ? 'ចុច Esc ដើម្បីបិទផ្ទាំងនេះ'
              : 'Press Esc to close'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-slate-800 px-4 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-700"
          >
            {km ? 'បិទ' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
