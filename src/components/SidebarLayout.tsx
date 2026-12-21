import React, { useState } from 'react';
import {
  Activity,
  Bell,
  ChevronDown,
  ChevronRight,
  Code2,
  Contrast,
  FileDown,
  FileText,
  Globe,
  KeyRound,
  Laptop,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Moon,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldAlert,
  Smartphone,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { getCyberVerseCopy } from '../lib/cyberverseCopy';
import { getTranslations } from '../lib/i18n';
import type { Language, NavSection, UserSession } from '../lib/types';
import { CyberVerseLogo } from './CyberVerseLogo';
import { InstallAppButton, OfflineBanner } from './InstallAppButton';

export type ContrastPreset = 'space' | 'light' | 'contrast' | 'slate' | 'amber';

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
  openIncidentCount,
  openVulnCount,
  activeRuleCount,
  activeEndpointThreats,
  activeMobileFindings = 0,
  unreadAlertCount = 0,
  streamActive,
  lang,
  onChangeLanguage,
  contrastPreset = 'space',
  onChangeContrastPreset,
  headerAlerts,
  children,
}: SidebarLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [socSuiteOpen, setSocSuiteOpen] = useState(true);
  const [guestBannerDismissed, setGuestBannerDismissed] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const t = getTranslations(lang);
  const authCopy = getCyberVerseCopy(lang).auth;
  const isGuest = session.mode === 'guest';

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

  const socSuiteItems: Array<{
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    guestLocked?: boolean;
  }> = [
    { id: 'overview', label: t.navItems.overview, icon: LayoutDashboard },
    { id: 'threats', label: t.navItems.threats, icon: Activity },
    { id: 'vulnerabilities', label: t.navItems.vulnerabilities, icon: ShieldAlert },
    { id: 'network', label: t.navItems.network, icon: Network },
    { id: 'tls', label: t.navItems.tls, icon: Lock },
    { id: 'sqli', label: t.navItems.sqli, icon: Code2 },
    { id: 'toolkit', label: t.navItems.toolkit, icon: KeyRound },
    { id: 'alerts', label: t.navItems.alerts, icon: Bell, guestLocked: true },
    { id: 'reports', label: t.navItems.reports, icon: FileText, guestLocked: true },
  ];

  const getCountForSection = (id: NavSection): number | null => {
    if (id === 'endpoint') return activeEndpointThreats;
    if (id === 'mobile') return activeMobileFindings;
    if (id === 'threats') return openIncidentCount;
    if (id === 'vulnerabilities') return openVulnCount;
    if (id === 'alerts') return activeRuleCount;
    return null;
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

  const renderLanguageToggle = (idSuffix: string) => (
    <div
      role="group"
      aria-label={t.switchLanguageAria}
      className="inline-flex items-center rounded-md border border-slate-800 bg-[#0B1120] p-0.5 shrink-0"
    >
      <Globe className="ml-1.5 mr-1 h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
      <button
        id={`lang-en-${idSuffix}`}
        type="button"
        onClick={() => onChangeLanguage('en')}
        aria-pressed={lang === 'en'}
        className={`rounded px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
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
        className={`rounded px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
          lang === 'km' ? 'bg-slate-800 text-slate-50' : 'text-slate-400 hover:text-slate-200'
        }`}
      >
        ខ្មែរ
      </button>
    </div>
  );

  const contrastOptions: Array<{
    id: ContrastPreset;
    label: string;
    labelKm: string;
    hint: string;
  }> = [
    { id: 'space', label: 'Dark', labelKm: 'ងងឹត', hint: '24/7 SOC deep navy' },
    { id: 'light', label: 'Light', labelKm: 'ភ្លឺ', hint: 'Daylight office & PDF briefings' },
    { id: 'contrast', label: 'High', labelKm: 'ច្បាស់', hint: 'OLED obsidian high contrast' },
    { id: 'slate', label: 'Slate', labelKm: 'ស្រាល', hint: 'Soft low-glare daytime dark' },
    { id: 'amber', label: 'Night', labelKm: 'យប់', hint: 'Warm low-blue-light amber' },
  ];

  const renderContrastToggle = (compact: boolean) => {
    if (!onChangeContrastPreset) return null;
    if (compact) {
      const nextIdx =
        (contrastOptions.findIndex((o) => o.id === contrastPreset) + 1) % contrastOptions.length;
      const nextPreset = contrastOptions[nextIdx].id;
      const Icon = contrastPreset === 'light' ? Sun : contrastPreset === 'amber' ? Moon : Contrast;
      return (
        <button
          type="button"
          onClick={() => onChangeContrastPreset(nextPreset)}
          title={
            lang === 'km'
              ? `ប្តូរទម្រង់ពន្លឺ (${contrastPreset})`
              : `Cycle display mode (${contrastPreset})`
          }
          aria-label="Cycle display mode"
          className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-800 bg-[#0B1120] text-slate-300 transition-colors hover:border-slate-700 hover:text-sky-400"
        >
          <Icon className="h-4 w-4" />
        </button>
      );
    }

    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            {contrastPreset === 'light' ? (
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Contrast className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{lang === 'km' ? 'ទម្រង់អេក្រង់' : 'Display Mode'}</span>
          </span>
          <span className="font-mono text-[10px] uppercase text-sky-400">
            {contrastOptions.find((o) => o.id === contrastPreset)?.label ?? 'Dark'}
          </span>
        </div>
        <div
          role="group"
          aria-label={lang === 'km' ? 'ទម្រង់ពន្លឺអេក្រង់' : 'Display theme mode'}
          className="grid grid-cols-5 gap-0.5 rounded-md border border-slate-800 bg-[#0B1120] p-0.5"
        >
          {contrastOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              title={opt.hint}
              onClick={() => onChangeContrastPreset(opt.id)}
              aria-pressed={contrastPreset === opt.id}
              className={`rounded px-1 py-1 text-[10px] font-medium transition-colors whitespace-nowrap ${
                contrastPreset === opt.id
                  ? 'bg-slate-800 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {lang === 'km' ? opt.labelKm : opt.label}
            </button>
          ))}
        </div>
      </div>
    );
  };

  const renderSidebarNav = (suffix: string, collapsed = false) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div
          className={`flex h-16 items-center border-b border-slate-800/80 ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <button
            type="button"
            onClick={onOpenLanding}
            title="CyberVerse"
            className="flex items-center text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          >
            <CyberVerseLogo size={collapsed ? 28 : 26} showWordmark={!collapsed} />
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              aria-label={lang === 'km' ? 'បង្រួមរបារចំហៀង' : 'Collapse sidebar'}
              title={lang === 'km' ? 'បង្រួមរបារចំហៀង' : 'Collapse sidebar'}
              className="hidden h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 lg:inline-flex"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label={t.header.closeMenu}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {collapsed && (
          <div className="hidden justify-center pt-3 lg:flex">
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              aria-label={lang === 'km' ? 'ពង្រីករបារចំហៀង' : 'Expand sidebar'}
              title={lang === 'km' ? 'ពង្រីករបារចំហៀង' : 'Expand sidebar'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-800 bg-[#0B1120] text-slate-400 transition-colors hover:border-slate-700 hover:text-sky-400"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        <nav
          aria-label="Primary security modules"
          className={collapsed ? 'space-y-3 px-2 py-4' : 'space-y-5 px-3 py-5'}
        >
          {/* New Primary Tool: Cross-OS Endpoint Shield */}
          <div>
            {!collapsed && (
              <p className="px-3 pb-2 text-xs font-medium text-slate-500">
                {t.navGroups.endpoint}
              </p>
            )}
            <button
              type="button"
              onClick={() => handleNavigate('endpoint')}
              title={t.navItems.endpoint}
              aria-label={collapsed ? t.navItems.endpoint : undefined}
              aria-current={activeSection === 'endpoint' ? 'page' : undefined}
              className={`relative flex w-full items-center rounded-md text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                collapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
              } ${
                activeSection === 'endpoint'
                  ? 'bg-slate-800/90 text-slate-50'
                  : 'text-slate-300 hover:bg-slate-900 hover:text-slate-100'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5 truncate">
                <Laptop
                  className={`h-4 w-4 shrink-0 ${
                    activeSection === 'endpoint' ? 'text-sky-400' : 'text-slate-400'
                  }`}
                />
                {!collapsed && <span className="truncate">{t.navItems.endpoint}</span>}
              </span>
              {collapsed ? (
                activeEndpointThreats > 0 && (
                  <span className="absolute right-1 top-1 font-mono text-[9px] font-semibold text-amber-400">
                    {activeEndpointThreats}
                  </span>
                )
              ) : (
                <span className="ml-2 font-mono text-xs tabular-nums text-amber-400 shrink-0">
                  {activeEndpointThreats}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('mobile')}
              title={t.navItems.mobile}
              aria-label={collapsed ? t.navItems.mobile : undefined}
              aria-current={activeSection === 'mobile' ? 'page' : undefined}
              className={`relative mt-1 flex w-full items-center rounded-md text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                collapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
              } ${
                activeSection === 'mobile'
                  ? 'bg-slate-800/90 text-slate-50'
                  : 'text-slate-300 hover:bg-slate-900 hover:text-slate-100'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5 truncate">
                <Smartphone
                  className={`h-4 w-4 shrink-0 ${
                    activeSection === 'mobile' ? 'text-sky-400' : 'text-slate-400'
                  }`}
                />
                {!collapsed && <span className="truncate">{t.navItems.mobile}</span>}
              </span>
              {collapsed ? (
                activeMobileFindings > 0 && (
                  <span className="absolute right-1 top-1 font-mono text-[9px] font-semibold text-amber-400">
                    {activeMobileFindings}
                  </span>
                )
              ) : (
                <span className="ml-2 font-mono text-xs tabular-nums text-amber-400 shrink-0">
                  {activeMobileFindings}
                </span>
              )}
            </button>
          </div>

          {/* Unified Collapsible Suite containing ALL prior tools */}
          <div className="border-t border-slate-800/70 pt-4">
            {!collapsed && (
              <button
                type="button"
                onClick={() => setSocSuiteOpen((prev) => !prev)}
                aria-expanded={socSuiteOpen}
                className="flex w-full items-center justify-between rounded-md px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:text-slate-200"
              >
                <span className="truncate">{t.navGroups.socSuite}</span>
                {socSuiteOpen ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                )}
              </button>
            )}

            {(socSuiteOpen || collapsed) && (
              <ul className="mt-1 space-y-1">
                {socSuiteItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  const count = getCountForSection(item.id);
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleNavigate(item.id)}
                        title={item.label}
                        aria-label={collapsed ? item.label : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={`relative flex w-full items-center rounded-md text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                          collapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2'
                        } ${
                          active
                            ? 'bg-slate-800/90 text-slate-50'
                            : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5 truncate">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              active ? 'text-sky-400' : 'text-slate-500'
                            }`}
                          />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                        </span>
                        {!collapsed && (
                          <span className="ml-2 flex items-center gap-1.5 shrink-0">
                            {isGuest && item.guestLocked && (
                              <Lock
                                className="h-3 w-3 text-amber-400/90"
                                aria-label={authCopy.loginRequired}
                              />
                            )}
                            {count !== null && (
                              <span className="font-mono text-xs tabular-nums text-slate-400">
                                {count}
                              </span>
                            )}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </nav>
      </div>

      {collapsed ? (
        <div className="flex flex-col items-center gap-2.5 border-t border-slate-800/80 px-2 py-4">
          <InstallAppButton lang={lang} compact />
          {renderContrastToggle(true)}
          <div
            aria-hidden="true"
            title={`${session.name} (${isGuest ? authCopy.guestBadge : session.role})`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-slate-800 font-display text-xs font-semibold text-slate-200"
          >
            {initials}
          </div>
          {isGuest ? (
            <button
              type="button"
              onClick={onOpenLogin}
              title={lang === 'km' ? 'ចូលប្រើ' : 'Sign In'}
              aria-label={lang === 'km' ? 'ចូលប្រើ' : 'Sign In'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-sky-500 text-slate-950 transition-colors hover:bg-sky-400"
            >
              <UserCheck className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignOut}
              title={authCopy.signOut}
              aria-label={authCopy.signOut}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-700 bg-[#0B1120] text-slate-300 transition-colors hover:bg-slate-800"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3 border-t border-slate-800/80 px-4 py-4">
          <InstallAppButton lang={lang} />
          {renderContrastToggle(false)}

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-400">{t.langLabel}</span>
            {renderLanguageToggle(suffix)}
          </div>

          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-slate-800 font-display text-xs font-semibold text-slate-200"
            >
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-200">{session.name}</p>
              <p className="truncate text-xs text-slate-400">
                {isGuest ? authCopy.guestBadge : session.role} ·{' '}
                {streamActive ? t.header.feedLive : t.header.feedPaused}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenLanding}
              className="flex-1 rounded-md border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              {authCopy.globalHub}
            </button>
            {isGuest ? (
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-md bg-sky-500 px-2.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
              >
                <UserCheck className="h-3.5 w-3.5 shrink-0" />
                <span>{lang === 'km' ? 'ចូលប្រើ' : 'Sign In'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 whitespace-nowrap"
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
      label: lang === 'km' ? 'ទិដ្ឋភាព' : 'Overview',
      icon: LayoutDashboard,
      active: activeSection === 'overview',
      onClick: () => handleNavigate('overview'),
    },
    {
      id: 'network',
      label: lang === 'km' ? 'បណ្តាញ' : 'Network',
      icon: Network,
      active: activeSection === 'network',
      onClick: () => handleNavigate('network'),
    },
    {
      id: 'endpoint',
      label: lang === 'km' ? 'កុំព្យូទ័រ' : 'Endpoint',
      icon: Laptop,
      active: activeSection === 'endpoint',
      badge: activeEndpointThreats > 0 ? activeEndpointThreats : undefined,
      onClick: () => handleNavigate('endpoint'),
    },
    {
      id: 'alerts',
      label: lang === 'km' ? 'ដំណឹង' : 'Alerts',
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

  return (
    <div className="cv-canvas flex min-h-screen overflow-x-clip bg-[#0B1120] text-slate-100">
      {/* Collapsible Desktop Sidebar */}
      <aside
        className={`cv-sidebar hidden shrink-0 border-r border-slate-800/80 bg-[#0E1626] transition-[width] duration-200 lg:block ${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen overflow-y-auto">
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
            className="fixed inset-0 bg-slate-950/75"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="cv-sidebar relative z-10 w-72 max-w-[85vw] overflow-y-auto border-r border-slate-800 bg-[#0E1626]">
            {renderSidebarNav('mobile-drawer', false)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="cv-header sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-800/80 bg-[#0B1120]/95 px-4 backdrop-blur-sm sm:px-6 lg:h-16 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t.header.openMenu}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-slate-800 bg-[#111827] text-slate-300 hover:bg-slate-800 hover:text-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden items-center gap-1.5 text-slate-500 sm:inline-flex">
                <CyberVerseLogo size={18} />
                <span>CyberVerse</span>
              </span>
              <span aria-hidden="true" className="hidden text-slate-600 sm:inline">
                /
              </span>
              <h1 className="truncate font-display text-base font-semibold text-slate-100 sm:text-lg">
                {t.sectionTitles[activeSection]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenSearch && (
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label={lang === 'km' ? 'ស្វែងរករហ័ស (Ctrl+K)' : 'Quick Search (Ctrl+K)'}
                title={lang === 'km' ? 'ស្វែងរករហ័ស (Ctrl+K)' : 'Quick Search (Ctrl+K)'}
                className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-800 bg-[#0B1120] px-2.5 text-xs text-slate-400 transition-colors hover:border-slate-700 hover:text-slate-100 whitespace-nowrap shrink-0"
              >
                <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="hidden md:inline">{lang === 'km' ? 'ស្វែងរក...' : 'Search...'}</span>
                <kbd className="hidden rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 lg:inline">
                  Ctrl K
                </kbd>
              </button>
            )}
            {headerAlerts}
            {onChangeContrastPreset && (
              <button
                type="button"
                onClick={() =>
                  onChangeContrastPreset(contrastPreset === 'light' ? 'space' : 'light')
                }
                aria-label={
                  contrastPreset === 'light'
                    ? lang === 'km'
                      ? 'ប្តូរទៅ Dark Mode'
                      : 'Switch to Dark Mode'
                    : lang === 'km'
                      ? 'ប្តូរទៅ Light Mode'
                      : 'Switch to Light Mode'
                }
                title={
                  contrastPreset === 'light'
                    ? lang === 'km'
                      ? 'ប្តូរទៅ Dark Mode'
                      : 'Switch to Dark Mode'
                    : lang === 'km'
                      ? 'ប្តូរទៅ Light Mode'
                      : 'Switch to Light Mode'
                }
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-800 bg-[#0B1120] text-slate-300 transition-colors hover:border-slate-700 hover:text-sky-400"
              >
                {contrastPreset === 'light' ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4" />
                )}
              </button>
            )}
            <div className="hidden sm:block">{renderLanguageToggle('topbar')}</div>
            <button
              type="button"
              onClick={onQuickExportPdf}
              className="inline-flex items-center gap-2 rounded-md bg-sky-500 px-3 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 sm:px-3.5"
            >
              {isGuest ? (
                <Lock className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <FileDown className="h-4 w-4 shrink-0" />
              )}
              <span className="hidden sm:inline">{t.header.exportPdf}</span>
              <span className="sm:hidden">PDF</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pb-20 pt-5 sm:px-6 lg:px-8 lg:py-6">
          {isGuest && !guestBannerDismissed && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-md border border-amber-700/40 bg-amber-950/20 px-3 py-1.5 text-xs text-amber-200/95">
              <span className="min-w-0 truncate">
                <strong className="font-semibold">{authCopy.guestBadge}:</strong>{' '}
                {lang === 'km'
                  ? 'មុខងារលុបឯកសារ និងនាំចេញ PDF ត្រូវការ Login'
                  : 'Sign in to unlock file deletion, alert rules, PDF export & cloud sync.'}
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="rounded bg-amber-400 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-amber-300 whitespace-nowrap"
                >
                  {lang === 'km' ? 'ចូលប្រើ' : 'Sign In'}
                </button>
                <button
                  type="button"
                  onClick={() => setGuestBannerDismissed(true)}
                  aria-label={lang === 'km' ? 'លាក់សារនេះ' : 'Dismiss guest notice'}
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

      {/* Mobile Thumb-Friendly Bottom Tab Bar (56px height, keeps sticky total <= 15% of 844px) */}
      <nav
        aria-label={lang === 'km' ? 'ការរុករកចល័ត' : 'Mobile quick navigation'}
        className="cv-sidebar fixed inset-x-0 bottom-0 z-40 grid h-14 grid-cols-4 border-t border-slate-800/90 bg-[#0E1626]/95 backdrop-blur-md lg:hidden"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={tab.onClick}
              aria-current={tab.active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                tab.active ? 'text-sky-400' : 'text-slate-400 hover:text-slate-200'
              }`}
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
