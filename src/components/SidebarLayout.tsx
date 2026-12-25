import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  Code2,
  FileDown,
  FileText,
  Globe,
  KeyRound,
  Laptop,
  LayoutDashboard,
  LayoutGrid,
  Lock,
  LogOut,
  Menu,
  Network,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { getCyberVerseCopy } from '../lib/cyberverseCopy';
import { getTranslations } from '../lib/i18n';
import type { Language, NavSection, UserSession } from '../lib/types';
import type { UiThemePreset } from '../lib/uiThemeCatalog';
import {
  WORKSPACE_PILLARS,
  getPillarForSection,
  getToolEntry,
  getToolsByPillar,
} from '../lib/workspaceCatalog';
import { CyberVerseLogo } from './CyberVerseLogo';
import { InstallAppButton, OfflineBanner } from './InstallAppButton';

export type ContrastPreset = UiThemePreset;

interface SidebarLayoutProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onQuickExportPdf: () => void;
  onOpenLanding: () => void;
  onOpenLogin: () => void;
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
  headerAlerts?: React.ReactNode;
  children: React.ReactNode;
}

const SIDEBAR_STORAGE_KEY = 'cyberverse_sidebar_collapsed_v1';

const NAV_ICON_MAP: Record<NavSection, React.ComponentType<{ className?: string }>> = {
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

export function SidebarLayout({
  activeSection,
  onSelectSection,
  onQuickExportPdf,
  onOpenLanding,
  onOpenLogin,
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
  headerAlerts,
  children,
}: SidebarLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [guestBannerDismissed, setGuestBannerDismissed] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const t = getTranslations(lang);
  const km = lang === 'km';
  const authCopy = getCyberVerseCopy(lang).auth;
  const isGuest = session.mode === 'guest';
  const activePillarId = getPillarForSection(activeSection);
  const activePillarMeta = WORKSPACE_PILLARS.find((p) => p.id === activePillarId);
  const activeToolMeta = getToolEntry(activeSection);

  void streamActive;
  void contrastPreset;
  void onChangeContrastPreset;

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleNavigate = (id: NavSection) => {
    onSelectSection(id);
    setMobileMenuOpen(false);
  };

  const initials =
    session.name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'CV';

  const getCounterBadge = (id: NavSection): number | string | undefined => {
    if (id === 'threats' && openIncidentCount > 0) return openIncidentCount;
    if (id === 'vulnerabilities' && openVulnCount > 0) return openVulnCount;
    if (id === 'endpoint' && activeEndpointThreats > 0) return activeEndpointThreats;
    if (id === 'mobile' && activeMobileFindings > 0) return activeMobileFindings;
    if (id === 'itspro') return 43;
    if (id === 'alerts' && activeRuleCount > 0) return activeRuleCount;
    return undefined;
  };

  const renderLanguageToggle = (idSuffix: string) => (
    <div
      role="group"
      aria-label={t.switchLanguageAria}
      className="lg-glass-input inline-flex shrink-0 items-center rounded-lg border border-slate-800 bg-[#080B11] p-0.5"
    >
      <Globe className="ml-1.5 mr-1 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
      <button
        id={`lang-en-${idSuffix}`}
        type="button"
        onClick={() => onChangeLanguage('en')}
        aria-pressed={lang === 'en'}
        className={`whitespace-nowrap rounded px-2 py-1 text-xs font-medium transition-colors ${
          lang === 'en' ? 'bg-slate-800 text-slate-50' : 'text-slate-400 hover:text-slate-200'
        }`}
      >
        EN
      </button>
      <button
        id={`lang-km-${idSuffix}`}
        type="button"
        onClick={() => onChangeLanguage('km')}
        aria-pressed={lang === 'km'}
        className={`whitespace-nowrap rounded px-2 py-1 text-xs font-medium transition-colors ${
          lang === 'km' ? 'bg-slate-800 text-slate-50' : 'text-slate-400 hover:text-slate-200'
        }`}
      >
        ខ្មែរ
      </button>
    </div>
  );

  const renderSidebarNav = (suffix: string, collapsed = false) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        {/* Brand & Collapse Header */}
        <div
          className={`flex h-14 items-center border-b border-slate-800/90 ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <button
            type="button"
            onClick={onOpenLanding}
            title="CyberVerse Home"
            className="flex items-center text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            <CyberVerseLogo size={collapsed ? 28 : 26} showWordmark={!collapsed} />
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              aria-label={km ? 'បង្រួមរបារចំហៀង' : 'Collapse sidebar'}
              title={km ? 'បង្រួមរបារចំហៀង' : 'Collapse sidebar'}
              className="hidden h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 lg:inline-flex"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label={t.header.closeMenu}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {collapsed && (
          <div className="hidden justify-center pt-3 lg:flex">
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              aria-label={km ? 'ពង្រីករបារចំហៀង' : 'Expand sidebar'}
              title={km ? 'ពង្រីករបារចំហៀង' : 'Expand sidebar'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-800 bg-[#090C12] text-slate-400 transition-colors hover:border-slate-700 hover:text-emerald-400"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Structured 4-Section Obsidian Navigation */}
        <nav
          aria-label="Primary security modules"
          className={collapsed ? 'space-y-3 px-2 py-4' : 'space-y-5 px-3 py-4'}
        >
          {WORKSPACE_PILLARS.map((pillar, idx) => {
            const tools = getToolsByPillar(pillar.id);
            return (
              <div
                key={pillar.id}
                className={`space-y-1 ${idx > 0 ? 'border-t border-slate-800/75 pt-4' : ''}`}
              >
                {!collapsed && (
                  <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                    {km ? pillar.sectionHeaderKm : pillar.sectionHeaderEn}
                  </p>
                )}

                {tools.map((tool) => {
                  const Icon = NAV_ICON_MAP[tool.id] ?? LayoutDashboard;
                  const active = activeSection === tool.id;
                  const badge = getCounterBadge(tool.id);

                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => handleNavigate(tool.id)}
                      title={km ? tool.titleKm : tool.titleEn}
                      aria-label={collapsed ? (km ? tool.titleKm : tool.titleEn) : undefined}
                      aria-current={active ? 'page' : undefined}
                      className={`relative flex w-full items-center whitespace-nowrap rounded-lg text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                        collapsed ? 'justify-center p-2.5' : 'justify-between px-2.5 py-2'
                      } ${
                        active
                          ? 'bg-[#172130] text-slate-50 ring-1 ring-inset ring-slate-700/80'
                          : 'text-slate-400 hover:bg-[#131A26] hover:text-slate-200'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5 truncate">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active
                              ? tool.flagship
                                ? 'text-emerald-400'
                                : 'text-cyan-400'
                              : tool.flagship
                                ? 'text-emerald-500/85'
                                : 'text-slate-500'
                          }`}
                        />
                        {!collapsed && (
                          <span className="truncate">{km ? tool.titleKm : tool.titleEn}</span>
                        )}
                      </span>
                      {!collapsed && badge !== undefined && (
                        <span
                          className={`ml-2 shrink-0 font-mono text-[11px] font-semibold tabular-nums ${
                            tool.id === 'itspro' ? 'text-cyan-400' : 'text-emerald-400'
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                      {!collapsed && badge === undefined && tool.flagship && (
                        <span className="ml-2 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                      )}
                      {!collapsed && badge === undefined && !tool.flagship && isGuest && tool.guestLocked && (
                        <Lock className="ml-2 h-3 w-3 shrink-0 text-slate-600" />
                      )}
                      {collapsed && badge !== undefined && (
                        <span className="absolute right-1 top-1 font-mono text-[9px] font-semibold text-emerald-400">
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}

          {isAppAdmin && session.mode === 'user' && session.authProvider === 'firebase-google' && (
            <div className="space-y-1 border-t border-slate-800/75 pt-4">
              {!collapsed && (
                <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-500/85">
                  {km ? 'អ្នកគ្រប់គ្រងប្រព័ន្ធ' : 'ADMINISTRATION'}
                </p>
              )}
              <button
                type="button"
                onClick={() => handleNavigate('admin')}
                title={t.navItems.admin}
                aria-label={collapsed ? t.navItems.admin : undefined}
                aria-current={activeSection === 'admin' ? 'page' : undefined}
                className={`relative flex w-full items-center whitespace-nowrap rounded-lg text-[13px] font-medium transition-colors ${
                  collapsed ? 'justify-center p-2.5' : 'justify-between px-2.5 py-2'
                } ${
                  activeSection === 'admin'
                    ? 'bg-emerald-500/15 text-emerald-200 ring-1 ring-inset ring-emerald-500/35'
                    : 'text-emerald-300/90 hover:bg-emerald-950/30 hover:text-emerald-200'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5 truncate">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                  {!collapsed && <span className="truncate">{t.navItems.admin}</span>}
                </span>
              </button>
            </div>
          )}
        </nav>
      </div>

      {/* Bottom Compact Install & Operator Footer */}
      {collapsed ? (
        <div className="flex flex-col items-center gap-2.5 border-t border-slate-800/80 px-2 py-3.5">
          <InstallAppButton lang={lang} compact onOpenPackager={() => handleNavigate('packager')} />
          <button
            type="button"
            onClick={() => handleNavigate('settings')}
            title={`${session.name} (${isGuest ? authCopy.guestBadge : session.role})`}
            aria-label={session.name}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-[#090C12] font-display text-xs font-semibold text-slate-200 hover:border-cyan-500/50"
          >
            {initials}
          </button>
          {isGuest ? (
            <button
              type="button"
              onClick={onOpenLogin}
              title={km ? 'ចូលប្រើ' : 'Sign In'}
              aria-label={km ? 'ចូលប្រើ' : 'Sign In'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400"
            >
              <UserCheck className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignOut}
              title={authCopy.signOut}
              aria-label={authCopy.signOut}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-[#090C12] text-slate-300 hover:text-red-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5 border-t border-slate-800/80 px-3.5 py-3.5">
          <InstallAppButton lang={lang} onOpenPackager={() => handleNavigate('packager')} />

          <div className="flex items-center justify-between gap-2 pt-0.5 sm:hidden">
            <span className="text-xs text-slate-400">{t.langLabel}</span>
            {renderLanguageToggle(suffix)}
          </div>

          <button
            type="button"
            onClick={() => handleNavigate('settings')}
            aria-current={activeSection === 'settings' ? 'page' : undefined}
            className={`flex w-full items-center gap-2.5 rounded-lg p-2 text-left transition-colors ${
              activeSection === 'settings'
                ? 'bg-[#172130] ring-1 ring-inset ring-slate-700'
                : 'hover:bg-[#131A26]'
            }`}
          >
            <div
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-[#090C12] font-display text-xs font-semibold text-slate-200"
            >
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-200">{session.name}</p>
              <p className="truncate text-[11px] text-slate-400">
                {isGuest ? authCopy.guestBadge : session.role}
              </p>
            </div>
            <Settings className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenLanding}
              className="flex-1 whitespace-nowrap rounded-lg border border-slate-800 bg-[#090C12] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white"
            >
              {authCopy.globalHub}
            </button>
            {isGuest ? (
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
              >
                <UserCheck className="h-3.5 w-3.5 shrink-0" />
                <span>{km ? 'ចូលប្រើ' : 'Sign In'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-slate-800 bg-[#090C12] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-red-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{authCopy.signOut}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );

  const mobileTabs: Array<{
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    active: boolean;
    badge?: number;
    onClick: () => void;
  }> = [
    {
      id: 'overview',
      label: km ? 'ទិដ្ឋភាពរួម' : 'Overview',
      icon: LayoutDashboard,
      active: activeSection === 'overview',
      onClick: () => handleNavigate('overview'),
    },
    {
      id: 'aegis',
      label: 'AEGIS',
      icon: Sparkles,
      active: activeSection === 'aegis',
      onClick: () => handleNavigate('aegis'),
    },
    {
      id: 'endpoint',
      label: km ? 'កុំព្យូទ័រ' : 'Endpoints',
      icon: Laptop,
      active: activeSection === 'endpoint',
      badge: activeEndpointThreats > 0 ? activeEndpointThreats : undefined,
      onClick: () => handleNavigate('endpoint'),
    },
    {
      id: 'mobile',
      label: km ? 'ទូរស័ព្ទ' : 'Mobile',
      icon: Smartphone,
      active: activeSection === 'mobile',
      badge: activeMobileFindings > 0 ? activeMobileFindings : undefined,
      onClick: () => handleNavigate('mobile'),
    },
    {
      id: 'alerts',
      label: km ? 'ដំណឹង' : 'Alerts',
      icon: Bell,
      active: activeSection === 'alerts',
      badge: unreadAlertCount > 0 ? unreadAlertCount : undefined,
      onClick: () => {
        if (onOpenAlertsDrawer) {
          onOpenAlertsDrawer();
        } else {
          handleNavigate('alerts');
        }
      },
    },
  ];

  const breadcrumbSection = activeToolMeta
    ? km
      ? activeToolMeta.titleKm
      : activeToolMeta.titleEn
    : t.sectionTitles[activeSection];
  const breadcrumbGroup = activePillarMeta
    ? km
      ? activePillarMeta.labelKm
      : activePillarMeta.sectionHeaderEn
    : 'COMMAND';

  return (
    <div className="cv-canvas flex min-h-screen overflow-x-clip text-slate-100">
      {/* Flush Obsidian Architectural Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-slate-800/90 transition-[width] duration-200 lg:block ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[244px]'
        }`}
      >
        <div className="cv-sidebar sticky top-0 h-screen overflow-y-auto border-0">
          {renderSidebarNav('desktop-side', sidebarCollapsed)}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="cv-sidebar relative z-10 h-full w-72 max-w-[85vw] overflow-y-auto border-r border-slate-800">
            {renderSidebarNav('mobile-drawer', false)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="cv-header sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-800/90 px-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t.header.openMenu}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-[#090C12] text-slate-300 hover:text-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-xs sm:text-[13px]">
              <span className="hidden font-medium text-slate-500 sm:inline">{breadcrumbGroup}</span>
              <span aria-hidden="true" className="hidden text-slate-700 sm:inline">
                /
              </span>
              <h1 className="truncate font-display font-semibold text-slate-100">
                {breadcrumbSection}
              </h1>
              {activeSection === 'overview' && (
                <>
                  <span aria-hidden="true" className="hidden text-slate-700 md:inline">
                    /
                  </span>
                  <span className="hidden font-medium text-emerald-400 md:inline">
                    {km ? 'ទិន្នន័យផ្ទាល់' : 'Live Telemetry'}
                  </span>
                </>
              )}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {onOpenSearch && (
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label={km ? 'ស្វែងរករហ័ស (Ctrl+K)' : 'Search alerts, endpoints, or threats'}
                className="hidden h-9 w-56 items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#090C12] px-3 text-xs text-slate-400 transition-colors hover:border-slate-700 hover:text-slate-200 sm:inline-flex xl:w-72"
              >
                <span className="flex min-w-0 items-center gap-2 truncate">
                  <Search className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  <span className="truncate">
                    {km ? 'ស្វែងរក alerts, endpoints ឬឧបករណ៍...' : 'Search alerts, endpoints, or threats...'}
                  </span>
                </span>
                <kbd className="hidden shrink-0 rounded border border-slate-800 bg-[#0D121B] px-1.5 py-0.5 font-mono text-[10px] text-slate-500 lg:inline">
                  ⌘K
                </kbd>
              </button>
            )}

            {headerAlerts}

            <div className="hidden sm:block">{renderLanguageToggle('topbar')}</div>

            <button
              type="button"
              onClick={onQuickExportPdf}
              aria-label={t.header.exportPdf}
              title={t.header.exportPdf}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-500 px-3 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
            >
              {isGuest ? (
                <Lock className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <FileDown className="h-4 w-4 shrink-0" />
              )}
              <span className="hidden sm:inline">{t.header.exportPdf}</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1540px] flex-1 px-3.5 pb-[max(6rem,calc(4.75rem+env(safe-area-inset-bottom)))] pt-4 sm:px-6 sm:pt-5">
          {isGuest && !guestBannerDismissed && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-amber-700/40 bg-amber-950/20 px-3.5 py-2 text-xs text-amber-200/95">
              <span className="min-w-0 truncate">
                <strong className="font-semibold">{authCopy.guestBadge}:</strong>{' '}
                {km
                  ? 'មុខងារលុបឯកសារ និងនាំចេញ PDF ត្រូវការ Login'
                  : 'Sign in to unlock file deletion, alert rules, PDF export & cloud sync.'}
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="whitespace-nowrap rounded-md bg-amber-400 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-amber-300"
                >
                  {km ? 'ចូលប្រើ' : 'Sign In'}
                </button>
                <button
                  type="button"
                  onClick={() => setGuestBannerDismissed(true)}
                  aria-label={km ? 'លាក់សារនេះ' : 'Dismiss guest notice'}
                  className="rounded p-1 text-amber-300/80 hover:bg-amber-900/40 hover:text-amber-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Mobile Navigation Dock */}
      <nav
        aria-label={km ? 'ការរុករកចល័ត' : 'Mobile quick navigation'}
        className="cv-sidebar fixed inset-x-3 bottom-[max(0.625rem,env(safe-area-inset-bottom))] z-40 grid h-14 grid-cols-5 rounded-xl border border-slate-800 lg:hidden"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const activeClass =
            tab.id === 'aegis' && tab.active
              ? 'text-emerald-400'
              : tab.active
                ? 'text-cyan-400'
                : 'text-slate-400 hover:text-slate-200';
          return (
            <button
              key={tab.id}
              type="button"
              onClick={tab.onClick}
              aria-current={tab.active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${activeClass}`}
            >
              <span className="relative inline-flex">
                <Icon className="h-5 w-5" />
                {tab.badge !== undefined && (
                  <span
                    className={`absolute -right-2 -top-1.5 min-w-[16px] rounded-sm px-1 text-center font-mono text-[9px] font-semibold leading-4 tabular-nums ${
                      tab.id === 'alerts'
                        ? 'bg-red-500 text-white'
                        : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </span>
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>
      <OfflineBanner lang={lang} />
    </div>
  );
}
