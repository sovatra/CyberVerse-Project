import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  Laptop,
  Monitor,
  Package,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Terminal,
  User,
  X,
} from 'lucide-react';
import { getCrossPlatformGuides, type GuidePlatformId } from '../lib/crossPlatformGuide';
import {
  getShellInstallSpec,
  resolveInstallAppUrl,
  type ShellPlatformId,
} from '../lib/desktopInstallers';
import { DEFAULT_PACKAGER_CONFIG } from '../lib/desktopPackagerEngine';
import {
  SIMPLE_INSTALL_GUIDES,
  buildEnterpriseWebAppPolicyJson,
  detectClientDeviceOs,
  getEnterprisePolicies,
  type ClientDeviceOs,
  type EnterpriseOsId,
} from '../lib/singleAppDeploy';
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

type ModalSection = 'simple' | 'offline';
type AudienceMode = 'individual' | 'enterprise';

function downloadText(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getDeviceIcon(os: ClientDeviceOs) {
  if (os === 'windows') return Monitor;
  if (os === 'macos') return Laptop;
  if (os === 'linux') return Terminal;
  return Smartphone;
}

function mapOsToShellPlatform(os: ClientDeviceOs): ShellPlatformId {
  if (os === 'windows') return 'powershell';
  if (os === 'macos') return 'zsh';
  return 'bash';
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
  const detectedOs = useMemo(() => detectClientDeviceOs(), []);
  const appUrl = useMemo(() => resolveInstallAppUrl(), []);

  const [section, setSection] = useState<ModalSection>('simple');
  const [audience, setAudience] = useState<AudienceMode>('individual');
  const [selectedDevice, setSelectedDevice] = useState<ClientDeviceOs>(detectedOs);
  const [enterpriseOs, setEnterpriseOs] = useState<EnterpriseOsId>(
    detectedOs === 'windows' || detectedOs === 'macos' ? detectedOs : 'linux'
  );
  const [offlineTab, setOfflineTab] = useState<GuidePlatformId>(
    detectedOs === 'windows' || detectedOs === 'macos' ? detectedOs : 'fedora'
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [pwaInstalled, setPwaInstalled] = useState(false);

  if (!open) return null;

  const guides = getCrossPlatformGuides();
  const currentOfflineGuide = guides[offlineTab];
  const enterprisePolicies = getEnterprisePolicies(appUrl);
  const currentEnterprise = enterprisePolicies[enterpriseOs];
  const policyJson = buildEnterpriseWebAppPolicyJson(appUrl);
  const currentSimpleGuide =
    SIMPLE_INSTALL_GUIDES.find((g) => g.id === selectedDevice) ?? SIMPLE_INSTALL_GUIDES[0];
  const shortcutSpec = getShellInstallSpec(mapOsToShellPlatform(selectedDevice), appUrl);
  const releasesUrl = `https://github.com/${DEFAULT_PACKAGER_CONFIG.githubRepo}/releases`;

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

  const isDesktopTarget =
    selectedDevice === 'windows' || selectedDevice === 'macos' || selectedDevice === 'linux';

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#04060A]/85 p-3 backdrop-blur-md sm:p-4"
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
                {isKm
                  ? 'ដំឡើង CyberVerse ជា App តែមួយ'
                  : 'Install CyberVerse as One Simple App'}
              </h2>
              <p className="truncate font-mono text-[11px] text-sky-400">
                {isKm
                  ? 'Windows · macOS · Linux · iOS · Android — សម្រាប់បុគ្គល និងស្ថាប័ន'
                  : 'Windows · macOS · Linux · iOS · Android — Individual & Enterprise'}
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

        {/* Primary Mode Tabs */}
        <div className="flex overflow-x-auto border-b border-slate-800 bg-[#080B12] px-4 pt-3 sm:px-6">
          <button
            type="button"
            role="tab"
            aria-selected={section === 'simple'}
            onClick={() => setSection('simple')}
            className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 pb-3 text-xs font-semibold whitespace-nowrap transition-colors ${
              section === 'simple'
                ? 'border-emerald-400 text-emerald-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>
              {isKm ? 'ដំឡើងងាយស្រួល (1 App — ណែនាំ)' : '1-Click Simple App (Recommended)'}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'offline'}
            onClick={() => setSection('offline')}
            className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 pb-3 text-xs font-semibold whitespace-nowrap transition-colors ${
              section === 'offline'
                ? 'border-sky-400 text-sky-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Package className="h-4 w-4" />
            <span>
              {isKm
                ? 'ឯកសារ Offline (.exe / .rpm / .dmg)'
                : 'Offline Standalone (.exe / .rpm / .dmg)'}
            </span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          {section === 'simple' ? (
            <>
              {/* Audience Switcher: Individual vs Enterprise */}
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-[#070A10] p-1">
                <button
                  type="button"
                  onClick={() => setAudience('individual')}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    audience === 'individual'
                      ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                  <span>{isKm ? 'អ្នកប្រើផ្ទាល់ខ្លួន (Individual)' : 'Individual User'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAudience('enterprise')}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    audience === 'enterprise'
                      ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5" />
                  <span>{isKm ? 'ស្ថាប័ន / IT (Enterprise)' : 'Enterprise / IT Admin'}</span>
                </button>
              </div>

              {audience === 'individual' ? (
                <div className="space-y-4">
                  {/* Hero 1-Click Install Action */}
                  <div className="flex flex-col gap-4 rounded-2xl border border-emerald-500/35 bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.16),transparent_60%),#0C1419] p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1.5">
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>
                          {isKm
                            ? 'គ្មាន Terminal · គ្មាន sudo · អាប់ដេតស្វ័យប្រវត្តិ'
                            : 'Zero Terminal · Zero sudo · Auto-Updating'}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-50 sm:text-base">
                        {isKm
                          ? 'ដំឡើងកម្មវិធីតែមួយ ប្រើបានគ្រប់ប្រព័ន្ធ'
                          : 'One Single App Across Windows, macOS & Linux'}
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-300">
                        {isKm
                          ? 'ចុចដំឡើងម្តង កម្មវិធីនឹងមាន Icon ផ្ទាល់ខ្លួនលើ Desktop / Start Menu / Dock / GNOME Menu ហើយបើកជា Window ដាច់ដោយឡែក និងរក្សាទុក offline shell ស្វ័យប្រវត្តិ។'
                          : 'Install once to get a standalone app window with its own icon in Start Menu, Dock, or GNOME Applications — with offline shell caching and instant updates.'}
                      </p>
                    </div>
                    <div className="shrink-0">
                      {pwaInstalled ? (
                        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-200">
                          <Check className="h-4 w-4" />
                          <span>{isKm ? 'បានដំឡើងរួច!' : 'Installed!'}</span>
                        </div>
                      ) : canPrompt ? (
                        <button
                          type="button"
                          onClick={() => void handlePwaInstall()}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-lg transition-colors hover:bg-emerald-400 sm:w-auto"
                        >
                          <Download className="h-4 w-4" />
                          <span>{isKm ? 'ដំឡើងអែបឥឡូវនេះ' : 'Install App Now'}</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-[11px] font-medium text-slate-300">
                          {isKm ? 'ប្រើជំហានខាងក្រោម ↓' : 'Follow 2 steps below ↓'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Device Selector */}
                  <div className="flex flex-wrap gap-2">
                    {SIMPLE_INSTALL_GUIDES.map((g) => {
                      const Icon = getDeviceIcon(g.id);
                      const active = selectedDevice === g.id;
                      const isCurrent = g.id === detectedOs;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setSelectedDevice(g.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                            active
                              ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                              : 'border-slate-800 bg-[#0D121B] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{isKm ? g.labelKm : g.labelEn}</span>
                          {isCurrent && (
                            <span className="rounded bg-emerald-500/25 px-1 py-0.5 text-[9px] font-bold uppercase text-emerald-300">
                              {isKm ? 'អ្នក' : 'You'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Device 3-Step Visual Card */}
                  <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0D121B] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-slate-100 sm:text-sm">
                          {isKm ? currentSimpleGuide.labelKm : currentSimpleGuide.labelEn}
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          {isKm ? 'Browser ដែលណែនាំ៖ ' : 'Recommended browser: '}
                          <span className="text-sky-300">
                            {isKm ? currentSimpleGuide.browserHintKm : currentSimpleGuide.browserHintEn}
                          </span>
                        </p>
                      </div>
                      {isDesktopTarget && (
                        <button
                          type="button"
                          onClick={() =>
                            downloadText(
                              shortcutSpec.scriptFilename,
                              shortcutSpec.scriptContent,
                              shortcutSpec.mimeType
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] font-medium text-slate-200 hover:border-emerald-400/50"
                        >
                          <Download className="h-3.5 w-3.5 text-emerald-400" />
                          <span>
                            {isKm
                              ? `ទាញយក Shortcut (${shortcutSpec.scriptFilename})`
                              : `Download Launcher (${shortcutSpec.scriptFilename})`}
                          </span>
                        </button>
                      )}
                    </div>
                    <ol className="space-y-2">
                      {(isKm ? currentSimpleGuide.stepsKm : currentSimpleGuide.stepsEn).map((step, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2.5 rounded-lg border border-slate-800/80 bg-black/35 px-3 py-2 text-xs leading-relaxed text-slate-200"
                        >
                          <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 font-mono text-[10px] font-bold text-emerald-300">
                            {i + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {/* Uninstall reminder (single line, clean!) */}
                  <p className="text-[11px] text-slate-400">
                    {isKm
                      ? 'វិធីលុបចេញ៖ បើក CyberVerse App → ចុច Menu (⋮ ឬ ⋯) នៅជ្រុងខាងលើ → Uninstall CyberVerse (ចុចតែម្តងដូច App ធម្មតា)។'
                      : 'To uninstall anytime: open CyberVerse App → Menu (⋮ or ⋯) at top right → Uninstall CyberVerse.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Enterprise Explanation */}
                  <div className="rounded-2xl border border-sky-500/30 bg-sky-950/20 p-4 space-y-2">
                    <h3 className="text-sm font-bold text-sky-100">
                      {isKm
                        ? 'ដាក់ពង្រាយ App តែមួយសម្រាប់ម៉ាស៊ីន 10 ដល់ 10,000 គ្រឿង'
                        : 'Deploy One Single App Across 10 to 10,000 Managed Devices'}
                    </h3>
                    <p className="text-xs leading-relaxed text-sky-100/85">
                      {isKm
                        ? 'IT Admin មិនបាច់ខ្ចប់ ឬអាប់ដេតឯកសារ .exe / .rpm / .dmg តាមម៉ាស៊ីននីមួយៗទេ។ គ្រាន់តែរុញគោលការណ៍ផ្លូវការ WebAppInstallForceList តាម Intune, GPO, Jamf ឬ Linux Managed Policy — កុំព្យូទ័រទាំងអស់នឹងទទួលបាន CyberVerse ស្វ័យប្រវត្តិ។'
                        : 'IT teams skip per-OS installer packaging and manual updates. Push one official WebAppInstallForceList policy via Intune, GPO, Jamf, or Linux managed policy so every employee gets the exact same standalone CyberVerse app automatically.'}
                    </p>
                  </div>

                  {/* Shared Policy JSON Download */}
                  <div className="space-y-2 rounded-xl border border-slate-800 bg-[#0D121B] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <FileJson className="h-4 w-4 text-sky-400" />
                        <h4 className="text-xs font-bold text-slate-100">
                          {isKm
                            ? 'គោលការណ៍ JSON រួម (Chrome / Edge MDM)'
                            : 'Universal MDM Policy JSON (Chrome / Edge)'}
                        </h4>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void copyText('ent-json', policyJson)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-sky-400"
                        >
                          {copiedKey === 'ent-json' ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>{copiedKey === 'ent-json' ? (isKm ? 'បានចម្លង' : 'Copied') : isKm ? 'ចម្លង' : 'Copy'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadText('cyberverse-enterprise-policy.json', policyJson, 'application/json')
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-sky-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-sky-400"
                        >
                          <Download className="h-3 w-3" />
                          <span>{isKm ? 'ទាញយក .json' : 'Download .json'}</span>
                        </button>
                      </div>
                    </div>
                    <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-black/70 p-3 font-mono text-[11px] leading-relaxed text-sky-200">
                      <code>{policyJson}</code>
                    </pre>
                  </div>

                  {/* Per-OS Enterprise Commands */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {(['windows', 'linux', 'macos'] as EnterpriseOsId[]).map((os) => (
                        <button
                          key={os}
                          type="button"
                          onClick={() => setEnterpriseOs(os)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                            enterpriseOs === os
                              ? 'border-sky-400/60 bg-sky-500/15 text-sky-200'
                              : 'border-slate-800 bg-[#0D121B] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {enterprisePolicies[os].label}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-2 rounded-xl border border-slate-800 bg-[#0D121B] p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-xs font-bold text-slate-100">
                            {isKm ? currentEnterprise.titleKm : currentEnterprise.titleEn}
                          </h4>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {isKm ? currentEnterprise.descKm : currentEnterprise.descEn}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void copyText(`ent-apply-${enterpriseOs}`, currentEnterprise.applyCmd)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-sky-400"
                        >
                          {copiedKey === `ent-apply-${enterpriseOs}` ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>
                            {copiedKey === `ent-apply-${enterpriseOs}`
                              ? isKm
                                ? 'បានចម្លង'
                                : 'Copied'
                              : isKm
                                ? 'ចម្លង'
                                : 'Copy'}
                          </span>
                        </button>
                      </div>
                      <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-black/70 p-3 font-mono text-[11px] leading-relaxed text-emerald-300">
                        <code>{currentEnterprise.applyCmd}</code>
                      </pre>
                    </div>

                    <div className="space-y-2 rounded-xl border border-slate-800 bg-[#0D121B] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-bold text-slate-300">
                          {isKm ? 'លុបគោលការណ៍ចេញ (Rollback / Remove)' : 'Remove Enterprise Policy (Rollback)'}
                        </h4>
                        <button
                          type="button"
                          onClick={() => void copyText(`ent-rm-${enterpriseOs}`, currentEnterprise.removeCmd)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-sky-400"
                        >
                          {copiedKey === `ent-rm-${enterpriseOs}` ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>
                            {copiedKey === `ent-rm-${enterpriseOs}`
                              ? isKm
                                ? 'បានចម្លង'
                                : 'Copied'
                              : isKm
                                ? 'ចម្លង'
                                : 'Copy'}
                          </span>
                        </button>
                      </div>
                      <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-black/70 p-3 font-mono text-[11px] leading-relaxed text-amber-200">
                        <code>{currentEnterprise.removeCmd}</code>
                      </pre>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              {/* Simple Download Banner for Offline Standalone Binaries */}
              <div className="flex flex-col gap-3 rounded-xl border border-sky-500/30 bg-sky-950/20 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <h3 className="text-xs font-bold text-sky-100 sm:text-sm">
                    {isKm
                      ? 'ត្រូវការឯកសារ Offline តែមួយ (.exe / .AppImage / .rpm / .dmg)?'
                      : 'Need a Single Offline Binary (.exe / .AppImage / .rpm / .dmg)?'}
                  </h3>
                  <p className="text-[11px] leading-relaxed text-sky-100/80">
                    {isKm
                      ? 'ងាយស្រួលបំផុត៖ ទាញយកឯកសារដែលបាន Build រួចពី GitHub Releases ហើយចុច Double-Click ដំឡើងតែម្តង — ឬបើក Desktop Packager ដើម្បី Build ថ្មី។'
                      : 'Easiest path: download a pre-built installer from GitHub Releases and double-click once — or open Desktop Packager to generate build scripts.'}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <a
                    href={releasesUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>{isKm ? 'GitHub Releases' : 'GitHub Releases'}</span>
                  </a>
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

              {/* Manual OS Sub-Tabs */}
              <div className="flex flex-wrap gap-2">
                {(['fedora', 'windows', 'macos'] as GuidePlatformId[]).map((tabId) => {
                  const Icon = tabId === 'fedora' ? Terminal : tabId === 'windows' ? Monitor : Laptop;
                  const active = offlineTab === tabId;
                  return (
                    <button
                      key={tabId}
                      type="button"
                      onClick={() => setOfflineTab(tabId)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-sky-400/60 bg-sky-500/15 text-sky-200'
                          : 'border-slate-800 bg-[#0D121B] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{guides[tabId].tabLabel}</span>
                    </button>
                  );
                })}
              </div>

              {/* Prerequisite / Error Prevention Callout */}
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-950/20 p-3.5 text-xs leading-relaxed text-amber-100">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <div className="space-y-0.5">
                  <p className="font-semibold text-amber-200">
                    {isKm ? currentOfflineGuide.prereqTitleKm : currentOfflineGuide.prereqTitleEn}
                  </p>
                  <p className="text-[11px] text-amber-100/90">
                    {isKm ? currentOfflineGuide.prereqNoteKm : currentOfflineGuide.prereqNoteEn}
                  </p>
                </div>
              </div>

              {/* Commands */}
              <div className="space-y-3">
                {currentOfflineGuide.commands.map((item) => {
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
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-slate-800 bg-[#090D14] px-5 py-3.5 sm:px-6">
          <span className="font-mono text-[11px] text-slate-400">
            {isKm ? 'App តែមួយ · អាប់ដេតស្វ័យប្រវត្តិ · គ្មាន Spyware' : 'One App · Auto-Updated · Zero Spyware'}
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
