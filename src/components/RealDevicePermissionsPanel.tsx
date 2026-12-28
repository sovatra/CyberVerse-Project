import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Cable,
  Check,
  CheckCircle2,
  Clipboard,
  FolderOpen,
  Lock,
  RefreshCw,
  ShieldCheck,
  Usb,
  XCircle,
} from 'lucide-react';
import {
  classifyPermissionError,
  evaluateSecurityReadiness,
  FIREWALL_GUIDES,
  probeSameOriginHttps,
  queryBrowserPermissionStates,
  requestRealClipboardRead,
  requestRealDirectoryAccess,
  requestRealNotifications,
  requestRealSerialPort,
  requestRealUsbDevice,
  type ApprovedDirectoryInfo,
  type ApprovedUsbInfo,
  type DevicePermissionId,
  type PermissionStateLabel,
} from '../lib/devicePermissions';
import type { Language } from '../lib/types';

interface RealDevicePermissionsPanelProps {
  lang: Language;
  context?: 'endpoint' | 'mobile';
}

export function RealDevicePermissionsPanel({
  lang,
  context = 'endpoint',
}: RealDevicePermissionsPanelProps) {
  const km = lang === 'km';
  const fileFallbackRef = useRef<HTMLInputElement | null>(null);

  const [checking, setChecking] = useState(false);
  const [httpsReachable, setHttpsReachable] = useState<boolean | null>(null);
  const [httpsLatencyMs, setHttpsLatencyMs] = useState<number | null>(null);
  const [permStates, setPermStates] = useState<Record<DevicePermissionId, PermissionStateLabel>>({
    directory: 'prompt',
    usb: 'unsupported',
    serial: 'unsupported',
    clipboard: 'prompt',
    notifications: 'prompt',
  });

  const [approvedDir, setApprovedDir] = useState<ApprovedDirectoryInfo | null>(null);
  const [approvedUsb, setApprovedUsb] = useState<ApprovedUsbInfo | null>(null);
  const [approvedSerial, setApprovedSerial] = useState<string | null>(null);
  const [pairedUsbCount, setPairedUsbCount] = useState(0);
  const [pairedSerialCount, setPairedSerialCount] = useState(0);
  const [clipboardCharCount, setClipboardCharCount] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    id: DevicePermissionId;
    tone: 'ok' | 'warn' | 'err';
    text: string;
  } | null>(null);

  const [fwTab, setFwTab] = useState<'windows' | 'linux' | 'macos'>(() => {
    if (typeof navigator === 'undefined') return 'windows';
    const ua = navigator.userAgent.toLowerCase();
    if (/mac os x|macintosh/.test(ua)) return 'macos';
    if (/linux/.test(ua)) return 'linux';
    return 'windows';
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const runReadinessChecks = useCallback(async () => {
    setChecking(true);
    try {
      const nav = navigator as unknown as {
        usb?: { getDevices?: () => Promise<unknown[]> };
        serial?: { getPorts?: () => Promise<unknown[]> };
      };
      const [probe, states, usbList, serialList] = await Promise.all([
        probeSameOriginHttps(),
        queryBrowserPermissionStates(),
        nav.usb?.getDevices ? nav.usb.getDevices().catch(() => []) : Promise.resolve([]),
        nav.serial?.getPorts ? nav.serial.getPorts().catch(() => []) : Promise.resolve([]),
      ]);
      setHttpsReachable(probe.reachable);
      setHttpsLatencyMs(probe.latencyMs);
      setPairedUsbCount(Array.isArray(usbList) ? usbList.length : 0);
      setPairedSerialCount(Array.isArray(serialList) ? serialList.length : 0);
      setPermStates((prev) => ({
        ...states,
        // Preserve granted state from explicit session approvals where Permissions API lacks tracking
        directory: prev.directory === 'granted' ? 'granted' : states.directory,
        usb: prev.usb === 'granted' ? 'granted' : states.usb,
        serial: prev.serial === 'granted' ? 'granted' : states.serial,
      }));
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void runReadinessChecks();
  }, [runReadinessChecks]);

  const readiness = useMemo(() => {
    const isSecureContext = typeof window !== 'undefined' ? window.isSecureContext : true;
    const isTopLevelWindow =
      typeof window !== 'undefined'
        ? (() => {
            try {
              return window.self === window.top;
            } catch {
              return false;
            }
          })()
        : true;
    const hasWebCrypto =
      typeof window !== 'undefined' && Boolean(window.crypto && window.crypto.subtle);
    const hasServiceWorker =
      typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const protocol = typeof window !== 'undefined' ? window.location.protocol : 'https:';

    return evaluateSecurityReadiness({
      isSecureContext,
      isTopLevelWindow,
      hasWebCrypto,
      hasServiceWorker,
      isOnline,
      httpsReachable,
      httpsLatencyMs,
      protocol,
    });
  }, [httpsReachable, httpsLatencyMs]);

  const handleRequestDirectory = async () => {
    if (permStates.directory === 'unsupported') {
      fileFallbackRef.current?.click();
      return;
    }
    try {
      const info = await requestRealDirectoryAccess();
      setApprovedDir(info);
      setPermStates((prev) => ({ ...prev, directory: 'granted' }));
      setFeedback({
        id: 'directory',
        tone: 'ok',
        text: km
          ? `បានអនុញ្ញាតអាន Folder "${info.name}" (${info.entryCount} ធាតុ) ក្នុងម៉ាស៊ីន។`
          : `Read-only access granted to "${info.name}" (${info.entryCount} items scanned locally).`,
      });
    } catch (err) {
      const info = classifyPermissionError(err);
      if (info.kind === 'denied') {
        setPermStates((prev) => ({ ...prev, directory: 'denied' }));
      }
      setFeedback({
        id: 'directory',
        tone: info.kind === 'cancelled' ? 'warn' : 'err',
        text: km ? info.messageKm : info.messageEn,
      });
    }
  };

  const handleFileFallbackChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const sampleNames = Array.from(files)
      .slice(0, 5)
      .map((f) => f.name);
    setApprovedDir({
      name: km ? 'ឯកសារដែលបានជ្រើសរើស' : 'Selected Local Files',
      entryCount: files.length,
      sampleNames,
      mode: 'file-fallback',
    });
    setPermStates((prev) => ({ ...prev, directory: 'granted' }));
    setFeedback({
      id: 'directory',
      tone: 'ok',
      text: km
        ? `បានជ្រើស ${files.length} ឯកសារសម្រាប់ពិនិត្យក្នុងម៉ាស៊ីន។`
        : `Selected ${files.length} local file(s) for zero-upload inspection.`,
    });
    e.target.value = '';
  };

  const handleRequestUsb = async () => {
    try {
      const dev = await requestRealUsbDevice();
      setApprovedUsb(dev);
      setPermStates((prev) => ({ ...prev, usb: 'granted' }));
      setFeedback({
        id: 'usb',
        tone: 'ok',
        text: km
          ? `បានភ្ជាប់ USB "${dev.productName}" (${dev.vendorIdHex}:${dev.productIdHex})។`
          : `USB device authorized: ${dev.productName} (${dev.vendorIdHex}:${dev.productIdHex}).`,
      });
    } catch (err) {
      const info = classifyPermissionError(err);
      if (info.kind === 'denied') {
        setPermStates((prev) => ({ ...prev, usb: 'denied' }));
      }
      setFeedback({
        id: 'usb',
        tone: info.kind === 'cancelled' ? 'warn' : 'err',
        text: km ? info.messageKm : info.messageEn,
      });
    }
  };

  const handleRequestSerial = async () => {
    try {
      const port = await requestRealSerialPort();
      setApprovedSerial(port.label);
      setPermStates((prev) => ({ ...prev, serial: 'granted' }));
      setFeedback({
        id: 'serial',
        tone: 'ok',
        text: km
          ? `បានអនុញ្ញាត Serial Port: ${port.label}។`
          : `Serial diagnostic port authorized: ${port.label}.`,
      });
    } catch (err) {
      const info = classifyPermissionError(err);
      if (info.kind === 'denied') {
        setPermStates((prev) => ({ ...prev, serial: 'denied' }));
      }
      setFeedback({
        id: 'serial',
        tone: info.kind === 'cancelled' ? 'warn' : 'err',
        text: km ? info.messageKm : info.messageEn,
      });
    }
  };

  const handleRequestClipboard = async () => {
    try {
      const res = await requestRealClipboardRead();
      setClipboardCharCount(res.charCount);
      setPermStates((prev) => ({ ...prev, clipboard: 'granted' }));
      setFeedback({
        id: 'clipboard',
        tone: 'ok',
        text: km
          ? `បានអនុញ្ញាតអាន Clipboard (${res.charCount} តួអក្សរ — មិនរក្សាទុកឬផ្ញើឡើង Server ទេ)។`
          : `Clipboard read approved (${res.charCount} characters detected; content not stored or uploaded).`,
      });
    } catch (err) {
      const info = classifyPermissionError(err);
      if (info.kind === 'denied') {
        setPermStates((prev) => ({ ...prev, clipboard: 'denied' }));
      }
      setFeedback({
        id: 'clipboard',
        tone: info.kind === 'cancelled' ? 'warn' : 'err',
        text: km ? info.messageKm : info.messageEn,
      });
    }
  };

  const handleRequestNotifications = async () => {
    try {
      const next = await requestRealNotifications();
      setPermStates((prev) => ({ ...prev, notifications: next }));
      setFeedback({
        id: 'notifications',
        tone: next === 'granted' ? 'ok' : next === 'denied' ? 'err' : 'warn',
        text:
          next === 'granted'
            ? km
              ? 'បានបើកការជូនដំណឹងសុវត្ថិភាពលើឧបករណ៍នេះ។'
              : 'Security alert notifications are enabled.'
            : km
              ? 'ការជូនដំណឹងមិនត្រូវបានអនុញ្ញាតទេ — អាចបើកវិញតាម Browser Site Settings។'
              : 'Notifications were not enabled. You can allow them anytime in browser site settings.',
      });
    } catch (err) {
      const info = classifyPermissionError(err);
      setFeedback({
        id: 'notifications',
        tone: 'err',
        text: km ? info.messageKm : info.messageEn,
      });
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      setCopiedId(null);
    }
  };

  const stateLabel = (state: PermissionStateLabel) => {
    if (state === 'granted') return km ? 'បានអនុញ្ញាត' : 'Granted';
    if (state === 'denied') return km ? 'ត្រូវបានបដិសេធ' : 'Blocked';
    if (state === 'unsupported') return km ? 'ប្រើ Fallback' : 'Unavailable';
    return km ? 'សួរពេលប្រើ' : 'Ask on use';
  };

  const stateClass = (state: PermissionStateLabel) => {
    if (state === 'granted') return 'text-emerald-400';
    if (state === 'denied') return 'text-red-400';
    if (state === 'unsupported') return 'text-slate-400';
    return 'text-sky-400';
  };

  const activeGuide = FIREWALL_GUIDES.find((g) => g.id === fwTab) ?? FIREWALL_GUIDES[0];

  const permissionCards: Array<{
    id: DevicePermissionId;
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
    actionLabel: string;
    detail?: string | null;
    onRequest: () => void;
    allowWhenUnsupported?: boolean;
  }> = [
    {
      id: 'directory',
      title: km ? 'អាន Folder / ឯកសារក្នុងម៉ាស៊ីន' : 'Local Folder / File Access (Read-Only)',
      desc: km
        ? 'ស្នើសុំសិទ្ធិអាន Folder ផ្ទាល់ពី Browser ដើម្បីពិនិត្យឯកសារដោយមិនផ្ញើឡើង Server។'
        : 'Requests read-only access via the browser picker so local files are inspected zero-upload.',
      icon: FolderOpen,
      actionLabel:
        permStates.directory === 'unsupported'
          ? km
            ? 'ជ្រើសឯកសារ'
            : 'Choose Local Files'
          : km
            ? 'ស្នើសុំសិទ្ធិ Folder'
            : 'Request Folder Access',
      detail: approvedDir
        ? `${approvedDir.name} · ${approvedDir.entryCount} ${km ? 'ធាតុ' : 'items'}${
            approvedDir.sampleNames.length > 0 ? ` (${approvedDir.sampleNames.slice(0, 3).join(', ')})` : ''
          }`
        : null,
      onRequest: () => void handleRequestDirectory(),
      allowWhenUnsupported: true,
    },
    {
      id: 'usb',
      title:
        context === 'mobile'
          ? km
            ? 'ភ្ជាប់ទូរស័ព្ទ / Tablet តាម WebUSB'
            : 'Connected Phone / Tablet (WebUSB)'
          : km
            ? 'ឧបករណ៍ USB ផ្ទាល់ (WebUSB)'
            : 'USB Hardware Access (WebUSB)',
      desc: km
        ? 'សុំការយល់ព្រមពីអ្នកប្រើដើម្បីមើល Vendor/Product ID របស់ទូរស័ព្ទ ឬឧបករណ៍ USB (Chrome / Edge)។'
        : 'Pairs a user-selected USB device (Android, tablet, or security key) to verify hardware identity.',
      icon: Usb,
      actionLabel: km ? 'ស្នើសុំភ្ជាប់ USB' : 'Request USB Access',
      detail: approvedUsb
        ? `${approvedUsb.productName} · ${approvedUsb.vendorIdHex}:${approvedUsb.productIdHex} (${approvedUsb.manufacturerName})`
        : pairedUsbCount > 0
          ? km
            ? `បានចងចាំឧបករណ៍ USB ចំនួន ${pairedUsbCount}`
            : `${pairedUsbCount} paired USB ${pairedUsbCount === 1 ? 'device' : 'devices'} remembered`
          : null,
      onRequest: () => void handleRequestUsb(),
    },
    {
      id: 'serial',
      title: km ? 'ច្រកវិនិច្ឆ័យ Serial / COM' : 'Serial Diagnostic Port (Web Serial)',
      desc: km
        ? 'អនុញ្ញាតការចូលប្រើច្រក Serial សម្រាប់ពិនិត្យ Router ឬឧបករណ៍ជួសជុល។'
        : 'Explicit user permission for COM / tty diagnostic consoles on routers or service gear.',
      icon: Cable,
      actionLabel: km ? 'ស្នើសុំ Serial Port' : 'Request Serial Port',
      detail: approvedSerial
        ? approvedSerial
        : pairedSerialCount > 0
          ? km
            ? `បានចងចាំ Serial Port ចំនួន ${pairedSerialCount}`
            : `${pairedSerialCount} authorized serial ${pairedSerialCount === 1 ? 'port' : 'ports'} remembered`
          : null,
      onRequest: () => void handleRequestSerial(),
    },
    {
      id: 'clipboard',
      title: km ? 'អាន Clipboard (សិទ្ធិជម្រើស)' : 'Clipboard Read (Optional)',
      desc: km
        ? 'ប្រើសម្រាប់បិទភ្ជាប់លទ្ធផល Wi-Fi (netsh/nmcli) ឬ URL សង្ស័យដោយចុចតែម្តង។'
        : 'Optional permission for one-click paste of diagnostic logs or suspicious URLs without storing text.',
      icon: Clipboard,
      actionLabel: km ? 'ស្នើសុំអាន Clipboard' : 'Request Clipboard Access',
      detail:
        clipboardCharCount !== null
          ? km
            ? `បានផ្ទៀងផ្ទាត់ (${clipboardCharCount} តួអក្សរ)`
            : `Verified (${clipboardCharCount} chars read locally)`
          : null,
      onRequest: () => void handleRequestClipboard(),
    },
    {
      id: 'notifications',
      title: km ? 'ការជូនដំណឹងសុវត្ថិភាព' : 'Security Alert Notifications',
      desc: km
        ? 'អនុញ្ញាតការជូនដំណឹងលើប្រព័ន្ធពេលរកឃើញការគំរាមកំហែងកម្រិតខ្ពស់។'
        : 'Standard OS notification permission for high-priority security alerts.',
      icon: Bell,
      actionLabel:
        permStates.notifications === 'granted'
          ? km
            ? 'បានបើករួច'
            : 'Enabled'
          : km
            ? 'បើកការជូនដំណឹង'
            : 'Request Notifications',
      onRequest: () => void handleRequestNotifications(),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Hidden safe file fallback input for browsers without showDirectoryPicker */}
      <input
        ref={fileFallbackRef}
        type="file"
        multiple
        onChange={handleFileFallbackChange}
        className="hidden"
        aria-hidden="true"
      />

      {/* Security & Firewall Readiness Summary */}
      <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800/80 pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-sky-700/40 bg-sky-950/30">
              <ShieldCheck className="h-5 w-5 text-sky-400" />
            </div>
            <div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                {km
                  ? 'សិទ្ធិឧបករណ៍ពិត & ការពិនិត្យ Firewall / សុវត្ថិភាព'
                  : 'Real Device Access & Firewall Readiness'}
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                {km
                  ? 'ប្រើប្រាស់សិទ្ធិស្តង់ដារ Browser / OS (HTTPS TCP 443 តែប៉ុណ្ណោះ) — មិនបិទ Firewall និងមិនរំលងប្រព័ន្ធសុវត្ថិភាពឡើយ។'
                  : 'Uses standard OS and browser permission prompts over outbound HTTPS (TCP 443) only—never disables firewalls or bypasses security checks.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <p className="text-[11px] text-slate-400">
                {km ? 'ពិន្ទុត្រៀមខ្លួន' : 'Readiness'}
              </p>
              <p
                className={`font-mono text-xl font-semibold tabular-nums ${
                  readiness.score >= 80
                    ? 'text-emerald-400'
                    : readiness.score >= 55
                      ? 'text-amber-400'
                      : 'text-red-400'
                }`}
              >
                {readiness.score}%
              </p>
            </div>
            <button
              type="button"
              onClick={() => void runReadinessChecks()}
              disabled={checking}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#090C12] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-sky-400 ${checking ? 'animate-spin' : ''}`} />
              <span>{km ? 'ពិនិត្យម្តងទៀត' : 'Re-run Checks'}</span>
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-800/70">
          {readiness.checks.map((check) => (
            <div
              key={check.id}
              className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                {check.status === 'pass' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                ) : check.status === 'warn' ? (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-100">
                    {km ? check.titleKm : check.titleEn}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                    {km ? check.detailKm : check.detailEn}
                  </p>
                  {(check.remediationEn || check.remediationKm) && (
                    <p className="mt-1 text-[11px] text-amber-300">
                      {km ? check.remediationKm : check.remediationEn}
                    </p>
                  )}
                </div>
              </div>
              <span
                className={`shrink-0 pl-6 sm:pl-0 text-[11px] font-semibold uppercase tracking-wide ${
                  check.status === 'pass'
                    ? 'text-emerald-400'
                    : check.status === 'warn'
                      ? 'text-amber-400'
                      : 'text-red-400'
                }`}
              >
                {check.status === 'pass'
                  ? km
                    ? 'ជាប់'
                    : 'Pass'
                  : check.status === 'warn'
                    ? km
                      ? 'ប្រយ័ត្ន'
                      : 'Warn'
                    : km
                      ? 'ត្រូវកែ'
                      : 'Action Needed'}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Real Browser/OS Permission Requests */}
      <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-100">
              {km ? 'ស្នើសុំសិទ្ធិចូលប្រើឧបករណ៍ពិត' : 'Request Real Device Permissions'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {km
                ? 'រាល់សិទ្ធិទាំងអស់ត្រូវបានសួរដោយផ្ទាល់ពី Browser/OS និងអាចដកវិញគ្រប់ពេលតាមរូបសោលើ Address Bar។'
                : 'Every permission triggers the native browser/OS prompt only when clicked and can be revoked anytime via the address-bar lock icon.'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
            <Lock className="h-3.5 w-3.5 text-sky-400" />
            <span>{km ? 'សិទ្ធិអប្បបរមា (Least-Privilege)' : 'Least-privilege access'}</span>
          </span>
        </div>

        {feedback && (
          <div
            role="status"
            className={`rounded-md border px-3 py-2 text-xs leading-relaxed ${
              feedback.tone === 'ok'
                ? 'border-emerald-800/60 bg-emerald-950/30 text-emerald-300'
                : feedback.tone === 'warn'
                  ? 'border-amber-700/45 bg-amber-950/20 text-amber-200'
                  : 'border-red-800/70 bg-red-950/30 text-red-300'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {permissionCards.map((card) => {
            const Icon = card.icon;
            const state = permStates[card.id];
            const disabled = state === 'unsupported' && !card.allowWhenUnsupported;
            return (
              <div
                key={card.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-slate-800 bg-[#090C12] p-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className="h-4 w-4 shrink-0 text-sky-400" />
                      <h4 className="text-xs font-semibold text-slate-100">{card.title}</h4>
                    </div>
                    <span className={`shrink-0 text-[11px] font-medium ${stateClass(state)}`}>
                      {stateLabel(state)}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-400">{card.desc}</p>
                  {card.detail && (
                    <p className="rounded border border-slate-800 bg-[#0E131B] px-2.5 py-1.5 font-mono text-[11px] text-emerald-300 break-all">
                      {card.detail}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={card.onRequest}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-700 bg-[#090C12] px-3 py-2 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Icon className="h-3.5 w-3.5 text-sky-400" />
                  <span>{card.actionLabel}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Firewall & OS Security Verification Guide */}
      <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-100">
              {km
                ? 'ការផ្ទៀងផ្ទាត់ Firewall & សុវត្ថិភាព OS (អានតែ)'
                : 'Firewall & OS Security Verification (Read-Only)'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {km
                ? 'ពាក្យបញ្ជាសុវត្ថិភាពសម្រាប់ផ្ទៀងផ្ទាត់ Firewall ដោយមិនបិទការការពារឡើយ។'
                : 'Confirm your firewall stays enabled while allowing standard outbound HTTPS (port 443).'}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Firewall verification OS">
            {FIREWALL_GUIDES.map((guide) => {
              const active = fwTab === guide.id;
              return (
                <button
                  key={guide.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFwTab(guide.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-sky-500/15 text-sky-300 ring-1 ring-inset ring-sky-500/40'
                      : 'border border-slate-800 bg-[#090C12] text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                  }`}
                >
                  {guide.label}
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-xs leading-relaxed text-slate-300">
          {km ? activeGuide.summaryKm : activeGuide.summaryEn}
        </p>

        <div className="space-y-3">
          {activeGuide.commands.map((cmd) => (
            <div key={cmd.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-200">
                  {km ? cmd.labelKm : cmd.labelEn}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopy(cmd.id, cmd.command)}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-700 bg-[#090C12] px-2.5 py-1 text-[11px] font-medium text-sky-300 transition-colors hover:bg-slate-800"
                >
                  {copiedId === cmd.id ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      <span>{km ? 'បានចម្លង' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Clipboard className="h-3 w-3" />
                      <span>{km ? 'ចម្លង' : 'Copy'}</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="overflow-x-auto whitespace-pre rounded-md border border-slate-800 bg-[#090C12] px-3 py-2 font-mono text-[11px] text-sky-300">
                <code>{cmd.command}</code>
              </pre>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
