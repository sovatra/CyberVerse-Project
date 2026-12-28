import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Cable,
  Check,
  CheckCircle2,
  Clipboard,
  HardDrive,
  Info,
  Plus,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Terminal,
  Trash2,
  Usb,
} from 'lucide-react';
import {
  checkFeaturePolicyAllowed,
  classifyPermissionError,
  requestRealSerialPort,
  requestRealUsbDevice,
} from '../lib/devicePermissions';
import type { MobileDeviceProfile, MobileOsFamily } from '../lib/mobileEngine';
import {
  analyzeUsbDeviceIssues,
  classifyUsbVidPid,
  HOST_USB_DIAGNOSTIC_COMMANDS,
  type ConnectedDeviceMode,
  type RealConnectedDevice,
  type UsbDiagnosticIssue,
  type UsbHostProbeTools,
  type UsbScanApiResponse,
} from '../lib/usbDeviceBridge';
import type { Language } from '../lib/types';

interface UsbDeviceDiagnosticsPanelProps {
  lang: Language;
  onAddConnectedDevice?: (device: MobileDeviceProfile) => void;
}

function modeBadgeStyle(mode: ConnectedDeviceMode): string {
  if (mode === 'dfu' || mode === 'recovery' || mode === 'edl' || mode === 'brom') {
    return 'text-red-400';
  }
  if (mode === 'unauthorized' || mode === 'fastboot' || mode === 'download' || mode === 'offline') {
    return 'text-amber-400';
  }
  if (mode === 'adb' || mode === 'normal' || mode === 'serial') {
    return 'text-emerald-400';
  }
  return 'text-slate-400';
}

function modeLabel(mode: ConnectedDeviceMode, isKm: boolean): string {
  switch (mode) {
    case 'normal':
      return isKm ? 'ដំណើរការធម្មតា' : 'Normal Mode';
    case 'adb':
      return 'ADB Connected';
    case 'unauthorized':
      return isKm ? 'មិនទាន់អនុញ្ញាត RSA' : 'Unauthorized (Tap Allow)';
    case 'offline':
      return 'Offline';
    case 'recovery':
      return 'Recovery Mode';
    case 'dfu':
      return 'DFU Mode';
    case 'fastboot':
      return 'Fastboot Mode';
    case 'download':
      return 'Download / Odin Mode';
    case 'edl':
      return 'EDL 9008 Mode';
    case 'brom':
      return 'MediaTek BROM';
    case 'serial':
      return 'USB Serial / UART';
    default:
      return isKm ? 'មិនទាន់ស្គាល់' : 'Unknown';
  }
}

export function UsbDeviceDiagnosticsPanel({
  lang,
  onAddConnectedDevice,
}: UsbDeviceDiagnosticsPanelProps) {
  const isKm = lang === 'km';
  const [webDevices, setWebDevices] = useState<RealConnectedDevice[]>([]);
  const [hostDevices, setHostDevices] = useState<RealConnectedDevice[]>([]);
  const [toolsAvailable, setToolsAvailable] = useState<UsbHostProbeTools | null>(null);
  const [hostNotes, setHostNotes] = useState<string[]>([]);
  const [hostCheckedAt, setHostCheckedAt] = useState<string | null>(null);
  const [localOnlyBlocked, setLocalOnlyBlocked] = useState(false);
  const [scanningHost, setScanningHost] = useState(false);
  const [connectingUsb, setConnectingUsb] = useState(false);
  const [connectingSerial, setConnectingSerial] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ kind: 'ok' | 'warn' | 'err'; text: string } | null>(null);
  const [cmdOs, setCmdOs] = useState<'linux' | 'macos' | 'windows'>('linux');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const webUsbSupported =
    typeof navigator !== 'undefined' &&
    Boolean((navigator as unknown as { usb?: { requestDevice?: unknown } }).usb?.requestDevice);
  const webSerialSupported =
    typeof navigator !== 'undefined' &&
    Boolean((navigator as unknown as { serial?: { requestPort?: unknown } }).serial?.requestPort);
  const usbPolicyBlocked = webUsbSupported && checkFeaturePolicyAllowed('usb') === false;
  const serialPolicyBlocked = webSerialSupported && checkFeaturePolicyAllowed('serial') === false;
  const isEmbeddedFrame = (() => {
    try {
      return typeof window !== 'undefined' && window.self !== window.top;
    } catch {
      return true;
    }
  })();

  // Auto-detect user OS tab for copyable host commands
  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes('win')) setCmdOs('windows');
    else if (ua.includes('mac')) setCmdOs('macos');
    else setCmdOs('linux');
  }, []);

  // Re-list already paired WebUSB devices & WebSerial ports and subscribe to live connect/disconnect events
  useEffect(() => {
    let active = true;
    const nav = navigator as unknown as {
      usb?: {
        getDevices?: () => Promise<
          Array<{
            vendorId: number;
            productId: number;
            productName?: string;
            manufacturerName?: string;
          }>
        >;
        addEventListener?: (type: string, cb: () => void) => void;
        removeEventListener?: (type: string, cb: () => void) => void;
      };
      serial?: {
        getPorts?: () => Promise<
          Array<{
            getInfo?: () => { usbVendorId?: number; usbProductId?: number };
          }>
        >;
        addEventListener?: (type: string, cb: () => void) => void;
        removeEventListener?: (type: string, cb: () => void) => void;
      };
    };

    const loadPaired = async () => {
      const nextList: RealConnectedDevice[] = [];
      if (nav.usb?.getDevices) {
        try {
          const paired = await nav.usb.getDevices();
          for (let idx = 0; idx < paired.length; idx += 1) {
            const d = paired[idx];
            const cls = classifyUsbVidPid(d.vendorId, d.productId, d.productName);
            const vidHex = `0x${d.vendorId.toString(16).padStart(4, '0').toUpperCase()}`;
            const pidHex = `0x${d.productId.toString(16).padStart(4, '0').toUpperCase()}`;
            nextList.push({
              id: `webusb-${vidHex}-${pidHex}-${idx}`,
              source: 'webusb',
              vendorIdHex: vidHex,
              productIdHex: pidHex,
              vendorName: d.manufacturerName || cls.vendorName,
              productName: d.productName || cls.deviceHint,
              osFamily: cls.osFamily,
              mode: cls.mode,
              isPhoneOrTablet: cls.isPhoneOrTablet,
              rawSummary: `WebUSB paired · ${vidHex}:${pidHex}`,
            });
          }
        } catch {
          // Browsers may restrict getDevices inside iframes; stay silent until user clicks.
        }
      }

      if (nav.serial?.getPorts) {
        try {
          const ports = await nav.serial.getPorts();
          for (let idx = 0; idx < ports.length; idx += 1) {
            const info = typeof ports[idx].getInfo === 'function' ? ports[idx].getInfo!() : {};
            const vidHex =
              info.usbVendorId !== undefined
                ? `0x${info.usbVendorId.toString(16).padStart(4, '0').toUpperCase()}`
                : undefined;
            const pidHex =
              info.usbProductId !== undefined
                ? `0x${info.usbProductId.toString(16).padStart(4, '0').toUpperCase()}`
                : undefined;
            const cls = classifyUsbVidPid(info.usbVendorId, info.usbProductId, 'Serial Port');
            nextList.push({
              id: `webserial-${vidHex || 'port'}-${pidHex || idx}-${idx}`,
              source: 'webserial',
              vendorIdHex: vidHex,
              productIdHex: pidHex,
              vendorName: cls.vendorName,
              productName: vidHex ? `USB Serial (${vidHex}${pidHex ? `:${pidHex}` : ''})` : 'Authorized Serial Port',
              osFamily: 'serial',
              mode: 'serial',
              isPhoneOrTablet: false,
              rawSummary: `Web Serial paired${vidHex ? ` · ${vidHex}${pidHex ? `:${pidHex}` : ''}` : ''}`,
            });
          }
        } catch {
          // Ignore blocked contexts.
        }
      }

      if (active) {
        setWebDevices(nextList);
      }
    };

    const handleDeviceChange = () => {
      void loadPaired();
    };

    void loadPaired();
    nav.usb?.addEventListener?.('connect', handleDeviceChange);
    nav.usb?.addEventListener?.('disconnect', handleDeviceChange);
    nav.serial?.addEventListener?.('connect', handleDeviceChange);
    nav.serial?.addEventListener?.('disconnect', handleDeviceChange);

    return () => {
      active = false;
      nav.usb?.removeEventListener?.('connect', handleDeviceChange);
      nav.usb?.removeEventListener?.('disconnect', handleDeviceChange);
      nav.serial?.removeEventListener?.('connect', handleDeviceChange);
      nav.serial?.removeEventListener?.('disconnect', handleDeviceChange);
    };
  }, []);

  const handleConnectWebUsb = async () => {
    setStatusMessage(null);
    if (!webUsbSupported) {
      setStatusMessage({
        kind: 'warn',
        text: isKm
          ? 'Browser នេះមិនគាំទ្រ WebUSB ទេ — សូមប្រើ Chrome/Edge/Brave ឬប្រើពាក្យបញ្ជា Host USB ខាងក្រោម។'
          : 'WebUSB is unavailable in this browser. Use Chrome, Edge, or Brave—or run the local USB command below.',
      });
      return;
    }
    setConnectingUsb(true);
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
        rawSummary: `WebUSB live · ${approved.vendorIdHex}:${approved.productIdHex} (${cls.deviceHint})`,
      };
      setWebDevices((prev) => {
        const exists = prev.some(
          (p) => p.vendorIdHex === nextDev.vendorIdHex && p.productIdHex === nextDev.productIdHex
        );
        return exists ? prev : [nextDev, ...prev];
      });
      setStatusMessage({
        kind: 'ok',
        text: isKm
          ? `បានភ្ជាប់ ${nextDev.productName} (${nextDev.vendorIdHex}:${nextDev.productIdHex}) ដោយជោគជ័យ។`
          : `Connected ${nextDev.productName} (${nextDev.vendorIdHex}:${nextDev.productIdHex}).`,
      });
    } catch (err) {
      const info = classifyPermissionError(err);
      setStatusMessage({
        kind: info.kind === 'cancelled' ? 'warn' : 'err',
        text: isKm ? info.messageKm : info.messageEn,
      });
    } finally {
      setConnectingUsb(false);
    }
  };

  const handleConnectSerial = async () => {
    setStatusMessage(null);
    if (!webSerialSupported) {
      setStatusMessage({
        kind: 'warn',
        text: isKm
          ? 'Browser នេះមិនគាំទ្រ Web Serial ទេ (ត្រូវការ Chrome / Edge លើកុំព្យូទ័រ)។'
          : 'Web Serial is unavailable in this browser (requires desktop Chrome or Edge).',
      });
      return;
    }
    setConnectingSerial(true);
    try {
      const port = await requestRealSerialPort();
      const nextDev: RealConnectedDevice = {
        id: `serial-${Date.now().toString(36)}`,
        source: 'webserial',
        vendorName: 'Serial / UART Interface',
        productName: port.label,
        osFamily: 'serial',
        mode: 'serial',
        isPhoneOrTablet: false,
        rawSummary: `Web Serial authorized · ${port.label}`,
      };
      setWebDevices((prev) => [nextDev, ...prev]);
      setStatusMessage({
        kind: 'ok',
        text: isKm ? `បានភ្ជាប់ ${port.label}។` : `Authorized ${port.label}.`,
      });
    } catch (err) {
      const info = classifyPermissionError(err);
      setStatusMessage({
        kind: info.kind === 'cancelled' ? 'warn' : 'err',
        text: isKm ? info.messageKm : info.messageEn,
      });
    } finally {
      setConnectingSerial(false);
    }
  };

  const handleScanHostUsb = useCallback(async () => {
    setScanningHost(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/mobile/usb-scan', { cache: 'no-store' });
      const data = (await res.json()) as UsbScanApiResponse;
      if (res.status === 403 || data.localOnly) {
        setLocalOnlyBlocked(true);
        setHostDevices([]);
        setToolsAvailable(null);
        setHostNotes([]);
        return;
      }
      if (!res.ok) {
        setStatusMessage({
          kind: 'err',
          text: data.error || (isKm ? 'មិនអាចស្កេន USB ក្នុងម៉ាស៊ីនបានទេ។' : 'Host USB scan failed.'),
        });
        return;
      }
      setLocalOnlyBlocked(false);
      setToolsAvailable(data.toolsAvailable);
      setHostDevices(data.devices || []);
      setHostNotes(data.notes || []);
      setHostCheckedAt(data.checkedAt);
      setStatusMessage({
        kind: 'ok',
        text: isKm
          ? `បានស្កេន USB ក្នុងម៉ាស៊ីនរួចរាល់ — រកឃើញ ${data.devices.length} ឧបករណ៍។`
          : `Local USB scan complete — ${data.devices.length} ${data.devices.length === 1 ? 'device' : 'devices'} detected.`,
      });
    } catch {
      setStatusMessage({
        kind: 'err',
        text: isKm
          ? 'មិនអាចភ្ជាប់ទៅសេវា /api/mobile/usb-scan បានទេ។'
          : 'Could not reach local USB probe endpoint (/api/mobile/usb-scan).',
      });
    } finally {
      setScanningHost(false);
    }
  }, [isKm]);

  const allDevices = [...webDevices, ...hostDevices];
  const issues: UsbDiagnosticIssue[] = analyzeUsbDeviceIssues(allDevices, toolsAvailable);

  const handleSaveToAudit = (dev: RealConnectedDevice) => {
    if (!onAddConnectedDevice) return;
    const osFamily: MobileOsFamily =
      dev.osFamily === 'ios' ? 'ios' : dev.osFamily === 'android' ? 'android' : 'other';
    onAddConnectedDevice({
      id: `USB-${Date.now().toString(36).toUpperCase()}`,
      name: dev.productName,
      model: [dev.vendorName, dev.vendorIdHex && dev.productIdHex ? `${dev.vendorIdHex}:${dev.productIdHex}` : '']
        .filter(Boolean)
        .join(' · '),
      osFamily,
      osVersion: dev.osVersion || `${modeLabel(dev.mode, false)}`,
      latestOsVersion: isKm ? 'ត្រូវពិនិត្យតាម USB/CLI' : 'Verify via USB/OEM',
      patchLagDays: null,
      authorized: true,
      rootedOrJailbroken: false,
      developerModeEnabled: dev.mode === 'adb' || dev.mode === 'unauthorized',
      unknownProfilesCount: 0,
      batteryHealthPct: dev.batteryPct ?? null,
      batteryCycles: dev.batteryCycles ?? null,
      storageUsedGb: dev.storageUsedGb ?? null,
      storageTotalGb: dev.storageTotalGb ?? null,
      backgroundDrainScore: null,
      lastCheckedAt: new Date().toISOString(),
    });
    setStatusMessage({
      kind: 'ok',
      text: isKm
        ? `បានបញ្ចូល ${dev.productName} ទៅក្នុងបញ្ជីត្រួតពិនិត្យរួចរាល់។`
        : `Added ${dev.productName} to your device audit list (unreadable metrics stay honestly blank).`,
    });
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      setCopiedKey(null);
    }
  };

  const activeCmdSpec =
    HOST_USB_DIAGNOSTIC_COMMANDS.find((c) => c.id === cmdOs) ?? HOST_USB_DIAGNOSTIC_COMMANDS[0];

  return (
    <div className="space-y-5">
      {/* Connection Actions */}
      <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-slate-100">
              <Usb className="h-4 w-4 text-emerald-400" />
              <h3 className="font-display text-sm font-semibold">
                {isKm
                  ? 'ភ្ជាប់ទូរស័ព្ទ / iPad / ឧបករណ៍ USB ពិតប្រាកដ'
                  : 'Real USB, iPhone, iPad & Android Hardware Connection'}
              </h3>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              {isKm
                ? 'ដោតខ្សែ USB ទូរស័ព្ទ iPhone, iPad ឬ Android ទៅកុំព្យូទ័រ រួចចុចភ្ជាប់ខាងស្តាំ។ ប្រព័ន្ធនឹងស្គាល់ម៉ាក ម៉ូដ (Normal / DFU / Recovery / Fastboot / ADB) និងបញ្ហាពិតៗ ដោយមិនប្រើទិន្នន័យក្លែងក្លាយឡើយ។'
                : 'Plug an iPhone, iPad, Android phone, tablet, or USB serial cable into your computer. CyberVerse reads real USB VID/PID descriptors, identifies Normal / DFU / Recovery / Fastboot / ADB states, and probes ADB or libimobiledevice when run locally.'}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={connectingUsb}
              onClick={() => void handleConnectWebUsb()}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-50"
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>
                {connectingUsb
                  ? isKm ? 'កំពុងសួរសិទ្ធិ...' : 'Waiting...'
                  : isKm ? 'ភ្ជាប់ទូរស័ព្ទ / iPad (USB)' : 'Connect Phone / iPad (WebUSB)'}
              </span>
            </button>

            <button
              type="button"
              disabled={connectingSerial}
              onClick={() => void handleConnectSerial()}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-700 bg-[#090C12] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-50"
            >
              <Cable className="h-3.5 w-3.5" />
              <span>{isKm ? 'ភ្ជាប់ Serial / COM' : 'Serial Port'}</span>
            </button>

            <button
              type="button"
              disabled={scanningHost}
              onClick={() => void handleScanHostUsb()}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-700 bg-[#090C12] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-sky-500/50 hover:text-sky-300 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${scanningHost ? 'animate-spin' : ''}`} />
              <span>{isKm ? 'ស្កេន USB / ADB / iOS' : 'Scan Local USB / ADB'}</span>
            </button>
          </div>
        </div>

        {/* Honest Runtime Capability Line */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
          <span>
            WebUSB:{' '}
            <strong
              className={
                usbPolicyBlocked
                  ? 'text-red-400'
                  : webUsbSupported
                    ? 'text-emerald-400'
                    : 'text-amber-400'
              }
            >
              {usbPolicyBlocked
                ? isKm ? 'បិទដោយ Policy' : 'Policy Blocked'
                : webUsbSupported
                  ? isKm ? 'គាំទ្រ' : 'Ready'
                  : isKm ? 'មិនគាំទ្រ' : 'Unavailable'}
            </strong>
          </span>
          <span aria-hidden="true" className="text-slate-700">·</span>
          <span>
            Web Serial:{' '}
            <strong
              className={
                serialPolicyBlocked
                  ? 'text-red-400'
                  : webSerialSupported
                    ? 'text-emerald-400'
                    : 'text-amber-400'
              }
            >
              {serialPolicyBlocked
                ? isKm ? 'បិទដោយ Policy' : 'Policy Blocked'
                : webSerialSupported
                  ? isKm ? 'គាំទ្រ' : 'Ready'
                  : isKm ? 'មិនគាំទ្រ' : 'Unavailable'}
            </strong>
          </span>
          {isEmbeddedFrame && (
            <>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <span className="text-amber-400">
                {isKm
                  ? 'កំពុងបើកក្នុង iframe — សូមដំឡើងអែប ឬបើក Tab ថ្មីដើម្បីសួរសិទ្ធិ USB ពេញលេញ'
                  : 'Embedded frame detected — install app or open in its own tab for full USB prompts'}
              </span>
            </>
          )}
          {hostCheckedAt && (
            <>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <span className="font-mono text-[11px] text-slate-500">
                {isKm ? 'ស្កេនចុងក្រោយ៖' : 'Last probe:'} {new Date(hostCheckedAt).toLocaleTimeString()}
              </span>
            </>
          )}
        </div>

        {statusMessage && (
          <div
            role="status"
            className={`mt-3 flex items-start gap-2 rounded-md border px-3 py-2 text-xs ${
              statusMessage.kind === 'ok'
                ? 'border-emerald-800/60 bg-emerald-950/25 text-emerald-300'
                : statusMessage.kind === 'warn'
                  ? 'border-amber-800/60 bg-amber-950/25 text-amber-200'
                  : 'border-red-800/60 bg-red-950/25 text-red-200'
            }`}
          >
            {statusMessage.kind === 'ok' ? (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            ) : (
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}
      </section>

      {/* Local-Only Transparent Explanation (when running on Cloud Preview) */}
      {localOnlyBlocked && (
        <section className="rounded-lg border border-amber-800/50 bg-amber-950/15 p-4 text-xs text-slate-300">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div className="space-y-1">
              <p className="font-semibold text-amber-200">
                {isKm
                  ? 'ការស្កេន ADB / libimobiledevice ផ្ទាល់ដំណើរការតែលើកុំព្យូទ័រផ្ទាល់ (Local Desktop)'
                  : 'Deep ADB / libimobiledevice Probing Requires Running Locally on Your PC'}
              </p>
              <p className="leading-relaxed text-slate-400">
                {isKm
                  ? 'Cloud server មិនអាចមើលឃើញរន្ធ USB នៅលើកុំព្យូទ័ររបស់អ្នកបានទេ។ អ្នកអាចចុច "ភ្ជាប់ទូរស័ព្ទ / iPad (USB)" ខាងលើតាម Chrome/Edge (WebUSB) ឬ Copy ពាក្យបញ្ជាខាងក្រោមដើម្បីឆែកភ្លាមៗលើ Linux, macOS ឬ Windows។'
                  : 'A cloud-hosted server cannot access the physical USB ports on your laptop. Use "Connect Phone / iPad (WebUSB)" above in Chrome/Edge, install the local desktop app, or run the read-only host command below.'}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Detected Real Issues */}
      {issues.length > 0 && (
        <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
          <div className="flex items-center gap-2 text-slate-100">
            <ShieldAlert className="h-4 w-4 text-amber-400" />
            <h4 className="font-display text-sm font-semibold">
              {isKm ? `បញ្ហាពិតដែលបានរកឃើញ (${issues.length})` : `Live Hardware Findings (${issues.length})`}
            </h4>
          </div>
          <div className="mt-3 divide-y divide-slate-800/80">
            {issues.map((issue) => (
              <div key={issue.id} className="py-3 first:pt-1 last:pb-0">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span
                    className={
                      issue.severity === 'critical'
                        ? 'text-red-400'
                        : issue.severity === 'warning'
                          ? 'text-amber-400'
                          : 'text-sky-400'
                    }
                  >
                    {issue.severity.toUpperCase()}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="text-slate-100">{isKm ? issue.titleKm : issue.titleEn}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {isKm ? issue.detailKm : issue.detailEn}
                </p>
                <p className="mt-1 text-xs text-emerald-400">
                  {isKm ? 'ដំណោះស្រាយ៖ ' : 'Action: '}
                  {isKm ? issue.fixKm : issue.fixEn}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Connected Devices Table */}
      <section className="rounded-xl border border-slate-800 bg-[#0E131B]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-5 py-3.5">
          <h4 className="font-display text-sm font-semibold text-slate-100">
            {isKm ? `ឧបករណ៍ដែលបានភ្ជាប់ពិត (${allDevices.length})` : `Connected Hardware Devices (${allDevices.length})`}
          </h4>
          {toolsAvailable && (
            <span className="font-mono text-[11px] text-slate-500">
              adb: {toolsAvailable.adb ? 'ok' : 'missing'}
              {' · '}fastboot: {toolsAvailable.fastboot ? 'ok' : 'missing'}
              {' · '}idevice: {toolsAvailable.ideviceInfo ? 'ok' : 'missing'}
              {typeof toolsAvailable.usbmuxd === 'boolean'
                ? ` · usbmuxd: ${toolsAvailable.usbmuxd ? 'running' : 'stopped'}`
                : ''}
            </span>
          )}
        </div>

        {allDevices.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <Usb className="mx-auto h-6 w-6 text-slate-600" />
            <p className="mt-2 text-xs font-medium text-slate-300">
              {isKm ? 'មិនទាន់មានឧបករណ៍ USB ភ្ជាប់នៅឡើយទេ' : 'No hardware devices connected yet'}
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
              {isKm
                ? 'ដោតទូរស័ព្ទ iPhone, iPad ឬ Android ជាមួយខ្សែ USB ទិន្នន័យ (មិនមែនខ្សែសាកតែភ្លើង) ហើយដោះសោអេក្រង់ រួចចុច "ភ្ជាប់ទូរស័ព្ទ / iPad (USB)" ។'
                : 'Plug in an iPhone, iPad, or Android device with a data-capable USB cable, unlock the screen (tap Trust / Allow), then click Connect Phone / iPad.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/75">
            {allDevices.map((dev) => (
              <div
                key={dev.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-slate-400">{dev.source.toUpperCase()}</span>
                    <span aria-hidden="true" className="text-slate-700">·</span>
                    <span className={`font-semibold ${modeBadgeStyle(dev.mode)}`}>
                      {modeLabel(dev.mode, isKm)}
                    </span>
                    {dev.vendorIdHex && dev.productIdHex && (
                      <>
                        <span aria-hidden="true" className="text-slate-700">·</span>
                        <span className="font-mono text-slate-500">
                          {dev.vendorIdHex}:{dev.productIdHex}
                        </span>
                      </>
                    )}
                  </div>

                  <p className="font-display text-sm font-semibold text-slate-100">
                    {dev.productName}
                    {dev.osVersion ? (
                      <span className="ml-2 font-mono text-xs font-normal text-sky-400">
                        {dev.osVersion}
                      </span>
                    ) : null}
                  </p>
                  <p className="text-xs text-slate-400">
                    {dev.vendorName}
                    {dev.serialMasked ? ` · S/N ${dev.serialMasked}` : ''}
                    {` · ${dev.rawSummary}`}
                  </p>

                  {(dev.batteryPct != null || dev.storageTotalGb != null || dev.temperatureC != null) && (
                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-300">
                      {dev.batteryPct != null && (
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <BatteryCharging className="h-3.5 w-3.5 text-emerald-400" />
                          {dev.batteryPct}%
                          {dev.batteryCycles != null ? ` (${dev.batteryCycles} cycles)` : ''}
                          {dev.temperatureC != null ? ` · ${dev.temperatureC}°C` : ''}
                        </span>
                      )}
                      {dev.storageTotalGb != null && dev.storageUsedGb != null && (
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <HardDrive className="h-3.5 w-3.5 text-sky-400" />
                          {dev.storageUsedGb} / {dev.storageTotalGb} GB
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {onAddConnectedDevice && dev.isPhoneOrTablet && (
                    <button
                      type="button"
                      onClick={() => handleSaveToAudit(dev)}
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{isKm ? 'បញ្ចូលក្នុងបញ្ជី' : 'Track Device'}</span>
                    </button>
                  )}
                  {dev.source === 'webusb' || dev.source === 'webserial' ? (
                    <button
                      type="button"
                      onClick={() => setWebDevices((prev) => prev.filter((item) => item.id !== dev.id))}
                      aria-label={isKm ? 'លុបចេញពីបញ្ជី' : 'Remove from list'}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-800 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}

        {hostNotes.length > 0 && (
          <div className="border-t border-slate-800/80 px-5 py-3 text-xs text-slate-500">
            {hostNotes.join(' · ')}
          </div>
        )}
      </section>

      {/* One-Line Real Host Diagnostic Commands (Works on Any PC) */}
      <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-slate-100">
              <Terminal className="h-4 w-4 text-sky-400" />
              <h4 className="font-display text-sm font-semibold">
                {isKm
                  ? 'ពាក្យបញ្ជាស្កេន USB / iPhone / iPad / Android ផ្ទាល់លើកុំព្យូទ័រ'
                  : 'Direct PC USB, iOS & Android Read-Only Scan Commands'}
              </h4>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {isKm
                ? 'Copy រត់លើ Terminal/PowerShell របស់អ្នក ដើម្បីអានបញ្ជី USB ពិតប្រាកដ ស្ថានភាព ADB និង iPhone/iPad UDID។'
                : 'Run read-only in your own Terminal or PowerShell to inspect real attached USB hardware, ADB state, and trusted Apple devices.'}
            </p>
          </div>
          <div className="inline-flex shrink-0 rounded-md border border-slate-800 bg-[#090C12] p-0.5">
            {HOST_USB_DIAGNOSTIC_COMMANDS.map((spec) => (
              <button
                key={spec.id}
                type="button"
                onClick={() => setCmdOs(spec.id)}
                className={`whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  cmdOs === spec.id ? 'bg-slate-800 text-slate-50' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {spec.id === 'linux' ? 'Linux' : spec.id === 'macos' ? 'macOS' : 'Windows'}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div className="rounded-md border border-slate-800 bg-[#090C12] p-3">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-400">
                {isKm ? '១. ដំឡើងឧបករណ៍អាន iPhone/Android (ម្តងប៉ុណ្ណោះ)' : '1. Install ADB & libimobiledevice (one-time)'}
              </span>
              <button
                type="button"
                onClick={() => void handleCopy(`inst-${activeCmdSpec.id}`, activeCmdSpec.installToolsCmd)}
                className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-800"
              >
                {copiedKey === `inst-${activeCmdSpec.id}` ? <Check className="h-3 w-3 text-emerald-400" /> : <Clipboard className="h-3 w-3" />}
                <span>{copiedKey === `inst-${activeCmdSpec.id}` ? (isKm ? 'បានចម្លង' : 'Copied') : isKm ? 'ចម្លង' : 'Copy'}</span>
              </button>
            </div>
            <pre className="overflow-x-auto font-mono text-[11px] text-emerald-300">
              <code>{activeCmdSpec.installToolsCmd}</code>
            </pre>
          </div>

          <div className="rounded-md border border-slate-800 bg-[#090C12] p-3">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-400">
                {isKm ? '២. ស្កេនឧបករណ៍ USB / Android / iPhone / iPad ទាំងអស់' : '2. Scan all connected USB, Android & Apple devices (read-only)'}
              </span>
              <button
                type="button"
                onClick={() => void handleCopy(`scan-${activeCmdSpec.id}`, activeCmdSpec.scanAllCmd)}
                className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-800"
              >
                {copiedKey === `scan-${activeCmdSpec.id}` ? <Check className="h-3 w-3 text-emerald-400" /> : <Clipboard className="h-3 w-3" />}
                <span>{copiedKey === `scan-${activeCmdSpec.id}` ? (isKm ? 'បានចម្លង' : 'Copied') : isKm ? 'ចម្លង' : 'Copy'}</span>
              </button>
            </div>
            <pre className="overflow-x-auto font-mono text-[11px] text-sky-300">
              <code>{activeCmdSpec.scanAllCmd}</code>
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
