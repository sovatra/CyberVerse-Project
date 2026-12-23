import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Check,
  CheckCircle2,
  Clipboard,
  Cpu,
  Download,
  FileSearch,
  HardDrive,
  Laptop,
  Lock,
  Monitor,
  Network,
  Plus,
  ScanSearch,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Trash2,
  Upload,
  Usb,
  Wrench,
  X,
} from 'lucide-react';
import { PcRepairLabPanel } from './PcRepairLabPanel';
import { LocalDiagnosticsCard } from './LocalDiagnosticsCard';
import { RealDeviceHubCard } from './RealDeviceHubCard';
import { RealDevicePermissionsPanel } from './RealDevicePermissionsPanel';
import { getCyberVerseCopy } from '../lib/cyberverseCopy';
import {
  INITIAL_HARDWARE_DRIVERS,
  INITIAL_ENDPOINT_SOCKETS,
  OS_FORENSIC_COMMANDS,
  type EndpointHardwareDriverItem,
  type EndpointSocketItem,
} from '../lib/deepSecurityData';
import {
  evaluateLocalFileSignals,
  summarizeEndpointFindings,
  type LocalFileAnalysis,
} from '../lib/endpointEngine';
import { downloadTextFile, escapeCsvCell } from '../lib/incidentResponse';
import type {
  EndpointDevice,
  EndpointFileFinding,
  EndpointRiskLevel,
  Language,
  OsFamily,
  PersistenceEntry,
  RunningProcessItem,
  ScanDepth,
} from '../lib/types';

interface EndpointSecurityViewProps {
  devices: EndpointDevice[];
  findings: EndpointFileFinding[];
  persistence: PersistenceEntry[];
  processes: RunningProcessItem[];
  isGuest: boolean;
  lang: Language;
  onAuthorizeDevice: (deviceId: string) => void;
  onRunScan: (deviceId: string, depth: ScanDepth) => void;
  onQuarantineFile: (fileId: string) => void;
  onDeleteFiles: (fileIds: string[]) => void;
  onRestoreFile: (fileId: string) => void;
  onTogglePersistence: (entryId: string) => void;
  onTerminateProcess: (procId: string) => void;
  onToggleDeviceSetting: (
    deviceId: string,
    key: 'firewallEnabled' | 'realtimeProtection'
  ) => void;
  onAddDevice?: (device: EndpointDevice) => void;
  onRemoveDevice?: (deviceId: string) => void;
  onRequireLogin: (reason: string) => void;
}

function osIcon(os: OsFamily) {
  if (os === 'windows') return Monitor;
  if (os === 'macos') return Laptop;
  if (os === 'linux') return Terminal;
  return Server;
}

function riskColorClass(risk: EndpointRiskLevel): string {
  if (risk === 'critical') return 'text-red-400';
  if (risk === 'high') return 'text-amber-400';
  if (risk === 'medium') return 'text-sky-400';
  return 'text-emerald-400';
}

export function EndpointSecurityView({
  devices,
  findings,
  persistence,
  processes,
  isGuest,
  lang,
  onAuthorizeDevice,
  onRunScan,
  onQuarantineFile,
  onDeleteFiles,
  onRestoreFile,
  onTogglePersistence,
  onTerminateProcess,
  onToggleDeviceSetting,
  onAddDevice,
  onRemoveDevice,
  onRequireLogin,
}: EndpointSecurityViewProps) {
  const fullCopy = getCyberVerseCopy(lang);
  const copy = fullCopy.endpoint;
  const authCopy = fullCopy.auth;

  const [selectedDeviceId, setSelectedDeviceId] = useState(devices[0]?.id ?? '');
  const [activeTab, setActiveTab] = useState<
    'scanner' | 'permissions' | 'repair' | 'localfile' | 'hardening' | 'sockets' | 'hardware' | 'commands' | 'vault'
  >('scanner');
  const [standaloneRepairOpen, setStandaloneRepairOpen] = useState(false);
  const [standalonePermissionsOpen, setStandalonePermissionsOpen] = useState(false);
  const [riskFilter, setRiskFilter] = useState<'all' | EndpointRiskLevel>('all');
  const [declinedDeviceIds, setDeclinedDeviceIds] = useState<string[]>([]);
  const [scanningDepth, setScanningDepth] = useState<ScanDepth | null>(null);
  const [scanBanner, setScanBanner] = useState<string | null>(null);
  const [pendingDeleteIds, setPendingDeleteIds] = useState<string[] | null>(null);
  const [localAnalysis, setLocalAnalysis] = useState<LocalFileAnalysis | null>(null);
  const [localFileBusy, setLocalFileBusy] = useState(false);
  const [localFileError, setLocalFileError] = useState('');
  const [copiedCmdId, setCopiedCmdId] = useState<string | null>(null);
  const [socketStateMap, setSocketStateMap] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem('cyberverse_endpoint_sockets_v1');
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const [hardwareStatusMap, setHardwareStatusMap] = useState<
    Record<string, EndpointHardwareDriverItem['status']>
  >(() => {
    try {
      const raw = window.localStorage.getItem('cyberverse_endpoint_hardware_v1');
      return raw ? (JSON.parse(raw) as Record<string, EndpointHardwareDriverItem['status']>) : {};
    } catch {
      return {};
    }
  });
  const [addFormOpen, setAddFormOpen] = useState(false);
  const [newDevName, setNewDevName] = useState('');
  const [newDevOs, setNewDevOs] = useState<OsFamily>('linux');
  const [newDevVersion, setNewDevVersion] = useState('');
  const [newDevIp, setNewDevIp] = useState('');
  const [newDevUser, setNewDevUser] = useState('');
  const [addingLocal, setAddingLocal] = useState(false);
  const [addDevError, setAddDevError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const device = devices.find((d) => d.id === selectedDeviceId) ?? devices[0] ?? null;
  const deviceId = device?.id ?? '';
  const deviceOsFamily = device?.osFamily ?? 'linux';

  const deviceFindings = useMemo(
    () => (deviceId ? findings.filter((f) => f.deviceId === deviceId) : []),
    [findings, deviceId]
  );
  const summary = useMemo(() => summarizeEndpointFindings(deviceFindings), [deviceFindings]);
  const activeFindings = useMemo(
    () =>
      deviceFindings.filter(
        (f) => f.status === 'active' && (riskFilter === 'all' || f.riskLevel === riskFilter)
      ),
    [deviceFindings, riskFilter]
  );
  const quarantinedFindings = useMemo(
    () => deviceFindings.filter((f) => f.status === 'quarantined'),
    [deviceFindings]
  );
  const devicePersistence = useMemo(
    () => (deviceId ? persistence.filter((p) => p.deviceId === deviceId) : []),
    [persistence, deviceId]
  );
  const deviceProcesses = useMemo(
    () => (deviceId ? processes.filter((p) => p.deviceId === deviceId) : []),
    [processes, deviceId]
  );
  const deviceSockets = useMemo<EndpointSocketItem[]>(
    () =>
      deviceId
        ? INITIAL_ENDPOINT_SOCKETS.filter((s) => s.deviceId === deviceId).map((s) => ({
            ...s,
            blocked: socketStateMap[s.id] ?? s.blocked,
          }))
        : [],
    [deviceId, socketStateMap]
  );
  const deviceHardware = useMemo<EndpointHardwareDriverItem[]>(
    () =>
      deviceId
        ? INITIAL_HARDWARE_DRIVERS.filter((h) => h.deviceId === deviceId).map((h) => ({
            ...h,
            status: hardwareStatusMap[h.id] ?? h.status,
          }))
        : [],
    [deviceId, hardwareStatusMap]
  );
  const deviceCommands = useMemo(
    () => OS_FORENSIC_COMMANDS.filter((c) => c.osFamily === deviceOsFamily),
    [deviceOsFamily]
  );

  const handleSubmitNewDevice = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newDevName.trim();
    if (!cleanName) {
      setAddDevError(lang === 'km' ? 'សូមបញ្ចូលឈ្មោះឧបករណ៍ (Hostname)' : 'Enter a device hostname or label.');
      return;
    }
    setAddDevError('');
    const newId = `DEV-${Date.now().toString(36).toUpperCase()}`;
    const created: EndpointDevice = {
      id: newId,
      name: cleanName.slice(0, 80),
      osFamily: newDevOs,
      osVersion: (newDevVersion.trim() || copy.osNames[newDevOs]).slice(0, 80),
      architecture: 'x64',
      ip: (newDevIp.trim() || '127.0.0.1').slice(0, 64),
      user: (newDevUser.trim() || 'operator').slice(0, 64),
      lastSeen: new Date().toISOString(),
      firewallEnabled: true,
      realtimeProtection: true,
      diskEncrypted: false,
      pendingPatches: 0,
      kernelIntegrity: 'verified',
      permissionGranted: true,
    };
    onAddDevice?.(created);
    setSelectedDeviceId(created.id);
    setNewDevName('');
    setNewDevVersion('');
    setNewDevIp('');
    setNewDevUser('');
    setAddFormOpen(false);
  };

  const handleAddLocalMachine = async () => {
    setAddingLocal(true);
    setAddDevError('');
    try {
      const resp = await fetch('/api/system/live');
      if (!resp.ok) {
        setAddDevError(
          lang === 'km'
            ? 'មិនអាចអានព័ត៌មានម៉ាស៊ីនផ្ទាល់បានទេ។'
            : 'Unable to read live host telemetry right now.'
        );
        return;
      }
      const data = (await resp.json()) as {
        hostname?: string;
        platform?: string;
        release?: string;
        arch?: string;
        interfaces?: Array<{ address?: string; family?: string }>;
      };
      const plat = (data.platform || '').toLowerCase();
      const osFamily: OsFamily = plat.includes('win')
        ? 'windows'
        : plat.includes('darwin') || plat.includes('mac')
          ? 'macos'
          : plat.includes('linux')
            ? 'linux'
            : 'other';
      const firstIpv4 = data.interfaces?.find((i) => i.family === 'IPv4' && i.address)?.address || '127.0.0.1';
      const created: EndpointDevice = {
        id: `LOCAL-${(data.hostname || 'host').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 32)}`,
        name: (data.hostname || 'Local Machine').slice(0, 80),
        osFamily,
        osVersion: `${data.platform || osFamily} ${data.release || ''}`.trim().slice(0, 80),
        architecture: (data.arch || 'x64').slice(0, 40),
        ip: firstIpv4.slice(0, 64),
        user: 'local-host',
        lastSeen: new Date().toISOString(),
        firewallEnabled: true,
        realtimeProtection: true,
        diskEncrypted: false,
        pendingPatches: 0,
        kernelIntegrity: 'verified',
        permissionGranted: true,
      };
      onAddDevice?.(created);
      setSelectedDeviceId(created.id);
      setAddFormOpen(false);
    } catch {
      setAddDevError(
        lang === 'km'
          ? 'មិនអាចភ្ជាប់ទៅ /api/system/live បានទេ។'
          : 'Unable to reach /api/system/live.'
      );
    } finally {
      setAddingLocal(false);
    }
  };

  const handleToggleSocketBlock = (sockId: string, currentlyBlocked: boolean) => {
    setSocketStateMap((prev) => {
      const next = { ...prev, [sockId]: !currentlyBlocked };
      try {
        window.localStorage.setItem('cyberverse_endpoint_sockets_v1', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleSetHardwareStatus = (
    hwId: string,
    status: EndpointHardwareDriverItem['status']
  ) => {
    setHardwareStatusMap((prev) => {
      const next = { ...prev, [hwId]: status };
      try {
        window.localStorage.setItem('cyberverse_endpoint_hardware_v1', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleCopyCommand = async (id: string, command: string) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedCmdId(id);
      window.setTimeout(() => setCopiedCmdId(null), 1600);
    } catch {
      setCopiedCmdId(null);
    }
  };

  const handleExportEndpointCsv = () => {
    if (!device) return;
    const header = [
      'Device',
      'OS',
      'Type',
      'Risk',
      'Name',
      'Detail',
      'Status',
    ].join(',');
    const rows: string[] = [];
    for (const f of deviceFindings) {
      rows.push(
        [
          escapeCsvCell(device.name),
          escapeCsvCell(device.osVersion),
          escapeCsvCell('File Finding'),
          escapeCsvCell(f.riskLevel),
          escapeCsvCell(f.fileName),
          escapeCsvCell(`${f.filePath} (${f.threatType})`),
          escapeCsvCell(f.status),
        ].join(',')
      );
    }
    for (const s of deviceSockets) {
      rows.push(
        [
          escapeCsvCell(device.name),
          escapeCsvCell(device.osVersion),
          escapeCsvCell(`Socket ${s.protocol}`),
          escapeCsvCell(s.risk),
          escapeCsvCell(s.process),
          escapeCsvCell(`${s.localAddr} -> ${s.remoteAddr} (${s.state})`),
          escapeCsvCell(s.blocked ? 'blocked' : 'allowed'),
        ].join(',')
      );
    }
    for (const h of deviceHardware) {
      rows.push(
        [
          escapeCsvCell(device.name),
          escapeCsvCell(device.osVersion),
          escapeCsvCell(h.kind),
          escapeCsvCell(h.risk),
          escapeCsvCell(h.name),
          escapeCsvCell(`${h.vendor} | Signed: ${h.signed ? 'Yes' : 'No'}`),
          escapeCsvCell(h.status),
        ].join(',')
      );
    }
    const csv = [header, ...rows].join('\n');
    downloadTextFile(
      `CyberVerse-Endpoint-${device.id}-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
  };

  const pendingDeleteItems = useMemo(
    () => (pendingDeleteIds ? findings.filter((f) => pendingDeleteIds.includes(f.id)) : []),
    [pendingDeleteIds, findings]
  );

  const handleTriggerScan = (depth: ScanDepth) => {
    if (!device) return;
    setScanBanner(null);
    setScanningDepth(depth);
    window.setTimeout(() => {
      onRunScan(device.id, depth);
      setScanningDepth(null);
      setScanBanner(
        depth === 'deep'
          ? `Full deep rootkit & hidden-file sweep completed on ${device.name}.`
          : `Quick memory and startup sweep completed on ${device.name}.`
      );
    }, 650);
  };

  const requestProtectedAction = (reason: string, action: () => void) => {
    if (isGuest) {
      onRequireLogin(reason);
      return;
    }
    action();
  };

  const handleLocalFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLocalFileError('');
    setLocalFileBusy(true);
    try {
      const buffer = await file.arrayBuffer();
      const digest = await window.crypto.subtle.digest('SHA-256', buffer);
      const sha256 = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      const bytes = new Uint8Array(buffer);
      const result = evaluateLocalFileSignals({
        fileName: file.name,
        fileSizeBytes: file.size,
        mimeType: file.type,
        sha256,
        bytes,
      });
      setLocalAnalysis(result);
    } catch {
      setLocalFileError('Unable to read the selected file locally. Please try another file.');
    } finally {
      setLocalFileBusy(false);
      e.target.value = '';
    }
  };

  const handleConfirmDelete = () => {
    if (!pendingDeleteIds || pendingDeleteIds.length === 0) return;
    onDeleteFiles(pendingDeleteIds);
    setPendingDeleteIds(null);
  };

  const criticalActiveIds = deviceFindings
    .filter((f) => f.status === 'active' && f.riskLevel === 'critical')
    .map((f) => f.id);

  const isDeclined = device ? declinedDeviceIds.includes(device.id) : false;

  return (
    <div className="space-y-6">
      {/* Live Auto-Detected Real Device + Multi-File Malware Scanner + Breach Check */}
      <RealDeviceHubCard lang={lang} />

      {/* Consent-First Safe Read-Only Localhost Diagnostics (127.0.0.1 only) */}
      <LocalDiagnosticsCard lang={lang} />

      {/* Multi-OS Computer Device Selector */}
      <section
        aria-label={copy.deviceSelectorTitle}
        className="rounded-lg border border-slate-800/90 bg-[#111827] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              {copy.deviceSelectorTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">{copy.deviceSelectorSub}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="font-mono text-xs tabular-nums text-slate-400">
              {devices.length} systems
            </span>
            <button
              type="button"
              onClick={() => setAddFormOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-md border border-emerald-700/60 bg-emerald-950/35 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-900/45 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{lang === 'km' ? 'បន្ថែមឧបករណ៍ពិត' : 'Add Real Device'}</span>
            </button>
            <button
              type="button"
              disabled={addingLocal}
              onClick={() => void handleAddLocalMachine()}
              className="inline-flex items-center gap-1.5 rounded-md border border-sky-700/50 bg-sky-950/30 px-3 py-1.5 text-xs font-semibold text-sky-300 transition-colors hover:bg-sky-900/40 disabled:opacity-50 whitespace-nowrap"
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>
                {addingLocal
                  ? lang === 'km'
                    ? 'កំពុងអាន...'
                    : 'Reading…'
                  : lang === 'km'
                    ? 'បន្ថែមម៉ាស៊ីននេះ'
                    : 'Add This Local Host'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (device?.permissionGranted) {
                  setActiveTab('permissions');
                  setStandalonePermissionsOpen(false);
                } else {
                  setStandalonePermissionsOpen((prev) => !prev);
                  setStandaloneRepairOpen(false);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-sky-700/50 bg-sky-950/30 px-3 py-1.5 text-xs font-semibold text-sky-300 transition-colors hover:bg-sky-900/40 whitespace-nowrap"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{lang === 'km' ? 'សិទ្ធិឧបករណ៍ពិត' : 'Real Access & Firewall'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (device?.permissionGranted) {
                  setActiveTab('repair');
                  setStandaloneRepairOpen(false);
                } else {
                  setStandaloneRepairOpen((prev) => !prev);
                  setStandalonePermissionsOpen(false);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>{lang === 'km' ? 'ជួសជុលកុំព្យូទ័រ' : 'PC Repair Lab'}</span>
            </button>
            <button
              type="button"
              disabled={!device}
              onClick={handleExportEndpointCsv}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-sky-400" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {addFormOpen && (
          <form
            onSubmit={handleSubmitNewDevice}
            className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-slate-800 bg-[#0B1120] p-4 sm:grid-cols-2 lg:grid-cols-6"
          >
            <input
              type="text"
              value={newDevName}
              onChange={(e) => setNewDevName(e.target.value)}
              placeholder={lang === 'km' ? 'ឈ្មោះម៉ាស៊ីន (Hostname)' : 'Hostname (e.g. office-fedora)'}
              className="rounded-md border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            <select
              value={newDevOs}
              onChange={(e) => setNewDevOs(e.target.value as OsFamily)}
              className="rounded-md border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
            >
              <option value="linux">Linux</option>
              <option value="windows">Windows</option>
              <option value="macos">macOS</option>
              <option value="other">{lang === 'km' ? 'ផ្សេងៗ' : 'Other OS'}</option>
            </select>
            <input
              type="text"
              value={newDevVersion}
              onChange={(e) => setNewDevVersion(e.target.value)}
              placeholder={lang === 'km' ? 'កំណែ OS (ឧ. Fedora 41)' : 'OS Version (e.g. Fedora 41)'}
              className="rounded-md border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            <input
              type="text"
              value={newDevIp}
              onChange={(e) => setNewDevIp(e.target.value)}
              placeholder={lang === 'km' ? 'IP Address' : 'IP (e.g. 192.168.1.25)'}
              className="rounded-md border border-slate-700 bg-[#111827] px-3 py-1.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            <input
              type="text"
              value={newDevUser}
              onChange={(e) => setNewDevUser(e.target.value)}
              placeholder={lang === 'km' ? 'អ្នកប្រើ (User)' : 'Owner / User'}
              className="rounded-md border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
              >
                {lang === 'km' ? 'រក្សាទុក' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => setAddFormOpen(false)}
                aria-label={lang === 'km' ? 'បិទ' : 'Close'}
                className="rounded-md border border-slate-700 p-1.5 text-slate-400 hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {addDevError && (
              <p role="alert" className="text-xs text-red-400 sm:col-span-2 lg:col-span-6">
                {addDevError}
              </p>
            )}
          </form>
        )}

        {devices.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-slate-800 bg-[#0B1120]/70 px-5 py-8 text-center">
            <p className="text-sm font-medium text-slate-200">
              {lang === 'km'
                ? 'មិនទាន់មានឧបករណ៍ផ្ទាល់ខ្លួនទេ (គ្មានទិន្នន័យសាកល្បង)'
                : 'No devices added yet (demo endpoints removed)'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {lang === 'km'
                ? 'ចុច “បន្ថែមម៉ាស៊ីននេះ” ដើម្បីទាញព័ត៌មានម៉ាស៊ីនពិត ឬ “បន្ថែមឧបករណ៍ពិត” ដើម្បីបញ្ចូលកុំព្យូទ័ររបស់អ្នក។'
                : 'Click “Add This Local Host” to detect this machine or “Add Real Device” to register your own endpoints.'}
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {devices.map((dev) => {
              const Icon = osIcon(dev.osFamily);
              const selected = dev.id === device?.id;
              const devFindingsCount = findings.filter(
                (f) => f.deviceId === dev.id && f.status === 'active'
              ).length;
              return (
                <div
                  key={dev.id}
                  className={`relative rounded-lg border p-3.5 text-left transition-colors ${
                    selected
                      ? 'border-sky-400 bg-sky-500/10'
                      : 'border-slate-800 bg-[#0B1120] hover:border-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDeviceId(dev.id);
                      setScanBanner(null);
                    }}
                    aria-pressed={selected}
                    className="w-full text-left"
                  >
                    <div className="flex items-center justify-between gap-2 pr-6">
                      <span className="flex items-center gap-2 text-xs font-medium text-slate-300">
                        <Icon className="h-4 w-4 text-sky-400 shrink-0" />
                        <span>{copy.osNames[dev.osFamily]}</span>
                      </span>
                      <span
                        className={`text-[11px] font-medium ${
                          dev.permissionGranted ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {dev.permissionGranted
                          ? lang === 'km'
                            ? 'បានអនុញ្ញាត'
                            : 'Authorized'
                          : lang === 'km'
                            ? 'ត្រូវការសិទ្ធិ'
                            : 'Needs Consent'}
                      </span>
                    </div>
                    <p className="mt-2 font-mono text-sm font-semibold text-slate-100 truncate">
                      {dev.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400 truncate">{dev.osVersion}</p>
                    <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
                      {dev.ip} · {devFindingsCount} active
                    </p>
                  </button>
                  {onRemoveDevice && (
                    <button
                      type="button"
                      onClick={() => onRemoveDevice(dev.id)}
                      aria-label={lang === 'km' ? `លុប ${dev.name}` : `Remove ${dev.name}`}
                      className="absolute right-2.5 top-2.5 rounded p-1 text-slate-500 transition-colors hover:bg-slate-800 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Always-accessible Real Device Permissions & PC Repair Lab */}
      {(!device || !device.permissionGranted) && standalonePermissionsOpen && (
        <RealDevicePermissionsPanel lang={lang} context="endpoint" />
      )}
      {(!device || !device.permissionGranted) && standaloneRepairOpen && (
        <PcRepairLabPanel defaultOs={device?.osFamily ?? 'linux'} lang={lang} />
      )}

      {/* Mandatory First-Time Device Permission Gate */}
      {!device ? null : !device.permissionGranted ? (
        <section
          aria-label={copy.permissionTitle}
          className="rounded-lg border border-amber-700/60 bg-[#111827] p-6"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/10">
                  <Shield className="h-5 w-5 text-amber-400" />
                </div>
                <div>
                  <p className="text-xs font-medium text-amber-400">
                    {copy.osNames[device.osFamily]} · {device.name}
                  </p>
                  <h3 className="mt-0.5 font-display text-xl font-semibold text-slate-50">
                    {copy.permissionTitle}
                  </h3>
                  <p className="mt-1 text-sm text-slate-300">{copy.permissionSubtitle}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {copy.permissionScopes.map((scope) => (
                  <div
                    key={scope.title}
                    className="rounded-md border border-slate-800 bg-[#0B1120] p-3.5"
                  >
                    <p className="text-xs font-semibold text-slate-100">{scope.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">{scope.desc}</p>
                  </div>
                ))}
              </div>

              <p className="text-xs text-slate-400">{copy.permissionNote}</p>

              {isDeclined && (
                <p role="alert" className="text-xs font-medium text-red-400">
                  {copy.permissionDeclinedMsg}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2.5 shrink-0 lg:w-64">
              <button
                type="button"
                onClick={() => {
                  setDeclinedDeviceIds((prev) => prev.filter((id) => id !== device.id));
                  onAuthorizeDevice(device.id);
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>{copy.authorizeBtn}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setDeclinedDeviceIds((prev) =>
                    prev.includes(device.id) ? prev : [...prev, device.id]
                  )
                }
                className="inline-flex w-full items-center justify-center rounded-md border border-slate-700 bg-[#0B1120] px-4 py-2.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 whitespace-nowrap"
              >
                {copy.declineBtn}
              </button>
            </div>
          </div>
        </section>
      ) : (
        /* Authorized Endpoint Security Workbench */
        <>
          {/* Health Summary Metrics Strip */}
          <section className="grid grid-cols-2 divide-y divide-slate-800/80 rounded-lg border border-slate-800/90 bg-[#111827] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="p-4">
              <p className="text-xs text-slate-400">{copy.healthScoreLabel}</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-50">
                {summary.healthScore}
                <span className="text-sm font-normal text-slate-500"> / 100</span>
              </p>
              <p className="mt-0.5 text-xs text-slate-400">{device.osVersion}</p>
            </div>
            <div className="p-4">
              <p className="text-xs text-slate-400">{copy.activeThreatsLabel}</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-red-400">
                {summary.active}
              </p>
              <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-400">
                {summary.critical} critical · {summary.high} high
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-slate-400">{copy.quarantinedLabel}</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-amber-400">
                {summary.quarantined}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">Isolated safely</p>
            </div>
            <div className="p-4">
              <p className="text-xs text-slate-400">{copy.deletedLabel}</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-400">
                {summary.deleted}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">Approved removals</p>
            </div>
          </section>

          {/* Endpoint Sub-Module Tabs */}
          <div
            role="tablist"
            aria-label="Endpoint security modules"
            className="flex flex-wrap gap-1 rounded-lg border border-slate-800/90 bg-[#0E1626] p-1"
          >
            {[
              { id: 'scanner' as const, label: copy.tabScanner, icon: ScanSearch },
              {
                id: 'permissions' as const,
                label: lang === 'km' ? 'សិទ្ធិពិត & Firewall' : 'Real Access & Firewall',
                icon: ShieldCheck,
              },
              {
                id: 'repair' as const,
                label: lang === 'km' ? 'ជួសជុលកុំព្យូទ័រ' : 'PC Repair Lab',
                icon: Wrench,
              },
              { id: 'localfile' as const, label: copy.tabLocalFile, icon: FileSearch },
              { id: 'hardening' as const, label: copy.tabHardening, icon: HardDrive },
              {
                id: 'sockets' as const,
                label: lang === 'km' ? 'Sockets & Firewall' : 'Sockets & Firewall',
                icon: Network,
              },
              {
                id: 'hardware' as const,
                label: lang === 'km' ? 'USB, Drivers & Boot' : 'USB, Drivers & Boot',
                icon: Usb,
              },
              {
                id: 'commands' as const,
                label: lang === 'km' ? 'ពាក្យបញ្ជា Forensic' : 'Forensic Commands',
                icon: Terminal,
              },
              { id: 'vault' as const, label: copy.tabVault, icon: Archive },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-slate-800 text-slate-50'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab: Real Device Access Permissions & Firewall Readiness */}
          {activeTab === 'permissions' && (
            <RealDevicePermissionsPanel lang={lang} context="endpoint" />
          )}

          {/* Tab: Cross-OS Computer Repair Lab */}
          {activeTab === 'repair' && (
            <PcRepairLabPanel defaultOs={device.osFamily} lang={lang} />
          )}

          {/* Tab 1: Deep Malware & Risk-Ranked File Scanner */}
          {activeTab === 'scanner' && (
            <section className="space-y-4 rounded-lg border border-slate-800/90 bg-[#111827] p-5">
              <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={scanningDepth !== null}
                    onClick={() => handleTriggerScan('quick')}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0B1120] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
                  >
                    <ScanSearch className="h-3.5 w-3.5 text-sky-400" />
                    <span>{copy.quickScanBtn}</span>
                  </button>
                  <button
                    type="button"
                    disabled={scanningDepth !== null}
                    onClick={() => handleTriggerScan('deep')}
                    className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-50 whitespace-nowrap"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>{copy.deepScanBtn}</span>
                  </button>
                  {criticalActiveIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        requestProtectedAction(authCopy.modalGuestDesc, () =>
                          setPendingDeleteIds(criticalActiveIds)
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-md border border-red-800/80 bg-red-950/40 px-3.5 py-2 text-xs font-semibold text-red-200 transition-colors hover:bg-red-950/70 whitespace-nowrap"
                    >
                      {isGuest ? (
                        <Lock className="h-3.5 w-3.5 text-red-400" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5 text-red-400" />
                      )}
                      <span>
                        {copy.deleteAllCriticalBtn} ({criticalActiveIds.length})
                      </span>
                    </button>
                  )}
                </div>

                {/* Risk Filter Bar */}
                <div className="flex flex-wrap items-center gap-1 rounded-md border border-slate-800 bg-[#0B1120] p-1">
                  {(['all', 'critical', 'high', 'medium', 'low'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setRiskFilter(lvl)}
                      aria-pressed={riskFilter === lvl}
                      className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        riskFilter === lvl
                          ? 'bg-slate-800 text-slate-50'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {lvl === 'all' ? copy.filterAll : copy.riskLabels[lvl].split(' · ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              {scanningDepth && (
                <div className="rounded-md border border-sky-800/60 bg-sky-950/30 px-4 py-3 text-xs text-sky-200">
                  {copy.scanningText}
                </div>
              )}

              {scanBanner && (
                <div className="flex items-center gap-2 rounded-md border border-emerald-800/60 bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>{scanBanner}</span>
                </div>
              )}

              {activeFindings.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  No active suspicious files match this filter on {device.name}.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="px-3 py-2.5">Risk Level</th>
                        <th className="px-3 py-2.5">Suspicious File / Path</th>
                        <th className="px-3 py-2.5">Threat & Layer</th>
                        <th className="px-3 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {activeFindings.map((file) => (
                        <tr key={file.id} className="hover:bg-slate-800/30">
                          <td className="px-3 py-3 align-top whitespace-nowrap">
                            <p className={`font-semibold ${riskColorClass(file.riskLevel)}`}>
                              {copy.riskLabels[file.riskLevel]}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {copy.riskActionHints[file.riskLevel]}
                            </p>
                          </td>
                          <td className="px-3 py-3 align-top">
                            <p className="font-mono font-semibold text-slate-100">
                              {file.fileName}
                            </p>
                            <p className="mt-0.5 max-w-[320px] break-all font-mono text-[11px] text-slate-400">
                              {file.filePath}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-300">{file.reason}</p>
                          </td>
                          <td className="px-3 py-3 align-top">
                            <p className="font-medium text-slate-200">{file.threatType}</p>
                            <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                              Layer: {file.detectionLayer} · {file.fileSizeKb} KB
                            </p>
                            <p
                              className="mt-0.5 max-w-[200px] truncate font-mono text-[11px] text-slate-500"
                              title={file.sha256}
                            >
                              SHA-256: {file.sha256.slice(0, 16)}…
                            </p>
                          </td>
                          <td className="px-3 py-3 align-top text-right">
                            <div className="inline-flex flex-wrap justify-end gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  requestProtectedAction(authCopy.modalGuestDesc, () =>
                                    onQuarantineFile(file.id)
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                              >
                                {isGuest && <Lock className="h-3 w-3 text-slate-400" />}
                                <span>{copy.quarantineBtn}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  requestProtectedAction(authCopy.modalGuestDesc, () =>
                                    setPendingDeleteIds([file.id])
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-md border border-red-800/80 bg-red-950/35 px-2.5 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-950/70 whitespace-nowrap"
                              >
                                {isGuest ? (
                                  <Lock className="h-3 w-3 text-red-400" />
                                ) : (
                                  <Trash2 className="h-3 w-3 text-red-400" />
                                )}
                                <span>{copy.deleteBtn}</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* Tab 2: REAL Browser-Local SHA-256 & Entropy File Inspector */}
          {activeTab === 'localfile' && (
            <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-6">
              <h3 className="font-display text-base font-semibold text-slate-100">
                {copy.localFileTitle}
              </h3>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-400">
                {copy.localFileSub}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  className="sr-only"
                  onChange={handleLocalFileChange}
                  aria-label={copy.localFilePickBtn}
                />
                <button
                  type="button"
                  disabled={localFileBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-md bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-50 whitespace-nowrap"
                >
                  <Upload className="h-4 w-4" />
                  <span>{localFileBusy ? 'Inspecting…' : copy.localFilePickBtn}</span>
                </button>
                <span className="text-xs text-slate-400">{copy.localFilePrivacy}</span>
              </div>

              {localFileError && (
                <p role="alert" className="mt-3 text-xs text-red-400">
                  {localFileError}
                </p>
              )}

              {localAnalysis && (
                <div className="mt-6 space-y-3 rounded-lg border border-slate-800 bg-[#0B1120] p-5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                    <div>
                      <p className="font-mono text-sm font-semibold text-slate-100">
                        {localAnalysis.fileName}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-400">
                        {(localAnalysis.fileSizeBytes / 1024).toFixed(2)} KB · {localAnalysis.mimeType} · Entropy {localAnalysis.entropy}/8.0
                      </p>
                    </div>
                    <span className={`text-sm font-semibold ${riskColorClass(localAnalysis.riskLevel)}`}>
                      {copy.riskLabels[localAnalysis.riskLevel]}
                    </span>
                  </div>

                  <div>
                    <p className="text-slate-400">SHA-256 Fingerprint</p>
                    <p className="mt-1 break-all font-mono text-xs text-sky-300">
                      {localAnalysis.sha256}
                    </p>
                  </div>

                  <div>
                    <p className="text-slate-400">Detected Signals</p>
                    {localAnalysis.indicators.length === 0 ? (
                      <p className="mt-1 text-emerald-400">No suspicious filename, entropy, or script signatures detected.</p>
                    ) : (
                      <ul className="mt-1 space-y-1 text-slate-200">
                        {localAnalysis.indicators.map((ind) => (
                          <li key={ind}>· {ind}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <p className="border-t border-slate-800 pt-3 text-slate-300">
                    <span className="font-semibold text-slate-100">Recommendation: </span>
                    {localAnalysis.recommendation}
                  </p>
                </div>
              )}
            </section>
          )}

          {/* Tab 3: System Hardening & Persistence Auditor */}
          {activeTab === 'hardening' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-5 lg:col-span-5">
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  {copy.hardeningTitle}
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">{copy.hardeningSub}</p>

                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between gap-3 rounded-md border border-slate-800 bg-[#0B1120] p-3.5">
                    <div>
                      <p className="text-xs font-semibold text-slate-100">Host Firewall</p>
                      <p className="text-[11px] text-slate-400">
                        Inbound/outbound packet enforcement
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        requestProtectedAction(authCopy.modalGuestDesc, () =>
                          onToggleDeviceSetting(device.id, 'firewallEnabled')
                        )
                      }
                      aria-pressed={device.firewallEnabled}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                        device.firewallEnabled
                          ? 'border-emerald-700/70 bg-emerald-950/40 text-emerald-300'
                          : 'border-red-800/70 bg-red-950/40 text-red-300'
                      }`}
                    >
                      {device.firewallEnabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-md border border-slate-800 bg-[#0B1120] p-3.5">
                    <div>
                      <p className="text-xs font-semibold text-slate-100">Real-Time Malware Guard</p>
                      <p className="text-[11px] text-slate-400">
                        On-access file & memory inspection
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        requestProtectedAction(authCopy.modalGuestDesc, () =>
                          onToggleDeviceSetting(device.id, 'realtimeProtection')
                        )
                      }
                      aria-pressed={device.realtimeProtection}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                        device.realtimeProtection
                          ? 'border-emerald-700/70 bg-emerald-950/40 text-emerald-300'
                          : 'border-amber-700/70 bg-amber-950/40 text-amber-300'
                      }`}
                    >
                      {device.realtimeProtection ? 'Active' : 'Paused'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-md border border-slate-800 bg-[#0B1120] p-3.5 text-xs">
                    <div>
                      <p className="font-semibold text-slate-100">Disk Encryption & Kernel</p>
                      <p className="text-[11px] text-slate-400">
                        {device.architecture} · {device.pendingPatches} pending OS patches
                      </p>
                    </div>
                    <span
                      className={`font-medium ${
                        device.diskEncrypted ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {device.diskEncrypted ? 'Encrypted' : 'Unencrypted'}
                    </span>
                  </div>
                </div>
              </section>

              <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-5 lg:col-span-7">
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  {copy.persistenceTitle}
                </h3>
                <div className="mt-4 divide-y divide-slate-800/70">
                  {devicePersistence.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-col gap-3 py-3 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-semibold text-slate-100">
                            {entry.name}
                          </span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span className={riskColorClass(entry.riskLevel)}>
                            {copy.riskLabels[entry.riskLevel].split(' · ')[0]}
                          </span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span className={entry.signed ? 'text-emerald-400' : 'text-red-400'}>
                            {entry.signed ? 'Signed' : 'Unsigned'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {entry.mechanism} · <span className="font-mono">{entry.path}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          requestProtectedAction(authCopy.modalGuestDesc, () =>
                            onTogglePersistence(entry.id)
                          )
                        }
                        className="rounded-md border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        {entry.enabled ? copy.disableEntryBtn : copy.enableEntryBtn}
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* Tab 4: Running Processes & Quarantine Vault */}
          {activeTab === 'vault' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-5 lg:col-span-6">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-sky-400" />
                  <h3 className="font-display text-sm font-semibold text-slate-100">
                    {copy.processTitle}
                  </h3>
                </div>
                <div className="mt-4 divide-y divide-slate-800/70">
                  {deviceProcesses.map((proc) => (
                    <div
                      key={proc.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-mono font-semibold text-slate-100">
                          {proc.name}{' '}
                          <span className="font-normal text-slate-500">PID {proc.pid}</span>
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-400">
                          CPU {proc.cpuPct}% · {proc.memoryMb} MB · {proc.networkEndpoint}
                        </p>
                      </div>
                      {proc.terminated ? (
                        <span className="text-emerald-400 font-medium">Terminated</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            requestProtectedAction(authCopy.modalGuestDesc, () =>
                              onTerminateProcess(proc.id)
                            )
                          }
                          className="rounded-md border border-red-800/80 bg-red-950/35 px-3 py-1.5 text-xs font-medium text-red-200 hover:bg-red-950/60 whitespace-nowrap"
                        >
                          {copy.terminateBtn}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-5 lg:col-span-6">
                <div className="flex items-center gap-2">
                  <Archive className="h-4 w-4 text-amber-400" />
                  <h3 className="font-display text-sm font-semibold text-slate-100">
                    {copy.vaultTitle}
                  </h3>
                </div>
                {quarantinedFindings.length === 0 ? (
                  <p className="mt-4 text-xs text-slate-400">{copy.vaultEmpty}</p>
                ) : (
                  <div className="mt-4 divide-y divide-slate-800/70">
                    {quarantinedFindings.map((file) => (
                      <div key={file.id} className="space-y-2 py-3 first:pt-0 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-slate-100">
                            {file.fileName}
                          </span>
                          <span className={riskColorClass(file.riskLevel)}>
                            {copy.riskLabels[file.riskLevel].split(' · ')[0]}
                          </span>
                        </div>
                        <p className="break-all font-mono text-[11px] text-slate-400">
                          {file.filePath}
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              requestProtectedAction(authCopy.modalGuestDesc, () =>
                                onRestoreFile(file.id)
                              )
                            }
                            className="rounded-md border border-slate-700 bg-[#0B1120] px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                          >
                            {copy.restoreBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              requestProtectedAction(authCopy.modalGuestDesc, () =>
                                setPendingDeleteIds([file.id])
                              )
                            }
                            className="rounded-md border border-red-800/80 bg-red-950/35 px-2.5 py-1 text-xs font-medium text-red-200 hover:bg-red-950/60 whitespace-nowrap"
                          >
                            {copy.purgeBtn}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* Tab: Network Sockets & Firewall Rules */}
          {activeTab === 'sockets' && (
            <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-100">
                    {lang === 'km'
                      ? `ការតភ្ជាប់ TCP/UDP & ច្បាប់ Firewall — ${device.name}`
                      : `Active Network Sockets & Firewall Rules — ${device.name}`}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {lang === 'km'
                      ? 'ស្វែងរក Reverse Shell, Mining Port (3333/4444) និងបិទការតភ្ជាប់មិនប្រក្រតី។'
                      : 'Inspect outbound C2, cryptomining stratum ports, and exposed local listeners. Block risky connections with one click.'}
                  </p>
                </div>
                <span className="font-mono text-xs tabular-nums text-slate-400">
                  {deviceSockets.length} sockets ·{' '}
                  {deviceSockets.filter((s) => s.blocked).length} blocked
                </span>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="px-3 py-2.5">Risk</th>
                      <th className="px-3 py-2.5">Process</th>
                      <th className="px-3 py-2.5">Local → Remote</th>
                      <th className="px-3 py-2.5">State</th>
                      <th className="px-3 py-2.5 text-right">Firewall Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {deviceSockets.map((sock) => (
                      <tr key={sock.id} className="hover:bg-slate-800/30">
                        <td className="px-3 py-3 align-top whitespace-nowrap">
                          <span className={`font-semibold uppercase ${riskColorClass(sock.risk)}`}>
                            {sock.risk}
                          </span>
                        </td>
                        <td className="px-3 py-3 align-top">
                          <p className="font-mono font-semibold text-slate-100">{sock.process}</p>
                          <p className="mt-0.5 text-[11px] text-slate-400">{sock.note}</p>
                        </td>
                        <td className="px-3 py-3 align-top font-mono text-[11px] text-slate-300">
                          <div>{sock.protocol} · {sock.localAddr}</div>
                          <div className="text-slate-500">→ {sock.remoteAddr}</div>
                        </td>
                        <td className="px-3 py-3 align-top whitespace-nowrap">
                          <span
                            className={`font-mono text-[11px] font-medium ${
                              sock.blocked ? 'text-emerald-400' : 'text-slate-300'
                            }`}
                          >
                            {sock.blocked ? 'BLOCKED' : sock.state}
                          </span>
                        </td>
                        <td className="px-3 py-3 align-top text-right">
                          <button
                            type="button"
                            onClick={() =>
                              requestProtectedAction(authCopy.modalGuestDesc, () =>
                                handleToggleSocketBlock(sock.id, sock.blocked)
                              )
                            }
                            className={`inline-flex items-center gap-1 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                              sock.blocked
                                ? 'border-slate-700 bg-[#0B1120] text-slate-200 hover:bg-slate-800'
                                : 'border-red-800/80 bg-red-950/35 text-red-200 hover:bg-red-950/65'
                            }`}
                          >
                            {isGuest && <Lock className="h-3 w-3" />}
                            <span>{sock.blocked ? 'Allow Rule' : 'Block Socket'}</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Tab: USB, Unsigned Drivers & Boot Integrity */}
          {activeTab === 'hardware' && (
            <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-5">
              <div className="border-b border-slate-800/80 pb-4">
                <h3 className="font-display text-base font-semibold text-slate-100">
                  {lang === 'km'
                    ? `ត្រួតពិនិត្យ USB, Kernel Driver & Firmware — ${device.name}`
                    : `USB BadUSB, Driver Signatures & Firmware Integrity — ${device.name}`}
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  {lang === 'km'
                    ? 'រកមើលឧបករណ៍ HID ក្លែងក្លាយ Driver គ្មានហត្ថលេខា (BYOVD) និងផ្ទៀងផ្ទាត់ Secure Boot / TPM / SIP។'
                    : 'Flag unverified USB HID devices, unsigned kernel drivers (BYOVD risk), and verify UEFI Secure Boot / TPM 2.0 / SIP status.'}
                </p>
              </div>

              <div className="mt-4 divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-[#0B1120]">
                {deviceHardware.map((hw) => (
                  <div
                    key={hw.id}
                    className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="min-w-0 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`font-semibold uppercase ${riskColorClass(hw.risk)}`}>
                          {hw.risk}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="font-mono text-sky-400">{hw.kind}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className={hw.signed ? 'text-emerald-400' : 'text-amber-400'}>
                          {hw.signed ? 'Signed / Attested' : 'Unsigned / Unverified'}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="capitalize text-slate-400">{hw.status}</span>
                      </div>
                      <p className="mt-1 font-mono text-sm font-semibold text-slate-100">
                        {hw.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Vendor: {hw.vendor} — {hw.detail}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {hw.status === 'blocked' ? (
                        <button
                          type="button"
                          onClick={() =>
                            requestProtectedAction(authCopy.modalGuestDesc, () =>
                              handleSetHardwareStatus(hw.id, 'trusted')
                            )
                          }
                          className="rounded-md border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                        >
                          Mark Trusted
                        </button>
                      ) : (
                        <>
                          {hw.status !== 'trusted' && (
                            <button
                              type="button"
                              onClick={() =>
                                requestProtectedAction(authCopy.modalGuestDesc, () =>
                                  handleSetHardwareStatus(hw.id, 'trusted')
                                )
                              }
                              className="rounded-md border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                            >
                              Trust
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              requestProtectedAction(authCopy.modalGuestDesc, () =>
                                handleSetHardwareStatus(hw.id, 'blocked')
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-red-800/80 bg-red-950/35 px-3 py-1.5 text-xs font-medium text-red-200 hover:bg-red-950/65 whitespace-nowrap"
                          >
                            {isGuest && <Lock className="h-3 w-3" />}
                            <span>Block Device</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Tab: Copy-Ready OS Forensic Commands */}
          {activeTab === 'commands' && (
            <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-5">
              <div className="border-b border-slate-800/80 pb-4">
                <h3 className="font-display text-base font-semibold text-slate-100">
                  {lang === 'km'
                    ? `ពាក្យបញ្ជា Forensic & ជួសជុល — ${copy.osNames[device.osFamily]}`
                    : `OS Forensic & Safe Remediation Commands — ${copy.osNames[device.osFamily]}`}
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  {lang === 'km'
                    ? 'Copy ទៅដំណើរការផ្ទាល់លើ Terminal / PowerShell ដែលមានការអនុញ្ញាត។'
                    : 'Run directly in an authorized local terminal or PowerShell session. Read-only checks do not modify system files.'}
                </p>
              </div>

              <div className="mt-4 divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-[#0B1120]">
                {deviceCommands.map((cmd) => (
                  <div
                    key={cmd.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-medium text-slate-100">
                          {lang === 'km' ? cmd.titleKm : cmd.titleEn}
                        </span>
                        <span
                          className={`font-mono text-[10px] uppercase ${
                            cmd.risk === 'read-only' ? 'text-emerald-400' : 'text-sky-400'
                          }`}
                        >
                          {cmd.risk}
                        </span>
                      </div>
                      <code className="mt-1.5 block overflow-x-auto rounded border border-slate-800 bg-[#111827] px-3 py-2 font-mono text-xs text-sky-300">
                        {cmd.command}
                      </code>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {lang === 'km' ? cmd.noteKm : cmd.noteEn}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyCommand(cmd.id, cmd.command)}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                    >
                      {copiedCmdId === cmd.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Clipboard className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Explicit File Deletion Permission Confirmation Dialog */}
      {pendingDeleteIds && pendingDeleteItems.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-confirm-title"
        >
          <div className="w-full max-w-lg rounded-xl border border-red-800/70 bg-[#0E1626] p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-700/50 bg-red-950/40">
                <AlertTriangle className="h-5 w-5 text-red-400" />
              </div>
              <div>
                <h3
                  id="delete-confirm-title"
                  className="font-display text-base font-semibold text-slate-50"
                >
                  {copy.confirmDeleteTitle}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {copy.confirmDeleteDesc}
                </p>
              </div>
            </div>

            <ul className="mt-4 max-h-56 space-y-2 overflow-y-auto rounded-md border border-slate-800 bg-[#0B1120] p-3 text-xs">
              {pendingDeleteItems.map((item) => (
                <li key={item.id} className="border-b border-slate-800/70 pb-2 last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-slate-100">{item.fileName}</span>
                    <span className={riskColorClass(item.riskLevel)}>
                      {copy.riskLabels[item.riskLevel]}
                    </span>
                  </div>
                  <p className="mt-0.5 break-all font-mono text-[11px] text-slate-400">
                    {item.filePath}
                  </p>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDeleteIds(null)}
                className="rounded-md border border-slate-700 bg-[#0B1120] px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
              >
                {copy.cancelBtn}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 rounded-md bg-red-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-red-400 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{copy.confirmDeleteBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
