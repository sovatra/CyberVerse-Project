import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  Bell,
  Code2,
  CornerDownLeft,
  FileText,
  KeyRound,
  Laptop,
  LayoutDashboard,
  Lock,
  Network,
  Package,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { getTranslations } from '../lib/i18n';
import { ITS_REPAIR_ACTIONS } from '../lib/itsProData';
import type {
  EndpointFileFinding,
  Language,
  NavSection,
  NetworkNode,
  ThreatEvent,
} from '../lib/types';

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  isAppAdmin?: boolean;
  threats: ThreatEvent[];
  endpointFindings: EndpointFileFinding[];
  nodes: NetworkNode[];
  onNavigateSection: (section: NavSection) => void;
  onInspectThreat: (threatId: string) => void;
}

interface SearchItem {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  keywords: string;
  icon: 'nav' | 'threat' | 'file' | 'node';
  navIcon?: NavSection;
  onSelect: () => void;
}

export function CommandPaletteModal({
  open,
  onClose,
  lang,
  isAppAdmin = false,
  threats,
  endpointFindings,
  nodes,
  onNavigateSection,
  onInspectThreat,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const t = getTranslations(lang);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(0);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.setTimeout(() => inputRef.current?.focus(), 10);
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const items = useMemo<SearchItem[]>(() => {
    const tools: Array<{ id: NavSection; label: string; desc: string }> = [
      {
        id: 'aegis',
        label: lang === 'km' ? 'AEGIS ZERO — ការពារពីអា AI ចង្រៃ' : 'AEGIS ZERO — Anti-AI Attack Defense',
        desc: 'Live website/API scanner, ARTEX/AI bot log detector, prompt-injection guard, hardening rules',
      },
      { id: 'endpoint', label: t.navItems.endpoint, desc: 'Windows, macOS, Linux, SHA-256 inspector' },
      { id: 'mobile', label: t.navItems.mobile, desc: 'iOS, Android, HarmonyOS repair, APK/QR/SMS scanner, ADB' },
      { id: 'itspro', label: t.navItems.itspro, desc: '43 Quick Repairs, BSOD, Anti-Hack, Subnet/RJ45, CCTV RTSP/PoE/HDD' },
      { id: 'overview', label: t.navItems.overview, desc: 'SOC KPIs, posture score, and active alerts' },
      { id: 'threats', label: t.navItems.threats, desc: 'Real-time threat feed, timelines & playbooks' },
      { id: 'vulnerabilities', label: t.navItems.vulnerabilities, desc: 'Automated posture & header scanning' },
      { id: 'network', label: t.navItems.network, desc: '3D Earth, World Map, Geo-IP & port auditor' },
      { id: 'tls', label: t.navItems.tls, desc: 'Live domain diagnostics, SSL/TLS, headers & DNS' },
      { id: 'sqli', label: t.navItems.sqli, desc: 'SQL injection payload & query analyzer' },
      { id: 'toolkit', label: t.navItems.toolkit, desc: 'Password hygiene, email headers & Wi-Fi audit' },
      { id: 'alerts', label: t.navItems.alerts, desc: 'Custom alert routing & escalation rules' },
      { id: 'reports', label: t.navItems.reports, desc: 'Executive PDF exports & team notes' },
      { id: 'packager', label: t.navItems.packager, desc: 'Electron builder config for Windows .exe, Fedora .rpm/AppImage & macOS .dmg' },
    ];
    if (isAppAdmin) {
      tools.push({
        id: 'admin',
        label: t.navItems.admin,
        desc: 'Owner feature controls, moderation, and audit log',
      });
    }

    const list: SearchItem[] = tools.map((tool) => ({
      id: `nav-${tool.id}`,
      group: lang === 'km' ? 'ឧបករណ៍' : 'Tools',
      title: tool.label,
      subtitle: tool.desc,
      keywords: `${tool.id} ${tool.label} ${tool.desc}`,
      icon: 'nav',
      navIcon: tool.id,
      onSelect: () => {
        onNavigateSection(tool.id);
        onClose();
      },
    }));

    for (const threat of threats.slice(0, 20)) {
      list.push({
        id: `inc-${threat.id}`,
        group: lang === 'km' ? 'ឧប្បត្តិហេតុ' : 'Incidents',
        title: `${threat.id} · ${threat.title}`,
        subtitle: `${threat.sourceIp} → ${threat.targetAsset} · ${threat.severity.toUpperCase()}`,
        keywords: `${threat.id} ${threat.title} ${threat.sourceIp} ${threat.targetAsset} ${threat.category}`,
        icon: 'threat',
        onSelect: () => {
          onInspectThreat(threat.id);
          onClose();
        },
      });
    }

    for (const finding of endpointFindings.slice(0, 15)) {
      list.push({
        id: `file-${finding.id}`,
        group: lang === 'km' ? 'ឯកសារ & Hash' : 'Endpoint Files & Hashes',
        title: finding.fileName,
        subtitle: `${finding.riskLevel.toUpperCase()} · ${finding.sha256.slice(0, 20)}...`,
        keywords: `${finding.fileName} ${finding.filePath} ${finding.sha256} ${finding.threatType}`,
        icon: 'file',
        onSelect: () => {
          onNavigateSection('endpoint');
          onClose();
        },
      });
    }

    for (const node of nodes) {
      list.push({
        id: `node-${node.id}`,
        group: lang === 'km' ? 'បណ្តាញ & IP' : 'Network Assets',
        title: node.hostname,
        subtitle: `${node.ip} · ${node.zone} · ${node.openPorts.length} ports`,
        keywords: `${node.hostname} ${node.ip} ${node.zone} ${node.role}`,
        icon: 'node',
        onSelect: () => {
          onNavigateSection('network');
          onClose();
        },
      });
    }

    for (const repair of ITS_REPAIR_ACTIONS) {
      list.push({
        id: `its-${repair.id}`,
        group: lang === 'km' ? 'ជួសជុលប្រព័ន្ធ' : 'System Repairs',
        title: `#${repair.num} · ${lang === 'km' ? repair.titleKm : repair.titleEn}`,
        subtitle: `${repair.permission} · ${repair.category} · ${repair.summaryEn.slice(0, 56)}`,
        keywords: `itspro repair ${repair.num} ${repair.titleEn} ${repair.titleKm} ${repair.keywords} ${repair.permission}`,
        icon: 'nav',
        navIcon: 'itspro',
        onSelect: () => {
          onNavigateSection('itspro');
          onClose();
        },
      });
    }

    return list;
  }, [endpointFindings, isAppAdmin, lang, nodes, onClose, onInspectThreat, onNavigateSection, t, threats]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 12);
    return items.filter((item) => item.keywords.toLowerCase().includes(q)).slice(0, 16);
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].onSelect();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, filtered, onClose, open]);

  if (!open || typeof document === 'undefined') return null;

  const renderIcon = (item: SearchItem) => {
    if (item.icon === 'threat') return <Activity className="h-4 w-4 text-red-400" />;
    if (item.icon === 'file') return <ShieldAlert className="h-4 w-4 text-amber-400" />;
    if (item.icon === 'node') return <Server className="h-4 w-4 text-sky-400" />;
    switch (item.navIcon) {
      case 'aegis':
        return <Sparkles className="h-4 w-4 text-emerald-300" />;
      case 'endpoint':
        return <Laptop className="h-4 w-4 text-sky-400" />;
      case 'mobile':
        return <Smartphone className="h-4 w-4 text-sky-400" />;
      case 'itspro':
        return <Wrench className="h-4 w-4 text-sky-400" />;
      case 'overview':
        return <LayoutDashboard className="h-4 w-4 text-sky-400" />;
      case 'threats':
        return <Activity className="h-4 w-4 text-sky-400" />;
      case 'vulnerabilities':
        return <ShieldAlert className="h-4 w-4 text-sky-400" />;
      case 'network':
        return <Network className="h-4 w-4 text-sky-400" />;
      case 'tls':
        return <Lock className="h-4 w-4 text-sky-400" />;
      case 'sqli':
        return <Code2 className="h-4 w-4 text-sky-400" />;
      case 'toolkit':
        return <KeyRound className="h-4 w-4 text-sky-400" />;
      case 'alerts':
        return <Bell className="h-4 w-4 text-sky-400" />;
      case 'reports':
        return <FileText className="h-4 w-4 text-sky-400" />;
      case 'packager':
        return <Package className="h-4 w-4 text-emerald-300" />;
      case 'admin':
        return <ShieldCheck className="h-4 w-4 text-emerald-400" />;
      default:
        return <Search className="h-4 w-4 text-sky-400" />;
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-start justify-center bg-slate-950/75 px-4 pt-[12vh] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'km' ? 'ស្វែងរករហ័ស CyberVerse' : 'Quick Search'}
    >
      <div className="fixed inset-0" onClick={onClose} />

      <div className="lg-glass relative z-10 w-full max-w-xl overflow-hidden rounded-[24px] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-slate-800 px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-sky-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'km'
                ? 'ស្វែងរកឧបករណ៍, INC-8492, IP ឬ SHA-256 hash...'
                : 'Jump to tool, incident ID, IP address, or SHA-256 hash...'
            }
            className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="max-h-[64vh] overflow-y-auto p-2" role="listbox">
          {filtered.length === 0 ? (
            <li className="px-4 py-8 text-center text-xs text-slate-400">
              {lang === 'km'
                ? 'មិនមានលទ្ធផលត្រូវគ្នាទេ។'
                : 'No matching tools, incidents, IPs, or hashes found.'}
            </li>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <li key={item.id} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={item.onSelect}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                      active ? 'bg-slate-800 text-slate-50' : 'text-slate-300 hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-700/80 bg-[#0B1120]">
                        {renderIcon(item)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{item.title}</span>
                        <span className="block truncate font-mono text-[11px] text-slate-400">
                          {item.subtitle}
                        </span>
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-slate-500">
                      <span>{item.group}</span>
                      {active && <CornerDownLeft className="h-3.5 w-3.5 text-sky-400" />}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-slate-800 bg-[#0B1120] px-4 py-2 text-[11px] text-slate-500">
          <span>↑↓ Navigate · Enter Open · Esc Close</span>
          <span className="font-mono">Ctrl / ⌘ + K</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
