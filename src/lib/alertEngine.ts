import type { AlertRule, Severity, ThreatEvent } from './types';

export const SEVERITY_ORDER: Record<Severity, number> = {
  critical: 5,
  high: 4,
  medium: 3,
  low: 2,
  info: 1,
};

export function matchesAlertRule(event: ThreatEvent, rule: AlertRule): boolean {
  if (!rule.enabled) return false;
  if (SEVERITY_ORDER[event.severity] < SEVERITY_ORDER[rule.minSeverity]) return false;
  if (rule.category !== 'All' && event.category !== rule.category) return false;
  if (rule.keyword.trim().length > 0) {
    const kw = rule.keyword.trim().toLowerCase();
    const haystack = `${event.title} ${event.summary} ${event.targetAsset} ${event.sourceIp} ${event.sensor}`.toLowerCase();
    if (!haystack.includes(kw)) return false;
  }
  return true;
}

export function evaluateEventAgainstRules(event: ThreatEvent, rules: AlertRule[]): AlertRule[] {
  return rules.filter((rule) => matchesAlertRule(event, rule));
}

export function computeThreatStats(events: ThreatEvent[]) {
  const openEvents = events.filter((e) => e.status !== 'resolved');
  return {
    total: events.length,
    openCount: openEvents.length,
    criticalOpen: openEvents.filter((e) => e.severity === 'critical').length,
    highOpen: openEvents.filter((e) => e.severity === 'high').length,
    containedCount: events.filter((e) => e.status === 'contained').length,
    resolvedCount: events.filter((e) => e.status === 'resolved').length,
    byCategory: events.reduce<Record<string, number>>((acc, e) => {
      acc[e.category] = (acc[e.category] ?? 0) + 1;
      return acc;
    }, {}),
  };
}
