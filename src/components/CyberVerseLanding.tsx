import { useState } from 'react';
import {
  ArrowRight,
  Cpu,
  Download,
  Gauge,
  Globe,
  GraduationCap,
  Laptop,
  Monitor,
  Package,
  Palette,
  ShieldAlert,
  Terminal,
} from 'lucide-react';
import { getCyberVerseCopy } from '../lib/cyberverseCopy';
import { findBrandLogo } from '../lib/logoCatalog';
import type { Language } from '../lib/types';
import { DEFAULT_UI_THEME, type UiThemePreset } from '../lib/uiThemeCatalog';
import { WORKSPACE_PILLARS, getToolsByPillar } from '../lib/workspaceCatalog';
import { CrossPlatformInstallModal } from './CrossPlatformInstallModal';
import { CyberVerseHeroGlobe } from './CyberVerseHeroGlobe';
import { CyberVerseLogo, useSelectedBrandLogoId } from './CyberVerseLogo';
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
  const activeLogoId = useSelectedBrandLogoId();
  const activeLogo = findBrandLogo(activeLogoId);
  const [selectedHubId, setSelectedHubId] = useState('hub-pnh');
  const [installOpen, setInstallOpen] = useState(false);
  const [logoStudioOpen, setLogoStudioOpen] = useState(false);
  const isKm = lang === 'km';
  void DEFAULT_UI_THEME;

  const requireAuth = () => {
    onOpenLogin();
  };

  return (
    <div className="min-h-screen overflow-x-clip text-slate-100">
      {/* Crisp Obsidian Top Header */}
      <header className="cv-header sticky top-0 z-30 border-b border-slate-800/90">
        <div className="mx-auto flex h-14 max-w-[1480px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <a
            href="#top"
            className="shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            <CyberVerseLogo size={26} showWordmark />
          </a>

          <nav
            aria-label="CyberVerse navigation"
            className="hidden items-center gap-6 text-xs font-medium text-slate-400 md:flex"
          >
            <a href="#cs-careers" className="whitespace-nowrap font-semibold text-cyan-400 transition-colors hover:text-cyan-300">
              {isKm ? 'អាជីព & ឧបករណ៍ CS' : 'CS Careers & PDF'}
            </a>
            <a href="#aegis" className="whitespace-nowrap text-emerald-400 transition-colors hover:text-emerald-300">
              AEGIS ZERO
            </a>
            <a href="#pillars" className="whitespace-nowrap transition-colors hover:text-slate-100">
              {isKm ? 'ផ្នែកប្រតិបត្តិការ ៤' : 'Command Architecture'}
            </a>
            <a href="#desktop-packager" className="whitespace-nowrap transition-colors hover:text-slate-100">
              Desktop Packager (.rpm/.exe/.dmg)
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setInstallOpen(true)}
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-800 bg-[#090C12] px-3 py-1.5 text-xs font-medium text-cyan-300 hover:border-cyan-500/50 md:inline-flex"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isKm ? 'ដំឡើងអែប' : 'Install'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="shrink-0 whitespace-nowrap rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 sm:px-4"
            >
              {copy.navSignIn}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-[1480px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-12">
        {/* Hero Split */}
        <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="flex flex-col justify-center lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-400">
                {copy.kicker}
              </p>
              <div
                role="group"
                aria-label="Switch interface language"
                className="inline-flex shrink-0 items-center rounded-lg border border-slate-800 bg-[#0E131B] p-0.5"
              >
                <Globe className="ml-1.5 mr-1 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => onChangeLanguage('en')}
                  aria-pressed={lang === 'en'}
                  className={`whitespace-nowrap rounded px-2 py-1 text-xs font-medium transition-colors ${
                    lang === 'en' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLanguage('km')}
                  aria-pressed={lang === 'km'}
                  className={`whitespace-nowrap rounded px-2 py-1 text-xs font-medium transition-colors ${
                    lang === 'km' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ខ្មែរ
                </button>
              </div>
            </div>

            <h1 className="cv-fade-up mt-4 font-display text-[clamp(1.85rem,3.2vw,3rem)] font-bold leading-[1.15] tracking-tight text-slate-50">
              {copy.headline}
            </h1>

            <p className="cv-fade-up cv-delay-1 mt-4 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
              {copy.subhead}
            </p>

            <div className="cv-fade-up cv-delay-2 mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
              >
                <span>{copy.signInBtn}</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={onOpenRegister}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-800 bg-[#0E131B] px-5 py-3 text-sm font-medium text-slate-100 transition-colors hover:border-emerald-500/50 hover:bg-[#131B28]"
              >
                <span>{copy.createAccountBtn}</span>
              </button>
            </div>

            <div
              aria-label={isKm ? 'ប្រព័ន្ធប្រតិបត្តិការដែលគាំទ្រ' : 'Supported operating systems'}
              className="cv-fade-up cv-delay-3 mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-slate-800/90 pt-4 text-xs text-slate-400"
            >
              <span className="inline-flex items-center gap-1.5">
                <Monitor className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                <span>Windows</span>
              </span>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Laptop className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                <span>macOS</span>
              </span>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Terminal className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                <span>Linux (.rpm/.deb)</span>
              </span>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                <span>iOS / Android</span>
              </span>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <button
                type="button"
                onClick={() => setInstallOpen(true)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-emerald-400 transition-colors hover:text-emerald-300"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isKm ? 'ដំឡើងអែប / Scripts' : 'Install Scripts'}</span>
              </button>
            </div>
          </div>

          <div className="cv-fade-up cv-delay-2 lg:col-span-7">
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
        </section>

        {/* Core Real Operations Strip */}
        <section
          id="aegis"
          aria-label={isKm ? 'ឧបករណ៍ស្នូលក្នុង CyberVerse' : 'Core CyberVerse capabilities'}
          className="mt-10 scroll-mt-20"
        >
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-400">
                {isKm ? 'មុខងារប្រតិបត្តិការពិតប្រាកដ' : 'Live Production Capabilities · Zero Prototypes'}
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-slate-50">
                {isKm
                  ? 'Command Grid, AEGIS ZERO, Packager (.rpm/.exe/.dmg) & Real Telemetry'
                  : 'Command Grid, AEGIS ZERO, Desktop Packager & Live Device Telemetry'}
              </h2>
            </div>
            <button
              type="button"
              onClick={requireAuth}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0E131B] px-3.5 py-2 text-xs font-semibold text-emerald-400 hover:border-emerald-500/40"
            >
              <span>{isKm ? 'ចូលប្រើ Command Grid' : 'Sign In to Access'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div
            id="cs-careers"
            className="mb-4 flex scroll-mt-20 flex-col gap-4 rounded-2xl border border-emerald-500/35 bg-[#0E131B] p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/35 bg-emerald-950/35">
                <GraduationCap className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                  {isKm
                    ? 'មុខងារសំខាន់ថ្មី · ១២ អាជីព · ៩ ឧបករណ៍ · តេស្ត ៣៦ សំណួរ · PDF'
                    : 'NEW FLAGSHIP HUB · 12 CAREERS · 9 LIVE TOOLS · 36-Q QUIZ · PDF'}
                </p>
                <h3 className="font-display text-lg font-bold text-slate-50">
                  {isKm
                    ? 'មគ្គុទ្ទេសក៍អាជីព Computer Science & កញ្ចប់ឧបករណ៍វិស្វកម្ម'
                    : 'Computer Science Career Guide & Engineering Toolkit'}
                </h3>
                <p className="max-w-3xl text-xs leading-relaxed text-slate-400">
                  {isKm
                    ? 'សម្រាប់និស្សិត Computer Science៖ ស្វែងយល់ថាមុខវិជ្ជាដែលរៀនត្រូវនឹងការងារពិតអ្វីខ្លះ ធ្វើតេស្តវាស់សមត្ថភាព ៣៦ សំណួរតាមតួនាទី ទាញយកសៀវភៅ PDF ណែនាំ និងប្រើឧបករណ៍វិស្វកម្មពិត ៩ មុខ។'
                    : 'Built for CS students: map university courses to 12 real-world careers, take a dynamic 36-question role readiness quiz, export a bilingual A4 PDF guide, and use 9 interactive engineering tools.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={requireAuth}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
            >
              <span>{isKm ? 'ចូលប្រើមគ្គុទ្ទេសក៍ CS' : 'Sign In for CS Hub'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-[#0E131B] p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <ShieldAlert className="h-5 w-5 text-emerald-400" />
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    ANTI-AI CORE
                  </span>
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-slate-50">AEGIS ZERO</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {isKm
                    ? 'ស្កេន website/API ផ្ទាល់ រក AI bot ក្នុង logs ពិត ការពារ prompt injection និងបង្កើតច្បាប់ WAF។'
                    : 'Live website/API exposure scan, AI-agent crawler log detector, prompt-injection shield & Nginx/Cloudflare rules.'}
                </p>
              </div>
              <button
                type="button"
                onClick={requireAuth}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
              >
                <span>{isKm ? 'ចូលប្រើ AEGIS Monitor' : 'Sign In for AEGIS'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div
              id="desktop-packager"
              className="flex scroll-mt-24 flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-[#0E131B] p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Package className="h-5 w-5 text-cyan-400" />
                  <span className="font-mono text-[10px] font-semibold text-cyan-300">
                    .exe · .rpm · .dmg
                  </span>
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-slate-50">
                  Desktop App Packager
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {isKm
                    ? 'បង្កើត script និងទាញយកការណែនាំ build កម្មវិធីពិត Windows (.exe), Fedora Workstation (.rpm), Ubuntu (.deb), macOS (.dmg)។'
                    : 'Build native Electron installers for Fedora Linux (.rpm / .AppImage), Windows (.exe), Ubuntu (.deb), and macOS (.dmg).'}
                </p>
              </div>
              <button
                type="button"
                onClick={requireAuth}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-3.5 py-2 text-xs font-semibold text-cyan-300 hover:border-cyan-500/50"
              >
                <span>{isKm ? 'ចូលប្រើ Packager' : 'Sign In for Packager'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-[#0E131B] p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Gauge className="h-5 w-5 text-cyan-400" />
                  <span className="font-mono text-[10px] font-semibold text-cyan-300">
                    Speedtest + MPTC
                  </span>
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-slate-50">
                  {isKm ? 'វាស់ល្បឿន WiFi & Forensics' : 'Live WiFi Speed & Forensics'}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {isKm
                    ? 'តេស្តល្បឿន Download/Upload ផ្ទាល់ ពិនិត្យ SHA-256 ឯកសារក្នុងម៉ាស៊ីន និងពិនិត្យ Breach ដោយសុវត្ថិភាព។'
                    : 'Real-time broadband throughput speedtest, HIBP k-anonymity leak check, email header parser & Wi-Fi recovery.'}
                </p>
              </div>
              <button
                type="button"
                onClick={requireAuth}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-3.5 py-2 text-xs font-semibold text-slate-100 hover:border-slate-600"
              >
                <span>{isKm ? 'ចូលប្រើតេស្តល្បឿន WiFi' : 'Sign In for Speed Test'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-[#0E131B] p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Palette className="h-5 w-5 text-emerald-400" />
                  <span className="font-mono text-[10px] font-semibold text-emerald-300">
                    #04 Default · 12 Logos
                  </span>
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-slate-50">
                  {isKm ? 'ស្ទូឌីយ៉ូឡូហ្គោ (១២ ម៉ូដ)' : 'Logo Studio (12 Designs)'}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {isKm
                    ? `ឡូហ្គោលំនាំដើមគឺ #04 Orbital Core Sphere (កំពុងប្រើ៖ #${activeLogo.number})។ ប្តូរឡូហ្គោបានគ្រប់ពេល។`
                    : `Default brand mark is #04 Orbital Core Sphere (active: #${activeLogo.number} ${activeLogo.name}). Switch across 12 logos anytime.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLogoStudioOpen(true)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-3.5 py-2 text-xs font-semibold text-slate-100 hover:border-emerald-500/50"
              >
                <span>{isKm ? 'ជ្រើសរើសឡូហ្គោ' : 'Choose Logo'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* Organized 4 Command Pillars */}
        <section id="pillars" className="mt-10 scroll-mt-20">
          <div className="mb-4">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-cyan-400">
              {isKm ? 'ស្ថាបត្យកម្ម ៤ ផ្នែកផ្លូវការ' : '4-Domain Operational Structure'}
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-50">
              {isKm
                ? 'មុខងារពិតប្រាកដទាំងអស់រៀបចំតាមក្រុមជំនាញ'
                : 'Every Real Security Module Organized by Domain'}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {WORKSPACE_PILLARS.map((pillar) => {
              const tools = getToolsByPillar(pillar.id);
              return (
                <div
                  key={pillar.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0E131B] p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-bold text-emerald-400">
                          {pillar.code}
                        </span>
                        <h3 className="font-display text-base font-semibold text-slate-100">
                          {isKm ? pillar.labelKm : pillar.labelEn}
                        </h3>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500">
                        {tools.length} {isKm ? 'ឧបករណ៍' : 'modules'}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      {isKm ? pillar.summaryKm : pillar.summaryEn}
                    </p>

                    <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-800 pt-3.5 sm:grid-cols-2">
                      {tools.map((tool) => (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={requireAuth}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#090C12] px-3 py-2 text-left text-xs transition hover:border-emerald-500/40"
                        >
                          <span className="min-w-0">
                            <span className="block truncate font-semibold text-slate-100">
                              {isKm ? tool.titleKm : tool.titleEn}
                            </span>
                            <span className="block truncate text-[10px] text-slate-500">
                              {isKm ? tool.shortKm : tool.shortEn}
                            </span>
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="mt-10 border-t border-slate-800/90 bg-[#0D121B] pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-slate-400 sm:px-6 lg:px-10">
          <span>{copy.footerNote}</span>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setInstallOpen(true)}
              className="transition-colors hover:text-slate-100"
            >
              {isKm ? 'ដំឡើងអែប' : 'Install App'}
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="transition-colors hover:text-slate-100"
            >
              {copy.navSignIn}
            </button>
            <button
              type="button"
              onClick={onOpenRegister}
              className="transition-colors hover:text-slate-100"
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
