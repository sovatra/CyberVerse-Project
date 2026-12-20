import { getTranslations } from '../lib/i18n';
import type { IncidentStatus, Language, Severity } from '../lib/types';

export function severityColorClass(severity: Severity): string {
  switch (severity) {
    case 'critical':
      return 'text-red-400';
    case 'high':
      return 'text-amber-400';
    case 'medium':
      return 'text-sky-400';
    case 'low':
      return 'text-emerald-400';
    case 'info':
      return 'text-slate-400';
  }
}

export function severityLabel(severity: Severity, lang: Language = 'en'): string {
  return getTranslations(lang).severities[severity];
}

export function SeverityText({
  severity,
  lang = 'en',
}: {
  severity: Severity;
  lang?: Language;
}) {
  return (
    <span className={`text-xs font-semibold tracking-wide ${severityColorClass(severity)}`}>
      {severityLabel(severity, lang)}
    </span>
  );
}

export function statusColorClass(status: IncidentStatus): string {
  switch (status) {
    case 'open':
      return 'text-red-400';
    case 'investigating':
      return 'text-amber-400';
    case 'contained':
      return 'text-sky-400';
    case 'resolved':
      return 'text-emerald-400';
  }
}

export function statusLabel(status: IncidentStatus, lang: Language = 'en'): string {
  return getTranslations(lang).statuses[status];
}

export function StatusText({
  status,
  lang = 'en',
}: {
  status: IncidentStatus;
  lang?: Language;
}) {
  return (
    <span className={`text-xs font-medium ${statusColorClass(status)}`}>
      {statusLabel(status, lang)}
    </span>
  );
}

export function formatUtcTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toISOString().slice(11, 19) + ' UTC';
}

export function formatShortDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
}
