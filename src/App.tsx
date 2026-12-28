/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AegisZeroView } from './components/AegisZeroView';
import { AlertRulesView } from './components/AlertRulesView';
import { AuthGateModal } from './components/AuthGateModal';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import {
  CriticalAlertCenter,
  playCriticalAlertChime,
} from './components/CriticalAlertCenter';
import { CsCareerHubView } from './components/CsCareerHubView';
import { CyberVerseLanding } from './components/CyberVerseLanding';
import { DesktopPackagerView } from './components/DesktopPackagerView';
import { EndpointSecurityView } from './components/EndpointSecurityView';
import { ItsProSuiteView } from './components/ItsProSuiteView';
import { MobileSecurityView } from './components/MobileSecurityView';
import { NetworkPortsView } from './components/NetworkPortsView';
import { OverviewView } from './components/OverviewView';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { ReportsTeamView } from './components/ReportsTeamView';
import {
  SecurityUtilitiesView,
  type SecurityUtilityTab,
} from './components/SecurityUtilitiesView';
import { SidebarLayout, type ContrastPreset } from './components/SidebarLayout';
import { SocToolsHub } from './components/SocToolsHub';
import { SqliDetectorView } from './components/SqliDetectorView';
import { ThreatFeedView } from './components/ThreatFeedView';
import { TlsAnalyzerView } from './components/TlsAnalyzerView';
import { VulnScannerView } from './components/VulnScannerView';
import { SeasonalParticleCanvas } from './components/SeasonalParticleCanvas';
import {
  loadSeasonPreferences,
  resolveActiveSeasonId,
  resolveParticleMode,
  saveSeasonPreferences,
  SEASON_CATALOG,
  type SeasonPreferences,
} from './lib/seasonEngine';
import {
  canRenderAdminDashboard,
  checkIsDelegatedAdmin,
  DEFAULT_APP_CONFIG,
  fetchGlobalAppConfig,
  isOwnerAdminUser,
  resolveSafeSection,
  syncOwnModerationRecord,
  type AppFeatureConfig,
} from './lib/adminSync';
import { evaluateEventAgainstRules } from './lib/alertEngine';
import type { LiveGeoIpResult } from './lib/liveSecurityApis';
import {
  changeLocalPassword,
  DEFAULT_ACCOUNTS,
  migrateDemoAccounts,
  resetLocalPasswordByEmail,
  updateLocalAccountProfile,
  type StoredAccount,
} from './lib/authSession';
import {
  deleteAlertRuleCloud,
  ensureUserProfile,
  hydrateUserCloudState,
  loadSecurityWorkspaceCloud,
  saveAlertRuleCloud,
  saveDomainScanCloud,
  saveIncidentStateCloud,
  saveNoteCloud,
  saveQuarantineStateCloud,
  saveSecurityWorkspaceCloud,
  toggleAlertRuleCloud,
  type SavedDomainScan,
} from './lib/cloudSync';
import type { LiveDomainDiagnosticResult } from './lib/domainDiagnostics';
import type { MobileDeviceProfile, MobilePermissionFinding } from './lib/mobileEngine';
import { auth, resolveFirebaseAuthProviderKind, testConnection } from './lib/firebase';
import {
  DEFAULT_UI_THEME,
  isLightUiTheme,
  normalizeUiThemePreset,
} from './lib/uiThemeCatalog';
import {
  loadLocalSecurityWorkspace,
  mergeSecurityWorkspaces,
  saveLocalSecurityWorkspace,
  scanHistoryToNetworkNodes,
  type UnifiedScanEntry,
  type WebhookAlertConfig,
} from './lib/realWorkspace';
import { INITIAL_ALERT_RULES, TEAM_ANALYSTS } from './lib/seedData';
import type { LiveThreatIntelPayload } from './lib/threatIntelLive';
import {
  isFirebaseAuthProvider,
  type AlertRule,
  type CollaborationNote,
  type CriticalAlertNotification,
  type EndpointDevice,
  type EndpointFileFinding,
  type GeoAttackVector,
  type IncidentStatus,
  type Language,
  type NavSection,
  type PersistenceEntry,
  type RunningProcessItem,
  type ScanDepth,
  type SqliAnalysisResult,
  type ThreatEvent,
  type UserSession,
  type VulnerabilityFinding,
} from './lib/types';
import { calculatePostureScore } from './lib/vulnScanner';

const STORAGE_KEYS = {
  threats: 'cyberverse_threats_real_v1',
  vulns: 'cyberverse_vulns_real_v1',
  rules: 'cyberverse_rules_v1',
  notes: 'cyberverse_notes_real_v1',
  lang: 'cyberverse_lang_v1',
  criticalAlerts: 'cyberverse_critical_alerts_real_v1',
  session: 'cyberverse_session_v1',
  accounts: 'cyberverse_accounts_v1',
  devices: 'cyberverse_devices_real_v1',
  endpointFindings: 'cyberverse_endpoint_findings_real_v1',
  persistence: 'cyberverse_persistence_real_v1',
  processes: 'cyberverse_processes_real_v1',
  scanHistory: 'cyberverse_scan_history_v1',
  checklists: 'cyberverse_checklists_v1',
  contrast: 'cyberverse_contrast_v1',
  mobileDevices: 'cyberverse_mobile_devices_real_v1',
  mobileFindings: 'cyberverse_mobile_findings_real_v1',
  mobileRepairSteps: 'cyberverse_mobile_repair_steps_v1',
  mobileHardening: 'cyberverse_mobile_hardening_v1',
  wifiChecks: 'cyberverse_wifi_checks_v1',
};

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const unique: T[] = [];
  for (const item of items) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      unique.push(item);
    }
  }
  return unique;
}

const INCIDENT_ID_BASE = 8500;

function getMaxIncidentOffset(
  threats: ThreatEvent[],
  alerts: CriticalAlertNotification[]
): number {
  let maxNum = INCIDENT_ID_BASE;
  const extract = (id: string) => {
    const match = /^INC-(\d+)$/.exec(id);
    if (!match) return;
    const num = Number.parseInt(match[1], 10);
    if (Number.isFinite(num) && num > maxNum) {
      maxNum = num;
    }
  };
  for (const t of threats) extract(t.id);
  for (const a of alerts) extract(a.incidentId);
  return maxNum - INCIDENT_ID_BASE;
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => loadStored<Language>(STORAGE_KEYS.lang, 'en'));
  const [accounts, setAccounts] = useState<StoredAccount[]>(() =>
    dedupeById(migrateDemoAccounts(loadStored(STORAGE_KEYS.accounts, DEFAULT_ACCOUNTS)))
  );
  const [session, setSession] = useState<UserSession | null>(() => {
    const stored = loadStored<{ mode?: string } & Partial<UserSession> | null>(
      STORAGE_KEYS.session,
      null
    );
    if (!stored || stored.mode !== 'user' || !stored.id) {
      return null;
    }
    return stored as UserSession;
  });
  const sessionRef = useRef<UserSession | null>(session);
  sessionRef.current = session;
  const [authModalState, setAuthModalState] = useState<{
    open: boolean;
    reason?: string;
    initialTab?: 'signin' | 'register' | 'reset';
  }>({
    open: false,
  });

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [threats, setThreats] = useState<ThreatEvent[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.threats, [] as ThreatEvent[]))
  );
  const [vulnerabilities, setVulnerabilities] = useState<VulnerabilityFinding[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.vulns, [] as VulnerabilityFinding[]))
  );
  const [rules, setRules] = useState<AlertRule[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.rules, INITIAL_ALERT_RULES))
  );
  const [notes, setNotes] = useState<CollaborationNote[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.notes, [] as CollaborationNote[]))
  );
  const [criticalAlerts, setCriticalAlerts] = useState<CriticalAlertNotification[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.criticalAlerts, [] as CriticalAlertNotification[]))
  );
  const initialWorkspace = useMemo(() => loadLocalSecurityWorkspace(), []);
  const [devices, setDevices] = useState<EndpointDevice[]>(() => {
    const stored = dedupeById(loadStored(STORAGE_KEYS.devices, [] as EndpointDevice[]));
    return stored.length > 0 ? stored : initialWorkspace.devices;
  });
  const [endpointFindings, setEndpointFindings] = useState<EndpointFileFinding[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.endpointFindings, [] as EndpointFileFinding[]))
  );
  const [persistence, setPersistence] = useState<PersistenceEntry[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.persistence, [] as PersistenceEntry[]))
  );
  const [processes, setProcesses] = useState<RunningProcessItem[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.processes, [] as RunningProcessItem[]))
  );
  const [scanHistory, setScanHistory] = useState<SavedDomainScan[]>(() =>
    loadStored<SavedDomainScan[]>(STORAGE_KEYS.scanHistory, [])
  );
  const [unifiedScans, setUnifiedScans] = useState<UnifiedScanEntry[]>(
    () => initialWorkspace.unifiedScans
  );
  const [webhookConfig, setWebhookConfig] = useState<WebhookAlertConfig>(
    () => initialWorkspace.webhookConfig
  );
  const [completedStepsByIncident, setCompletedStepsByIncident] = useState<Record<string, string[]>>(() =>
    loadStored<Record<string, string[]>>(STORAGE_KEYS.checklists, {})
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [alertsDrawerOpen, setAlertsDrawerOpen] = useState(false);
  const [contrastPreset, setContrastPreset] = useState<ContrastPreset>(() => {
    const raw = loadStored<string>(STORAGE_KEYS.contrast, DEFAULT_UI_THEME);
    return normalizeUiThemePreset(raw);
  });
  const [seasonPrefs, setSeasonPrefs] = useState<SeasonPreferences>(() => loadSeasonPreferences());
  const [clearSnowSignal, setClearSnowSignal] = useState(0);
  const activeSeasonId = useMemo(() => resolveActiveSeasonId(seasonPrefs), [seasonPrefs]);
  const activeSeason = SEASON_CATALOG[activeSeasonId];
  const particleMode = useMemo(
    () => resolveParticleMode(activeSeason, seasonPrefs),
    [activeSeason, seasonPrefs]
  );
  const handleUpdateSeasonPrefs = useCallback((patch: Partial<SeasonPreferences>) => {
    setSeasonPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveSeasonPreferences(next);
      return next;
    });
  }, []);
  const handleClearSnow = useCallback(() => {
    setClearSnowSignal((prev) => prev + 1);
  }, []);
  const [utilityInitialTab, setUtilityInitialTab] = useState<SecurityUtilityTab>('speedtest');
  const [mobileDevices, setMobileDevices] = useState<MobileDeviceProfile[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.mobileDevices, [] as MobileDeviceProfile[]))
  );
  const [mobileFindings, setMobileFindings] = useState<MobilePermissionFinding[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.mobileFindings, [] as MobilePermissionFinding[]))
  );
  const [completedRepairSteps, setCompletedRepairSteps] = useState<string[]>(() =>
    loadStored<string[]>(STORAGE_KEYS.mobileRepairSteps, [])
  );
  const [completedHardeningIds, setCompletedHardeningIds] = useState<string[]>(() =>
    loadStored<string[]>(STORAGE_KEYS.mobileHardening, ['h-ios-upd', 'h-and-play'])
  );
  const [wifiCheckedIds, setWifiCheckedIds] = useState<string[]>(() =>
    loadStored<string[]>(STORAGE_KEYS.wifiChecks, ['wifi-wpa3', 'wifi-admin'])
  );
  const [cloudUid, setCloudUid] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [appConfig, setAppConfig] = useState<AppFeatureConfig>(DEFAULT_APP_CONFIG);
  const [isAppAdmin, setIsAppAdmin] = useState(false);
  const [userSuspendedReason, setUserSuspendedReason] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    document.documentElement.dataset.season = activeSeasonId;
  }, [activeSeasonId]);

  useEffect(() => {
    document.documentElement.dataset.contrast = contrastPreset;
    document.documentElement.classList.toggle('dark', !isLightUiTheme(contrastPreset));
    try {
      window.localStorage.setItem(STORAGE_KEYS.contrast, JSON.stringify(contrastPreset));
    } catch {
      // Ignore storage errors
    }
  }, [contrastPreset]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.mobileDevices, JSON.stringify(mobileDevices));
      window.localStorage.setItem(STORAGE_KEYS.mobileFindings, JSON.stringify(mobileFindings));
      window.localStorage.setItem(STORAGE_KEYS.mobileRepairSteps, JSON.stringify(completedRepairSteps));
      window.localStorage.setItem(STORAGE_KEYS.mobileHardening, JSON.stringify(completedHardeningIds));
      window.localStorage.setItem(STORAGE_KEYS.wifiChecks, JSON.stringify(wifiCheckedIds));
    } catch {
      // Ignore storage errors
    }
  }, [mobileDevices, mobileFindings, completedRepairSteps, completedHardeningIds, wifiCheckedIds]);

  const [geoVectors, setGeoVectors] = useState<GeoAttackVector[]>([]);
  const [liveIntel, setLiveIntel] = useState<LiveThreatIntelPayload | null>(null);
  const [liveIntelLoading, setLiveIntelLoading] = useState(false);
  const [liveIntelError, setLiveIntelError] = useState('');
  const [bandwidthTick, setBandwidthTick] = useState(0);
  const [alertSoundEnabled, setAlertSoundEnabled] = useState(false);

  const [selectedThreatId, setSelectedThreatId] = useState<string | null>(null);
  const [streamActive, setStreamActive] = useState(false);
  const [latestSqliResult, setLatestSqliResult] = useState<SqliAnalysisResult | null>(null);

  const refreshLiveIntel = useCallback(async (forceRefresh = false) => {
    setLiveIntelLoading(true);
    setLiveIntelError('');
    try {
      const resp = await fetch(`/api/threat-intel/live${forceRefresh ? '?refresh=1' : ''}`, {
        cache: forceRefresh ? 'no-store' : 'default',
      });
      if (!resp.ok) {
        setLiveIntelError(`Feed unavailable (HTTP ${resp.status})`);
        return;
      }
      const data = (await resp.json()) as LiveThreatIntelPayload;
      setLiveIntel(data);
    } catch {
      setLiveIntelError('Unable to reach /api/threat-intel/live right now.');
    } finally {
      setLiveIntelLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshLiveIntel(false);
  }, [refreshLiveIntel]);

  const combinedGeoVectors = useMemo(() => {
    const merged = [...geoVectors, ...(liveIntel?.vectors ?? [])];
    const seen = new Set<string>();
    return merged.filter((v) => {
      if (seen.has(v.id)) return false;
      seen.add(v.id);
      return true;
    });
  }, [geoVectors, liveIntel]);

  const threatsRef = useRef(threats);
  threatsRef.current = threats;
  const criticalAlertsRef = useRef(criticalAlerts);
  criticalAlertsRef.current = criticalAlerts;
  const rulesRef = useRef(rules);
  rulesRef.current = rules;
  const webhookRef = useRef(webhookConfig);
  webhookRef.current = webhookConfig;
  const securityHydratedUidRef = useRef<string | null>(null);

  void criticalAlertsRef;
  void rulesRef;
  void evaluateEventAgainstRules;
  void playCriticalAlertChime;
  void setBandwidthTick;
  void getMaxIncidentOffset;
  void INCIDENT_ID_BASE;

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(STORAGE_KEYS.lang, JSON.stringify(lang));
    } catch {
      // Ignore quota
    }
  }, [lang]);

  useEffect(() => {
    try {
      if (session) {
        window.localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.session);
      }
    } catch {
      // Ignore quota
    }
  }, [session]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
      window.localStorage.setItem(STORAGE_KEYS.threats, JSON.stringify(threats));
      window.localStorage.setItem(STORAGE_KEYS.vulns, JSON.stringify(vulnerabilities));
      window.localStorage.setItem(STORAGE_KEYS.rules, JSON.stringify(rules));
      window.localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(notes));
      window.localStorage.setItem(STORAGE_KEYS.criticalAlerts, JSON.stringify(criticalAlerts));
      window.localStorage.setItem(STORAGE_KEYS.devices, JSON.stringify(devices));
      window.localStorage.setItem(STORAGE_KEYS.endpointFindings, JSON.stringify(endpointFindings));
      window.localStorage.setItem(STORAGE_KEYS.persistence, JSON.stringify(persistence));
      window.localStorage.setItem(STORAGE_KEYS.processes, JSON.stringify(processes));
      window.localStorage.setItem(STORAGE_KEYS.scanHistory, JSON.stringify(scanHistory));
      window.localStorage.setItem(STORAGE_KEYS.checklists, JSON.stringify(completedStepsByIncident));
    } catch {
      // Ignore quota
    }
  }, [
    accounts,
    threats,
    vulnerabilities,
    rules,
    notes,
    criticalAlerts,
    devices,
    endpointFindings,
    persistence,
    processes,
    scanHistory,
    completedStepsByIncident,
  ]);

  // Persist unified real security workspace locally and debounce-sync to Firestore when signed in
  useEffect(() => {
    const nextWorkspace = {
      devices,
      unifiedScans,
      webhookConfig,
      updatedAt: new Date().toISOString(),
    };
    saveLocalSecurityWorkspace(nextWorkspace);
    if (!cloudUid || securityHydratedUidRef.current !== cloudUid) return;
    const timer = window.setTimeout(() => {
      void saveSecurityWorkspaceCloud(cloudUid, nextWorkspace).catch((err) =>
        console.error('Security workspace cloud sync failed:', err)
      );
    }, 900);
    return () => window.clearTimeout(timer);
  }, [cloudUid, devices, unifiedScans, webhookConfig]);

  // Startup Firestore connectivity test + global appConfig + Auth state gate
  useEffect(() => {
    void testConnection();
    void fetchGlobalAppConfig().then((cfg) => setAppConfig(cfg));
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      // Never let a background Firebase owner token overwrite an explicit local session.
      const currentSession = sessionRef.current;
      if (currentSession && currentSession.authProvider === 'local') {
        setCloudUid(null);
        setIsAppAdmin(false);
        setUserSuspendedReason(null);
        setAuthReady(true);
        return;
      }
      if (fbUser && fbUser.emailVerified) {
        setCloudUid(fbUser.uid);
        try {
          const [profile, delegated] = await Promise.all([
            ensureUserProfile(fbUser),
            isOwnerAdminUser(fbUser) ? Promise.resolve(true) : checkIsDelegatedAdmin(fbUser.uid),
          ]);
          // Re-check after async calls in case user switched to local mid-flight.
          const latest = sessionRef.current;
          if (latest && latest.authProvider === 'local') {
            setCloudUid(null);
            setIsAppAdmin(false);
            setAuthReady(true);
            return;
          }
          const ownerOrAdmin = isOwnerAdminUser(fbUser) || delegated;
          setIsAppAdmin(ownerOrAdmin);
          const modRecord = await syncOwnModerationRecord(fbUser, profile.role).catch(() => null);
          if (modRecord?.status === 'suspended' && !ownerOrAdmin) {
            setUserSuspendedReason(
              modRecord.reason || 'Your account has been suspended by the app administrator.'
            );
          } else {
            setUserSuspendedReason(null);
          }
          const resolvedProvider = resolveFirebaseAuthProviderKind(fbUser);
          setSession((prev) =>
            isFirebaseAuthProvider(prev?.authProvider) && prev?.id === fbUser.uid
              ? prev
              : {
                  mode: 'user',
                  id: fbUser.uid,
                  name: profile.displayName,
                  email: profile.email,
                  role: profile.role,
                  signedInAt: new Date().toISOString(),
                  authProvider: resolvedProvider,
                }
          );
          const [hydrated, secCloud] = await Promise.all([
            hydrateUserCloudState(fbUser.uid),
            loadSecurityWorkspaceCloud(fbUser.uid).catch(() => null),
          ]);
          if (hydrated.rules.length > 0) {
            setRules((prev) => dedupeById([...hydrated.rules, ...prev]));
          }
          if (hydrated.notes.length > 0) {
            setNotes((prev) => dedupeById([...hydrated.notes, ...prev]));
          }
          if (hydrated.scanHistory.length > 0) {
            setScanHistory((prev) => dedupeById([...hydrated.scanHistory, ...prev]).slice(0, 20));
          }
          if (secCloud) {
            const merged = mergeSecurityWorkspaces(loadLocalSecurityWorkspace(), secCloud);
            setDevices(merged.devices);
            setUnifiedScans(merged.unifiedScans);
            setWebhookConfig(merged.webhookConfig);
          }
          securityHydratedUidRef.current = fbUser.uid;
          const stateKeys = Object.keys(hydrated.incidentStates);
          if (stateKeys.length > 0) {
            setCompletedStepsByIncident((prev) => {
              const next = { ...prev };
              for (const k of stateKeys) {
                next[k] = hydrated.incidentStates[k].completedSteps;
              }
              return next;
            });
            setThreats((prev) =>
              prev.map((ev) => {
                const st = hydrated.incidentStates[ev.id];
                return st ? { ...ev, status: st.status, assignee: st.assignee } : ev;
              })
            );
          }
          if (Object.keys(hydrated.quarantineStatuses).length > 0) {
            setEndpointFindings((prev) =>
              prev.map((f) => {
                const st = hydrated.quarantineStatuses[f.id];
                return st ? { ...f, status: st } : f;
              })
            );
          }
        } catch (err) {
          console.error('Cloud hydration failed:', err);
        }
      } else {
        securityHydratedUidRef.current = null;
        setCloudUid(null);
        setIsAppAdmin(false);
        setUserSuspendedReason(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Global Ctrl+K / Cmd+K Quick Search Shortcut (when inside workspace)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!session) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session]);

  void authReady;

  const dispatchWebhookIfMatched = (event: ThreatEvent) => {
    const wh = webhookRef.current;
    if (!wh.enabled || !wh.url) return;
    const matches =
      event.severity === 'critical' || (wh.minSeverity === 'high' && event.severity === 'high');
    if (!matches) return;
    void fetch('/api/alerts/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: wh.url,
        severity: event.severity.toUpperCase(),
        title: event.title,
        category: event.category,
        target: event.targetAsset,
        summary: event.summary,
      }),
    })
      .then(async (resp) => {
        if (!resp.ok) return;
        const data = (await resp.json()) as { statusCode?: number; latencyMs?: number };
        setWebhookConfig((prev) => ({
          ...prev,
          lastDispatchedAt: new Date().toISOString(),
          lastStatus: `HTTP ${data.statusCode ?? 200} · ${data.latencyMs ?? 0}ms`,
        }));
      })
      .catch(() => {
        // Fire-and-forget notification failure should not interrupt triage
      });
  };

  // Periodic real host telemetry tick when live auto-refresh is enabled
  useEffect(() => {
    if (!session || !streamActive) return;
    const timer = window.setInterval(() => {
      setBandwidthTick((prev) => prev + 1);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [session, streamActive]);

  const postureScore = useMemo(
    () => calculatePostureScore(vulnerabilities).score,
    [vulnerabilities]
  );
  const openIncidentCount = useMemo(
    () => threats.filter((t) => t.status !== 'resolved').length,
    [threats]
  );
  const openVulnCount = useMemo(
    () => vulnerabilities.filter((v) => v.status !== 'remediated').length,
    [vulnerabilities]
  );
  const activeRuleCount = useMemo(() => rules.filter((r) => r.enabled).length, [rules]);
  const activeEndpointThreats = useMemo(
    () => endpointFindings.filter((f) => f.status === 'active').length,
    [endpointFindings]
  );
  const realNodes = useMemo(() => scanHistoryToNetworkNodes(scanHistory), [scanHistory]);

  const verifiedAdminAccess = canRenderAdminDashboard(isAppAdmin, cloudUid, session);

  const navigateSection = (section: NavSection) => {
    setActiveSection(resolveSafeSection(section, verifiedAdminAccess, 'overview'));
  };

  useEffect(() => {
    if (activeSection === 'admin' && !verifiedAdminAccess) {
      setActiveSection('overview');
    }
  }, [activeSection, verifiedAdminAccess]);

  const openLoginModal = (reason?: string, initialTab?: 'signin' | 'register' | 'reset') =>
    setAuthModalState({ open: true, reason, initialTab });

  const handleAuthenticated = (nextSession: UserSession, newAccount?: StoredAccount) => {
    if (newAccount) {
      setAccounts((prev) => dedupeById([newAccount, ...prev]));
    }
    if (!isFirebaseAuthProvider(nextSession.authProvider)) {
      // Sign out any lingering Firebase Auth token when switching to a local/demo account.
      void signOut(auth).catch(() => {});
      setIsAppAdmin(false);
      setCloudUid(null);
      setUserSuspendedReason(null);
      setActiveSection((prev) => resolveSafeSection(prev, false, 'overview'));
    }
    sessionRef.current = nextSession;
    setSession(nextSession);
    setAuthModalState({ open: false });
  };

  const handleInspectThreat = (threatId: string) => {
    setSelectedThreatId(threatId);
    setActiveSection('threats');
  };

  const handleAcknowledgeCriticalAlert = (alertId: string) => {
    setCriticalAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a))
    );
  };

  const handleAcknowledgeAllCriticalAlerts = () => {
    setCriticalAlerts((prev) => prev.map((a) => ({ ...a, acknowledged: true })));
  };

  const handleUpdateThreatStatus = (id: string, status: IncidentStatus) => {
    setThreats((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    if (status === 'resolved' || status === 'contained') {
      setCriticalAlerts((prev) =>
        prev.map((a) => (a.incidentId === id ? { ...a, acknowledged: true } : a))
      );
    }
    if (cloudUid) {
      const target = threatsRef.current.find((t) => t.id === id);
      void saveIncidentStateCloud(cloudUid, {
        incidentId: id,
        status,
        assignee: target?.assignee ?? session?.name ?? 'Security Analyst',
        completedSteps: completedStepsByIncident[id] ?? [],
      }).catch((err) => console.error(err));
    }
  };

  const handleUpdateThreatAssignee = (id: string, assignee: string) => {
    setThreats((prev) => prev.map((t) => (t.id === id ? { ...t, assignee } : t)));
    if (cloudUid) {
      const target = threatsRef.current.find((t) => t.id === id);
      void saveIncidentStateCloud(cloudUid, {
        incidentId: id,
        status: target?.status ?? 'open',
        assignee,
        completedSteps: completedStepsByIncident[id] ?? [],
      }).catch((err) => console.error(err));
    }
  };

  const handleToggleChecklistStep = (incidentId: string, stepId: string) => {
    const prevSteps = completedStepsByIncident[incidentId] ?? [];
    const nextSteps = prevSteps.includes(stepId)
      ? prevSteps.filter((s) => s !== stepId)
      : [...prevSteps, stepId].slice(0, 12);
    setCompletedStepsByIncident((prev) => ({ ...prev, [incidentId]: nextSteps }));
    if (cloudUid) {
      const target = threatsRef.current.find((t) => t.id === incidentId);
      void saveIncidentStateCloud(cloudUid, {
        incidentId,
        status: target?.status ?? 'open',
        assignee: target?.assignee ?? session?.name ?? 'Security Analyst',
        completedSteps: nextSteps,
      }).catch((err) => console.error(err));
    }
  };

  const handleRecordUnifiedScan = (entry: UnifiedScanEntry) => {
    setUnifiedScans((prev) => dedupeById([entry, ...prev]).slice(0, 60));
  };

  const handleSaveDomainScan = (result: LiveDomainDiagnosticResult) => {
    const localRecord: SavedDomainScan = {
      id: `SCAN-${Date.now().toString(36).toUpperCase()}`,
      domain: result.domain,
      tlsGrade: result.tls.grade,
      tlsScore: Math.round(result.tls.score),
      headerScore: Math.round(result.http.headerScore),
      protocol: result.tls.protocol,
      cipher: result.tls.cipher,
      issuer: result.tls.issuer,
      expiresInDays: Math.round(result.tls.expiresInDays),
      summary: `TLS ${result.tls.protocol} (${result.tls.grade}) · Headers ${result.http.headerScore}/100`,
      createdAt: result.checkedAt,
    };
    setScanHistory((prev) => dedupeById([localRecord, ...prev]).slice(0, 20));
    handleRecordUnifiedScan({
      id: `TLS-${localRecord.id}`,
      kind: 'tls',
      target: result.domain,
      score: Math.round((result.tls.score + result.http.headerScore) / 2),
      findingsCount: result.tls.grade === 'A+' || result.tls.grade === 'A' ? 0 : 1,
      severity:
        result.tls.grade === 'F' || result.tls.grade === 'D'
          ? 'high'
          : result.tls.grade === 'C'
            ? 'medium'
            : 'info',
      summary: localRecord.summary,
      createdAt: result.checkedAt,
    });
    if (cloudUid) {
      void saveDomainScanCloud(cloudUid, result)
        .then((saved) => {
          setScanHistory((prev) =>
            dedupeById([saved, ...prev.filter((p) => p.id !== localRecord.id)]).slice(0, 20)
          );
        })
        .catch((err) => console.error(err));
    }
  };

  const handleSignOut = () => {
    void signOut(auth).catch(() => {});
    setIsAppAdmin(false);
    setCloudUid(null);
    setUserSuspendedReason(null);
    setActiveSection('overview');
    sessionRef.current = null;
    setSession(null);
  };

  const handleUpdateProfile = (nextName: string, nextEmail: string): { ok: boolean; message: string } => {
    if (!session || session.mode !== 'user') {
      return { ok: false, message: lang === 'km' ? 'សូមចូលប្រើជាមុនសិន។' : 'Please sign in first.' };
    }
    if (isFirebaseAuthProvider(session.authProvider)) {
      const cleanName = nextName.trim();
      if (cleanName.length < 2) {
        return {
          ok: false,
          message: lang === 'km' ? 'ឈ្មោះត្រូវមានយ៉ាងតិច 2 តួអក្សរ។' : 'Display name must be at least 2 characters.',
        };
      }
      setSession((prev) => (prev ? { ...prev, name: cleanName.slice(0, 80) } : prev));
      return {
        ok: true,
        message: lang === 'km' ? 'បានរក្សាទុកឈ្មោះបង្ហាញជោគជ័យ។' : 'Display name updated successfully.',
      };
    }
    const res = updateLocalAccountProfile(accounts, session.id, nextName, nextEmail);
    if (!res.ok) return { ok: false, message: res.error };
    setAccounts(res.accounts);
    setSession((prev) => (prev ? { ...prev, name: res.account.name, email: res.account.email } : prev));
    return {
      ok: true,
      message: lang === 'km' ? 'បានកែប្រែព័ត៌មានប្រវត្តិរូបជោគជ័យ។' : 'Profile updated successfully.',
    };
  };

  const handleChangePassword = (
    currentPassword: string,
    newPassword: string
  ): { ok: boolean; message: string } => {
    if (!session || session.mode !== 'user' || isFirebaseAuthProvider(session.authProvider)) {
      return { ok: false, message: 'Password changes apply only to local accounts.' };
    }
    const res = changeLocalPassword(accounts, session.id, currentPassword, newPassword);
    if (!res.ok) return { ok: false, message: res.error };
    setAccounts(res.accounts);
    return {
      ok: true,
      message: lang === 'km' ? 'បានផ្លាស់ប្តូរពាក្យសម្ងាត់ជោគជ័យ!' : 'Password changed successfully.',
    };
  };

  const handleResetPassword = (
    targetEmail: string,
    newPassword: string
  ): { ok: boolean; message: string } => {
    const res = resetLocalPasswordByEmail(accounts, targetEmail, newPassword);
    if (!res.ok) return { ok: false, message: res.error };
    setAccounts(res.accounts);
    return {
      ok: true,
      message:
        lang === 'km'
          ? `បានកំណត់ពាក្យសម្ងាត់ថ្មីសម្រាប់ ${res.account.email}`
          : `Password reset for ${res.account.email}.`,
    };
  };

  const handleClearLocalCache = () => {
    try {
      window.localStorage.removeItem('cyberverse_its_workspace_v1');
      window.localStorage.removeItem(STORAGE_KEYS.scanHistory);
      window.localStorage.removeItem(STORAGE_KEYS.checklists);
    } catch {
      // Ignore storage errors
    }
    setScanHistory([]);
    setCompletedStepsByIncident({});
  };

  const handleAddScanFindings = (newFindings: VulnerabilityFinding[]) => {
    setVulnerabilities((prev) => {
      const existingIds = new Set(prev.map((v) => v.id));
      const uniqueNew = newFindings.filter((f) => !existingIds.has(f.id));
      return [...uniqueNew, ...prev];
    });
  };

  const handleToggleFindingStatus = (id: string) => {
    setVulnerabilities((prev) =>
      prev.map((v) =>
        v.id === id ? { ...v, status: v.status === 'remediated' ? 'open' : 'remediated' } : v
      )
    );
  };

  const handleCreateRule = (ruleData: Omit<AlertRule, 'id' | 'createdAt' | 'triggerCount'>) => {
    const nextNum = rules.length + 1;
    const newRule: AlertRule = {
      ...ruleData,
      id: `RULE-${String(nextNum).padStart(2, '0')}-${Date.now().toString(36).slice(-2).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      triggerCount: 0,
    };
    setRules((prev) => [newRule, ...prev]);
    if (cloudUid) {
      void saveAlertRuleCloud(cloudUid, newRule).catch((err) => console.error(err));
    }
  };

  const handleToggleRule = (id: string) => {
    const target = rules.find((r) => r.id === id);
    const nextEnabled = target ? !target.enabled : true;
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));
    if (cloudUid && target) {
      void toggleAlertRuleCloud(cloudUid, id, nextEnabled).catch((err) => console.error(err));
    }
  };

  const handleDeleteRule = (id: string) => {
    setRules((prev) => prev.filter((r) => r.id !== id));
    if (cloudUid) {
      void deleteAlertRuleCloud(cloudUid, id).catch((err) => console.error(err));
    }
  };

  const handleAddNote = (relatedRef: string, content: string, author: string) => {
    const analyst = TEAM_ANALYSTS.find((a) => a.name === author);
    const newNote: CollaborationNote = {
      id: `NOTE-${Date.now().toString(36).toUpperCase()}`,
      author: author || session?.name || 'Security Analyst',
      role: analyst?.role ?? session?.role ?? 'SOC Analyst',
      timestamp: new Date().toISOString(),
      relatedRef,
      content,
    };
    setNotes((prev) => [newNote, ...prev]);
    if (cloudUid) {
      void saveNoteCloud(cloudUid, newNote).catch((err) => console.error(err));
    }
  };

  const handleDeleteNote = (noteId: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  };

  // Endpoint Shield handlers
  const handleAuthorizeDevice = (deviceId: string) => {
    setDevices((prev) =>
      prev.map((d) => (d.id === deviceId ? { ...d, permissionGranted: true } : d))
    );
  };

  const handleQuarantineFile = (fileId: string) => {
    const target = endpointFindings.find((f) => f.id === fileId);
    setEndpointFindings((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, status: 'quarantined' } : f))
    );
    if (cloudUid && target) {
      void saveQuarantineStateCloud(cloudUid, target, 'quarantined').catch((err) =>
        console.error(err)
      );
    }
  };

  const handleDeleteFiles = (fileIds: string[]) => {
    const idSet = new Set(fileIds);
    const targets = endpointFindings.filter((f) => idSet.has(f.id));
    setEndpointFindings((prev) =>
      prev.map((f) => (idSet.has(f.id) ? { ...f, status: 'deleted' } : f))
    );
    if (cloudUid) {
      for (const target of targets) {
        void saveQuarantineStateCloud(cloudUid, target, 'deleted').catch((err) =>
          console.error(err)
        );
      }
    }
  };

  const handleRestoreFile = (fileId: string) => {
    const target = endpointFindings.find((f) => f.id === fileId);
    setEndpointFindings((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, status: 'active' } : f))
    );
    if (cloudUid && target) {
      void saveQuarantineStateCloud(cloudUid, target, 'active').catch((err) => console.error(err));
    }
  };

  const handleTogglePersistence = (entryId: string) => {
    setPersistence((prev) =>
      prev.map((p) => (p.id === entryId ? { ...p, enabled: !p.enabled } : p))
    );
  };

  const handleTerminateProcess = (procId: string) => {
    setProcesses((prev) => prev.map((p) => (p.id === procId ? { ...p, terminated: true } : p)));
  };

  const handleToggleDeviceSetting = (
    deviceId: string,
    key: 'firewallEnabled' | 'realtimeProtection'
  ) => {
    setDevices((prev) =>
      prev.map((d) => (d.id === deviceId ? { ...d, [key]: !d[key] } : d))
    );
  };

  const handleAddDevice = (device: EndpointDevice) => {
    setDevices((prev) => dedupeById([device, ...prev]).slice(0, 20));
    handleRecordUnifiedScan({
      id: `DEVADD-${Date.now().toString(36).toUpperCase()}`,
      kind: 'endpoint',
      target: device.name,
      score: null,
      findingsCount: 0,
      severity: 'info',
      summary: `Registered ${device.osVersion} (${device.ip})`,
      createdAt: device.lastSeen,
    });
  };

  const handleRemoveDevice = (deviceId: string) => {
    setDevices((prev) => prev.filter((d) => d.id !== deviceId));
  };

  const handleQuickExportPdf = () => {
    setActiveSection('reports');
  };

  // Strict login/register gate: no guest access to the dashboard or tools
  if (!session) {
    return (
      <>
        <CyberVerseLanding
          lang={lang}
          activeTheme={contrastPreset}
          onSelectTheme={setContrastPreset}
          onChangeLanguage={setLang}
          onOpenLogin={() => openLoginModal(undefined, 'signin')}
          onOpenRegister={() => openLoginModal(undefined, 'register')}
          liveIntel={liveIntel}
          activeSeason={activeSeason}
          seasonPrefs={seasonPrefs}
          onUpdateSeasonPrefs={handleUpdateSeasonPrefs}
          onClearSnow={handleClearSnow}
        />
        <SeasonalParticleCanvas
          mode={particleMode}
          accentRgb={activeSeason.accentRgb}
          isLightTheme={false}
          density={seasonPrefs.particleDensity}
          windDrift={seasonPrefs.windDrift}
          snowAccumulation={seasonPrefs.snowAccumulation}
          clearSignal={clearSnowSignal}
        />
        <AuthGateModal
          open={authModalState.open}
          reason={authModalState.reason}
          initialTab={authModalState.initialTab}
          accounts={accounts}
          lang={lang}
          isLightTheme={isLightUiTheme(contrastPreset)}
          onClose={() => setAuthModalState({ open: false })}
          onAuthenticated={handleAuthenticated}
          onPasswordReset={setAccounts}
        />
      </>
    );
  }

  // Enforce suspended user block (never blocks owner/admin)
  if (userSuspendedReason && !isAppAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090C12] p-6 text-slate-100">
        <div className="max-w-md rounded-xl border border-red-800/70 bg-[#0E131B] p-6 text-center">
          <h1 className="font-display text-lg font-semibold text-red-300">
            {lang === 'km' ? 'គណនីត្រូវបានផ្អាកបណ្តោះអាសន្ន' : 'Account Suspended'}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">{userSuspendedReason}</p>
          <button
            type="button"
            onClick={handleSignOut}
            className="mt-5 rounded-md bg-slate-800 px-4 py-2 text-xs font-medium text-slate-100 hover:bg-slate-700"
          >
            {lang === 'km' ? 'ចាកចេញ' : 'Sign Out'}
          </button>
        </div>
      </div>
    );
  }

  // Enforce global maintenance mode (owner/admin always retains full access)
  if (appConfig.maintenanceMode && !isAppAdmin) {
    return (
      <>
        <div className="flex min-h-screen items-center justify-center bg-[#090C12] p-6 text-slate-100">
          <div className="max-w-md rounded-xl border border-amber-700/60 bg-[#0E131B] p-6 text-center">
            <h1 className="font-display text-lg font-semibold text-amber-300">
              {lang === 'km' ? 'កំពុងថែទាំប្រព័ន្ធ' : 'Scheduled Maintenance'}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {appConfig.maintenanceMessage}
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => openLoginModal()}
                className="rounded-md bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
              >
                {lang === 'km' ? 'ចូលប្រើ' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-md border border-slate-700 bg-[#090C12] px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                {lang === 'km' ? 'ចាកចេញ' : 'Back'}
              </button>
            </div>
          </div>
        </div>
        <AuthGateModal
          open={authModalState.open}
          reason={authModalState.reason}
          initialTab={authModalState.initialTab}
          accounts={accounts}
          lang={lang}
          isLightTheme={isLightUiTheme(contrastPreset)}
          onClose={() => setAuthModalState({ open: false })}
          onAuthenticated={handleAuthenticated}
          onPasswordReset={setAccounts}
        />
      </>
    );
  }

  return (
    <>
      <SidebarLayout
        activeSection={activeSection}
        onSelectSection={navigateSection}
        onQuickExportPdf={handleQuickExportPdf}
        onOpenLanding={() => setSession(null)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenAlertsDrawer={() => setAlertsDrawerOpen(true)}
        onSignOut={handleSignOut}
        session={session}
        isAppAdmin={verifiedAdminAccess}
        openIncidentCount={openIncidentCount}
        openVulnCount={openVulnCount}
        activeRuleCount={activeRuleCount}
        activeEndpointThreats={activeEndpointThreats}
        activeMobileFindings={mobileFindings.filter((f) => f.status === 'active').length}
        unreadAlertCount={criticalAlerts.filter((a) => !a.acknowledged).length}
        streamActive={streamActive}
        lang={lang}
        onChangeLanguage={setLang}
        contrastPreset={contrastPreset}
        onChangeContrastPreset={setContrastPreset}
        activeSeason={activeSeason}
        seasonPrefs={seasonPrefs}
        onUpdateSeasonPrefs={handleUpdateSeasonPrefs}
        onClearSnow={handleClearSnow}
        headerAlerts={
          <CriticalAlertCenter
            alerts={criticalAlerts}
            threats={threats}
            notes={notes}
            completedStepsByIncident={completedStepsByIncident}
            onToggleChecklistStep={handleToggleChecklistStep}
            soundEnabled={alertSoundEnabled}
            onToggleSound={() => setAlertSoundEnabled((prev) => !prev)}
            onAcknowledge={handleAcknowledgeCriticalAlert}
            onAcknowledgeAll={handleAcknowledgeAllCriticalAlerts}
            onInspectIncident={handleInspectThreat}
            lang={lang}
            open={alertsDrawerOpen}
            onOpenChange={setAlertsDrawerOpen}
            hideTrigger
          />
        }
      >

        {activeSection === 'cscareers' && (
          <CsCareerHubView
            lang={lang}
            studentName={session.name}
            onNavigateSection={navigateSection}
          />
        )}

        {activeSection === 'aegis' && (
          <AegisZeroView
            lang={lang}
            onRecordScan={handleRecordUnifiedScan}
            liveIntel={liveIntel}
            liveIntelLoading={liveIntelLoading}
            onRefreshLiveIntel={() => void refreshLiveIntel(true)}
          />
        )}

        {activeSection === 'packager' && (
          <DesktopPackagerView lang={lang} />
        )}

        {activeSection === 'endpoint' &&
          (!appConfig.endpointShieldEnabled && !verifiedAdminAccess ? (
            <div className="rounded-xl border border-amber-700/50 bg-[#0E131B] p-8 text-center text-sm text-amber-200">
              {lang === 'km'
                ? 'មុខងារការពារកុំព្យូទ័រត្រូវបានផ្អាកបណ្តោះអាសន្នដើម្បីថែទាំប្រព័ន្ធ។'
                : 'Endpoint Shield is temporarily paused for maintenance.'}
            </div>
          ) : (
            <EndpointSecurityView
              devices={devices}
              findings={endpointFindings}
              persistence={persistence}
              processes={processes}
              lang={lang}
              onAuthorizeDevice={handleAuthorizeDevice}
              onQuarantineFile={handleQuarantineFile}
              onDeleteFiles={handleDeleteFiles}
              onRestoreFile={handleRestoreFile}
              onTogglePersistence={handleTogglePersistence}
              onTerminateProcess={handleTerminateProcess}
              onToggleDeviceSetting={handleToggleDeviceSetting}
              onAddDevice={handleAddDevice}
              onRemoveDevice={handleRemoveDevice}
            />
          ))}

        {activeSection === 'mobile' &&
          (!appConfig.mobileRepairEnabled && !verifiedAdminAccess ? (
            <div className="rounded-xl border border-amber-700/50 bg-[#0E131B] p-8 text-center text-sm text-amber-200">
              {lang === 'km'
                ? 'មុខងារជួសជុលទូរស័ព្ទត្រូវបានផ្អាកបណ្តោះអាសន្នដើម្បីថែទាំប្រព័ន្ធ។'
                : 'Mobile & iPad Repair Hub is temporarily paused for maintenance.'}
            </div>
          ) : (
            <MobileSecurityView
              devices={mobileDevices}
              findings={mobileFindings}
              completedRepairSteps={completedRepairSteps}
              completedHardeningIds={completedHardeningIds}
              lang={lang}
              activeSeason={activeSeason}
              liveIntel={liveIntel}
              geoVectors={combinedGeoVectors}
              onClose={() => setActiveSection('overview')}
              onAuthorizeDevice={(deviceId) =>
                setMobileDevices((prev) =>
                  prev.map((d) =>
                    d.id === deviceId
                      ? { ...d, authorized: true, lastCheckedAt: new Date().toISOString() }
                      : d
                  )
                )
              }
              onAddDevice={(device) =>
                setMobileDevices((prev) => dedupeById([device, ...prev]).slice(0, 20))
              }
              onRemoveDevice={(deviceId) =>
                setMobileDevices((prev) => prev.filter((d) => d.id !== deviceId))
              }
              onUpdateFindingStatus={(findingId, status) =>
                setMobileFindings((prev) =>
                  prev.map((f) => (f.id === findingId ? { ...f, status } : f))
                )
              }
              onToggleRepairStep={(stepId) =>
                setCompletedRepairSteps((prev) =>
                  prev.includes(stepId) ? prev.filter((id) => id !== stepId) : [...prev, stepId]
                )
              }
              onToggleHardeningItem={(itemId) =>
                setCompletedHardeningIds((prev) =>
                  prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
                )
              }
              onOpenSavedWifi={() => {
                setUtilityInitialTab('savedwifi');
                setActiveSection('toolkit');
              }}
            />
          ))}

        {activeSection === 'itspro' && (
          <ItsProSuiteView lang={lang} technicianName={session.name} cloudUid={cloudUid} />
        )}

        {activeSection === 'hub' && (
          <SocToolsHub
            lang={lang}
            openIncidentCount={openIncidentCount}
            openVulnCount={openVulnCount}
            activeRuleCount={activeRuleCount}
            activeEndpointThreats={activeEndpointThreats}
            activeMobileFindings={mobileFindings.filter((f) => f.status === 'active').length}
            liveDomainAuditEnabled={appConfig.liveDomainAuditEnabled}
            wifiRecoveryEnabled={appConfig.wifiRecoveryEnabled}
            onSelectSection={setActiveSection}
          />
        )}

        {activeSection === 'admin' && verifiedAdminAccess && cloudUid && (
          <AdminDashboardView
            isAuthorized={verifiedAdminAccess}
            lang={lang}
            actorUid={cloudUid}
            actorEmail={session.email}
            config={appConfig}
            onConfigChange={setAppConfig}
          />
        )}

        {activeSection === 'overview' && (
          <OverviewView
            postureScore={postureScore}
            threats={threats}
            vulnerabilities={vulnerabilities}
            nodes={realNodes}
            rules={rules}
            devices={devices}
            endpointFindings={endpointFindings}
            geoVectors={combinedGeoVectors}
            liveIntel={liveIntel}
            liveIntelLoading={liveIntelLoading}
            onRefreshLiveIntel={() => void refreshLiveIntel(true)}
            streamActive={streamActive}
            onToggleStream={() => setStreamActive((prev) => !prev)}
            onNavigate={setActiveSection}
            onInspectThreat={handleInspectThreat}
            lang={lang}
            bandwidthTick={bandwidthTick}
            unifiedScans={unifiedScans}
            isCloudSynced={Boolean(cloudUid)}
            onClearScanHistory={() => setUnifiedScans([])}
            activeSeason={activeSeason}
          />
        )}

        {activeSection === 'threats' && (
          <ThreatFeedView
            threats={threats}
            selectedThreatId={selectedThreatId}
            onSelectThreat={setSelectedThreatId}
            onUpdateThreatStatus={handleUpdateThreatStatus}
            onUpdateThreatAssignee={handleUpdateThreatAssignee}
            completedStepsByIncident={completedStepsByIncident}
            onToggleChecklistStep={handleToggleChecklistStep}
            streamActive={streamActive}
            onToggleStream={() => setStreamActive((prev) => !prev)}
            notes={notes}
            onAddNote={handleAddNote}
            liveIntel={liveIntel}
            liveIntelLoading={liveIntelLoading}
            onRefreshLiveIntel={() => void refreshLiveIntel(true)}
            onTriageLiveVector={(vec) => {
              const id = `INT-${vec.sourceIp.replace(/\./g, '')}`.slice(0, 16);
              const existing = threats.find((t) => t.id === id);
              if (existing) {
                setSelectedThreatId(existing.id);
                return;
              }
              const incident: ThreatEvent = {
                id,
                timestamp: vec.timestamp || new Date().toISOString(),
                severity: vec.severity,
                category: vec.vectorType === 'Botnet C2' ? 'Brute Force' : 'Port Exposure',
                title: `${vec.vectorType}: ${vec.sourceIp} (${vec.originCountry})`,
                sourceIp: vec.sourceIp,
                targetAsset: vec.targetHost,
                sensor: vec.vectorType === 'Botnet C2' ? 'abuse.ch Feodo' : 'SANS DShield',
                status: 'investigating',
                assignee: session.name || 'Analyst',
                summary: `${vec.originCity} · ${vec.asn} · ${vec.protocol} · Throughput ${vec.throughputMbps} Mbps.`,
                recommendedAction: 'Block source indicator in perimeter firewall / WAF and audit outbound connections.',
              };
              setThreats((prev) => dedupeById([incident, ...prev]));
              setSelectedThreatId(id);
            }}
            onLogRealIpIncident={(result: LiveGeoIpResult) => {
              const id = `LIVE-${Date.now().toString().slice(-5)}`;
              const loc = [result.city, result.country].filter(Boolean).join(', ');
              const targetLabel = result.reverseDns || 'cyberverse-soc-host';
              const newThreat: ThreatEvent = {
                id,
                timestamp: result.checkedAt,
                severity: 'medium',
                category: 'Port Exposure',
                title: `Verified IP Lookup: ${result.ip} (${loc})`,
                sourceIp: result.ip,
                targetAsset: targetLabel,
                sensor: 'Live GeoIP + DNS PTR',
                status: 'investigating',
                assignee: session.name || 'Analyst',
                summary: `ISP: ${result.isp} (${result.asn}). PTR: ${result.reverseDns || 'None'}. Source: ${result.source}.`,
                recommendedAction: 'Verify whether this external IP is authorized in firewall allowlists or block if malicious.',
              };
              setThreats((prev) => [newThreat, ...prev]);
              setSelectedThreatId(id);
              if (result.latitude !== null && result.longitude !== null) {
                setGeoVectors((prev) => [
                  {
                    id: `GEO-${id}`,
                    timestamp: result.checkedAt,
                    sourceIp: result.ip,
                    originCountry: result.country || 'Unknown',
                    originCity: result.city || 'Unknown',
                    asn: `${result.asn} ${result.isp}`.slice(0, 48),
                    sourceLat: result.latitude!,
                    sourceLon: result.longitude!,
                    targetHost: targetLabel,
                    targetCity: 'Phnom Penh SOC',
                    targetLat: 11.5564,
                    targetLon: 104.9282,
                    vectorType: 'SQLi Probe',
                    protocol: 'HTTPS 443/TCP',
                    severity: 'medium',
                    action: 'Rate-Limited',
                    throughputMbps: 1,
                    packetsPerSec: 120,
                  },
                  ...prev.slice(0, 29),
                ]);
              }
            }}
            onImportParsedIncidents={(events: ThreatEvent[]) => {
              setThreats((prev) => dedupeById([...events, ...prev]).slice(0, 200));
              if (events[0]) setSelectedThreatId(events[0].id);
              for (const ev of events.slice(0, 3)) {
                dispatchWebhookIfMatched(ev);
              }
            }}
            onRecordScan={handleRecordUnifiedScan}
            currentUserName={session.name || 'Security Analyst'}
            lang={lang}
          />
        )}

        {activeSection === 'vulnerabilities' && (
          <VulnScannerView
            nodes={realNodes}
            vulnerabilities={vulnerabilities}
            onAddScanFindings={handleAddScanFindings}
            onToggleFindingStatus={handleToggleFindingStatus}
            lang={lang}
            onRecordScan={handleRecordUnifiedScan}
            liveIntel={liveIntel}
            liveIntelLoading={liveIntelLoading}
            onRefreshLiveIntel={() => void refreshLiveIntel(true)}
          />
        )}

        {activeSection === 'network' && (
          <NetworkPortsView
            nodes={realNodes}
            geoVectors={combinedGeoVectors}
            threats={threats}
            liveIntel={liveIntel}
            liveIntelLoading={liveIntelLoading}
            liveIntelError={liveIntelError}
            onRefreshLiveIntel={() => void refreshLiveIntel(true)}
            onInspectThreat={handleInspectThreat}
            lang={lang}
            onRecordScan={handleRecordUnifiedScan}
          />
        )}

        {activeSection === 'tls' && (
          <TlsAnalyzerView
            nodes={realNodes}
            lang={lang}
            scanHistory={scanHistory}
            isCloudSynced={Boolean(cloudUid)}
            onSaveScanResult={handleSaveDomainScan}
          />
        )}

        {activeSection === 'sqli' && (
          <SqliDetectorView latestResult={latestSqliResult} onSaveResult={setLatestSqliResult} />
        )}

        {activeSection === 'toolkit' && (
          <SecurityUtilitiesView
            lang={lang}
            wifiCheckedIds={wifiCheckedIds}
            initialTab={utilityInitialTab}
            onRecordScan={handleRecordUnifiedScan}
            onToggleWifiCheck={(id) =>
              setWifiCheckedIds((prev) =>
                prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
              )
            }
          />
        )}

        {activeSection === 'alerts' && (
          <AlertRulesView
            rules={rules}
            threats={threats}
            onCreateRule={handleCreateRule}
            onToggleRule={handleToggleRule}
            onDeleteRule={handleDeleteRule}
            lang={lang}
            webhookConfig={webhookConfig}
            isCloudSynced={Boolean(cloudUid)}
            onSaveWebhookConfig={(next) => setWebhookConfig(next)}
          />
        )}

        {activeSection === 'reports' && (
          <ReportsTeamView
            postureScore={postureScore}
            threats={threats}
            vulnerabilities={vulnerabilities}
            nodes={realNodes}
            sqliResult={latestSqliResult}
            notes={notes}
            onAddNote={handleAddNote}
            onDeleteNote={handleDeleteNote}
            currentUserName={session.name || 'Security Analyst'}
            lang={lang}
            unifiedScans={unifiedScans}
            isCloudSynced={Boolean(cloudUid)}
            liveIntel={liveIntel}
          />
        )}

        {activeSection === 'settings' && (
          <ProfileSettingsView
            lang={lang}
            session={session}
            cloudUid={cloudUid}
            contrastPreset={contrastPreset}
            alertSoundEnabled={alertSoundEnabled}
            streamActive={streamActive}
            onChangeLanguage={setLang}
            onChangeContrastPreset={setContrastPreset}
            onToggleAlertSound={() => setAlertSoundEnabled((prev) => !prev)}
            onToggleStreamActive={() => setStreamActive((prev) => !prev)}
            onUpdateProfile={handleUpdateProfile}
            onChangePassword={handleChangePassword}
            onResetPassword={handleResetPassword}
            onClearLocalCache={handleClearLocalCache}
            onOpenLogin={(initialTab) => openLoginModal(undefined, initialTab)}
            onSignOut={handleSignOut}
          />
        )}
      </SidebarLayout>

      <CommandPaletteModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        lang={lang}
        isAppAdmin={verifiedAdminAccess}
        threats={threats}
        endpointFindings={endpointFindings}
        nodes={realNodes}
        onNavigateSection={navigateSection}
        onInspectThreat={handleInspectThreat}
      />

      <AuthGateModal
        open={authModalState.open}
        reason={authModalState.reason}
        initialTab={authModalState.initialTab}
        accounts={accounts}
        lang={lang}
        isLightTheme={isLightUiTheme(contrastPreset)}
        onClose={() => setAuthModalState({ open: false })}
        onAuthenticated={handleAuthenticated}
        onPasswordReset={setAccounts}
      />

      <SeasonalParticleCanvas
        mode={particleMode}
        accentRgb={activeSeason.accentRgb}
        isLightTheme={activeSection !== 'overview' && isLightUiTheme(contrastPreset)}
        density={seasonPrefs.particleDensity}
        windDrift={seasonPrefs.windDrift}
        snowAccumulation={seasonPrefs.snowAccumulation}
        clearSignal={clearSnowSignal}
      />
    </>
  );
}
