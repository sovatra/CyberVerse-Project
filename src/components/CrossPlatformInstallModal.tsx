import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Laptop,
  Monitor,
  Package,
  Terminal,
  X,
} from 'lucide-react';
import { getCrossPlatformGuides, type GuidePlatformId } from '../lib/crossPlatformGuide';
import type { Language } from '../lib/types';
import { CyberVerseBrandEmblem } from './CyberVerseLogo';

interface CrossPlatformInstallModalProps {
  open: boolean;
  lang: Language;
  onClose: () => void;
  canPrompt?: boolean;
  onTriggerPrompt?: () => Promise<boolean>;
  onOpenPackager?: () => void;
}

export function CrossPlatformInstallModal({
  open,
  lang,
  onClose,
  canPrompt,
  onTriggerPrompt,
  onOpenPackager,
}: CrossPlatformInstallModalProps) {
  const isKm = lang === 'km';
  const [activeTab, setActiveTab] = useState<GuidePlatformId>('fedora');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [pwaInstalled, setPwaInstalled] = useState(false);

  if (!open) return null;

  const guides = getCrossPlatformGuides();
  const currentGuide = guides[activeTab];

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors on restricted origins
    }
  };

  const handlePwaInstall = async () => {
    if (!onTriggerPrompt) return;
    const accepted = await onTriggerPrompt();
    if (accepted) {
      setPwaInstalled(true);
    }
  };

  const handleOpenPackager = () => {
    onClose();
    onOpenPackager?.();
  };

  const tabs: Array<{ id: GuidePlatformId; label: string; icon: typeof Terminal }> = [
    { id: 'fedora', label: guides.fedora.tabLabel, icon: Terminal },
    { id: 'windows', label: guides.windows.tabLabel, icon: Monitor },
    { id: 'macos', label: guides.macos.tabLabel, icon: Laptop },
  ];

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#04060A]/85 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cross-platform-install-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[92dvh] w-full max-w-[880px] flex-col overflow-hidden rounded-2xl border border-sky-500/30 bg-[#0A0E17] shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-[#090D14] px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <CyberVerseBrandEmblem size={36} />
            <div className="min-w-0">
              <h2 id="cross-platform-install-title" className="font-display text-base font-bold text-slate-50">
                {isKm ? 'ការណែនាំអំពីការដំឡើង និងអាប់ដេតឆ្លងប្រព័ន្ធ' : 'Cross-Platform Deployment & Upgrade Guide'}
              </h2>
              <p className="truncate font-mono text-[11px] text-sky-400">
                Fedora Linux (.rpm / AppImage / systemd) · Windows (PowerShell / NSIS / Defender) · macOS (DMG / ditto)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isKm ? 'បិទ' : 'Close'}
            className="shrink-0 rounded-lg border border-slate-800 bg-[#0E131C] p-1.5 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Platform Selector Tabs */}
        <div className="flex overflow-x-auto border-b border-slate-800 bg-[#080B12] px-4 pt-3 sm:px-6">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 pb-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'border-sky-400 text-sky-300'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Content */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          {/* Quick Action Bar: PWA Install / Desktop Packager */}
          {(canPrompt || pwaInstalled || onOpenPackager) && (
            <div className="flex flex-col gap-3 rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-emerald-100">
                {isKm
                  ? 'ចង់ដំឡើងប្រើភ្លាមៗដោយមិនចាំបាច់ Build ទេ? ប្រើប៊ូតុងដំឡើង Web App ឬបើក Desktop Packager ដើម្បីបង្កើតឯកសារ .rpm / .exe / .dmg។'
                  : 'Want to install immediately without building? Use the Web App installer, or open Desktop Packager to generate real .rpm / .exe / .dmg installers.'}
              </p>
              <div className="flex shrink-0 flex-wrap gap-2">
                {canPrompt && !pwaInstalled && (
                  <button
                    type="button"
                    onClick={() => void handlePwaInstall()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{isKm ? 'ដំឡើង Web App' : 'Install Web App'}</span>
                  </button>
                )}
                {pwaInstalled && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200">
                    <Check className="h-3.5 w-3.5" />
                    <span>{isKm ? 'បានដំឡើងរួច' : 'Installed'}</span>
                  </span>
                )}
                {onOpenPackager && (
                  <button
                    type="button"
                    onClick={handleOpenPackager}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
                  >
                    <Package className="h-3.5 w-3.5" />
                    <span>{isKm ? 'បើក Desktop Packager' : 'Open Desktop Packager'}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Platform Overview */}
          <div className="rounded-xl border border-sky-500/25 bg-sky-950/20 p-3.5 text-xs leading-relaxed text-sky-200">
            <p>{isKm ? currentGuide.summaryKm : currentGuide.summaryEn}</p>
          </div>

          {/* Prerequisite / Error Prevention Callout */}
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-950/20 p-3.5 text-xs leading-relaxed text-amber-100">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div className="space-y-0.5">
              <p className="font-semibold text-amber-200">
                {isKm ? currentGuide.prereqTitleKm : currentGuide.prereqTitleEn}
              </p>
              <p className="text-[11px] text-amber-100/90">
                {isKm ? currentGuide.prereqNoteKm : currentGuide.prereqNoteEn}
              </p>
            </div>
          </div>

          {/* Commands */}
          <div className="space-y-3">
            {currentGuide.commands.map((item) => {
              const badgeClass =
                item.tone === 'warning'
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                  : item.tone === 'success'
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700 bg-slate-800/80 text-slate-300';

              return (
                <div
                  key={item.id}
                  className="space-y-2 rounded-xl border border-slate-800 bg-[#0D121B] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${badgeClass}`}>
                        {item.stepTag}
                      </span>
                      <h4 className="text-xs font-bold text-slate-100">
                        {isKm ? item.titleKm : item.titleEn}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyText(item.id, item.code)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-sky-400"
                    >
                      {copiedKey === item.id ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>
                        {copiedKey === item.id ? (isKm ? 'បានចម្លង' : 'Copied') : isKm ? 'ចម្លង' : 'Copy'}
                      </span>
                    </button>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-400">
                    {isKm ? item.descKm : item.descEn}
                  </p>
                  <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-black/70 p-3 font-mono text-[11px] leading-relaxed text-emerald-300">
                    <code>{item.code}</code>
                  </pre>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-slate-800 bg-[#090D14] px-5 py-3.5 sm:px-6">
          <span className="font-mono text-[11px] text-slate-400">
            {isKm ? 'សុវត្ថិភាពខ្ពស់ 100% គ្មាន Spyware' : 'Verified Cross-Platform Deployment Commands'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
          >
            {isKm ? 'បិទ (Close)' : 'Close Guide'}
          </button>
        </div>
      </div>
    </div>
  );
}
