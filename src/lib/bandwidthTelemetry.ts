import type {
  BandwidthPoint,
  BandwidthTimeframe,
  InterfaceUtilization,
  NetworkInterfaceId,
} from './types';

const BASE_INTERFACES: InterfaceUtilization[] = [
  {
    id: 'edge-waf-01',
    name: 'edge-waf-01 (WAN Ingress)',
    zone: 'Edge',
    capacityMbps: 2500,
    inboundMbps: 1480,
    outboundMbps: 920,
    mitigatedMbps: 340,
    utilizationPct: 59,
    packetRateKpps: 184,
  },
  {
    id: 'dmz-ingress',
    name: 'dmz-ingress (Portal VLAN)',
    zone: 'DMZ',
    capacityMbps: 1500,
    inboundMbps: 780,
    outboundMbps: 610,
    mitigatedMbps: 115,
    utilizationPct: 52,
    packetRateKpps: 96,
  },
  {
    id: 'app-mesh-east',
    name: 'app-mesh-east (API / Data)',
    zone: 'Application',
    capacityMbps: 2000,
    inboundMbps: 890,
    outboundMbps: 840,
    mitigatedMbps: 45,
    utilizationPct: 45,
    packetRateKpps: 128,
  },
];

export function generateBandwidthSeries(
  timeframe: BandwidthTimeframe,
  interfaceId: NetworkInterfaceId = 'all',
  tickOffset = 0
): BandwidthPoint[] {
  const count = 16;
  const scale =
    interfaceId === 'all'
      ? 1
      : interfaceId === 'edge-waf-01'
        ? 0.48
        : interfaceId === 'dmz-ingress'
          ? 0.25
          : 0.27;

  const stepMinutes = timeframe === '5m' ? 0.33 : timeframe === '1h' ? 4 : 90;
  const baseNow = new Date('2026-12-19T14:22:00Z').getTime() + tickOffset * 15000;

  const points: BandwidthPoint[] = [];
  for (let i = 0; i < count; i++) {
    const idx = i + tickOffset;
    const tMs = baseNow - (count - 1 - i) * stepMinutes * 60 * 1000;
    const iso = new Date(tMs).toISOString();
    const label =
      timeframe === '24h' ? iso.slice(11, 16) : iso.slice(11, 19);

    // Deterministic traffic wave + periodic burst spike
    const wave = Math.sin(idx * 0.55) * 260 + Math.cos(idx * 0.9) * 140;
    const spike = idx % 7 === 0 ? 460 : idx % 5 === 0 ? 220 : 0;

    const inboundMbps = Math.max(120, Math.round((2750 + wave + spike) * scale));
    const outboundMbps = Math.max(90, Math.round((2120 + wave * 0.72) * scale));
    const mitigatedMbps = Math.max(18, Math.round((290 + spike * 0.85 + Math.abs(wave) * 0.3) * scale));
    const packetRateKpps = Math.max(15, Math.round((inboundMbps + mitigatedMbps) * 0.125));

    points.push({
      timestamp: iso,
      label,
      inboundMbps,
      outboundMbps,
      mitigatedMbps,
      packetRateKpps,
    });
  }

  return points;
}

export function getInterfaceUtilizations(tickOffset = 0): InterfaceUtilization[] {
  return BASE_INTERFACES.map((iface, index) => {
    const delta = Math.round(Math.sin((tickOffset + index * 2) * 0.7) * 85);
    const inboundMbps = Math.max(100, Math.min(iface.capacityMbps, iface.inboundMbps + delta));
    const outboundMbps = Math.max(80, Math.round(iface.outboundMbps + delta * 0.6));
    const mitigatedMbps = Math.max(12, Math.round(iface.mitigatedMbps + (tickOffset % 3 === index ? 95 : 0)));
    const utilizationPct = Math.min(100, Math.round((inboundMbps / iface.capacityMbps) * 100));
    const packetRateKpps = Math.max(18, Math.round((inboundMbps + mitigatedMbps) * 0.11));

    return {
      ...iface,
      inboundMbps,
      outboundMbps,
      mitigatedMbps,
      utilizationPct,
      packetRateKpps,
    };
  });
}

export function summarizeBandwidthSeries(points: BandwidthPoint[]) {
  if (points.length === 0) {
    return {
      latestInboundMbps: 0,
      latestOutboundMbps: 0,
      latestMitigatedMbps: 0,
      peakInboundMbps: 0,
      avgPacketRateKpps: 0,
    };
  }
  const latest = points[points.length - 1];
  const peakInboundMbps = Math.max(...points.map((p) => p.inboundMbps));
  const avgPacketRateKpps = Math.round(
    points.reduce((sum, p) => sum + p.packetRateKpps, 0) / points.length
  );

  return {
    latestInboundMbps: latest.inboundMbps,
    latestOutboundMbps: latest.outboundMbps,
    latestMitigatedMbps: latest.mitigatedMbps,
    peakInboundMbps,
    avgPacketRateKpps,
  };
}

/**
 * Pure SVG coordinate generator for smooth multi-series area & line charts.
 */
export function buildSvgSeriesGeometry(
  values: number[],
  width: number,
  height: number,
  maxValue: number,
  paddingX = 12,
  paddingY = 12
): { linePath: string; areaPath: string; coords: Array<{ x: number; y: number }> } {
  if (values.length === 0) {
    return { linePath: '', areaPath: '', coords: [] };
  }

  const safeMax = Math.max(1, maxValue);
  const innerW = Math.max(1, width - paddingX * 2);
  const innerH = Math.max(1, height - paddingY * 2);
  const baselineY = paddingY + innerH;

  const coords = values.map((val, idx) => {
    const ratioX = values.length === 1 ? 0.5 : idx / (values.length - 1);
    const ratioY = Math.max(0, Math.min(1, val / safeMax));
    return {
      x: Number((paddingX + ratioX * innerW).toFixed(1)),
      y: Number((baselineY - ratioY * innerH).toFixed(1)),
    };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
    .join(' ');

  const first = coords[0];
  const last = coords[coords.length - 1];
  const areaPath = `${linePath} L ${last.x} ${baselineY} L ${first.x} ${baselineY} Z`;

  return { linePath, areaPath, coords };
}
