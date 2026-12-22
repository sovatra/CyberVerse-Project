import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';

export const OWNER_ADMIN_EMAIL = 'sovatraa.reth@gmail.com';

export interface AppFeatureConfig {
  endpointShieldEnabled: boolean;
  mobileRepairEnabled: boolean;
  liveDomainAuditEnabled: boolean;
  wifiRecoveryEnabled: boolean;
  guestAccessEnabled: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  updatedBy?: string;
  updatedAt?: string;
}

export const DEFAULT_APP_CONFIG: AppFeatureConfig = {
  endpointShieldEnabled: true,
  mobileRepairEnabled: true,
  liveDomainAuditEnabled: true,
  wifiRecoveryEnabled: true,
  guestAccessEnabled: true,
  maintenanceMode: false,
  maintenanceMessage: 'CyberVerse is undergoing scheduled security maintenance. Please check back shortly.',
};

export interface ModerationUserRecord {
  uid: string;
  displayName: string;
  maskedEmail: string;
  role: 'Security Admin' | 'SOC Analyst' | 'Endpoint Engineer';
  status: 'active' | 'suspended';
  abuseFlags: number;
  reason: string;
  lastSeenAt: string;
  updatedAt: string;
}

export interface AbuseReportRecord {
  id: string;
  reporterUid: string;
  targetUid: string;
  category: 'spam' | 'abuse' | 'unauthorized_access' | 'bug_exploit' | 'other';
  summary: string;
  status: 'open' | 'reviewed' | 'resolved' | 'dismissed';
  createdAt: string;
  updatedAt: string;
}

export interface AdminAuditLogRecord {
  id: string;
  actorUid: string;
  action: string;
  target: string;
  detail: string;
  createdAt: string;
}

/** Pure privacy-preserving email masker so full emails are never exposed in moderation views. */
export function maskEmail(rawEmail: string): string {
  const email = (rawEmail || '').trim();
  const atIdx = email.indexOf('@');
  if (atIdx <= 0 || atIdx === email.length - 1) return '***@***';
  const local = email.slice(0, atIdx);
  const domain = email.slice(atIdx + 1);
  if (local.length <= 2) {
    return `${local[0]}***@${domain}`;
  }
  return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
}

export function isOwnerAdminUser(user: { email?: string | null; emailVerified?: boolean } | null): boolean {
  if (!user || !user.emailVerified || !user.email) return false;
  return user.email.trim().toLowerCase() === OWNER_ADMIN_EMAIL;
}

export function isOwnerAdminSession(
  session: { mode?: string; email?: string; authProvider?: string } | null
): boolean {
  if (!session || session.mode !== 'user' || session.authProvider !== 'firebase-google') return false;
  return (session.email || '').trim().toLowerCase() === OWNER_ADMIN_EMAIL;
}

export function sanitizeMaintenanceMessage(msg: string): string {
  return msg.trim().slice(0, 400);
}

/**
 * Prevents non-admin sessions from entering or remaining on the admin dashboard route.
 */
export function resolveSafeSection<T extends string>(
  requested: T,
  isAuthorizedAdmin: boolean,
  fallback: T
): T {
  if (requested === 'admin' && !isAuthorizedAdmin) {
    return fallback;
  }
  return requested;
}

/**
 * Strict UI gate requiring both a verified Firebase admin check and an active
 * Firebase Google user session (never guests or local browser accounts).
 */
export function canRenderAdminDashboard(
  isAppAdmin: boolean,
  cloudUid: string | null,
  session: { mode?: string; authProvider?: string } | null
): boolean {
  return Boolean(
    isAppAdmin &&
      cloudUid &&
      session &&
      session.mode === 'user' &&
      session.authProvider === 'firebase-google'
  );
}

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function fetchGlobalAppConfig(): Promise<AppFeatureConfig> {
  try {
    const snap = await getDoc(doc(db, 'appConfig', 'global'));
    if (!snap.exists()) return { ...DEFAULT_APP_CONFIG };
    const data = snap.data();
    return {
      endpointShieldEnabled:
        typeof data.endpointShieldEnabled === 'boolean' ? data.endpointShieldEnabled : true,
      mobileRepairEnabled:
        typeof data.mobileRepairEnabled === 'boolean' ? data.mobileRepairEnabled : true,
      liveDomainAuditEnabled:
        typeof data.liveDomainAuditEnabled === 'boolean' ? data.liveDomainAuditEnabled : true,
      wifiRecoveryEnabled:
        typeof data.wifiRecoveryEnabled === 'boolean' ? data.wifiRecoveryEnabled : true,
      guestAccessEnabled:
        typeof data.guestAccessEnabled === 'boolean' ? data.guestAccessEnabled : true,
      maintenanceMode: typeof data.maintenanceMode === 'boolean' ? data.maintenanceMode : false,
      maintenanceMessage:
        typeof data.maintenanceMessage === 'string'
          ? data.maintenanceMessage.slice(0, 400)
          : DEFAULT_APP_CONFIG.maintenanceMessage,
      updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
      updatedAt: data.updatedAt ? tsToIso(data.updatedAt) : undefined,
    };
  } catch {
    return { ...DEFAULT_APP_CONFIG };
  }
}

export async function saveGlobalAppConfig(
  actorUid: string,
  config: AppFeatureConfig
): Promise<void> {
  const path = 'appConfig/global';
  try {
    await setDoc(doc(db, 'appConfig', 'global'), {
      endpointShieldEnabled: Boolean(config.endpointShieldEnabled),
      mobileRepairEnabled: Boolean(config.mobileRepairEnabled),
      liveDomainAuditEnabled: Boolean(config.liveDomainAuditEnabled),
      wifiRecoveryEnabled: Boolean(config.wifiRecoveryEnabled),
      guestAccessEnabled: Boolean(config.guestAccessEnabled),
      maintenanceMode: Boolean(config.maintenanceMode),
      maintenanceMessage: sanitizeMaintenanceMessage(config.maintenanceMessage),
      updatedBy: actorUid,
      updatedAt: serverTimestamp(),
    });
    await writeAdminAuditLog(actorUid, 'UPDATE_CONFIG', 'appConfig/global', `maintenance=${config.maintenanceMode}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncOwnModerationRecord(
  user: User,
  role: 'Security Admin' | 'SOC Analyst' | 'Endpoint Engineer'
): Promise<ModerationUserRecord | null> {
  const path = `moderationUsers/${user.uid}`;
  const ref = doc(db, 'moderationUsers', user.uid);
  const displayName = (user.displayName || user.email?.split('@')[0] || 'CyberVerse User').slice(0, 100);
  const maskedEmail = maskEmail(user.email || '');
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        maskedEmail,
        role,
        status: 'active',
        abuseFlags: 0,
        reason: '',
        lastSeenAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        uid: user.uid,
        displayName,
        maskedEmail,
        role,
        status: 'active',
        abuseFlags: 0,
        reason: '',
        lastSeenAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }
    await updateDoc(ref, {
      displayName,
      lastSeenAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const d = existing.data();
    return {
      uid: user.uid,
      displayName,
      maskedEmail: String(d.maskedEmail || maskedEmail),
      role: d.role === 'Security Admin' || d.role === 'Endpoint Engineer' ? d.role : 'SOC Analyst',
      status: d.status === 'suspended' ? 'suspended' : 'active',
      abuseFlags: Number(d.abuseFlags || 0),
      reason: String(d.reason || ''),
      lastSeenAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function checkIsDelegatedAdmin(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function listModerationUsers(): Promise<ModerationUserRecord[]> {
  const path = 'moderationUsers';
  try {
    const snap = await getDocs(
      query(collection(db, path), orderBy('updatedAt', 'desc'), limit(100))
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        displayName: String(data.displayName || 'User'),
        maskedEmail: String(data.maskedEmail || '***@***'),
        role:
          data.role === 'Security Admin' || data.role === 'Endpoint Engineer'
            ? data.role
            : 'SOC Analyst',
        status: data.status === 'suspended' ? 'suspended' : 'active',
        abuseFlags: Number(data.abuseFlags || 0),
        reason: String(data.reason || ''),
        lastSeenAt: tsToIso(data.lastSeenAt),
        updatedAt: tsToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateUserModerationStatus(
  actorUid: string,
  targetUid: string,
  status: 'active' | 'suspended',
  reason: string,
  abuseFlags?: number
): Promise<void> {
  const path = `moderationUsers/${targetUid}`;
  const cleanReason = reason.trim().slice(0, 300);
  try {
    const payload: Record<string, unknown> = {
      status,
      reason: cleanReason,
      updatedAt: serverTimestamp(),
    };
    if (typeof abuseFlags === 'number') {
      payload.abuseFlags = Math.max(0, Math.min(10000, Math.floor(abuseFlags)));
    }
    await updateDoc(doc(db, 'moderationUsers', targetUid), payload);
    await writeAdminAuditLog(
      actorUid,
      status === 'suspended' ? 'SUSPEND_USER' : 'RESTORE_USER',
      targetUid,
      cleanReason || `Status changed to ${status}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listAbuseReports(): Promise<AbuseReportRecord[]> {
  const path = 'abuseReports';
  try {
    const snap = await getDocs(
      query(collection(db, path), orderBy('createdAt', 'desc'), limit(50))
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        reporterUid: String(data.reporterUid || ''),
        targetUid: String(data.targetUid || ''),
        category: data.category || 'other',
        summary: String(data.summary || ''),
        status: data.status || 'open',
        createdAt: tsToIso(data.createdAt),
        updatedAt: tsToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateAbuseReportStatus(
  actorUid: string,
  reportId: string,
  status: AbuseReportRecord['status']
): Promise<void> {
  const path = `abuseReports/${reportId}`;
  try {
    await updateDoc(doc(db, 'abuseReports', reportId), {
      status,
      updatedAt: serverTimestamp(),
    });
    await writeAdminAuditLog(actorUid, 'TRIAGE_REPORT', reportId, `Set status to ${status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function writeAdminAuditLog(
  actorUid: string,
  action: string,
  target: string,
  detail: string
): Promise<void> {
  const id = `LOG-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const path = `adminAuditLogs/${id}`;
  try {
    await setDoc(doc(db, 'adminAuditLogs', id), {
      actorUid,
      action: action.slice(0, 80),
      target: target.slice(0, 160),
      detail: detail.slice(0, 400),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listAdminAuditLogs(): Promise<AdminAuditLogRecord[]> {
  const path = 'adminAuditLogs';
  try {
    const snap = await getDocs(
      query(collection(db, path), orderBy('createdAt', 'desc'), limit(60))
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        actorUid: String(data.actorUid || ''),
        action: String(data.action || ''),
        target: String(data.target || ''),
        detail: String(data.detail || ''),
        createdAt: tsToIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
