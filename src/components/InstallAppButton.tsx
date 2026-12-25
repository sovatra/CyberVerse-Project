import { useEffect, useState } from 'react';
import { CheckCircle2, Download, MoreHorizontal, WifiOff } from 'lucide-react';
import type { Language } from '../lib/types';
import { CrossPlatformInstallModal } from './CrossPlatformInstallModal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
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
  const { canPrompt, isInstalled, isDesktopShell, triggerPrompt } = usePWAInstall();
  const [open, setOpen] = useState(false);
  const [justInstalled, setJustInstalled] = useState(false);

  if (isInstalled || isDesktopShell) {
    return null;
  }

  const handlePrimaryInstall = async () => {
    if (canPrompt) {
      const ok = await triggerPrompt();
      if (ok) {
        setJustInstalled(true);
        return;
      }
    }
    setOpen(true);
  };

  const handleTriggerPrompt = async () => {
    const ok = await triggerPrompt();
    if (ok) setJustInstalled(true);
    return ok;
  };

  return (
    <>
      {compact ? (
        <button
          type="button"
          onClick={() => void handlePrimaryInstall()}
          title={
            lang === 'km'
              ? canPrompt
                ? 'ដំឡើងអែប (ចុចមួយដង)'
                : 'ដំឡើងអែប (Windows / Linux / macOS / Mobile)'
              : canPrompt
                ? 'Install CyberVerse (1 click)'
                : 'Install App (Windows / Linux / macOS / Mobile)'
          }
          aria-label={lang === 'km' ? 'ដំឡើងអែប' : 'Install App'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/35 bg-emerald-500/12 text-emerald-400 transition-colors hover:bg-emerald-500/20"
        >
          {justInstalled ? <CheckCircle2 className="h-4 w-4" /> : <Download className="h-4 w-4" />}
        </button>
      ) : (
        <div className="flex w-full items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handlePrimaryInstall()}
            className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
          >
            {justInstalled ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Download className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>
              {justInstalled
                ? lang === 'km'
                  ? 'បានដំឡើងរួច'
                  : 'Installed'
                : lang === 'km'
                  ? 'ដំឡើងអែប (1-Click)'
                  : 'Install App'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setOpen(true)}
            title={
              lang === 'km'
                ? 'ជម្រើសដំឡើងផ្សេងទៀត (Offline / Enterprise)'
                : 'More install options (Offline / Enterprise)'
            }
            aria-label={lang === 'km' ? 'ជម្រើសដំឡើងផ្សេងទៀត' : 'More install options'}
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
        canPrompt={canPrompt}
        onTriggerPrompt={handleTriggerPrompt}
        onOpenPackager={onOpenPackager}
      />
    </>
  );
}
