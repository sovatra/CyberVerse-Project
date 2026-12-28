/**
 * Pure USB hardware identifier, real CLI output parser (ADB / libimobiledevice /
 * lsusb / macOS system_profiler / Windows PnP), and honest diagnostic analyzer.
 * Zero mock devices, zero arbitrary shell generation.
 */

export type ConnectedDeviceMode =
  | 'normal'
  | 'adb'
  | 'unauthorized'
  | 'offline'
  | 'recovery'
  | 'dfu'
  | 'fastboot'
  | 'download'
  | 'edl'
  | 'brom'
  | 'serial'
  | 'unknown';

export type ConnectedOsFamily = 'ios' | 'android' | 'serial' | 'other';

export type UsbConnectionSource =
  | 'webusb'
  | 'webserial'
  | 'adb'
  | 'libimobiledevice'
  | 'lsusb'
  | 'macos-profiler'
  | 'windows-pnp';

export interface UsbClassification {
  vendorName: string;
  osFamily: ConnectedOsFamily;
  mode: ConnectedDeviceMode;
  deviceHint: string;
  isPhoneOrTablet: boolean;
}

export interface RealConnectedDevice {
  id: string;
  source: UsbConnectionSource;
  vendorIdHex?: string;
  productIdHex?: string;
  vendorName: string;
  productName: string;
  osFamily: ConnectedOsFamily;
  mode: ConnectedDeviceMode;
  serialMasked?: string;
  osVersion?: string;
  modelCode?: string;
  batteryPct?: number | null;
  batteryCycles?: number | null;
  batteryCharging?: boolean | null;
  storageUsedGb?: number | null;
  storageTotalGb?: number | null;
  temperatureC?: number | null;
  isPhoneOrTablet: boolean;
  rawSummary: string;
}

export interface UsbDiagnosticIssue {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  titleEn: string;
  titleKm: string;
  detailEn: string;
  detailKm: string;
  fixEn: string;
  fixKm: string;
}

export interface UsbHostProbeTools {
  adb: boolean;
  fastboot?: boolean;
  ideviceId: boolean;
  ideviceInfo: boolean;
  lsusb: boolean;
  systemProfiler: boolean;
  powershell: boolean;
  usbmuxd?: boolean;
}

export interface UsbScanApiResponse {
  ok: boolean;
  localOnly?: boolean;
  platform?: string;
  checkedAt: string;
  toolsAvailable: UsbHostProbeTools;
  devices: RealConnectedDevice[];
  issues: UsbDiagnosticIssue[];
  notes: string[];
  error?: string;
}

const VENDOR_NAMES: Record<string, { name: string; os: ConnectedOsFamily; mobile: boolean }> = {
  '05AC': { name: 'Apple Inc.', os: 'ios', mobile: true },
  '04E8': { name: 'Samsung Electronics', os: 'android', mobile: true },
  '18D1': { name: 'Google LLC', os: 'android', mobile: true },
  '2717': { name: 'Xiaomi Inc.', os: 'android', mobile: true },
  '12D1': { name: 'Huawei Technologies', os: 'android', mobile: true },
  '2A70': { name: 'OnePlus', os: 'android', mobile: true },
  '22D9': { name: 'OPPO / Realme', os: 'android', mobile: true },
  '2D95': { name: 'vivo Mobile', os: 'android', mobile: true },
  '0FCE': { name: 'Sony Mobile', os: 'android', mobile: true },
  '1004': { name: 'LG Electronics', os: 'android', mobile: true },
  '22B8': { name: 'Motorola Mobility', os: 'android', mobile: true },
  '0BB4': { name: 'HTC', os: 'android', mobile: true },
  '0B05': { name: 'ASUS', os: 'android', mobile: true },
  '17EF': { name: 'Lenovo', os: 'android', mobile: true },
  '05C6': { name: 'Qualcomm', os: 'android', mobile: true },
  '0E8D': { name: 'MediaTek', os: 'android', mobile: true },
  '1A86': { name: 'QinHeng Electronics (CH340 Serial)', os: 'serial', mobile: false },
  '10C4': { name: 'Silicon Labs (CP210x Serial)', os: 'serial', mobile: false },
  '0403': { name: 'FTDI (USB Serial)', os: 'serial', mobile: false },
  '067B': { name: 'Prolific (PL2303 Serial)', os: 'serial', mobile: false },
  '2341': { name: 'Arduino', os: 'serial', mobile: false },
};

const KNOWN_VID_PID_MODES: Record<string, { mode: ConnectedDeviceMode; hint: string }> = {
  '05AC:1224': { mode: 'dfu', hint: 'Apple DFU Mode (SecureROM / Firmware)' },
  '05AC:1225': { mode: 'dfu', hint: 'Apple DFU Mode (iBoot/Firmware)' },
  '05AC:1227': { mode: 'dfu', hint: 'Apple DFU Mode (iBoot/Firmware Recovery)' },
  '05AC:1222': { mode: 'recovery', hint: 'Apple iBoot Recovery Mode' },
  '05AC:1280': { mode: 'recovery', hint: 'Apple Recovery Mode (iBoot)' },
  '05AC:1281': { mode: 'recovery', hint: 'Apple Recovery Mode' },
  '05AC:1282': { mode: 'recovery', hint: 'Apple Recovery Mode (iBoot USB-C)' },
  '05AC:1283': { mode: 'recovery', hint: 'Apple Recovery Mode (iBoot Legacy)' },
  '05AC:12A8': { mode: 'normal', hint: 'Apple iPhone (USB Multiplex / Normal Mode)' },
  '05AC:12A9': { mode: 'normal', hint: 'Apple iPad 2 (GSM / USB Multiplex)' },
  '05AC:12AA': { mode: 'normal', hint: 'Apple iPod touch (USB Multiplex)' },
  '05AC:12AB': { mode: 'normal', hint: 'Apple iPad (USB Multiplex / Normal Mode)' },
  '05AC:12AC': { mode: 'normal', hint: 'Apple iPad (USB-C / Normal Mode)' },
  '05AC:12AD': { mode: 'normal', hint: 'Apple iPad (USB Multiplex)' },
  '05AC:12B0': { mode: 'normal', hint: 'Apple iPhone / iPad (USB-C Normal Mode)' },
  '05AC:1290': { mode: 'normal', hint: 'Apple iPhone (Legacy USB)' },
  '05AC:1297': { mode: 'normal', hint: 'Apple iPhone 4' },
  '05AC:129A': { mode: 'normal', hint: 'Apple iPad' },
  '05AC:129F': { mode: 'normal', hint: 'Apple iPad 2/3' },
  '05AC:12A6': { mode: 'normal', hint: 'Apple iPad mini' },
  '04E8:685D': { mode: 'download', hint: 'Samsung Odin / Download Mode' },
  '04E8:6860': { mode: 'normal', hint: 'Samsung Android (MTP / ADB)' },
  '04E8:6864': { mode: 'normal', hint: 'Samsung Android (RNDIS / Tethering)' },
  '04E8:6866': { mode: 'adb', hint: 'Samsung Android (PTP + ADB)' },
  '18D1:4EE7': { mode: 'adb', hint: 'Android ADB Interface' },
  '18D1:4EE1': { mode: 'normal', hint: 'Google Pixel / Android MTP' },
  '18D1:4EE2': { mode: 'adb', hint: 'Google Pixel / Android MTP + ADB' },
  '18D1:4EE6': { mode: 'adb', hint: 'Google Pixel / Android PTP + ADB' },
  '18D1:4EE0': { mode: 'fastboot', hint: 'Android Fastboot Bootloader Mode' },
  '18D1:D001': { mode: 'recovery', hint: 'Android Recovery / Sideload Mode' },
  '18D1:D00D': { mode: 'fastboot', hint: 'Android Fastboot Mode' },
  '05C6:9008': { mode: 'edl', hint: 'Qualcomm EDL 9008 Emergency Mode' },
  '0E8D:0003': { mode: 'brom', hint: 'MediaTek BootROM Mode' },
  '0E8D:2000': { mode: 'brom', hint: 'MediaTek Preloader Mode' },
  '2717:FF18': { mode: 'adb', hint: 'Xiaomi PTP + ADB' },
  '2717:FF48': { mode: 'adb', hint: 'Xiaomi MTP + ADB' },
  '2717:FF88': { mode: 'adb', hint: 'Xiaomi RNDIS + ADB' },
  '2717:FF40': { mode: 'normal', hint: 'Xiaomi MTP Storage' },
  '2717:FF08': { mode: 'fastboot', hint: 'Xiaomi Fastboot Mode' },
  '22D9:2765': { mode: 'adb', hint: 'OPPO / Realme MTP + ADB' },
  '22D9:2769': { mode: 'adb', hint: 'OPPO / Realme ADB Interface' },
  '2A70:4EE7': { mode: 'adb', hint: 'OnePlus ADB Interface' },
  '2A70:9011': { mode: 'adb', hint: 'OnePlus MTP + ADB' },
  '22B8:2E82': { mode: 'adb', hint: 'Motorola MTP + ADB' },
};

export function normalizeHexId(raw: string | number | undefined | null): string | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw.toString(16).padStart(4, '0').toUpperCase();
  }
  const cleaned = String(raw).trim().replace(/^0x/i, '').toUpperCase();
  if (!/^[0-9A-F]{1,4}$/.test(cleaned)) return undefined;
  return cleaned.padStart(4, '0');
}

export function maskSerial(serial: string | undefined): string | undefined {
  if (!serial) return undefined;
  const trimmed = serial.trim();
  if (!trimmed) return undefined;
  if (trimmed.length <= 6) return '***';
  return `${trimmed.slice(0, 3)}•••${trimmed.slice(-3)}`;
}

export function classifyUsbVidPid(
  vendorId: string | number | undefined,
  productId: string | number | undefined,
  productNameHint?: string
): UsbClassification {
  const vid = normalizeHexId(vendorId);
  const pid = normalizeHexId(productId);
  const pair = vid && pid ? `${vid}:${pid}` : undefined;
  const vendorMeta = vid ? VENDOR_NAMES[vid] : undefined;
  const exact = pair ? KNOWN_VID_PID_MODES[pair] : undefined;
  const hintLower = (productNameHint || '').toLowerCase();

  let osFamily: ConnectedOsFamily = vendorMeta?.os ?? 'other';
  let isPhoneOrTablet = Boolean(vendorMeta?.mobile);
  let vendorName = vendorMeta?.name ?? (vid ? `USB Vendor 0x${vid}` : 'USB Device');
  let mode: ConnectedDeviceMode = exact?.mode ?? (osFamily === 'serial' ? 'serial' : 'normal');
  let deviceHint = exact?.hint ?? (productNameHint?.trim() || 'Connected USB Device');

  if (!vendorMeta && /(iphone|ipad|ipod|apple)/i.test(hintLower)) {
    osFamily = 'ios';
    vendorName = 'Apple Inc.';
    isPhoneOrTablet = true;
  } else if (!vendorMeta && /(android|pixel|galaxy|samsung|xiaomi|redmi|poco|oppo|realme|oneplus|vivo|huawei|honor|adb|fastboot)/i.test(hintLower)) {
    osFamily = 'android';
    isPhoneOrTablet = true;
  } else if (osFamily === 'other' && /(serial|uart|cp210|ch340|ftdi|cdc)/i.test(hintLower)) {
    osFamily = 'serial';
    mode = 'serial';
  }

  if (!exact && /(dfu)/i.test(hintLower)) {
    mode = 'dfu';
  } else if (!exact && /(recovery)/i.test(hintLower)) {
    mode = 'recovery';
  } else if (!exact && /(fastboot|bootloader)/i.test(hintLower)) {
    mode = 'fastboot';
  } else if (!exact && /(download mode|odin)/i.test(hintLower)) {
    mode = 'download';
  } else if (!exact && /(adb)/i.test(hintLower)) {
    mode = 'adb';
  }

  if (vid === '05AC' && /(macbook|keyboard|mouse|trackpad|display|airpods|hub)/i.test(hintLower)) {
    isPhoneOrTablet = false;
  }

  return { vendorName, osFamily, mode, deviceHint, isPhoneOrTablet };
}

export interface ParsedAdbDeviceEntry {
  rawSerial: string;
  device: RealConnectedDevice;
}

/**
 * Parses `adb devices -l` keeping rawSerial strictly for server-side `-s <serial>` targeting.
 * Never send `rawSerial` to the browser — strip it via `parseAdbDevicesOutput`.
 */
export function parseAdbDevicesWithSerials(output: string): ParsedAdbDeviceEntry[] {
  const results: ParsedAdbDeviceEntry[] = [];
  const lines = output.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('List of devices') || line.startsWith('* daemon')) continue;

    const match = line.match(/^(\S+)\s+(device|unauthorized|offline|recovery|sideload|bootloader)\b(.*)$/i);
    if (!match) continue;

    const serial = match[1];
    const state = match[2].toLowerCase();
    const rest = match[3] || '';
    const modelMatch = rest.match(/\bmodel:(\S+)/i);
    const productMatch = rest.match(/\bproduct:(\S+)/i);
    const model = modelMatch ? modelMatch[1].replace(/_/g, ' ') : undefined;
    const product = productMatch ? productMatch[1] : undefined;

    let mode: ConnectedDeviceMode = 'adb';
    if (state === 'unauthorized') mode = 'unauthorized';
    else if (state === 'offline') mode = 'offline';
    else if (state === 'recovery' || state === 'sideload') mode = 'recovery';
    else if (state === 'bootloader') mode = 'fastboot';

    results.push({
      rawSerial: serial,
      device: {
        id: `adb-${maskSerial(serial) || results.length}`,
        source: 'adb',
        vendorName: 'Android (ADB)',
        productName: model || product || 'Android Device',
        osFamily: 'android',
        mode,
        serialMasked: maskSerial(serial),
        modelCode: model || product,
        isPhoneOrTablet: true,
        rawSummary: `ADB state: ${state}${model ? ` · model: ${model}` : ''}`,
      },
    });
  }

  return results;
}

export function parseAdbDevicesOutput(output: string): RealConnectedDevice[] {
  return parseAdbDevicesWithSerials(output).map((entry) => entry.device);
}

export function parseFastbootDevicesOutput(output: string): RealConnectedDevice[] {
  const results: RealConnectedDevice[] = [];
  for (const rawLine of output.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const match = line.match(/^(\S+)\s+fastboot\b/i);
    if (!match) continue;
    const serial = match[1];
    results.push({
      id: `fastboot-${maskSerial(serial) || results.length}`,
      source: 'adb',
      vendorName: 'Android (Fastboot)',
      productName: 'Android Bootloader Device',
      osFamily: 'android',
      mode: 'fastboot',
      serialMasked: maskSerial(serial),
      isPhoneOrTablet: true,
      rawSummary: 'Fastboot bootloader interface detected',
    });
  }
  return results;
}

export function parseIdeviceInfoOutput(output: string): Partial<RealConnectedDevice> & {
  deviceClass?: string;
} {
  const map: Record<string, string> = {};
  for (const rawLine of output.split(/\r?\n/)) {
    const idx = rawLine.indexOf(':');
    if (idx <= 0) continue;
    const key = rawLine.slice(0, idx).trim();
    const val = rawLine.slice(idx + 1).trim();
    if (key && val) map[key] = val;
  }

  const totalBytes = Number(map.TotalDiskCapacity);
  const availBytes = Number(map.TotalDataAvailable);
  const storageTotalGb =
    Number.isFinite(totalBytes) && totalBytes > 0
      ? Math.round((totalBytes / 1_000_000_000) * 10) / 10
      : null;
  const storageUsedGb =
    storageTotalGb !== null && Number.isFinite(availBytes) && availBytes >= 0
      ? Math.max(0, Math.round(((totalBytes - availBytes) / 1_000_000_000) * 10) / 10)
      : null;

  const batteryRaw = Number(map.BatteryCurrentCapacity);
  const batteryPct =
    Number.isFinite(batteryRaw) && batteryRaw >= 0 && batteryRaw <= 100
      ? Math.round(batteryRaw)
      : null;

  const cycleRaw = Number(map.CycleCount ?? map.GasGaugeCycleCount);
  const batteryCycles =
    Number.isFinite(cycleRaw) && cycleRaw >= 0 && cycleRaw < 10_000 ? Math.round(cycleRaw) : null;

  const chargingVal = map.BatteryIsCharging?.toLowerCase();
  const batteryCharging =
    chargingVal === 'true' ? true : chargingVal === 'false' ? false : null;

  const productType = map.ProductType;
  const deviceName = map.DeviceName;
  const deviceClass = map.DeviceClass;
  const productLabel =
    deviceName && productType
      ? `${deviceName} (${productType})`
      : deviceName || productType || deviceClass || 'Apple Device';

  return {
    productName: productLabel,
    modelCode: productType || map.ModelNumber,
    osVersion: map.ProductVersion ? `${deviceClass === 'iPad' ? 'iPadOS' : 'iOS'} ${map.ProductVersion}` : undefined,
    serialMasked: maskSerial(map.SerialNumber || map.UniqueDeviceID),
    batteryPct,
    batteryCycles,
    batteryCharging,
    storageTotalGb,
    storageUsedGb,
    deviceClass,
  };
}

export function parseAdbBatteryOutput(output: string): {
  batteryPct: number | null;
  temperatureC: number | null;
  batteryCharging: boolean | null;
} {
  const levelMatch = output.match(/^\s*level:\s*(\d+)/im);
  const tempMatch = output.match(/^\s*temperature:\s*(\d+)/im);
  const statusMatch = output.match(/^\s*status:\s*(\d+)/im);

  const batteryPct = levelMatch ? Math.min(100, Math.max(0, Number(levelMatch[1]))) : null;
  const temperatureC = tempMatch ? Math.round((Number(tempMatch[1]) / 10) * 10) / 10 : null;
  // Android BatteryManager: 2 = CHARGING, 5 = FULL
  const statusCode = statusMatch ? Number(statusMatch[1]) : null;
  const batteryCharging = statusCode === 2 ? true : statusCode === 3 || statusCode === 4 ? false : null;

  return { batteryPct, temperatureC, batteryCharging };
}

export function parseLsusbOutput(output: string): RealConnectedDevice[] {
  const results: RealConnectedDevice[] = [];
  for (const rawLine of output.split(/\r?\n/)) {
    const m = rawLine.trim().match(/^Bus\s+(\d+)\s+Device\s+(\d+):\s+ID\s+([0-9a-fA-F]{4}):([0-9a-fA-F]{4})\s*(.*)$/);
    if (!m) continue;

    const bus = m[1];
    const dev = m[2];
    const vid = normalizeHexId(m[3])!;
    const pid = normalizeHexId(m[4])!;
    const desc = (m[5] || '').trim();
    const cls = classifyUsbVidPid(vid, pid, desc);

    // Filter out pure root hubs to reduce noise while keeping all real devices
    if (/linux foundation.*root hub/i.test(desc)) continue;

    results.push({
      id: `lsusb-${bus}-${dev}-${vid}${pid}`,
      source: 'lsusb',
      vendorIdHex: `0x${vid}`,
      productIdHex: `0x${pid}`,
      vendorName: cls.vendorName,
      productName: desc || cls.deviceHint,
      osFamily: cls.osFamily,
      mode: cls.mode,
      isPhoneOrTablet: cls.isPhoneOrTablet,
      rawSummary: `Bus ${bus} Device ${dev} · ${vid}:${pid} ${desc}`.trim(),
    });
  }
  return results;
}

interface MacProfilerNode {
  _name?: string;
  vendor_id?: string;
  product_id?: string;
  manufacturer?: string;
  serial_num?: string;
  _items?: MacProfilerNode[];
}

export function parseMacUsbProfilerJson(rawJson: string): RealConnectedDevice[] {
  const results: RealConnectedDevice[] = [];
  let parsed: { SPUSBDataType?: MacProfilerNode[] };
  try {
    parsed = JSON.parse(rawJson) as { SPUSBDataType?: MacProfilerNode[] };
  } catch {
    return results;
  }

  const walk = (nodes: MacProfilerNode[] | undefined) => {
    if (!Array.isArray(nodes)) return;
    for (const node of nodes) {
      const vidMatch = node.vendor_id?.match(/0x([0-9a-fA-F]{4})/i);
      const pidMatch = node.product_id?.match(/0x([0-9a-fA-F]{4})/i);
      if (vidMatch && pidMatch) {
        const vid = normalizeHexId(vidMatch[1])!;
        const pid = normalizeHexId(pidMatch[1])!;
        const name = node._name || 'USB Device';
        const cls = classifyUsbVidPid(vid, pid, name);
        results.push({
          id: `macusb-${vid}${pid}-${results.length}`,
          source: 'macos-profiler',
          vendorIdHex: `0x${vid}`,
          productIdHex: `0x${pid}`,
          vendorName: node.manufacturer || cls.vendorName,
          productName: name,
          osFamily: cls.osFamily,
          mode: cls.mode,
          serialMasked: maskSerial(node.serial_num),
          isPhoneOrTablet: cls.isPhoneOrTablet,
          rawSummary: `macOS USB · ${vid}:${pid} ${name}`,
        });
      }
      if (Array.isArray(node._items)) walk(node._items);
    }
  };

  walk(parsed.SPUSBDataType);
  return results;
}

export function parseWindowsPnpUsbJson(rawJson: string): RealConnectedDevice[] {
  const results: RealConnectedDevice[] = [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return results;
  }

  const list = Array.isArray(parsed) ? parsed : parsed && typeof parsed === 'object' ? [parsed] : [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as { FriendlyName?: string; InstanceId?: string; Status?: string };
    const instanceId = String(rec.InstanceId || '');
    const vidMatch = instanceId.match(/VID_([0-9A-F]{4})/i);
    const pidMatch = instanceId.match(/PID_([0-9A-F]{4})/i);
    if (!vidMatch || !pidMatch) continue;

    const vid = normalizeHexId(vidMatch[1])!;
    const pid = normalizeHexId(pidMatch[1])!;
    const name = String(rec.FriendlyName || 'USB Device').trim();
    const cls = classifyUsbVidPid(vid, pid, name);

    if (/root hub/i.test(name)) continue;

    results.push({
      id: `winusb-${vid}${pid}-${results.length}`,
      source: 'windows-pnp',
      vendorIdHex: `0x${vid}`,
      productIdHex: `0x${pid}`,
      vendorName: cls.vendorName,
      productName: name,
      osFamily: cls.osFamily,
      mode: cls.mode,
      isPhoneOrTablet: cls.isPhoneOrTablet,
      rawSummary: `Windows PnP (${rec.Status || 'OK'}) · ${vid}:${pid} ${name}`,
    });
  }
  return results;
}

export function analyzeUsbDeviceIssues(
  devices: RealConnectedDevice[],
  toolsAvailable: UsbHostProbeTools | null
): UsbDiagnosticIssue[] {
  const issues: UsbDiagnosticIssue[] = [];

  for (const dev of devices) {
    if (dev.mode === 'unauthorized') {
      issues.push({
        id: `unauth-${dev.id}`,
        severity: 'warning',
        titleEn: `${dev.productName}: USB Debugging Not Trusted Yet`,
        titleKm: `${dev.productName}: មិនទាន់ចុចអនុញ្ញាត USB Debugging លើអេក្រង់`,
        detailEn: 'The phone is connected over ADB, but the RSA authorization prompt has not been accepted on the phone screen.',
        detailKm: 'ទូរស័ព្ទបានភ្ជាប់តាម ADB ហើយ ប៉ុន្តែមិនទាន់ចុច Allow USB debugging លើទូរស័ព្ទទេ។',
        fixEn: 'Unlock the phone screen and tap "Allow" on the USB debugging RSA dialog.',
        fixKm: 'ដោះសោអេក្រង់ទូរស័ព្ទ រួចចុច "Allow" លើផ្ទាំង USB debugging។',
      });
    } else if (dev.mode === 'dfu' || dev.mode === 'recovery') {
      issues.push({
        id: `rec-${dev.id}`,
        severity: 'critical',
        titleEn: `${dev.productName}: Device in ${dev.mode.toUpperCase()} Mode`,
        titleKm: `${dev.productName}: ឧបករណ៍កំពុងស្ថិតក្នុង ${dev.mode.toUpperCase()} Mode`,
        detailEn: 'The device is halted before normal OS boot. Firmware verification or an update recovery is required.',
        detailKm: 'ឧបករណ៍មិនអាចបើកចូលប្រព័ន្ធធម្មតាបានទេ — ត្រូវការត្រួតពិនិត្យ Firmware ឬ Update។',
        fixEn:
          dev.osFamily === 'ios'
            ? 'Use Finder / Apple Devices and select "Update" first to preserve user data before trying Restore.'
            : 'Check bootloader/recovery screen; try "Wipe cache partition" or official OTA sideload before factory reset.',
        fixKm:
          dev.osFamily === 'ios'
            ? 'ភ្ជាប់ទៅ Finder ឬ Apple Devices ហើយជ្រើស "Update" មុន (ដើម្បីរក្សាទិន្នន័យ)។'
            : 'សាកល្បង "Wipe cache partition" ឬ OTA ផ្លូវការមុនពេល Factory Reset។',
      });
    } else if (dev.mode === 'fastboot' || dev.mode === 'download') {
      issues.push({
        id: `boot-${dev.id}`,
        severity: 'warning',
        titleEn: `${dev.productName}: Bootloader / ${dev.mode.toUpperCase()} Mode Active`,
        titleKm: `${dev.productName}: កំពុងស្ថិតក្នុង ${dev.mode.toUpperCase()} Mode`,
        detailEn: 'The device is waiting in flashing/service bootloader mode instead of Android OS.',
        detailKm: 'ឧបករណ៍កំពុងរង់ចាំក្នុងម៉ូដ Bootloader/Flashing មិនទាន់ចូល Android ធម្មតាទេ។',
        fixEn: 'Hold Power (or Power + Volume Down on Samsung) for 10 seconds to exit normally if unintentional.',
        fixKm: 'ចុចសង្កត់ប៊ូតុង Power (ឬ Power + Volume Down សម្រាប់ Samsung) 10 វិនាទី ដើម្បីចេញធម្មតា។',
      });
    } else if (dev.mode === 'edl' || dev.mode === 'brom') {
      issues.push({
        id: `edl-${dev.id}`,
        severity: 'critical',
        titleEn: `${dev.productName}: Emergency Low-Level Mode (${dev.mode.toUpperCase()})`,
        titleKm: `${dev.productName}: ស្ថិតក្នុងម៉ូដសង្គ្រោះបន្ទាន់ (${dev.mode.toUpperCase()})`,
        detailEn: 'Device booted directly into chipset emergency download mode—common after corrupted boot partitions or failed flashing.',
        detailKm: 'ឧបករណ៍ជាប់នៅ Chipset BootROM/EDL — ជាញឹកញាប់ដោយសារ Firmware ខូច។',
        fixEn: 'Requires authorized OEM service center firmware package; avoid unofficial flash tools.',
        fixKm: 'ត្រូវការ Firmware ផ្លូវការពីក្រុមហ៊ុនផលិត ឬមជ្ឈមណ្ឌលជួសជុលមានអាជ្ញាប័ណ្ណ។',
      });
    }

    if (typeof dev.batteryPct === 'number' && dev.batteryPct <= 15 && dev.batteryCharging !== true) {
      issues.push({
        id: `batlow-${dev.id}`,
        severity: 'warning',
        titleEn: `${dev.productName}: Low Battery (${dev.batteryPct}%)`,
        titleKm: `${dev.productName}: ថ្មទាប (${dev.batteryPct}%)`,
        detailEn: 'Charge above 50% before running OS updates or firmware repairs to prevent bricking.',
        detailKm: 'សូមសាកថ្មឱ្យលើស 50% មុនពេលធ្វើ Update ឬជួសជុលប្រព័ន្ធ។',
        fixEn: 'Connect to a stable charger and keep the USB cable firm.',
        fixKm: 'ភ្ជាប់ឆ្នាំងសាកមានស្ថេរភាព និងកុំដកខ្សែ USB កណ្តាលទី។',
      });
    }

    if (typeof dev.batteryCycles === 'number' && dev.batteryCycles >= 500) {
      issues.push({
        id: `cycle-${dev.id}`,
        severity: 'warning',
        titleEn: `${dev.productName}: High Battery Cycle Count (${dev.batteryCycles})`,
        titleKm: `${dev.productName}: ចំនួនជុំសាកថ្មខ្ពស់ (${dev.batteryCycles} cycles)`,
        detailEn: 'Battery chemistry may show reduced peak capacity after 500+ full charge cycles.',
        detailKm: 'ថ្មអាចចុះសមត្ថភាពផ្ទុកភ្លើងបន្ទាប់ពីសាកលើស 500 ជុំ។',
        fixEn: 'Inspect maximum capacity in Settings -> Battery Health and plan replacement if below 80%.',
        fixKm: 'ពិនិត្យ Battery Health ក្នុង Settings ហើយពិចារណាប្តូរថ្មបើទាបជាង 80%។',
      });
    }

    if (typeof dev.temperatureC === 'number' && dev.temperatureC >= 40) {
      issues.push({
        id: `temp-${dev.id}`,
        severity: 'warning',
        titleEn: `${dev.productName}: Elevated Battery Temperature (${dev.temperatureC}°C)`,
        titleKm: `${dev.productName}: កំដៅថ្មខ្ពស់ (${dev.temperatureC}°C)`,
        detailEn: 'Sustained battery temperature at or above 40°C accelerates wear and can indicate runaway apps.',
        detailKm: 'កំដៅថ្មលើស 40°C អាចប៉ះពាល់អាយុកាលថ្ម ឬមានកម្មវិធីដំណើរការខុសប្រក្រតី។',
        fixEn: 'Unplug fast charging temporarily, remove thick cases, and inspect active background apps.',
        fixKm: 'ដកឆ្នាំងសាកល្បឿនលឿនសិន ដោះស្រោមក្រាស់ និងពិនិត្យកម្មវិធីផ្ទៃខាងក្រោយ។',
      });
    }

    if (
      typeof dev.storageTotalGb === 'number' &&
      dev.storageTotalGb > 0 &&
      typeof dev.storageUsedGb === 'number' &&
      dev.storageUsedGb / dev.storageTotalGb >= 0.92
    ) {
      const pct = Math.round((dev.storageUsedGb / dev.storageTotalGb) * 100);
      issues.push({
        id: `storage-${dev.id}`,
        severity: 'warning',
        titleEn: `${dev.productName}: Critical Storage Usage (${pct}%)`,
        titleKm: `${dev.productName}: ទំហំផ្ទុកជិតពេញ (${pct}%)`,
        detailEn: 'Less than 8% free space can cause iOS/Android bootloops, failed updates, and slow UI.',
        detailKm: 'ទំហំទំនេរតិចជាង 8% អាចបណ្តាលឱ្យទូរស័ព្ទគាំង ជាប់ Logo ឬ Update មិនបាន។',
        fixEn: 'Back up photos/videos and clear large app caches to free at least 10 GB.',
        fixKm: 'Backup រូបថត/វីដេអូ ហើយសម្អាត Cache ឱ្យសល់យ៉ាងតិច 10 GB។',
      });
    }
  }

  if (toolsAvailable) {
    const hasAppleUsb = devices.some((d) => d.osFamily === 'ios' && d.isPhoneOrTablet);
    const hasAndroidUsb = devices.some((d) => d.osFamily === 'android' && d.isPhoneOrTablet);
    if (hasAppleUsb && !toolsAvailable.ideviceInfo) {
      issues.push({
        id: 'missing-libimobiledevice',
        severity: 'info',
        titleEn: 'Apple Device Seen — Install libimobiledevice for Full Battery & iOS Readout',
        titleKm: 'រកឃើញឧបករណ៍ Apple — ដំឡើង libimobiledevice ដើម្បីអានថ្ម & ទំហំផ្ទុកពេញ',
        detailEn: 'USB sees the iPhone/iPad, and installing libimobiledevice enables read-only iOS version, battery cycles, and storage inspection.',
        detailKm: 'USB ស្គាល់ iPhone/iPad ហើយ។ ការដំឡើង libimobiledevice អនុញ្ញាតឱ្យអានជំនាន់ iOS, ថ្ម និងទំហំផ្ទុក។',
        fixEn: 'Fedora: sudo dnf install libimobiledevice  ·  Ubuntu: sudo apt install libimobiledevice-utils  ·  macOS: brew install libimobiledevice',
        fixKm: 'Fedora: sudo dnf install libimobiledevice  ·  Ubuntu: sudo apt install libimobiledevice-utils  ·  macOS: brew install libimobiledevice',
      });
    }
    if (hasAppleUsb && toolsAvailable.usbmuxd === false) {
      issues.push({
        id: 'usbmuxd-stopped',
        severity: 'warning',
        titleEn: 'Apple Device Detected — usbmuxd Service Is Not Running',
        titleKm: 'រកឃើញឧបករណ៍ Apple — សេវា usbmuxd មិនទាន់ដំណើរការ',
        detailEn: 'On Linux, iPhone/iPad Trust pairing and libimobiledevice queries require the usbmuxd background daemon.',
        detailKm: 'លើ Linux ត្រូវបើកសេវា usbmuxd ដើម្បីអាចផ្ទៀងផ្ទាត់ Trust និងអានទិន្នន័យ iPhone/iPad។',
        fixEn: 'Start usbmuxd: sudo systemctl start usbmuxd (Fedora / Ubuntu)',
        fixKm: 'បើក usbmuxd៖ sudo systemctl start usbmuxd (Fedora / Ubuntu)',
      });
    }
    if (hasAndroidUsb && !toolsAvailable.adb) {
      issues.push({
        id: 'missing-adb',
        severity: 'info',
        titleEn: 'Android Device Seen — Install ADB for Patch, Logcat & Battery Readout',
        titleKm: 'រកឃើញ Android — ដំឡើង ADB ដើម្បីអាន Patch, Log & ថ្ម',
        detailEn: 'USB sees the Android phone/tablet. Installing Android platform-tools unlocks full read-only diagnostics.',
        detailKm: 'USB ស្គាល់ទូរស័ព្ទ Android ហើយ។ ដំឡើង ADB ដើម្បីអានទិន្នន័យសុខភាពពេញលេញ។',
        fixEn: 'Fedora: sudo dnf install android-tools  ·  Ubuntu: sudo apt install adb  ·  Windows: winget install Google.PlatformTools',
        fixKm: 'Fedora: sudo dnf install android-tools  ·  Ubuntu: sudo apt install adb  ·  Windows: winget install Google.PlatformTools',
      });
    }
  }

  return issues;
}

export interface HostUsbCommandSpec {
  id: 'linux' | 'macos' | 'windows';
  label: string;
  installToolsCmd: string;
  scanAllCmd: string;
}

export const HOST_USB_DIAGNOSTIC_COMMANDS: HostUsbCommandSpec[] = [
  {
    id: 'linux',
    label: 'Linux (Fedora / Ubuntu)',
    installToolsCmd:
      'sudo dnf install -y usbutils android-tools libimobiledevice 2>/dev/null || sudo apt install -y usbutils adb libimobiledevice-utils',
    scanAllCmd:
      'echo "=== USB ==="; lsusb; echo "=== ANDROID ==="; command -v adb >/dev/null && adb devices -l || echo "adb not installed"; echo "=== APPLE ==="; command -v idevice_id >/dev/null && idevice_id -l || echo "libimobiledevice not installed"',
  },
  {
    id: 'macos',
    label: 'macOS (Intel / Apple Silicon)',
    installToolsCmd: 'brew install android-platform-tools libimobiledevice',
    scanAllCmd:
      'system_profiler SPUSBDataType | head -n 60; echo "=== ANDROID ==="; command -v adb >/dev/null && adb devices -l || echo "adb not installed"; echo "=== APPLE ==="; command -v idevice_id >/dev/null && idevice_id -l || echo "libimobiledevice not installed"',
  },
  {
    id: 'windows',
    label: 'Windows 10 / 11 (PowerShell)',
    installToolsCmd: 'winget install -e --id Google.PlatformTools',
    scanAllCmd:
      'Get-PnpDevice -PresentOnly | Where-Object { $_.InstanceId -match "^USB\\\\VID_" -and $_.FriendlyName -notmatch "Root Hub" } | Select-Object Status, FriendlyName, InstanceId | Format-Table -AutoSize; if (Get-Command adb -ErrorAction SilentlyContinue) { adb devices -l }',
  },
];
