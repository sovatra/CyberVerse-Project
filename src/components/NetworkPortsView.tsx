import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy, Filter, Flame, Globe2, Map as MapIcon, Network, Play, RotateCcw, X } from 'lucide-react';
import {
  buildHeatHotspots,
  classifyContinent,
  computeContinentHeatmap,
  getTierColorClasses,
  type ContinentId,
} from '../lib/geoHeatmap';
import { SOC_DEFENSE_HUBS } from '../lib/geoTelemetry';
import { getTranslations } from '../lib/i18n';
import { auditPortManifest, type PortAuditSummary } from '../lib/portAuditor';
import type { GeoAttackVector, Language, NetworkNode, ThreatEvent } from '../lib/types';
import type { UnifiedScanEntry } from '../lib/realWorkspace';
import { BandwidthChartsPanel } from './BandwidthChartsPanel';
import { GeoAttackGlobeCanvas } from './GeoAttackGlobeCanvas';
import { LivePortCheckCard } from './LivePortCheckCard';
import { SeverityText } from './SeverityText';
import { WifiSpeedTestCard } from './WifiSpeedTestCard';

interface NetworkPortsViewProps {
  nodes: NetworkNode[];
  geoVectors: GeoAttackVector[];
  threats?: ThreatEvent[];
  onInspectThreat?: (threatId: string) => void;
  onSimulateCriticalVector: () => void;
  lang: Language;
  bandwidthTick: number;
  onRecordScan?: (entry: UnifiedScanEntry) => void;
}

const SAMPLE_PORT_MANIFEST = `22/tcp open ssh OpenSSH 9.6
23/tcp open telnet legacy-switch-admin
80/tcp open http nginx redirect
443/tcp open https envoy-tls13
445/tcp open smb file-share
3389/tcp open rdp jump-win01
6379/tcp open redis session-cache
127.0.0.1:5432 open postgres`;

export function NetworkPortsView({
  nodes,
  geoVectors,
  threats = [],
  onInspectThreat,
  onSimulateCriticalVector,
  lang,
  bandwidthTick,
  onRecordScan,
}: NetworkPortsViewProps) {
  const t = getTranslations(lang);
  const [mapMode, setMapMode] = useState<'globe' | 'worldmap' | 'topology'>('globe');
  const [selectedVectorId, setSelectedVectorId] = useState<string | null>(
    geoVectors[0]?.id ?? null
  );
  const [regionFilter, setRegionFilter] = useState<string | null>(null);
  const [continentFilter, setContinentFilter] = useState<ContinentId | null>(null);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState(nodes[2]?.id ?? nodes[0]?.id ?? '');
  const [manifestInput, setManifestInput] = useState(SAMPLE_PORT_MANIFEST);
  const [auditResult, setAuditResult] = useState<PortAuditSummary>(() =>
    auditPortManifest(SAMPLE_PORT_MANIFEST)
  );
  const [inputError, setInputError] = useState('');
  const [copiedRules, setCopiedRules] = useState(false);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? nodes[0] ?? null;
  const continentMetrics = useMemo(() => computeContinentHeatmap(geoVectors), [geoVectors]);
  const heatHotspots = useMemo(() => buildHeatHotspots(geoVectors), [geoVectors]);

  const filteredGeoVectors = useMemo(() => {
    return geoVectors.filter((v) => {
      if (continentFilter) {
        const vecContinent = classifyContinent(v.sourceLat, v.sourceLon, v.originCountry);
        if (vecContinent !== continentFilter) return false;
      }
      if (regionFilter) {
        const key = regionFilter.toLowerCase();
        const matches =
          v.originCountry.toLowerCase().includes(key) ||
          v.originCity.toLowerCase().includes(key) ||
          v.targetCity.toLowerCase().includes(key);
        if (!matches) return false;
      }
      return true;
    });
  }, [geoVectors, regionFilter, continentFilter]);

  const activeContinentMeta = continentFilter
    ? continentMetrics.find((c) => c.id === continentFilter) ?? null
    : null;

  const handleToggleHeatmap = () => {
    if (mapMode === 'globe') {
      setMapMode('worldmap');
      setShowHeatmap(true);
    } else {
      setShowHeatmap((prev) => !prev);
    }
  };

  const matchingThreats = useMemo(() => {
    if (!regionFilter) return [];
    const ips = new Set(filteredGeoVectors.map((v) => v.sourceIp));
    const key = regionFilter.toLowerCase();
    return threats.filter(
      (ev) =>
        ips.has(ev.sourceIp) ||
        ev.title.toLowerCase().includes(key) ||
        ev.sensor.toLowerCase().includes(key) ||
        ev.summary.toLowerCase().includes(key)
    );
  }, [filteredGeoVectors, regionFilter, threats]);

  const uniqueOrigins = useMemo(() => {
    const countries = Array.from(new Set(geoVectors.map((v) => v.originCountry)));
    return countries.slice(0, 6);
  }, [geoVectors]);

  const activeVectorId =
    filteredGeoVectors.some((v) => v.id === selectedVectorId)
      ? selectedVectorId
      : filteredGeoVectors[0]?.id ?? null;

  const handleRunPortAudit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manifestInput.trim()) {
      setInputError('Paste a port list, netstat/ss output, or firewall manifest to audit.');
      return;
    }
    const summary = auditPortManifest(manifestInput);
    if (summary.totalParsed === 0) {
      setInputError('No valid port entries found. Use formats like "443/tcp open" or "0.0.0.0:6379".');
      return;
    }
    setInputError('');
    setAuditResult(summary);
  };

  const handleCopyFirewallRules = async () => {
    if (auditResult.firewallRules.length === 0) return;
    try {
      await navigator.clipboard.writeText(auditResult.firewallRules.join('\n'));
      setCopiedRules(true);
      window.setTimeout(() => setCopiedRules(false), 1800);
    } catch {
      setCopiedRules(false);
    }
  };

  const nodeColor = (status: NetworkNode['status']) => {
    if (status === 'critical') return { stroke: '#F87171', fill: '#2B141A', text: '#FCA5A5' };
    if (status === 'warning') return { stroke: '#FBBF24', fill: '#271E12', text: '#FDE68A' };
    return { stroke: '#34D399', fill: '#0F2420', text: '#6EE7B7' };
  };

  return (
    <div className="space-y-6">
      {/* Live WiFi & Broadband Speed Test (Cloudflare Browser WiFi, Ookla Speedtest Cambodia & MPTC QoS) */}
      <WifiSpeedTestCard lang={lang} onRecordScan={onRecordScan} />

      {/* Real Multi-Port TCP Reachability Check & History */}
      <LivePortCheckCard lang={lang} onRecordScan={onRecordScan} />

      {/* Top Mode Selector Bar: 3D Earth vs Real World Map vs Segmented Infrastructure Topology */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-800/90 bg-[#111827] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-100">
            {mapMode === 'globe'
              ? t.network.globeTitle
              : mapMode === 'worldmap'
                ? t.network.worldMapTitle
                : t.network.topologyTitle}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            {mapMode === 'globe'
              ? t.network.globeSubtitle
              : mapMode === 'worldmap'
                ? t.network.worldMapSubtitle
                : t.network.topologySub}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Network visualization mode"
          className="inline-flex flex-wrap rounded-md border border-slate-800 bg-[#0B1120] p-1 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mapMode === 'globe'}
            onClick={() => setMapMode('globe')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              mapMode === 'globe'
                ? 'bg-slate-800 text-slate-50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe2 className="h-3.5 w-3.5 text-sky-400" />
            <span>{t.network.viewGlobe}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mapMode === 'worldmap'}
            onClick={() => setMapMode('worldmap')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              mapMode === 'worldmap'
                ? 'bg-slate-800 text-slate-50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5 text-sky-400" />
            <span>{t.network.viewWorldMap}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mapMode === 'topology'}
            onClick={() => setMapMode('topology')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              mapMode === 'topology'
                ? 'bg-slate-800 text-slate-50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Network className="h-3.5 w-3.5 text-sky-400" />
            <span>{t.network.viewTopology}</span>
          </button>
        </div>
      </div>

      {/* Mode 1 & 2: Realistic 3D Earth OR Flat Real World Map + Live Geo-IP Telemetry Table */}
      {mapMode === 'globe' || mapMode === 'worldmap' ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <section
            aria-label={mapMode === 'globe' ? t.network.globeTitle : t.network.worldMapTitle}
            className="rounded-lg border border-slate-800/90 bg-[#111827] p-5 xl:col-span-6"
          >
            <GeoAttackGlobeCanvas
              vectors={geoVectors}
              selectedVectorId={activeVectorId}
              onSelectVector={setSelectedVectorId}
              onFilterRegion={(region) =>
                setRegionFilter((prev) => (prev === region ? null : region))
              }
              onSimulateCriticalVector={onSimulateCriticalVector}
              lang={lang}
              mode={mapMode === 'worldmap' ? 'worldmap' : 'globe3d'}
              onFallbackToWorldMap={() => setMapMode('worldmap')}
              showHeatmap={showHeatmap}
              onToggleHeatmap={handleToggleHeatmap}
              heatHotspots={heatHotspots}
              continentMetrics={continentMetrics}
              highlightContinent={continentFilter}
            />
          </section>

          <section
            aria-label={t.network.geoTelemetryTitle}
            className="rounded-lg border border-slate-800/90 bg-[#111827] xl:col-span-6"
          >
            <div className="border-b border-slate-800/80 px-4 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  {t.network.geoTelemetryTitle}
                </h3>
                <span className="font-mono text-xs tabular-nums text-slate-400">
                  {filteredGeoVectors.length} / {geoVectors.length} vectors
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">{t.network.geoTelemetrySub}</p>

              {/* Click-to-Filter Region / Hub Strip */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter telemetry by region or SOC hub">
                <span className="mr-1 inline-flex items-center gap-1 text-[11px] text-slate-500">
                  <Filter className="h-3 w-3" />
                  <span>{lang === 'km' ? 'តម្រង៖' : 'Filter:'}</span>
                </span>
                {SOC_DEFENSE_HUBS.map((hub) => {
                  const active = regionFilter === hub.city;
                  return (
                    <button
                      key={hub.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRegionFilter(active ? null : hub.city)}
                      className={`rounded border px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                          : 'border-slate-800 bg-[#0B1120] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      {hub.city}
                    </button>
                  );
                })}
                {uniqueOrigins.map((country) => {
                  const active = regionFilter === country;
                  return (
                    <button
                      key={country}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRegionFilter(active ? null : country)}
                      className={`rounded border px-2 py-0.5 text-[11px] transition-colors whitespace-nowrap ${
                        active
                          ? 'border-red-500/70 bg-red-950/40 text-red-200'
                          : 'border-slate-800 bg-[#0B1120] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      {country}
                    </button>
                  );
                })}
                {(regionFilter || continentFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setRegionFilter(null);
                      setContinentFilter(null);
                    }}
                    className="ml-auto inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-0.5 text-[11px] text-slate-200 hover:bg-slate-800"
                  >
                    <X className="h-3 w-3" />
                    <span>{lang === 'km' ? 'សម្អាត' : 'Clear'}</span>
                  </button>
                )}
              </div>
              {activeContinentMeta && (
                <p className="mt-2 text-[11px] text-orange-300">
                  {t.network.heatmapFilterHint}:{' '}
                  <strong>
                    {lang === 'km' ? activeContinentMeta.labelKm : activeContinentMeta.labelEn}
                  </strong>{' '}
                  ({activeContinentMeta.totalMbps} Mbps)
                </p>
              )}
            </div>

            {regionFilter && matchingThreats.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-800/40 bg-sky-950/20 px-4 py-2 text-xs text-sky-200">
                <span>
                  {matchingThreats.length} matching {matchingThreats.length === 1 ? 'incident' : 'incidents'} for{' '}
                  <strong>{regionFilter}</strong>
                </span>
                {onInspectThreat && (
                  <button
                    type="button"
                    onClick={() => onInspectThreat(matchingThreats[0].id)}
                    className="inline-flex items-center gap-1 font-medium text-sky-300 hover:text-sky-200"
                  >
                    <span>Open {matchingThreats[0].id}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800/80 text-slate-400">
                    <th className="px-3.5 py-2.5">{t.network.colOrigin}</th>
                    <th className="px-2.5 py-2.5">{t.network.colVector}</th>
                    <th className="px-3.5 py-2.5 text-right">{t.network.colThroughput}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredGeoVectors.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-xs text-slate-400">
                        {lang === 'km'
                          ? 'មិនមានទិន្នន័យវាយប្រហារត្រូវនឹងតម្រងនេះទេ។ ចុច “សម្អាត” ដើម្បីមើលទាំងអស់។'
                          : `No active vectors match ${
                              regionFilter ??
                              (activeContinentMeta ? activeContinentMeta.labelEn : 'this filter')
                            }. Click Clear to view all traffic.`}
                      </td>
                    </tr>
                  ) : (
                  filteredGeoVectors.slice(0, 8).map((vec) => {
                    const selected = vec.id === activeVectorId;
                    return (
                      <tr
                        key={vec.id}
                        className={`transition-colors ${
                          selected ? 'bg-slate-800/75' : 'hover:bg-slate-800/35'
                        }`}
                      >
                        <td className="px-3.5 py-2.5">
                          <button
                            type="button"
                            onClick={() => setSelectedVectorId(vec.id)}
                            className="text-left font-medium text-slate-100 hover:text-sky-400 focus-visible:outline-2 focus-visible:outline-sky-400"
                          >
                            {vec.originCity}, {vec.originCountry}
                          </button>
                          <p
                            className="mt-0.5 max-w-[180px] truncate font-mono text-[11px] tabular-nums text-slate-400"
                            title={`${vec.sourceIp} · ${vec.asn}`}
                          >
                            {vec.sourceIp} · {vec.asn.split(' ')[0]}
                          </p>
                        </td>
                        <td className="px-2.5 py-2.5">
                          <div className="flex items-center gap-1.5 whitespace-nowrap">
                            <SeverityText severity={vec.severity} lang={lang} />
                            <span aria-hidden="true" className="text-slate-600">
                              ·
                            </span>
                            <span className="font-medium text-slate-200">{vec.vectorType}</span>
                          </div>
                          <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-400 whitespace-nowrap">
                            → {vec.targetCity.split(' ')[0]} · {vec.action}
                          </p>
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                          <p className="font-semibold text-slate-100">{vec.throughputMbps} Mbps</p>
                          <p className="text-[11px] text-slate-400">
                            {(vec.packetsPerSec / 1000).toFixed(1)} kpps
                          </p>
                        </td>
                      </tr>
                    );
                  })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : !selectedNode ? (
        <section className="rounded-lg border border-dashed border-slate-800 bg-[#111827] p-8 text-center">
          <p className="text-sm font-medium text-slate-200">
            {lang === 'km'
              ? 'មិនទាន់មាន Domain ពិតបានស្កេនទេ'
              : 'No scanned domains to map yet'}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {lang === 'km'
              ? 'សូមស្កេន Domain ពិតក្នុង SSL / TLS Analyzer ដើម្បីបង្ហាញលើផែនទី Topology ដោយគ្មានទិន្នន័យសាកល្បង។'
              : 'Run a live domain audit in SSL / TLS Analyzer to populate this topology with real endpoints (demo *.internal hosts removed).'}
          </p>
        </section>
      ) : (
        /* Mode 2: Real Scanned Domains Topology + Host Inspector */
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <section
            aria-label="Enterprise network topology map"
            className="rounded-lg border border-slate-800/90 bg-[#111827] p-5 xl:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-4">
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="text-emerald-400">{t.network.healthy}</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-400">{t.network.warning}</span>
                <span aria-hidden="true">·</span>
                <span className="text-red-400">{t.network.critical}</span>
              </div>
              <span className="font-mono text-xs tabular-nums text-slate-400">
                {nodes.length} hosts
              </span>
            </div>

            <div className="mt-4 overflow-x-auto">
              <svg
                viewBox="0 0 860 340"
                role="img"
                aria-label="Interactive enterprise network topology graph"
                className="h-auto w-full min-w-[640px] rounded-md border border-slate-800/70 bg-[#0B1120]"
              >
                {[
                  { label: 'Edge', x: 25, w: 170 },
                  { label: 'DMZ & App Tier', x: 215, w: 210 },
                  { label: 'Identity & Data', x: 445, w: 200 },
                  { label: 'Security', x: 665, w: 170 },
                ].map((z) => (
                  <g key={z.label}>
                    <rect
                      x={z.x}
                      y={16}
                      width={z.w}
                      height={308}
                      rx={6}
                      fill="#0F172A"
                      fillOpacity={0.55}
                      stroke="#1E293B"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={z.x + 12}
                      y={36}
                      fill="#64748B"
                      fontSize="11"
                      fontFamily="Public Sans, sans-serif"
                      fontWeight="600"
                    >
                      {z.label}
                    </text>
                  </g>
                ))}

                {nodes.flatMap((source) =>
                  source.connections.map((targetId) => {
                    const target = nodes.find((n) => n.id === targetId);
                    if (!target) return null;
                    const activeEdge =
                      source.id === selectedNode.id || target.id === selectedNode.id;
                    return (
                      <line
                        key={`${source.id}-${target.id}`}
                        x1={source.x}
                        y1={source.y}
                        x2={target.x}
                        y2={target.y}
                        stroke={activeEdge ? '#38BDF8' : '#334155'}
                        strokeWidth={activeEdge ? 2 : 1.25}
                        strokeOpacity={activeEdge ? 0.9 : 0.65}
                      />
                    );
                  })
                )}

                {nodes.map((node) => {
                  const colors = nodeColor(node.status);
                  const selected = node.id === selectedNode.id;
                  return (
                    <g
                      key={node.id}
                      transform={`translate(${node.x}, ${node.y})`}
                      className="cursor-pointer"
                      onClick={() => setSelectedNodeId(node.id)}
                    >
                      <rect
                        x={-72}
                        y={-32}
                        width={144}
                        height={64}
                        rx={8}
                        fill={colors.fill}
                        stroke={selected ? '#38BDF8' : colors.stroke}
                        strokeWidth={selected ? 2.5 : 1.5}
                      />
                      <text
                        x={0}
                        y={-9}
                        textAnchor="middle"
                        fill="#F8FAFC"
                        fontSize="11"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="600"
                      >
                        {node.hostname.split('.')[0]}
                      </text>
                      <text
                        x={0}
                        y={8}
                        textAnchor="middle"
                        fill="#94A3B8"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {node.ip}
                      </text>
                      <text
                        x={0}
                        y={22}
                        textAnchor="middle"
                        fill={colors.text}
                        fontSize="9.5"
                        fontFamily="Public Sans, sans-serif"
                        fontWeight="600"
                      >
                        {node.openPorts.length} {node.openPorts.length === 1 ? 'port' : 'ports'} ·{' '}
                        {node.zone}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div
              className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3"
              role="group"
              aria-label="Select topology host"
            >
              {nodes.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNodeId(node.id)}
                  aria-pressed={node.id === selectedNode.id}
                  className={`rounded-md border px-2.5 py-1.5 text-center font-mono text-xs transition-colors duration-100 truncate ${
                    node.id === selectedNode.id
                      ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                      : 'border-slate-800 bg-[#0B1120] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {node.hostname.split('.')[0]}
                </button>
              ))}
            </div>
          </section>

          <section
            aria-label="Selected host port exposures"
            className="rounded-lg border border-slate-800/90 bg-[#111827] p-5 xl:col-span-5"
          >
            <div className="border-b border-slate-800/80 pb-4">
              <p className="text-xs text-slate-400">
                {selectedNode.zone} Zone · {selectedNode.os}
              </p>
              <h3 className="mt-1 font-mono text-base font-semibold text-slate-50">
                {selectedNode.hostname}
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                {selectedNode.role} · IP{' '}
                <span className="font-mono text-slate-300">{selectedNode.ip}</span>
              </p>
            </div>

            <div className="mt-4 space-y-4">
              <h4 className="text-xs font-semibold text-slate-300">
                {t.network.monitoredPorts} ({selectedNode.openPorts.length})
              </h4>
              <div className="divide-y divide-slate-800/70">
                {selectedNode.openPorts.map((port) => (
                  <div key={`${port.port}-${port.protocol}`} className="py-3 first:pt-0">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-semibold text-slate-100">
                        {port.port}/{port.protocol} · {port.service}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400 capitalize">{port.exposure}</span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <SeverityText severity={port.risk} lang={lang} />
                      </div>
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-slate-400">{port.banner}</p>
                    <p className="mt-1.5 text-xs text-slate-300">{port.finding}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      <span className="font-medium text-slate-300">Hardening: </span>
                      {port.remediation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Continent-Level GeoIP Threat Intensity Heatmap Matrix */}
      <section
        aria-label={t.network.heatmapTitle}
        data-testid="continent-heatmap-panel"
        className="rounded-lg border border-slate-800/90 bg-[#111827] p-5"
      >
        <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-orange-400" />
              <h2 className="font-display text-base font-semibold text-slate-100">
                {t.network.heatmapTitle}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">{t.network.heatmapSubtitle}</p>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-400 shrink-0">
            <span>{t.network.heatmapLegendLow}</span>
            <span
              aria-hidden="true"
              className="h-2.5 w-24 rounded-full bg-gradient-to-r from-sky-400 via-amber-400 via-60% to-red-500"
            />
            <span className="text-red-400 font-medium">{t.network.heatmapLegendHigh}</span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {continentMetrics.map((region) => {
            const tierStyle = getTierColorClasses(region.tier);
            const selected = continentFilter === region.id;
            const pct = Math.round(region.intensity * 100);
            const tierLabel =
              region.tier === 'critical'
                ? t.severities.critical
                : region.tier === 'high'
                  ? t.severities.high
                  : region.tier === 'moderate'
                    ? t.severities.medium
                    : region.tier === 'low'
                      ? t.severities.low
                      : t.severities.info;

            return (
              <button
                key={region.id}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  const next = selected ? null : region.id;
                  setContinentFilter(next);
                  if (next) {
                    setMapMode('worldmap');
                    setShowHeatmap(true);
                  }
                }}
                className={`flex flex-col rounded-lg border p-3 text-left transition-colors ${
                  selected
                    ? 'border-orange-400 bg-orange-950/25 ring-1 ring-orange-400/40'
                    : `${tierStyle.border} bg-[#0B1120] hover:border-slate-600`
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-slate-400">
                    {region.shortCode}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${tierStyle.badgeBg} ${tierStyle.text}`}
                  >
                    {tierLabel}
                  </span>
                </div>

                <p className="mt-2 truncate text-xs font-semibold text-slate-100">
                  {lang === 'km' ? region.labelKm : region.labelEn}
                </p>

                <div className="mt-2 flex items-baseline justify-between gap-1 font-mono tabular-nums">
                  <span className="text-sm font-semibold text-slate-50">
                    {region.totalMbps} <span className="text-[10px] font-normal text-slate-400">Mbps</span>
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {region.vectorCount} {region.vectorCount === 1 ? 'vec' : 'vecs'}
                  </span>
                </div>

                <div
                  className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800"
                  aria-hidden="true"
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${tierStyle.bar}`}
                    style={{ width: `${region.vectorCount > 0 ? Math.max(10, pct) : 0}%` }}
                  />
                </div>

                <p className="mt-2 truncate text-[10px] text-slate-400">
                  {region.countries.length > 0
                    ? region.countries.join(', ')
                    : lang === 'km'
                      ? 'គ្មានចរាចរណ៍វាយប្រហារ'
                      : 'No active attack traffic'}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Real-Time Bandwidth Utilization Graphs */}
      <BandwidthChartsPanel lang={lang} tickOffset={bandwidthTick} />

      {/* Offline Port & Firewall Exposure Auditor */}
      <section
        aria-label="Offline port exposure and firewall manifest auditor"
        className="rounded-lg border border-slate-800/90 bg-[#111827] p-5"
      >
        <div className="border-b border-slate-800/80 pb-4">
          <h2 className="font-display text-base font-semibold text-slate-100">
            {t.network.portAuditorTitle}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            {t.network.portAuditorSub} (<code className="text-slate-300">netstat</code>,{' '}
            <code className="text-slate-300">ss -tulpn</code>)
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleRunPortAudit} className="space-y-3 lg:col-span-5">
            <label htmlFor="port-manifest-input" className="block text-xs font-medium text-slate-300">
              {lang === 'km' ? 'បញ្ជី Port / Service' : 'Port / Service Inventory Input'}
            </label>
            <textarea
              id="port-manifest-input"
              rows={9}
              value={manifestInput}
              onChange={(e) => setManifestInput(e.target.value)}
              placeholder="22/tcp open ssh&#10;443/tcp open https&#10;6379/tcp open redis"
              className="w-full rounded-md border border-slate-700 bg-[#0B1120] p-3 font-mono text-xs text-slate-200 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            {inputError && (
              <p role="alert" className="text-xs text-red-400">
                {inputError}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5" />
                <span>{t.network.auditButton}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setManifestInput(SAMPLE_PORT_MANIFEST);
                  setAuditResult(auditPortManifest(SAMPLE_PORT_MANIFEST));
                  setInputError('');
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t.network.resetSample}</span>
              </button>
            </div>
          </form>

          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span className="font-medium text-slate-200">
                Audit Results ({auditResult.totalParsed} ports evaluated)
              </span>
              <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                <span className="text-red-400">{auditResult.criticalCount} Critical</span>
                <span className="text-amber-400">{auditResult.highCount} High</span>
                <span className="text-sky-400">{auditResult.mediumCount} Medium</span>
                <span className="text-emerald-400">{auditResult.lowOrInfoCount} Low/Info</span>
              </div>
            </div>

            <div className="overflow-x-auto rounded-md border border-slate-800/80">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#0B1120] text-slate-400">
                    <th className="px-3 py-2.5">Port</th>
                    <th className="px-3 py-2.5">Service</th>
                    <th className="px-3 py-2.5">Exposure</th>
                    <th className="px-3 py-2.5">Risk</th>
                    <th className="px-3 py-2.5">Recommended Hardening</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {auditResult.exposures.map((exp) => (
                    <tr key={`${exp.port}-${exp.protocol}`} className="hover:bg-slate-800/30">
                      <td className="px-3 py-2.5 font-mono tabular-nums text-slate-100 whitespace-nowrap">
                        {exp.port}/{exp.protocol}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-200 whitespace-nowrap">
                        {exp.service}
                      </td>
                      <td className="px-3 py-2.5 capitalize text-slate-400 whitespace-nowrap">
                        {exp.exposure}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <SeverityText severity={exp.risk} lang={lang} />
                      </td>
                      <td className="px-3 py-2.5 text-slate-300">{exp.remediation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {auditResult.firewallRules.length > 0 && (
              <div className="rounded-md border border-slate-800 bg-[#0B1120] p-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-200">
                    Generated UFW Firewall Hardening Rules
                  </h3>
                  <button
                    type="button"
                    onClick={handleCopyFirewallRules}
                    className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium text-sky-400 hover:bg-slate-800"
                  >
                    {copiedRules ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Rules</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="mt-2 overflow-x-auto font-mono text-[11px] leading-relaxed text-slate-300">
                  {auditResult.firewallRules.join('\n')}
                </pre>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
