/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertRulesView } from './components/AlertRulesView';
import { AuthGateModal } from './components/AuthGateModal';
import {
  CriticalAlertCenter,
  playCriticalAlertChime,
} from './components/CriticalAlertCenter';
import { CyberVerseLanding } from './components/CyberVerseLanding';
import { EndpointSecurityView } from './components/EndpointSecurityView';
import { NetworkPortsView } from './components/NetworkPortsView';
import { OverviewView } from './components/OverviewView';
import { ReportsTeamView } from './components/ReportsTeamView';
import { SidebarLayout } from './components/SidebarLayout';
import { SqliDetectorView } from './components/SqliDetectorView';
import { ThreatFeedView } from './components/ThreatFeedView';
import { TlsAnalyzerView } from './components/TlsAnalyzerView';
import { VulnScannerView } from './components/VulnScannerView';
import { evaluateEventAgainstRules } from './lib/alertEngine';
import {
  canPerformProtectedAction,
  createGuestSession,
  DEFAULT_ACCOUNTS,
  type StoredAccount,
} from './lib/authSession';
import { getCyberVerseCopy } from './lib/cyberverseCopy';
import {
  generateDeepScanFinding,
  INITIAL_ENDPOINT_DEVICES,
  INITIAL_ENDPOINT_FINDINGS,
  INITIAL_PERSISTENCE_ENTRIES,
  INITIAL_PROCESSES,
} from './lib/endpointEngine';
import { createNextGeoVector, INITIAL_GEO_VECTORS } from './lib/geoTelemetry';
import {
  INITIAL_ALERT_RULES,
  INITIAL_NETWORK_NODES,
  INITIAL_NOTES,
  INITIAL_THREAT_EVENTS,
  INITIAL_VULNERABILITIES,
  STREAMING_THREAT_POOL,
  TEAM_ANALYSTS,
} from './lib/seedData';
import type {
  AlertRule,
  CollaborationNote,
  CriticalAlertNotification,
  EndpointDevice,
  EndpointFileFinding,
  GeoAttackVector,
  IncidentStatus,
  Language,
  NavSection,
  PersistenceEntry,
  RunningProcessItem,
  ScanDepth,
  SqliAnalysisResult,
  ThreatEvent,
  UserSession,
  VulnerabilityFinding,
} from './lib/types';
import { calculatePostureScore } from './lib/vulnScanner';

const STORAGE_KEYS = {
  threats: 'cyberverse_threats_v1',
  vulns: 'cyberverse_vulns_v1',
  rules: 'cyberverse_rules_v1',
  notes: 'cyberverse_notes_v1',
  lang: 'cyberverse_lang_v1',
  criticalAlerts: 'cyberverse_critical_alerts_v1',
  session: 'cyberverse_session_v1',
  accounts: 'cyberverse_accounts_v1',
  devices: 'cyberverse_devices_v1',
  endpointFindings: 'cyberverse_endpoint_findings_v1',
  persistence: 'cyberverse_persistence_v1',
  processes: 'cyberverse_processes_v1',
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

const INITIAL_CRITICAL_ALERTS: CriticalAlertNotification[] = INITIAL_THREAT_EVENTS.filter(
  (e) => e.severity === 'critical' && e.status !== 'resolved'
).map((e) => ({
  id: `ALERT-${e.id}`,
  incidentId: e.id,
  timestamp: e.timestamp,
  title: e.title,
  targetAsset: e.targetAsset,
  sourceIp: e.sourceIp,
  category: e.category,
  acknowledged: false,
}));

export default function App() {
  const [lang, setLang] = useState<Language>(() => loadStored<Language>(STORAGE_KEYS.lang, 'en'));
  const [accounts, setAccounts] = useState<StoredAccount[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.accounts, DEFAULT_ACCOUNTS))
  );
  const [session, setSession] = useState<UserSession | null>(() =>
    loadStored<UserSession | null>(STORAGE_KEYS.session, null)
  );
  const [authModalState, setAuthModalState] = useState<{ open: boolean; reason?: string }>({
    open: false,
  });

  const [activeSection, setActiveSection] = useState<NavSection>('endpoint');
  const [threats, setThreats] = useState<ThreatEvent[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.threats, INITIAL_THREAT_EVENTS))
  );
  const [vulnerabilities, setVulnerabilities] = useState<VulnerabilityFinding[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.vulns, INITIAL_VULNERABILITIES))
  );
  const [rules, setRules] = useState<AlertRule[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.rules, INITIAL_ALERT_RULES))
  );
  const [notes, setNotes] = useState<CollaborationNote[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.notes, INITIAL_NOTES))
  );
  const [criticalAlerts, setCriticalAlerts] = useState<CriticalAlertNotification[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.criticalAlerts, INITIAL_CRITICAL_ALERTS))
  );
  const [devices, setDevices] = useState<EndpointDevice[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.devices, INITIAL_ENDPOINT_DEVICES))
  );
  const [endpointFindings, setEndpointFindings] = useState<EndpointFileFinding[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.endpointFindings, INITIAL_ENDPOINT_FINDINGS))
  );
  const [persistence, setPersistence] = useState<PersistenceEntry[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.persistence, INITIAL_PERSISTENCE_ENTRIES))
  );
  const [processes, setProcesses] = useState<RunningProcessItem[]>(() =>
    dedupeById(loadStored(STORAGE_KEYS.processes, INITIAL_PROCESSES))
  );

  const [geoVectors, setGeoVectors] = useState<GeoAttackVector[]>(INITIAL_GEO_VECTORS);
  const [bandwidthTick, setBandwidthTick] = useState(0);
  const [alertSoundEnabled, setAlertSoundEnabled] = useState(false);

  const [selectedThreatId, setSelectedThreatId] = useState<string | null>(
    INITIAL_THREAT_EVENTS[0]?.id ?? null
  );
  const [streamActive, setStreamActive] = useState(true);
  const [latestSqliResult, setLatestSqliResult] = useState<SqliAnalysisResult | null>(null);

  const poolIndexRef = useRef<number | null>(null);
  const alertSeqRef = useRef(0);
  const geoSeqRef = useRef(0);
  const deepScanSeqRef = useRef(1);
  const threatsRef = useRef(threats);
  threatsRef.current = threats;
  const criticalAlertsRef = useRef(criticalAlerts);
  criticalAlertsRef.current = criticalAlerts;
  const rulesRef = useRef(rules);
  rulesRef.current = rules;
  const soundRef = useRef(alertSoundEnabled);
  soundRef.current = alertSoundEnabled;

  const isGuest = !canPerformProtectedAction(session);
  const authCopy = getCyberVerseCopy(lang).auth;

  const getNextIncidentSequence = () => {
    if (poolIndexRef.current === null) {
      poolIndexRef.current = getMaxIncidentOffset(
        threatsRef.current,
        criticalAlertsRef.current
      );
    }
    const existingIds = new Set([
      ...threatsRef.current.map((t) => t.id),
      ...criticalAlertsRef.current.map((a) => a.incidentId),
    ]);
    let next = poolIndexRef.current + 1;
    while (existingIds.has(`INC-${INCIDENT_ID_BASE + next}`)) {
      next += 1;
    }
    poolIndexRef.current = next;
    return next;
  };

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
  ]);

  const raiseCriticalAlertForEvent = (event: ThreatEvent) => {
    if (event.severity !== 'critical') return;
    alertSeqRef.current += 1;
    const notif: CriticalAlertNotification = {
      id: `ALERT-${event.id}-${Date.now().toString(36)}-${alertSeqRef.current}`,
      incidentId: event.id,
      timestamp: event.timestamp,
      title: event.title,
      targetAsset: event.targetAsset,
      sourceIp: event.sourceIp,
      category: event.category,
      acknowledged: false,
    };
    setCriticalAlerts((prev) => dedupeById([notif, ...prev]).slice(0, 20));
    if (soundRef.current) {
      playCriticalAlertChime();
    }
  };

  const ingestNextTelemetryEvent = (forceCritical = false) => {
    const seq = getNextIncidentSequence();
    const criticalTemplates = STREAMING_THREAT_POOL.filter((e) => e.severity === 'critical');
    const template =
      forceCritical && criticalTemplates.length > 0
        ? criticalTemplates[(seq - 1) % criticalTemplates.length]
        : STREAMING_THREAT_POOL[(seq - 1) % STREAMING_THREAT_POOL.length];

    const newEvent: ThreatEvent = {
      ...template,
      severity: forceCritical ? 'critical' : template.severity,
      id: `INC-${INCIDENT_ID_BASE + seq}`,
      timestamp: new Date().toISOString(),
    };

    const matchedRules = evaluateEventAgainstRules(newEvent, rulesRef.current);
    if (matchedRules.length > 0) {
      newEvent.matchedRuleId = matchedRules[0].id;
      const matchedIds = new Set(matchedRules.map((r) => r.id));
      setRules((prev) =>
        prev.map((r) => (matchedIds.has(r.id) ? { ...r, triggerCount: r.triggerCount + 1 } : r))
      );
    }

    setThreats((prev) => dedupeById([newEvent, ...prev]).slice(0, 40));
    raiseCriticalAlertForEvent(newEvent);

    geoSeqRef.current += 1;
    const nextGeo = createNextGeoVector(geoSeqRef.current, forceCritical);
    setGeoVectors((prev) => dedupeById([nextGeo, ...prev]).slice(0, 14));
    setBandwidthTick((prev) => prev + 1);
  };

  const handleSimulateCriticalGeoVector = () => {
    geoSeqRef.current += 1;
    const critVec = createNextGeoVector(geoSeqRef.current, true);
    setGeoVectors((prev) => dedupeById([critVec, ...prev]).slice(0, 14));
    setBandwidthTick((prev) => prev + 1);

    const seq = getNextIncidentSequence();
    const incident: ThreatEvent = {
      id: `INC-${INCIDENT_ID_BASE + seq}`,
      timestamp: critVec.timestamp,
      severity: 'critical',
      category: critVec.vectorType === 'SQLi Probe' ? 'SQL Injection' : 'Port Exposure',
      title: `Inbound ${critVec.vectorType} (${critVec.throughputMbps} Mbps) from ${critVec.originCity}, ${critVec.originCountry}`,
      sourceIp: critVec.sourceIp,
      targetAsset: critVec.targetHost,
      sensor: `GeoIP-${critVec.targetCity.split(' ')[0]}`,
      status: 'open',
      assignee: 'Elena Vance',
      summary: `Origin ${critVec.asn} (${critVec.sourceIp}) launched ${critVec.vectorType} over ${critVec.protocol} at ${critVec.packetsPerSec.toLocaleString()} pps; edge action: ${critVec.action}.`,
      recommendedAction:
        'Confirm ASN block rule propagation across edge WAF nodes and monitor link saturation.',
    };

    const matchedRules = evaluateEventAgainstRules(incident, rulesRef.current);
    if (matchedRules.length > 0) {
      incident.matchedRuleId = matchedRules[0].id;
    }

    setThreats((prev) => dedupeById([incident, ...prev]).slice(0, 40));
    raiseCriticalAlertForEvent(incident);
  };

  // Periodic simulated real-time telemetry feed (only when inside workspace)
  useEffect(() => {
    if (!session || !streamActive) return;
    const timer = window.setInterval(() => {
      ingestNextTelemetryEvent(false);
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

  const openLoginModal = (reason?: string) => setAuthModalState({ open: true, reason });

  const handleAuthenticated = (nextSession: UserSession, newAccount?: StoredAccount) => {
    if (newAccount) {
      setAccounts((prev) => dedupeById([newAccount, ...prev]));
    }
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
  };

  const handleUpdateThreatAssignee = (id: string, assignee: string) => {
    setThreats((prev) => prev.map((t) => (t.id === id ? { ...t, assignee } : t)));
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
    if (isGuest) {
      openLoginModal(authCopy.modalGuestDesc);
      return;
    }
    const nextNum = rules.length + 1;
    const newRule: AlertRule = {
      ...ruleData,
      id: `RULE-${String(nextNum).padStart(2, '0')}-${Date.now().toString(36).slice(-2).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      triggerCount: 0,
    };
    setRules((prev) => [newRule, ...prev]);
  };

  const handleToggleRule = (id: string) => {
    if (isGuest) {
      openLoginModal(authCopy.modalGuestDesc);
      return;
    }
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));
  };

  const handleDeleteRule = (id: string) => {
    if (isGuest) {
      openLoginModal(authCopy.modalGuestDesc);
      return;
    }
    setRules((prev) => prev.filter((r) => r.id !== id));
  };

  const handleAddNote = (relatedRef: string, content: string, author: string) => {
    if (isGuest) {
      openLoginModal(authCopy.modalGuestDesc);
      return;
    }
    const analyst = TEAM_ANALYSTS.find((a) => a.name === author);
    const newNote: CollaborationNote = {
      id: `NOTE-${Date.now().toString(36).toUpperCase()}`,
      author,
      role: analyst?.role ?? 'SOC Analyst',
      timestamp: new Date().toISOString(),
      relatedRef,
      content,
    };
    setNotes((prev) => [newNote, ...prev]);
  };

  // Endpoint Shield handlers
  const handleAuthorizeDevice = (deviceId: string) => {
    setDevices((prev) =>
      prev.map((d) => (d.id === deviceId ? { ...d, permissionGranted: true } : d))
    );
  };

  const handleRunEndpointScan = (deviceId: string, depth: ScanDepth) => {
    const dev = devices.find((d) => d.id === deviceId);
    if (!dev) return;
    deepScanSeqRef.current += 1;
    const artifact = generateDeepScanFinding(dev, depth, deepScanSeqRef.current);
    setEndpointFindings((prev) => dedupeById([artifact, ...prev]));
    if (artifact.riskLevel === 'critical') {
      const seq = getNextIncidentSequence();
      const threat: ThreatEvent = {
        id: `INC-${INCIDENT_ID_BASE + seq}`,
        timestamp: artifact.detectedAt,
        severity: 'critical',
        category: 'Malware C2',
        title: `Endpoint Deep Scan Flagged ${artifact.fileName} on ${dev.name}`,
        sourceIp: dev.ip,
        targetAsset: dev.name,
        sensor: `CyberVerse-Endpoint-${dev.osFamily.toUpperCase()}`,
        status: 'open',
        assignee: session?.name ?? 'Elena Vance',
        summary: artifact.reason,
        recommendedAction: artifact.recommendation,
      };
      setThreats((prev) => dedupeById([threat, ...prev]).slice(0, 40));
      raiseCriticalAlertForEvent(threat);
    }
  };

  const handleQuarantineFile = (fileId: string) => {
    setEndpointFindings((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, status: 'quarantined' } : f))
    );
  };

  const handleDeleteFiles = (fileIds: string[]) => {
    const idSet = new Set(fileIds);
    setEndpointFindings((prev) =>
      prev.map((f) => (idSet.has(f.id) ? { ...f, status: 'deleted' } : f))
    );
  };

  const handleRestoreFile = (fileId: string) => {
    setEndpointFindings((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, status: 'active' } : f))
    );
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

  const handleQuickExportPdf = () => {
    if (isGuest) {
      openLoginModal(authCopy.modalGuestDesc);
      return;
    }
    setActiveSection('reports');
  };

  // Show the CyberVerse Modern Security Globe Landing Page before entering the app
  if (!session) {
    return (
      <>
        <CyberVerseLanding
          lang={lang}
          onChangeLanguage={setLang}
          onOpenLogin={() => openLoginModal()}
          onEnterGuest={() => {
            setSession(createGuestSession());
            setActiveSection('endpoint');
          }}
        />
        <AuthGateModal
          open={authModalState.open}
          reason={authModalState.reason}
          accounts={accounts}
          lang={lang}
          onClose={() => setAuthModalState({ open: false })}
          onAuthenticated={handleAuthenticated}
        />
      </>
    );
  }

  return (
    <>
      <SidebarLayout
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onQuickExportPdf={handleQuickExportPdf}
        onOpenLanding={() => setSession(null)}
        onOpenLogin={() => openLoginModal()}
        onSignOut={() => setSession(null)}
        session={session}
        openIncidentCount={openIncidentCount}
        openVulnCount={openVulnCount}
        activeRuleCount={activeRuleCount}
        activeEndpointThreats={activeEndpointThreats}
        streamActive={streamActive}
        lang={lang}
        onChangeLanguage={setLang}
      >
        {/* Always-visible Real-Time Critical Security Event Alert Center */}
        <CriticalAlertCenter
          alerts={criticalAlerts}
          soundEnabled={alertSoundEnabled}
          onToggleSound={() => setAlertSoundEnabled((prev) => !prev)}
          onAcknowledge={handleAcknowledgeCriticalAlert}
          onAcknowledgeAll={handleAcknowledgeAllCriticalAlerts}
          onInspectIncident={handleInspectThreat}
          onSimulateCriticalAlert={() => ingestNextTelemetryEvent(true)}
          lang={lang}
        />

        {activeSection === 'endpoint' && (
          <EndpointSecurityView
            devices={devices}
            findings={endpointFindings}
            persistence={persistence}
            processes={processes}
            isGuest={isGuest}
            lang={lang}
            onAuthorizeDevice={handleAuthorizeDevice}
            onRunScan={handleRunEndpointScan}
            onQuarantineFile={handleQuarantineFile}
            onDeleteFiles={handleDeleteFiles}
            onRestoreFile={handleRestoreFile}
            onTogglePersistence={handleTogglePersistence}
            onTerminateProcess={handleTerminateProcess}
            onToggleDeviceSetting={handleToggleDeviceSetting}
            onRequireLogin={(reason) => openLoginModal(reason)}
          />
        )}

        {activeSection === 'overview' && (
          <OverviewView
            postureScore={postureScore}
            threats={threats}
            vulnerabilities={vulnerabilities}
            nodes={INITIAL_NETWORK_NODES}
            rules={rules}
            streamActive={streamActive}
            onToggleStream={() => setStreamActive((prev) => !prev)}
            onNavigate={setActiveSection}
            onInspectThreat={handleInspectThreat}
            lang={lang}
            bandwidthTick={bandwidthTick}
          />
        )}

        {activeSection === 'threats' && (
          <ThreatFeedView
            threats={threats}
            selectedThreatId={selectedThreatId}
            onSelectThreat={setSelectedThreatId}
            onUpdateThreatStatus={handleUpdateThreatStatus}
            onUpdateThreatAssignee={handleUpdateThreatAssignee}
            streamActive={streamActive}
            onToggleStream={() => setStreamActive((prev) => !prev)}
            onSimulateEvent={() => ingestNextTelemetryEvent(false)}
            notes={notes}
            onAddNote={handleAddNote}
            lang={lang}
          />
        )}

        {activeSection === 'vulnerabilities' && (
          <VulnScannerView
            nodes={INITIAL_NETWORK_NODES}
            vulnerabilities={vulnerabilities}
            onAddScanFindings={handleAddScanFindings}
            onToggleFindingStatus={handleToggleFindingStatus}
          />
        )}

        {activeSection === 'network' && (
          <NetworkPortsView
            nodes={INITIAL_NETWORK_NODES}
            geoVectors={geoVectors}
            onSimulateCriticalVector={handleSimulateCriticalGeoVector}
            lang={lang}
            bandwidthTick={bandwidthTick}
          />
        )}

        {activeSection === 'tls' && <TlsAnalyzerView nodes={INITIAL_NETWORK_NODES} />}

        {activeSection === 'sqli' && (
          <SqliDetectorView latestResult={latestSqliResult} onSaveResult={setLatestSqliResult} />
        )}

        {activeSection === 'alerts' && (
          <AlertRulesView
            rules={rules}
            threats={threats}
            onCreateRule={handleCreateRule}
            onToggleRule={handleToggleRule}
            onDeleteRule={handleDeleteRule}
          />
        )}

        {activeSection === 'reports' && (
          <ReportsTeamView
            postureScore={postureScore}
            threats={threats}
            vulnerabilities={vulnerabilities}
            nodes={INITIAL_NETWORK_NODES}
            sqliResult={latestSqliResult}
            notes={notes}
            onAddNote={handleAddNote}
          />
        )}
      </SidebarLayout>

      <AuthGateModal
        open={authModalState.open}
        reason={authModalState.reason}
        accounts={accounts}
        lang={lang}
        onClose={() => setAuthModalState({ open: false })}
        onAuthenticated={handleAuthenticated}
      />
    </>
  );
}
