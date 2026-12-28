import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BatteryCharging,
  Check,
  CheckCircle2,
  Clipboard,
  Cpu,
  Download,
  FileDown,
  FileSearch,
  HardDrive,
  Lock,
  PhoneCall,
  Plus,
  QrCode,
  Radio,
  ShieldCheck,
  Smartphone,
  Tablet,
  Terminal,
  Trash2,
  Upload,
  Usb,
  Volume2,
  Wifi,
  Wrench,
  X,
} from 'lucide-react';
import { RealDeviceHubCard } from './RealDeviceHubCard';
import { RealDevicePermissionsPanel } from './RealDevicePermissionsPanel';
import { UniversalMobileRepairPanel } from './UniversalMobileRepairPanel';
import { UsbDeviceDiagnosticsPanel } from './UsbDeviceDiagnosticsPanel';
import { WorkspaceSectionHeader } from './WorkspaceSectionHeader';
import {
  MOBILE_DIAGNOSTIC_CODES,
  readBrowserDeviceTelemetry,
  SIM_NETWORK_SECURITY_CHECKS,
} from '../lib/deepSecurityData';
import { downloadTextFile } from '../lib/incidentResponse';
import {
  analyzeMobileMessageOrUrl,
  buildMobileRepairCsv,
  computeMobileHardeningScore,
  inspectMobileBuffer,
  MOBILE_HARDENING_CHECKLIST,
  MOBILE_REPAIR_PLAYBOOKS,
  SAFE_ADB_COMMANDS,
  type MobileDeviceProfile,
  type MobileFileInspectionResult,
  type MobileLinkRiskResult,
  type MobileOsFamily,
  type MobilePermissionFinding,
} from '../lib/mobileEngine';
import { generateMobileRepairPdf } from '../lib/pdfExporter';
import { detectCurrentRealDevice } from '../lib/realDeviceDetector';
import { SOC_DEFENSE_HUBS } from '../lib/geoTelemetry';
import { SEASON_CATALOG, type SeasonThemeSpec } from '../lib/seasonEngine';
import type { LiveThreatIntelPayload } from '../lib/threatIntelLive';
import type { GeoAttackVector, Language } from '../lib/types';
import { MobileSpatialConsole } from './MobileSpatialConsole';
import {
  RealisticEarth3D,
  type GlobeArcLink,
  type GlobeNodeMarker,
} from './RealisticEarth3D';

interface MobileSecurityViewProps {
  devices: MobileDeviceProfile[];
  findings: MobilePermissionFinding[];
  completedRepairSteps: string[];
  completedHardeningIds: string[];
  lang: Language;
  activeSeason?: SeasonThemeSpec;
  liveIntel?: LiveThreatIntelPayload | null;
  geoVectors?: GeoAttackVector[];
  onClose?: () => void;
  onAuthorizeDevice: (deviceId: string) => void;
  onAddDevice?: (device: MobileDeviceProfile) => void;
  onRemoveDevice?: (deviceId: string) => void;
  onUpdateFindingStatus: (findingId: string, status: MobilePermissionFinding['status']) => void;
  onToggleRepairStep: (stepId: string) => void;
  onToggleHardeningItem: (itemId: string) => void;
  onOpenSavedWifi?: () => void;
}

type MobileTab =
  | 'usb'
  | 'diagnostics'
  | 'permissions'
  | 'universal'
  | 'live'
  | 'inspector'
  | 'playbooks'
  | 'adb'
  | 'codes'
  | 'scanner'
  | 'simnet'
  | 'hardening';

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function MobileSecurityView({
  devices,
  findings,
  completedRepairSteps,
  completedHardeningIds,
  lang,
  activeSeason = SEASON_CATALOG['kh-cool'],
  liveIntel = null,
  geoVectors = [],
  onClose,
  onAuthorizeDevice,
  onAddDevice,
  onRemoveDevice,
  onUpdateFindingStatus,
  onToggleRepairStep,
  onToggleHardeningItem,
  onOpenSavedWifi,
}: MobileSecurityViewProps) {
  const [viewMode, setViewMode] = useState<'spatial' | 'lab'>('spatial');
  const [activeTab, setActiveTab] = useState<MobileTab>('usb');
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(devices[0]?.id ?? '');
  const [consentChecked, setConsentChecked] = useState(false);
  const [addMobileOpen, setAddMobileOpen] = useState(false);
  const [newMobName, setNewMobName] = useState('');
  const [newMobModel, setNewMobModel] = useState('');
  const [newMobOs, setNewMobOs] = useState<MobileOsFamily>('ios');
  const [newMobVersion, setNewMobVersion] = useState('');
  const [detectingMob, setDetectingMob] = useState(false);

  // File inspector state
  const [fileBusy, setFileBusy] = useState(false);
  const [fileHash, setFileHash] = useState('');
  const [fileInspection, setFileInspection] = useState<MobileFileInspectionResult | null>(null);

  // Repair playbooks OS filter
  const [playbookOs, setPlaybookOs] = useState<MobileOsFamily>('ios');

  // ADB command state
  const [adbCategory, setAdbCategory] = useState<string>('All');
  const [copiedCmdId, setCopiedCmdId] = useState<string | null>(null);

  // QR / SMS phishing scanner state
  const [scanInput, setScanInput] = useState('');
  const [linkResult, setLinkResult] = useState<MobileLinkRiskResult | null>(null);
  const [qrStatus, setQrStatus] = useState('');

  // Hardening OS filter
  const [hardeningOs, setHardeningOs] = useState<MobileOsFamily>('ios');

  // Deep diagnostics & hardware test lab state
  const [codeOsFilter, setCodeOsFilter] = useState<'all' | MobileOsFamily>('all');
  const [pixelTestIndex, setPixelTestIndex] = useState<number | null>(null);
  const [speakerStatus, setSpeakerStatus] = useState<string>('');
  const [vibrateStatus, setVibrateStatus] = useState<string>('');
  const [touchCount, setTouchCount] = useState<number>(0);
  const [maxTouchSeen, setMaxTouchSeen] = useState<number>(0);
  const [simCheckedIds, setSimCheckedIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem('cyberverse_sim_checks_v1');
      return raw ? (JSON.parse(raw) as string[]) : ['sim-dns'];
    } catch {
      return ['sim-dns'];
    }
  });

  const liveTelemetry = useMemo(() => readBrowserDeviceTelemetry(), []);
  const pixelColors = [
    { name: 'Red', hex: '#EF4444' },
    { name: 'Green', hex: '#10B981' },
    { name: 'Blue', hex: '#3B82F6' },
    { name: 'White', hex: '#FFFFFF' },
    { name: 'Black', hex: '#020617' },
  ];

  const handleToggleSimCheck = (id: string) => {
    setSimCheckedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        window.localStorage.setItem('cyberverse_sim_checks_v1', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handlePlaySpeakerTest = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        setSpeakerStatus('Web Audio unavailable on this browser.');
        return;
      }
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.35);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.56);
      setSpeakerStatus('Playing 523Hz → 880Hz stereo test sweep...');
      window.setTimeout(() => {
        setSpeakerStatus('Speaker test tone completed.');
        void ctx.close();
      }, 650);
    } catch {
      setSpeakerStatus('Audio playback blocked — tap once and retry.');
    }
  };

  const handleVibrateTest = () => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      const ok = navigator.vibrate([120, 60, 120]);
      setVibrateStatus(ok ? 'Haptic pulse triggered!' : 'Vibration blocked or unsupported on this device.');
    } else {
      setVibrateStatus('Vibration API is only supported on Android/mobile browsers.');
    }
  };

  const selectedDevice = devices.find((d) => d.id === selectedDeviceId) ?? devices[0] ?? null;
  const deviceFindings = useMemo(
    () => (selectedDevice ? findings.filter((f) => f.deviceId === selectedDevice.id) : []),
    [findings, selectedDevice]
  );

  const handleDetectCurrentMobileDevice = async () => {
    if (!onAddDevice) return;
    setDetectingMob(true);
    try {
      const prof = await detectCurrentRealDevice();
      const osFamily: MobileOsFamily =
        prof.osFamily === 'ios' ? 'ios' : prof.osFamily === 'android' ? 'android' : 'other';
      const totalGb = prof.storageQuotaMb ? Math.round((prof.storageQuotaMb / 1024) * 10) / 10 : null;
      const usedGb = prof.storageUsageMb ? Math.round((prof.storageUsageMb / 1024) * 10) / 10 : null;
      const created: MobileDeviceProfile = {
        id: `MOB-LIVE-${Date.now().toString(36).toUpperCase()}`,
        name: `${prof.osLabel} (${prof.kind})`,
        model: `${prof.screenLabel} · ${prof.browserLabel}`,
        osFamily,
        osVersion: prof.osVersion ? `${prof.osLabel} ${prof.osVersion}` : prof.osLabel,
        latestOsVersion: prof.osVersion ? `${prof.osLabel} ${prof.osVersion}` : 'Browser Session',
        patchLagDays: null,
        authorized: true,
        rootedOrJailbroken: false,
        developerModeEnabled: false,
        unknownProfilesCount: 0,
        batteryHealthPct: prof.batteryPct ?? null,
        batteryCycles: null,
        storageUsedGb: usedGb,
        storageTotalGb: totalGb,
        backgroundDrainScore: null,
        lastCheckedAt: new Date().toISOString(),
      };
      onAddDevice(created);
      setSelectedDeviceId(created.id);
    } finally {
      setDetectingMob(false);
    }
  };

  const handleRegisterMobileForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddDevice || !newMobName.trim()) return;
    const created: MobileDeviceProfile = {
      id: `MOB-${Date.now().toString(36).toUpperCase()}`,
      name: newMobName.trim().slice(0, 80),
      model: (newMobModel.trim() || newMobOs.toUpperCase()).slice(0, 80),
      osFamily: newMobOs,
      osVersion: (newMobVersion.trim() || newMobOs.toUpperCase()).slice(0, 60),
      latestOsVersion: (newMobVersion.trim() || 'Verify via USB/OEM').slice(0, 60),
      patchLagDays: null,
      authorized: true,
      rootedOrJailbroken: false,
      developerModeEnabled: false,
      unknownProfilesCount: 0,
      batteryHealthPct: null,
      batteryCycles: null,
      storageUsedGb: null,
      storageTotalGb: null,
      backgroundDrainScore: null,
      lastCheckedAt: new Date().toISOString(),
    };
    onAddDevice(created);
    setSelectedDeviceId(created.id);
    setNewMobName('');
    setNewMobModel('');
    setNewMobVersion('');
    setAddMobileOpen(false);
  };

  const tabs: Array<{ id: MobileTab; labelEn: string; labelKm: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'usb', labelEn: 'Connect USB / Device', labelKm: 'ភ្ជាប់ទូរស័ព្ទ / USB', icon: Usb },
    { id: 'diagnostics', labelEn: 'Diagnostics & Audit', labelKm: 'ពិនិត្យ & សវនកម្ម', icon: Smartphone },
    { id: 'permissions', labelEn: 'Real Device Access', labelKm: 'សិទ្ធិឧបករណ៍ពិត', icon: Lock },
    { id: 'universal', labelEn: 'All Brands & iPad', labelKm: 'គ្រប់ម៉ូដែល & iPad', icon: Tablet },
    { id: 'live', labelEn: 'Live Device & Tests', labelKm: 'ឧបករណ៍ផ្ទាល់ & តេស្ត', icon: Cpu },
    { id: 'inspector', labelEn: 'APK / Profile Inspector', labelKm: 'ពិនិត្យ APK / Profile', icon: FileSearch },
    { id: 'playbooks', labelEn: 'Repair Playbooks', labelKm: 'មគ្គុទ្ទេសក៍ជួសជុល', icon: Wrench },
    { id: 'adb', labelEn: 'Safe ADB Commands', labelKm: 'ពាក្យបញ្ជា ADB', icon: Terminal },
    { id: 'codes', labelEn: 'Diagnostic Codes', labelKm: 'កូដតេស្តសម្ងាត់', icon: PhoneCall },
    { id: 'scanner', labelEn: 'QR & SMS Scanner', labelKm: 'ស្កេន QR & SMS', icon: QrCode },
    { id: 'simnet', labelEn: 'SIM-Swap & Wi-Fi', labelKm: 'ការពារ SIM & Wi-Fi', icon: Radio },
    { id: 'hardening', labelEn: 'Hardening & Export', labelKm: 'ពង្រឹង & របាយការណ៍', icon: ShieldCheck },
  ];

  const handleInspectFile = async (file: File) => {
    setFileBusy(true);
    setFileHash('');
    try {
      const buf = await file.arrayBuffer();
      const [hash, inspection] = await Promise.all([
        sha256Hex(buf),
        Promise.resolve(inspectMobileBuffer(file.name, new Uint8Array(buf))),
      ]);
      setFileHash(hash);
      setFileInspection(inspection);
    } finally {
      setFileBusy(false);
    }
  };

  const handleQrImageUpload = async (file: File) => {
    setQrStatus('');
    try {
      const DetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => {
            detect: (source: ImageBitmap) => Promise<Array<{ rawValue: string }>>;
          };
        }
      ).BarcodeDetector;
      if (!DetectorCtor) {
        setQrStatus(
          lang === 'km'
            ? 'Browser នេះមិនគាំទ្រការអានរូប QR ដោយស្វ័យប្រវត្តិទេ — សូម Paste URL/SMS ខាងក្រោម។'
            : 'Automatic QR image decoding is unavailable in this browser — paste the decoded URL or SMS below.'
        );
        return;
      }
      const bitmap = await createImageBitmap(file);
      const detector = new DetectorCtor({ formats: ['qr_code'] });
      const results = await detector.detect(bitmap);
      if (results.length === 0) {
        setQrStatus(lang === 'km' ? 'រកមិនឃើញ QR Code ក្នុងរូបភាពនេះទេ។' : 'No QR code detected in the selected image.');
        return;
      }
      const text = results[0].rawValue;
      setScanInput(text);
      setLinkResult(analyzeMobileMessageOrUrl(text));
      setQrStatus(lang === 'km' ? 'បានអាន QR Code ដោយជោគជ័យ!' : 'QR code decoded and analyzed locally.');
    } catch {
      setQrStatus(
        lang === 'km'
          ? 'មិនអាចអានរូបភាព QR បានទេ — សូមសាក Paste URL ផ្ទាល់។'
          : 'Could not decode QR image — paste the text or link directly below.'
      );
    }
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

  const handleExportCsv = () => {
    const csv = buildMobileRepairCsv(devices, findings, lang);
    downloadTextFile(`CyberVerse-Mobile-Repair-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8');
  };

  const handleExportPdf = () => {
    const scores: Record<string, number> = {
      ios: computeMobileHardeningScore('ios', completedHardeningIds).score,
      android: computeMobileHardeningScore('android', completedHardeningIds).score,
      other: computeMobileHardeningScore('other', completedHardeningIds).score,
    };
    generateMobileRepairPdf(devices, findings, scores);
  };

  const riskColor = (risk: string) => {
    if (risk === 'critical' || risk === 'high-risk') return 'text-red-400';
    if (risk === 'high' || risk === 'suspicious') return 'text-amber-400';
    if (risk === 'medium' || risk === 'caution') return 'text-sky-400';
    return 'text-emerald-400';
  };

  const osLabel = (os: MobileOsFamily) => {
    if (os === 'ios') return 'iOS';
    if (os === 'android') return 'Android';
    return lang === 'km' ? 'OS ផ្សេងៗ' : 'Other OS';
  };

  const hardeningSummary = computeMobileHardeningScore(hardeningOs, completedHardeningIds);
  const filteredPlaybooks = MOBILE_REPAIR_PLAYBOOKS.filter((p) => p.osFamily === playbookOs);
  const filteredAdb =
    adbCategory === 'All'
      ? SAFE_ADB_COMMANDS
      : SAFE_ADB_COMMANDS.filter((c) => c.category === adbCategory);

  const globeNodes = useMemo<GlobeNodeMarker[]>(() => {
    const hubs: GlobeNodeMarker[] = SOC_DEFENSE_HUBS.map((h) => ({
      id: h.id,
      label: h.city,
      lat: h.lat,
      lon: h.lon,
      color: h.id === 'hub-pnh' ? activeSeason.accentHex : activeSeason.arcSecondaryHex,
      size: h.id === 'hub-pnh' ? 1.3 : 0.95,
      isHub: true,
    }));
    const origins: GlobeNodeMarker[] = geoVectors.slice(0, 12).map((vec) => ({
      id: vec.id,
      label: `${vec.originCity} (${vec.sourceIp})`,
      lat: vec.sourceLat,
      lon: vec.sourceLon,
      color: vec.severity === 'critical' ? '#FF2E63' : activeSeason.accentHex,
      size: 1.0,
      isHub: false,
    }));
    return [...hubs, ...origins];
  }, [geoVectors, activeSeason.accentHex, activeSeason.arcSecondaryHex]);

  const globeArcs = useMemo<GlobeArcLink[]>(() => {
    const liveArcs = geoVectors.slice(0, 12).map((vec) => ({
      id: vec.id,
      fromLat: vec.sourceLat,
      fromLon: vec.sourceLon,
      toLat: vec.targetLat,
      toLon: vec.targetLon,
      color: vec.severity === 'critical' ? '#FF2E63' : activeSeason.accentHex,
      highlighted: vec.severity === 'critical',
    }));
    if (liveArcs.length > 0) return liveArcs;

    const pnh = SOC_DEFENSE_HUBS.find((h) => h.id === 'hub-pnh') ?? SOC_DEFENSE_HUBS[0];
    return SOC_DEFENSE_HUBS.filter((h) => h.id !== pnh.id).map((h) => ({
      id: `backbone-${h.id}`,
      fromLat: h.lat,
      fromLon: h.lon,
      toLat: pnh.lat,
      toLon: pnh.lon,
      color: activeSeason.arcSecondaryHex,
      highlighted: false,
    }));
  }, [geoVectors, activeSeason.accentHex, activeSeason.arcSecondaryHex]);

  return (
    <div
      data-keep-dark="true"
      className="relative h-[100dvh] w-full overflow-hidden text-slate-100"
      style={{ backgroundColor: activeSeason.backgroundHex }}
    >
      {/* Persistent Live 3D Dark-Matter Globe Atmosphere */}
      <div
        data-globe-viewport="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 70% 62% at 50% 48%, ${activeSeason.glowSoftRgba}, transparent 70%)`,
          }}
        />
        <RealisticEarth3D
          nodes={globeNodes}
          arcs={globeArcs}
          surfaceStyle="darkmatter"
          autoRotate={true}
          useLiveSun={false}
          fullViewport={true}
          cameraShiftX={0}
          accentColor={activeSeason.accentHex}
          monsoonRipples={activeSeason.monsoonRipples}
          initialLon={96}
          initialLat={16}
          ariaLabel="Live 3D Dark-Matter Globe behind Mobile Shield console"
        />
        {/* Subtle scrim so floating obsidian glass console stays crisp & readable while globe shines through */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#040814]/28 via-[#040814]/14 to-[#040814]/42"
        />
      </div>

      {/* Floating Spatial Hardware Diagnostic Drawer */}
      <div className="relative z-10 flex h-full w-full items-center justify-center px-3 pb-24 pt-16 sm:px-5 lg:px-7">
        <div
          data-snow-surface="mobile-shield-console"
          className="relative flex h-full max-h-[760px] w-full max-w-[1300px] flex-col overflow-hidden rounded-[22px] border border-white/15 border-t-white/25 bg-[#070B16]/66 backdrop-blur-2xl transition-shadow duration-500"
          style={{
            boxShadow: `0 28px 80px -24px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255,255,255,0.04) inset, 0 0 54px -26px ${activeSeason.accentHex}`,
          }}
        >
          {/* Subtle top specular accent hairline */}
          <div
            aria-hidden="true"
            className="pointer-events-none h-px w-full opacity-80"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${activeSeason.accentHex} 50%, transparent 100%)`,
            }}
          />

          {viewMode === 'spatial' ? (
            <MobileSpatialConsole
              lang={lang}
              accentHex={activeSeason.accentHex}
              accentRgb={activeSeason.accentRgb}
              devices={devices}
              findings={findings}
              completedHardeningIds={completedHardeningIds}
              liveIntel={liveIntel}
              onAddConnectedDevice={
                onAddDevice
                  ? (device) => {
                      onAddDevice(device);
                      setSelectedDeviceId(device.id);
                    }
                  : undefined
              }
              onOpenLabTools={(preferredTab) => {
                if (preferredTab) setActiveTab(preferredTab);
                setViewMode('lab');
              }}
              onClose={onClose}
            />
          ) : (
            <div className="flex h-full flex-col overflow-hidden">
              {/* Compact Return Bar for Full Lab Tools */}
              <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-black/25 px-4 py-2.5 sm:px-5">
                <button
                  type="button"
                  onClick={() => setViewMode('spatial')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-[10.5px] font-medium text-slate-200 transition hover:border-white/30 hover:bg-white/10"
                >
                  <ArrowLeft className="h-3 w-3" style={{ color: activeSeason.accentHex }} />
                  <span>{lang === 'km' ? 'ត្រឡប់ទៅផ្ទាំង Spatial WebUSB' : 'Back to Spatial WebUSB Console'}</span>
                </button>
                <div className="flex items-center gap-2">
                  <span className="hidden font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400 sm:inline">
                    MOBILE SHIELD // DEEP LAB TOOLS
                  </span>
                  {onClose && (
                    <button
                      type="button"
                      onClick={onClose}
                      aria-label="Close Mobile Shield console"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 transition hover:border-white/30 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
                <div className="space-y-6">
      <WorkspaceSectionHeader
        kicker={lang === 'km' ? 'ការពារ និងជួសជុលទូរស័ព្ទ / iPAD' : 'MOBILE, IPAD & USB REPAIR HUB'}
        title={
          lang === 'km'
            ? 'មជ្ឈមណ្ឌលការពារ និងជួសជុលទូរស័ព្ទ & iPad (គ្រប់ម៉ូដែល)'
            : 'Cross-OS Mobile & iPad Shield & Repair Hub'
        }
        subtitle={
          lang === 'km'
            ? 'ឧបករណ៍ពិនិត្យក្នុង Browser ពិតប្រាកដ (SHA-256, QR/SMS) និងជួសជុល iPhone, iPad, Android & Other OS គ្រប់ម៉ូដែល។'
            : 'Consent-first USB diagnostics, universal iPhone/iPad/Android repair playbooks, local APK/profile inspection, QR checks, and safe ADB commands.'
        }
        icon={Smartphone}
        stats={[
          { label: lang === 'km' ? 'ឧបករណ៍' : 'devices', value: devices.length, tone: 'cyan' },
          { label: lang === 'km' ? 'ការរកឃើញ' : 'findings', value: findings.length, tone: findings.length > 0 ? 'amber' : 'neutral' },
          { label: lang === 'km' ? 'ពិន្ទុពង្រឹង' : 'hardening', value: `${hardeningSummary.score}%`, tone: 'emerald' },
        ]}
        tabs={tabs.map((tab) => ({
          id: tab.id,
          label: lang === 'km' ? tab.labelKm : tab.labelEn,
          icon: tab.icon,
        }))}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        tabAriaLabel="Mobile Shield tools"
        actions={
          <>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300 whitespace-nowrap"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>Export PDF</span>
            </button>
          </>
        }
      />

      {/* Live Auto-Detected Device Summary & Real Local File Scanner */}
      <RealDeviceHubCard lang={lang} compact />

      {/* TAB: Real USB / iPhone / iPad / Android Hardware Connection */}
      {activeTab === 'usb' && (
        <UsbDeviceDiagnosticsPanel
          lang={lang}
          onAddConnectedDevice={
            onAddDevice
              ? (device) => {
                  onAddDevice(device);
                  setSelectedDeviceId(device.id);
                }
              : undefined
          }
        />
      )}

      {/* TAB: Real Device Access Permissions & Firewall Readiness */}
      {activeTab === 'permissions' && (
        <RealDevicePermissionsPanel lang={lang} context="mobile" />
      )}

      {/* TAB: All Brands & iPad Universal Repair Hub */}
      {activeTab === 'universal' && <UniversalMobileRepairPanel lang={lang} />}

      {/* TAB 1: Diagnostics & Real Mobile Device Audit */}
      {activeTab === 'diagnostics' && (
        <div className="space-y-5">
          {onAddDevice && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800/90 bg-[#0E131B] px-4 py-3">
              <div className="text-xs text-slate-300">
                {devices.length === 0
                  ? lang === 'km'
                    ? 'មិនទាន់មានទូរស័ព្ទក្លែងក្លាយទេ — ចុចរកឧបករណ៍បច្ចុប្បន្ន ឬចុះឈ្មោះទូរស័ព្ទពិតរបស់អ្នក។'
                    : 'No demo phones loaded — detect your current session device or register your real phone/tablet.'
                  : lang === 'km'
                    ? `ឧបករណ៍ពិតចំនួន ${devices.length} កំពុងត្រួតពិនិត្យ`
                    : `${devices.length} registered mobile ${devices.length === 1 ? 'device' : 'devices'}`}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={detectingMob}
                  onClick={() => void handleDetectCurrentMobileDevice()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>
                    {detectingMob
                      ? lang === 'km'
                        ? 'កំពុងអាន...'
                        : 'Detecting…'
                      : lang === 'km'
                        ? 'ចាប់ឧបករណ៍នេះ'
                        : 'Detect This Device'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setAddMobileOpen((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#090C12] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{lang === 'km' ? 'បន្ថែមទូរស័ព្ទពិត' : 'Register Phone / Tablet'}</span>
                </button>
              </div>
            </div>
          )}

          {addMobileOpen && onAddDevice && (
            <form
              onSubmit={handleRegisterMobileForm}
              className="grid grid-cols-1 gap-3 rounded-lg border border-slate-800 bg-[#090C12] p-4 sm:grid-cols-4"
            >
              <input
                type="text"
                required
                value={newMobName}
                onChange={(e) => setNewMobName(e.target.value)}
                placeholder={lang === 'km' ? 'ឈ្មោះឧបករណ៍ (ឧ. My iPhone 15)' : 'Device label (e.g. My Pixel 8)'}
                className="rounded-md border border-slate-700 bg-[#0E131B] px-3 py-1.5 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
              />
              <select
                value={newMobOs}
                onChange={(e) => setNewMobOs(e.target.value as MobileOsFamily)}
                className="rounded-md border border-slate-700 bg-[#0E131B] px-3 py-1.5 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
              >
                <option value="ios">iOS / iPadOS</option>
                <option value="android">Android</option>
                <option value="other">Other Mobile OS</option>
              </select>
              <input
                type="text"
                value={newMobVersion}
                onChange={(e) => setNewMobVersion(e.target.value)}
                placeholder={lang === 'km' ? 'ជំនាន់ OS (ឧ. iOS 18.2)' : 'OS version (e.g. Android 15)'}
                className="rounded-md border border-slate-700 bg-[#0E131B] px-3 py-1.5 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
              >
                {lang === 'km' ? 'រក្សាទុកឧបករណ៍' : 'Save Device'}
              </button>
            </form>
          )}

          {selectedDevice && (
            <>
              {/* Device Profile Cards */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {devices.map((dev) => {
                  const selected = dev.id === selectedDevice.id;
                  const activeCount = findings.filter(
                    (f) => f.deviceId === dev.id && f.status === 'active'
                  ).length;
                  return (
                    <div
                      key={dev.id}
                      className={`relative rounded-lg border p-4 text-left transition-colors ${
                        selected
                          ? 'border-sky-500/60 bg-[#142036]'
                          : 'border-slate-800/90 bg-[#0E131B] hover:border-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDeviceId(dev.id);
                          setConsentChecked(false);
                        }}
                        className="w-full text-left"
                      >
                        <div className="flex items-center justify-between gap-2 pr-6">
                          <span className="font-mono text-[11px] font-medium text-sky-400">
                            {osLabel(dev.osFamily)} · {dev.authorized ? 'Authorized' : 'Consent Required'}
                          </span>
                          {activeCount > 0 && (
                            <span className="font-mono text-xs tabular-nums text-amber-400">
                              {activeCount} {lang === 'km' ? 'បញ្ហា' : activeCount === 1 ? 'issue' : 'issues'}
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 font-display text-sm font-semibold text-slate-100">
                          {dev.name}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {dev.osVersion} · {dev.model}
                        </p>
                      </button>
                      {onRemoveDevice && (
                        <button
                          type="button"
                          onClick={() => onRemoveDevice(dev.id)}
                          aria-label={lang === 'km' ? `លុប ${dev.name}` : `Remove ${dev.name}`}
                          className="absolute right-2.5 top-2.5 rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

          {/* Consent Gate */}
          {!selectedDevice.authorized ? (
            <section className="rounded-lg border border-amber-700/45 bg-amber-950/15 p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-2xl">
                  <div className="flex items-center gap-2 text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <h3 className="font-display text-sm font-semibold">
                      {lang === 'km'
                        ? `សុំការអនុញ្ញាតពីឧបករណ៍ ${selectedDevice.name}`
                        : `Device Owner Consent Required for ${selectedDevice.name}`}
                    </h3>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {lang === 'km'
                      ? 'CyberVerse តម្រូវឲ្យម្ចាស់ទូរស័ព្ទយល់ព្រមជាមុនសិន មុនពេលពិនិត្យសុខភាពប្រព័ន្ធ Profile និងសិទ្ធិកម្មវិធី។'
                      : 'Before viewing patch lag, battery wear, unknown MDM profiles, or permission findings, confirm you own or are authorized to service this device.'}
                  </p>
                  <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs text-slate-200">
                    <input
                      type="checkbox"
                      checked={consentChecked}
                      onChange={(e) => setConsentChecked(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-600 bg-[#090C12] accent-sky-500"
                    />
                    <span>
                      {lang === 'km'
                        ? 'ខ្ញុំជាម្ចាស់ ឬមានការអនុញ្ញាតដើម្បីពិនិត្យ និងជួសជុលឧបករណ៍នេះ'
                        : 'I confirm owner permission to inspect and diagnose this mobile device'}
                    </span>
                  </label>
                </div>
                <button
                  type="button"
                  disabled={!consentChecked}
                  onClick={() => onAuthorizeDevice(selectedDevice.id)}
                  className="shrink-0 rounded-md bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                >
                  {lang === 'km' ? 'អនុញ្ញាត & ពិនិត្យ' : 'Authorize & Inspect'}
                </button>
              </div>
            </section>
          ) : (
            <>
              {/* Health Metrics Row */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-lg border border-slate-800/90 bg-[#0E131B] p-4">
                  <p className="text-xs text-slate-400">
                    {lang === 'km' ? 'ភាពយឺតយ៉ាវ Security Patch' : 'Security Patch Lag'}
                  </p>
                  <p
                    className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
                      selectedDevice.patchLagDays === null
                        ? 'text-slate-400'
                        : selectedDevice.patchLagDays > 45
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                    }`}
                  >
                    {selectedDevice.patchLagDays === null ? '—' : `${selectedDevice.patchLagDays}d`}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {selectedDevice.patchLagDays === null
                      ? lang === 'km'
                        ? 'ត្រូវភ្ជាប់ USB / ADB ដើម្បីអាន'
                        : 'USB / ADB required to read patch date'
                      : `Latest: ${selectedDevice.latestOsVersion}`}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-800/90 bg-[#0E131B] p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-400">
                      {lang === 'km' ? 'សុខភាពថ្ម' : 'Battery Level / Health'}
                    </p>
                    <BatteryCharging className="h-4 w-4 text-emerald-400" />
                  </div>
                  <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-100">
                    {selectedDevice.batteryHealthPct === null ? '—' : `${selectedDevice.batteryHealthPct}%`}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {selectedDevice.batteryHealthPct === null
                      ? lang === 'km'
                        ? 'Browser មិនអាចអានថ្មបាន — ភ្ជាប់ USB'
                        : 'Connect via USB/libimobiledevice to read'
                      : selectedDevice.batteryCycles === null
                        ? lang === 'km'
                          ? 'ចំនួនជុំសាក៖ ត្រូវការ USB'
                          : 'Cycles: USB required'
                        : `${selectedDevice.batteryCycles} cycles`}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-800/90 bg-[#0E131B] p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-400">
                      {lang === 'km' ? 'ទំហំផ្ទុក' : 'Storage Pressure'}
                    </p>
                    <HardDrive className="h-4 w-4 text-sky-400" />
                  </div>
                  <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-100">
                    {selectedDevice.storageTotalGb === null ||
                    selectedDevice.storageUsedGb === null ||
                    selectedDevice.storageTotalGb <= 0
                      ? '—'
                      : `${Math.round((selectedDevice.storageUsedGb / selectedDevice.storageTotalGb) * 100)}%`}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {selectedDevice.storageTotalGb === null || selectedDevice.storageUsedGb === null
                      ? lang === 'km'
                        ? 'Browser មិនអាចអាន Storage ពិតបានទេ'
                        : 'Connect USB for actual OS disk capacity'
                      : `${selectedDevice.storageUsedGb} / ${selectedDevice.storageTotalGb} GB`}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-800/90 bg-[#0E131B] p-4">
                  <p className="text-xs text-slate-400">
                    {lang === 'km' ? 'ស្ថានភាពសុវត្ថិភាព OS' : 'Integrity Flags'}
                  </p>
                  <p
                    className={`mt-1.5 text-sm font-semibold ${
                      selectedDevice.rootedOrJailbroken || selectedDevice.unknownProfilesCount > 0 || selectedDevice.developerModeEnabled
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {selectedDevice.rootedOrJailbroken
                      ? 'Root / Jailbreak Detected'
                      : selectedDevice.unknownProfilesCount > 0
                        ? `${selectedDevice.unknownProfilesCount} Unknown Profile`
                        : selectedDevice.developerModeEnabled
                          ? 'USB Debugging On'
                          : 'Verified & Locked'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Rooted: {selectedDevice.rootedOrJailbroken ? 'Yes' : 'No'} · Dev Mode:{' '}
                    {selectedDevice.developerModeEnabled ? 'On' : 'Off'}
                  </p>
                </div>
              </div>

              {/* Spyware, Stalkerware & Risky Permission Table */}
              <section className="rounded-lg border border-slate-800/90 bg-[#0E131B]">
                <div className="border-b border-slate-800/80 px-5 py-4">
                  <h3 className="font-display text-sm font-semibold text-slate-100">
                    {lang === 'km'
                      ? 'សវនកម្ម Stalkerware, Profile និងសិទ្ធិកម្មវិធីហានិភ័យ'
                      : 'Spyware, Stalkerware & Risky Permission Auditor'}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {deviceFindings.length} {lang === 'km' ? 'ការរកឃើញសម្រាប់ឧបករណ៍នេះ' : 'findings on selected device'}
                  </p>
                </div>

                <div className="divide-y divide-slate-800/70">
                  {deviceFindings.length === 0 ? (
                    <div className="p-6 text-center text-xs text-emerald-400">
                      No suspicious permissions or unknown profiles found on this device.
                    </div>
                  ) : (
                    deviceFindings.map((f) => (
                      <div key={f.id} className="flex flex-col gap-3 p-5 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0 max-w-3xl">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className={`font-semibold uppercase ${riskColor(f.risk)}`}>
                              {f.risk}
                            </span>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="font-mono text-slate-400">{f.packageOrBundle}</span>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="text-slate-400">{f.status}</span>
                          </div>
                          <p className="mt-1 font-display text-sm font-semibold text-slate-100">
                            {f.appName} — <span className="font-mono text-xs font-normal text-sky-400">{f.permission}</span>
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-400">{f.summary}</p>
                          <p className="mt-1 text-xs text-emerald-400/90">Fix: {f.remediation}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {f.status === 'active' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => onUpdateFindingStatus(f.id, 'revoked')}
                                className="rounded-md border border-slate-700 bg-[#090C12] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                              >
                                {lang === 'km' ? 'ដកសិទ្ធិ' : 'Revoke Access'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdateFindingStatus(f.id, 'removed')}
                                className="inline-flex items-center gap-1 rounded-md border border-red-700/50 bg-red-950/30 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-900/40 whitespace-nowrap"
                              >
                                <span>{lang === 'km' ? 'លុបចោល' : 'Remove'}</span>
                              </button>
                            </>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span className="capitalize">{f.status}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </>
          )}
            </>
          )}
        </div>
      )}

      {/* TAB 2: Real Local APK / IPA / Mobileconfig Inspector */}
      {activeTab === 'inspector' && (
        <section className="rounded-lg border border-slate-800/90 bg-[#0E131B] p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                {lang === 'km'
                  ? 'វិភាគឯកសារ .APK / .IPA / .mobileconfig ផ្ទាល់ក្នុង Browser'
                  : 'Real Local APK / IPA / Mobile Profile Inspector'}
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                {lang === 'km'
                  ? 'គណនា SHA-256 ពិតប្រាកដ កម្រិត Entropy និងស្វែងរកសញ្ញាហានិភ័យ ដោយមិន Upload ឯកសារចេញក្រៅឡើយ។'
                  : 'Computes real SHA-256 hash, byte entropy, extracted URLs, and risky permission/MDM markers 100% locally in your browser.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const sampleText =
                  '<?xml version="1.0"?><plist><dict><key>PayloadType</key><string>com.apple.security.root</string><key>PayloadRemovable</key><false/><key>Proxy</key><string>http://proxy-inspect.example.xyz</string></dict></plist>';
                const file = new File([sampleText], 'suspicious-mdm.mobileconfig', {
                  type: 'application/x-apple-aspen-config',
                });
                void handleInspectFile(file);
              }}
              className="rounded-md border border-slate-700 bg-[#090C12] px-3 py-1.5 text-xs font-medium text-sky-400 hover:bg-slate-800 whitespace-nowrap"
            >
              {lang === 'km' ? 'សាកល្បងគំរូ Profile' : 'Load Sample .mobileconfig'}
            </button>
          </div>

          <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-700 bg-[#090C12] px-6 py-10 text-center transition-colors hover:border-sky-500/60">
            <Upload className="h-6 w-6 text-sky-400" />
            <span className="mt-2 text-sm font-medium text-slate-200">
              {fileBusy
                ? 'Analyzing locally...'
                : lang === 'km'
                  ? 'ចុចជ្រើសរើសឯកសារ .apk, .ipa, .mobileconfig ឬ .plist'
                  : 'Select an .apk, .ipa, .mobileconfig, or any suspicious mobile file'}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              Zero bytes leave your device · Analyzed via WebCrypto SHA-256
            </span>
            <input
              type="file"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleInspectFile(file);
              }}
            />
          </label>

          {fileInspection && (
            <div className="mt-5 space-y-4 border-t border-slate-800/80 pt-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-md border border-slate-800 bg-[#090C12] p-4">
                  <p className="text-xs text-slate-400">Verdict & File</p>
                  <p className={`mt-1 text-sm font-semibold uppercase ${riskColor(fileInspection.verdict)}`}>
                    {fileInspection.verdict}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-xs text-slate-300">
                    {fileInspection.fileName} ({(fileInspection.sizeBytes / 1024).toFixed(1)} KB)
                  </p>
                </div>
                <div className="rounded-md border border-slate-800 bg-[#090C12] p-4">
                  <p className="text-xs text-slate-400">Byte Entropy</p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-100">
                    {fileInspection.entropy} <span className="text-xs font-normal text-slate-500">/ 8.0</span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">Extension: {fileInspection.extension}</p>
                </div>
                <div className="rounded-md border border-slate-800 bg-[#090C12] p-4">
                  <p className="text-xs text-slate-400">Indicators Found</p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-100">
                    {fileInspection.riskIndicators.length}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {fileInspection.extractedUrls.length} embedded URLs extracted
                  </p>
                </div>
              </div>

              <div className="rounded-md border border-slate-800 bg-[#090C12] p-3">
                <p className="text-[11px] font-medium text-slate-400">Real SHA-256 Digest</p>
                <p className="mt-1 break-all font-mono text-xs text-sky-300">{fileHash}</p>
              </div>

              {fileInspection.riskIndicators.length > 0 && (
                <ul className="divide-y divide-slate-800/70 rounded-md border border-slate-800 bg-[#090C12]">
                  {fileInspection.riskIndicators.map((ind) => (
                    <li key={ind.label} className="p-3.5 text-xs">
                      <span className={`font-semibold uppercase ${riskColor(ind.severity)}`}>
                        {ind.severity}
                      </span>
                      <span className="ml-2 font-medium text-slate-100">{ind.label}</span>
                      <p className="mt-0.5 text-slate-400">{ind.detail}</p>
                    </li>
                  ))}
                </ul>
              )}

              {fileInspection.extractedUrls.length > 0 && (
                <div className="rounded-md border border-slate-800 bg-[#090C12] p-3.5">
                  <p className="text-xs font-medium text-slate-300">Extracted Embedded URLs</p>
                  <ul className="mt-2 space-y-1 font-mono text-xs text-slate-400">
                    {fileInspection.extractedUrls.map((u) => (
                      <li key={u} className="truncate">{u}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Guided Repair & Recovery Playbooks */}
      {activeTab === 'playbooks' && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-800/90 bg-[#0E131B] p-2 w-fit">
            {(['ios', 'android', 'other'] as MobileOsFamily[]).map((os) => (
              <button
                key={os}
                type="button"
                onClick={() => setPlaybookOs(os)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  playbookOs === os
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                }`}
              >
                {osLabel(os)}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredPlaybooks.map((pb) => {
              const doneCount = pb.steps.filter((s) => completedRepairSteps.includes(s.id)).length;
              return (
                <section
                  key={pb.id}
                  className="rounded-lg border border-slate-800/90 bg-[#0E131B] p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-sm font-semibold text-slate-100">
                        {lang === 'km' ? pb.titleKm : pb.titleEn}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {lang === 'km' ? pb.issueKm : pb.issueEn}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs tabular-nums text-sky-400">
                      {doneCount}/{pb.steps.length}
                    </span>
                  </div>

                  <ul className="mt-4 space-y-2.5 border-t border-slate-800/80 pt-4">
                    {pb.steps.map((step) => {
                      const checked = completedRepairSteps.includes(step.id);
                      return (
                        <li key={step.id}>
                          <label className="flex cursor-pointer items-start gap-2.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleRepairStep(step.id)}
                              className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-600 bg-[#090C12] accent-sky-500"
                            />
                            <span className="min-w-0">
                              <span
                                className={`block text-xs font-medium ${
                                  checked ? 'text-slate-500 line-through' : 'text-slate-200'
                                }`}
                              >
                                {lang === 'km' ? step.labelKm : step.labelEn}
                              </span>
                              <span className="block text-[11px] text-slate-500">
                                {lang === 'km' ? step.tipKm : step.tipEn}
                              </span>
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: Safe Fix Command Generator (ADB) */}
      {activeTab === 'adb' && (
        <section className="rounded-lg border border-slate-800/90 bg-[#0E131B] p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                {lang === 'km'
                  ? 'បណ្ណាល័យពាក្យបញ្ជា ADB សុវត្ថិភាព'
                  : 'Safe ADB Diagnostic & Cleanup Command Generator'}
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                {lang === 'km'
                  ? 'Copy ពាក្យបញ្ជាអានទិន្នន័យ ឬសម្អាត Cache ដោយសុវត្ថិភាពសម្រាប់ Android / HarmonyOS'
                  : 'Copy-ready read-only checks and non-destructive cleanup commands for authorized Android devices.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-1">
              {['All', 'Diagnostics', 'Security Audit', 'Battery & Perf', 'Safe Cleanup'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setAdbCategory(cat)}
                  className={`rounded px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
                    adbCategory === cat
                      ? 'bg-slate-800 text-sky-300'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-[#090C12]">
            {filteredAdb.map((cmd) => (
              <div key={cmd.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-medium text-slate-200">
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
                  <code className="mt-1.5 block overflow-x-auto rounded border border-slate-800 bg-[#0E131B] px-3 py-1.5 font-mono text-xs text-sky-300">
                    {cmd.command}
                  </code>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {lang === 'km' ? cmd.warningKm : cmd.warningEn}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyCommand(cmd.id, cmd.command)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-slate-700 bg-[#0E131B] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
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

      {/* TAB 5: Malicious QR Code & SMS / Phishing Link Scanner */}
      {activeTab === 'scanner' && (
        <section className="rounded-lg border border-slate-800/90 bg-[#0E131B] p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                {lang === 'km'
                  ? 'ស្កេនតំណភ្ជាប់ QR Code និងសារ SMS បោកប្រាស់'
                  : 'Malicious QR Code & SMS / Phishing Link Scanner'}
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                {lang === 'km'
                  ? 'ពិនិត្យតំណភ្ជាប់ក្លែងក្លាយ, ឯកសារ .apk/.mobileconfig និងសារ OTP មិនប្រក្រតី'
                  : 'Inspects URLs, SMS messages, and uploaded QR images locally for phishing, IP links, punycode, shorteners, and APK lures.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const sample =
                    'URGENT: Your Apple ID is locked! Verify immediately at http://appleid-alert.xyz/login.mobileconfig';
                  setScanInput(sample);
                  setLinkResult(analyzeMobileMessageOrUrl(sample));
                }}
                className="rounded-md border border-slate-700 bg-[#090C12] px-3 py-1.5 text-xs font-medium text-sky-400 hover:bg-slate-800 whitespace-nowrap"
              >
                Load Phishing Sample
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-700 bg-[#090C12] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap">
                <QrCode className="h-3.5 w-3.5 text-sky-400" />
                <span>Upload QR Image</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleQrImageUpload(file);
                  }}
                />
              </label>
            </div>
          </div>

          <textarea
            value={scanInput}
            onChange={(e) => setScanInput(e.target.value)}
            rows={4}
            placeholder="Paste SMS text, QR payload, or suspicious URL here..."
            className="mt-4 w-full rounded-md border border-slate-700 bg-[#090C12] p-3 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-400">{qrStatus}</span>
            <button
              type="button"
              onClick={() => setLinkResult(analyzeMobileMessageOrUrl(scanInput))}
              className="rounded-md bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              {lang === 'km' ? 'វិភាគសារ / តំណភ្ជាប់' : 'Scan Message / URL'}
            </button>
          </div>

          {linkResult && (
            <div className="mt-5 space-y-3 border-t border-slate-800/80 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-800 bg-[#090C12] p-4">
                <div>
                  <p className="text-xs text-slate-400">Risk Assessment</p>
                  <p className={`mt-0.5 text-base font-semibold uppercase ${riskColor(linkResult.verdict)}`}>
                    {linkResult.verdict} ({linkResult.score}/100)
                  </p>
                </div>
                <p className="max-w-lg text-xs text-slate-300">{linkResult.recommendation}</p>
              </div>

              {linkResult.signals.length > 0 && (
                <ul className="divide-y divide-slate-800/70 rounded-md border border-slate-800 bg-[#090C12]">
                  {linkResult.signals.map((s, idx) => (
                    <li key={`${s.severity}-${idx}`} className="flex items-start gap-2.5 p-3 text-xs">
                      <span className={`font-semibold uppercase shrink-0 ${riskColor(s.severity)}`}>
                        {s.severity}
                      </span>
                      <span className="text-slate-300">{s.message}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB 6: OS Hardening Scorecard & Export */}
      {activeTab === 'hardening' && (
        <section className="rounded-lg border border-slate-800/90 bg-[#0E131B] p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                {lang === 'km'
                  ? 'បញ្ជីពង្រឹងសុវត្ថិភាព & ឯកជនភាពទូរស័ព្ទ'
                  : 'Mobile Hardening & Privacy Scorecard'}
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                {hardeningSummary.completed}/{hardeningSummary.total} completed · Score{' '}
                <span className="font-mono font-semibold text-sky-400">{hardeningSummary.score}%</span>
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-md border border-slate-800 bg-[#090C12] p-1">
              {(['ios', 'android', 'other'] as MobileOsFamily[]).map((os) => (
                <button
                  key={os}
                  type="button"
                  onClick={() => setHardeningOs(os)}
                  className={`rounded px-3 py-1 text-xs font-medium whitespace-nowrap ${
                    hardeningOs === os
                      ? 'bg-slate-800 text-sky-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {osLabel(os)}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 h-2 w-full overflow-hidden rounded-sm bg-slate-800">
            <div
              className={`h-full transition-all ${
                hardeningSummary.score >= 80
                  ? 'bg-emerald-400'
                  : hardeningSummary.score >= 50
                    ? 'bg-amber-400'
                    : 'bg-sky-400'
              }`}
              style={{ width: `${hardeningSummary.score}%` }}
            />
          </div>

          <ul className="mt-4 divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-[#090C12]">
            {MOBILE_HARDENING_CHECKLIST.filter((i) => i.osFamily === hardeningOs).map((item) => {
              const checked = completedHardeningIds.includes(item.id);
              return (
                <li key={item.id} className="p-3.5">
                  <label className="flex cursor-pointer items-center justify-between gap-3">
                    <span className="flex items-center gap-2.5 text-xs">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleHardeningItem(item.id)}
                        className="h-4 w-4 shrink-0 rounded border-slate-600 bg-[#0E131B] accent-sky-500"
                      />
                      <span className={checked ? 'text-slate-500 line-through' : 'text-slate-200'}>
                        {lang === 'km' ? item.labelKm : item.labelEn}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-slate-500">
                      +{item.weight}%
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* TAB: Live Browser Device Telemetry & Hardware Quick Test Lab */}
      {activeTab === 'live' && (
        <div className="space-y-5">
          <section className="rounded-lg border border-slate-800/90 bg-[#0E131B] p-5">
            <h3 className="font-display text-base font-semibold text-slate-100">
              {lang === 'km'
                ? 'ព័ត៌មានឧបករណ៍ផ្ទាល់ពី Browser នេះ'
                : 'Live Device Telemetry (Current Browser Session)'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {lang === 'km'
                ? 'អានដោយផ្ទាល់ពី Browser របស់អ្នក ដោយមិនផ្ញើទិន្នន័យទៅ Server ឡើយ។'
                : 'Real hardware and connectivity properties exposed safely by your browser—zero tracking or uploads.'}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="rounded-md border border-slate-800 bg-[#090C12] p-3.5">
                <p className="text-[11px] text-slate-400">Detected OS</p>
                <p className="mt-1 font-display text-sm font-semibold text-sky-400">
                  {liveTelemetry.platform}
                </p>
              </div>
              <div className="rounded-md border border-slate-800 bg-[#090C12] p-3.5">
                <p className="text-[11px] text-slate-400">Screen & DPR</p>
                <p className="mt-1 font-mono text-sm font-semibold text-slate-100">
                  {liveTelemetry.screenSpec}
                </p>
              </div>
              <div className="rounded-md border border-slate-800 bg-[#090C12] p-3.5">
                <p className="text-[11px] text-slate-400">CPU / Memory</p>
                <p className="mt-1 font-mono text-sm font-semibold text-slate-100">
                  {liveTelemetry.cpuCores ?? '—'} cores ·{' '}
                  {liveTelemetry.memoryGb ? `${liveTelemetry.memoryGb} GB` : 'Hidden'}
                </p>
              </div>
              <div className="rounded-md border border-slate-800 bg-[#090C12] p-3.5">
                <p className="text-[11px] text-slate-400">Connection / Touch</p>
                <p className="mt-1 font-mono text-sm font-semibold text-emerald-400">
                  {liveTelemetry.online ? 'Online' : 'Offline'} · {liveTelemetry.touchPoints} pts
                </p>
              </div>
            </div>
            <p className="mt-3 break-all font-mono text-[11px] text-slate-500">
              {liveTelemetry.connectionType} · {liveTelemetry.language} · {liveTelemetry.userAgentShort}
            </p>
          </section>

          <section className="rounded-lg border border-slate-800/90 bg-[#0E131B] p-5">
            <h3 className="font-display text-base font-semibold text-slate-100">
              {lang === 'km'
                ? 'មន្ទីរពិសោធន៍តេស្ត Hardware រហ័ស'
                : 'Interactive Hardware & Sensor Quick Test Lab'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {lang === 'km'
                ? 'តេស្តអេក្រង់ Dead Pixel, Speaker, រំញ័រ និង Touch ដោយមិនបាច់ដំឡើងកម្មវិធីបន្ថែម។'
                : 'Verify screen dead pixels, speaker output, haptic motor, and multi-touch response directly in the browser.'}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {/* Screen Dead-Pixel Test */}
              <div className="rounded-md border border-slate-800 bg-[#090C12] p-4 space-y-3">
                <p className="text-xs font-semibold text-slate-100">1. Dead-Pixel Color Cycle</p>
                <div className="flex flex-wrap gap-1.5">
                  {pixelColors.map((col, idx) => (
                    <button
                      key={col.name}
                      type="button"
                      onClick={() => setPixelTestIndex(idx)}
                      className="inline-flex items-center gap-1.5 rounded border border-slate-700 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800"
                    >
                      <span
                        className="h-3 w-3 rounded-sm border border-slate-600"
                        style={{ backgroundColor: col.hex }}
                      />
                      <span>{col.name}</span>
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500">
                  Click any color to open a full-screen panel check. Click the panel to cycle or exit.
                </p>
              </div>

              {/* Speaker & Haptics Test */}
              <div className="rounded-md border border-slate-800 bg-[#090C12] p-4 space-y-3">
                <p className="text-xs font-semibold text-slate-100">2. Speaker & Vibration Motor</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handlePlaySpeakerTest}
                    className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Play Test Tone</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleVibrateTest}
                    className="rounded-md border border-slate-700 bg-[#0E131B] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    Test Vibrate
                  </button>
                </div>
                {(speakerStatus || vibrateStatus) && (
                  <p className="text-[11px] text-sky-400">
                    {speakerStatus} {vibrateStatus}
                  </p>
                )}
              </div>

              {/* Multi-Touch Test Pad */}
              <div className="rounded-md border border-slate-800 bg-[#090C12] p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-100">3. Touch & Multi-Touch Pad</span>
                  <span className="font-mono text-sky-400">
                    Active: {touchCount} · Max: {maxTouchSeen}
                  </span>
                </div>
                <div
                  onTouchStart={(e) => {
                    const c = e.touches.length;
                    setTouchCount(c);
                    setMaxTouchSeen((m) => Math.max(m, c));
                  }}
                  onTouchMove={(e) => {
                    const c = e.touches.length;
                    setTouchCount(c);
                    setMaxTouchSeen((m) => Math.max(m, c));
                  }}
                  onTouchEnd={(e) => setTouchCount(e.touches.length)}
                  onPointerDown={() => {
                    setTouchCount(1);
                    setMaxTouchSeen((m) => Math.max(m, 1));
                  }}
                  onPointerUp={() => setTouchCount(0)}
                  className="flex h-20 select-none items-center justify-center rounded border border-dashed border-slate-700 bg-[#0E131B] text-xs text-slate-400 touch-none"
                >
                  Tap or touch here with 1–5 fingers
                </div>
              </div>
            </div>
          </section>

          {pixelTestIndex !== null && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Full screen dead pixel test"
              onClick={() =>
                setPixelTestIndex((prev) =>
                  prev === null || prev >= pixelColors.length - 1 ? null : prev + 1
                )
              }
              style={{ backgroundColor: pixelColors[pixelTestIndex].hex }}
              className="fixed inset-0 z-[100] flex cursor-pointer items-end justify-center p-6"
            >
              <span className="rounded-md bg-slate-950/75 px-4 py-2 text-xs font-medium text-white">
                {pixelColors[pixelTestIndex].name} ({pixelTestIndex + 1}/{pixelColors.length}) — Tap anywhere to cycle or close
              </span>
            </div>
          )}
        </div>
      )}

      {/* TAB: Hidden Dialer / Secret Diagnostic Codes */}
      {activeTab === 'codes' && (
        <section className="rounded-lg border border-slate-800/90 bg-[#0E131B] p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                {lang === 'km'
                  ? 'កូដតេស្តសម្ងាត់សម្រាប់ iOS, Android & OS ផ្សេងៗ'
                  : 'Mobile Diagnostic & Call-Forwarding Dialer Codes'}
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                {lang === 'km'
                  ? 'Copy កូដទៅចុចក្នុងកម្មវិធី Phone ដើម្បីពិនិត្យ IMEI, Field Test, Hardware និងការលួចបង្វែរការហៅ។'
                  : 'Safe dialer codes to inspect IMEI, cellular dBm field test, Samsung hardware tests, and OTP call-forwarding checks.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-1 rounded-md border border-slate-800 bg-[#090C12] p-1">
              {(['all', 'ios', 'android', 'other'] as const).map((os) => (
                <button
                  key={os}
                  type="button"
                  onClick={() => setCodeOsFilter(os)}
                  className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                    codeOsFilter === os
                      ? 'bg-slate-800 text-sky-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {os === 'all' ? 'All OS' : osLabel(os)}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-[#090C12]">
            {MOBILE_DIAGNOSTIC_CODES.filter(
              (c) => codeOsFilter === 'all' || c.osFamily === codeOsFilter
            ).map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-sm font-semibold text-sky-400">{item.code}</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="uppercase text-slate-400">{osLabel(item.osFamily)}</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span
                      className={`font-mono text-[10px] uppercase ${
                        item.safety === 'safe-info' ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {item.safety}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-100">
                    {lang === 'km' ? item.titleKm : item.titleEn}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {lang === 'km' ? item.noteKm : item.noteEn}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyCommand(item.id, item.code)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-slate-700 bg-[#0E131B] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                >
                  {copiedCmdId === item.id ? (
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

      {/* TAB: SIM-Swap Protection & Saved Wi-Fi Shortcut */}
      {activeTab === 'simnet' && (
        <div className="space-y-5">
          <section className="rounded-lg border border-slate-800/90 bg-[#0E131B] p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-100">
                  {lang === 'km'
                    ? 'ការពារ SIM-Swap, Call Forwarding & Encrypted DNS'
                    : 'SIM-Swap Protection & Network Defense Checklist'}
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  {simCheckedIds.length}/{SIM_NETWORK_SECURITY_CHECKS.length} protections verified
                </p>
              </div>
              {onOpenSavedWifi && (
                <button
                  type="button"
                  onClick={onOpenSavedWifi}
                  className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 whitespace-nowrap"
                >
                  <Wifi className="h-3.5 w-3.5" />
                  <span>
                    {lang === 'km' ? 'បើកឆែកពាក្យសម្ងាត់ Wi-Fi ចាស់ៗ' : 'Open Saved Wi-Fi Recovery'}
                  </span>
                </button>
              )}
            </div>

            <ul className="mt-4 divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-[#090C12]">
              {SIM_NETWORK_SECURITY_CHECKS.map((item) => {
                const checked = simCheckedIds.includes(item.id);
                return (
                  <li key={item.id} className="p-4">
                    <label className="flex cursor-pointer items-start gap-2.5 text-xs">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleSimCheck(item.id)}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-600 bg-[#0E131B] accent-sky-500"
                      />
                      <span>
                        <span
                          className={`block font-medium ${
                            checked ? 'text-slate-500 line-through' : 'text-slate-200'
                          }`}
                        >
                          {lang === 'km' ? item.labelKm : item.labelEn}
                        </span>
                        <span className="block text-[11px] text-slate-400">
                          {lang === 'km' ? item.tipKm : item.tipEn}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
