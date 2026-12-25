import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Laptop,
  Monitor,
  Package,
  RefreshCw,
  Terminal,
  X,
} from 'lucide-react';
import { getCrossPlatformGuides, type GuidePlatformId } from '../lib/crossPlatformGuide';
import {
  detectDesktopOsKey,
  pickPrimaryAssetForOs,
  type DesktopOsKey,
} from '../lib/desktopReleases';
import type { Language } from '../lib/types';
import { CyberVerseBrandEmblem } from './CyberVerseLogo';
import { triggerDirectFileDownload, useDesktopReleases } from './InstallAppButton';

interface CrossPlatformInstallModalProps {
  open: boolean;
  lang: Language;
  onClose: () => void;
  canPrompt?: boolean;
  onTriggerPrompt?: () => Promise<boolean>;
  onOpenPackager?: () => void;
}

const OS_META: Record<
  DesktopOsKey,
  { name: string; extEn: string; extKm: string; icon: typeof Monitor }
> = {
  windows: {
    name: 'Windows 10 / 11',
    extEn: 'Standalone .exe Installer',
    extKm: 'ឯកសារដំឡើងផ្ទាល់ .exe',
    icon: Monitor,
  },
  macos: {
    name: 'macOS',
    extEn: 'Native .dmg (Apple Silicon & Intel)',
    extKm: 'ឯកសារដំឡើងផ្ទាល់ .dmg',
    icon: Laptop,
  },
  linux: {
    name: 'Linux',
    extEn: 'Portable .AppImage · .rpm · .deb',
    extKm: 'ឯកសារដំឡើងផ្ទាល់ .AppImage · .rpm · .deb',
    icon: Terminal,
  },
};

export function CrossPlatformInstallModal({
  open,
  lang,
  onClose,
  onOpenPackager,
}: CrossPlatformInstallModalProps) {
  const isKm = lang === 'km';
  const detectedOs = detectDesktopOsKey();
  const { releases, loading, refresh } = useDesktopReleases();
  const [selectedOs, setSelectedOs] = useState<DesktopOsKey>(detectedOs);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [guideTab, setGuideTab] = useState<GuidePlatformId>(
    detectedOs === 'windows' || detectedOs === 'macos' ? detectedOs : 'fedora'
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!open) return null;

  const hasPublicAssets = Boolean(releases?.hasPublicAssets && releases.assets.length > 0);
  const primaryForSelected = hasPublicAssets
    ? pickPrimaryAssetForOs(releases!.assets, selectedOs)
    : null;
  const assetsForSelected = hasPublicAssets
    ? releases!.assets.filter((a) => a.platform === selectedOs)
    : [];
  const latestRun = releases?.latestBuildRun ?? null;
  const releasesUrl = releases?.releasesUrl ?? 'https://github.com/sovatra/CyberVerse-Project/releases';
  const actionsUrl = releases?.actionsUrl ?? 'https://github.com/sovatra/CyberVerse-Project/actions';
  const guides = getCrossPlatformGuides();
  const currentGuide = guides[guideTab];

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      setCopiedKey(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#04060A]/85 p-3 backdrop-blur-md sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="physical-app-download-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[92dvh] w-full max-w-[760px] flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0A0E15] shadow-2xl">
        {/* Clean Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800/90 px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <CyberVerseBrandEmblem size={32} />
            <div className="min-w-0">
              <h2
                id="physical-app-download-title"
                className="font-display text-base font-semibold text-slate-50"
              >
                {isKm ? 'ទាញយក CyberVerse Desktop App' : 'Download CyberVerse Desktop App'}
              </h2>
              <p className="truncate text-xs text-slate-400">
                {isKm
                  ? 'កម្មវិធីដាច់ដោយឡែកផ្ទាល់ (.exe / .dmg / .AppImage / .rpm / .deb) — មិនមែន Chrome Web App'
                  : 'Native standalone desktop app (.exe / .dmg / .AppImage / .rpm / .deb) — zero browser needed'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isKm ? 'បិទ' : 'Close'}
            className="shrink-0 rounded-lg border border-slate-800 bg-[#0E131B] p-1.5 text-slate-400 transition-colors hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          {/* OS Switcher */}
          <div className="grid grid-cols-3 gap-2">
            {(['windows', 'macos', 'linux'] as DesktopOsKey[]).map((os) => {
              const meta = OS_META[os];
              const Icon = meta.icon;
              const active = selectedOs === os;
              return (
                <button
                  key={os}
                  type="button"
                  onClick={() => setSelectedOs(os)}
                  className={`flex flex-col items-start gap-1 rounded-xl border px-3.5 py-3 text-left transition-colors sm:flex-row sm:items-center sm:gap-2.5 ${
                    active
                      ? 'border-emerald-500/60 bg-emerald-500/10 text-slate-50'
                      : 'border-slate-800 bg-[#0E131B] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-emerald-400' : 'text-slate-500'}`} />
                  <div className="min-w-0">
                    <span className="block truncate text-xs font-semibold">
                      {meta.name}
                    </span>
                    {os === detectedOs && (
                      <span className="text-[10px] font-medium text-emerald-400">
                        {isKm ? 'កុំព្យូទ័រនេះ' : 'Your PC'}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Primary Download Area */}
          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-[#0E131B] py-10 text-xs text-slate-400">
              <RefreshCw className="h-4 w-4 animate-spin text-emerald-400" />
              <span>
                {isKm ? 'កំពុងពិនិត្យឯកសារដំឡើងចុងក្រោយ...' : 'Checking latest desktop installers...'}
              </span>
            </div>
          ) : hasPublicAssets && primaryForSelected ? (
            <div className="space-y-4 rounded-xl border border-emerald-500/35 bg-[#0C1418] p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="font-medium">
                      {releases?.tagName ? `Release ${releases.tagName}` : isKm ? 'រួចរាល់សម្រាប់ទាញយក' : 'Ready to download'}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-50">
                    {isKm ? primaryForSelected.labelKm : primaryForSelected.labelEn}
                  </h3>
                  <p className="font-mono text-xs text-slate-400">
                    {primaryForSelected.name} · {primaryForSelected.sizeLabel}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => triggerDirectFileDownload(primaryForSelected.downloadUrl, primaryForSelected.name)}
                  className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
                >
                  <Download className="h-4 w-4" />
                  <span>{isKm ? 'ទាញយកឥឡូវនេះ' : 'Download Now'}</span>
                </button>
              </div>

              {assetsForSelected.length > 1 && (
                <div className="border-t border-slate-800/80 pt-3.5">
                  <p className="mb-2 text-[11px] font-medium text-slate-400">
                    {isKm ? 'ជម្រើសឯកសារផ្សេងទៀតសម្រាប់ ' : 'Other formats for '}
                    {OS_META[selectedOs].name}:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {assetsForSelected.map((asset) => (
                      <button
                        key={asset.name}
                        type="button"
                        onClick={() => triggerDirectFileDownload(asset.downloadUrl, asset.name)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-3 py-1.5 text-xs text-slate-200 transition-colors hover:border-emerald-500/50 hover:text-emerald-300"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>{isKm ? asset.labelKm : asset.labelEn}</span>
                        <span className="font-mono text-[10px] text-slate-500">{asset.sizeLabel}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4 rounded-xl border border-slate-800 bg-[#0E131B] p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-amber-300">
                    {isKm
                      ? 'ឯកសារដំឡើងត្រូវបាន Build រួចហើយ — រង់ចាំដាក់ជា Public Release'
                      : 'Installers are already built — waiting to be attached to the public Release'}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-400">
                    {isKm
                      ? 'Github Actions បាន Build កម្មវិធីពិតសម្រាប់កុំព្យូទ័ររួចរាល់ហើយ ប៉ុន្តែឯកសារមិនទាន់ត្រូវបានភ្ជាប់ចូល GitHub Release ទេ ទើប User ទាញយកផ្ទាល់មិនទាន់បាន។'
                      : 'GitHub Actions has already compiled native desktop installers, but they are stored as private workflow artifacts instead of attached to a public Release.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void refresh(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-3 py-1.5 text-xs text-slate-300 hover:border-slate-600 hover:text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{isKm ? 'ពិនិត្យម្តងទៀត' : 'Recheck'}</span>
                </button>
              </div>

              {latestRun && latestRun.artifacts.length > 0 && (
                <div
                  className={`grid grid-cols-1 gap-2 ${
                    latestRun.artifacts.length === 1
                      ? 'sm:grid-cols-1'
                      : latestRun.artifacts.length === 2
                        ? 'sm:grid-cols-2'
                        : 'sm:grid-cols-3'
                  }`}
                >
                  {latestRun.artifacts.map((art) => {
                    const meta = OS_META[art.platform];
                    const Icon = meta.icon;
                    const highlighted = art.platform === selectedOs;
                    return (
                      <a
                        key={art.name}
                        href={latestRun.url}
                        target="_blank"
                        rel="noreferrer"
                        className={`flex flex-col justify-between gap-2 rounded-lg border p-3 transition-colors ${
                          highlighted
                            ? 'border-emerald-500/50 bg-emerald-500/10'
                            : 'border-slate-800 bg-[#090C12] hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Icon className={`h-4 w-4 ${highlighted ? 'text-emerald-400' : 'text-slate-400'}`} />
                          <span className="font-mono text-[11px] text-slate-400">{art.sizeLabel}</span>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-100">{meta.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {isKm ? 'រួចរាល់ · បើកទាញយក' : 'Built · Open artifact'}
                          </p>
                        </div>
                      </a>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5 border-t border-slate-800/80 pt-3.5">
                <a
                  href={latestRun?.url ?? actionsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>
                    {isKm
                      ? 'បើកទាញយក Build ដែលរួចរាល់ (GitHub)'
                      : 'Open Built Installers (GitHub)'}
                  </span>
                </a>
                <a
                  href={releasesUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-slate-600"
                >
                  <Package className="h-3.5 w-3.5" />
                  <span>{isKm ? 'ទំព័រ Releases' : 'Releases Page'}</span>
                </a>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#090C12] p-3 text-[11px] leading-relaxed text-slate-400">
                <strong className="text-slate-200">
                  {isKm ? 'ដើម្បីឱ្យ User ទាំងអស់ចុច 1-Click ទាញយកបានភ្លាមៗ (ម្ចាស់គម្រោងធ្វើតែម្តង)៖ ' : 'One-time owner step to enable public 1-click downloads: '}
                </strong>
                {isKm
                  ? 'Push workflow ថ្មីឡើង GitHub ហើយចុច Re-run "Build Desktop Apps" (វានឹងបង្ហោះ .exe / .AppImage / .rpm / .deb / .dmg ចូល Releases ស្វ័យប្រវត្តិ ទោះ macOS runner ជាប់គាំងក៏ដោយ) ឬ Upload ឯកសារពី Build ខាងលើចូល Release ផ្ទាល់។ បន្ទាប់មក ប៊ូតុងលើវេបសាយនេះនឹងក្លាយជា 1-Click ទាញយកផ្ទាល់ស្វ័យប្រវត្តិ!'
                  : 'Push the updated workflow to GitHub and re-run "Build Desktop Apps" (now auto-publishes Windows and Linux installers even if the macOS runner stalls) or upload the built files above directly to your Release.'}
              </div>
            </div>
          )}

          {/* Quiet How-to-Run Strip (2 lines max, no technical noise) */}
          <div className="grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-4 text-xs text-slate-400 sm:grid-cols-3">
            <div>
              <p className="font-semibold text-slate-200">1. {isKm ? 'ទាញយក' : 'Download'}</p>
              <p className="mt-0.5 text-[11px]">
                {OS_META[selectedOs][isKm ? 'extKm' : 'extEn']}
              </p>
            </div>
            <div>
              <p className="font-semibold text-slate-200">2. {isKm ? 'ដំឡើង' : 'Double-click'}</p>
              <p className="mt-0.5 text-[11px]">
                {selectedOs === 'windows'
                  ? isKm ? 'បើក .exe ហើយចុច Install' : 'Run the .exe setup file'
                  : selectedOs === 'macos'
                    ? isKm ? 'ទាញចូល Applications folder' : 'Drag CyberVerse into Applications'
                    : isKm ? 'បើក .AppImage ឬ .rpm / .deb' : 'Launch .AppImage or install .rpm/.deb'}
              </p>
            </div>
            <div>
              <p className="font-semibold text-slate-200">3. {isKm ? 'ប្រើប្រាស់' : 'Open App'}</p>
              <p className="mt-0.5 text-[11px]">
                {isKm ? 'ដំណើរការជាកម្មវិធីដាច់ដោយឡែក មិនបាច់បើក Chrome' : 'Runs natively as a standalone desktop window'}
              </p>
            </div>
          </div>

          {/* Collapsed Developer / Manual Commands */}
          <div className="border-t border-slate-800/80 pt-3">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="flex w-full items-center justify-between text-left text-xs font-medium text-slate-400 transition-colors hover:text-slate-200"
            >
              <span>{isKm ? 'សម្រាប់ Developer & IT Admin (ពាក្យបញ្ជា Build ដោយដៃ)' : 'For Developers & IT Admins (Manual install commands)'}</span>
              {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {showAdvanced && (
              <div className="mt-3 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-1.5">
                    {(['fedora', 'windows', 'macos'] as GuidePlatformId[]).map((tabId) => (
                      <button
                        key={tabId}
                        type="button"
                        onClick={() => setGuideTab(tabId)}
                        className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                          guideTab === tabId
                            ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                            : 'border-slate-800 bg-[#090C12] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {guides[tabId].tabLabel}
                      </button>
                    ))}
                  </div>
                  {onOpenPackager && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPackager();
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1 text-[11px] text-slate-200 hover:border-emerald-500/50"
                    >
                      <Package className="h-3 w-3" />
                      <span>{isKm ? 'បើក Desktop Packager' : 'Open Packager'}</span>
                    </button>
                  )}
                </div>

                {currentGuide.commands.slice(0, 2).map((item) => (
                  <div key={item.id} className="rounded-lg border border-slate-800 bg-[#090C12] p-3">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-300">
                        {isKm ? item.titleKm : item.titleEn}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(item.id, item.code)}
                        className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-0.5 text-[10px] text-slate-300 hover:bg-slate-800"
                      >
                        {copiedKey === item.id ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                        <span>{copiedKey === item.id ? (isKm ? 'បានចម្លង' : 'Copied') : isKm ? 'ចម្លង' : 'Copy'}</span>
                      </button>
                    </div>
                    <pre className="overflow-x-auto font-mono text-[11px] text-emerald-300">
                      <code>{item.code}</code>
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-800/90 px-5 py-3 sm:px-6">
          <span className="text-[11px] text-slate-500">
            {isKm ? 'កម្មវិធី Electron ពិតប្រាកដ · Windows · macOS · Linux' : 'Native Electron desktop build · Windows · macOS · Linux'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-4 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-700"
          >
            {isKm ? 'បិទ' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
