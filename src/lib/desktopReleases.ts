/**
 * Pure parser and classifier for real GitHub Release physical desktop installers
 * (.exe, .dmg, .zip, .AppImage, .rpm, .deb). Zero fake download links.
 */

export type DesktopOsKey = 'windows' | 'macos' | 'linux';

export interface DesktopInstallerAsset {
  name: string;
  platform: DesktopOsKey;
  format: 'exe-setup' | 'exe-portable' | 'dmg' | 'zip' | 'appimage' | 'rpm' | 'deb';
  arch: 'arm64' | 'x64' | 'universal';
  labelEn: string;
  labelKm: string;
  sizeBytes: number;
  sizeLabel: string;
  downloadUrl: string;
  recommended: boolean;
}

export interface WorkflowArtifactSummary {
  name: string;
  platform: DesktopOsKey;
  sizeBytes: number;
  sizeLabel: string;
  expired: boolean;
}

export interface LatestBuildRunInfo {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  url: string;
  createdAt: string;
  artifacts: WorkflowArtifactSummary[];
}

export interface DesktopReleasesResponse {
  ok: boolean;
  repo: string;
  releasesUrl: string;
  actionsUrl: string;
  hasPublicAssets: boolean;
  tagName: string | null;
  releaseUrl: string | null;
  publishedAt: string | null;
  assets: DesktopInstallerAsset[];
  latestBuildRun: LatestBuildRunInfo | null;
  checkedAt: string;
  error?: string;
}

export function formatBytesMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  const mb = bytes / (1024 * 1024);
  if (mb >= 10) return `${Math.round(mb)} MB`;
  return `${mb.toFixed(1)} MB`;
}

function detectArch(name: string): 'arm64' | 'x64' | 'universal' {
  const lower = name.toLowerCase();
  if (/(arm64|aarch64|apple[-_ ]?silicon)/.test(lower)) return 'arm64';
  if (/(x64|x86_64|amd64|intel)/.test(lower)) return 'x64';
  return 'universal';
}

export function classifyReleaseAsset(raw: {
  name?: string;
  size?: number;
  browser_download_url?: string;
}): DesktopInstallerAsset | null {
  const name = String(raw.name || '').trim();
  const downloadUrl = String(raw.browser_download_url || '').trim();
  const sizeBytes = typeof raw.size === 'number' && Number.isFinite(raw.size) ? raw.size : 0;
  if (!name || !downloadUrl || !downloadUrl.startsWith('https://')) return null;

  const lower = name.toLowerCase();
  const arch = detectArch(name);
  const sizeLabel = formatBytesMb(sizeBytes);

  if (lower.endsWith('.exe')) {
    const isPortable = lower.includes('portable');
    return {
      name,
      platform: 'windows',
      format: isPortable ? 'exe-portable' : 'exe-setup',
      arch: arch === 'universal' ? 'x64' : arch,
      labelEn: isPortable ? 'Windows Portable (.exe)' : 'Windows Installer (.exe)',
      labelKm: isPortable ? 'Windows ប្រើភ្លាម (.exe)' : 'ដំឡើង Windows (.exe)',
      sizeBytes,
      sizeLabel,
      downloadUrl,
      recommended: !isPortable,
    };
  }

  if (lower.endsWith('.dmg')) {
    const isArm = arch === 'arm64';
    return {
      name,
      platform: 'macos',
      format: 'dmg',
      arch,
      labelEn: isArm ? 'macOS Apple Silicon (.dmg)' : arch === 'x64' ? 'macOS Intel (.dmg)' : 'macOS Installer (.dmg)',
      labelKm: isArm ? 'macOS Apple Silicon (.dmg)' : arch === 'x64' ? 'macOS Intel (.dmg)' : 'ដំឡើង macOS (.dmg)',
      sizeBytes,
      sizeLabel,
      downloadUrl,
      recommended: isArm || arch === 'universal',
    };
  }

  if (lower.endsWith('.zip') && /mac|darwin|osx/i.test(lower)) {
    return {
      name,
      platform: 'macos',
      format: 'zip',
      arch,
      labelEn: arch === 'arm64' ? 'macOS Apple Silicon (.zip)' : 'macOS Archive (.zip)',
      labelKm: arch === 'arm64' ? 'macOS Apple Silicon (.zip)' : 'macOS (.zip)',
      sizeBytes,
      sizeLabel,
      downloadUrl,
      recommended: false,
    };
  }

  if (lower.endsWith('.appimage')) {
    return {
      name,
      platform: 'linux',
      format: 'appimage',
      arch: arch === 'universal' ? 'x64' : arch,
      labelEn: 'Linux Portable (.AppImage)',
      labelKm: 'Linux ប្រើភ្លាម (.AppImage)',
      sizeBytes,
      sizeLabel,
      downloadUrl,
      recommended: true,
    };
  }

  if (lower.endsWith('.rpm')) {
    return {
      name,
      platform: 'linux',
      format: 'rpm',
      arch: arch === 'universal' ? 'x64' : arch,
      labelEn: 'Fedora / RHEL (.rpm)',
      labelKm: 'Fedora / RHEL (.rpm)',
      sizeBytes,
      sizeLabel,
      downloadUrl,
      recommended: false,
    };
  }

  if (lower.endsWith('.deb')) {
    return {
      name,
      platform: 'linux',
      format: 'deb',
      arch: arch === 'universal' ? 'x64' : arch,
      labelEn: 'Ubuntu / Debian (.deb)',
      labelKm: 'Ubuntu / Debian (.deb)',
      sizeBytes,
      sizeLabel,
      downloadUrl,
      recommended: false,
    };
  }

  return null;
}

const FORMAT_SORT_WEIGHT: Record<DesktopInstallerAsset['format'], number> = {
  'exe-setup': 1,
  'exe-portable': 2,
  dmg: 1,
  zip: 3,
  appimage: 1,
  rpm: 2,
  deb: 3,
};

export function sortReleaseAssets(assets: DesktopInstallerAsset[]): DesktopInstallerAsset[] {
  return [...assets].sort((a, b) => {
    if (a.recommended !== b.recommended) return a.recommended ? -1 : 1;
    const wA = FORMAT_SORT_WEIGHT[a.format] ?? 9;
    const wB = FORMAT_SORT_WEIGHT[b.format] ?? 9;
    if (wA !== wB) return wA - wB;
    return a.name.localeCompare(b.name);
  });
}

export function pickPrimaryAssetForOs(
  assets: DesktopInstallerAsset[],
  os: DesktopOsKey
): DesktopInstallerAsset | null {
  const matching = sortReleaseAssets(assets.filter((a) => a.platform === os));
  return matching[0] ?? null;
}

export function detectDesktopOsKey(userAgent?: string): DesktopOsKey {
  const ua = (userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '')).toLowerCase();
  if (ua.includes('win')) return 'windows';
  if (ua.includes('mac') && !ua.includes('iphone') && !ua.includes('ipad')) return 'macos';
  return 'linux';
}

export function mapArtifactPlatform(name: string): DesktopOsKey {
  const lower = name.toLowerCase();
  if (lower.includes('win')) return 'windows';
  if (lower.includes('mac') || lower.includes('darwin')) return 'macos';
  return 'linux';
}
