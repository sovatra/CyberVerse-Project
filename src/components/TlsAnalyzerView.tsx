import React, { useMemo, useState } from 'react';
import { Check, Copy, FileCode2, Globe, Lock, Play, RotateCcw, Server } from 'lucide-react';
import type { SavedDomainScan } from '../lib/cloudSync';
import type { LiveDomainDiagnosticResult } from '../lib/domainDiagnostics';
import { auditTlsProfile, parseTlsConfigSnippet } from '../lib/tlsAnalyzer';
import type { Language, NetworkNode, TlsAuditResult } from '../lib/types';
import { LiveDomainDiagnosticsPanel } from './LiveDomainDiagnosticsPanel';
import { SeverityText } from './SeverityText';
import { WorkspaceSectionHeader, type WorkspaceTabItem } from './WorkspaceSectionHeader';

type TlsTab = 'live' | 'inventory' | 'custom';

interface TlsAnalyzerViewProps {
  nodes: NetworkNode[];
  lang?: Language;
  scanHistory?: SavedDomainScan[];
  isCloudSynced?: boolean;
  onSaveScanResult?: (result: LiveDomainDiagnosticResult) => void;
}

const SAMPLE_NGINX_TLS = `ssl_protocols TLSv1.0 TLSv1.1 TLSv1.2;
ssl_ciphers 'ECDHE-RSA-AES128-GCM-SHA256:RC4-SHA:AES128-CBC-SHA';
# key: RSA-2048
# expires_in_days: 12
ssl_stapling off;`;

export function TlsAnalyzerView({
  nodes,
  lang = 'en',
  scanHistory = [],
  isCloudSynced = false,
  onSaveScanResult = () => {},
}: TlsAnalyzerViewProps) {
  const km = lang === 'km';
  const tlsNodes = useMemo(() => nodes.filter((n) => n.tlsProfile), [nodes]);
  const [activeTab, setActiveTab] = useState<TlsTab>('live');
  const [selectedHost, setSelectedHost] = useState(
    tlsNodes[1]?.hostname ?? tlsNodes[0]?.hostname ?? ''
  );
  const [customHost, setCustomHost] = useState('legacy-gateway.corp.internal');
  const [customConfig, setCustomConfig] = useState(SAMPLE_NGINX_TLS);
  const [customPem, setCustomPem] = useState('');
  const [customResult, setCustomResult] = useState<TlsAuditResult | null>(null);
  const [copiedConfig, setCopiedConfig] = useState(false);

  const selectedNode = tlsNodes.find((n) => n.hostname === selectedHost) ?? tlsNodes[0];
  const activeAudit: TlsAuditResult | null = useMemo(() => {
    if (customResult) return customResult;
    if (!selectedNode?.tlsProfile) return null;
    return auditTlsProfile(selectedNode.tlsProfile);
  }, [customResult, selectedNode]);

  const strongHostCount = useMemo(
    () =>
      tlsNodes.filter((n) => {
        const grade = auditTlsProfile(n.tlsProfile!).grade;
        return grade === 'A+' || grade === 'A';
      }).length,
    [tlsNodes]
  );

  const expiringSoonCount = useMemo(
    () => tlsNodes.filter((n) => (n.tlsProfile?.expiresInDays ?? 999) <= 30).length,
    [tlsNodes]
  );

  const handleSelectHost = (hostname: string) => {
    setSelectedHost(hostname);
    setCustomResult(null);
  };

  const handleRunCustomTlsAudit = (e: React.FormEvent) => {
    e.preventDefault();
    const profile = parseTlsConfigSnippet(customHost, customConfig);
    setCustomResult(auditTlsProfile(profile, customPem));
  };

  const handleCopyHardened = async () => {
    if (!activeAudit) return;
    try {
      await navigator.clipboard.writeText(activeAudit.hardenedNginxSnippet);
      setCopiedConfig(true);
      window.setTimeout(() => setCopiedConfig(false), 1800);
    } catch {
      setCopiedConfig(false);
    }
  };

  const gradeColor = (grade: TlsAuditResult['grade']) => {
    if (grade === 'A+' || grade === 'A') return 'text-emerald-400';
    if (grade === 'B') return 'text-sky-400';
    if (grade === 'C') return 'text-amber-400';
    return 'text-red-400';
  };

  const tabs: WorkspaceTabItem<TlsTab>[] = [
    {
      id: 'live',
      label: km ? 'ពិនិត្យ Domain & DNS ផ្ទាល់' : 'Live Domain & DNS Probe',
      icon: Globe,
      count: scanHistory.length,
    },
    {
      id: 'inventory',
      label: km ? 'បញ្ជីវិញ្ញាបនបត្រ TLS' : 'Certificate Inventory',
      icon: Server,
      count: tlsNodes.length,
    },
    {
      id: 'custom',
      label: km ? 'វិភាគ Nginx & X.509 PEM' : 'Custom Nginx & PEM Audit',
      icon: FileCode2,
    },
  ];

  return (
    <div className="space-y-6">
      <WorkspaceSectionHeader
        kicker={km ? '០៣ · គ្រីបតូក្រាហ្វី & DNS' : '03 · CRYPTOGRAPHY & DNS'}
        title={km ? 'មជ្ឈមណ្ឌលវិភាគ SSL/TLS, Headers & DNS' : 'SSL / TLS, HTTP Headers & DNS Diagnostics'}
        subtitle={
          km
            ? 'ស្កេនវិញ្ញាបនបត្រ HTTPS ពិតប្រាកដ កំណត់ត្រា SPF/DMARC/CAA តាមដានសុពលភាព និងបង្កើត Nginx TLS 1.3 Configuration រឹងមាំ។'
            : 'Inspect live HTTPS certificates, cipher suites, security headers, and SPF/DMARC/CAA DNS posture alongside offline Nginx & X.509 PEM hardening.'
        }
        icon={Lock}
        stats={[
          {
            label: km ? 'ម៉ាស៊ីនតាមដាន' : 'monitored hosts',
            value: tlsNodes.length,
            tone: 'cyan',
          },
          {
            label: km ? 'កម្រិត A / A+' : 'A / A+ grade',
            value: strongHostCount,
            tone: 'emerald',
          },
          {
            label: km ? 'ជិតផុតកំណត់ (<=30d)' : 'expiring <=30d',
            value: expiringSoonCount,
            tone: expiringSoonCount > 0 ? 'amber' : 'emerald',
          },
          {
            label: km ? 'ប្រវត្តិស្កេន' : 'domain scans',
            value: scanHistory.length,
            tone: 'neutral',
          },
        ]}
        tabs={tabs}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      {activeTab === 'live' && (
        <LiveDomainDiagnosticsPanel
          lang={lang}
          scanHistory={scanHistory}
          isCloudSynced={isCloudSynced}
          onSaveScanResult={onSaveScanResult}
        />
      )}

      {activeTab === 'inventory' && (
        <div className="space-y-6">
          <section
            aria-label="Monitored host SSL/TLS grades"
            className="rounded-xl border border-slate-800 bg-[#0E131B]"
          >
            <div className="border-b border-slate-800/80 px-5 py-4">
              <h3 className="font-display text-base font-semibold text-slate-100">
                {km ? 'បញ្ជីវិញ្ញាបនបត្រ & TLS តាមដាន' : 'Monitored Certificate & TLS Inventory'}
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                {km
                  ? 'ជ្រើសរើសម៉ាស៊ីនដើម្បីត្រួតពិនិត្យ Cipher Suites, គោលការណ៍ Protocol និងថ្ងៃផុតកំណត់វិញ្ញាបនបត្រ។'
                  : 'Select a monitored endpoint to inspect cipher suites, protocol policy, and certificate expiration.'}
              </p>
            </div>

            {tlsNodes.length === 0 ? (
              <div className="px-6 py-10 text-center text-xs text-slate-400">
                {km
                  ? 'មិនទាន់មានទិន្នន័យ TLS ម៉ាស៊ីនទេ — សូមស្កេន Domain ផ្ទាល់ក្នុងផ្ទាំងដំបូង។'
                  : 'No monitored TLS endpoints yet — run a live domain probe first.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800/80 text-slate-400">
                      <th className="px-5 py-3">Hostname</th>
                      <th className="px-4 py-3">Grade</th>
                      <th className="px-4 py-3">Protocols</th>
                      <th className="px-4 py-3">Key Type</th>
                      <th className="px-4 py-3 text-right">Expiry</th>
                      <th className="px-5 py-3 text-right">Issues</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {tlsNodes.map((node) => {
                      const profile = node.tlsProfile!;
                      const audit = auditTlsProfile(profile);
                      const isSelected = !customResult && selectedHost === node.hostname;
                      return (
                        <tr
                          key={node.id}
                          className={`transition-colors ${
                            isSelected ? 'bg-[#172130]' : 'hover:bg-slate-800/35'
                          }`}
                        >
                          <td className="px-5 py-3 font-mono">
                            <button
                              type="button"
                              onClick={() => handleSelectHost(node.hostname)}
                              className="font-medium text-slate-100 hover:text-cyan-400"
                            >
                              {node.hostname}
                            </button>
                          </td>
                          <td className="px-4 py-3 font-mono font-semibold tabular-nums whitespace-nowrap">
                            <span className={gradeColor(audit.grade)}>
                              {audit.grade} ({audit.score})
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-slate-300 whitespace-nowrap">
                            {profile.protocols.join(', ')}
                          </td>
                          <td className="px-4 py-3 font-mono text-slate-300 whitespace-nowrap">
                            {profile.keyType}
                          </td>
                          <td
                            className={`px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap ${
                              profile.expiresInDays <= 14
                                ? 'text-red-400'
                                : profile.expiresInDays <= 30
                                  ? 'text-amber-400'
                                  : 'text-slate-300'
                            }`}
                          >
                            {profile.expiresInDays}d
                          </td>
                          <td className="px-5 py-3 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                            {audit.issues.length}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {activeAudit && (
            <AuditInspectionCard
              activeAudit={activeAudit}
              customResult={false}
              copiedConfig={copiedConfig}
              gradeColor={gradeColor}
              onCopyHardened={handleCopyHardened}
            />
          )}
        </div>
      )}

      {activeTab === 'custom' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <section
            aria-label="Custom TLS configuration and PEM certificate analyzer"
            className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 xl:col-span-5"
          >
            <div className="border-b border-slate-800/80 pb-4">
              <h3 className="font-display text-base font-semibold text-slate-100">
                {km ? 'វិភាគ Custom TLS Config / PEM' : 'Audit Custom TLS Config / PEM'}
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Paste Nginx <code className="text-slate-300">ssl_protocols</code> /{' '}
                <code className="text-slate-300">ssl_ciphers</code> directives and optional X.509 PEM
                certificate blocks for offline grading
              </p>
            </div>

            <form onSubmit={handleRunCustomTlsAudit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="tls-custom-host" className="block text-xs font-medium text-slate-300">
                  Endpoint Hostname
                </label>
                <input
                  id="tls-custom-host"
                  type="text"
                  value={customHost}
                  onChange={(e) => setCustomHost(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="tls-custom-config" className="block text-xs font-medium text-slate-300">
                  TLS Server Directives
                </label>
                <textarea
                  id="tls-custom-config"
                  rows={6}
                  value={customConfig}
                  onChange={(e) => setCustomConfig(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] p-3 font-mono text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="tls-custom-pem" className="block text-xs font-medium text-slate-300">
                  X.509 PEM Certificate Chain (optional)
                </label>
                <textarea
                  id="tls-custom-pem"
                  rows={4}
                  value={customPem}
                  onChange={(e) => setCustomPem(e.target.value)}
                  placeholder="-----BEGIN CERTIFICATE-----&#10;...&#10;-----END CERTIFICATE-----"
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] p-3 font-mono text-xs text-slate-200 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Analyze TLS Policy</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomConfig(SAMPLE_NGINX_TLS);
                    setCustomPem('');
                    setCustomResult(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </form>
          </section>

          <div className="xl:col-span-7">
            {activeAudit && (
              <AuditInspectionCard
                activeAudit={activeAudit}
                customResult={Boolean(customResult)}
                copiedConfig={copiedConfig}
                gradeColor={gradeColor}
                onCopyHardened={handleCopyHardened}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function AuditInspectionCard({
  activeAudit,
  customResult,
  copiedConfig,
  gradeColor,
  onCopyHardened,
}: {
  activeAudit: TlsAuditResult;
  customResult: boolean;
  copiedConfig: boolean;
  gradeColor: (grade: TlsAuditResult['grade']) => string;
  onCopyHardened: () => void;
}) {
  return (
    <section
      aria-label="Detailed SSL/TLS inspection"
      className="rounded-xl border border-slate-800 bg-[#0E131B] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <p className="text-xs text-slate-400">
            {customResult ? 'Custom Configuration Audit' : 'Monitored Endpoint Audit'}
          </p>
          <h3 className="mt-0.5 font-mono text-base font-semibold text-slate-50">
            {activeAudit.host}
          </h3>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400">TLS Grade</p>
          <p className={`font-mono text-2xl font-bold tabular-nums ${gradeColor(activeAudit.grade)}`}>
            {activeAudit.grade}{' '}
            <span className="text-sm font-normal text-slate-400">({activeAudit.score}/100)</span>
          </p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-4 border-b border-slate-800/80 pb-4 text-xs sm:grid-cols-4">
        <div>
          <dt className="text-slate-400">TLS 1.3</dt>
          <dd className={`mt-1 font-medium ${activeAudit.tls13Supported ? 'text-emerald-400' : 'text-amber-400'}`}>
            {activeAudit.tls13Supported ? 'Supported' : 'Not Enabled'}
          </dd>
        </div>
        <div>
          <dt className="text-slate-400">Forward Secrecy</dt>
          <dd className={`mt-1 font-medium ${activeAudit.forwardSecrecy ? 'text-emerald-400' : 'text-red-400'}`}>
            {activeAudit.forwardSecrecy ? 'Verified (ECDHE)' : 'Missing'}
          </dd>
        </div>
        <div>
          <dt className="text-slate-400">Deprecated Protos</dt>
          <dd className="mt-1 font-mono text-slate-200">
            {activeAudit.deprecatedProtocols.length > 0
              ? activeAudit.deprecatedProtocols.join(', ')
              : 'None'}
          </dd>
        </div>
        <div>
          <dt className="text-slate-400">Weak Ciphers</dt>
          <dd className="mt-1 font-mono tabular-nums text-slate-200">
            {activeAudit.weakCiphers.length}
          </dd>
        </div>
      </dl>

      {activeAudit.pemSummary && (
        <div className="mt-4 border-b border-slate-800/80 pb-4 text-xs">
          <p className="font-semibold text-slate-200">X.509 PEM Inspection</p>
          <p className="mt-1 font-mono text-slate-400">
            Blocks: {activeAudit.pemSummary.blockCount} · Size: ~{activeAudit.pemSummary.approxBytes} bytes ·{' '}
            {activeAudit.pemSummary.keyHint}
          </p>
        </div>
      )}

      <div className="mt-4 space-y-3">
        <h4 className="text-xs font-semibold text-slate-300">
          Detected TLS Issues ({activeAudit.issues.length})
        </h4>
        {activeAudit.issues.length === 0 ? (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-800/50 bg-emerald-950/30 px-4 py-3 text-xs text-emerald-300">
            <Lock className="h-4 w-4 shrink-0" />
            <span>Endpoint meets modern TLS 1.3 and AEAD cipher hardening standards.</span>
          </div>
        ) : (
          <ul className="divide-y divide-slate-800/70">
            {activeAudit.issues.map((issue) => (
              <li key={issue.id} className="py-3 first:pt-0">
                <div className="flex items-center gap-2 text-xs">
                  <SeverityText severity={issue.severity} />
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="font-semibold text-slate-100">{issue.title}</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">{issue.detail}</p>
                <p className="mt-1 text-xs text-slate-300">
                  <span className="font-medium text-slate-200">Fix: </span>
                  {issue.remediation}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-5 rounded-lg border border-slate-800 bg-[#090C12] p-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold text-slate-200">
            Hardened Nginx TLS 1.3 Configuration
          </h4>
          <button
            type="button"
            onClick={onCopyHardened}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0E131B] px-2.5 py-1 text-xs font-medium text-cyan-400 hover:bg-slate-800"
          >
            {copiedConfig ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Config</span>
              </>
            )}
          </button>
        </div>
        <pre className="mt-2 overflow-x-auto font-mono text-[11px] leading-relaxed text-slate-300">
          {activeAudit.hardenedNginxSnippet}
        </pre>
      </div>
    </section>
  );
}
