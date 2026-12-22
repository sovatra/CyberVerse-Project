import React, { useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Bell,
  Code2,
  FileText,
  KeyRound,
  LayoutDashboard,
  Lock,
  Network,
  ShieldAlert,
} from 'lucide-react';
import type { Language, NavSection } from '../lib/types';

interface SocToolsHubProps {
  lang: Language;
  isGuest: boolean;
  openIncidentCount: number;
  openVulnCount: number;
  activeRuleCount: number;
  liveDomainAuditEnabled?: boolean;
  wifiRecoveryEnabled?: boolean;
  onSelectSection: (section: NavSection) => void;
}

interface HubToolCard {
  id: NavSection;
  group: 'operations' | 'assessment' | 'governance';
  titleEn: string;
  titleKm: string;
  descEn: string;
  descKm: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  guestLocked?: boolean;
  disabledNote?: string;
}

export function SocToolsHub({
  lang,
  isGuest,
  openIncidentCount,
  openVulnCount,
  activeRuleCount,
  liveDomainAuditEnabled = true,
  wifiRecoveryEnabled = true,
  onSelectSection,
}: SocToolsHubProps) {
  const isKm = lang === 'km';
  const [groupFilter, setGroupFilter] = useState<'all' | 'operations' | 'assessment' | 'governance'>('all');

  const tools: HubToolCard[] = [
    {
      id: 'overview',
      group: 'operations',
      titleEn: 'SOC Overview',
      titleKm: 'ទិដ្ឋភាពរួម SOC',
      descEn: 'Executive security posture score, live bandwidth, and incident summary.',
      descKm: 'ពិន្ទុសុវត្ថិភាពរួម ក្រាហ្វិក Bandwidth និងសង្ខេបឧប្បត្តិហេតុ។',
      icon: LayoutDashboard,
    },
    {
      id: 'threats',
      group: 'operations',
      titleEn: 'Threat Feed',
      titleKm: 'លំហូរការគំរាមកំហែង',
      descEn: 'Triage live alerts, assign analysts, and run response checklists.',
      descKm: 'ពិនិត្យការជូនដំណឹងផ្ទាល់ ចាត់តាំងអ្នកវិភាគ និងដោះស្រាយតាមជំហាន។',
      icon: Activity,
      badge: openIncidentCount > 0 ? `${openIncidentCount} open` : undefined,
    },
    {
      id: 'network',
      group: 'operations',
      titleEn: 'Network & Ports',
      titleKm: 'ផែនទីបណ្តាញ & ច្រក',
      descEn: '3D Earth Geo-IP attack vectors, segmented topology, and firewall auditor.',
      descKm: 'ផែនដី 3D Geo-IP, រចនាសម្ព័ន្ធបណ្តាញ និងសវនកម្មច្រក Firewall។',
      icon: Network,
    },
    {
      id: 'vulnerabilities',
      group: 'assessment',
      titleEn: 'Vulnerability Scanner',
      titleKm: 'ស្កេនចំណុចខ្សោយ',
      descEn: 'Inspect HTTP headers, CORS policies, cookie flags, and dependencies.',
      descKm: 'ត្រួតពិនិត្យ HTTP Headers, CORS, Cookie និងបណ្ណាល័យកម្មវិធី។',
      icon: ShieldAlert,
      badge: openVulnCount > 0 ? `${openVulnCount} open` : undefined,
    },
    {
      id: 'tls',
      group: 'assessment',
      titleEn: 'SSL / TLS Analyzer',
      titleKm: 'វិភាគ SSL / TLS',
      descEn: 'Live HTTPS certificate, cipher, DNS (SPF/DMARC/CAA) & header grading.',
      descKm: 'ពិនិត្យ HTTPS/TLS ផ្ទាល់, DNS (SPF/DMARC/CAA) និង Security Headers។',
      icon: Lock,
      disabledNote: liveDomainAuditEnabled
        ? undefined
        : isKm
          ? 'Admin បានផ្អាកបណ្តោះអាសន្ន'
          : 'Paused by Admin',
    },
    {
      id: 'sqli',
      group: 'assessment',
      titleEn: 'SQLi Detector',
      titleKm: 'រកមើល SQL Injection',
      descEn: 'Static SQL query & WAF log inspection with parameterized fixes.',
      descKm: 'វិភាគកូដ SQL និងកំណត់ហេតុ WAF ដើម្បីរកចំណុច SQL Injection។',
      icon: Code2,
    },
    {
      id: 'toolkit',
      group: 'assessment',
      titleEn: 'Hygiene & Forensics',
      titleKm: 'ពាក្យសម្ងាត់, អ៊ីមែល & Wi-Fi',
      descEn: 'Saved Wi-Fi recovery guides, email header analyzer, and password tools.',
      descKm: 'ស្វែងរកពាក្យសម្ងាត់ Wi-Fi ដែលបានរក្សាទុក, វិភាគអ៊ីមែល និងពាក្យសម្ងាត់។',
      icon: KeyRound,
      disabledNote: wifiRecoveryEnabled
        ? undefined
        : isKm
          ? 'Wi-Fi Guide ផ្អាកដោយ Admin'
          : 'Limited by Admin',
    },
    {
      id: 'alerts',
      group: 'governance',
      titleEn: 'Alert Rules',
      titleKm: 'ច្បាប់ជូនដំណឹង',
      descEn: 'Create automated escalation rules synced to your cloud workspace.',
      descKm: 'បង្កើតច្បាប់ជូនដំណឹងស្វ័យប្រវត្តិដែលរក្សាទុកលើ Cloud។',
      icon: Bell,
      badge: activeRuleCount > 0 ? `${activeRuleCount} active` : undefined,
      guestLocked: true,
    },
    {
      id: 'reports',
      group: 'governance',
      titleEn: 'Reports & Team',
      titleKm: 'របាយការណ៍ PDF & ក្រុម',
      descEn: 'Export formatted executive PDF security reports and handoff notes.',
      descKm: 'នាំចេញរបាយការណ៍ PDF ផ្លូវការ និងកំណត់ត្រាសហការក្រុម។',
      icon: FileText,
      guestLocked: true,
    },
  ];

  const groups: Array<{ id: 'all' | 'operations' | 'assessment' | 'governance'; labelEn: string; labelKm: string }> = [
    { id: 'all', labelEn: 'All Tools (9)', labelKm: 'ឧបករណ៍ទាំងអស់ (9)' },
    { id: 'operations', labelEn: 'Operations', labelKm: 'ប្រតិបត្តិការ' },
    { id: 'assessment', labelEn: 'Assessment', labelKm: 'ការវាយតម្លៃ' },
    { id: 'governance', labelEn: 'Governance', labelKm: 'របាយការណ៍ & ច្បាប់' },
  ];

  const visible = groupFilter === 'all' ? tools : tools.filter((t) => t.group === groupFilter);

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-[#111827] p-5 sm:p-6">
      <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-50 sm:text-xl">
            {isKm ? 'បណ្តុំឧបករណ៍ SOC ទាំងអស់' : 'SOC Defense Suite Hub'}
          </h2>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            {isKm
              ? 'ឧបករណ៍វិភាគ បណ្តាញ និងរបាយការណ៍ទាំង 9 ត្រូវបានរៀបចំយ៉ាងស្អាតនៅក្នុងប្រអប់តែមួយ។'
              : 'All 9 operations, assessment, and governance modules organized in one clean launcher.'}
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter SOC tools"
          className="inline-flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-[#0B1120] p-1"
        >
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroupFilter(g.id)}
              aria-pressed={groupFilter === g.id}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                groupFilter === g.id
                  ? 'bg-slate-800 text-sky-300'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {isKm ? g.labelKm : g.labelEn}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((tool) => {
          const Icon = tool.icon;
          const isPaused = Boolean(tool.disabledNote);
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectSection(tool.id)}
              className="group flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0B1120] p-4 text-left transition-all hover:border-sky-500/50 hover:bg-[#0F1A2E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-[#111827] text-sky-400 transition-colors group-hover:border-sky-500/40 group-hover:bg-sky-500/10">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-2">
                    {isGuest && tool.guestLocked && (
                      <Lock
                        className="h-3.5 w-3.5 text-amber-400"
                        aria-label={isKm ? 'ត្រូវការ Login' : 'Sign in required'}
                      />
                    )}
                    {tool.badge && (
                      <span className="font-mono text-[11px] font-medium text-amber-400">
                        {tool.badge}
                      </span>
                    )}
                    <ArrowUpRight className="h-4 w-4 text-slate-600 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-sky-400" />
                  </div>
                </div>

                <h3 className="mt-3.5 font-display text-sm font-semibold text-slate-100 group-hover:text-white">
                  {isKm ? tool.titleKm : tool.titleEn}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {isKm ? tool.descKm : tool.descEn}
                </p>
              </div>

              {isPaused && (
                <p className="mt-3 font-mono text-[11px] text-amber-400">{tool.disabledNote}</p>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
