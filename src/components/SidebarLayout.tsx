import React, { useState } from 'react';
import {
  Activity,
  Bell,
  ChevronDown,
  ChevronRight,
  Code2,
  FileDown,
  FileText,
  Globe,
  Laptop,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Network,
  ShieldAlert,
  UserCheck,
  X,
} from 'lucide-react';
import { getCyberVerseCopy } from '../lib/cyberverseCopy';
import { getTranslations } from '../lib/i18n';
import type { Language, NavSection, UserSession } from '../lib/types';

interface SidebarLayoutProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onQuickExportPdf: () => void;
  onOpenLanding: () => void;
  onOpenLogin: () => void;
  onSignOut: () => void;
  session: UserSession;
  openIncidentCount: number;
  openVulnCount: number;
  activeRuleCount: number;
  activeEndpointThreats: number;
  streamActive: boolean;
  lang: Language;
  onChangeLanguage: (lang: Language) => void;
  headerAlerts?: React.ReactNode;
  children: React.ReactNode;
}

export function SidebarLayout({
  activeSection,
  onSelectSection,
  onQuickExportPdf,
  onOpenLanding,
  onOpenLogin,
  onSignOut,
  session,
  openIncidentCount,
  openVulnCount,
  activeRuleCount,
  activeEndpointThreats,
  streamActive,
  lang,
  onChangeLanguage,
  headerAlerts,
  children,
}: SidebarLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [socSuiteOpen, setSocSuiteOpen] = useState(true);
  const t = getTranslations(lang);
  const authCopy = getCyberVerseCopy(lang).auth;
  const isGuest = session.mode === 'guest';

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
    { id: 'alerts', label: t.navItems.alerts, icon: Bell, guestLocked: true },
    { id: 'reports', label: t.navItems.reports, icon: FileText, guestLocked: true },
  ];

  const getCountForSection = (id: NavSection): number | null => {
    if (id === 'endpoint') return activeEndpointThreats;
    if (id === 'threats') return openIncidentCount;
    if (id === 'vulnerabilities') return openVulnCount;
    if (id === 'alerts') return activeRuleCount;
    return null;
  };

  const handleNavigate = (id: NavSection) => {
    onSelectSection(id);
    setMobileMenuOpen(false);
  };

  const initials = session.name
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

  const renderSidebarNav = (suffix: string) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-5">
          <button
            type="button"
            onClick={onOpenLanding}
            className="text-left font-display text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          >
            CyberVerse
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label={t.header.closeMenu}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Primary security modules" className="space-y-5 px-3 py-5">
          {/* New Primary Tool: Cross-OS Endpoint Shield */}
          <div>
            <p className="px-3 pb-2 text-xs font-medium text-slate-500">
              {t.navGroups.endpoint}
            </p>
            <button
              type="button"
              onClick={() => handleNavigate('endpoint')}
              aria-current={activeSection === 'endpoint' ? 'page' : undefined}
              className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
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
                <span className="truncate">{t.navItems.endpoint}</span>
              </span>
              <span className="ml-2 font-mono text-xs tabular-nums text-amber-400 shrink-0">
                {activeEndpointThreats}
              </span>
            </button>
          </div>

          {/* Unified Collapsible Suite containing ALL prior tools */}
          <div className="border-t border-slate-800/70 pt-4">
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

            {socSuiteOpen && (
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
                        aria-current={active ? 'page' : undefined}
                        className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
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
                          <span className="truncate">{item.label}</span>
                        </span>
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
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-800/80 px-5 py-4">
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
    </div>
  );

  return (
    <div className="flex min-h-screen overflow-x-clip bg-[#0B1120] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800/80 bg-[#0E1626] lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {renderSidebarNav('desktop-side')}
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
          <aside className="relative z-10 w-72 max-w-[85vw] overflow-y-auto border-r border-slate-800 bg-[#0E1626]">
            {renderSidebarNav('mobile-drawer')}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-800/80 bg-[#0B1120]/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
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
              <span className="hidden text-slate-500 sm:inline">CyberVerse</span>
              <span aria-hidden="true" className="hidden text-slate-600 sm:inline">
                /
              </span>
              <h1 className="truncate font-display text-base font-semibold text-slate-100 sm:text-lg">
                {t.sectionTitles[activeSection]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerAlerts}
            {renderLanguageToggle('topbar')}
            <button
              type="button"
              onClick={onQuickExportPdf}
              className="inline-flex items-center gap-2 rounded-md bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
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

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {isGuest && (
            <div className="mb-5 flex flex-col gap-3 rounded-lg border border-amber-700/50 bg-amber-950/25 px-4 py-2.5 text-xs text-amber-200 sm:flex-row sm:items-center sm:justify-between">
              <span className="min-w-0 flex-1 leading-relaxed">
                <strong>{authCopy.guestBadge}:</strong> {authCopy.modalGuestDesc}
              </span>
              <button
                type="button"
                onClick={onOpenLogin}
                className="self-start rounded-md bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300 whitespace-nowrap shrink-0 sm:self-auto"
              >
                {lang === 'km' ? 'ចូលប្រើ' : 'Sign In'}
              </button>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
