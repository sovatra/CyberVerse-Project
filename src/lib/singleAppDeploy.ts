import { DEFAULT_SHARED_APP_URL, sanitizeInstallUrl } from './desktopInstallers.ts';

export type ClientDeviceOs = 'windows' | 'macos' | 'linux' | 'ios' | 'android';
export type EnterpriseOsId = 'windows' | 'linux' | 'macos';

export function detectClientDeviceOs(userAgent?: string, platform?: string): ClientDeviceOs {
  const ua = (userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '')).toLowerCase();
  const plat = (platform ?? (typeof navigator !== 'undefined' ? navigator.platform : '')).toLowerCase();

  if (/iphone|ipad|ipod/.test(ua) || (plat.includes('mac') && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1)) {
    return 'ios';
  }
  if (/android/.test(ua)) {
    return 'android';
  }
  if (/win/.test(plat) || /windows/.test(ua)) {
    return 'windows';
  }
  if (/mac/.test(plat) || /macintosh|mac os x/.test(ua)) {
    return 'macos';
  }
  return 'linux';
}

function getSafeUrl(appUrl: string): string {
  const checked = sanitizeInstallUrl(appUrl);
  return checked.valid ? checked.url : DEFAULT_SHARED_APP_URL;
}

export interface SimpleInstallStep {
  id: ClientDeviceOs;
  labelEn: string;
  labelKm: string;
  browserHintEn: string;
  browserHintKm: string;
  stepsEn: string[];
  stepsKm: string[];
}

export const SIMPLE_INSTALL_GUIDES: SimpleInstallStep[] = [
  {
    id: 'windows',
    labelEn: 'Windows 10 / 11',
    labelKm: 'Windows 10 / 11',
    browserHintEn: 'Chrome, Edge, or Brave',
    browserHintKm: 'Chrome, Edge ឬ Brave',
    stepsEn: [
      'Open CyberVerse in Chrome or Microsoft Edge.',
      'Click the Install icon (⊕) on the right side of the address bar, or click "Install App Now" above.',
      'Click Install — CyberVerse appears in Start Menu & Desktop as one standalone app with automatic updates.',
    ],
    stepsKm: [
      'បើក CyberVerse ក្នុង Chrome ឬ Microsoft Edge។',
      'ចុចរូបសញ្ញា Install (⊕) នៅខាងស្តាំរបារអាសយដ្ឋាន ឬចុចប៊ូតុង "ដំឡើងអែបឥឡូវនេះ" ខាងលើ។',
      'ចុច Install — CyberVerse នឹងលេចឡើងក្នុង Start Menu និង Desktop ជា App តែមួយដែលអាប់ដេតស្វ័យប្រវត្តិ។',
    ],
  },
  {
    id: 'linux',
    labelEn: 'Linux (Fedora / Ubuntu)',
    labelKm: 'Linux (Fedora / Ubuntu)',
    browserHintEn: 'Chrome, Brave, or Edge',
    browserHintKm: 'Chrome, Brave ឬ Edge',
    stepsEn: [
      'Open CyberVerse in Chrome, Brave, or Edge (no terminal or sudo needed).',
      'Click the Install icon (⊕) inside the address bar (or Menu → Save and share → Install page as app).',
      'CyberVerse appears directly in your GNOME / KDE Applications menu as one standalone window.',
    ],
    stepsKm: [
      'បើក CyberVerse ក្នុង Chrome, Brave ឬ Edge (មិនបាច់ប្រើ Terminal ឬ sudo ទេ)។',
      'ចុចរូបសញ្ញា Install (⊕) ក្នុងរបារអាសយដ្ឋាន (ឬ Menu → Save and share → Install page as app)។',
      'CyberVerse នឹងលេចឡើងក្នុងម៉ឺនុយ Applications របស់ GNOME / KDE ជា App តែមួយភ្លាមៗ។',
    ],
  },
  {
    id: 'macos',
    labelEn: 'macOS (Apple Silicon & Intel)',
    labelKm: 'macOS (Apple Silicon & Intel)',
    browserHintEn: 'Safari, Chrome, or Edge',
    browserHintKm: 'Safari, Chrome ឬ Edge',
    stepsEn: [
      'In Safari: click File → Add to Dock… in the top menu bar.',
      'In Chrome / Edge: click the Install icon (⊕) in the address bar.',
      'CyberVerse launches right from your Dock / Applications folder with zero Gatekeeper warnings.',
    ],
    stepsKm: [
      'ក្នុង Safari៖ ចុច File → Add to Dock… នៅរបារម៉ឺនុយខាងលើ។',
      'ក្នុង Chrome / Edge៖ ចុចរូបសញ្ញា Install (⊕) ក្នុងរបារអាសយដ្ឋាន។',
      'CyberVerse នឹងបើកពី Dock / Applications ដោយផ្ទាល់ មិនមានសាររារាំង Gatekeeper ឡើយ។',
    ],
  },
  {
    id: 'ios',
    labelEn: 'iPhone / iPad',
    labelKm: 'iPhone / iPad',
    browserHintEn: 'Safari',
    browserHintKm: 'Safari',
    stepsEn: [
      'Tap the Share button in Safari.',
      'Scroll down and tap Add to Home Screen.',
      'Tap Add — CyberVerse opens full-screen like a native app.',
    ],
    stepsKm: [
      'ចុចប៊ូតុង Share នៅក្នុង Safari។',
      'រំកិលចុះក្រោម រួចចុច Add to Home Screen។',
      'ចុច Add — CyberVerse នឹងបើកពេញអេក្រង់ដូច App ពិតប្រាកដ។',
    ],
  },
  {
    id: 'android',
    labelEn: 'Android',
    labelKm: 'Android',
    browserHintEn: 'Chrome or Samsung Internet',
    browserHintKm: 'Chrome ឬ Samsung Internet',
    stepsEn: [
      'Tap the Menu button (⋮) in the top-right corner.',
      'Tap Install app (or Add to Home screen).',
      'CyberVerse appears in your app drawer as one standalone app.',
    ],
    stepsKm: [
      'ចុចប៊ូតុង Menu (⋮) នៅជ្រុងខាងស្តាំខាងលើ។',
      'ចុច Install app (ឬ Add to Home screen)។',
      'CyberVerse នឹងលេចឡើងក្នុងបញ្ជី App របស់ទូរស័ព្ទអ្នកភ្លាមៗ។',
    ],
  },
];

export function buildEnterpriseWebAppPolicyJson(appUrl: string): string {
  const url = getSafeUrl(appUrl);
  return JSON.stringify(
    {
      WebAppInstallForceList: [
        {
          url,
          default_launch_container: 'window',
          create_desktop_shortcut: true,
          fallback_app_name: 'CyberVerse',
        },
      ],
    },
    null,
    2
  );
}

export function buildEnterpriseWindowsPolicyScript(appUrl: string): string {
  const url = getSafeUrl(appUrl);
  const policyValue = JSON.stringify([
    {
      url,
      default_launch_container: 'window',
      create_desktop_shortcut: true,
      fallback_app_name: 'CyberVerse',
    },
  ]);

  return `# Run PowerShell as Administrator (for Enterprise IT / Intune / GPO)
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
  Write-Warning "Please run PowerShell as Administrator to apply managed browser policies."
  exit 1
}

$policyJson = '${policyValue}'
foreach ($base in @('HKLM:\\SOFTWARE\\Policies\\Google\\Chrome\\WebAppInstallForceList', 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge\\WebAppInstallForceList')) {
  New-Item -Path $base -Force | Out-Null
  New-ItemProperty -Path $base -Name '1' -Value $policyJson -PropertyType String -Force | Out-Null
}
Write-Host "CyberVerse Enterprise policy applied. Restart Chrome or Edge to auto-install." -ForegroundColor Green`;
}

export function buildEnterpriseLinuxPolicyCommand(appUrl: string): string {
  const json = buildEnterpriseWebAppPolicyJson(appUrl);
  return `sudo mkdir -p /etc/opt/chrome/policies/managed /etc/chromium/policies/managed
sudo tee /etc/opt/chrome/policies/managed/cyberverse.json /etc/chromium/policies/managed/cyberverse.json >/dev/null <<'EOF'
${json}
EOF
echo "CyberVerse Enterprise policy installed. Restart Chrome/Chromium to auto-install."`;
}

export function buildEnterpriseMacPolicyCommand(appUrl: string): string {
  const url = getSafeUrl(appUrl);
  const itemJson = JSON.stringify({
    url,
    default_launch_container: 'window',
    create_desktop_shortcut: true,
    fallback_app_name: 'CyberVerse',
  });
  return `# Apply locally on macOS (or deploy WebAppInstallForceList key via Jamf / Kandji / Intune MDM)
defaults write com.google.Chrome WebAppInstallForceList -array '${itemJson}'
defaults write com.microsoft.Edge WebAppInstallForceList -array '${itemJson}'
echo "CyberVerse Enterprise policy applied. Restart Chrome or Edge to auto-install."`;
}

export function buildEnterpriseWindowsPolicyRemove(): string {
  return `foreach ($base in @('HKLM:\\SOFTWARE\\Policies\\Google\\Chrome\\WebAppInstallForceList', 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge\\WebAppInstallForceList')) {
  if (Test-Path $base) { Remove-Item -Path $base -Recurse -Force }
}
Write-Host "CyberVerse Enterprise policy removed." -ForegroundColor Yellow`;
}

export function buildEnterpriseLinuxPolicyRemove(): string {
  return `sudo rm -f /etc/opt/chrome/policies/managed/cyberverse.json /etc/chromium/policies/managed/cyberverse.json
echo "CyberVerse Enterprise policy removed."`;
}

export function buildEnterpriseMacPolicyRemove(): string {
  return `defaults delete com.google.Chrome WebAppInstallForceList 2>/dev/null || true
defaults delete com.microsoft.Edge WebAppInstallForceList 2>/dev/null || true
echo "CyberVerse Enterprise policy removed."`;
}

export interface EnterprisePolicySpec {
  id: EnterpriseOsId;
  label: string;
  titleEn: string;
  titleKm: string;
  descEn: string;
  descKm: string;
  applyCmd: string;
  removeCmd: string;
}

export function getEnterprisePolicies(appUrl: string): Record<EnterpriseOsId, EnterprisePolicySpec> {
  const safeUrl = getSafeUrl(appUrl);
  return {
    windows: {
      id: 'windows',
      label: 'Windows (Intune / GPO)',
      titleEn: 'Auto-install on every Windows PC (Chrome & Edge)',
      titleKm: 'ដំឡើងស្វ័យប្រវត្តិលើ Windows ទាំងអស់ (Chrome & Edge)',
      descEn:
        'Sets the official WebAppInstallForceList policy so CyberVerse appears automatically as one standalone app with zero .exe packaging or manual updates.',
      descKm:
        'កំណត់គោលការណ៍ផ្លូវការ WebAppInstallForceList ដើម្បីឱ្យ CyberVerse ដំឡើងស្វ័យប្រវត្តិជា App តែមួយដោយមិនបាច់ខ្ចប់ .exe ឬអាប់ដេតដោយដៃ។',
      applyCmd: buildEnterpriseWindowsPolicyScript(safeUrl),
      removeCmd: buildEnterpriseWindowsPolicyRemove(),
    },
    linux: {
      id: 'linux',
      label: 'Linux (Fedora / Ubuntu)',
      titleEn: 'Managed Chrome / Chromium Policy (Fedora, Ubuntu, RHEL)',
      titleKm: 'គោលការណ៍ Chrome / Chromium លើ Linux (Fedora, Ubuntu, RHEL)',
      descEn:
        'Writes one small JSON policy file under /etc/opt/chrome/policies/managed/ so every workstation gets CyberVerse automatically.',
      descKm:
        'សរសេរឯកសារគោលការណ៍ JSON តូចមួយក្នុង /etc/opt/chrome/policies/managed/ ដើម្បីឱ្យកុំព្យូទ័រទាំងអស់ទទួលបាន CyberVerse ដោយស្វ័យប្រវត្តិ។',
      applyCmd: buildEnterpriseLinuxPolicyCommand(safeUrl),
      removeCmd: buildEnterpriseLinuxPolicyRemove(),
    },
    macos: {
      id: 'macos',
      label: 'macOS (Jamf / MDM)',
      titleEn: 'Managed MDM Policy for macOS Fleet',
      titleKm: 'គោលការណ៍ MDM សម្រាប់ម៉ាស៊ីន macOS ទាំងអស់',
      descEn:
        'Works with Jamf Pro, Kandji, Mosyle, or Intune by pushing the WebAppInstallForceList key — zero Gatekeeper prompts and zero DMG distribution.',
      descKm:
        'ដំណើរការជាមួយ Jamf Pro, Kandji, Mosyle ឬ Intune ដោយគ្រាន់តែដាក់ key WebAppInstallForceList — គ្មានសាររារាំង Gatekeeper ឬចែកចាយ DMG។',
      applyCmd: buildEnterpriseMacPolicyCommand(safeUrl),
      removeCmd: buildEnterpriseMacPolicyRemove(),
    },
  };
}
