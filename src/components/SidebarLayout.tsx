import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  Contrast,
  FileDown,
  Globe,
  Laptop,
  LayoutGrid,
  Lock,
  LogOut,
  Menu,
  Moon,
  Network,
  Package,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { getCyberVerseCopy } from '../lib/cyberverseCopy';
import { getTranslations } from '../lib/i18n';
import type { Language, NavSection, UserSession } from '../lib/types';
import { CyberVerseLogo } from './CyberVerseLogo';
import { InstallAppButton, OfflineBanner } from './InstallAppButton';
import { LogoStudioModal } from './LogoStudioModal';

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

const SOC_SUB_SECTIONS = new Set<NavSection>([
  'overview',
  'threats',
  'vulnerabilities',
  'network',
  'tls',
  'sqli',
  'toolkit',
  'alerts',
  'reports',
]);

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
  contrastPreset = 'space',
  onChangeContrastPreset,
  headerAlerts,
  children,
}: SidebarLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [guestBannerDismissed, setGuestBannerDismissed] = useState(false);
  const [logoStudioOpen, setLogoStudioOpen] = useState(false);
  const modeMenuRef = useRef<HTMLDivElement | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!modeMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (modeMenuRef.current && !modeMenuRef.current.contains(e.target as Node)) {
        setModeMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModeMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [modeMenuOpen]);

  const t = getTranslations(lang);
  const authCopy = getCyberVerseCopy(lang).auth;
  const isGuest = session.mode === 'guest';
  const isInsideSocSuite = activeSection === 'hub' || SOC_SUB_SECTIONS.has(activeSection);
  const isInsideSocSubModule = SOC_SUB_SECTIONS.has(activeSection);
  const totalSocBadge = openIncidentCount + openVulnCount;
  void activeRuleCount;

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

  const renderLanguageToggle = (idSuffix: string) => (
    <div
      role="group"
      aria-label={t.switchLanguageAria}
      className="lg-glass-input inline-flex items-center rounded-xl p-0.5 shrink-0"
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
    swatch: string;
  }> = [
    { id: 'space', label: 'Liquid Dark', labelKm: 'កញ្ចក់ងងឹត', hint: 'Translucent sapphire glass', swatch: '#0B1428' },
    { id: 'light', label: 'Liquid Light', labelKm: 'កញ្ចក់ភ្លឺ', hint: 'Airy frosted daylight glass', swatch: '#EEF4FC' },
    { id: 'contrast', label: 'Obsidian', labelKm: 'ច្បាស់ខ្លាំង', hint: 'Deep OLED high contrast', swatch: '#020617' },
    { id: 'slate', label: 'Slate Mist', labelKm: 'ស្រាលភ្នែក', hint: 'Soft low-glare frost', swatch: '#192640' },
    { id: 'amber', label: 'Night Shift', labelKm: 'យប់កក់ក្ដៅ', hint: 'Warm low-blue glass', swatch: '#1E1610' },
  ];

  const activeContrastOpt = contrastOptions.find((o) => o.id === contrastPreset) ?? contrastOptions[0];
  const HeaderModeIcon = contrastPreset === 'light' ? Sun : contrastPreset === 'amber' ? Moon : Contrast;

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
            <CyberVerseLogo size={collapsed ? 30 : 28} showWordmark={!collapsed} />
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
          className={collapsed ? 'space-y-2.5 px-2 py-4' : 'space-y-6 px-3 py-5'}
        >
          {/* Exclusive Flagship Anti-AI Defense — Always at the very top */}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => handleNavigate('aegis')}
              title={
                lang === 'km'
                  ? 'AEGIS ZERO — ការពារប្រព័ន្ធរបស់អ្នកពីអា AI ចង្រៃដែលដើរ hack របស់គេ'
                  : 'AEGIS ZERO — Anti-AI Attack Defense'
              }
              aria-label={collapsed ? 'AEGIS ZERO' : undefined}
              aria-current={activeSection === 'aegis' ? 'page' : undefined}
              className={`group relative flex w-full overflow-hidden rounded-2xl border text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                collapsed ? 'items-center justify-center p-2.5' : 'flex-col gap-1 px-3 py-3'
              } ${
                activeSection === 'aegis'
                  ? 'border-emerald-400/55 bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.28),transparent_70%),rgba(6,24,28,0.92)] shadow-[0_0_24px_-8px_rgba(16,185,129,0.65)]'
                  : 'border-emerald-500/30 bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.14),transparent_72%),rgba(9,18,29,0.85)] hover:border-emerald-400/50 hover:shadow-[0_0_20px_-10px_rgba(16,185,129,0.5)]'
              }`}
            >
              {collapsed ? (
                <Sparkles className="h-4.5 w-4.5 shrink-0 text-emerald-300" />
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-mono text-xs font-bold tracking-[0.16em] text-emerald-300">
                      <Sparkles className="h-4 w-4 shrink-0 text-emerald-300" />
                      AEGIS ZERO
                    </span>
                    <span className="rounded border border-emerald-400/35 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-emerald-200">
                      TOP
                    </span>
                  </div>
                  <p className="line-clamp-2 text-[11px] leading-snug text-slate-300 group-hover:text-slate-100">
                    {lang === 'km'
                      ? 'ការពារប្រព័ន្ធរបស់អ្នកពីអា AI ចង្រៃដែលដើរ hack របស់គេ'
                      : 'Anti-AI Autonomous Attack Defense'}
                  </p>
                </>
              )}
            </button>
          </div>

          {/* Core Device Protection */}
          <div className="space-y-1">
            {!collapsed && (
              <p className="px-3 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                {t.navGroups.endpoint}
              </p>
            )}
            <button
              type="button"
              onClick={() => handleNavigate('endpoint')}
              title={t.navItems.endpoint}
              aria-label={collapsed ? t.navItems.endpoint : undefined}
              aria-current={activeSection === 'endpoint' ? 'page' : undefined}
              className={`relative flex w-full items-center rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                collapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
              } ${
                activeSection === 'endpoint'
                  ? 'bg-sky-500/15 text-slate-50 ring-1 ring-inset ring-sky-500/30'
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
              {!collapsed && activeEndpointThreats > 0 && (
                <span className="ml-2 font-mono text-xs tabular-nums text-amber-400 shrink-0">
                  {activeEndpointThreats}
                </span>
              )}
              {collapsed && activeEndpointThreats > 0 && (
                <span className="absolute right-1 top-1 font-mono text-[9px] font-semibold text-amber-400">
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
              className={`relative flex w-full items-center rounded-xl text-sm font-medium transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                collapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
              } ${
                activeSection === 'mobile'
                  ? 'bg-sky-500/20 text-slate-50 ring-1 ring-inset ring-sky-400/40 shadow-sm'
                  : 'text-slate-300 hover:bg-white/5 hover:text-slate-100'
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
              {!collapsed && activeMobileFindings > 0 && (
                <span className="ml-2 font-mono text-xs tabular-nums text-amber-400 shrink-0">
                  {activeMobileFindings}
                </span>
              )}
              {collapsed && activeMobileFindings > 0 && (
                <span className="absolute right-1 top-1 font-mono text-[9px] font-semibold text-amber-400">
                  {activeMobileFindings}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('itspro')}
              title={t.navItems.itspro}
              aria-label={collapsed ? t.navItems.itspro : undefined}
              aria-current={activeSection === 'itspro' ? 'page' : undefined}
              className={`relative flex w-full items-center rounded-xl text-sm font-medium transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                collapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
              } ${
                activeSection === 'itspro'
                  ? 'bg-sky-500/20 text-slate-50 ring-1 ring-inset ring-sky-400/40 shadow-sm'
                  : 'text-slate-300 hover:bg-white/5 hover:text-slate-100'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5 truncate">
                <Wrench
                  className={`h-4 w-4 shrink-0 ${
                    activeSection === 'itspro' ? 'text-sky-400' : 'text-slate-400'
                  }`}
                />
                {!collapsed && <span className="truncate">{t.navItems.itspro}</span>}
              </span>
              {!collapsed && (
                <span className="ml-2 font-mono text-xs tabular-nums text-sky-400 shrink-0">
                  43
                </span>
              )}
            </button>
          </div>

          {/* Clean Single-Entry SOC Defense Tools Hub Box */}
          <div className="space-y-1 border-t border-slate-800/70 pt-4">
            {!collapsed && (
              <p className="px-3 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                {t.navGroups.socSuite}
              </p>
            )}
            <button
              type="button"
              onClick={() => handleNavigate('hub')}
              title={t.navItems.hub}
              aria-label={collapsed ? t.navItems.hub : undefined}
              aria-current={isInsideSocSuite ? 'page' : undefined}
              className={`relative flex w-full items-center rounded-xl border text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                collapsed ? 'justify-center p-2.5' : 'flex-col items-stretch gap-2 p-3'
              } ${
                isInsideSocSuite
                  ? 'border-sky-500/40 bg-sky-500/10 text-slate-50'
                  : 'border-slate-800 bg-[#0B1120] text-slate-200 hover:border-slate-700 hover:bg-slate-900'
              }`}
            >
              {collapsed ? (
                <LayoutGrid className={`h-4 w-4 ${isInsideSocSuite ? 'text-sky-400' : 'text-slate-400'}`} />
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      <LayoutGrid className="h-4 w-4 text-sky-400 shrink-0" />
                      <span>{t.navItems.hub}</span>
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">9</span>
                  </div>
                  <p className="text-[11px] leading-snug text-slate-400">
                    {lang === 'km'
                      ? 'បណ្តុំឧបករណ៍វិភាគ, ផែនទី 3D, TLS, SQLi & PDF'
                      : 'Overview, Threats, 3D Map, TLS, SQLi & Reports'}
                  </p>
                  {totalSocBadge > 0 && (
                    <span className="font-mono text-[10px] text-amber-400">
                      {openIncidentCount} {lang === 'km' ? 'ឧប្បត្តិហេតុ' : 'incidents'} · {openVulnCount}{' '}
                      {lang === 'km' ? 'ចំណុចខ្សោយ' : 'findings'}
                    </span>
                  )}
                </>
              )}
            </button>
          </div>

          {/* Owner / Admin Console (strictly hidden for guests, local users, and non-admins) */}
          {isAppAdmin && session.mode === 'user' && session.authProvider === 'firebase-google' && (
            <div className="space-y-1 border-t border-slate-800/70 pt-4">
              {!collapsed && (
                <p className="px-3 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-emerald-500/80">
                  {lang === 'km' ? 'ម្ចាស់កម្មវិធី' : 'Administration'}
                </p>
              )}
              <button
                type="button"
                onClick={() => handleNavigate('admin')}
                title={t.navItems.admin}
                aria-label={collapsed ? t.navItems.admin : undefined}
                aria-current={activeSection === 'admin' ? 'page' : undefined}
                className={`relative flex w-full items-center rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                  collapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
                } ${
                  activeSection === 'admin'
                    ? 'bg-emerald-500/15 text-emerald-100 ring-1 ring-inset ring-emerald-500/35'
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

      {/* Bottom Sidebar Area — Display Mode Switcher intentionally removed per user request (lives in top header only) */}
      {collapsed ? (
        <div className="flex flex-col items-center gap-2.5 border-t border-slate-800/80 px-2 py-4">
          <InstallAppButton lang={lang} compact onOpenPackager={() => handleNavigate('packager')} />
          <button
            type="button"
            onClick={() => handleNavigate('packager')}
            title={t.navItems.packager}
            aria-label={t.navItems.packager}
            className="lg-glass-button inline-flex h-9 w-9 items-center justify-center rounded-xl text-sky-300 hover:text-sky-200"
          >
            <Package className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setLogoStudioOpen(true)}
            title={lang === 'km' ? 'ប្តូរឡូហ្គោ (១២ ម៉ូដ)' : 'Choose Logo (12)'}
            aria-label={lang === 'km' ? 'ប្តូរឡូហ្គោ (១២ ម៉ូដ)' : 'Choose Logo (12)'}
            className="lg-glass-button inline-flex h-9 w-9 items-center justify-center rounded-xl text-emerald-300 hover:text-emerald-200"
          >
            <Palette className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleNavigate('settings')}
            title={t.navItems.settings}
            aria-label={t.navItems.settings}
            aria-current={activeSection === 'settings' ? 'page' : undefined}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
              activeSection === 'settings'
                ? 'bg-sky-500/20 text-sky-300 ring-1 ring-inset ring-sky-400/40'
                : 'lg-glass-button text-slate-300 hover:text-sky-300'
            }`}
          >
            <Settings className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleNavigate('settings')}
            title={`${session.name} (${isGuest ? authCopy.guestBadge : session.role})`}
            aria-label={session.name}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-800/80 font-display text-xs font-semibold text-slate-200 hover:border-sky-400/50"
          >
            {initials}
          </button>
          {isGuest ? (
            <button
              type="button"
              onClick={onOpenLogin}
              title={lang === 'km' ? 'ចូលប្រើ' : 'Sign In'}
              aria-label={lang === 'km' ? 'ចូលប្រើ' : 'Sign In'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500 text-slate-950 transition-colors hover:bg-sky-400"
            >
              <UserCheck className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignOut}
              title={authCopy.signOut}
              aria-label={authCopy.signOut}
              className="lg-glass-button inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-300 hover:text-red-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3 border-t border-slate-800/80 px-4 py-4">
          <InstallAppButton lang={lang} onOpenPackager={() => handleNavigate('packager')} />
          <button
            type="button"
            onClick={() => handleNavigate('packager')}
            aria-current={activeSection === 'packager' ? 'page' : undefined}
            className={`flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              activeSection === 'packager'
                ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                : 'border-slate-700/80 bg-slate-900/60 text-slate-200 hover:border-sky-400/45 hover:text-sky-200'
            }`}
          >
            <Package className="h-3.5 w-3.5 shrink-0 text-sky-400" />
            <span>{lang === 'km' ? 'បង្កើត .exe / .rpm / .dmg' : 'Desktop Packager'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setLogoStudioOpen(true);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-200 transition-colors hover:border-emerald-400/55 hover:bg-emerald-500/20"
          >
            <Palette className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
            <span>{lang === 'km' ? 'ប្តូរឡូហ្គោ (១២ ម៉ូដ)' : 'Choose Logo (12 Designs)'}</span>
          </button>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-400">{t.langLabel}</span>
            {renderLanguageToggle(suffix)}
          </div>

          <button
            type="button"
            onClick={() => handleNavigate('settings')}
            aria-current={activeSection === 'settings' ? 'page' : undefined}
            className={`flex w-full items-center gap-3 rounded-xl p-2 text-left transition-all ${
              activeSection === 'settings'
                ? 'bg-sky-500/18 ring-1 ring-inset ring-sky-400/40'
                : 'hover:bg-white/5'
            }`}
          >
            <div
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-800/80 font-display text-xs font-semibold text-slate-200"
            >
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-200">{session.name}</p>
              <p className="truncate text-[11px] text-slate-400">
                {isGuest ? authCopy.guestBadge : session.role} · {t.navItems.settings}
              </p>
            </div>
            <Settings className="h-4 w-4 shrink-0 text-slate-400" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenLanding}
              className="lg-glass-button flex-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
            >
              {authCopy.globalHub}
            </button>
            {isGuest ? (
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-sky-500 px-2.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
              >
                <UserCheck className="h-3.5 w-3.5 shrink-0" />
                <span>{lang === 'km' ? 'ចូលប្រើ' : 'Sign In'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignOut}
                className="lg-glass-button inline-flex flex-1 items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-red-300 whitespace-nowrap"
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
      id: 'aegis',
      label: 'AEGIS',
      icon: Sparkles,
      active: activeSection === 'aegis',
      onClick: () => handleNavigate('aegis'),
    },
    {
      id: 'endpoint',
      label: lang === 'km' ? 'កុំព្យូទ័រ' : 'PC Shield',
      icon: Laptop,
      active: activeSection === 'endpoint',
      badge: activeEndpointThreats > 0 ? activeEndpointThreats : undefined,
      onClick: () => handleNavigate('endpoint'),
    },
    {
      id: 'mobile',
      label: lang === 'km' ? 'ទូរស័ព្ទ' : 'Mobile',
      icon: Smartphone,
      active: activeSection === 'mobile',
      badge: activeMobileFindings > 0 ? activeMobileFindings : undefined,
      onClick: () => handleNavigate('mobile'),
    },
    {
      id: 'hub',
      label: lang === 'km' ? 'SOC Hub' : 'SOC Hub',
      icon: Network,
      active: isInsideSocSuite,
      onClick: () => handleNavigate('hub'),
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
    <div className="cv-canvas flex min-h-screen overflow-x-clip text-slate-100">
      {/* Floating macOS Tahoe Liquid Glass Sidebar */}
      <aside
        className={`hidden shrink-0 p-3 pr-0 transition-[width] duration-200 lg:block ${
          sidebarCollapsed ? 'w-[84px]' : 'w-[272px]'
        }`}
      >
        <div className="cv-sidebar sticky top-3 h-[calc(100vh-1.5rem)] overflow-y-auto rounded-[24px] border">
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
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="cv-sidebar relative z-10 m-2 w-72 max-w-[85vw] overflow-y-auto rounded-[24px] border">
            {renderSidebarNav('mobile-drawer', false)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-30 px-2.5 pt-2.5 sm:px-5 sm:pt-3 lg:px-6">
          <header className="cv-header flex h-14 items-center justify-between gap-2 rounded-[20px] border px-2.5 sm:gap-3 sm:px-5 lg:h-[60px]">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t.header.openMenu}
              className="lg-glass-button inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-300 hover:text-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            {isInsideSocSubModule && (
              <button
                type="button"
                onClick={() => handleNavigate('hub')}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-800 bg-[#111827] px-2.5 py-1 text-xs font-medium text-sky-400 transition-colors hover:border-sky-500/40 hover:bg-slate-800 whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{lang === 'km' ? 'ត្រឡប់ Hub' : 'SOC Hub'}</span>
              </button>
            )}
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden items-center gap-1.5 text-slate-500 sm:inline-flex">
                <CyberVerseLogo size={18} />
                <span>CyberVerse</span>
              </span>
              <span aria-hidden="true" className="hidden text-slate-600 sm:inline">
                /
              </span>
              <h1 className="truncate font-display text-sm font-semibold text-slate-100 sm:text-base lg:text-lg">
                {t.sectionTitles[activeSection]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 sm:gap-2">
            {onOpenSearch && (
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label={lang === 'km' ? 'ស្វែងរករហ័ស (Ctrl+K)' : 'Quick Search (Ctrl+K)'}
                title={lang === 'km' ? 'ស្វែងរករហ័ស (Ctrl+K)' : 'Quick Search (Ctrl+K)'}
                className="lg-glass-button hidden h-9 items-center gap-2 rounded-xl px-2.5 text-xs text-slate-300 transition-colors hover:text-slate-100 whitespace-nowrap shrink-0 sm:inline-flex"
              >
                <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="hidden md:inline">{lang === 'km' ? 'ស្វែងរក...' : 'Search...'}</span>
                <kbd className="hidden rounded-md border border-slate-700/70 bg-slate-900/60 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 lg:inline">
                  Ctrl K
                </kbd>
              </button>
            )}
            {headerAlerts}

            {/* Top-Header-Only 5-Mode Display Mode Popover */}
            {onChangeContrastPreset && (
              <div className="relative shrink-0" ref={modeMenuRef}>
                <button
                  type="button"
                  onClick={() => setModeMenuOpen((prev) => !prev)}
                  aria-haspopup="menu"
                  aria-expanded={modeMenuOpen}
                  aria-label={lang === 'km' ? 'ជ្រើសរើសទម្រង់ពន្លឺអេក្រង់' : 'Display mode menu'}
                  title={lang === 'km' ? 'ទម្រង់អេក្រង់' : 'Display Mode'}
                  className="lg-glass-button inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-slate-200 transition-colors hover:text-sky-400 whitespace-nowrap"
                >
                  <HeaderModeIcon className="h-4 w-4 shrink-0" />
                  <span className="hidden md:inline">
                    {lang === 'km' ? activeContrastOpt.labelKm : activeContrastOpt.label}
                  </span>
                </button>

                {modeMenuOpen && (
                  <div
                    role="menu"
                    aria-label={lang === 'km' ? 'ទម្រង់ពន្លឺអេក្រង់' : 'Display modes'}
                    className="lg-glass absolute right-0 top-11 z-50 w-52 rounded-2xl p-1.5 shadow-2xl"
                  >
                    <p className="px-2.5 py-1 text-[11px] font-medium text-slate-400">
                      {lang === 'km' ? 'ទម្រង់អេក្រង់' : 'Display Mode'}
                    </p>
                    {contrastOptions.map((opt) => {
                      const active = opt.id === contrastPreset;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={active}
                          onClick={() => {
                            onChangeContrastPreset(opt.id);
                            setModeMenuOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                            active
                              ? 'bg-sky-500/15 text-sky-300'
                              : 'text-slate-200 hover:bg-slate-800/80'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-slate-500/60 shrink-0"
                              style={{ backgroundColor: opt.swatch }}
                              aria-hidden="true"
                            />
                            <span>
                              <span className="block font-medium">
                                {lang === 'km' ? opt.labelKm : opt.label}
                              </span>
                              <span className="block text-[10px] text-slate-400">{opt.hint}</span>
                            </span>
                          </span>
                          {active && <Check className="h-3.5 w-3.5 text-sky-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="hidden sm:block">{renderLanguageToggle('topbar')}</div>
            <button
              type="button"
              onClick={onQuickExportPdf}
              aria-label={t.header.exportPdf}
              title={t.header.exportPdf}
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-sky-500 px-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 sm:px-3.5"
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
        </div>

        <main className="mx-auto w-full max-w-[1520px] flex-1 px-3.5 pb-[max(6rem,calc(4.75rem+env(safe-area-inset-bottom)))] pt-4 sm:px-6 sm:pt-5 lg:px-6 lg:py-6">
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

      {/* Floating Mobile Liquid Glass Dock */}
      <nav
        aria-label={lang === 'km' ? 'ការរុករកចល័ត' : 'Mobile quick navigation'}
        className="cv-sidebar fixed inset-x-3 bottom-[max(0.625rem,env(safe-area-inset-bottom))] z-40 grid h-14 grid-cols-5 rounded-[22px] border lg:hidden"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const activeClass =
            tab.id === 'aegis' && tab.active
              ? 'text-emerald-300'
              : tab.active
                ? 'text-sky-400'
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
      <LogoStudioModal open={logoStudioOpen} onClose={() => setLogoStudioOpen(false)} lang={lang} />
    </div>
  );
}
