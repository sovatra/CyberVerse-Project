import { useCallback, useEffect, useState } from 'react';
import { Download, MoreHorizontal, WifiOff } from 'lucide-react';
import {
  detectDesktopOsKey,
  pickPrimaryAssetForOs,
  type DesktopReleasesResponse,
} from '../lib/desktopReleases';
import type { Language } from '../lib/types';
import { CrossPlatformInstallModal } from './CrossPlatformInstallModal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let cachedReleases: DesktopReleasesResponse | null = null;
let inflightPromise: Promise<DesktopReleasesResponse | null> | null = null;

async function fetchDesktopReleases(force = false): Promise<DesktopReleasesResponse | null> {
  if (!force && cachedReleases) return cachedReleases;
  if (!force && inflightPromise) return inflightPromise;
  inflightPromise = fetch(`/api/desktop/releases${force ? '?refresh=1' : ''}`, { cache: 'no-store' })
    .then(async (res) => {
      if (!res.ok) return null;
      const data = (await res.json()) as DesktopReleasesResponse;
      cachedReleases = data;
      return data;
    })
    .catch(() => null)
    .finally(() => {
      inflightPromise = null;
    });
  return inflightPromise;
}

export function useDesktopReleases() {
  const [releases, setReleases] = useState<DesktopReleasesResponse | null>(cachedReleases);
  const [loading, setLoading] = useState(!cachedReleases);

  const refresh = useCallback(async (force = false) => {
    setLoading(true);
    const data = await fetchDesktopReleases(force);
    setReleases(data);
    setLoading(false);
    return data;
  }, []);

  useEffect(() => {
    let active = true;
    if (!cachedReleases) {
      void fetchDesktopReleases(false).then((data) => {
        if (!active) return;
        setReleases(data);
        setLoading(false);
      });
    }
    return () => {
      active = false;
    };
  }, []);

  const osKey = detectDesktopOsKey();
  const primaryAsset = releases?.hasPublicAssets
    ? pickPrimaryAssetForOs(releases.assets, osKey)
    : null;

  return {
    releases,
    loading,
    osKey,
    primaryAsset,
    refresh,
  };
}

/** Triggers a direct browser file download of a real physical installer via anchor click. */
export function triggerDirectFileDownload(url: string, filename?: string): void {
  const a = document.createElement('a');
  a.href = url;
  if (filename) a.download = filename;
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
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
  onOpenPackager?: () => void;
}

export function InstallAppButton({ lang, compact = false, onOpenPackager }: InstallAppButtonProps) {
  const { isDesktopShell } = usePWAInstall();
  const { primaryAsset } = useDesktopReleases();
  const [open, setOpen] = useState(false);

  if (isDesktopShell) {
    return null;
  }

  const handlePrimaryDownload = () => {
    if (primaryAsset) {
      triggerDirectFileDownload(primaryAsset.downloadUrl, primaryAsset.name);
      return;
    }
    setOpen(true);
  };

  return (
    <>
      {compact ? (
        <button
          type="button"
          onClick={handlePrimaryDownload}
          title={
            lang === 'km'
              ? 'ទាញយកកម្មវិធីកុំព្យូទ័រ (.exe / .dmg / .AppImage)'
              : 'Download Desktop App (.exe / .dmg / .AppImage)'
          }
          aria-label={lang === 'km' ? 'ទាញយកកម្មវិធី' : 'Download App'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/35 bg-emerald-500/12 text-emerald-400 transition-colors hover:bg-emerald-500/20"
        >
          <Download className="h-4 w-4" />
        </button>
      ) : (
        <div className="flex w-full items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrimaryDownload}
            className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>
              {lang === 'km' ? 'ទាញយក App ផ្ទាល់' : 'Download App'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setOpen(true)}
            title={lang === 'km' ? 'ជ្រើសប្រព័ន្ធផ្សេងទៀត' : 'All platforms'}
            aria-label={lang === 'km' ? 'ជ្រើសប្រព័ន្ធផ្សេងទៀត' : 'All platforms'}
            className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-[#090C12] text-slate-400 transition-colors hover:border-slate-700 hover:text-slate-100"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </div>
      )}

      <CrossPlatformInstallModal
        open={open}
        onClose={() => setOpen(false)}
        lang={lang}
        onOpenPackager={onOpenPackager}
      />
    </>
  );
}
