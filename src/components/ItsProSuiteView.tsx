import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Cable,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  FileCheck2,
  Globe,
  Laptop,
  Play,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  Wrench,
} from 'lucide-react';
import { loadItsWorkspaceCloud, saveItsWorkspaceCloud } from '../lib/cloudSync';
import {
  BSOD_STOP_CODES,
  ITS_EFFECTIVENESS_REVIEWS,
  ITS_FIELD_PLAYBOOKS,
  ITS_REPAIR_ACTIONS,
  WINDOWS_CONSOLES,
  type ItsPermission,
} from '../lib/itsProData';
import {
  buildItsHtmlReport,
  buildItsTicketSummary,
  detectMagicBytes,
  inspectDownloadUrl,
  inspectFileExtensionTrap,
  searchItsRepairs,
  type MagicByteResult,
} from '../lib/itsProEngines';
import {
  loadLocalItsWorkspace,
  mergeItsWorkspaces,
  saveLocalItsWorkspace,
  type ItsWorkspaceState,
  type SavedCctvProfile,
} from '../lib/itsWorkspace';
import type { Language } from '../lib/types';
import { CrossPlatformToolkitPanel } from './CrossPlatformToolkitPanel';
import { DiagnosticImporterCard } from './DiagnosticImporterCard';
import { CctvSpecialistPanel, NetworkBasicPanel } from './ItsProNetworkCctvPanels';
import { ToolRunnerModal, type ToolRunRequest } from './ToolRunnerModal';

type ItsTab =
  | 'repairs'
  | 'linuxos'
  | 'desktop'
  | 'antihack'
  | 'netadmin'
  | 'netbasic'
  | 'cctv'
  | 'analysis';

type OsScriptTab = 'win' | 'linux' | 'mac';

function permClass(perm: ItsPermission): string {
  switch (perm) {
    case 'SAFE':
      return 'text-emerald-400';
    case 'SAFE/ADM':
      return 'text-sky-400';
    case 'ADMIN':
      return 'text-amber-400';
    case 'CYBER':
      return 'text-rose-400';
  }
}

async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function ItsProSuiteView({
  lang,
  technicianName,
  cloudUid = null,
}: {
  lang: Language;
  technicianName: string;
  cloudUid?: string | null;
}) {
  const isKm = lang === 'km';
  const [activeTab, setActiveTab] = useState<ItsTab>('repairs');

  // Persisted workspace state (localStorage for guests + Firestore merge/sync when signed in)
  const [workspace, setWorkspace] = useState<ItsWorkspaceState>(() => loadLocalItsWorkspace());
  const [syncStatus, setSyncStatus] = useState<'local' | 'syncing' | 'cloud'>(
    cloudUid ? 'syncing' : 'local'
  );
  const cloudHydratedForRef = useRef<string | null>(null);
  const skipNextCloudPushRef = useRef(false);

  const checkedIds = workspace.checkedRepairIds;

  // 43 Quick Repairs state
  const [repairQuery, setRepairQuery] = useState('');
  const [permFilter, setPermFilter] = useState<'ALL' | ItsPermission>('ALL');
  const [osTab, setOsTab] = useState<OsScriptTab>('win');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [ticketCopied, setTicketCopied] = useState(false);
  const [runRequest, setRunRequest] = useState<ToolRunRequest | null>(null);

  // Desktop & BSOD state
  const [bsodQuery, setBsodQuery] = useState('');

  // Anti-Hack Shield state
  const [fileNameInput, setFileNameInput] = useState('invoice_2026.pdf.exe');
  const [urlInput, setUrlInput] = useState('https://github.com/org/repo/releases');
  const [sha256Output, setSha256Output] = useState('');
  const [sha256SourceName, setSha256SourceName] = useState('');
  const [magicResult, setMagicResult] = useState<MagicByteResult | null>(null);
  const [hashTextInput, setHashTextInput] = useState('');

  // Network Admin live DNS-over-HTTPS + latency check
  const [dnsDomain, setDnsDomain] = useState('cloudflare.com');
  const [dnsType, setDnsType] = useState<'A' | 'AAAA' | 'MX' | 'TXT' | 'NS'>('A');
  const [dnsLoading, setDnsLoading] = useState(false);
  const [dnsRecords, setDnsRecords] = useState<Array<{ name: string; type: number; data: string; TTL: number }>>([]);
  const [dnsError, setDnsError] = useState<string | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [latencyTesting, setLatencyTesting] = useState(false);
  const [subnetPrefix, setSubnetPrefix] = useState('192.168.1');

  // Always save workspace locally
  useEffect(() => {
    saveLocalItsWorkspace(workspace);
  }, [workspace]);

  // Hydrate & merge from Firestore when signed in
  useEffect(() => {
    if (!cloudUid) {
      cloudHydratedForRef.current = null;
      setSyncStatus('local');
      return;
    }
    if (cloudHydratedForRef.current === cloudUid) return;
    let cancelled = false;
    setSyncStatus('syncing');
    void loadItsWorkspaceCloud(cloudUid)
      .then((remote) => {
        if (cancelled) return;
        cloudHydratedForRef.current = cloudUid;
        if (remote) {
          skipNextCloudPushRef.current = true;
          setWorkspace((prev) => mergeItsWorkspaces(prev, remote));
        }
        setSyncStatus('cloud');
      })
      .catch(() => {
        if (!cancelled) setSyncStatus('local');
      });
    return () => {
      cancelled = true;
    };
  }, [cloudUid]);

  // Debounced cloud sync on changes after hydration
  useEffect(() => {
    if (!cloudUid || cloudHydratedForRef.current !== cloudUid) return;
    if (skipNextCloudPushRef.current) {
      skipNextCloudPushRef.current = false;
      return;
    }
    setSyncStatus('syncing');
    const timer = window.setTimeout(() => {
      void saveItsWorkspaceCloud(cloudUid, workspace)
        .then(() => setSyncStatus('cloud'))
        .catch(() => setSyncStatus('local'));
    }, 650);
    return () => window.clearTimeout(timer);
  }, [cloudUid, workspace]);

  const mutateWorkspace = (updater: (prev: ItsWorkspaceState) => ItsWorkspaceState) => {
    const now = new Date().toISOString();
    setWorkspace((prev) => ({ ...updater(prev), updatedAt: now }));
  };

  const filteredRepairs = useMemo(
    () => searchItsRepairs(ITS_REPAIR_ACTIONS, repairQuery, permFilter),
    [repairQuery, permFilter]
  );

  const filteredBsod = useMemo(() => {
    const q = bsodQuery.trim().toLowerCase();
    if (!q) return BSOD_STOP_CODES;
    return BSOD_STOP_CODES.filter((b) =>
      `${b.code} ${b.hex} ${b.causeEn} ${b.causeKm} ${b.fixEn} ${b.fixKm}`.toLowerCase().includes(q)
    );
  }, [bsodQuery]);

  const extTrapResult = useMemo(() => inspectFileExtensionTrap(fileNameInput), [fileNameInput]);
  const urlRiskResult = useMemo(() => inspectDownloadUrl(urlInput), [urlInput]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard blocked
    }
  };

  const toggleChecked = (id: string) => {
    mutateWorkspace((prev) => ({
      ...prev,
      checkedRepairIds: prev.checkedRepairIds.includes(id)
        ? prev.checkedRepairIds.filter((item) => item !== id)
        : [...prev.checkedRepairIds, id].slice(0, 50),
    }));
  };

  const handleSaveTicketHistory = () => {
    const summary = buildItsTicketSummary(ITS_REPAIR_ACTIONS, checkedIds, 'Workstation');
    mutateWorkspace((prev) => ({
      ...prev,
      tickets: [
        {
          id: `TKT-${Date.now().toString(36).toUpperCase()}`,
          hostLabel: 'Workstation',
          actionCount: checkedIds.length,
          summary,
          createdAt: new Date().toISOString(),
        },
        ...prev.tickets,
      ].slice(0, 20),
    }));
  };

  const handleDeleteTicket = (id: string) => {
    mutateWorkspace((prev) => ({
      ...prev,
      tickets: prev.tickets.filter((t) => t.id !== id),
    }));
  };

  const handleSaveSubnetPreset = (label: string, cidr: string) => {
    mutateWorkspace((prev) => ({
      ...prev,
      subnetPresets: [
        {
          id: `SUB-${Date.now().toString(36).toUpperCase()}`,
          label,
          cidr,
          updatedAt: new Date().toISOString(),
        },
        ...prev.subnetPresets,
      ].slice(0, 15),
    }));
  };

  const handleDeleteSubnetPreset = (id: string) => {
    mutateWorkspace((prev) => ({
      ...prev,
      subnetPresets: prev.subnetPresets.filter((p) => p.id !== id),
    }));
  };

  const handleSaveCctvProfile = (profile: Omit<SavedCctvProfile, 'id' | 'updatedAt'>) => {
    mutateWorkspace((prev) => ({
      ...prev,
      cctvProfiles: [
        {
          ...profile,
          id: `CCTV-${Date.now().toString(36).toUpperCase()}`,
          updatedAt: new Date().toISOString(),
        },
        ...prev.cctvProfiles,
      ].slice(0, 15),
    }));
  };

  const handleDeleteCctvProfile = (id: string) => {
    mutateWorkspace((prev) => ({
      ...prev,
      cctvProfiles: prev.cctvProfiles.filter((c) => c.id !== id),
    }));
  };

  const handleCopyTicket = async () => {
    const text = buildItsTicketSummary(ITS_REPAIR_ACTIONS, checkedIds, 'Workstation');
    try {
      await navigator.clipboard.writeText(text);
      setTicketCopied(true);
      window.setTimeout(() => setTicketCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  const handleExportHtmlReport = () => {
    const html = buildItsHtmlReport(ITS_REPAIR_ACTIONS, checkedIds, {
      hostLabel: 'Workstation',
      technician: technicianName || 'IT Technician',
    });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cyberverse-its-report-${new Date().toISOString().slice(0, 10)}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileHash = async (file: File | undefined) => {
    if (!file) return;
    setFileNameInput(file.name);
    const buf = await file.arrayBuffer();
    const headerBytes = new Uint8Array(buf.slice(0, 64));
    setMagicResult(detectMagicBytes(headerBytes, file.name));
    const hex = await computeSha256Hex(buf);
    setSha256SourceName(`${file.name} (${(file.size / 1024).toFixed(1)} KB)`);
    setSha256Output(hex);
  };

  const handleTestSpoofedMzSample = async () => {
    const fakeBytes = new Uint8Array([
      0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00,
      0x04, 0x00, 0x00, 0x00, 0xff, 0xff, 0x00, 0x00,
    ]);
    const sampleName = 'payroll_statement_2026.pdf';
    setFileNameInput(sampleName);
    setMagicResult(detectMagicBytes(fakeBytes, sampleName));
    const hex = await computeSha256Hex(fakeBytes.buffer);
    setSha256SourceName(`${sampleName} (Synthetic MZ Header Test)`);
    setSha256Output(hex);
  };

  const handleTextHash = async () => {
    if (!hashTextInput) return;
    const encoded = new TextEncoder().encode(hashTextInput);
    setMagicResult(null);
    const hex = await computeSha256Hex(encoded.buffer);
    setSha256SourceName('Text / Script Snippet');
    setSha256Output(hex);
  };

  const handleRunDnsLookup = async () => {
    const clean = dnsDomain.trim().replace(/^https?:\/\//, '').split('/')[0];
    if (!clean) return;
    setDnsLoading(true);
    setDnsError(null);
    setDnsRecords([]);
    try {
      const resp = await fetch(
        `https://dns.google/resolve?name=${encodeURIComponent(clean)}&type=${dnsType}`
      );
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = (await resp.json()) as {
        Answer?: Array<{ name: string; type: number; data: string; TTL: number }>;
        Status?: number;
      };
      if (json.Answer && json.Answer.length > 0) {
        setDnsRecords(json.Answer);
      } else {
        setDnsError(isKm ? 'មិនមាន Record ត្រូវគ្នាទេ។' : `No ${dnsType} records returned (DNS status ${json.Status ?? 0}).`);
      }
    } catch (err) {
      setDnsError(err instanceof Error ? err.message : 'DNS query failed');
    } finally {
      setDnsLoading(false);
    }
  };

  const handleLatencyTest = async () => {
    setLatencyTesting(true);
    const t0 = performance.now();
    try {
      await fetch('https://dns.google/resolve?name=example.com&type=A', { cache: 'no-store' });
      setLatencyMs(Math.round(performance.now() - t0));
    } catch {
      setLatencyMs(-1);
    } finally {
      setLatencyTesting(false);
    }
  };

  const tabs: Array<{ id: ItsTab; labelEn: string; labelKm: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'repairs', labelEn: '43 Quick Repairs', labelKm: 'ជួសជុល 43 មុខ', icon: Wrench },
    { id: 'linuxos', labelEn: 'All Linux & OS', labelKm: 'Linux & គ្រប់ OS', icon: Terminal },
    { id: 'desktop', labelEn: 'Desktop & BSOD', labelKm: 'Desktop & BSOD', icon: Laptop },
    { id: 'antihack', labelEn: 'Anti-Hack Shield', labelKm: 'Anti-Hack Shield', icon: ShieldAlert },
    { id: 'netadmin', labelEn: 'Network & Consoles', labelKm: 'បណ្តាញ & Consoles', icon: Terminal },
    { id: 'netbasic', labelEn: 'Subnet & RJ45', labelKm: 'Subnet & RJ45', icon: Cable },
    { id: 'cctv', labelEn: 'CCTV & IP Cam', labelKm: 'CCTV & កាមេរ៉ា', icon: Camera },
    { id: 'analysis', labelEn: 'Analysis & Guides', labelKm: 'វិភាគប្រសិទ្ធភាព', icon: Sparkles },
  ];

  const desktopLifesavers = [
    {
      id: 'wifi-keys',
      titleEn: 'Reveal Saved Wi-Fi Passwords',
      titleKm: 'មើលពាក្យសម្ងាត់ Wi-Fi ដែលបានរក្សាទុក',
      cmd: 'netsh wlan show profiles | Select-String "All User Profile" | ForEach-Object { $n = ($_ -split ":")[1].Trim(); $p = (netsh wlan show profile name="$n" key=clear | Select-String "Key Content"); "$n -> $p" }',
    },
    {
      id: 'slow-hogs',
      titleEn: 'Top 15 CPU & RAM Hogs (Slow PC)',
      titleKm: 'រកមើលកម្មវិធីស៊ី RAM & CPU ខ្ពស់',
      cmd: 'Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 15 Name,Id,@{N="RAM_MB";E={[math]::Round($_.WorkingSet64/1MB,1)}},CPU | Format-Table -AutoSize',
    },
    {
      id: 'serial-bitlocker',
      titleEn: 'Serial, BIOS, BitLocker & Windows License',
      titleKm: 'Serial, BIOS, BitLocker & License Key',
      cmd: 'Get-CimInstance Win32_BIOS | Select-Object SerialNumber,SMBIOSBIOSVersion; manage-bde -status C:; (Get-CimInstance SoftwareLicensingService).OA3xOriginalProductKey',
    },
    {
      id: 'domain-entra',
      titleEn: 'AD Domain & Entra ID (Azure AD) Status',
      titleKm: 'ស្ថានភាព Domain & Entra ID (Azure AD)',
      cmd: 'dsregcmd /status | Select-String "AzureAdJoined|DomainJoined|DeviceAuthStatus"',
    },
  ];

  const lanScanCmd = `1..254 | ForEach-Object -Parallel { $ip = "${subnetPrefix}.$_"; if (Test-Connection $ip -Count 1 -Quiet -TimeoutSeconds 1) { [pscustomobject]@{ IP = $ip; Alive = $true } } } -ThrottleLimit 64`;

  return (
    <div className="space-y-6">
      {/* Header Hero Strip */}
      <section className="lg-glass rounded-[24px] p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-medium text-sky-400">
              {isKm
                ? 'CyberVerse Field Ops · Zero-Data-Loss SafetyGuard'
                : 'CyberVerse Field Ops · Zero-Data-Loss SafetyGuard'}
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-50 sm:text-2xl">
              {isKm
                ? 'មជ្ឈមណ្ឌលបច្ចេកទេស & ប្រតិបត្តិការប្រព័ន្ធ'
                : 'System Command Hub'}
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-400 sm:text-sm">
              {isKm
                ? 'ប្រមូលផ្ដុំឧបករណ៍ជួសជុល 43 មុខ, BSOD, SHA-256 Anti-Hack, IPv4 Subnet/RJ45, RTSP/HDD/PoE CCTV និងការវិភាគប្រសិទ្ធភាពពិតនៅកន្លែងតែមួយ។'
                : 'All 43 safe repairs, BSOD stop codes, browser-native SHA-256 & double-extension defense, IPv4 CIDR/RJ45 tools, live DNS, and CCTV calculators in one organized Liquid Glass suite.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-[11px] font-mono text-slate-400 mr-1 whitespace-nowrap">
              {syncStatus === 'cloud'
                ? isKm
                  ? 'Synced លើ Cloud'
                  : 'Cloud synced'
                : syncStatus === 'syncing'
                  ? isKm
                    ? 'កំពុង Sync...'
                    : 'Syncing...'
                  : isKm
                    ? 'រក្សាទុកក្នុងម៉ាស៊ីន'
                    : 'Saved locally'}
            </span>
            <button
              type="button"
              onClick={handleSaveTicketHistory}
              className="lg-glass-button inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-100 whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5 text-emerald-400" />
              <span>{isKm ? 'រក្សាទុក Ticket' : 'Save Ticket'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyTicket}
              className="lg-glass-button inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-100 whitespace-nowrap"
            >
              {ticketCopied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <ClipboardCheck className="h-3.5 w-3.5 text-sky-400" />}
              <span>{ticketCopied ? (isKm ? 'បានចម្លង Ticket' : 'Ticket Copied') : isKm ? `ចម្លង Ticket (${checkedIds.length})` : `Copy Ticket (${checkedIds.length})`}</span>
            </button>
            <button
              type="button"
              onClick={handleExportHtmlReport}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isKm ? 'របាយការណ៍ HTML' : 'Export HTML Report'}</span>
            </button>
          </div>
        </div>

        {/* Liquid Glass Segmented Tab Bar */}
        <div
          role="tablist"
          aria-label={isKm ? 'ម៉ូឌុលមជ្ឈមណ្ឌលបច្ចេកទេស' : 'System Command Hub Modules'}
          className="mt-5 flex gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-slate-950/35 p-1.5"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-sky-500/20 text-sky-200 ring-1 ring-inset ring-sky-400/40 shadow-sm'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{isKm ? tab.labelKm : tab.labelEn}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 1. 43 QUICK REPAIRS */}
      {activeTab === 'repairs' && (
        <section className="space-y-4">
          <div className="lg-glass flex flex-col gap-3 rounded-[22px] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={repairQuery}
                onChange={(e) => setRepairQuery(e.target.value)}
                placeholder={
                  isKm
                    ? 'ស្វែងរក: printer, wifi, rdp, teams, dns, chkdsk...'
                    : 'Search 43 repairs: printer, wifi, rdp, teams, dns, chkdsk...'
                }
                className="lg-glass-input w-full rounded-xl py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400/50"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-white/10 bg-slate-950/35 p-0.5">
                {(['ALL', 'SAFE', 'SAFE/ADM', 'ADMIN', 'CYBER'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPermFilter(p)}
                    aria-pressed={permFilter === p}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      permFilter === p
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <div className="inline-flex rounded-xl border border-white/10 bg-slate-950/35 p-0.5">
                {([
                  { id: 'win', label: 'Win PS' },
                  { id: 'linux', label: 'Linux' },
                  { id: 'mac', label: 'macOS' },
                ] as const).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setOsTab(o.id)}
                    aria-pressed={osTab === o.id}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      osTab === o.id
                        ? 'bg-slate-700/80 text-white'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="px-1 text-xs text-slate-400 tabular-nums">
            {filteredRepairs.length} / {ITS_REPAIR_ACTIONS.length} {isKm ? 'មុខងារ' : 'actions'} ·{' '}
            {checkedIds.length} {isKm ? 'បានជ្រើសសម្រាប់ Ticket / Report' : 'selected for ticket/report'}
          </p>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {filteredRepairs.map((item) => {
              const activeCmd =
                osTab === 'linux' && item.linuxCmd
                  ? item.linuxCmd
                  : osTab === 'mac' && item.macCmd
                    ? item.macCmd
                    : item.winCmd;
              const isFallbackWin =
                (osTab === 'linux' && !item.linuxCmd) || (osTab === 'mac' && !item.macCmd);
              const checked = checkedIds.includes(item.id);
              return (
                <article
                  key={item.id}
                  className={`lg-glass flex flex-col justify-between rounded-[20px] p-4 transition-all ${
                    checked ? 'ring-1 ring-sky-400/50' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex min-w-0 cursor-pointer items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleChecked(item.id)}
                          className="mt-1 h-4 w-4 rounded accent-sky-400 shrink-0"
                        />
                        <span className="min-w-0">
                          <span className="block text-[11px] font-mono text-slate-400">
                            #{item.num} ·{' '}
                            <span className={permClass(item.permission)}>{item.permission}</span> ·{' '}
                            {item.category}
                          </span>
                          <h3 className="mt-0.5 font-display text-sm font-semibold text-slate-100">
                            {isKm ? item.titleKm : item.titleEn}
                          </h3>
                        </span>
                      </label>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setRunRequest({
                              id: item.id,
                              title: isKm ? item.titleKm : item.titleEn,
                              summary: isKm ? item.summaryKm : item.summaryEn,
                              command: activeCmd,
                              osLabel:
                                osTab === 'linux' && !isFallbackWin
                                  ? 'Linux (Bash)'
                                  : osTab === 'mac' && !isFallbackWin
                                    ? 'macOS (Zsh)'
                                    : 'Windows (PowerShell)',
                              scriptExt:
                                osTab === 'linux' && !isFallbackWin
                                  ? 'sh'
                                  : osTab === 'mac' && !isFallbackWin
                                    ? 'command'
                                    : 'ps1',
                              permission: item.permission,
                              safetyNote: isKm ? item.safetyNoteKm : item.safetyNoteEn,
                            })
                          }
                          aria-label={`Run ${item.titleEn}`}
                          className="inline-flex items-center gap-1 rounded-xl bg-sky-500 px-2.5 py-1.5 text-[11px] font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
                        >
                          <Play className="h-3 w-3 fill-current" />
                          <span>{isKm ? 'ដំណើរការ' : 'Run'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(item.id, activeCmd)}
                          aria-label={`Copy command for ${item.titleEn}`}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-700/60 bg-slate-900/55 px-2 py-1.5 text-[11px] font-medium text-slate-200 transition-colors hover:border-sky-400/50 hover:text-sky-300"
                        >
                          {copiedId === item.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      {isKm ? item.summaryKm : item.summaryEn}
                    </p>
                  </div>

                  <div className="mt-3 space-y-2">
                    <pre className="lg-glass-subtle overflow-x-auto whitespace-pre rounded-xl px-3 py-2 font-mono text-[11px] text-sky-300">
                      {activeCmd}
                    </pre>
                    <p className="text-[11px] text-slate-400">
                      {isFallbackWin && (
                        <span className="mr-1.5 text-amber-400">(Windows PS command)</span>
                      )}
                      {isKm ? item.safetyNoteKm : item.safetyNoteEn}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          {workspace.tickets.length > 0 && (
            <section className="lg-glass rounded-[22px] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  {isKm ? `ប្រវត្តិ Ticket (${workspace.tickets.length})` : `Saved Ticket History (${workspace.tickets.length})`}
                </h3>
                <span className="text-[11px] text-slate-400">
                  {cloudUid ? (isKm ? 'Sync លើ Cloud' : 'Cloud synced') : (isKm ? 'Local browser' : 'Stored locally')}
                </span>
              </div>
              <div className="mt-3 divide-y divide-slate-800/50">
                {workspace.tickets.slice(0, 6).map((t) => (
                  <div key={t.id} className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-sky-400">
                        {t.id} · {t.actionCount} {isKm ? 'សកម្មភាព' : 'actions'} ·{' '}
                        <span className="text-slate-400">{t.createdAt.slice(0, 16).replace('T', ' ')}</span>
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-300">{t.summary.replace(/\n/g, ' · ')}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleCopy(t.id, t.summary)}
                        className="lg-glass-button rounded-lg px-2.5 py-1 text-[11px] text-slate-200"
                      >
                        {copiedId === t.id ? (isKm ? 'បានចម្លង' : 'Copied') : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTicket(t.id)}
                        aria-label={`Delete ticket ${t.id}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </section>
      )}

      {/* 2. DESKTOP & BSOD */}
      {activeTab === 'desktop' && (
        <div className="space-y-6">
          <DiagnosticImporterCard lang={lang} />
          <section className="lg-glass rounded-[22px] p-5 sm:p-6">
            <h3 className="font-display text-base font-semibold text-slate-100">
              {isKm ? 'ឧបករណ៍សង្គ្រោះ Desktop & Wi-Fi Keys' : 'Workplace Lifesavers & Asset Diagnostics'}
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {desktopLifesavers.map((item) => (
                <div key={item.id} className="lg-glass-subtle rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-100">
                      {isKm ? item.titleKm : item.titleEn}
                    </h4>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setRunRequest({
                            id: item.id,
                            title: isKm ? item.titleKm : item.titleEn,
                            summary: isKm
                              ? 'ពាក្យបញ្ជាពិនិត្យព័ត៌មានប្រព័ន្ធ (Read-Only) ដោយសុវត្ថិភាពលើ Windows។'
                              : 'Read-only Windows PowerShell diagnostic command.',
                            command: item.cmd,
                            osLabel: 'Windows (PowerShell)',
                            scriptExt: 'ps1',
                            permission: 'SAFE/ADM',
                            safetyNote: isKm
                              ? 'មិនលុបឬកែប្រែឯកសារឡើយ — គ្រាន់តែបង្ហាញលទ្ធផលក្នុង Terminal។'
                              : 'Read-only query. Makes zero destructive changes to files or settings.',
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-xl bg-sky-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-sky-400 whitespace-nowrap"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        <span>{isKm ? 'ដំណើរការ' : 'Run'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(item.id, item.cmd)}
                        aria-label={`Copy ${item.titleEn}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-700/60 bg-slate-900/55 px-2 py-1 text-[11px] text-slate-200 hover:border-sky-400/50 hover:text-sky-300"
                      >
                        {copiedId === item.id ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                  <pre className="overflow-x-auto whitespace-pre rounded-xl bg-slate-950/55 px-3 py-2 font-mono text-[11px] text-sky-300">
                    {item.cmd}
                  </pre>
                </div>
              ))}
            </div>
          </section>

          <section className="lg-glass rounded-[22px] p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="font-display text-base font-semibold text-slate-100">
                {isKm ? 'ស្វែងរកកូដអេក្រង់ខៀវ (BSOD Stop Codes)' : 'BSOD Stop Code Lookup'}
              </h3>
              <input
                type="text"
                value={bsodQuery}
                onChange={(e) => setBsodQuery(e.target.value)}
                placeholder="MEMORY_MANAGEMENT, 0x0000001A..."
                className="lg-glass-input w-full sm:w-72 rounded-xl px-3.5 py-2 font-mono text-xs text-slate-100"
              />
            </div>

            <div className="mt-4 divide-y divide-slate-800/50">
              {filteredBsod.map((b) => (
                <div key={b.hex} className="py-3.5 first:pt-1 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-xs font-semibold text-slate-100 sm:text-sm">
                      {b.code} <span className="text-sky-400">({b.hex})</span> ·{' '}
                      <span
                        className={
                          b.severity === 'critical'
                            ? 'text-red-400'
                            : b.severity === 'high'
                              ? 'text-amber-400'
                              : 'text-sky-400'
                        }
                      >
                        {b.severity}
                      </span>
                    </p>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setRunRequest({
                            id: `bsod-${b.hex}`,
                            title: `${b.code} (${b.hex})`,
                            summary: isKm ? b.causeKm : b.causeEn,
                            command: b.command,
                            osLabel: 'Windows (Admin PowerShell)',
                            scriptExt: 'ps1',
                            permission: 'ADMIN',
                            safetyNote: isKm ? b.fixKm : b.fixEn,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-xl bg-sky-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-sky-400 whitespace-nowrap"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        <span>{isKm ? 'ដំណើរការ' : 'Run Fix'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(b.hex, b.command)}
                        aria-label={`Copy fix for ${b.code}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-700/60 bg-slate-900/55 px-2 py-1 text-[11px] text-slate-200 hover:border-sky-400/50 hover:text-sky-300"
                      >
                        {copiedId === b.hex ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">{isKm ? b.causeKm : b.causeEn}</p>
                  <p className="mt-0.5 text-xs text-emerald-400/90">{isKm ? b.fixKm : b.fixEn}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* 3. ANTI-HACK SHIELD */}
      {activeTab === 'antihack' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Real Browser SHA-256 File Verifier */}
            <section className="lg-glass rounded-[22px] p-5 sm:p-6">
              <h3 className="flex items-center gap-2 font-display text-base font-semibold text-slate-100">
                <FileCheck2 className="h-4 w-4 text-sky-400" />
                <span>{isKm ? 'ពិនិត្យ SHA-256 ផ្ទាល់ក្នុង Browser' : 'Local SHA-256 File & Text Verifier'}</span>
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                {isKm
                  ? 'ឯកសារត្រូវបានគណនាក្នុងម៉ាស៊ីនផ្ទាល់ (Web Crypto API) — មិន Upload ទៅ Server ឡើយ។'
                  : '100% private client-side hashing via Web Crypto API — zero file upload.'}
              </p>

              <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-sky-400/40 bg-sky-500/5 p-5 text-center transition-colors hover:bg-sky-500/10">
                <ShieldCheck className="h-6 w-6 text-sky-400" />
                <span className="mt-2 text-xs font-medium text-slate-100">
                  {isKm ? 'ជ្រើសរើសឯកសារដើម្បីពិនិត្យ SHA-256 & Magic Bytes' : 'Select any file to verify SHA-256 & Magic Bytes'}
                </span>
                <input
                  type="file"
                  className="sr-only"
                  onChange={(e) => void handleFileHash(e.target.files?.[0])}
                />
              </label>

              <div className="mt-2.5 flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleTestSpoofedMzSample()}
                  className="lg-glass-button rounded-xl px-3 py-1.5 text-[11px] font-medium text-amber-300 whitespace-nowrap"
                >
                  {isKm ? 'តេស្តឯកសារ PDF ក្លែងបន្លំ (MZ Header)' : 'Test Fake PDF (MZ Header)'}
                </button>
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={hashTextInput}
                  onChange={(e) => setHashTextInput(e.target.value)}
                  placeholder={isKm ? 'ឬបិទភ្ជាប់អត្ថបទ / Script...' : 'Or paste text / script snippet...'}
                  className="lg-glass-input flex-1 rounded-xl px-3 py-2 text-xs text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => void handleTextHash()}
                  className="rounded-xl bg-sky-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 shrink-0"
                >
                  Hash
                </button>
              </div>

              {magicResult && (
                <div
                  className={`mt-4 rounded-2xl border p-3.5 text-xs space-y-1 ${
                    magicResult.spoofed && magicResult.risk === 'critical'
                      ? 'border-red-500/45 bg-red-950/35'
                      : magicResult.spoofed
                        ? 'border-amber-500/45 bg-amber-950/30'
                        : 'lg-glass-subtle'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-100">
                      {isKm ? 'Magic Bytes ពិតប្រាកដ:' : 'Magic-Byte Inspection:'}{' '}
                      <span
                        className={
                          magicResult.risk === 'critical'
                            ? 'text-red-400'
                            : magicResult.risk === 'high'
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                        }
                      >
                        {magicResult.spoofed
                          ? `SPOOFED · ${magicResult.risk.toUpperCase()}`
                          : magicResult.risk.toUpperCase()}
                      </span>
                    </span>
                    <code className="font-mono text-[10px] text-slate-400">{magicResult.hexPreview}</code>
                  </div>
                  <p className="font-mono text-[11px] text-sky-300">{magicResult.detectedFormat}</p>
                  <p className="text-slate-200">{magicResult.explanation}</p>
                </div>
              )}

              {sha256Output && (
                <div className="mt-3 lg-glass-subtle rounded-2xl p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400">{sha256SourceName}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy('sha256', sha256Output)}
                      className="text-[11px] font-medium text-sky-400 hover:underline"
                    >
                      {copiedId === 'sha256' ? 'Copied' : 'Copy SHA-256'}
                    </button>
                  </div>
                  <code className="block break-all font-mono text-[11px] text-emerald-300">
                    {sha256Output}
                  </code>
                </div>
              )}
            </section>

            {/* Double Extension + URL Analyzer */}
            <section className="lg-glass rounded-[22px] p-5 sm:p-6 space-y-5">
              <div>
                <h3 className="flex items-center gap-2 font-display text-base font-semibold text-slate-100">
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  <span>{isKm ? 'រកមើលកន្ទុយក្លែងក្លាយ (.pdf.exe)' : 'Double-Extension & URL Trap Detector'}</span>
                </h3>
                <label className="mt-3 block text-xs text-slate-300">
                  <span>{isKm ? 'ឈ្មោះឯកសារសង្ស័យ' : 'Suspect Filename'}</span>
                  <input
                    type="text"
                    value={fileNameInput}
                    onChange={(e) => setFileNameInput(e.target.value)}
                    className="lg-glass-input mt-1 w-full rounded-xl px-3 py-2 font-mono text-xs text-slate-100"
                  />
                </label>
                <div className="mt-2.5 lg-glass-subtle rounded-2xl p-3 text-xs">
                  <p className="font-semibold text-slate-100">
                    Risk:{' '}
                    <span
                      className={
                        extTrapResult.risk === 'critical'
                          ? 'text-red-400'
                          : extTrapResult.risk === 'high'
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                      }
                    >
                      {extTrapResult.risk.toUpperCase()}
                    </span>
                  </p>
                  {extTrapResult.reasons.map((r) => (
                    <p key={r} className="mt-1 text-slate-300">{r}</p>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-700/40 pt-4">
                <label className="block text-xs text-slate-300">
                  <span>{isKm ? 'តំណភ្ជាប់ Download (URL)' : 'Download URL Analyzer'}</span>
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    className="lg-glass-input mt-1 w-full rounded-xl px-3 py-2 font-mono text-xs text-slate-100"
                  />
                </label>
                <div className="mt-2.5 lg-glass-subtle rounded-2xl p-3 text-xs">
                  <p className="font-semibold text-slate-100">
                    Risk:{' '}
                    <span
                      className={
                        urlRiskResult.risk === 'critical'
                          ? 'text-red-400'
                          : urlRiskResult.risk === 'high'
                            ? 'text-amber-400'
                            : urlRiskResult.risk === 'medium'
                              ? 'text-sky-400'
                              : 'text-emerald-400'
                      }
                    >
                      {urlRiskResult.risk.toUpperCase()}
                    </span>{' '}
                    {urlRiskResult.host && <span className="font-mono text-slate-400">· {urlRiskResult.host}</span>}
                  </p>
                  {urlRiskResult.reasons.map((r) => (
                    <p key={r} className="mt-1 text-slate-300">{r}</p>
                  ))}
                </div>
              </div>
            </section>
          </div>

          <section className="lg-glass rounded-[22px] p-5 sm:p-6">
            <h3 className="font-display text-base font-semibold text-slate-100">
              {isKm ? 'ពាក្យបញ្ជាការពារ & Outbound C2 Audit' : 'Hardening, Browser Audit & Outbound C2 Scripts'}
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {ITS_REPAIR_ACTIONS.filter((r) => r.permission === 'CYBER').map((r) => (
                <div key={r.id} className="lg-glass-subtle rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-100">{isKm ? r.titleKm : r.titleEn}</h4>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setRunRequest({
                            id: r.id,
                            title: isKm ? r.titleKm : r.titleEn,
                            summary: isKm ? r.summaryKm : r.summaryEn,
                            command: r.winCmd,
                            osLabel: 'Windows (PowerShell)',
                            scriptExt: 'ps1',
                            permission: r.permission,
                            safetyNote: isKm ? r.safetyNoteKm : r.safetyNoteEn,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-xl bg-sky-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-sky-400 whitespace-nowrap"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        <span>{isKm ? 'ដំណើរការ' : 'Run'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(r.id, r.winCmd)}
                        className="rounded-xl border border-slate-700/60 bg-slate-900/55 px-2 py-1 text-[11px] text-slate-200 hover:border-sky-400/50 hover:text-sky-300"
                      >
                        {copiedId === r.id ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                  <pre className="overflow-x-auto whitespace-pre rounded-xl bg-slate-950/55 px-3 py-2 font-mono text-[11px] text-sky-300">
                    {r.winCmd}
                  </pre>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* 4. NETWORK ADMIN & WINDOWS CONSOLES */}
      {activeTab === 'netadmin' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Live DNS-over-HTTPS Lookup */}
            <section className="lg-glass rounded-[22px] p-5 sm:p-6">
              <h3 className="flex items-center gap-2 font-display text-base font-semibold text-slate-100">
                <Globe className="h-4 w-4 text-sky-400" />
                <span>{isKm ? 'ពិនិត្យ DNS ផ្ទាល់ (DNS-over-HTTPS)' : 'Live DNS-over-HTTPS Lookup'}</span>
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                <input
                  type="text"
                  value={dnsDomain}
                  onChange={(e) => setDnsDomain(e.target.value)}
                  placeholder="cloudflare.com"
                  className="lg-glass-input flex-1 min-w-[160px] rounded-xl px-3 py-2 font-mono text-xs text-slate-100"
                />
                <select
                  value={dnsType}
                  onChange={(e) => setDnsType(e.target.value as typeof dnsType)}
                  className="lg-glass-input rounded-xl px-2.5 py-2 font-mono text-xs text-slate-100"
                >
                  {['A', 'AAAA', 'MX', 'TXT', 'NS'].map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={dnsLoading}
                  onClick={() => void handleRunDnsLookup()}
                  className="rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-60"
                >
                  {dnsLoading ? '...' : isKm ? 'ពិនិត្យ' : 'Lookup'}
                </button>
              </div>
              {dnsError && <p className="mt-3 text-xs text-amber-400">{dnsError}</p>}
              {dnsRecords.length > 0 && (
                <ul className="mt-3 divide-y divide-slate-800/50 text-xs">
                  {dnsRecords.map((rec, i) => (
                    <li key={`${rec.data}-${i}`} className="flex items-center justify-between gap-3 py-2">
                      <span className="break-all font-mono text-sky-300">{rec.data}</span>
                      <span className="font-mono text-[11px] text-slate-400 shrink-0">TTL {rec.TTL}s</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-700/40 pt-4">
                <span className="text-xs text-slate-300">
                  {isKm ? 'តេស្តល្បឿនឆ្លើយតប (Latency)' : 'HTTPS Endpoint Latency Check'}:{' '}
                  <strong className="font-mono text-sky-400">
                    {latencyMs === null ? '—' : latencyMs < 0 ? 'Failed' : `${latencyMs} ms`}
                  </strong>
                </span>
                <button
                  type="button"
                  disabled={latencyTesting}
                  onClick={() => void handleLatencyTest()}
                  className="lg-glass-button rounded-xl px-3 py-1.5 text-xs font-medium text-slate-100"
                >
                  {latencyTesting ? '...' : isKm ? 'តេស្តឥឡូវ' : 'Ping Check'}
                </button>
              </div>
            </section>

            {/* LAN /24 Scanner Generator */}
            <section className="lg-glass rounded-[22px] p-5 sm:p-6">
              <h3 className="flex items-center gap-2 font-display text-base font-semibold text-slate-100">
                <Terminal className="h-4 w-4 text-sky-400" />
                <span>{isKm ? 'បង្កើត Script ស្កេន LAN /24' : 'LAN /24 Subnet Sweep Script'}</span>
              </h3>
              <div className="mt-3 flex items-center gap-2">
                <input
                  type="text"
                  value={subnetPrefix}
                  onChange={(e) => setSubnetPrefix(e.target.value)}
                  placeholder="192.168.1"
                  className="lg-glass-input w-40 rounded-xl px-3 py-2 font-mono text-xs text-slate-100"
                />
                <span className="font-mono text-xs text-slate-400">.1 – .254</span>
                <div className="ml-auto flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setRunRequest({
                        id: `lan-scan-${subnetPrefix}`,
                        title: isKm ? `ស្កេន LAN ${subnetPrefix}.0/24` : `LAN Sweep ${subnetPrefix}.0/24`,
                        summary: isKm
                          ? 'ស្វែងរកឧបករណ៍សកម្មទាំងអស់លើ Subnet របស់អ្នកដោយប្រើ PowerShell 7។'
                          : 'Discover active hosts on your local /24 subnet using PowerShell 7 parallel ping.',
                        command: lanScanCmd,
                        osLabel: 'Windows (PowerShell 7)',
                        scriptExt: 'ps1',
                        permission: 'SAFE',
                        safetyNote: isKm
                          ? 'ស្កេនតែលើបណ្តាញផ្ទាល់ខ្លួនរបស់អ្នកដែលអ្នកមានសិទ្ធិគ្រប់គ្រង។'
                          : 'Only sweep networks you own or have explicit permission to diagnose.',
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 whitespace-nowrap"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>{isKm ? 'ដំណើរការ' : 'Run'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy('lan-scan', lanScanCmd)}
                    aria-label="Copy LAN sweep command"
                    className="rounded-xl border border-slate-700/60 bg-slate-900/55 px-2.5 py-1.5 text-xs text-slate-200 hover:border-sky-400/50 hover:text-sky-300"
                  >
                    {copiedId === 'lan-scan' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
              <pre className="mt-3 lg-glass-subtle overflow-x-auto whitespace-pre rounded-xl px-3 py-2.5 font-mono text-[11px] text-sky-300">
                {lanScanCmd}
              </pre>
              <p className="mt-2 text-[11px] text-slate-400">
                {isKm
                  ? 'ប្រើក្នុង PowerShell 7 លើម៉ាស៊ីនផ្ទាល់។'
                  : 'Run locally in PowerShell 7 to discover active hosts on your subnet.'}
              </p>
            </section>
          </div>

          <section className="lg-glass rounded-[22px] p-5 sm:p-6">
            <h3 className="font-display text-base font-semibold text-slate-100">
              {isKm ? 'ផ្ទាំងគ្រប់គ្រង Windows (.msc Consoles)' : 'Windows Management Consoles'}
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {WINDOWS_CONSOLES.map((c) => (
                <button
                  key={c.cmd}
                  type="button"
                  onClick={() => handleCopy(c.cmd, c.cmd)}
                  className="lg-glass-subtle flex flex-col items-start rounded-2xl p-3.5 text-left transition-all hover:border-sky-400/50"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <code className="font-mono text-xs font-semibold text-sky-400">{c.cmd}</code>
                    {copiedId === c.cmd ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-slate-500" />
                    )}
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-slate-100">
                    {isKm ? c.titleKm : c.titleEn}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {isKm ? c.purposeKm : c.purposeEn}
                  </p>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* 5. NETWORK BASIC */}
      {activeTab === 'netbasic' && (
        <NetworkBasicPanel
          lang={lang}
          savedPresets={workspace.subnetPresets}
          onSavePreset={handleSaveSubnetPreset}
          onDeletePreset={handleDeleteSubnetPreset}
        />
      )}

      {/* 6. CCTV & IP CAMERA */}
      {activeTab === 'cctv' && (
        <CctvSpecialistPanel
          lang={lang}
          savedProfiles={workspace.cctvProfiles}
          onSaveProfile={handleSaveCctvProfile}
          onDeleteProfile={handleDeleteCctvProfile}
        />
      )}

      {/* 7. EFFECTIVENESS ANALYSIS & FIELD PLAYBOOKS */}
      {activeTab === 'analysis' && (
        <div className="space-y-6">
          <section className="lg-glass rounded-[22px] p-5 sm:p-6">
            <h3 className="font-display text-base font-semibold text-slate-100">
              {isKm
                ? 'ការវិភាគប្រសិទ្ធភាពពិតប្រាកដ (Effectiveness Review)'
                : 'Honest Effectiveness & Real-World Usability Review'}
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              {isKm
                ? 'វាយតម្លៃដោយត្រង់ថាផ្នែកណាដំណើរការផ្ទាល់ក្នុង Browser 100% និងផ្នែកណាត្រូវការរត់ Script លើម៉ាស៊ីនពិត។'
                : 'Transparent engineering audit showing which modules run natively in the browser vs. generating elevated OS scripts.'}
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-slate-700/50 text-slate-400">
                  <tr>
                    <th className="py-2 pr-3 font-medium">{isKm ? 'ម៉ូឌុល' : 'Module'}</th>
                    <th className="py-2 pr-3 font-medium">{isKm ? 'របៀបដំណើរការ' : 'Execution'}</th>
                    <th className="py-2 pr-3 font-medium">{isKm ? 'ពិន្ទុពិត' : 'Score'}</th>
                    <th className="py-2 pr-3 font-medium">{isKm ? 'ចំណុចខ្លាំង' : 'Strength'}</th>
                    <th className="py-2 font-medium">{isKm ? 'ដែនកំណត់' : 'Limitation'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {ITS_EFFECTIVENESS_REVIEWS.map((rev) => (
                    <tr key={rev.id} className="align-top">
                      <td className="py-3 pr-3 font-semibold text-slate-100">
                        {isKm ? rev.moduleKm : rev.moduleEn}
                      </td>
                      <td className="py-3 pr-3 font-mono text-[11px] text-sky-400">
                        {rev.executionMode} · {isKm ? rev.privilegeKm : rev.privilegeEn}
                      </td>
                      <td className="py-3 pr-3 font-mono font-semibold tabular-nums text-emerald-400">
                        {rev.effectivenessScore}/5
                      </td>
                      <td className="py-3 pr-3 text-slate-300">
                        {isKm ? rev.strengthKm : rev.strengthEn}
                      </td>
                      <td className="py-3 text-slate-400">
                        {isKm ? rev.limitationKm : rev.limitationEn}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {ITS_FIELD_PLAYBOOKS.map((pb) => (
              <section key={pb.id} className="lg-glass rounded-[22px] p-5 sm:p-6">
                <h4 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-100 sm:text-base">
                  <CheckCircle2 className="h-4 w-4 text-sky-400" />
                  <span>{isKm ? pb.roleKm : pb.roleEn}</span>
                </h4>
                <ol className="mt-3 space-y-2.5 text-xs text-slate-300">
                  {(isKm ? pb.stepsKm : pb.stepsEn).map((step, i) => (
                    <li key={i} className="flex gap-2.5">
                      <span className="font-mono text-sky-400 shrink-0">{i + 1}.</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'linuxos' && (
        <CrossPlatformToolkitPanel
          lang={lang}
          onRunWithPermission={(req) => setRunRequest(req)}
        />
      )}

      <ToolRunnerModal
        request={runRequest}
        lang={lang}
        onClose={() => setRunRequest(null)}
      />
    </div>
  );
}
