import { useState } from 'react';
import {
  ArrowRight,
  Cpu,
  Download,
  Globe,
  Laptop,
  Monitor,
  ShieldCheck,
  Smartphone,
  Terminal,
  Wrench,
} from 'lucide-react';
import { getCyberVerseCopy } from '../lib/cyberverseCopy';
import type { Language } from '../lib/types';
import { CrossPlatformInstallModal } from './CrossPlatformInstallModal';
import { CyberVerseHeroGlobe } from './CyberVerseHeroGlobe';
import { CyberVerseLogo } from './CyberVerseLogo';

interface CyberVerseLandingProps {
  lang: Language;
  onChangeLanguage: (lang: Language) => void;
  onOpenLogin: () => void;
  onEnterGuest: () => void;
}

export function CyberVerseLanding({
  lang,
  onChangeLanguage,
  onOpenLogin,
  onEnterGuest,
}: CyberVerseLandingProps) {
  const copy = getCyberVerseCopy(lang).landing;
  const [selectedHubId, setSelectedHubId] = useState('hub-pnh');
  const [installOpen, setInstallOpen] = useState(false);

  return (
    <div className="min-h-screen overflow-x-clip text-slate-100">
      {/* Liquid Glass Top Navigation */}
      <div className="sticky top-0 z-30 px-3 pt-3 sm:px-6 lg:px-10">
        <header className="cv-header mx-auto max-w-[1480px] rounded-[22px] border">
          <div className="flex h-14 items-center justify-between gap-4 px-4 sm:h-16 sm:gap-8 sm:px-6">
            <a
              href="#top"
              className="whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
            >
              <CyberVerseLogo size={26} showWordmark />
            </a>

            <nav
              aria-label="CyberVerse overview"
              className="hidden items-center gap-6 text-sm font-medium text-slate-400 md:flex"
            >
              <a href="#top" className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
                {copy.navSystems}
              </a>
              <a href="#endpoint" className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
                {copy.navEndpoint}
              </a>
              <a href="#command-hub" className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
                {lang === 'km' ? '43 ជួសជុល' : 'Command Hub'}
              </a>
              <a href="#suite" className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
                {copy.navSuite}
              </a>
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setInstallOpen(true)}
                className="lg-glass-button hidden items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-sky-300 sm:inline-flex whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{lang === 'km' ? 'ដំឡើងអែប' : 'Install'}</span>
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className="rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 sm:px-4 whitespace-nowrap shrink-0"
              >
                {copy.navSignIn}
              </button>
            </div>
          </div>
        </header>
      </div>

      <main id="top" className="mx-auto max-w-[1480px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-14">
        {/* Hero Split */}
        <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium text-sky-400">{copy.kicker}</p>
              <div
                role="group"
                aria-label="Switch interface language"
                className="lg-glass-input inline-flex items-center rounded-xl p-0.5 shrink-0"
              >
                <Globe className="ml-1.5 mr-1 h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => onChangeLanguage('en')}
                  aria-pressed={lang === 'en'}
                  className={`rounded-lg px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    lang === 'en' ? 'bg-sky-500/25 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLanguage('km')}
                  aria-pressed={lang === 'km'}
                  className={`rounded-lg px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    lang === 'km' ? 'bg-sky-500/25 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ខ្មែរ
                </button>
              </div>
            </div>

            <h1 className="cv-fade-up mt-4 font-display text-[clamp(1.85rem,3.4vw,3.15rem)] font-bold leading-[1.16] tracking-tight text-slate-50">
              {copy.headline}
            </h1>

            <p className="cv-fade-up cv-delay-1 mt-4 max-w-xl text-sm leading-relaxed text-slate-300/90 sm:text-base">
              {copy.subhead}
            </p>

            <div className="cv-fade-up cv-delay-2 mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-all hover:bg-sky-400 active:scale-[0.99] whitespace-nowrap"
              >
                <span>{copy.signInBtn}</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={onEnterGuest}
                className="lg-glass-button inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-medium text-slate-100 whitespace-nowrap"
              >
                <span>{copy.guestBtn}</span>
              </button>
            </div>

            <div
              aria-label={lang === 'km' ? 'ប្រព័ន្ធប្រតិបត្តិការដែលគាំទ្រ' : 'Supported operating systems'}
              className="cv-fade-up cv-delay-3 mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-white/10 pt-4 text-xs text-slate-400"
            >
              <span className="inline-flex items-center gap-1.5">
                <Monitor className="h-3.5 w-3.5 text-sky-400/90" aria-hidden="true" />
                <span>Windows</span>
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Laptop className="h-3.5 w-3.5 text-sky-400/90" aria-hidden="true" />
                <span>macOS</span>
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Terminal className="h-3.5 w-3.5 text-sky-400/90" aria-hidden="true" />
                <span>Linux</span>
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-sky-400/90" aria-hidden="true" />
                <span>{lang === 'km' ? 'iOS / Android' : 'iOS / Android'}</span>
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <button
                type="button"
                onClick={() => setInstallOpen(true)}
                className="inline-flex items-center gap-1.5 font-medium text-sky-400 transition-colors hover:text-sky-300 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'km' ? 'ដំឡើងអែប / Scripts' : 'Install Scripts'}</span>
              </button>
            </div>

            <p className="cv-fade-up cv-delay-3 mt-3 max-w-xl text-xs leading-relaxed text-slate-400">
              {copy.guestNote}
            </p>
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

        {/* Up-to-date 4-Column Quantitative Liquid Glass Strip */}
        <section
          aria-label="Global CyberVerse platform coverage"
          className="lg-glass mt-10 grid grid-cols-2 divide-y divide-white/10 overflow-hidden rounded-[24px] sm:mt-12 sm:grid-cols-4 sm:divide-x sm:divide-y-0"
        >
          {copy.metrics.map((metric) => (
            <div key={metric.label} className="p-4 sm:p-5">
              <p className="text-xs text-slate-400">{metric.label}</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-50 sm:text-3xl">
                {metric.value}
              </p>
              <p className="mt-1 text-[11px] text-slate-400 sm:text-xs">{metric.note}</p>
            </div>
          ))}
        </section>

        {/* 4 Current Platform Pillar Cards (Liquid Glass) */}
        <section className="mt-10 grid grid-cols-1 gap-5 sm:mt-12 md:grid-cols-2">
          <div id="endpoint" className="lg-glass rounded-[24px] p-6">
            <div className="flex items-center gap-2.5">
              <Laptop className="h-5 w-5 shrink-0 text-sky-400" />
              <h2 className="font-display text-lg font-semibold text-slate-100">
                {copy.endpointSectionTitle}
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-300/90">
              {copy.endpointSectionDesc}
            </p>
            <ul className="mt-4 grid grid-cols-1 gap-2 border-t border-white/10 pt-4 text-xs text-slate-300 sm:grid-cols-2">
              {copy.endpointHighlights.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span aria-hidden="true" className="font-bold text-sky-400">·</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div id="command-hub" className="lg-glass rounded-[24px] p-6">
            <div className="flex items-center gap-2.5">
              <Wrench className="h-5 w-5 shrink-0 text-sky-300" />
              <h2 className="font-display text-lg font-semibold text-slate-100">
                {copy.commandHubTitle}
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-300/90">
              {copy.commandHubDesc}
            </p>
            <ul className="mt-4 grid grid-cols-1 gap-2 border-t border-white/10 pt-4 text-xs text-slate-300 sm:grid-cols-2">
              {copy.commandHubHighlights.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span aria-hidden="true" className="font-bold text-sky-300">·</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div id="mobile-hub" className="lg-glass rounded-[24px] p-6">
            <div className="flex items-center gap-2.5">
              <Smartphone className="h-5 w-5 shrink-0 text-amber-300" />
              <h2 className="font-display text-lg font-semibold text-slate-100">
                {copy.mobileSectionTitle}
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-300/90">
              {copy.mobileSectionDesc}
            </p>
            <ul className="mt-4 grid grid-cols-1 gap-2 border-t border-white/10 pt-4 text-xs text-slate-300 sm:grid-cols-2">
              {copy.mobileHighlights.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span aria-hidden="true" className="font-bold text-amber-300">·</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div id="suite" className="lg-glass rounded-[24px] p-6">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-400" />
              <h2 className="font-display text-lg font-semibold text-slate-100">
                {copy.suiteSectionTitle}
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-300/90">
              {copy.suiteSectionDesc}
            </p>
            <ul className="mt-4 grid grid-cols-1 gap-2 border-t border-white/10 pt-4 text-xs text-slate-300 sm:grid-cols-2">
              {copy.suiteHighlights.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span aria-hidden="true" className="font-bold text-emerald-400">·</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="mt-10 border-t border-white/10 bg-slate-950/30 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-slate-400 sm:px-6 lg:px-10">
          <span>{copy.footerNote}</span>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setInstallOpen(true)}
              className="hover:text-slate-100 transition-colors"
            >
              {lang === 'km' ? 'ដំឡើងអែប' : 'Install App'}
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="hover:text-slate-100 transition-colors"
            >
              {copy.navSignIn}
            </button>
            <button
              type="button"
              onClick={onEnterGuest}
              className="hover:text-slate-100 transition-colors"
            >
              {copy.guestBtn}
            </button>
          </div>
        </div>
      </footer>

      <CrossPlatformInstallModal
        open={installOpen}
        onClose={() => setInstallOpen(false)}
        lang={lang}
      />
    </div>
  );
}
