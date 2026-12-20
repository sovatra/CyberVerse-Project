import { useMemo, useState } from 'react';
import {
  buildSvgSeriesGeometry,
  generateBandwidthSeries,
  getInterfaceUtilizations,
  summarizeBandwidthSeries,
} from '../lib/bandwidthTelemetry';
import { getTranslations } from '../lib/i18n';
import type { BandwidthTimeframe, Language, NetworkInterfaceId } from '../lib/types';

interface BandwidthChartsPanelProps {
  lang: Language;
  tickOffset: number;
}

export function BandwidthChartsPanel({ lang, tickOffset }: BandwidthChartsPanelProps) {
  const t = getTranslations(lang);
  const [timeframe, setTimeframe] = useState<BandwidthTimeframe>('5m');
  const [interfaceId, setInterfaceId] = useState<NetworkInterfaceId>('all');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const series = useMemo(
    () => generateBandwidthSeries(timeframe, interfaceId, tickOffset),
    [timeframe, interfaceId, tickOffset]
  );

  const summary = useMemo(() => summarizeBandwidthSeries(series), [series]);
  const interfaces = useMemo(() => getInterfaceUtilizations(tickOffset), [tickOffset]);

  const chartW = 680;
  const chartH = 200;
  const maxVal = useMemo(() => {
    const rawMax = Math.max(
      100,
      ...series.map((p) => Math.max(p.inboundMbps, p.outboundMbps, p.mitigatedMbps))
    );
    return Math.ceil(rawMax / 250) * 250;
  }, [series]);

  const inboundGeom = useMemo(
    () =>
      buildSvgSeriesGeometry(
        series.map((p) => p.inboundMbps),
        chartW,
        chartH,
        maxVal
      ),
    [series, maxVal]
  );

  const outboundGeom = useMemo(
    () =>
      buildSvgSeriesGeometry(
        series.map((p) => p.outboundMbps),
        chartW,
        chartH,
        maxVal
      ),
    [series, maxVal]
  );

  const mitigatedGeom = useMemo(
    () =>
      buildSvgSeriesGeometry(
        series.map((p) => p.mitigatedMbps),
        chartW,
        chartH,
        maxVal
      ),
    [series, maxVal]
  );

  const activePoint =
    hoveredIndex !== null && series[hoveredIndex]
      ? series[hoveredIndex]
      : series[series.length - 1];

  return (
    <section
      aria-label={t.bandwidth.title}
      className="rounded-lg border border-slate-800/90 bg-[#111827] p-5"
    >
      {/* Header & Filter Controls */}
      <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h2 className="font-display text-base font-semibold text-slate-100">
            {t.bandwidth.title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">{t.bandwidth.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label htmlFor="bw-interface-select" className="sr-only">
            Select network interface
          </label>
          <select
            id="bw-interface-select"
            value={interfaceId}
            onChange={(e) => setInterfaceId(e.target.value as NetworkInterfaceId)}
            className="rounded-md border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-sky-400 focus:outline-none"
          >
            <option value="all">{t.bandwidth.allInterfaces}</option>
            <option value="edge-waf-01">edge-waf-01 (WAN)</option>
            <option value="dmz-ingress">dmz-ingress (DMZ)</option>
            <option value="app-mesh-east">app-mesh-east (App)</option>
          </select>

          <div
            role="group"
            aria-label="Bandwidth timeframe"
            className="inline-flex rounded-md border border-slate-800 bg-[#0B1120] p-0.5"
          >
            {(['5m', '1h', '24h'] as const).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                aria-pressed={timeframe === tf}
                className={`rounded px-2.5 py-1 font-mono text-xs font-medium transition-colors whitespace-nowrap ${
                  timeframe === tf
                    ? 'bg-slate-800 text-slate-50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Summary Strip */}
      <div className="mt-4 grid grid-cols-2 gap-4 border-b border-slate-800/80 pb-4 sm:grid-cols-4">
        <div>
          <p className="text-xs text-slate-400">{t.bandwidth.inbound}</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-sky-400">
            {activePoint?.inboundMbps ?? summary.latestInboundMbps}{' '}
            <span className="text-xs font-normal text-slate-400">Mbps</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-400">{t.bandwidth.outbound}</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-400">
            {activePoint?.outboundMbps ?? summary.latestOutboundMbps}{' '}
            <span className="text-xs font-normal text-slate-400">Mbps</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-400">{t.bandwidth.mitigated}</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-red-400">
            {activePoint?.mitigatedMbps ?? summary.latestMitigatedMbps}{' '}
            <span className="text-xs font-normal text-slate-400">Mbps</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-400">
            {t.bandwidth.peakUtilization} · {t.bandwidth.packetRate}
          </p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-100">
            {summary.peakInboundMbps}{' '}
            <span className="text-xs font-normal text-slate-400">
              Mbps · {activePoint?.packetRateKpps ?? summary.avgPacketRateKpps} kpps
            </span>
          </p>
        </div>
      </div>

      {/* Split: Multi-Series Throughput Area Chart + Interface Utilization Bars */}
      <div className="mt-5 grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-sky-300">
                <span className="h-0.5 w-3 bg-sky-400" aria-hidden="true" />
                {t.bandwidth.inbound}
              </span>
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <span className="h-0.5 w-3 bg-emerald-400" aria-hidden="true" />
                {t.bandwidth.outbound}
              </span>
              <span className="inline-flex items-center gap-1.5 text-red-300">
                <span className="h-0.5 w-3 bg-red-400" aria-hidden="true" />
                {t.bandwidth.mitigated}
              </span>
            </div>
            {activePoint && (
              <span className="font-mono tabular-nums text-slate-400">
                {activePoint.label} UTC
              </span>
            )}
          </div>

          <div className="rounded-md border border-slate-800/80 bg-[#0B1120] p-3">
            <svg
              viewBox={`0 0 ${chartW} ${chartH + 22}`}
              role="img"
              aria-label="Network bandwidth utilization time-series chart"
              className="h-auto w-full"
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <defs>
                <linearGradient id="bwInboundGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.02" />
                </linearGradient>
                <linearGradient id="bwMitigatedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F87171" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#F87171" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                const y = 12 + (1 - frac) * (chartH - 24);
                const labelVal = Math.round(maxVal * frac);
                return (
                  <g key={frac}>
                    <line
                      x1={12}
                      y1={y}
                      x2={chartW - 12}
                      y2={y}
                      stroke="#1E293B"
                      strokeDasharray={frac === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={16}
                      y={Math.max(11, y - 3)}
                      fill="#64748B"
                      fontSize="9.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {labelVal} Mbps
                    </text>
                  </g>
                );
              })}

              {/* Area & line paths */}
              <path d={inboundGeom.areaPath} fill="url(#bwInboundGrad)" />
              <path d={mitigatedGeom.areaPath} fill="url(#bwMitigatedGrad)" />

              <path
                d={outboundGeom.linePath}
                fill="none"
                stroke="#34D399"
                strokeWidth="1.8"
              />
              <path
                d={inboundGeom.linePath}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2.2"
              />
              <path
                d={mitigatedGeom.linePath}
                fill="none"
                stroke="#F87171"
                strokeWidth="1.6"
                strokeDasharray="4 2"
              />

              {/* X-axis timestamps & interactive hover zones */}
              {inboundGeom.coords.map((pt, idx) => {
                const point = series[idx];
                const isHovered = hoveredIndex === idx;
                return (
                  <g key={point.timestamp}>
                    {idx % 3 === 0 && (
                      <text
                        x={pt.x}
                        y={chartH + 14}
                        textAnchor="middle"
                        fill="#64748B"
                        fontSize="9.5"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {point.label.slice(0, 5)}
                      </text>
                    )}
                    {isHovered && (
                      <line
                        x1={pt.x}
                        y1={12}
                        x2={pt.x}
                        y2={chartH - 12}
                        stroke="#475569"
                        strokeWidth="1"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 4 : 2.2}
                      fill="#38BDF8"
                    />
                    <rect
                      x={pt.x - 16}
                      y={0}
                      width={32}
                      height={chartH}
                      fill="transparent"
                      className="cursor-crosshair"
                      onMouseEnter={() => setHoveredIndex(idx)}
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right: Per-Interface Capacity & Utilization Breakdown */}
        <div className="flex flex-col justify-between xl:col-span-4">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-100">
              {t.bandwidth.interfaceBreakdown}
            </h3>
            <div className="mt-3 space-y-4">
              {interfaces.map((iface) => {
                const barColor =
                  iface.utilizationPct >= 80
                    ? 'bg-red-500'
                    : iface.utilizationPct >= 55
                      ? 'bg-amber-400'
                      : 'bg-sky-400';

                return (
                  <div
                    key={iface.id}
                    className="rounded-md border border-slate-800/80 bg-[#0B1120] p-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-mono font-medium text-slate-200">
                        {iface.name}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-slate-100 shrink-0">
                        {iface.utilizationPct}%
                      </span>
                    </div>

                    <div className="mt-2 h-2 w-full overflow-hidden rounded-sm bg-slate-800">
                      <div
                        className={`h-full rounded-sm transition-all ${barColor}`}
                        style={{ width: `${iface.utilizationPct}%` }}
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums text-slate-400">
                      <span>
                        In {iface.inboundMbps} / Out {iface.outboundMbps} Mbps
                      </span>
                      <span>
                        {t.bandwidth.capacityLabel} {iface.capacityMbps} Mbps · {iface.packetRateKpps} kpps
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
