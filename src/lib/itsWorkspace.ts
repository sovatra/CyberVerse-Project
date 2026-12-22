import type { CctvBrand } from './itsProEngines';

export interface SavedTicketRecord {
  id: string;
  hostLabel: string;
  actionCount: number;
  summary: string;
  createdAt: string;
}

export interface SavedCctvProfile {
  id: string;
  name: string;
  brand: CctvBrand;
  host: string;
  port: number;
  cameras: number;
  bitrateMbps: number;
  days: number;
  wattsPerCam: number;
  switchBudget: number;
  updatedAt: string;
}

export interface SavedSubnetPreset {
  id: string;
  label: string;
  cidr: string;
  updatedAt: string;
}

export interface ItsWorkspaceState {
  checkedRepairIds: string[];
  tickets: SavedTicketRecord[];
  cctvProfiles: SavedCctvProfile[];
  subnetPresets: SavedSubnetPreset[];
  updatedAt: string;
}

export const ITS_WORKSPACE_STORAGE_KEY = 'cyberverse_its_workspace_v1';

const VALID_CCTV_BRANDS: ReadonlySet<CctvBrand> = new Set([
  'hikvision',
  'dahua',
  'uniview',
  'tapo',
  'reolink',
  'axis',
  'onvif',
]);

export function createDefaultItsWorkspace(): ItsWorkspaceState {
  const now = new Date(0).toISOString();
  return {
    checkedRepairIds: [],
    tickets: [],
    cctvProfiles: [
      {
        id: 'cctv-hq-default',
        name: 'HQ 8-Cam NVR',
        brand: 'hikvision',
        host: '192.168.1.64',
        port: 554,
        cameras: 8,
        bitrateMbps: 4,
        days: 30,
        wattsPerCam: 12.5,
        switchBudget: 120,
        updatedAt: now,
      },
    ],
    subnetPresets: [
      { id: 'sub-office-24', label: 'Office LAN', cidr: '192.168.10.25/24', updatedAt: now },
      { id: 'sub-cctv-26', label: 'CCTV VLAN', cidr: '10.10.0.1/26', updatedAt: now },
    ],
    updatedAt: now,
  };
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.slice(0, maxLen).trim();
}

export function sanitizeItsWorkspace(raw: unknown): ItsWorkspaceState {
  const fallback = createDefaultItsWorkspace();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return fallback;
  }
  const obj = raw as Record<string, unknown>;

  const checkedRepairIds = Array.isArray(obj.checkedRepairIds)
    ? Array.from(
        new Set(
          obj.checkedRepairIds
            .filter((x): x is string => typeof x === 'string')
            .map((s) => clampString(s, 64))
            .filter(Boolean)
        )
      ).slice(0, 50)
    : [];

  const tickets: SavedTicketRecord[] = Array.isArray(obj.tickets)
    ? obj.tickets
        .filter((t): t is Record<string, unknown> => Boolean(t) && typeof t === 'object')
        .map((t) => ({
          id: clampString(t.id, 64),
          hostLabel: clampString(t.hostLabel, 80, 'Workstation'),
          actionCount: Math.max(0, Math.min(43, Math.round(Number(t.actionCount) || 0))),
          summary: clampString(t.summary, 1600),
          createdAt: clampString(t.createdAt, 48, new Date().toISOString()),
        }))
        .filter((t) => Boolean(t.id) && Boolean(t.summary))
        .slice(0, 20)
    : [];

  const cctvProfiles: SavedCctvProfile[] = Array.isArray(obj.cctvProfiles)
    ? obj.cctvProfiles
        .filter((c): c is Record<string, unknown> => Boolean(c) && typeof c === 'object')
        .map((c) => {
          const brandRaw = clampString(c.brand, 24) as CctvBrand;
          return {
            id: clampString(c.id, 64),
            name: clampString(c.name, 80, 'CCTV Site'),
            brand: VALID_CCTV_BRANDS.has(brandRaw) ? brandRaw : 'hikvision',
            host: clampString(c.host, 120, '192.168.1.64'),
            port: Math.max(1, Math.min(65535, Math.round(Number(c.port) || 554))),
            cameras: Math.max(1, Math.min(512, Math.round(Number(c.cameras) || 8))),
            bitrateMbps: Math.max(0.5, Math.min(50, Number(c.bitrateMbps) || 4)),
            days: Math.max(1, Math.min(365, Math.round(Number(c.days) || 30))),
            wattsPerCam: Math.max(1, Math.min(90, Number(c.wattsPerCam) || 12)),
            switchBudget: Math.max(10, Math.min(2000, Math.round(Number(c.switchBudget) || 120))),
            updatedAt: clampString(c.updatedAt, 48, new Date().toISOString()),
          };
        })
        .filter((c) => Boolean(c.id))
        .slice(0, 15)
    : fallback.cctvProfiles;

  const subnetPresets: SavedSubnetPreset[] = Array.isArray(obj.subnetPresets)
    ? obj.subnetPresets
        .filter((s): s is Record<string, unknown> => Boolean(s) && typeof s === 'object')
        .map((s) => ({
          id: clampString(s.id, 64),
          label: clampString(s.label, 60, 'Subnet'),
          cidr: clampString(s.cidr, 40, '192.168.1.10/24'),
          updatedAt: clampString(s.updatedAt, 48, new Date().toISOString()),
        }))
        .filter((s) => Boolean(s.id) && Boolean(s.cidr))
        .slice(0, 15)
    : fallback.subnetPresets;

  return {
    checkedRepairIds,
    tickets,
    cctvProfiles,
    subnetPresets,
    updatedAt: clampString(obj.updatedAt, 48, new Date().toISOString()),
  };
}

function dedupeByLatest<T extends { id: string }>(
  items: T[],
  getTime: (item: T) => string,
  maxItems: number
): T[] {
  const map = new Map<string, T>();
  for (const item of items) {
    const existing = map.get(item.id);
    if (!existing || getTime(item) >= getTime(existing)) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values())
    .sort((a, b) => getTime(b).localeCompare(getTime(a)))
    .slice(0, maxItems);
}

export function mergeItsWorkspaces(
  local: ItsWorkspaceState,
  cloud: ItsWorkspaceState
): ItsWorkspaceState {
  const preferCloudChecks = cloud.updatedAt >= local.updatedAt;
  const mergedChecks = preferCloudChecks
    ? cloud.checkedRepairIds
    : local.checkedRepairIds;

  return {
    checkedRepairIds: mergedChecks.slice(0, 50),
    tickets: dedupeByLatest(
      [...local.tickets, ...cloud.tickets],
      (t) => t.createdAt,
      20
    ),
    cctvProfiles: dedupeByLatest(
      [...local.cctvProfiles, ...cloud.cctvProfiles],
      (c) => c.updatedAt,
      15
    ),
    subnetPresets: dedupeByLatest(
      [...local.subnetPresets, ...cloud.subnetPresets],
      (s) => s.updatedAt,
      15
    ),
    updatedAt: local.updatedAt >= cloud.updatedAt ? local.updatedAt : cloud.updatedAt,
  };
}

export function loadLocalItsWorkspace(): ItsWorkspaceState {
  try {
    const raw = window.localStorage.getItem(ITS_WORKSPACE_STORAGE_KEY);
    if (!raw) return createDefaultItsWorkspace();
    return sanitizeItsWorkspace(JSON.parse(raw));
  } catch {
    return createDefaultItsWorkspace();
  }
}

export function saveLocalItsWorkspace(state: ItsWorkspaceState): void {
  try {
    window.localStorage.setItem(ITS_WORKSPACE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
