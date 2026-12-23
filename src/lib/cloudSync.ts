import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import type { LiveDomainDiagnosticResult } from './domainDiagnostics';
import { sanitizeItsWorkspace, type ItsWorkspaceState } from './itsWorkspace';
import {
  sanitizeSecurityWorkspace,
  type SecurityWorkspaceState,
} from './realWorkspace';
import type {
  AlertRule,
  CollaborationNote,
  EndpointFileFinding,
  IncidentStatus,
} from './types';

export interface SavedDomainScan {
  id: string;
  domain: string;
  tlsGrade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  tlsScore: number;
  headerScore: number;
  protocol: string;
  cipher: string;
  issuer: string;
  expiresInDays: number;
  summary: string;
  createdAt: string;
}

export interface SyncedIncidentState {
  incidentId: string;
  status: IncidentStatus;
  assignee: string;
  completedSteps: string[];
}

export interface HydratedCloudState {
  rules: AlertRule[];
  notes: CollaborationNote[];
  scanHistory: SavedDomainScan[];
  incidentStates: Record<string, SyncedIncidentState>;
  quarantineStatuses: Record<string, EndpointFileFinding['status']>;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
function toSafeDocId(raw: string, fallbackPrefix = 'DOC'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100);
  return cleaned && VALID_ID_RE.test(cleaned)
    ? cleaned
    : `${fallbackPrefix}-${Date.now().toString(36).toUpperCase()}`;
}

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function ensureUserProfile(user: User): Promise<{
  displayName: string;
  email: string;
  role: 'Security Admin' | 'SOC Analyst' | 'Endpoint Engineer';
}> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const displayName = (user.displayName || user.email?.split('@')[0] || 'CyberVerse User').slice(0, 100);
  const email = (user.email || '').slice(0, 200);
  const isOwnerEmail =
    Boolean(user.emailVerified) && email.toLowerCase() === 'sovatraa.reth@gmail.com';
  const defaultRole: 'Security Admin' | 'SOC Analyst' | 'Endpoint Engineer' = isOwnerEmail
    ? 'Security Admin'
    : 'SOC Analyst';

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email,
        role: defaultRole,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { displayName, email, role: defaultRole };
    }
    const data = snap.data();
    const role =
      data.role === 'SOC Analyst' || data.role === 'Endpoint Engineer' || data.role === 'Security Admin'
        ? data.role
        : defaultRole;
    return {
      displayName: typeof data.displayName === 'string' ? data.displayName : displayName,
      email: typeof data.email === 'string' ? data.email : email,
      role,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function hydrateUserCloudState(uid: string): Promise<HydratedCloudState> {
  const rulesPath = `users/${uid}/alertRules`;
  const notesPath = `users/${uid}/notes`;
  const scansPath = `users/${uid}/scanHistory`;
  const statesPath = `users/${uid}/incidentStates`;
  const quarantinePath = `users/${uid}/quarantine`;

  try {
    const [rulesSnap, notesSnap, scansSnap, statesSnap, qSnap] = await Promise.all([
      getDocs(query(collection(db, rulesPath), where('ownerId', '==', uid), limit(30))),
      getDocs(query(collection(db, notesPath), where('ownerId', '==', uid), limit(30))),
      getDocs(query(collection(db, scansPath), where('ownerId', '==', uid), limit(20))),
      getDocs(query(collection(db, statesPath), where('ownerId', '==', uid), limit(40))),
      getDocs(query(collection(db, quarantinePath), where('ownerId', '==', uid), limit(40))),
    ]);

    const rules: AlertRule[] = rulesSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        enabled: Boolean(data.enabled),
        minSeverity: data.minSeverity,
        category: data.category,
        keyword: String(data.keyword || ''),
        channel: data.channel,
        autoEscalate: Boolean(data.autoEscalate),
        triggerCount: Number(data.triggerCount || 0),
        createdAt: tsToIso(data.createdAt),
      };
    });

    const notes: CollaborationNote[] = notesSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          author: String(data.author || 'Analyst'),
          role: String(data.role || 'SOC Analyst'),
          relatedRef: String(data.relatedRef || ''),
          content: String(data.content || ''),
          timestamp: tsToIso(data.createdAt),
        };
      })
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    const scanHistory: SavedDomainScan[] = scansSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          domain: String(data.domain || ''),
          tlsGrade: data.tlsGrade,
          tlsScore: Number(data.tlsScore || 0),
          headerScore: Number(data.headerScore || 0),
          protocol: String(data.protocol || ''),
          cipher: String(data.cipher || ''),
          issuer: String(data.issuer || ''),
          expiresInDays: Number(data.expiresInDays || 0),
          summary: String(data.summary || ''),
          createdAt: tsToIso(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const incidentStates: Record<string, SyncedIncidentState> = {};
    for (const d of statesSnap.docs) {
      const data = d.data();
      incidentStates[d.id] = {
        incidentId: String(data.incidentId || d.id),
        status: data.status,
        assignee: String(data.assignee || 'Elena Vance'),
        completedSteps: Array.isArray(data.completedSteps)
          ? data.completedSteps.filter((x): x is string => typeof x === 'string').slice(0, 12)
          : [],
      };
    }

    const quarantineStatuses: Record<string, EndpointFileFinding['status']> = {};
    for (const d of qSnap.docs) {
      const data = d.data();
      if (data.status === 'active' || data.status === 'quarantined' || data.status === 'deleted') {
        quarantineStatuses[d.id] = data.status;
      }
    }

    return { rules, notes, scanHistory, incidentStates, quarantineStatuses };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}`);
  }
}

export async function saveAlertRuleCloud(uid: string, rule: AlertRule): Promise<void> {
  const safeId = toSafeDocId(rule.id, 'RULE');
  const path = `users/${uid}/alertRules/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'alertRules', safeId), {
      ownerId: uid,
      name: rule.name.slice(0, 120),
      enabled: Boolean(rule.enabled),
      minSeverity: rule.minSeverity,
      category: rule.category,
      keyword: rule.keyword.slice(0, 120),
      channel: rule.channel,
      autoEscalate: Boolean(rule.autoEscalate),
      triggerCount: Math.max(0, Math.min(1000000, Math.floor(rule.triggerCount))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleAlertRuleCloud(uid: string, ruleId: string, enabled: boolean): Promise<void> {
  const safeId = toSafeDocId(ruleId, 'RULE');
  const path = `users/${uid}/alertRules/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'alertRules', safeId), {
      enabled,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAlertRuleCloud(uid: string, ruleId: string): Promise<void> {
  const safeId = toSafeDocId(ruleId, 'RULE');
  const path = `users/${uid}/alertRules/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'alertRules', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveNoteCloud(uid: string, note: CollaborationNote): Promise<void> {
  const safeId = toSafeDocId(note.id, 'NOTE');
  const path = `users/${uid}/notes/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'notes', safeId), {
      ownerId: uid,
      author: note.author.slice(0, 100),
      role: note.role.slice(0, 80),
      relatedRef: note.relatedRef.slice(0, 120),
      content: note.content.slice(0, 1500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveDomainScanCloud(
  uid: string,
  result: LiveDomainDiagnosticResult
): Promise<SavedDomainScan> {
  const safeId = toSafeDocId(`SCAN-${Date.now().toString(36).toUpperCase()}`, 'SCAN');
  const path = `users/${uid}/scanHistory/${safeId}`;
  const summary =
    `TLS ${result.tls.protocol} (${result.tls.grade}) · Headers ${result.http.headerScore}/100 · ` +
    `SPF ${result.dns.hasSpf ? 'OK' : 'Missing'} · DMARC ${result.dns.hasDmarc ? 'OK' : 'Missing'}`;

  try {
    await setDoc(doc(db, 'users', uid, 'scanHistory', safeId), {
      ownerId: uid,
      domain: result.domain.slice(0, 253),
      tlsGrade: result.tls.grade,
      tlsScore: Math.max(0, Math.min(100, Math.round(result.tls.score))),
      headerScore: Math.max(0, Math.min(100, Math.round(result.http.headerScore))),
      protocol: result.tls.protocol.slice(0, 40),
      cipher: result.tls.cipher.slice(0, 120),
      issuer: result.tls.issuer.slice(0, 200),
      expiresInDays: Math.max(-3650, Math.min(10000, Math.round(result.tls.expiresInDays))),
      summary: summary.slice(0, 400),
      createdAt: serverTimestamp(),
    });

    return {
      id: safeId,
      domain: result.domain,
      tlsGrade: result.tls.grade,
      tlsScore: Math.round(result.tls.score),
      headerScore: Math.round(result.http.headerScore),
      protocol: result.tls.protocol,
      cipher: result.tls.cipher,
      issuer: result.tls.issuer,
      expiresInDays: Math.round(result.tls.expiresInDays),
      summary: summary.slice(0, 400),
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveQuarantineStateCloud(
  uid: string,
  finding: EndpointFileFinding,
  nextStatus: EndpointFileFinding['status']
): Promise<void> {
  const safeId = toSafeDocId(finding.id, 'FILE');
  const path = `users/${uid}/quarantine/${safeId}`;
  const ref = doc(db, 'users', uid, 'quarantine', safeId);
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        deviceId: finding.deviceId.slice(0, 128),
        fileName: finding.fileName.slice(0, 200),
        riskLevel: finding.riskLevel,
        status: nextStatus,
        sha256: finding.sha256.slice(0, 128),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveIncidentStateCloud(
  uid: string,
  state: SyncedIncidentState
): Promise<void> {
  const safeId = toSafeDocId(state.incidentId, 'INC');
  const path = `users/${uid}/incidentStates/${safeId}`;
  const ref = doc(db, 'users', uid, 'incidentStates', safeId);
  const completedSteps = state.completedSteps
    .filter((s) => typeof s === 'string' && s.length <= 64)
    .slice(0, 12);
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        incidentId: safeId,
        status: state.status,
        assignee: state.assignee.slice(0, 100),
        completedSteps,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        status: state.status,
        assignee: state.assignee.slice(0, 100),
        completedSteps,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadItsWorkspaceCloud(uid: string): Promise<ItsWorkspaceState | null> {
  const path = `users/${uid}/itsWorkspace/state`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'itsWorkspace', 'state'));
    if (!snap.exists()) return null;
    const data = snap.data();
    const parseArray = (raw: unknown): unknown[] => {
      if (typeof raw !== 'string') return [];
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    };
    return sanitizeItsWorkspace({
      checkedRepairIds: Array.isArray(data.checkedRepairIds) ? data.checkedRepairIds : [],
      tickets: parseArray(data.ticketsJson),
      cctvProfiles: parseArray(data.cctvProfilesJson),
      subnetPresets: parseArray(data.subnetPresetsJson),
      updatedAt: tsToIso(data.updatedAt),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveItsWorkspaceCloud(
  uid: string,
  state: ItsWorkspaceState
): Promise<void> {
  const path = `users/${uid}/itsWorkspace/state`;
  const clean = sanitizeItsWorkspace(state);
  try {
    await setDoc(doc(db, 'users', uid, 'itsWorkspace', 'state'), {
      ownerId: uid,
      checkedRepairIds: clean.checkedRepairIds.slice(0, 50),
      ticketsJson: JSON.stringify(clean.tickets.slice(0, 20)).slice(0, 32000),
      cctvProfilesJson: JSON.stringify(clean.cctvProfiles.slice(0, 15)).slice(0, 16000),
      subnetPresetsJson: JSON.stringify(clean.subnetPresets.slice(0, 15)).slice(0, 8000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadSecurityWorkspaceCloud(
  uid: string
): Promise<SecurityWorkspaceState | null> {
  const path = `users/${uid}/securityWorkspace/state`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'securityWorkspace', 'state'));
    if (!snap.exists()) return null;
    const data = snap.data();
    const parseJson = (raw: unknown, fallback: unknown) => {
      if (typeof raw !== 'string') return fallback;
      try {
        return JSON.parse(raw);
      } catch {
        return fallback;
      }
    };
    return sanitizeSecurityWorkspace({
      devices: parseJson(data.devicesJson, []),
      unifiedScans: parseJson(data.unifiedScansJson, []),
      webhookConfig: parseJson(data.webhookConfigJson, {}),
      updatedAt: tsToIso(data.updatedAt),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSecurityWorkspaceCloud(
  uid: string,
  state: SecurityWorkspaceState
): Promise<void> {
  const path = `users/${uid}/securityWorkspace/state`;
  const clean = sanitizeSecurityWorkspace(state);
  try {
    await setDoc(doc(db, 'users', uid, 'securityWorkspace', 'state'), {
      ownerId: uid,
      devicesJson: JSON.stringify(clean.devices.slice(0, 20)).slice(0, 24000),
      unifiedScansJson: JSON.stringify(clean.unifiedScans.slice(0, 60)).slice(0, 48000),
      webhookConfigJson: JSON.stringify(clean.webhookConfig).slice(0, 4000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
