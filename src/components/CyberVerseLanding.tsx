import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Download,
  Laptop,
  Monitor,
  Smartphone,
  Terminal,
} from 'lucide-react';
import { getCyberVerseCopy } from '../lib/cyberverseCopy';
import {
  pickPrimaryAssetForOs,
  type DesktopOsKey,
} from '../lib/desktopReleases';
import type { Language } from '../lib/types';
import type { UiThemePreset } from '../lib/uiThemeCatalog';
import { WORKSPACE_PILLARS, getToolsByPillar } from '../lib/workspaceCatalog';
import { CrossPlatformInstallModal } from './CrossPlatformInstallModal';
import { CyberVerseHeroGlobe } from './CyberVerseHeroGlobe';
import { CyberVerseLogo } from './CyberVerseLogo';
import {
  triggerDirectFileDownload,
  useDesktopReleases,
  usePWAInstall,
} from './InstallAppButton';
import { LogoStudioModal } from './LogoStudioModal';

interface CyberVerseLandingProps {
  lang: Language;
  activeTheme?: UiThemePreset;
  onSelectTheme?: (preset: UiThemePreset) => void;
  onChangeLanguage: (lang: Language) => void;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
}

export function CyberVerseLanding({
  lang,
  onChangeLanguage,
  onOpenLogin,
  onOpenRegister,
}: CyberVerseLandingProps) {
  const copy = getCyberVerseCopy(lang).landing;
  const [selectedHubId, setSelectedHubId] = useState('hub-pnh');
  const [installOpen, setInstallOpen] = useState(false);
  const [logoStudioOpen, setLogoStudioOpen] = useState(false);
  const { isDesktopShell } = usePWAInstall();
  const { releases, osKey, primaryAsset } = useDesktopReleases();
  const isKm = lang === 'km';

  const requireAuth = () => {
    onOpenLogin();
  };

  const handleDownloadForOs = (targetOs: DesktopOsKey) => {
    if (releases?.hasPublicAssets) {
      const asset = pickPrimaryAssetForOs(releases.assets, targetOs);
      if (asset) {
        triggerDirectFileDownload(asset.downloadUrl, asset.name);
        return;
      }
    }
    setInstallOpen(true);
  };

  const handleOneClickInstall = () => {
    if (primaryAsset) {
      triggerDirectFileDownload(primaryAsset.downloadUrl, primaryAsset.name);
      return;
    }
    setInstallOpen(true);
  };

  const platformDownloads: Array<{
    id: DesktopOsKey | 'mobile';
    name: string;
    meta: string;
    icon: typeof Monitor;
    noteKm: string;
    noteEn: string;
  }> = [
    {
      id: 'windows',
      name: 'Windows',
      meta: 'Windows 10 / 11 · .exe',
      icon: Monitor,
      noteKm: 'ឯកសារដំឡើងផ្ទាល់ (.exe) ចុចតែម្តងទាញយក ហើយ Double-Click ដំឡើងភ្លាម មិនបាច់បើក Chrome។',
      noteEn: 'Standalone .exe installer. Download in one click and run natively without Chrome.',
    },
    {
      id: 'macos',
      name: 'macOS',
      meta: 'Apple Silicon & Intel · .dmg',
      icon: Laptop,
      noteKm: 'ឯកសារដំឡើងផ្ទាល់ (.dmg) ទាញចូល Applications folder ប្រើជាកម្មវិធីដាច់ដោយឡែក។',
      noteEn: 'Native .dmg package. Drag into Applications and launch directly from Dock or Spotlight.',
    },
    {
      id: 'linux',
      name: 'Linux',
      meta: 'AppImage · .rpm · .deb',
      icon: Terminal,
      noteKm: 'ឯកសារដំឡើងផ្ទាល់សម្រាប់ Fedora (.rpm), Ubuntu (.deb) ឬ Portable (.AppImage)។',
      noteEn: 'Native installers for Fedora (.rpm), Ubuntu (.deb), and universal single-file .AppImage.',
    },
    {
      id: 'mobile',
      name: 'iOS & Android',
      meta: 'Companion Repair Lab',
      icon: Smartphone,
      noteKm: 'ប្រើជាឧបករណ៍ជំនួយតេស្តទូរស័ព្ទ និងស្កេន USB ភ្ជាប់មកកាន់កុំព្យូទ័រ។',
      noteEn: 'Connect phones and iPads over USB to the desktop app for real hardware diagnostics.',
    },
  ];

  const capabilityPillars = WORKSPACE_PILLARS.map((pillar, idx) => ({
    ...pillar,
    num: String(idx + 1).padStart(2, '0'),
    tools: getToolsByPillar(pillar.id),
  }));

  return (
    <div className="min-h-screen overflow-x-clip bg-[#090C11] text-slate-100">
      {/* Clean 3-Zone Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#090C11]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-10">
          <a
            href="#top"
            className="shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            <CyberVerseLogo size={26} showWordmark />
          </a>

          <nav
            aria-label={isKm ? 'ម៉ឺនុយមេ' : 'Primary navigation'}
            className="hidden items-center gap-8 text-[13px] font-medium text-slate-400 md:flex"
          >
            <a href="#platform" className="whitespace-nowrap transition-colors hover:text-slate-100">
              {isKm ? 'មុខងារស្នូល' : 'Platform'}
            </a>
            <a href="#device-lab" className="whitespace-nowrap transition-colors hover:text-slate-100">
              {isKm ? 'ជួសជុលទូរស័ព្ទ' : 'Device Lab'}
            </a>
            <a href="#careers" className="whitespace-nowrap transition-colors hover:text-slate-100">
              {isKm ? 'អាជីព CS' : 'CS Careers'}
            </a>
            <a href="#download" className="whitespace-nowrap transition-colors hover:text-slate-100">
              {isKm ? 'ទាញយកអែប' : 'Download'}
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => onChangeLanguage(isKm ? 'en' : 'km')}
              className="whitespace-nowrap text-xs font-medium text-slate-400 transition-colors hover:text-slate-100"
              aria-label={isKm ? 'Switch to English' : 'ប្តូរទៅភាសាខ្មែរ'}
            >
              {isKm ? 'EN' : 'ខ្មែរ'}
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="shrink-0 whitespace-nowrap rounded-lg bg-slate-100 px-4 py-2 text-[13px] font-semibold text-slate-950 transition-colors hover:bg-white"
            >
              {copy.navSignIn}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Asymmetric Editorial Hero */}
        <section className="mx-auto max-w-[1360px] px-5 pb-16 pt-12 sm:px-8 sm:pt-16 lg:px-10 lg:pb-24 lg:pt-20">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-5">
              <p className="text-[13px] font-medium text-emerald-400">
                {isKm
                  ? 'ប្រព័ន្ធការពារសន្តិសុខសាយប័រ និងជួសជុលឧបករណ៍'
                  : 'Security Operations & Device Diagnostics'}
              </p>

              <h1
                className={`mt-4 font-display font-semibold tracking-[-0.025em] text-slate-50 ${
                  isKm
                    ? 'text-[clamp(1.8rem,2.9vw,2.65rem)] leading-[1.38]'
                    : 'text-[clamp(2.1rem,3.8vw,3.35rem)] leading-[1.12]'
                }`}
                style={{ textWrap: 'balance' }}
              >
                {isKm
                  ? 'ការពារប្រព័ន្ធ ពិនិត្យទូរស័ព្ទ និងជួសជុលឧបករណ៍ ក្នុងអែបតែមួយ។'
                  : 'One workspace to defend systems, inspect devices, and ship fixes.'}
              </h1>

              <p className="mt-5 max-w-lg text-[15px] leading-[1.7] text-slate-400">
                {isKm
                  ? 'ស្កេនគេហទំព័រនិង CVE ផ្ទាល់ ភ្ជាប់ទូរស័ព្ទ iPhone, iPad ឬ Android តាម USB ដើម្បីរកបញ្ហាពិត វាស់ល្បឿនអ៊ីនធឺណិត និងរៀនផែនទីអាជីព Computer Science។'
                  : 'Run live TLS, CVE, and web exposure checks, connect real iPhones, iPads, and Android phones over USB, repair workstations, and explore Computer Science career roadmaps.'}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {!isDesktopShell && (
                  <button
                    type="button"
                    onClick={handleOneClickInstall}
                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
                  >
                    <Download className="h-4 w-4 shrink-0" />
                    <span>
                      {primaryAsset
                        ? isKm
                          ? `ទាញយក ${osKey === 'windows' ? 'Windows (.exe)' : osKey === 'macos' ? 'macOS (.dmg)' : 'Linux (.AppImage)'}`
                          : `Download for ${osKey === 'windows' ? 'Windows' : osKey === 'macos' ? 'macOS' : 'Linux'}`
                        : isKm
                          ? 'ទាញយកកម្មវិធី Desktop'
                          : 'Download Desktop App'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onOpenRegister}
                  className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg px-5 py-3 text-sm font-semibold transition-colors ${
                    isDesktopShell
                      ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      : 'border border-slate-700 bg-transparent text-slate-100 hover:border-slate-500 hover:bg-slate-900'
                  }`}
                >
                  <span>{isKm ? 'បង្កើតគណនីថ្មី' : 'Create Account'}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[12px] text-slate-500">
                <span>Windows (.exe)</span>
                <span aria-hidden="true">·</span>
                <span>macOS (.dmg)</span>
                <span aria-hidden="true">·</span>
                <span>Linux (.AppImage / .rpm / .deb)</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setInstallOpen(true)}
                  className="text-slate-300 underline decoration-slate-600 underline-offset-4 transition-colors hover:text-white"
                >
                  {isKm ? 'មើលគ្រប់ប្រព័ន្ធ' : 'All installers'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <CyberVerseHeroGlobe
                selectedHubId={selectedHubId}
                onSelectHub={setSelectedHubId}
                pauseLabel={copy.pauseGlobe}
                resumeLabel={copy.resumeGlobe}
                viewGlobe3DLabel={copy.viewGlobe3D}
                viewWorldMapLabel={copy.viewWorldMap}
                styleSatelliteLabel={copy.styleSatellite}
                styleTacticalLabel={copy.styleTactical}
                globeCaption={copy.globeCaption}
                mapCaption={copy.mapCaption}
              />
            </div>
          </div>
        </section>

        {/* Quiet Proof Strip */}
        <section className="border-y border-slate-800/75 bg-[#0C1017]">
          <div className="mx-auto grid max-w-[1360px] grid-cols-2 divide-x divide-y divide-slate-800/75 md:grid-cols-4 md:divide-y-0">
            {[
              {
                value: '16',
                label: isKm ? 'ឧបករណ៍សន្តិសុខ & ជួសជុល' : 'Security & repair modules',
              },
              {
                value: '43',
                label: isKm ? 'វិធីជួសជុលមិនបាត់ទិន្នន័យ' : 'Zero-data-loss repair guides',
              },
              {
                value: 'USB · ADB',
                label: isKm ? 'ភ្ជាប់ iPhone, iPad & Android' : 'Real phone & tablet diagnostics',
              },
              {
                value: '12',
                label: isKm ? 'ផែនទីអាជីព Computer Science' : 'CS career tracks with PDF',
              },
            ].map((item) => (
              <div key={item.label} className="px-6 py-7 sm:px-8">
                <p className="font-display text-2xl font-semibold tabular-nums tracking-tight text-slate-50">
                  {item.value}
                </p>
                <p className="mt-1 text-xs text-slate-400">{item.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Direct Cross-Platform Download Band */}
        <section id="download" className="mx-auto max-w-[1360px] scroll-mt-20 px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-8 md:flex-row md:items-end">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
                {isKm ? 'ដំឡើងងាយស្រួលលើគ្រប់ឧបករណ៍' : 'Install on any computer or phone'}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
                {isKm
                  ? 'ប្រើប៊ូតុងដំឡើងមួយដងដូចកម្មវិធីធម្មតា មិនបាច់វាយកូដស្មុគស្មាញឡើយ។ សម្រាប់ក្រុមហ៊ុន អាចប្រើកញ្ចប់ MDM / Offline។'
                  : 'One simple installation for everyday use—no command line needed. Teams can also deploy centrally via MDM policies or offline native packages.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setInstallOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-emerald-400 transition-colors hover:text-emerald-300"
            >
              <span>{isKm ? 'មើលជម្រើស Enterprise & Offline' : 'Enterprise & offline installers'}</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 divide-y divide-slate-800/80 border-b border-slate-800/80 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {platformDownloads.map((item) => {
              const Icon = item.icon;
              const isCurrent = item.id !== 'mobile' && osKey === item.id;
              const matchedAsset =
                item.id !== 'mobile' && releases?.hasPublicAssets
                  ? pickPrimaryAssetForOs(releases.assets, item.id)
                  : null;
              return (
                <div key={item.id} className="flex flex-col justify-between gap-6 py-7 sm:px-6 lg:first:pl-0 lg:last:pr-0">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Icon className="h-5 w-5 text-slate-300" />
                      {isCurrent && (
                        <span className="text-[11px] font-medium text-emerald-400">
                          {isKm ? 'កុំព្យូទ័រនេះ' : 'This PC'}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-4 font-display text-lg font-semibold text-slate-50">
                      {item.name}
                    </h3>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                      {matchedAsset ? `${matchedAsset.name.split('-').pop()} · ${matchedAsset.sizeLabel}` : item.meta}
                    </p>
                    <p className="mt-3 text-[13px] leading-relaxed text-slate-400">
                      {isKm ? item.noteKm : item.noteEn}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      item.id === 'mobile' ? setInstallOpen(true) : handleDownloadForOs(item.id)
                    }
                    className={`inline-flex w-fit items-center gap-1.5 text-sm font-medium transition-colors ${
                      isCurrent ? 'text-emerald-400 hover:text-emerald-300' : 'text-slate-200 hover:text-white'
                    }`}
                  >
                    <Download className="h-4 w-4" />
                    <span>
                      {item.id === 'mobile'
                        ? isKm ? 'មើលព័ត៌មាន' : 'View details'
                        : isKm ? 'ទាញយកផ្ទាល់' : 'Download'}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Focused Highlights: Device Lab & CS Careers */}
        <section id="device-lab" className="border-y border-slate-800/75 bg-[#0C1017] scroll-mt-20">
          <div className="mx-auto grid max-w-[1360px] grid-cols-1 divide-y divide-slate-800/80 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            <div className="px-5 py-14 sm:px-8 lg:px-10 lg:py-20">
              <p className="text-xs font-medium text-slate-400">
                {isKm ? 'មន្ទីរពិសោធន៍ជួសជុលឧបករណ៍' : 'Hardware & Mobile Repair Lab'}
              </p>
              <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-slate-50">
                {isKm
                  ? 'ភ្ជាប់ទូរស័ព្ទ iPhone, iPad និង Android តាម USB ពិតប្រាកដ'
                  : 'Inspect real phones, iPads, and USB hardware.'}
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-[1.75] text-slate-400">
                {isKm
                  ? 'ប្រើ WebUSB, WebSerial និង ADB / libimobiledevice (ពេលរត់លើកុំព្យូទ័រផ្ទាល់) ដើម្បីស្គាល់ម៉ូដ Normal, DFU, Recovery, Fastboot និងមើលបញ្ហាពិតៗដោយមិនបង្ហាញតួលេខក្លែងក្លាយ។'
                  : 'Connect devices via WebUSB, WebSerial, or local ADB and libimobiledevice probes to read Normal, DFU, Recovery, and Fastboot states—with honest capability reporting and zero simulated metrics.'}
              </p>
              <button
                type="button"
                onClick={requireAuth}
                className="mt-7 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 transition-colors hover:text-emerald-300"
              >
                <span>{isKm ? 'ចូលប្រើមន្ទីរពិសោធន៍ជួសជុល' : 'Sign in to open Device Lab'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div id="careers" className="scroll-mt-20 px-5 py-14 sm:px-8 lg:px-10 lg:py-20">
              <p className="text-xs font-medium text-slate-400">
                {isKm ? 'សម្រាប់និស្សិត Computer Science' : 'Computer Science Career Hub'}
              </p>
              <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-slate-50">
                {isKm
                  ? 'ភ្ជាប់មុខវិជ្ជាសាកលវិទ្យាល័យ ទៅការងារបច្ចេកវិទ្យាពិត'
                  : 'Map CS coursework directly to 12 engineering careers.'}
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-[1.75] text-slate-400">
                {isKm
                  ? 'រួមមានផែនទីអាជីព ១២ តួនាទី ឧបករណ៍អនុវត្តពិត ៩ មុខ តេស្តវាស់សមត្ថភាព ៣៦ សំណួរ និងសៀវភៅ PDF ណែនាំជាភាសាខ្មែរ/អង់គ្លេស។'
                  : 'Includes 12 role breakdowns, 9 interactive engineering utilities, a dynamic 36-question readiness quiz, and a downloadable bilingual A4 PDF guide.'}
              </p>
              <button
                type="button"
                onClick={requireAuth}
                className="mt-7 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 transition-colors hover:text-emerald-300"
              >
                <span>{isKm ? 'ចូលប្រើមគ្គុទ្ទេសក៍ CS' : 'Sign in to open CS Hub'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Clean Numbered Capabilities Index */}
        <section id="platform" className="mx-auto max-w-[1360px] scroll-mt-20 px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
          <div className="mb-10 max-w-2xl">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
              {isKm ? 'រចនាសម្ព័ន្ធឧបករណ៍ទាំង ៤ ផ្នែក' : 'Four operational domains, built for clarity'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              {isKm
                ? 'រាល់ឧបករណ៍ត្រូវបានរៀបចំតាមតួនាទីពិត។ សូមចូលគណនី ដើម្បីប្រើប្រាស់មុខងារទាំងស្រុង។'
                : 'Every live scanner, local diagnostic check, and repair toolkit organized cleanly by role. Sign in with your account to launch any module.'}
            </p>
          </div>

          <div className="divide-y divide-slate-800/80 border-y border-slate-800/80">
            {capabilityPillars.map((pillar) => (
              <div
                key={pillar.id}
                className="grid grid-cols-1 gap-6 py-9 lg:grid-cols-12 lg:gap-10"
              >
                <div className="lg:col-span-4">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs text-slate-500">{pillar.num}.</span>
                    <h3 className="font-display text-lg font-semibold text-slate-100">
                      {isKm ? pillar.labelKm : pillar.labelEn}
                    </h3>
                  </div>
                  <p className="mt-2 pl-7 text-[13px] leading-relaxed text-slate-400">
                    {isKm ? pillar.summaryKm : pillar.summaryEn}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-x-8 gap-y-4 pl-7 sm:grid-cols-2 lg:col-span-8 lg:pl-0">
                  {pillar.tools.map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={requireAuth}
                      className="group flex items-start justify-between gap-3 border-b border-slate-800/50 pb-3.5 text-left transition-colors hover:border-slate-700"
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-slate-100 transition-colors group-hover:text-emerald-400">
                          {isKm ? tool.titleKm : tool.titleEn}
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-500">
                          {isKm ? tool.shortKm : tool.shortEn}
                        </span>
                      </span>
                      <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-600 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-400" />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-800/80 bg-[#080B10] pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-4 px-5 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-8 lg:px-10">
          <div className="flex items-center gap-4">
            <CyberVerseLogo size={20} showWordmark />
            <span className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">{copy.footerNote}</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => void handleOneClickInstall()}
              className="transition-colors hover:text-slate-200"
            >
              {isKm ? 'ដំឡើងអែប' : 'Install App'}
            </button>
            <button
              type="button"
              onClick={() => setLogoStudioOpen(true)}
              className="transition-colors hover:text-slate-200"
            >
              {isKm ? 'ប្តូរឡូហ្គោ' : 'Brand Logo'}
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="transition-colors hover:text-slate-200"
            >
              {copy.navSignIn}
            </button>
            <button
              type="button"
              onClick={onOpenRegister}
              className="transition-colors hover:text-slate-200"
            >
              {copy.createAccountBtn}
            </button>
          </div>
        </div>
      </footer>

      <CrossPlatformInstallModal
        open={installOpen}
        onClose={() => setInstallOpen(false)}
        lang={lang}
        onOpenPackager={requireAuth}
      />
      <LogoStudioModal
        open={logoStudioOpen}
        onClose={() => setLogoStudioOpen(false)}
        lang={lang}
      />
    </div>
  );
}
