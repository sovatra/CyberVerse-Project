import logo01Url from '../assets/images/logo_01_aegis_prism_1798123630301.jpg';
import logo02Url from '../assets/images/logo_02_cyber_phoenix_1798123631380.jpg';
import logo03Url from '../assets/images/logo_03_obsidian_hex_1798123632238.jpg';
import logo04Url from '../assets/images/logo_04_orbital_core_1798123633368.jpg';
import logo05Url from '../assets/images/logo_05_stealth_eagle_1798123633637.jpg';
import logo06Url from '../assets/images/logo_06_quantum_lock_1798123631335.jpg';

export type BrandLogoId =
  | '01-aegis-prism'
  | '02-cyber-phoenix'
  | '03-obsidian-hex'
  | '04-orbital-core'
  | '05-stealth-eagle'
  | '06-quantum-lock'
  | '07-crimson-sentinel'
  | '08-vector-pulse'
  | '09-cyber-lotus'
  | '10-matrix-cube'
  | '11-aurora-crest'
  | '12-zerotrust-halo';

export interface BrandLogoOption {
  id: BrandLogoId;
  number: string;
  name: string;
  nameKm: string;
  style: string;
  styleKm: string;
  kind: 'image' | 'svg';
  imageUrl?: string;
  accentHex: string;
}

export const BRAND_LOGO_STORAGE_KEY = 'cv_selected_brand_logo_v1';
export const BRAND_LOGO_CHANGE_EVENT = 'cv-brand-logo-changed';
export const DEFAULT_BRAND_LOGO_ID: BrandLogoId = '04-orbital-core';

export const BRAND_LOGO_OPTIONS: BrandLogoOption[] = [
  {
    id: '01-aegis-prism',
    number: '01',
    name: 'Aegis Prism Shield',
    nameKm: 'ខែលគ្រីស្តាល់ Aegis Prism',
    style: '3D Chrome & Emerald V-Core',
    styleKm: 'ដែកថែប 3D & ពន្លឺបៃតងមរកត',
    kind: 'image',
    imageUrl: logo01Url,
    accentHex: '#34d399',
  },
  {
    id: '02-cyber-phoenix',
    number: '02',
    name: 'Cyber Phoenix',
    nameKm: 'បក្សីភ្លើងអគ្គិសនី Cyber Phoenix',
    style: 'Electric Cyan Winged Shield',
    styleKm: 'ស្លាបខែលពណ៌ខៀវភ្លឺទំនើប',
    kind: 'image',
    imageUrl: logo02Url,
    accentHex: '#38bdf8',
  },
  {
    id: '03-obsidian-hex',
    number: '03',
    name: 'Obsidian Hex Vault',
    nameKm: 'ប្រអប់សុវត្ថិភាព Obsidian Hex',
    style: 'Brushed Titanium & Fiber-Optic V',
    styleKm: 'ទីតានីញ៉ូមខ្មៅ & ខ្សែពន្លឺ V',
    kind: 'image',
    imageUrl: logo03Url,
    accentHex: '#0ea5e9',
  },
  {
    id: '04-orbital-core',
    number: '04',
    name: 'Orbital Core Sphere',
    nameKm: 'ភពការពារ Orbital Core',
    style: 'Glass Sphere & Dual Silver Rings',
    styleKm: 'ស្វ៊ែរកញ្ចក់ & រង្វង់ភពពីរជាន់',
    kind: 'image',
    imageUrl: logo04Url,
    accentHex: '#2dd4bf',
  },
  {
    id: '05-stealth-eagle',
    number: '05',
    name: 'Stealth Cyber Eagle',
    nameKm: 'ឥន្ទ្រីដែក Stealth Eagle',
    style: 'Tactical Gunmetal Crest',
    styleKm: 'រូបឥន្ទ្រីការពារបែប Esports',
    kind: 'image',
    imageUrl: logo05Url,
    accentHex: '#22d3ee',
  },
  {
    id: '06-quantum-lock',
    number: '06',
    name: 'Quantum Glass Lock',
    nameKm: 'សោរកញ្ចក់ Quantum Lock',
    style: '3D Glass Padlock & Radar Ring',
    styleKm: 'សោរកញ្ចក់ 3D & រង្វង់រ៉ាដា',
    kind: 'image',
    imageUrl: logo06Url,
    accentHex: '#10b981',
  },
  {
    id: '07-crimson-sentinel',
    number: '07',
    name: 'Crimson Sentinel',
    nameKm: 'អ្នកយាមក្រហម Crimson Sentinel',
    style: 'Sharp Ruby & Silver Vector Crest',
    styleKm: 'វ៉ិចទ័រក្រហមត្បូងទទឹម & ប្រាក់',
    kind: 'svg',
    accentHex: '#f43f5e',
  },
  {
    id: '08-vector-pulse',
    number: '08',
    name: 'Vector CV Monogram',
    nameKm: 'អក្សរកាត់ CV Vector Pulse',
    style: 'Minimalist Interlocking Geometry',
    styleKm: 'អក្សរ CV បែបសាមញ្ញទាក់ទាញ',
    kind: 'svg',
    accentHex: '#38bdf8',
  },
  {
    id: '09-cyber-lotus',
    number: '09',
    name: 'Angkor Cyber Lotus',
    nameKm: 'ផ្កាឈូកសាយប័រ Angkor Lotus',
    style: 'Gold & Emerald Khmer Lotus Shield',
    styleKm: 'ផ្កាឈូកមាស & មរកត (អត្តសញ្ញាណខ្មែរ)',
    kind: 'svg',
    accentHex: '#f59e0b',
  },
  {
    id: '10-matrix-cube',
    number: '10',
    name: 'Matrix Vault Cube',
    nameKm: 'គូបអ៊ិនគ្រីប Matrix Cube',
    style: 'Isometric 3D Emerald & Cyan Cube',
    styleKm: 'គូប 3D បៃតងមរកត & ខៀវ',
    kind: 'svg',
    accentHex: '#10b981',
  },
  {
    id: '11-aurora-crest',
    number: '11',
    name: 'Aurora Glass Crest',
    nameKm: 'ខែលរស្មី Aurora Crest',
    style: 'macOS Squircle & Aurora Wings',
    styleKm: 'រាង Squircle ដូច macOS ពណ៌រស្មី',
    kind: 'svg',
    accentHex: '#818cf8',
  },
  {
    id: '12-zerotrust-halo',
    number: '12',
    name: 'Zero-Trust Halo',
    nameKm: 'រ៉ាដាការពារ Zero-Trust Halo',
    style: 'Concentric Radar & Diamond Core',
    styleKm: 'រង្វង់រ៉ាដា & គ្រាប់ពេជ្រកណ្តាល',
    kind: 'svg',
    accentHex: '#06b6d4',
  },
];

const VALID_IDS = new Set<string>(BRAND_LOGO_OPTIONS.map((o) => o.id));

export function getSavedBrandLogoId(): BrandLogoId {
  if (typeof window === 'undefined') return DEFAULT_BRAND_LOGO_ID;
  try {
    const raw = window.localStorage.getItem(BRAND_LOGO_STORAGE_KEY);
    if (raw && VALID_IDS.has(raw)) return raw as BrandLogoId;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_BRAND_LOGO_ID;
}

export function saveBrandLogoId(id: BrandLogoId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BRAND_LOGO_STORAGE_KEY, id);
    window.dispatchEvent(new CustomEvent(BRAND_LOGO_CHANGE_EVENT, { detail: id }));
  } catch {
    // ignore storage errors
  }
}

export function findBrandLogo(id: BrandLogoId): BrandLogoOption {
  return BRAND_LOGO_OPTIONS.find((item) => item.id === id) ?? BRAND_LOGO_OPTIONS[0];
}
