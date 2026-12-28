import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  ChevronUp,
  Code2,
  Compass,
  FileDown,
  FileText,
  GraduationCap,
  KeyRound,
  Laptop,
  LayoutDashboard,
  LayoutGrid,
  Lock,
  LogOut,
  Moon,
  Network,
  Package,
  Radar,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Wrench,
} from 'lucide-react';
import {
  DEFAULT_SEASON_PREFS,
  SEASON_CATALOG,
  type SeasonPreferences,
  type SeasonThemeSpec,
} from '../lib/seasonEngine';
import type { Language, NavSection, UserSession } from '../lib/types';
import { isLightUiTheme, type UiThemePreset } from '../lib/uiThemeCatalog';
import { getPillarForSection, getToolEntry, type PillarId } from '../lib/workspaceCatalog';
import { CyberVerseLogo } from './CyberVerseLogo';
import { OfflineBanner } from './InstallAppButton';
import { SeasonControlPill } from './SeasonControlPill';

export type ContrastPreset = UiThemePreset;

interface SidebarLayoutProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onQuickExportPdf: () => void;
  onOpenLanding: () => void;
  onOpenSearch?: () => void;
  onOpenAlertsDrawer?: () => void;
  onSignOut: () => void;
  session: UserSession;
  isAppAdmin?: boolean;
  openIncidentCount: number;
  openVulnCount: number;
  activeRuleCount: number;
  activeEndpointThreats: number;
  activeMobileFindings?: number;
  unreadAlertCount?: number;
  streamActive: boolean;
  lang: Language;
  onChangeLanguage: (lang: Language) => void;
  contrastPreset?: ContrastPreset;
  onChangeContrastPreset?: (preset: ContrastPreset) => void;
  activeSeason?: SeasonThemeSpec;
  seasonPrefs?: SeasonPreferences;
  onUpdateSeasonPrefs?: (patch: Partial<SeasonPreferences>) => void;
  onClearSnow?: () => void;
  headerAlerts?: React.ReactNode;
  children: React.ReactNode;
}

const NAV_ICON_MAP: Record<NavSection, React.ComponentType<{ className?: string }>> = {
  cscareers: GraduationCap,
  aegis: Sparkles,
  overview: LayoutDashboard,
  threats: Activity,
  endpoint: Laptop,
  mobile: Smartphone,
  itspro: Wrench,
  network: Network,
  tls: Lock,
  vulnerabilities: ShieldAlert,
  sqli: Code2,
  toolkit: KeyRound,
  alerts: Bell,
  reports: FileText,
  packager: Package,
  settings: Settings,
  hub: LayoutGrid,
  admin: ShieldCheck,
};

interface DockHubConfig {
  id: PillarId;
  labelEn: string;
  labelKm: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  sections: Array<{
    id: NavSection;
    labelEn: string;
    labelKm: string;
    hintEn: string;
    hintKm: string;
  }>;
}

const DOCK_HUBS: DockHubConfig[] = [
  {
    id: 'command',
    labelEn: 'Command',
    labelKm: 'បញ្ជាការ',
    icon: Compass,
    sections: [
      {
        id: 'overview',
        labelEn: 'Overview HUD',
        labelKm: 'ទិដ្ឋភាពរួម 3D',
        hintEn: 'Full-screen spatial telemetry map',
        hintKm: 'ផែនទី 3D ពេញអេក្រង់',
      },
      {
        id: 'aegis',
        labelEn: 'AEGIS Monitor',
        labelKm: 'AEGIS ZERO',
        hintEn: 'Anti-AI defense & exposure scan',
        hintKm: 'ការពារពី AI Hack & Bot',
      },
      {
        id: 'threats',
        labelEn: 'Threat Feed',
        labelKm: 'លំហូរគំរាមកំហែង',
        hintEn: 'Live incidents, triage & logs',
        hintKm: 'ឧប្បត្តិហេតុ និង SLA triage',
      },
      {
        id: 'hub',
        labelEn: 'All Tools Directory',
        labelKm: 'បញ្ជីឧបករណ៍ទាំងអស់',
        hintEn: 'Browse all workspace modules',
        hintKm: 'មើលម៉ូឌុលទាំងអស់',
      },
    ],
  },
  {
    id: 'endpoints',
    labelEn: 'Endpoints',
    labelKm: 'ឧបករណ៍',
    icon: Laptop,
    sections: [
      {
        id: 'endpoint',
        labelEn: 'Endpoint Shield',
        labelKm: 'ការពារកុំព្យូទ័រ',
        hintEn: 'Windows, macOS & Linux SHA-256 audit',
        hintKm: 'ស្កេនមេរោគ & ឆែក SHA-256',
      },
      {
        id: 'mobile',
        labelEn: 'Mobile Shield & Repair',
        labelKm: 'ទូរស័ព្ទ & ជួសជុល',
        hintEn: 'iOS, iPadOS & Android WebUSB lab',
        hintKm: 'ពិនិត្យ iPhone/iPad/Android',
      },
      {
        id: 'itspro',
        labelEn: 'System Command Hub',
        labelKm: 'មជ្ឈមណ្ឌល 43 ជួសជុល',
        hintEn: '43 safe repairs, CIDR & CCTV tools',
        hintKm: 'ជួសជុល ៤៣ មុខ & Subnet',
      },
    ],
  },
  {
    id: 'defense',
    labelEn: 'Defense Lab',
    labelKm: 'បន្ទប់ការពារ',
    icon: Radar,
    sections: [
      {
        id: 'network',
        labelEn: 'Network & 3D Geo-IP',
        labelKm: 'ផែនដី 3D & Ports',
        hintEn: 'Live Feodo/DShield globe & firewall',
        hintKm: 'ផែនដី 3D & ពិនិត្យច្រក',
      },
      {
        id: 'tls',
        labelEn: 'SSL / TLS & DNS Audit',
        labelKm: 'វិភាគ SSL/TLS & DNS',
        hintEn: 'HTTPS grade, ciphers & DMARC',
        hintKm: 'វិភាគវិញ្ញាបនបត្រ HTTPS',
      },
      {
        id: 'vulnerabilities',
        labelEn: 'Vulnerability Scanner',
        labelKm: 'ស្កេន CVE & OSV',
        hintEn: 'HTTP headers, CORS & CISA KEV',
        hintKm: 'ស្កេន Headers & CVE',
      },
      {
        id: 'sqli',
        labelEn: 'SQLi Detection Engine',
        labelKm: 'រកមើល SQL Injection',
        hintEn: 'Static code & WAF log analyzer',
        hintKm: 'វិភាគកូដ SQLi & WAF',
      },
      {
        id: 'toolkit',
        labelEn: 'WiFi Forensics & Speed',
        labelKm: 'WiFi & ល្បឿន',
        hintEn: 'Speedtest, MPTC & breach check',
        hintKm: 'វាស់ល្បឿន WiFi & សវនកម្ម',
      },
    ],
  },
  {
    id: 'governance',
    labelEn: 'Governance & Intel',
    labelKm: 'អភិបាលកិច្ច',
    icon: Shield,
    sections: [
      {
        id: 'alerts',
        labelEn: 'Webhooks & Alert Rules',
        labelKm: 'Webhook & ច្បាប់',
        hintEn: 'Correlation rules & HTTPS dispatch',
        hintKm: 'ច្បាប់ជូនដំណឹង & Webhook',
      },
      {
        id: 'reports',
        labelEn: 'PDF Reports & GRC',
        labelKm: 'របាយការណ៍ PDF & GRC',
        hintEn: 'NIST/ISO matrix, notes & PDF export',
        hintKm: 'នាំចេញ PDF & កំណត់ត្រា',
      },
      {
        id: 'cscareers',
        labelEn: 'CS Careers & Toolkit',
        labelKm: 'អាជីព CS & ឧបករណ៍',
        hintEn: '12 roles, 36Q quiz & 9 live tools',
        hintKm: '១២ អាជីព · ៩ ឧបករណ៍',
      },
      {
        id: 'packager',
        labelEn: 'Web App & Backend Hub',
        labelKm: 'Web App & Backend',
        hintEn: 'Runtime health, headers & PWA',
        hintKm: 'ស្ថានភាព Backend & PWA',
      },
      {
        id: 'settings',
        labelEn: 'Themes, Logos & Profile',
        labelKm: 'UI, ឡូហ្គោ & គណនី',
        hintEn: 'Account, UI presets & 12 logos',
        hintKm: 'គណនី & ប្លង់ UI ទាំង ៣',
      },
    ],
  },
];

export function SidebarLayout({
  activeSection,
  onSelectSection,
  onQuickExportPdf,
  onOpenLanding,
  onOpenSearch,
  onOpenAlertsDrawer,
  onSignOut,
  session,
  isAppAdmin = false,
  openIncidentCount,
  openVulnCount,
  activeRuleCount,
  activeEndpointThreats,
  activeMobileFindings = 0,
  unreadAlertCount = 0,
  streamActive,
  lang,
  onChangeLanguage,
  contrastPreset = 'obsidian',
  onChangeContrastPreset,
  activeSeason = SEASON_CATALOG['kh-cool'],
  seasonPrefs = DEFAULT_SEASON_PREFS,
  onUpdateSeasonPrefs,
  onClearSnow,
  headerAlerts,
  children,
}: SidebarLayoutProps) {
  const km = lang === 'km';
  const isLight = isLightUiTheme(contrastPreset);
  const isOverview = activeSection === 'overview';
  const isFullBleed = isOverview || activeSection === 'mobile';
  const activePillarId = getPillarForSection(activeSection);
  const activeToolMeta = getToolEntry(activeSection);

  const [openHubId, setOpenHubId] = useState<PillarId | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const accountRef = useRef<HTMLDivElement | null>(null);

  void streamActive;

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setOpenHubId(null);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenHubId(null);
        setAccountOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const getBadgeForSection = (id: NavSection): number => {
    if (id === 'threats') return openIncidentCount;
    if (id === 'vulnerabilities') return openVulnCount;
    if (id === 'alerts') return activeRuleCount;
    if (id === 'endpoint') return activeEndpointThreats;
    if (id === 'mobile') return activeMobileFindings;
    return 0;
  };

  const getBadgeForHub = (hubId: PillarId): number => {
    if (hubId === 'command') return openIncidentCount;
    if (hubId === 'endpoints') return activeEndpointThreats + activeMobileFindings;
    if (hubId === 'defense') return openVulnCount;
    return 0;
  };

  const handleSelectNav = (id: NavSection) => {
    onSelectSection(id);
    setOpenHubId(null);
    setAccountOpen(false);
  };

  const initials = (session.name || session.email || 'CV')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className={`season-transition relative min-h-[100dvh] w-full ${
        isLight ? 'bg-[#F1F5F9] text-slate-900' : 'text-slate-100'
      }`}
      style={
        !isLight
          ? {
              backgroundColor: activeSeason.backgroundHex,
              backgroundImage: `radial-gradient(ellipse 72% 48% at 50% 0%, ${activeSeason.glowSoftRgba}, transparent 68%)`,
            }
          : undefined
      }
    >
      {/* Floating Minimal Top HUD Bar */}
      <header
        data-snow-surface={isFullBleed ? undefined : 'workspace-topbar'}
        className={`fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-3 py-2.5 sm:px-5 ${
          isFullBleed ? 'pointer-events-none' : ''
        }`}
      >
        {/* Left Brand + Current View */}
        <div
          className={`pointer-events-auto inline-flex items-center gap-2.5 rounded-full px-3 py-1.5 spatial-glass ${
            isLight ? 'text-slate-900' : 'text-slate-100'
          }`}
        >
          <button
            type="button"
            onClick={onOpenLanding}
            className="inline-flex items-center gap-2 transition hover:opacity-85 whitespace-nowrap"
            title={km ? 'ត្រឡប់ទៅទំព័រដើម' : 'Back to Spatial Landing'}
          >
            <CyberVerseLogo size={22} showWordmark={false} />
            <span className="font-display text-xs font-bold tracking-tight sm:text-[13px]">
              CyberVerse
            </span>
          </button>
          <span className="hidden h-3.5 w-px bg-current/15 sm:inline-block" />
          <span className="hidden max-w-[160px] truncate font-mono text-[10.5px] font-medium opacity-75 sm:inline">
            {activeSection === 'admin'
              ? km
                ? 'គ្រប់គ្រង Admin'
                : 'Admin Console'
              : activeToolMeta
                ? km
                  ? activeToolMeta.titleKm
                  : activeToolMeta.titleEn
                : 'Command'}
          </span>
        </div>

        {/* Right HUD Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          {onOpenSearch && (
            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium spatial-glass transition hover:border-white/30 whitespace-nowrap"
              title={km ? 'ស្វែងរករហ័ស (Ctrl+K)' : 'Quick Search (⌘K)'}
            >
              <Search className="h-3.5 w-3.5 opacity-75" />
              <span className="hidden font-mono text-[10px] opacity-65 md:inline">⌘K</span>
            </button>
          )}

          {onUpdateSeasonPrefs && onClearSnow && (
            <SeasonControlPill
              lang={lang}
              activeSeason={activeSeason}
              prefs={seasonPrefs}
              onUpdatePrefs={onUpdateSeasonPrefs}
              onClearSnow={onClearSnow}
              compact={true}
              isLightTheme={isLight}
            />
          )}

          {onOpenAlertsDrawer && (
            <button
              type="button"
              onClick={onOpenAlertsDrawer}
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-full spatial-glass transition hover:border-white/30"
              aria-label="Critical alerts"
              title={km ? 'ការជូនដំណឹងបន្ទាន់' : 'Critical Alerts'}
            >
              <Bell className="h-3.5 w-3.5 opacity-80" />
              {unreadAlertCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[9px] font-bold text-white">
                  {unreadAlertCount > 9 ? '9+' : unreadAlertCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => onChangeLanguage(km ? 'en' : 'km')}
            className="hidden h-8 items-center rounded-full px-2.5 font-mono text-[10px] font-semibold uppercase spatial-glass transition hover:border-white/30 sm:inline-flex whitespace-nowrap"
            title={km ? 'Switch to English' : 'ប្តូរជាភាសាខ្មែរ'}
          >
            {km ? 'EN' : 'ខ្មែរ'}
          </button>

          {onChangeContrastPreset && (
            <button
              type="button"
              onClick={() => onChangeContrastPreset(isLight ? 'obsidian' : 'daylight')}
              className="hidden h-8 w-8 items-center justify-center rounded-full spatial-glass transition hover:border-white/30 sm:inline-flex"
              title={isLight ? 'Dark Mode' : 'Light Mode'}
              aria-label="Toggle light or dark mode"
            >
              {isLight ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            </button>
          )}

          <button
            type="button"
            onClick={onQuickExportPdf}
            className="hidden h-8 w-8 items-center justify-center rounded-full spatial-glass transition hover:border-white/30 lg:inline-flex"
            title={km ? 'នាំចេញ PDF' : 'Export PDF Report'}
            aria-label="Export PDF report"
          >
            <FileDown className="h-3.5 w-3.5 opacity-80" />
          </button>

          {/* Operator Profile Popover */}
          <div ref={accountRef} className="relative">
            <button
              type="button"
              onClick={() => setAccountOpen((prev) => !prev)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full font-mono text-[10.5px] font-bold spatial-glass transition hover:border-white/35"
              style={{ color: isLight ? undefined : activeSeason.accentHex }}
              title={session.name || session.email}
              aria-expanded={accountOpen}
            >
              {initials}
            </button>

            {accountOpen && (
              <div
                className={`absolute right-0 top-[calc(100%+10px)] z-50 w-56 rounded-2xl p-2 spatial-glass ${
                  isLight ? 'text-slate-900' : 'text-slate-100'
                }`}
              >
                <div className="px-2.5 py-2 border-b border-current/10">
                  <p className="truncate text-xs font-semibold">{session.name || 'Operator'}</p>
                  <p className="truncate font-mono text-[10px] opacity-60">{session.email}</p>
                </div>
                <div className="mt-1 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => handleSelectNav('settings')}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition hover:bg-white/10"
                  >
                    <Settings className="h-3.5 w-3.5 opacity-75" />
                    <span>{km ? 'ការកំណត់ & ស្បែក UI' : 'Settings & Themes'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectNav('packager')}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition hover:bg-white/10"
                  >
                    <Package className="h-3.5 w-3.5 opacity-75" />
                    <span>{km ? 'Web App & Backend' : 'Web App Hub'}</span>
                  </button>
                  {isAppAdmin && (
                    <button
                      type="button"
                      onClick={() => handleSelectNav('admin')}
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition hover:bg-white/10"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                      <span>{km ? 'ផ្ទាំងគ្រប់គ្រង Admin' : 'Admin Console'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      onSignOut();
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs text-rose-400 transition hover:bg-rose-500/10"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>{km ? 'ចាកចេញ' : 'Sign Out'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <OfflineBanner lang={lang} />
      {headerAlerts}

      {/* Main Content Area: Full-Bleed for Overview & Mobile Shield Spatial HUD, Padded Workspace for Sub-Tools */}
      {isFullBleed ? (
        <main className="relative h-[100dvh] w-full overflow-hidden">{children}</main>
      ) : (
        <main className="relative mx-auto min-h-[100dvh] w-full max-w-[1460px] px-4 pb-28 pt-16 sm:px-6 lg:px-8">
          {children}
        </main>
      )}

      {/* Centered Floating macOS / Spatial Bottom Command Dock */}
      <nav
        ref={dockRef}
        aria-label="Primary spatial command dock"
        className="pointer-events-none fixed inset-x-0 bottom-3.5 z-30 flex justify-center px-3"
      >
        <div className="pointer-events-auto relative">
          {/* Floating Glass Hub Popover */}
          {openHubId && (() => {
            const hub = DOCK_HUBS.find((h) => h.id === openHubId);
            if (!hub) return null;
            return (
              <div
                role="menu"
                className={`absolute bottom-[calc(100%+12px)] left-1/2 z-50 w-[min(92vw,340px)] -translate-x-1/2 rounded-2xl p-2.5 spatial-glass cv-fade-up ${
                  isLight ? 'text-slate-900' : 'text-slate-100'
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between px-2 pb-1.5 border-b border-current/10">
                  <span
                    className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
                    style={{ color: isLight ? undefined : activeSeason.accentHex }}
                  >
                    {km ? hub.labelKm : hub.labelEn}
                  </span>
                  <span className="font-mono text-[9.5px] opacity-50">
                    {hub.sections.length} {km ? 'ម៉ូឌុល' : 'modules'}
                  </span>
                </div>

                <div className="space-y-0.5">
                  {hub.sections.map((sec) => {
                    const Icon = NAV_ICON_MAP[sec.id] ?? LayoutDashboard;
                    const isActive = activeSection === sec.id;
                    const badge = getBadgeForSection(sec.id);
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => handleSelectNav(sec.id)}
                        className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                          isActive
                            ? 'bg-white/14'
                            : 'hover:bg-white/8'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5"
                            style={
                              isActive
                                ? {
                                    borderColor: activeSeason.accentHex,
                                    color: isLight ? undefined : activeSeason.accentHex,
                                    boxShadow: `0 0 12px -2px ${activeSeason.accentHex}`,
                                  }
                                : undefined
                            }
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold">
                              {km ? sec.labelKm : sec.labelEn}
                            </p>
                            <p className="truncate text-[10.5px] opacity-60">
                              {km ? sec.hintKm : sec.hintEn}
                            </p>
                          </div>
                        </div>
                        {badge > 0 && (
                          <span className="shrink-0 rounded-full bg-rose-500/20 px-1.5 py-0.5 font-mono text-[9.5px] font-bold tabular-nums text-rose-300">
                            {badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Dock Pill */}
          <div
            data-snow-surface="bottom-dock"
            className="flex items-center gap-1 rounded-full p-1.5 spatial-dock"
          >
            {DOCK_HUBS.map((hub) => {
              const Icon = hub.icon;
              const isHubActive = activePillarId === hub.id;
              const isHubOpen = openHubId === hub.id;
              const hubBadge = getBadgeForHub(hub.id);
              return (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => setOpenHubId((prev) => (prev === hub.id ? null : hub.id))}
                  aria-expanded={isHubOpen}
                  className={`group relative flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap ${
                    isHubOpen || isHubActive
                      ? 'bg-white/14 text-white'
                      : isLight
                        ? 'text-slate-700 hover:bg-slate-200/70'
                        : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`}
                  style={
                    isHubActive || isHubOpen
                      ? {
                          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.22), 0 0 18px -6px ${activeSeason.accentHex}`,
                        }
                      : undefined
                  }
                >
                  <Icon
                    className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110"
                    style={
                      isHubActive || isHubOpen
                        ? { color: isLight ? '#0284c7' : activeSeason.accentHex }
                        : undefined
                    }
                  />
                  <span className="hidden sm:inline">{km ? hub.labelKm : hub.labelEn}</span>
                  <ChevronUp
                    className={`hidden h-3 w-3 opacity-50 transition-transform duration-200 sm:inline ${
                      isHubOpen ? 'rotate-180 opacity-90' : ''
                    }`}
                  />
                  {hubBadge > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-[#070C18]" />
                  )}
                  {isHubActive && (
                    <span
                      className="absolute bottom-0.5 left-1/2 h-0.5 w-4 -translate-x-1/2 rounded-full"
                      style={{
                        backgroundColor: isLight ? '#0284c7' : activeSeason.accentHex,
                        boxShadow: isLight ? undefined : `0 0 8px ${activeSeason.accentHex}`,
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}
