import type { LiveThreatIntelPayload } from './threatIntelLive';
import type { UnifiedScanEntry } from './realWorkspace';
import type {
  AlertRule,
  EndpointDevice,
  EndpointFileFinding,
  GeoAttackVector,
  ThreatEvent,
  VulnerabilityFinding,
} from './types';

export interface OverviewMetricsSummary {
  postureScore: number;
  activeProtectionsCount: number;
  mitigatedCount: number;
  totalTrackedIssues: number;
  automatedResponsePct: number;
  criticalAlertsCount: number;
  activeInvestigationsCount: number;
  incomingThreatCount: number;
  blockedMitigatedCount: number;
  incomingRatioPct: number;
  blockedRatioPct: number;
  pathsRatioPct: number;
  liveKevTotal: number;
  liveNewsCount: number;
  liveVectorsCount: number;
  liveCriticalVectorsCount: number;
  liveSourcesOnline: number;
}

export interface ActivityBucketPoint {
  label: string;
  count: number;
  timestampMs: number;
}

export interface OverviewDeviceRow {
  id: string;
  name: string;
  osLabel: string;
  user: string;
  riskLevel: 'Low' | 'Medium' | 'High';
  lastScan: string;
  status: 'Active' | 'Attention';
  sourceKind: 'browser' | 'host' | 'registered';
}

export function computeOverviewMetrics(params: {
  postureScore: number;
  threats: ThreatEvent[];
  vulnerabilities: VulnerabilityFinding[];
  rules: AlertRule[];
  endpointFindings: EndpointFileFinding[];
  geoVectors: GeoAttackVector[];
  unifiedScans: UnifiedScanEntry[];
  liveIntel?: LiveThreatIntelPayload | null;
}): OverviewMetricsSummary {
  const {
    postureScore,
    threats,
    vulnerabilities,
    rules,
    endpointFindings,
    geoVectors,
    unifiedScans,
    liveIntel = null,
  } = params;

  const criticalOpenThreats = threats.filter(
    (t) => t.severity === 'critical' && t.status !== 'resolved'
  ).length;
  const criticalVulns = vulnerabilities.filter(
    (v) => v.severity === 'critical' && v.status !== 'remediated'
  ).length;
  const criticalAlertsCount = criticalOpenThreats + criticalVulns;

  const openThreats = threats.filter((t) => t.status !== 'resolved').length;
  const openVulns = vulnerabilities.filter((v) => v.status !== 'remediated').length;
  const activeEndpointIssues = endpointFindings.filter((f) => f.status === 'active').length;
  const activeInvestigationsCount = openThreats + openVulns + activeEndpointIssues;

  const resolvedOrContainedThreats = threats.filter(
    (t) => t.status === 'resolved' || t.status === 'contained'
  ).length;
  const remediatedVulns = vulnerabilities.filter((v) => v.status === 'remediated').length;
  const quarantinedOrDeletedFiles = endpointFindings.filter(
    (f) => f.status === 'quarantined' || f.status === 'deleted'
  ).length;

  const mitigatedCount =
    resolvedOrContainedThreats + remediatedVulns + quarantinedOrDeletedFiles;
  const totalTrackedIssues =
    threats.length + vulnerabilities.length + endpointFindings.length;
  const automatedResponsePct =
    totalTrackedIssues > 0
      ? Math.round((mitigatedCount / totalTrackedIssues) * 100)
      : 100;

  const enabledRulesCount = rules.filter((r) => r.enabled).length;
  const cleanScansCount = unifiedScans.filter((s) => s.severity === 'info').length;
  const activeProtectionsCount = enabledRulesCount + cleanScansCount;

  const incomingThreatCount = threats.length + geoVectors.length;
  const blockedGeoCount = geoVectors.filter(
    (v) => v.action === 'Blocked' || v.action === 'Rate-Limited'
  ).length;
  const blockedMitigatedCount = mitigatedCount + blockedGeoCount;

  const activityTotal = Math.max(
    1,
    incomingThreatCount + blockedMitigatedCount + unifiedScans.length
  );
  const incomingRatioPct = Math.round((incomingThreatCount / activityTotal) * 100);
  const blockedRatioPct = Math.round((blockedMitigatedCount / activityTotal) * 100);
  const pathsRatioPct = Math.max(0, 100 - incomingRatioPct - blockedRatioPct);

  const liveVectors = liveIntel?.vectors ?? [];
  const liveCriticalVectorsCount = liveVectors.filter(
    (v) => v.severity === 'critical' || v.severity === 'high'
  ).length;
  const liveSourcesOnline = (liveIntel?.sources ?? []).filter((s) => s.status === 'ok').length;

  return {
    postureScore: Math.max(0, Math.min(100, Math.round(postureScore))),
    activeProtectionsCount,
    mitigatedCount,
    totalTrackedIssues,
    automatedResponsePct,
    criticalAlertsCount,
    activeInvestigationsCount,
    incomingThreatCount,
    blockedMitigatedCount,
    incomingRatioPct,
    blockedRatioPct,
    pathsRatioPct,
    liveKevTotal: liveIntel?.kevTotalCount ?? 0,
    liveNewsCount: liveIntel?.news.length ?? 0,
    liveVectorsCount: liveVectors.length,
    liveCriticalVectorsCount,
    liveSourcesOnline,
  };
}

export function buildThreatActivitySeries(params: {
  threats: ThreatEvent[];
  unifiedScans: UnifiedScanEntry[];
  geoVectors?: GeoAttackVector[];
  extraTimestamps?: string[];
  range: '7d' | '24h';
  nowMs?: number;
}): ActivityBucketPoint[] {
  const { threats, unifiedScans, geoVectors = [], extraTimestamps = [], range, nowMs = Date.now() } = params;
  const timestamps: number[] = [];

  for (const t of threats) {
    const ms = Date.parse(t.timestamp);
    if (Number.isFinite(ms)) timestamps.push(ms);
  }
  for (const s of unifiedScans) {
    const ms = Date.parse(s.createdAt);
    if (Number.isFinite(ms)) timestamps.push(ms);
  }
  for (const v of geoVectors) {
    const ms = Date.parse(v.timestamp);
    if (Number.isFinite(ms)) timestamps.push(ms);
  }
  for (const rawTs of extraTimestamps) {
    const ms = Date.parse(rawTs);
    if (Number.isFinite(ms)) timestamps.push(ms);
  }

  const bucketCount = range === '24h' ? 8 : 7;
  const bucketSpanMs = range === '24h' ? 3 * 3600_000 : 24 * 3600_000;
  const startMs = nowMs - bucketCount * bucketSpanMs;

  const buckets: ActivityBucketPoint[] = [];
  for (let i = 0; i < bucketCount; i += 1) {
    const bStart = startMs + i * bucketSpanMs;
    const bEnd = bStart + bucketSpanMs;
    const d = new Date(bEnd);
    const label =
      range === '24h'
        ? `${String(d.getUTCHours()).padStart(2, '0')}:00`
        : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const count = timestamps.filter((ts) => ts >= bStart && ts < bEnd).length;
    buckets.push({
      label,
      count,
      timestampMs: bEnd,
    });
  }

  return buckets;
}

export function filterOverviewDevices(
  rows: OverviewDeviceRow[],
  statusFilter: 'all' | 'Active' | 'Attention',
  query: string
): OverviewDeviceRow[] {
  const q = query.trim().toLowerCase();
  return rows.filter((row) => {
    if (statusFilter !== 'all' && row.status !== statusFilter) return false;
    if (!q) return true;
    return (
      row.name.toLowerCase().includes(q) ||
      row.osLabel.toLowerCase().includes(q) ||
      row.user.toLowerCase().includes(q) ||
      row.riskLevel.toLowerCase().includes(q)
    );
  });
}

export function endpointDeviceToOverviewRow(
  dev: EndpointDevice,
  findings: EndpointFileFinding[]
): OverviewDeviceRow {
  const activeFindings = findings.filter(
    (f) => f.deviceId === dev.id && f.status === 'active'
  );
  const hasCritical = activeFindings.some((f) => f.riskLevel === 'critical');
  const hasHigh = activeFindings.some((f) => f.riskLevel === 'high');
  const needsAttention =
    hasCritical ||
    hasHigh ||
    !dev.firewallEnabled ||
    !dev.realtimeProtection ||
    dev.pendingPatches > 0;

  return {
    id: dev.id,
    name: dev.name,
    osLabel: dev.osVersion || dev.osFamily,
    user: dev.user || 'operator',
    riskLevel: hasCritical ? 'High' : needsAttention ? 'Medium' : 'Low',
    lastScan: dev.lastSeen.slice(0, 10),
    status: needsAttention ? 'Attention' : 'Active',
    sourceKind: 'registered',
  };
}
