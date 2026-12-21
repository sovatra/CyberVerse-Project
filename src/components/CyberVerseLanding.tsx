import { useState } from 'react';
import { ArrowRight, Cpu, Download, Globe, Laptop, Monitor, ShieldCheck, Terminal } from 'lucide-react';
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
    <div className="min-h-screen bg-[#0B1120] text-slate-100">
      {/* Clean 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0B1120]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-10">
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
            <a
              href="#endpoint"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navEndpoint}
            </a>
            <a href="#suite" className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
              {copy.navSuite}
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenLogin}
              className="rounded-md bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap shrink-0"
            >
              {copy.navSignIn}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        {/* Hero Split: Proposition & Auth Entry vs Modern Security 3D Globe */}
        <section className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium text-sky-400">{copy.kicker}</p>
              <div
                role="group"
                aria-label="Switch interface language"
                className="inline-flex items-center rounded-md border border-slate-800 bg-[#0E1626] p-0.5 shrink-0"
              >
                <Globe className="ml-1.5 mr-1 h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => onChangeLanguage('en')}
                  aria-pressed={lang === 'en'}
                  className={`rounded px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    lang === 'en' ? 'bg-slate-800 text-slate-50' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLanguage('km')}
                  aria-pressed={lang === 'km'}
                  className={`rounded px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    lang === 'km' ? 'bg-slate-800 text-slate-50' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ខ្មែរ
                </button>
              </div>
            </div>

            <h1 className="cv-fade-up mt-4 font-display text-[clamp(2rem,3.6vw,3.25rem)] font-bold leading-[1.14] tracking-tight text-slate-50">
              {copy.headline}
            </h1>

            <p className="cv-fade-up cv-delay-1 mt-4 max-w-xl text-base leading-relaxed text-slate-400">
              {copy.subhead}
            </p>

            <div className="cv-fade-up cv-delay-2 mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
              >
                <span>{copy.signInBtn}</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={onEnterGuest}
                className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-700 bg-[#111827] px-5 py-3 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 hover:bg-slate-800 whitespace-nowrap"
              >
                <span>{copy.guestBtn}</span>
              </button>
            </div>

            <div
              aria-label={lang === 'km' ? 'ប្រព័ន្ធប្រតិបត្តិការដែលគាំទ្រ' : 'Supported operating systems'}
              className="cv-fade-up cv-delay-3 mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-slate-800/70 pt-4 text-xs text-slate-400"
            >
              <span className="inline-flex items-center gap-1.5">
                <Monitor className="h-3.5 w-3.5 text-sky-400/90" aria-hidden="true" />
                <span>Windows</span>
              </span>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Laptop className="h-3.5 w-3.5 text-sky-400/90" aria-hidden="true" />
                <span>macOS</span>
              </span>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Terminal className="h-3.5 w-3.5 text-sky-400/90" aria-hidden="true" />
                <span>Linux</span>
              </span>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-sky-400/90" aria-hidden="true" />
                <span>{lang === 'km' ? 'ឧបករណ៍បណ្តាញ' : 'Appliances'}</span>
              </span>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <button
                type="button"
                onClick={() => setInstallOpen(true)}
                className="inline-flex items-center gap-1.5 font-medium text-sky-400 transition-colors hover:text-sky-300 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'km' ? 'Scripts ដំឡើង' : 'Install Scripts'}</span>
              </button>
            </div>

            <p className="cv-fade-up cv-delay-3 mt-3 max-w-xl text-xs leading-relaxed text-slate-500">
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

        {/* Full-Width 4-Column Quantitative Strip */}
        <section
          aria-label="Global CyberVerse platform coverage"
          className="mt-12 grid grid-cols-2 divide-y divide-slate-800/80 rounded-xl border border-slate-800/80 bg-[#0E1626] sm:grid-cols-4 sm:divide-x sm:divide-y-0"
        >
          {copy.metrics.map((metric) => (
            <div key={metric.label} className="p-5">
              <p className="text-xs text-slate-400">{metric.label}</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-50 sm:text-3xl">
                {metric.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{metric.note}</p>
            </div>
          ))}
        </section>

        {/* Asymmetric Two-Pillar Capability Overview */}
        <section className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div
            id="endpoint"
            className="rounded-xl border border-slate-800/80 bg-[#111827] p-6 lg:col-span-7"
          >
            <div className="flex items-center gap-2.5">
              <Laptop className="h-5 w-5 text-sky-400 shrink-0" />
              <h2 className="font-display text-lg font-semibold text-slate-100">
                {copy.endpointSectionTitle}
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              {copy.endpointSectionDesc}
            </p>
            <ul className="mt-5 grid grid-cols-1 gap-2.5 border-t border-slate-800/70 pt-4 text-xs text-slate-300 sm:grid-cols-2">
              {copy.endpointHighlights.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span aria-hidden="true" className="text-sky-400 font-bold">
                    ·
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            id="suite"
            className="rounded-xl border border-slate-800/80 bg-[#111827] p-6 lg:col-span-5"
          >
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0" />
              <h2 className="font-display text-lg font-semibold text-slate-100">
                {copy.suiteSectionTitle}
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              {copy.suiteSectionDesc}
            </p>
            <ul className="mt-5 space-y-2 border-t border-slate-800/70 pt-4 text-xs text-slate-300">
              {copy.suiteHighlights.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span aria-hidden="true" className="text-emerald-400 font-bold">
                    ·
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="mt-12 border-t border-slate-800/80 bg-[#0B1120]">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-slate-500 sm:px-6 lg:px-10">
          <span>{copy.footerNote}</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setInstallOpen(true)}
              className="text-slate-400 hover:text-slate-100 transition-colors"
            >
              {lang === 'km' ? 'ដំឡើងអែប' : 'Install App'}
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="text-slate-400 hover:text-slate-100 transition-colors"
            >
              {copy.navSignIn}
            </button>
            <button
              type="button"
              onClick={onEnterGuest}
              className="text-slate-400 hover:text-slate-100 transition-colors"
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
