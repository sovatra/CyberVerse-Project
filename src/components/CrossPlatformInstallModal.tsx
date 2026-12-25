import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Laptop,
  Monitor,
  Package,
  ShieldAlert,
  Terminal,
  X,
} from 'lucide-react';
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

export function CrossPlatformInstallModal({ open, lang, onClose }: CrossPlatformInstallModalProps) {
  const isKm = lang === 'km';
  const [activeTab, setActiveTab] = useState<'fedora' | 'windows' | 'macos'>('fedora');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!open) return null;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // ignore
    }
  };

  const fedoraCommands = [
    {
      id: 'fedora-install',
      title: isKm ? 'ដំឡើងកញ្ចប់ .rpm តាមរយៈ DNF' : 'Install Native .rpm via DNF',
      code: 'sudo dnf install -y ./release/CyberVerse-1.0.0-linux-x64.rpm',
      desc: isKm
        ? 'ដំឡើង CyberVerse ជា Native Package លើ Fedora Workstation ដោយស្វ័យប្រវត្តិជាមួយ DNF និងចុះបញ្ជីចូល GNOME menu។'
        : 'Installs the native RPM package natively on Fedora and registers menu entries.',
    },
    {
      id: 'fedora-upgrade',
      title: isKm ? 'អាប់ដេត (Upgrade) កញ្ចប់ .rpm លើ Fedora' : 'Upgrade .rpm Package via DNF',
      code: 'sudo dnf upgrade -y ./release/CyberVerse-1.0.0-linux-x64.rpm',
      desc: isKm ? 'អាប់ដេតជំនាន់ថ្មីដោយរក្សាទុកទិន្នន័យ User Config និង Local Cache របស់អ្នកយ៉ាងមានសុវត្ថិភាព។' : 'Performs an in-place upgrade preserving local settings and secure cache.',
    },
    {
      id: 'fedora-flatpak',
      title: isKm ? 'កញ្ចប់ Flatpak & Systemd Service (ជម្រើសបន្ថែម)' : 'Flatpak Sandboxing & Systemd Management',
      code: '# Enable systemd user service\nsystemctl --user enable --now cyberverse.service\n\n# Or install via Flatpak sandbox if packaged\nflatpak install --user flathub com.cyberverse.desktop',
      desc: isKm ? 'គ្រប់គ្រង Service ផ្ទាល់ខ្លួនតាម systemd ឬរត់កញ្ចប់ sandboxed តាម Flatpak ។' : 'Manages systemd user lifecycle daemon and Flatpak sandboxed containment.',
    },
    {
      id: 'fedora-remove',
      title: isKm ? 'លុបចេញ (Uninstall) ពី Fedora' : 'Clean Uninstall on Fedora',
      code: 'sudo dnf remove -y cyberverse\n# Clean config:\nrm -rf ~/.config/cyberverse ~/.local/share/cyberverse',
      desc: isKm ? 'លុបកម្មវិធីចេញទាំងស្រុងពីប្រព័ន្ធ Fedora Linux របស់អ្នក។' : 'Completely purges the application binary and configuration state.',
    },
  ];

  const windowsCommands = [
    {
      id: 'win-powershell',
      title: isKm ? 'ការកំណត់ PowerShell Execution Policy' : 'PowerShell Execution Policy Setup',
      code: 'Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser',
      desc: isKm
        ? 'អនុញ្ញាតឱ្យរត់ Script Deployment និង Build លើ PowerShell យ៉ាងរលូន។'
        : 'Permits running local deployment and setup scripts securely in PowerShell.',
    },
    {
      id: 'win-silent',
      title: isKm ? 'ការដំឡើងបែប Silent MSI / NSIS សម្រាប់ Administrator' : 'Silent NSIS / MSI Enterprise Deployment',
      code: '# Install silently without UI prompts\nStart-Process -FilePath "CyberVerse-Setup-1.0.0-win-x64.exe" -ArgumentList "/S", "/perMachine" -Wait',
      desc: isKm ? 'ដំឡើងដោយស្ងៀមស្ងាត់សម្រាប់ម៉ាស៊ីន Client ច្រើនក្នុងបណ្តាញ Enterprise Network។' : 'Deploys silently across multiple domain client machines without GUI prompts.',
    },
    {
      id: 'win-defender',
      title: isKm ? 'ការបន្ថែម Windows Defender Exclusions' : 'Windows Defender Performance Exclusions',
      code: 'Add-MpPreference -ExclusionPath "C:\\Users\\$env:USERNAME\\AppData\\Local\\Programs\\cyberverse"',
      desc: isKm ? 'ការពារកុំឱ្យ Windows Defender រារាំងដំណើរការ Local Backend ពេលកុំព្យូទ័រស្កេនញឹកញាប់។' : 'Excludes the installation path from aggressive real-time scanning overhead.',
    },
    {
      id: 'win-remove',
      title: isKm ? 'លុបចេញ (Uninstall) ពី Windows' : 'Silent Windows Removal',
      code: '& "$env:LOCALAPPDATA\\Programs\\cyberverse\\Uninstall CyberVerse.exe" /S',
      desc: isKm ? 'លុបកម្មវិធីចេញពី Windows ដោយស្ងៀមស្ងាត់។' : 'Silently removes the Windows client installation.',
    },
  ];

  const macosCommands = [
    {
      id: 'mac-dmg',
      title: isKm ? 'ដំឡើងតាមរយៈ DMG (Drag-and-Drop)' : 'Standard DMG Drag-and-Drop Installation',
      code: 'hdiutil attach CyberVerse-1.0.0-mac-arm64.dmg\ncp -r /Volumes/CyberVerse/CyberVerse.app /Applications/\nhdiutil detach /Volumes/CyberVerse',
      desc: isKm ? 'Mount DMG ឌីសរូបភាព ហើយចម្លងកម្មវិធីចូលក្នុង Applications Folder ។' : 'Mounts the disk image and copies the application bundle to Applications.',
    },
    {
      id: 'mac-quarantine',
      title: isKm ? 'ជម្រះ macOS Gatekeeper Quarantine Attribute' : 'Bypass macOS Gatekeeper Quarantine',
      code: 'sudo xattr -rd com.apple.quarantine /Applications/CyberVerse.app',
      desc: isKm ? 'ដោះស្រាយបញ្ហា "App is damaged and can’t be opened" នៅពេលបើកលើ macOS ជំនាន់ថ្មី។' : 'Removes quarantine flags on unsigned developer builds.',
    },
    {
      id: 'mac-remove',
      title: isKm ? 'លុបចេញ (Uninstall) ពី macOS' : 'Clean Removal on macOS',
      code: 'rm -rf /Applications/CyberVerse.app\nrm -rf ~/Library/Application\\ Support/cyberverse',
      desc: isKm ? 'លុប App Bundle និងថតទិន្នន័យ Cache លើ Mac របស់អ្នក។' : 'Deletes the application bundle and local support state.',
    },
  ];

  const currentList =
    activeTab === 'fedora' ? fedoraCommands : activeTab === 'windows' ? windowsCommands : macosCommands;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#04060A]/85 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[92dvh] w-full max-w-[840px] flex-col overflow-hidden rounded-2xl border border-sky-500/30 bg-[#0A0E17] shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#090D14] px-6 py-4">
          <div className="flex items-center gap-3">
            <CyberVerseBrandEmblem size={36} />
            <div>
              <h2 className="font-display text-base font-bold text-slate-50">
                {isKm ? 'ការណែនាំអំពីការដំឡើង និងអាប់ដេតឆ្លងប្រព័ន្ធ' : 'Cross-Platform Deployment & Upgrade Guide'}
              </h2>
              <p className="font-mono text-[11px] text-sky-400">
                Fedora Linux (DNF/Flatpak/Systemd) · Windows (PowerShell/MSI/Defender) · macOS (DMG/Quarantine)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg border border-slate-800 bg-[#0E131C] p-1.5 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Platform Selector Tabs */}
        <div className="flex border-b border-slate-800 bg-[#080B12] px-6 pt-3">
          {[
            { id: 'fedora' as const, label: 'Fedora Linux (.rpm / DNF)', icon: Terminal },
            { id: 'windows' as const, label: 'Windows (PowerShell / MSI)', icon: Monitor },
            { id: 'macos' as const, label: 'macOS (DMG / Quarantine)', icon: Laptop },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 border-b-2 px-4 pb-3 text-xs font-semibold transition-colors ${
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
        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          <div className="rounded-xl border border-sky-500/25 bg-sky-950/20 p-3.5 text-xs text-sky-200 leading-relaxed">
            {activeTab === 'fedora' && (
              <p>
                {isKm
                  ? 'សម្រាប់ Fedora Workstation: CyberVerse គាំទ្រការដំឡើងជា Native RPM តាមរយៈ DNF, ការគ្រប់គ្រង Service តាមរយៈ Systemd និង Flatpak Sandboxing ។'
                  : 'Fedora Workstation deployment covers DNF native package management, systemd user daemons, and Flatpak containerization.'}
              </p>
            )}
            {activeTab === 'windows' && (
              <p>
                {isKm
                  ? 'សម្រាប់ Windows 10/11: ព័ត៌មានលម្អិតអំពី PowerShell Execution Policies, Silent MSI Deployment និង Windows Defender Performance Exclusions ។'
                  : 'Windows Enterprise deployment covers PowerShell script execution policies, silent installer flags, and Defender directory exclusions.'}
              </p>
            )}
            {activeTab === 'macos' && (
              <p>
                {isKm
                  ? 'សម្រាប់ macOS: ការដំឡើងតាម DMG, ការប្រើប្រាស់ hdiutil និងការជម្រះ xattr quarantine attribute លើ Apple Silicon / Intel ។'
                  : 'macOS deployment covers mounted DMG bundle extraction and Gatekeeper quarantine attribute clearing.'}
              </p>
            )}
          </div>

          <div className="space-y-3">
            {currentList.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-800 bg-[#0D121B] p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-100">{item.title}</h4>
                  <button
                    type="button"
                    onClick={() => void copyText(item.id, item.code)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-sky-400"
                  >
                    {copiedKey === item.id ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedKey === item.id ? (isKm ? 'បានចម្លង' : 'Copied') : isKm ? 'ចម្លង' : 'Copy'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-400">{item.desc}</p>
                <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-black/65 p-3 font-mono text-[11px] text-emerald-300 leading-relaxed">
                  <code>{item.code}</code>
                </pre>
              </div>
            ))}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-slate-800 bg-[#090D14] px-6 py-3.5">
          <span className="font-mono text-[11px] text-slate-400">
            {isKm ? 'សុវត្ថិភាពខ្ពស់ 100% គ្មាន Spyware' : 'Production-Ready Enterprise Security'}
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
