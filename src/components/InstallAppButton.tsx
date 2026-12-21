import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clipboard,
  Download,
  Globe,
  Laptop,
  Monitor,
  Smartphone,
  Tablet,
  Terminal,
  WifiOff,
  X,
} from 'lucide-react';
import {
  buildLinuxInstallCommand,
  buildMacInstallCommand,
  buildWindowsInstallCommand,
  resolveInstallAppUrl,
} from '../lib/desktopInstallers';
import type { Language } from '../lib/types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

type PlatformTab = 'windows' | 'macos' | 'linux' | 'ios' | 'android' | 'domain';

function detectDefaultTab(): PlatformTab {
  if (typeof navigator === 'undefined') return 'windows';
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  if (/mac os x|macintosh/.test(ua)) return 'macos';
  if (/linux/.test(ua)) return 'linux';
  return 'windows';
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isDesktopShell, setIsDesktopShell] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    const desktop = Boolean(
      (window as unknown as { cyberverseDesktop?: { isDesktop?: boolean } }).cyberverseDesktop?.isDesktop
    );
    setIsInstalled(standalone);
    setIsDesktopShell(desktop);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const triggerPrompt = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    canPrompt: Boolean(deferredPrompt),
    isInstalled,
    isDesktopShell,
    triggerPrompt,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);
  return isOnline;
}

export function OfflineBanner({ lang }: { lang: Language }) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div
      role="status"
      className="fixed bottom-16 left-4 z-50 inline-flex items-center gap-2 rounded-md border border-amber-700/60 bg-amber-950/90 px-3 py-1.5 text-xs font-medium text-amber-100 shadow-lg lg:bottom-4"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>
        {lang === 'km'
          ? 'Offline Mode — កំពុងប្រើទិន្នន័យដែលបានរក្សាទុកក្នុងម៉ាស៊ីន'
          : 'Offline Mode — Local tools & cached files stay active'}
      </span>
    </div>
  );
}

interface InstallAppButtonProps {
  lang: Language;
  compact?: boolean;
}

export function InstallAppButton({ lang, compact = false }: InstallAppButtonProps) {
  const { canPrompt, isInstalled, isDesktopShell, triggerPrompt } = usePWAInstall();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<PlatformTab>(() => detectDefaultTab());
  const [justInstalled, setJustInstalled] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const installUrl = useMemo(() => resolveInstallAppUrl(), []);
  const windowsCmd = useMemo(() => buildWindowsInstallCommand(installUrl), [installUrl]);
  const linuxCmd = useMemo(() => buildLinuxInstallCommand(installUrl), [installUrl]);
  const macCmd = useMemo(() => buildMacInstallCommand(installUrl), [installUrl]);

  if (isInstalled || isDesktopShell) {
    return null;
  }

  const tabs: Array<{
    id: PlatformTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'windows', label: 'Windows', icon: Monitor },
    { id: 'macos', label: 'macOS', icon: Laptop },
    { id: 'linux', label: 'Linux', icon: Terminal },
    { id: 'ios', label: 'iPhone / iPad', icon: Tablet },
    { id: 'android', label: 'Android', icon: Smartphone },
    { id: 'domain', label: lang === 'km' ? 'ភ្ជាប់ Domain' : 'Own Domain', icon: Globe },
  ];

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  const renderCommandBox = (key: string, label: string, command: string) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-slate-100">{label}</span>
        <button
          type="button"
          onClick={() => void handleCopy(key, command)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-slate-700 bg-[#111827] px-2.5 py-1 text-[11px] font-medium text-sky-300 transition-colors hover:bg-slate-800 whitespace-nowrap"
        >
          {copiedKey === key ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span>{lang === 'km' ? 'បានចម្លង!' : 'Copied!'}</span>
            </>
          ) : (
            <>
              <Clipboard className="h-3.5 w-3.5" />
              <span>{lang === 'km' ? 'ចម្លងពាក្យបញ្ជា' : 'Copy Command'}</span>
            </>
          )}
        </button>
      </div>
      <pre className="block max-h-28 overflow-auto whitespace-pre-wrap break-all rounded border border-slate-800 bg-[#111827] px-3 py-2 font-mono text-[11px] leading-relaxed text-sky-300">
        <code>{command}</code>
      </pre>
    </div>
  );

  const handleInstallClick = async () => {
    if (canPrompt) {
      const ok = await triggerPrompt();
      if (ok) {
        setJustInstalled(true);
        return;
      }
    }
    setOpen(true);
  };

  return (
    <>
      {compact ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title={lang === 'km' ? 'ដំឡើងអែប (Windows / Mac / Linux / Mobile)' : 'Install App on Any Device'}
          aria-label={lang === 'km' ? 'ដំឡើងអែប' : 'Install App'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-800 bg-[#0B1120] text-sky-400 transition-colors hover:border-slate-700 hover:bg-slate-800"
        >
          <Download className="h-4 w-4" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleInstallClick()}
          className="flex w-full items-center justify-center gap-2 rounded-md border border-sky-700/50 bg-sky-950/30 px-3 py-2 text-xs font-semibold text-sky-300 transition-colors hover:bg-sky-900/40 whitespace-nowrap"
        >
          {justInstalled ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          ) : (
            <Download className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>
            {justInstalled
              ? lang === 'km'
                ? 'បានដំឡើងរួច'
                : 'Installed'
              : canPrompt
                ? lang === 'km'
                  ? 'ដំឡើង CyberVerse'
                  : 'Install CyberVerse'
                : lang === 'km'
                  ? 'ដំឡើងអែប / Desktop'
                  : 'Install App & Desktop'}
          </span>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-800 bg-[#0E1626] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800/80 pb-4">
              <div>
                <h2 id="install-modal-title" className="font-display text-lg font-semibold text-slate-50">
                  {lang === 'km'
                    ? 'ដំឡើង CyberVerse លើគ្រប់ឧបករណ៍'
                    : 'Install CyberVerse on Any Device'}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {lang === 'km'
                    ? 'ចម្លងពាក្យបញ្ជាតែ 1 បន្ទាត់ខាងក្រោមដើម្បីដំឡើងភ្លាមៗពី Folder ណាក៏បាន — មិនបាច់ទាញយក ZIP ឬទិញ Domain ថ្មីឡើយ។'
                    : 'Run one copy-paste command from any folder to install CyberVerse immediately—no ZIP export, no npm build, and no custom domain required.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={lang === 'km' ? 'បិទ' : 'Close'}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {canPrompt && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-700/40 bg-sky-950/20 p-3.5 text-xs">
                <span className="text-slate-200">
                  {lang === 'km'
                    ? 'Browser នេះគាំទ្រការដំឡើង 1-Click ភ្លាមៗ!'
                    : 'Your browser supports instant 1-click app installation.'}
                </span>
                <button
                  type="button"
                  onClick={() => void triggerPrompt().then((ok) => ok && setOpen(false))}
                  className="rounded-md bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 whitespace-nowrap"
                >
                  {lang === 'km' ? 'ដំឡើងឥឡូវនេះ' : 'Install Now'}
                </button>
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Operating system install instructions">
              {tabs.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(item.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-sky-500/15 text-sky-300 ring-1 ring-inset ring-sky-500/40'
                        : 'bg-[#0B1120] text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 space-y-4 rounded-lg border border-slate-800 bg-[#0B1120] p-4 text-xs leading-relaxed text-slate-300">
              {tab === 'windows' && (
                <>
                  {renderCommandBox(
                    'win-one',
                    lang === 'km'
                      ? '1) ដំឡើងភ្លាមៗតាម PowerShell (មិនបាច់ទាញ ZIP)'
                      : '1) Instant PowerShell Install (Works From Any Folder)',
                    windowsCmd
                  )}
                  <p className="text-[11px] text-slate-400">
                    {lang === 'km'
                      ? 'បង្កើត Shortcut លើ Desktop & Start Menu ជាមួយរូប Icon ពិត។ បើកក្នុង Chrome/Edge App Window ដូចកម្មវិធីធម្មតា។'
                      : 'Downloads the real CyberVerse icon and creates Desktop & Start Menu shortcuts launching in standalone app mode (no Admin needed).'}
                  </p>
                  {renderCommandBox(
                    'win-src',
                    lang === 'km'
                      ? '2) បង្កើតឯកសារ .exe Offline (ពី ZIP Project ដែលបានពន្លា)'
                      : '2) Optional: Build Offline .exe (Inside Extracted ZIP Folder)',
                    'powershell -ExecutionPolicy Bypass -File scripts\\build-windows.ps1'
                  )}
                </>
              )}

              {tab === 'macos' && (
                <>
                  {renderCommandBox(
                    'mac-one',
                    lang === 'km'
                      ? '1) ដំឡើងភ្លាមៗតាម Terminal (មិនបាច់ទាញ ZIP)'
                      : '1) Instant macOS Terminal Install (Works From Any Folder)',
                    macCmd
                  )}
                  <p className="text-[11px] text-slate-400">
                    {lang === 'km'
                      ? 'បង្កើត ~/Applications/CyberVerse.app ភ្លាមៗ — បើកបានតាម Spotlight ឬ Launchpad។'
                      : 'Creates ~/Applications/CyberVerse.app right away so it appears in Spotlight and Applications.'}
                  </p>
                  {renderCommandBox(
                    'mac-src',
                    lang === 'km'
                      ? '2) បង្កើតឯកសារ .dmg Offline (ពី ZIP Project ដែលបានពន្លា)'
                      : '2) Optional: Build Offline .dmg (Inside Extracted ZIP Folder)',
                    'bash scripts/build-macos.sh'
                  )}
                </>
              )}

              {tab === 'linux' && (
                <>
                  {renderCommandBox(
                    'lin-one',
                    lang === 'km'
                      ? '1) ដំឡើងភ្លាមៗលើ Fedora / Ubuntu / Arch (មិនបាច់ទាញ ZIP)'
                      : '1) Instant Linux Install — Fedora, Ubuntu, Arch (Works From Any Folder)',
                    linuxCmd
                  )}
                  <p className="text-[11px] text-slate-400">
                    {lang === 'km'
                      ? 'បង្កើត Launcher ក្នុងម៉ឺនុយ Apps ជាមួយ Icon ពិត។ ប្រើបានភ្លាមៗពី ~ ដោយមិនបាច់ sudo ឬ npm។'
                      : 'Adds CyberVerse with its real icon straight to your Fedora/Linux Apps menu using Chrome/Chromium/Brave/Edge (no sudo, no npm, works directly from ~).'}
                  </p>
                  {renderCommandBox(
                    'lin-src',
                    lang === 'km'
                      ? '2) បង្កើតឯកសារ .AppImage Offline (ពី ZIP Project ដែលបានពន្លា)'
                      : '2) Optional: Build Offline .AppImage (Inside Extracted ZIP Folder)',
                    'bash scripts/build-fedora.sh'
                  )}
                </>
              )}

              {tab === 'ios' && (
                <>
                  <p className="font-semibold text-slate-100">
                    {lang === 'km' ? 'iPhone និង iPad (Safari)' : 'iPhone & iPad (Safari)'}
                  </p>
                  <ol className="list-decimal space-y-1.5 pl-4">
                    <li>
                      {lang === 'km'
                        ? 'បើក CyberVerse ក្នុងកម្មវិធី Safari (iOS / iPadOS)។'
                        : 'Open CyberVerse in Safari on your iPhone or iPad.'}
                    </li>
                    <li>
                      {lang === 'km'
                        ? 'ចុចប៊ូតុង Share (ប្រអប់មានព្រួញឡើងលើ)។'
                        : 'Tap the Share button in the Safari toolbar.'}
                    </li>
                    <li>
                      {lang === 'km'
                        ? 'អូសចុះក្រោម រួចចុច “Add to Home Screen” (បន្ថែមទៅអេក្រង់ដើម) ហើយចុច Add។'
                        : 'Scroll down and tap “Add to Home Screen”, then tap Add.'}
                    </li>
                  </ol>
                </>
              )}

              {tab === 'android' && (
                <>
                  <p className="font-semibold text-slate-100">
                    {lang === 'km' ? 'ទូរស័ព្ទ និង Tablet Android (Chrome / Samsung Internet)' : 'Android Phones & Tablets (Chrome / Edge)'}
                  </p>
                  <ol className="list-decimal space-y-1.5 pl-4">
                    <li>
                      {lang === 'km'
                        ? 'បើក CyberVerse ក្នុង Chrome, Edge ឬ Samsung Internet។'
                        : 'Open CyberVerse in Chrome, Edge, or Samsung Internet.'}
                    </li>
                    <li>
                      {lang === 'km'
                        ? 'ចុច Menu (ចំណុច 3) នៅខាងលើស្តាំ។'
                        : 'Tap the three-dot menu in the top-right corner.'}
                    </li>
                    <li>
                      {lang === 'km'
                        ? 'ជ្រើសរើស “Install app” ឬ “Add to Home screen”។'
                        : 'Tap “Install app” or “Add to Home screen”.'}
                    </li>
                  </ol>
                </>
              )}

              {tab === 'domain' && (
                <>
                  <p className="font-semibold text-slate-100">
                    {lang === 'km'
                      ? 'ប្រើប្រាស់ដូម៉ែនដែលអ្នកមានស្រាប់នៅពេលក្រោយ'
                      : 'Attach Your Existing Domain Whenever You Are Ready'}
                  </p>
                  <p>
                    {lang === 'km'
                      ? 'ឥឡូវនេះអ្នកអាចប្រើ និងចែករំលែក Link បច្ចុប្បន្នបានដោយឥតគិតថ្លៃ។ នៅពេលណាអ្នកចង់ដាក់លើ Domain ផ្ទាល់ខ្លួន (ឧ. sec.yourdomain.com)៖'
                      : 'Keep using the current shared URL right now with zero extra cost. When you are ready to mount it under your own domain:'}
                  </p>
                  <ol className="list-decimal space-y-1.5 pl-4">
                    <li>
                      {lang === 'km'
                        ? 'Deploy គម្រោងនេះទៅ Hosting (Cloud Run / Firebase Hosting / VPS)។'
                        : 'Host the app build or container on Cloud Run, Firebase Hosting, or your VPS.'}
                    </li>
                    <li>
                      {lang === 'km'
                        ? 'បន្ថែម DNS CNAME ឬ A Record ពី Subdomain របស់អ្នកទៅកាន់ Hosting។'
                        : 'Add a DNS CNAME or A record pointing your chosen subdomain to the host.'}
                    </li>
                    <li>
                      {lang === 'km'
                        ? 'បន្ថែម Domain ថ្មីនោះទៅក្នុង Firebase Console → Authentication → Settings → Authorized domains។'
                        : 'Add the domain in Firebase Console → Authentication → Settings → Authorized domains so Google Sign-In works smoothly.'}
                    </li>
                  </ol>
                </>
              )}
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md bg-slate-800 px-4 py-2 text-xs font-medium text-slate-100 hover:bg-slate-700"
              >
                {lang === 'km' ? 'បិទ' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
