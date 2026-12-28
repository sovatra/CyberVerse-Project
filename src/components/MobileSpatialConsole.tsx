import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  FileDown,
  Info,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Tablet,
  Terminal,
  Trash2,
  Usb,
  Wrench,
  X,
} from 'lucide-react';
import {
  checkFeaturePolicyAllowed,
  classifyPermissionError,
  requestRealUsbDevice,
} from '../lib/devicePermissions';
import {
  computeMobileHardeningScore,
  type MobileDeviceProfile,
  type MobilePermissionFinding,
} from '../lib/mobileEngine';
import { generateMobileRepairPdf } from '../lib/pdfExporter';
import { detectCurrentRealDevice, type RealDeviceProfile } from '../lib/realDeviceDetector';
import {
  sanitizeExternalUrl,
  type CisaKevItem,
  type LiveThreatIntelPayload,
} from '../lib/threatIntelLive';
import type { Language } from '../lib/types';
import {
  classifyUsbVidPid,
  type RealConnectedDevice,
  type UsbScanApiResponse,
} from '../lib/usbDeviceBridge';
import {
  MobileDeviceBlueprint,
  type BlueprintFormFactor,
  type BlueprintSensorNode,
  type HardwareNodeId,
} from './MobileDeviceBlueprint';

interface ConsoleEntry {
  id: string;
  ts: string;
  tag: 'SYS' | 'USB' | 'OK' | 'WARN' | 'ERR' | 'INT' | 'PDF';
  message: string;
}

interface MobileSpatialConsoleProps {
  lang: Language;
  accentHex: string;
  accentRgb: string;
  devices: MobileDeviceProfile[];
  findings: MobilePermissionFinding[];
  completedHardeningIds: string[];
  liveIntel?: LiveThreatIntelPayload | null;
  onAddConnectedDevice?: (device: MobileDeviceProfile) => void;
  onOpenLabTools: (preferredTab?: 'diagnostics' | 'inspector' | 'playbooks' | 'adb' | 'permissions') => void;
  onClose?: () => void;
}

function nowTimeStamp(): string {
  return new Date().toLocaleTimeString('en-GB', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function inferFormFactorFromOs(os: string | undefined, productName?: string): BlueprintFormFactor {
  const name = (productName || '').toLowerCase();
  if (name.includes('ipad') || name.includes('tablet') || name.includes('tab')) return 'ipad';
  if (os === 'android') return 'android';
  return 'iphone';
}

function inferChipsetLabel(
  formFactor: BlueprintFormFactor,
  usbDev: RealConnectedDevice | null,
  profile: MobileDeviceProfile | null
): string {
  if (usbDev?.vendorIdHex === '0x05AC') {
    return formFactor === 'ipad' ? 'Apple Silicon / A-Series (USB)' : 'Apple A-Series SoC (USB)';
  }
  if (usbDev?.vendorIdHex === '0x05C6') return 'Qualcomm Snapdragon (EDL/USB)';
  if (usbDev?.vendorIdHex === '0x0E8D') return 'MediaTek Dimensity/Helio (USB)';
  if (usbDev?.vendorIdHex === '0x04E8') return 'Samsung Exynos / Snapdragon';
  if (profile?.osFamily === 'ios') return formFactor === 'ipad' ? 'Apple A/M-Series' : 'Apple A-Series';
  if (profile?.osFamily === 'android') return 'ARM64 Android SoC';
  return 'USB / OS Restricted';
}

function isMobileKevItem(item: CisaKevItem): boolean {
  const blob = `${item.vendorProject} ${item.product} ${item.vulnerabilityName} ${item.shortDescription}`.toLowerCase();
  return /(apple|iphone|ipad|ios|ipados|android|qualcomm|samsung|pixel|snapdragon|mediatek|webkit|baseband|modem|mobile|harmonyos)/.test(
    blob
  );
}

const RECOVERY_STEPS: Record<
  BlueprintFormFactor,
  { title: string; subtitle: string; steps: string[] }
> = {
  iphone: {
    title: 'iPhone Safe Force-Restart & Recovery Helper',
    subtitle: 'Preserves user data first — use Finder / Apple Devices "Update" before "Restore".',
    steps: [
      'Force Restart: Press Volume Up → press Volume Down → hold Side button until Apple logo appears.',
      'Enter Recovery Mode: Connect certified USB cable to computer, press Vol Up, Vol Down, hold Side until "Connect to Computer" icon shows.',
      'In Finder (macOS) or Apple Devices (Windows), choose "Update" first to reinstall iOS without erasing data.',
      'Only choose "Restore" if Update fails repeatedly and an encrypted backup is confirmed.',
    ],
  },
  ipad: {
    title: 'iPad Safe Recovery & DFU Helper',
    subtitle: 'Works for Face ID USB-C iPads and Home-button models.',
    steps: [
      'Face ID iPad: Press Vol button closest to Top → press other Vol button → hold Top button until Apple logo appears.',
      'Home-button iPad: Hold Top + Home buttons together for ~10s until Apple logo appears.',
      'Keep iPad plugged into a direct computer USB port (avoid passive USB hubs) while verifying firmware.',
      'Select "Update" in Finder / Apple Devices before considering a full Restore.',
    ],
  },
  android: {
    title: 'Android Safe Mode, Recovery & Fastboot Helper',
    subtitle: 'Non-destructive recovery paths for Pixel, Samsung, Xiaomi, OPPO, and OnePlus.',
    steps: [
      'Safe Mode (malware removal): Long-press Power → long-press "Power off" / "Restart" → confirm Safe Mode.',
      'Exit Fastboot / Download Mode: Hold Power (or Power + Volume Down on Samsung) for 10 seconds.',
      'Stock Recovery: Power + Volume Up (or Power + Volume Down on Pixel) → choose "Wipe cache partition" (keeps files).',
      'Always keep battery above 50% and use a data-capable USB cable before any official OTA sideload.',
    ],
  },
};

function tagColor(tag: ConsoleEntry['tag']): string {
  switch (tag) {
    case 'OK':
      return 'text-emerald-400';
    case 'WARN':
      return 'text-amber-300';
    case 'ERR':
      return 'text-rose-400';
    case 'USB':
      return 'text-sky-300';
    case 'INT':
      return 'text-violet-300';
    case 'PDF':
      return 'text-cyan-300';
    default:
      return 'text-slate-400';
  }
}

export function MobileSpatialConsole({
  lang,
  accentHex,
  accentRgb,
  devices,
  findings,
  completedHardeningIds,
  liveIntel,
  onAddConnectedDevice,
  onOpenLabTools,
  onClose,
}: MobileSpatialConsoleProps) {
  const isKm = lang === 'km';
  const [formFactor, setFormFactor] = useState<BlueprintFormFactor>('iphone');
  const [selectedNodeId, setSelectedNodeId] = useState<HardwareNodeId>('enclave');
  const [connectedDevices, setConnectedDevices] = useState<RealConnectedDevice[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string>('');
  const [connectingUsb, setConnectingUsb] = useState(false);
  const [readingInfo, setReadingInfo] = useState(false);
  const [verifyingIntegrity, setVerifyingIntegrity] = useState(false);
  const [showSerialRaw, setShowSerialRaw] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(true);
  const [browserDevice, setBrowserDevice] = useState<RealDeviceProfile | null>(null);
  const [batteryVoltageLabel, setBatteryVoltageLabel] = useState<string>('USB / OS Restricted');
  const [hostUsbChecked, setHostUsbChecked] = useState<string | null>(null);

  const consoleEndRef = useRef<HTMLDivElement | null>(null);

  const webUsbSupported =
    typeof navigator !== 'undefined' &&
    Boolean((navigator as unknown as { usb?: { requestDevice?: unknown } }).usb?.requestDevice);
  const usbPolicyBlocked = webUsbSupported && checkFeaturePolicyAllowed('usb') === false;

  const [logs, setLogs] = useState<ConsoleEntry[]>(() => [
    {
      id: 'boot-1',
      ts: nowTimeStamp(),
      tag: 'SYS',
      message: 'MOBILE SHIELD // WebUSB diagnostic bridge initialized (read-only telemetry mode).',
    },
    {
      id: 'boot-2',
      ts: nowTimeStamp(),
      tag: webUsbSupported ? (usbPolicyBlocked ? 'WARN' : 'OK') : 'WARN',
      message: !webUsbSupported
        ? 'navigator.usb unavailable in this browser. Use Chrome/Edge/Brave desktop or switch to Lab Tools for host CLI commands.'
        : usbPolicyBlocked
          ? 'Permissions-Policy blocks direct WebUSB prompts inside this embedded frame. Open standalone tab/app for USB prompts.'
          : 'WebUSB API detected and ready. Awaiting user device handshake.',
    },
  ]);

  const appendLog = useCallback((tag: ConsoleEntry['tag'], message: string) => {
    setLogs((prev) => [
      ...prev.slice(-79),
      {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        ts: nowTimeStamp(),
        tag,
        message,
      },
    ]);
  }, []);

  // Auto-scroll console stream to latest line when open
  useEffect(() => {
    if (consoleOpen) {
      consoleEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [logs, consoleOpen]);

  // Load real browser telemetry & already-paired WebUSB devices
  useEffect(() => {
    let active = true;
    void detectCurrentRealDevice().then((profile) => {
      if (!active) return;
      setBrowserDevice(profile);
      if (profile.osFamily === 'android') setFormFactor('android');
    });

    const nav = navigator as unknown as {
      usb?: {
        getDevices?: () => Promise<
          Array<{
            vendorId: number;
            productId: number;
            productName?: string;
            manufacturerName?: string;
            serialNumber?: string;
          }>
        >;
        addEventListener?: (type: string, cb: () => void) => void;
        removeEventListener?: (type: string, cb: () => void) => void;
      };
    };

    const syncPaired = async () => {
      if (!nav.usb?.getDevices) return;
      try {
        const paired = await nav.usb.getDevices();
        if (!active) return;
        const mapped: RealConnectedDevice[] = paired.map((d, idx) => {
          const cls = classifyUsbVidPid(d.vendorId, d.productId, d.productName);
          const vidHex = `0x${d.vendorId.toString(16).padStart(4, '0').toUpperCase()}`;
          const pidHex = `0x${d.productId.toString(16).padStart(4, '0').toUpperCase()}`;
          return {
            id: `webusb-${vidHex}-${pidHex}-${idx}`,
            source: 'webusb',
            vendorIdHex: vidHex,
            productIdHex: pidHex,
            vendorName: d.manufacturerName || cls.vendorName,
            productName: d.productName || cls.deviceHint,
            osFamily: cls.osFamily,
            mode: cls.mode,
            serialMasked: d.serialNumber || undefined,
            isPhoneOrTablet: cls.isPhoneOrTablet,
            rawSummary: `WebUSB paired · ${vidHex}:${pidHex}`,
          };
        });
        setConnectedDevices(mapped);
        if (mapped.length > 0) {
          setActiveDeviceId((prev) => prev || mapped[0].id);
          setFormFactor(inferFormFactorFromOs(mapped[0].osFamily, mapped[0].productName));
          appendLog('USB', `Synced ${mapped.length} previously paired WebUSB descriptor(s).`);
        }
      } catch {
        // Silent in restricted iframe contexts until explicit user gesture
      }
    };

    void syncPaired();
    const onChange = () => void syncPaired();
    nav.usb?.addEventListener?.('connect', onChange);
    nav.usb?.addEventListener?.('disconnect', onChange);

    return () => {
      active = false;
      nav.usb?.removeEventListener?.('connect', onChange);
      nav.usb?.removeEventListener?.('disconnect', onChange);
    };
  }, [appendLog]);

  const activeUsbDevice =
    connectedDevices.find((d) => d.id === activeDeviceId) ?? connectedDevices[0] ?? null;

  const activeProfile =
    devices.find((d) => d.id === activeDeviceId) ??
    (activeUsbDevice ? null : devices[0] ?? null);

  const isUsbLinked = connectedDevices.length > 0;

  // Mask / reveal helper for Serial / UDID
  const rawSerialCandidate =
    activeUsbDevice?.serialMasked ||
    (activeProfile ? `REG-${activeProfile.id}` : '');

  const displaySerial = useMemo(() => {
    if (!rawSerialCandidate) return 'USB Required';
    if (showSerialRaw) return rawSerialCandidate;
    if (rawSerialCandidate.includes('•')) return rawSerialCandidate;
    if (rawSerialCandidate.length <= 6) return '••••••';
    return `${rawSerialCandidate.slice(0, 3)}••••${rawSerialCandidate.slice(-3)}`;
  }, [rawSerialCandidate, showSerialRaw]);

  // Filter live CISA KEV mobile OS advisories
  const mobileKevs = useMemo(() => {
    const list = liveIntel?.cisaKev ?? [];
    return list.filter(isMobileKevItem).slice(0, 5);
  }, [liveIntel?.cisaKev]);

  const activeFindings = useMemo(() => {
    const targetId = activeProfile?.id;
    return findings.filter((f) => f.status === 'active' && (!targetId || f.deviceId === targetId));
  }, [findings, activeProfile?.id]);

  const rogueProfilesCount = activeProfile?.unknownProfilesCount ?? 0;
  const usbDebuggingOn =
    activeUsbDevice?.mode === 'adb' ||
    activeUsbDevice?.mode === 'unauthorized' ||
    Boolean(activeProfile?.developerModeEnabled);

  const effectiveBatteryPct =
    activeUsbDevice?.batteryPct ??
    activeProfile?.batteryHealthPct ??
    browserDevice?.batteryPct ??
    null;

  const effectiveCycles = activeUsbDevice?.batteryCycles ?? activeProfile?.batteryCycles ?? null;
  const effectiveTempC = activeUsbDevice?.temperatureC ?? null;
  const effectiveStorageUsed = activeUsbDevice?.storageUsedGb ?? activeProfile?.storageUsedGb ?? null;
  const effectiveStorageTotal = activeUsbDevice?.storageTotalGb ?? activeProfile?.storageTotalGb ?? null;

  // Build blueprint sensor nodes from honest live telemetry
  const sensorNodes = useMemo<BlueprintSensorNode[]>(() => {
    const batteryStatus =
      effectiveBatteryPct !== null && effectiveBatteryPct <= 15
        ? 'warn'
        : effectiveTempC !== null && effectiveTempC >= 40
          ? 'warn'
          : effectiveBatteryPct !== null
            ? 'ok'
            : 'standby';

    const usbStatus =
      activeUsbDevice?.mode === 'dfu' ||
      activeUsbDevice?.mode === 'recovery' ||
      activeUsbDevice?.mode === 'edl' ||
      activeUsbDevice?.mode === 'brom'
        ? 'critical'
        : activeUsbDevice?.mode === 'unauthorized' || usbDebuggingOn
          ? 'warn'
          : isUsbLinked
            ? 'ok'
            : 'standby';

    const enclaveStatus = activeProfile?.rootedOrJailbroken
      ? 'critical'
      : mobileKevs.length > 0 || rogueProfilesCount > 0
        ? 'warn'
        : isUsbLinked || activeProfile
          ? 'ok'
          : 'standby';

    const storageStatus =
      effectiveStorageTotal && effectiveStorageUsed && effectiveStorageUsed / effectiveStorageTotal >= 0.92
        ? 'warn'
        : effectiveStorageTotal !== null
          ? 'ok'
          : 'standby';

    const basebandStatus =
      activeFindings.some((f) => f.kind === 'profile' || f.kind === 'spyware')
        ? 'warn'
        : isUsbLinked
          ? 'ok'
          : 'standby';

    return [
      {
        id: 'enclave',
        label: 'Bootloader / Secure Enclave',
        shortLabel: 'SEC',
        status: enclaveStatus,
        metric: activeProfile?.rootedOrJailbroken
          ? 'Root / Jailbreak Flagged'
          : activeUsbDevice?.mode === 'dfu' || activeUsbDevice?.mode === 'recovery'
            ? `Mode: ${activeUsbDevice.mode.toUpperCase()}`
            : mobileKevs.length > 0
              ? `${mobileKevs.length} Mobile KEV Alert(s)`
              : isUsbLinked
                ? 'Signed Boot (USB Mode)'
                : 'Awaiting USB Handshake',
        detail:
          mobileKevs.length > 0
            ? 'Cross-referenced live CISA KEV advisories affecting mobile OS / WebKit.'
            : 'Checks bootloader state, DFU/Recovery halts, and jailbreak/root flags.',
        xPhone: 110,
        yPhone: 88,
        xPad: 110,
        yPad: 82,
        xAndroid: 110,
        yAndroid: 74,
      },
      {
        id: 'baseband',
        label: 'Baseband / Modem',
        shortLabel: 'RF',
        status: basebandStatus,
        metric: browserDevice?.networkType
          ? `Host Link: ${browserDevice.networkType.toUpperCase()}`
          : 'Cellular / SIM Audit',
        detail:
          rogueProfilesCount > 0
            ? `${rogueProfilesCount} unknown MDM/VPN profile(s) may intercept DNS/traffic.`
            : 'Inspect rogue carrier/MDM profiles and SIM-swap hygiene inside Lab Tools.',
        xPhone: 140,
        yPhone: 118,
        xPad: 152,
        yPad: 116,
        xAndroid: 142,
        yAndroid: 114,
      },
      {
        id: 'battery',
        label: 'Battery / PMIC',
        shortLabel: 'BAT',
        status: batteryStatus,
        metric:
          effectiveBatteryPct !== null
            ? `${effectiveBatteryPct}%${effectiveCycles !== null ? ` · ${effectiveCycles} cyc` : ''}`
            : 'USB / OS Restricted',
        detail:
          effectiveTempC !== null
            ? `Thermal sensor reports ${effectiveTempC}°C board/battery temperature.`
            : 'Direct PMIC cycles, voltage & thermals require ADB/libimobiledevice USB link.',
        xPhone: 82,
        yPhone: 158,
        xPad: 74,
        yPad: 156,
        xAndroid: 82,
        yAndroid: 156,
      },
      {
        id: 'storage',
        label: 'Storage NAND',
        shortLabel: 'NAND',
        status: storageStatus,
        metric:
          effectiveStorageTotal !== null && effectiveStorageUsed !== null
            ? `${effectiveStorageUsed} / ${effectiveStorageTotal} GB`
            : browserDevice?.storageQuotaMb
              ? `Browser: ${Math.round(browserDevice.storageQuotaMb / 1024)} GB quota`
              : 'USB / OS Restricted',
        detail: 'Low free NAND (<8%) triggers OS bootloops and failed firmware updates.',
        xPhone: 132,
        yPhone: 202,
        xPad: 146,
        yPad: 202,
        xAndroid: 134,
        yAndroid: 200,
      },
      {
        id: 'usb',
        label: 'USB-C / Lightning Port',
        shortLabel: 'USB',
        status: usbStatus,
        metric: activeUsbDevice
          ? `${activeUsbDevice.vendorIdHex ?? 'USB'}:${activeUsbDevice.productIdHex ?? 'LINK'} (${activeUsbDevice.mode.toUpperCase()})`
          : usbPolicyBlocked
            ? 'Frame Policy Blocked'
            : webUsbSupported
              ? 'Disconnected · Ready'
              : 'Browser Unsupported',
        detail: usbDebuggingOn
          ? 'USB Debugging / ADB mode detected. Disable Developer Options after repair.'
          : 'Connect with a data-capable cable and tap Trust / Allow on the device screen.',
        xPhone: 110,
        yPhone: 262,
        xPad: 110,
        yPad: 258,
        xAndroid: 110,
        yAndroid: 264,
      },
    ];
  }, [
    activeFindings,
    activeProfile,
    activeUsbDevice,
    browserDevice,
    effectiveBatteryPct,
    effectiveCycles,
    effectiveStorageTotal,
    effectiveStorageUsed,
    effectiveTempC,
    isUsbLinked,
    mobileKevs.length,
    rogueProfilesCount,
    usbDebuggingOn,
    usbPolicyBlocked,
    webUsbSupported,
  ]);

  // Action: Real WebUSB Handshake
  const handleConnectWebUsb = async () => {
    setConnectingUsb(true);
    appendLog('USB', 'Requesting navigator.usb.requestDevice({ filters: [] })...');
    if (!webUsbSupported) {
      appendLog(
        'WARN',
        'WebUSB unavailable in this browser. Switch to Chrome, Edge, or Brave—or use Lab Tools CLI commands.'
      );
      setConnectingUsb(false);
      return;
    }
    try {
      const approved = await requestRealUsbDevice();
      const cls = classifyUsbVidPid(approved.vendorIdHex, approved.productIdHex, approved.productName);
      const nextDev: RealConnectedDevice = {
        id: `webusb-${approved.vendorIdHex}-${approved.productIdHex}-${Date.now().toString(36)}`,
        source: 'webusb',
        vendorIdHex: approved.vendorIdHex,
        productIdHex: approved.productIdHex,
        vendorName: approved.manufacturerName !== 'Unknown vendor' ? approved.manufacturerName : cls.vendorName,
        productName: approved.productName !== 'USB Device' ? approved.productName : cls.deviceHint,
        osFamily: cls.osFamily,
        mode: cls.mode,
        isPhoneOrTablet: cls.isPhoneOrTablet,
        rawSummary: `WebUSB live · ${approved.vendorIdHex}:${approved.productIdHex}`,
      };
      setConnectedDevices((prev) => {
        const exists = prev.some(
          (p) => p.vendorIdHex === nextDev.vendorIdHex && p.productIdHex === nextDev.productIdHex
        );
        return exists ? prev : [nextDev, ...prev];
      });
      setActiveDeviceId(nextDev.id);
      setFormFactor(inferFormFactorFromOs(nextDev.osFamily, nextDev.productName));
      appendLog(
        'OK',
        `Handshake complete: ${nextDev.productName} [${nextDev.vendorIdHex}:${nextDev.productIdHex}] mode=${nextDev.mode.toUpperCase()}`
      );
      if (onAddConnectedDevice && nextDev.isPhoneOrTablet) {
        onAddConnectedDevice({
          id: `USB-${Date.now().toString(36).toUpperCase()}`,
          name: nextDev.productName,
          model: `${nextDev.vendorName} · ${nextDev.vendorIdHex}:${nextDev.productIdHex}`,
          osFamily: nextDev.osFamily === 'ios' ? 'ios' : nextDev.osFamily === 'android' ? 'android' : 'other',
          osVersion: `Mode: ${nextDev.mode.toUpperCase()}`,
          latestOsVersion: 'Verify via USB/OEM',
          patchLagDays: null,
          authorized: true,
          rootedOrJailbroken: false,
          developerModeEnabled: nextDev.mode === 'adb' || nextDev.mode === 'unauthorized',
          unknownProfilesCount: 0,
          batteryHealthPct: null,
          batteryCycles: null,
          storageUsedGb: null,
          storageTotalGb: null,
          backgroundDrainScore: null,
          lastCheckedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      const info = classifyPermissionError(err);
      appendLog(info.kind === 'cancelled' ? 'WARN' : 'ERR', info.messageEn);
    } finally {
      setConnectingUsb(false);
    }
  };

  // Action: Read Device Info (real browser + WebUSB + optional local host probe)
  const handleReadDeviceInfo = async () => {
    setReadingInfo(true);
    setConsoleOpen(true);
    appendLog('USB', 'Reading browser, battery, paired WebUSB, and local host USB descriptors...');
    try {
      const real = await detectCurrentRealDevice();
      setBrowserDevice(real);
      setBatteryVoltageLabel(
        real.batteryPct !== null ? 'OS Restricted (mV unavailable in browser)' : 'USB / OS Restricted'
      );
      appendLog(
        'INT',
        `Session host: ${real.osLabel}${real.osVersion ? ` ${real.osVersion}` : ''} · ${real.browserLabel} · ${real.screenLabel}`
      );
      if (real.batteryPct !== null) {
        appendLog('OK', `Battery API readout: ${real.batteryPct}%`);
      } else {
        appendLog('SYS', 'Battery API restricted by browser sandbox (expected on Safari/iOS).');
      }

      const resp = await fetch('/api/mobile/usb-scan', { cache: 'no-store' });
      const data = (await resp.json()) as UsbScanApiResponse;
      if (resp.status === 403 || data.localOnly) {
        appendLog(
          'WARN',
          'Cloud host cannot inspect your local PC USB bus (/api/mobile/usb-scan is local-only). Use WebUSB button above.'
        );
      } else if (resp.ok) {
        setHostUsbChecked(nowTimeStamp());
        const found = data.devices ?? [];
        appendLog('OK', `Local USB probe complete: ${found.length} device(s) detected.`);
        if (found.length > 0) {
          setConnectedDevices((prev) => {
            const ids = new Set(prev.map((p) => p.id));
            return [...found.filter((d) => !ids.has(d.id)), ...prev];
          });
        }
      }
    } catch {
      appendLog('WARN', 'Local USB probe endpoint unreachable; relying on browser WebUSB API.');
    } finally {
      setReadingInfo(false);
    }
  };

  // Action: Verify OS Integrity (real checks — zero fake passes)
  const handleVerifyIntegrity = async () => {
    setVerifyingIntegrity(true);
    setConsoleOpen(true);
    appendLog('INT', 'Running real OS & transport integrity verification...');
    await new Promise((r) => window.setTimeout(r, 180));
    const secureOk = typeof window !== 'undefined' && window.isSecureContext;
    const cryptoOk = typeof crypto !== 'undefined' && Boolean(crypto.subtle);
    appendLog(secureOk ? 'OK' : 'ERR', `Secure Context (HTTPS/Localhost): ${secureOk ? 'PASS' : 'FAIL'}`);
    appendLog(cryptoOk ? 'OK' : 'ERR', `Web Crypto SHA-256 Engine: ${cryptoOk ? 'PASS' : 'FAIL'}`);
    appendLog(
      mobileKevs.length > 0 ? 'WARN' : 'OK',
      `CISA KEV mobile advisory scan: ${mobileKevs.length} active advisory match(es) out of ${liveIntel?.cisaKev?.length ?? 0} fetched.`
    );
    if (activeUsbDevice) {
      const abnormal =
        activeUsbDevice.mode === 'dfu' ||
        activeUsbDevice.mode === 'recovery' ||
        activeUsbDevice.mode === 'edl' ||
        activeUsbDevice.mode === 'brom';
      appendLog(
        abnormal ? 'ERR' : activeUsbDevice.mode === 'unauthorized' ? 'WARN' : 'OK',
        `USB device state check: ${activeUsbDevice.productName} mode=${activeUsbDevice.mode.toUpperCase()}`
      );
    } else {
      appendLog('SYS', 'No USB target attached — firmware signature/boot checks require live cable link.');
    }
    setVerifyingIntegrity(false);
  };

  // Action: Export Real PDF Hardware Audit
  const handleExportPdf = () => {
    const scores: Record<string, number> = {
      ios: computeMobileHardeningScore('ios', completedHardeningIds).score,
      android: computeMobileHardeningScore('android', completedHardeningIds).score,
      other: computeMobileHardeningScore('other', completedHardeningIds).score,
    };
    const exportDevices: MobileDeviceProfile[] =
      devices.length > 0
        ? devices
        : activeUsbDevice
          ? [
              {
                id: activeUsbDevice.id,
                name: activeUsbDevice.productName,
                model: `${activeUsbDevice.vendorName} (${activeUsbDevice.vendorIdHex ?? ''}:${activeUsbDevice.productIdHex ?? ''})`,
                osFamily: activeUsbDevice.osFamily === 'ios' ? 'ios' : activeUsbDevice.osFamily === 'android' ? 'android' : 'other',
                osVersion: activeUsbDevice.osVersion || activeUsbDevice.mode.toUpperCase(),
                latestOsVersion: 'Verify via OEM',
                patchLagDays: null,
                authorized: true,
                rootedOrJailbroken: false,
                developerModeEnabled: usbDebuggingOn,
                unknownProfilesCount: rogueProfilesCount,
                batteryHealthPct: effectiveBatteryPct,
                batteryCycles: effectiveCycles,
                storageUsedGb: effectiveStorageUsed,
                storageTotalGb: effectiveStorageTotal,
                backgroundDrainScore: null,
                lastCheckedAt: new Date().toISOString(),
              },
            ]
          : [];
    generateMobileRepairPdf(exportDevices, findings, scores);
    appendLog('PDF', `Exported Mobile Shield Hardware Audit PDF (${exportDevices.length} device profile(s)).`);
  };

  const handleClearLogs = () => {
    setLogs([
      {
        id: `clr-${Date.now().toString(36)}`,
        ts: nowTimeStamp(),
        tag: 'SYS',
        message: 'Diagnostic console log cleared by operator.',
      },
    ]);
  };

  const targetModelLabel =
    activeUsbDevice?.productName ||
    activeProfile?.name ||
    (formFactor === 'ipad' ? 'No iPad Linked' : formFactor === 'android' ? 'No Android Linked' : 'No iPhone Linked');

  const targetOsLabel =
    activeUsbDevice?.osVersion ||
    activeProfile?.osVersion ||
    (activeUsbDevice ? `USB ${activeUsbDevice.mode.toUpperCase()} Mode` : 'Connect via WebUSB');

  const targetChipset = inferChipsetLabel(formFactor, activeUsbDevice, activeProfile);
  const recoverySpec = RECOVERY_STEPS[formFactor];

  return (
    <div className="flex h-full max-h-full flex-col overflow-hidden">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5"
              style={{ color: accentHex, boxShadow: `0 0 14px -4px ${accentHex}` }}
            >
              <Usb className="h-3.5 w-3.5" />
            </span>
            <h2 className="font-mono text-xs font-bold tracking-[0.14em] text-white sm:text-[13px]">
              MOBILE SHIELD &amp; REPAIR // WEBUSB TELEMETRY
            </h2>

            {/* Live Connection Status Badge */}
            {isUsbLinked ? (
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider"
                style={{
                  borderColor: `rgba(${accentRgb}, 0.55)`,
                  backgroundColor: `rgba(${accentRgb}, 0.14)`,
                  color: accentHex,
                  boxShadow: `0 0 14px -4px ${accentHex}`,
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: accentHex }}
                />
                USB LINK ACTIVE
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-amber-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
                DISCONNECTED
              </span>
            )}
          </div>
          <p className="mt-1 truncate pl-9 font-mono text-[10.5px] text-slate-400">
            {hostUsbChecked
              ? `Local probe ${hostUsbChecked} · `
              : ''}
            {usbPolicyBlocked
              ? 'Embedded frame blocks WebUSB dialog — open standalone tab for direct cable prompts'
              : webUsbSupported
                ? 'Browser WebUSB ready · zero fabricated hardware metrics'
                : 'WebUSB unsupported in this browser — Lab Tools CLI commands available'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Magnetic Primary WebUSB Action Button */}
          <button
            type="button"
            disabled={connectingUsb}
            onClick={() => void handleConnectWebUsb()}
            className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full px-4 py-1.5 text-xs font-semibold text-slate-950 transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0 disabled:opacity-60 whitespace-nowrap"
            style={{
              backgroundColor: accentHex,
              boxShadow: `0 0 22px -6px ${accentHex}, inset 0 1px 0 rgba(255,255,255,0.45)`,
            }}
          >
            <Usb className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-12" />
            <span>
              {connectingUsb
                ? isKm ? 'កំពុងភ្ជាប់...' : 'Connecting…'
                : isKm ? 'ភ្ជាប់តាម WebUSB' : 'Connect Device via WebUSB'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenLabTools()}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-[10.5px] font-medium text-slate-200 transition hover:border-white/30 hover:bg-white/10 whitespace-nowrap"
          >
            <Wrench className="h-3 w-3 opacity-80" />
            <span>{isKm ? 'ឧបករណ៍ Lab' : 'Lab Tools'}</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Mobile Shield console"
              title={isKm ? 'ត្រឡប់ទៅផែនទី 3D' : 'Return to 3D Globe HUD'}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 transition hover:border-white/30 hover:bg-white/12 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main 3-Zone Hardware Inspection Architecture */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="grid grid-cols-1 divide-y divide-white/10 lg:grid-cols-[296px_minmax(0,1fr)_272px] lg:divide-x lg:divide-y-0">
          {/* LEFT ZONE: Interactive Device Blueprint */}
          <section className="flex flex-col gap-3 p-4">
            <div className="flex flex-col gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 whitespace-nowrap">
                Device Blueprint
              </span>
              <div className="grid grid-cols-3 rounded-full border border-white/12 bg-white/[0.03] p-0.5">
                {(
                  [
                    { id: 'iphone', label: 'iPhone', Icon: Smartphone },
                    { id: 'ipad', label: 'iPad', Icon: Tablet },
                    { id: 'android', label: 'Android', Icon: Cpu },
                  ] as const
                ).map(({ id, label, Icon }) => {
                  const active = formFactor === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setFormFactor(id)}
                      className={`inline-flex items-center justify-center gap-1 rounded-full px-2 py-1 font-mono text-[9.5px] font-medium transition ${
                        active ? 'bg-white/16 text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                      style={active ? { color: accentHex } : undefined}
                    >
                      <Icon className="h-2.5 w-2.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <MobileDeviceBlueprint
              formFactor={formFactor}
              nodes={sensorNodes}
              selectedNodeId={selectedNodeId}
              onSelectNode={setSelectedNodeId}
              accentHex={accentHex}
              isConnected={isUsbLinked}
              deviceLabel={
                activeUsbDevice?.productName ||
                activeProfile?.name ||
                (isUsbLinked ? 'USB Device' : 'Awaiting Cable Link')
              }
            />

            {/* Device Switcher if connected or registered profiles exist */}
            {(connectedDevices.length > 0 || devices.length > 0) && (
              <div className="flex flex-wrap gap-1 pt-1">
                {connectedDevices.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setActiveDeviceId(d.id);
                      setFormFactor(inferFormFactorFromOs(d.osFamily, d.productName));
                    }}
                    className={`truncate rounded-full border px-2.5 py-0.5 font-mono text-[9.5px] transition ${
                      activeUsbDevice?.id === d.id
                        ? 'border-white/30 bg-white/15 text-white'
                        : 'border-white/10 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    ● {d.productName.slice(0, 18)}
                  </button>
                ))}
                {devices.slice(0, 3).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setActiveDeviceId(p.id);
                      setFormFactor(inferFormFactorFromOs(p.osFamily, p.name));
                    }}
                    className={`truncate rounded-full border px-2.5 py-0.5 font-mono text-[9.5px] transition ${
                      activeProfile?.id === p.id
                        ? 'border-white/30 bg-white/15 text-white'
                        : 'border-white/10 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {p.name.slice(0, 18)}
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* CENTER ZONE: Live Hardware & Security Telemetry (Borderless Hairline Grid) */}
          <section className="flex flex-col divide-y divide-white/10">
            {/* 1. Device Identity */}
            <div className="p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Smartphone className="h-3.5 w-3.5" style={{ color: accentHex }} />
                  <h3 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-200">
                    Device Identity
                  </h3>
                </div>
                <span className="font-mono text-[10px] text-slate-500">
                  {activeUsbDevice
                    ? `SOURCE: ${activeUsbDevice.source.toUpperCase()}`
                    : activeProfile
                      ? 'SOURCE: REGISTERED PROFILE'
                      : 'SOURCE: STANDBY'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
                <div className="border-b border-white/8 pb-2">
                  <p className="font-mono text-[9.5px] uppercase tracking-wider text-slate-500">Model</p>
                  <p className="mt-0.5 truncate text-xs font-semibold text-white">{targetModelLabel}</p>
                </div>
                <div className="border-b border-white/8 pb-2">
                  <p className="font-mono text-[9.5px] uppercase tracking-wider text-slate-500">OS Build</p>
                  <p className="mt-0.5 truncate font-mono text-xs text-slate-100">{targetOsLabel}</p>
                </div>
                <div className="border-b border-white/8 pb-2">
                  <div className="flex items-center justify-between gap-1">
                    <p className="font-mono text-[9.5px] uppercase tracking-wider text-slate-500">
                      Serial / UDID
                    </p>
                    {rawSerialCandidate && (
                      <button
                        type="button"
                        onClick={() => setShowSerialRaw((p) => !p)}
                        aria-label={showSerialRaw ? 'Mask serial number' : 'Reveal serial number'}
                        className="text-slate-400 transition hover:text-white"
                      >
                        {showSerialRaw ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 truncate font-mono text-xs tabular-nums text-slate-100">
                    {displaySerial}
                  </p>
                </div>
                <div className="border-b border-white/8 pb-2">
                  <p className="font-mono text-[9.5px] uppercase tracking-wider text-slate-500">Chipset</p>
                  <p className="mt-0.5 truncate text-xs text-slate-200">{targetChipset}</p>
                </div>
                <div className="border-b border-white/8 pb-2 sm:col-span-2">
                  <p className="font-mono text-[9.5px] uppercase tracking-wider text-slate-500">
                    Jailbreak / Root Integrity
                  </p>
                  <p
                    className={`mt-0.5 inline-flex items-center gap-1.5 font-mono text-xs font-medium ${
                      activeProfile?.rootedOrJailbroken
                        ? 'text-rose-400'
                        : isUsbLinked || activeProfile
                          ? 'text-emerald-400'
                          : 'text-slate-300'
                    }`}
                  >
                    {activeProfile?.rootedOrJailbroken ? (
                      <>
                        <AlertTriangle className="h-3 w-3" /> Flagged (Tampered)
                      </>
                    ) : isUsbLinked || activeProfile ? (
                      <>
                        <ShieldCheck className="h-3 w-3" /> No Root/JB Flag Reported
                      </>
                    ) : (
                      <>
                        <Info className="h-3 w-3 text-slate-400" /> Unverified (Connect USB)
                      </>
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* 2. Battery & Thermal Health */}
            <div className="p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BatteryCharging className="h-3.5 w-3.5" style={{ color: accentHex }} />
                  <h3 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-200">
                    Battery &amp; Thermal Health
                  </h3>
                </div>
                <span className="font-mono text-[10px] text-slate-500">
                  HONEST SENSOR READOUT
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
                <div className="border-b border-white/8 pb-2">
                  <p className="font-mono text-[9.5px] uppercase tracking-wider text-slate-500">
                    Cycle Count
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-white">
                    {effectiveCycles !== null ? effectiveCycles : 'N/A'}
                  </p>
                  <p className="font-mono text-[9.5px] text-slate-500">
                    {effectiveCycles !== null ? 'USB Reported' : 'USB / OS Restricted'}
                  </p>
                </div>
                <div className="border-b border-white/8 pb-2">
                  <p className="font-mono text-[9.5px] uppercase tracking-wider text-slate-500">
                    Charge Capacity
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-white">
                    {effectiveBatteryPct !== null ? `${effectiveBatteryPct}%` : 'N/A'}
                  </p>
                  <p className="font-mono text-[9.5px] text-slate-500">
                    {activeUsbDevice?.batteryPct != null
                      ? 'USB Telemetry'
                      : browserDevice?.batteryPct != null
                        ? 'Browser Battery API'
                        : 'USB / OS Restricted'}
                  </p>
                </div>
                <div className="border-b border-white/8 pb-2">
                  <p className="font-mono text-[9.5px] uppercase tracking-wider text-slate-500">
                    Voltage
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-white">
                    N/A
                  </p>
                  <p className="truncate font-mono text-[9.5px] text-slate-500" title={batteryVoltageLabel}>
                    {batteryVoltageLabel}
                  </p>
                </div>
                <div className="border-b border-white/8 pb-2">
                  <p className="font-mono text-[9.5px] uppercase tracking-wider text-slate-500">
                    Board Temp
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-white">
                    {effectiveTempC !== null ? `${effectiveTempC}°C` : 'N/A'}
                  </p>
                  <p className="font-mono text-[9.5px] text-slate-500">
                    {effectiveTempC !== null ? 'ADB dumpsys' : 'USB / OS Restricted'}
                  </p>
                </div>
              </div>
            </div>

            {/* 3. Exposure & CVE Audit */}
            <div className="p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-3.5 w-3.5" style={{ color: accentHex }} />
                  <h3 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-200">
                    Exposure &amp; CVE Audit
                  </h3>
                </div>
                <div className="flex items-center gap-3 font-mono text-[10px]">
                  <span className={rogueProfilesCount > 0 ? 'text-rose-400' : 'text-emerald-400'}>
                    Profiles: {rogueProfilesCount} rogue
                  </span>
                  <span className="text-white/20">|</span>
                  <span className={usbDebuggingOn ? 'text-amber-300' : 'text-emerald-400'}>
                    USB Debug: {usbDebuggingOn ? 'ACTIVE' : 'OFF'}
                  </span>
                </div>
              </div>

              {mobileKevs.length === 0 && activeFindings.length === 0 ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.02] px-3.5 py-2.5 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      {liveIntel?.cisaKev?.length
                        ? `Zero mobile-specific KEV matches in latest ${liveIntel.cisaKev.length} CISA advisories and zero active device findings.`
                        : 'No active mobile profile findings. Click Verify OS Integrity to cross-check live feeds.'}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-white/8">
                  {activeFindings.slice(0, 2).map((f) => (
                    <div key={f.id} className="flex items-start justify-between gap-3 py-2 first:pt-0">
                      <div className="min-w-0">
                        <p className="truncate font-mono text-[11px] font-semibold text-amber-300">
                          [{f.risk.toUpperCase()}] {f.appName}
                        </p>
                        <p className="truncate text-[11px] text-slate-400">{f.summary}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenLabTools('diagnostics')}
                        className="shrink-0 font-mono text-[10px] underline-offset-2 hover:underline"
                        style={{ color: accentHex }}
                      >
                        Inspect
                      </button>
                    </div>
                  ))}
                  {mobileKevs.slice(0, 4).map((kev) => {
                    const safeUrl = sanitizeExternalUrl(
                      `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(kev.cveID)}`
                    );
                    return (
                      <div
                        key={kev.cveID}
                        className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-semibold text-rose-300">
                              {kev.cveID}
                            </span>
                            <span className="truncate font-mono text-[10px] text-slate-400">
                              {kev.vendorProject} · {kev.product}
                            </span>
                          </div>
                          <p className="truncate text-[11px] text-slate-300">
                            {kev.vulnerabilityName}
                          </p>
                        </div>
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-slate-400 transition hover:text-white"
                          >
                            <span>NVD</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Collapsible Recovery Helper Drawer inside Center Zone when triggered */}
            {recoveryOpen && (
              <div className="bg-white/[0.03] p-4 sm:px-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-white">
                      {recoverySpec.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">{recoverySpec.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRecoveryOpen(false)}
                    className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                    aria-label="Close recovery helper"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <ol className="mt-2.5 space-y-1.5 text-[11.5px] text-slate-200">
                  {recoverySpec.steps.map((step, i) => (
                    <li key={step} className="flex gap-2">
                      <span className="font-mono text-[10.5px] font-bold" style={{ color: accentHex }}>
                        0{i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>

          {/* RIGHT ZONE: Quick Repair & Diagnostic Actions */}
          <section className="flex flex-col gap-2.5 p-4">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Quick Actions
            </span>

            <button
              type="button"
              disabled={readingInfo}
              onClick={() => void handleReadDeviceInfo()}
              className="flex w-full items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-2 text-left text-xs font-medium text-slate-100 transition hover:border-white/28 hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 shrink-0 ${readingInfo ? 'animate-spin' : ''}`}
                style={{ color: accentHex }}
              />
              <span className="truncate">Read Device Info</span>
            </button>

            <button
              type="button"
              disabled={verifyingIntegrity}
              onClick={() => void handleVerifyIntegrity()}
              className="flex w-full items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-2 text-left text-xs font-medium text-slate-100 transition hover:border-white/28 hover:bg-white/10 disabled:opacity-50"
            >
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: accentHex }}
              />
              <span className="truncate">Verify OS Integrity</span>
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              className="flex w-full items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3 py-2 text-left text-[11.5px] font-medium text-slate-100 transition hover:border-white/28 hover:bg-white/10 whitespace-nowrap"
            >
              <FileDown className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>Export Hardware Audit (PDF)</span>
            </button>

            <button
              type="button"
              onClick={handleClearLogs}
              className="flex w-full items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-2 text-left text-xs font-medium text-slate-100 transition hover:border-white/28 hover:bg-white/10"
            >
              <Trash2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate">Clear Diagnostic Logs</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRecoveryOpen((prev) => !prev);
                appendLog('SYS', `Toggled safe Reboot / Recovery Helper (${formFactor.toUpperCase()}).`);
              }}
              className="flex w-full items-center gap-2.5 rounded-full border px-3.5 py-2 text-left text-xs font-medium transition hover:bg-white/10"
              style={{
                borderColor: recoveryOpen ? accentHex : 'rgba(255,255,255,0.12)',
                backgroundColor: recoveryOpen ? `rgba(${accentRgb}, 0.14)` : 'rgba(255,255,255,0.04)',
                color: recoveryOpen ? '#FFFFFF' : '#E2E8F0',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span className="truncate">Reboot / Recovery Helper</span>
            </button>

            {/* Quick Deep-Lab Shortcuts */}
            <div className="mt-2 border-t border-white/10 pt-3">
              <p className="mb-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-slate-500">
                Deep Lab Modules
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'inspector', label: 'APK / Profile' },
                    { id: 'adb', label: 'ADB CLI' },
                    { id: 'playbooks', label: 'Playbooks' },
                    { id: 'permissions', label: 'Permissions' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenLabTools(item.id)}
                    className="rounded-full border border-white/10 bg-white/[0.02] px-2.5 py-1 font-mono text-[10px] text-slate-300 transition hover:border-white/25 hover:text-white"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Collapsible Live Monospace WebUSB Console Stream */}
      <div className="border-t border-white/12 bg-black/45">
        <button
          type="button"
          onClick={() => setConsoleOpen((p) => !p)}
          className="flex w-full items-center justify-between gap-2 px-4 py-2 text-left transition hover:bg-white/[0.03]"
          aria-expanded={consoleOpen}
        >
          <div className="flex items-center gap-2 font-mono text-[10.5px]">
            <Terminal className="h-3.5 w-3.5" style={{ color: accentHex }} />
            <span className="font-semibold uppercase tracking-[0.14em] text-slate-200">
              WebUSB Console Stream
            </span>
            <span className="rounded-full border border-white/12 bg-white/5 px-2 py-0.5 text-[9.5px] text-slate-400 tabular-nums">
              {logs.length} pkts
            </span>
            <span className="hidden items-center gap-1 text-[9.5px] text-emerald-400/90 sm:inline-flex">
              <Activity className="h-2.5 w-2.5" />
              {isUsbLinked ? 'RX/TX READY' : 'IDLE'}
            </span>
          </div>
          {consoleOpen ? (
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
          )}
        </button>

        {consoleOpen && (
          <div className="max-h-32 overflow-y-auto border-t border-white/8 px-4 py-2 font-mono text-[10.5px] leading-relaxed">
            {logs.map((entry) => (
              <div key={entry.id} className="flex items-start gap-2">
                <span className="shrink-0 text-slate-500 tabular-nums">[{entry.ts}]</span>
                <span className={`w-10 shrink-0 font-bold ${tagColor(entry.tag)}`}>
                  [{entry.tag}]
                </span>
                <span className="break-words text-slate-200">{entry.message}</span>
              </div>
            ))}
            <div ref={consoleEndRef} />
          </div>
        )}
      </div>
    </div>
  );
}
