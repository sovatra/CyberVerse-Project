import type { GeoAttackVector } from './types';

export interface ProjectedGlobePoint {
  x: number;
  y: number;
  z: number;
  visible: boolean;
}

const DEG_TO_RAD = Math.PI / 180;

/**
 * Projects geographic coordinates (lat, lon in degrees) onto an orthographic 3D sphere
 * centered at (cx, cy) with radius `radius`, rotated by yawLonDeg and pitchLatDeg.
 */
export function latLonToGlobePoint(
  latDeg: number,
  lonDeg: number,
  centerLonDeg: number,
  centerLatDeg: number,
  radius: number,
  cx: number,
  cy: number
): ProjectedGlobePoint {
  const lat = latDeg * DEG_TO_RAD;
  const lon = lonDeg * DEG_TO_RAD;
  const lat0 = centerLatDeg * DEG_TO_RAD;
  const lon0 = centerLonDeg * DEG_TO_RAD;
  const dLon = lon - lon0;

  const cosLat = Math.cos(lat);
  const sinLat = Math.sin(lat);
  const cosLat0 = Math.cos(lat0);
  const sinLat0 = Math.sin(lat0);
  const cosDLon = Math.cos(dLon);

  // Cosine of angular distance from visible hemisphere center
  const cosC = sinLat0 * sinLat + cosLat0 * cosLat * cosDLon;

  const x = cx + radius * cosLat * Math.sin(dLon);
  const y = cy - radius * (cosLat0 * sinLat - sinLat0 * cosLat * cosDLon);

  return {
    x,
    y,
    z: cosC,
    visible: cosC >= -0.05,
  };
}

/**
 * Spherical linear interpolation (SLERP) between two lat/lon coordinates for smooth
 * inbound attack vector arcs elevated above the globe surface.
 */
export function interpolateArcPoint(
  lat1Deg: number,
  lon1Deg: number,
  lat2Deg: number,
  lon2Deg: number,
  t: number
): { lat: number; lon: number; altitudeScale: number } {
  const clamped = Math.max(0, Math.min(1, t));
  const phi1 = lat1Deg * DEG_TO_RAD;
  const lam1 = lon1Deg * DEG_TO_RAD;
  const phi2 = lat2Deg * DEG_TO_RAD;
  const lam2 = lon2Deg * DEG_TO_RAD;

  const v1 = [
    Math.cos(phi1) * Math.cos(lam1),
    Math.cos(phi1) * Math.sin(lam1),
    Math.sin(phi1),
  ];
  const v2 = [
    Math.cos(phi2) * Math.cos(lam2),
    Math.cos(phi2) * Math.sin(lam2),
    Math.sin(phi2),
  ];

  const dot = Math.max(-1, Math.min(1, v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2]));
  const omega = Math.acos(dot);

  let x: number;
  let y: number;
  let z: number;

  if (omega < 1e-5) {
    x = v1[0];
    y = v1[1];
    z = v1[2];
  } else {
    const sinOmega = Math.sin(omega);
    const a = Math.sin((1 - clamped) * omega) / sinOmega;
    const b = Math.sin(clamped * omega) / sinOmega;
    x = a * v1[0] + b * v2[0];
    y = a * v1[1] + b * v2[1];
    z = a * v1[2] + b * v2[2];
  }

  const lat = Math.asin(Math.max(-1, Math.min(1, z))) / DEG_TO_RAD;
  const lon = Math.atan2(y, x) / DEG_TO_RAD;
  // Parabolic arc elevation peaking at midpoint t = 0.5
  const altitudeScale = 1 + 0.16 * Math.sin(Math.PI * clamped);

  return { lat, lon, altitudeScale };
}

/**
 * Simplified continent outlines (lat, lon pairs) for crisp dark-mode SOC globe rendering
 * without external GeoJSON network requests.
 */
export const CONTINENT_POLYGONS: Array<Array<[number, number]>> = [
  // North America
  [
    [70, -165], [71, -130], [60, -110], [58, -94], [62, -75], [50, -56],
    [42, -70], [31, -81], [25, -80], [29, -95], [19, -96], [15, -88],
    [9, -79], [16, -99], [24, -110], [33, -118], [48, -124], [60, -148],
  ],
  // South America
  [
    [11, -74], [8, -61], [0, -50], [-7, -35], [-23, -43], [-35, -54],
    [-53, -70], [-42, -74], [-18, -71], [-5, -81], [4, -77],
  ],
  // Europe
  [
    [36, -9], [43, -9], [48, -4], [52, 4], [58, 8], [64, 11], [70, 26],
    [65, 40], [56, 38], [47, 38], [42, 28], [38, 23], [40, 15], [43, 5], [36, -5],
  ],
  // Africa
  [
    [35, -6], [37, 10], [32, 32], [12, 44], [11, 51], [-2, 41], [-15, 40],
    [-26, 33], [-34, 19], [-22, 14], [-5, 12], [4, 7], [5, -8], [15, -17], [28, -13],
  ],
  // Asia & Southeast Asia (including Cambodia / Phnom Penh region)
  [
    [42, 29], [46, 48], [68, 65], [73, 105], [68, 145], [60, 165], [52, 141],
    [40, 129], [35, 121], [23, 114], [20, 107], [11, 109], [8, 104], [2, 103],
    [13, 100], [16, 95], [22, 89], [8, 77], [24, 67], [26, 56], [14, 48], [30, 35],
  ],
  // Australia
  [
    [-12, 131], [-12, 142], [-20, 149], [-28, 153], [-38, 146],
    [-35, 136], [-32, 128], [-34, 115], [-22, 114], [-16, 123],
  ],
];

export const SOC_DEFENSE_HUBS = [
  { id: 'hub-pnh', city: 'Phnom Penh SOC', host: 'edge-waf-01.corp.internal', lat: 11.5564, lon: 104.9282 },
  { id: 'hub-tyo', city: 'Tokyo Edge', host: 'api-core-01.app.internal', lat: 35.6762, lon: 139.6503 },
  { id: 'hub-fra', city: 'Frankfurt Gateway', host: 'idp-sso-01.sec.internal', lat: 50.1109, lon: 8.6821 },
];

export const INITIAL_GEO_VECTORS: GeoAttackVector[] = [
  {
    id: 'GEO-901',
    timestamp: '2026-12-19T14:21:10Z',
    sourceIp: '203.0.113.84',
    originCountry: 'Netherlands',
    originCity: 'Amsterdam',
    asn: 'AS64512 BulletHost',
    sourceLat: 52.3676,
    sourceLon: 4.9041,
    targetHost: 'edge-waf-01.corp.internal',
    targetCity: 'Phnom Penh SOC',
    targetLat: 11.5564,
    targetLon: 104.9282,
    vectorType: 'SQLi Probe',
    protocol: 'HTTPS 443/TCP',
    severity: 'critical',
    action: 'Blocked',
    throughputMbps: 142,
    packetsPerSec: 18400,
  },
  {
    id: 'GEO-902',
    timestamp: '2026-12-19T14:20:38Z',
    sourceIp: '198.51.100.202',
    originCountry: 'United States',
    originCity: 'Ashburn',
    asn: 'AS64520 CloudTransit',
    sourceLat: 39.0438,
    sourceLon: -77.4874,
    targetHost: 'api-core-01.app.internal',
    targetCity: 'Tokyo Edge',
    targetLat: 35.6762,
    targetLon: 139.6503,
    vectorType: 'SYN Flood',
    protocol: 'TCP Multi-Port',
    severity: 'critical',
    action: 'Rate-Limited',
    throughputMbps: 385,
    packetsPerSec: 64200,
  },
  {
    id: 'GEO-903',
    timestamp: '2026-12-19T14:19:50Z',
    sourceIp: '192.0.2.144',
    originCountry: 'Brazil',
    originCity: 'Sao Paulo',
    asn: 'AS64533 SouthNet',
    sourceLat: -23.5505,
    sourceLon: -46.6333,
    targetHost: 'idp-sso-01.sec.internal',
    targetCity: 'Frankfurt Gateway',
    targetLat: 50.1109,
    targetLon: 8.6821,
    vectorType: 'Credential Stuffing',
    protocol: 'HTTPS 443/TCP',
    severity: 'high',
    action: 'Quarantined',
    throughputMbps: 94,
    packetsPerSec: 12100,
  },
  {
    id: 'GEO-904',
    timestamp: '2026-12-19T14:18:14Z',
    sourceIp: '203.0.113.190',
    originCountry: 'Germany',
    originCity: 'Nuremberg',
    asn: 'AS64541 EuroVPS',
    sourceLat: 49.4521,
    sourceLon: 11.0767,
    targetHost: 'edge-waf-01.corp.internal',
    targetCity: 'Phnom Penh SOC',
    targetLat: 11.5564,
    targetLon: 104.9282,
    vectorType: 'Redis Scan',
    protocol: 'TCP 6379',
    severity: 'high',
    action: 'Blocked',
    throughputMbps: 68,
    packetsPerSec: 9400,
  },
  {
    id: 'GEO-905',
    timestamp: '2026-12-19T14:17:02Z',
    sourceIp: '198.51.100.77',
    originCountry: 'Singapore',
    originCity: 'Jurong',
    asn: 'AS64555 TransitSG',
    sourceLat: 1.3521,
    sourceLon: 103.8198,
    targetHost: 'api-core-01.app.internal',
    targetCity: 'Tokyo Edge',
    targetLat: 35.6762,
    targetLon: 139.6503,
    vectorType: 'TLS Downgrade',
    protocol: 'TLS 1.0 443/TCP',
    severity: 'medium',
    action: 'Blocked',
    throughputMbps: 42,
    packetsPerSec: 5300,
  },
  {
    id: 'GEO-906',
    timestamp: '2026-12-19T14:15:44Z',
    sourceIp: '192.0.2.89',
    originCountry: 'Australia',
    originCity: 'Sydney',
    asn: 'AS64560 OceaniaIX',
    sourceLat: -33.8688,
    sourceLon: 151.2093,
    targetHost: 'edge-waf-01.corp.internal',
    targetCity: 'Phnom Penh SOC',
    targetLat: 11.5564,
    targetLon: 104.9282,
    vectorType: 'SSH Brute Force',
    protocol: 'SSH 22/TCP',
    severity: 'high',
    action: 'Quarantined',
    throughputMbps: 56,
    packetsPerSec: 7800,
  },
];

const STREAM_GEO_ORIGINS = [
  { country: 'Romania', city: 'Bucharest', lat: 44.4268, lon: 26.1025, asn: 'AS64571 EastRelay', ip: '203.0.113.219' },
  { country: 'United Kingdom', city: 'London', lat: 51.5072, lon: -0.1276, asn: 'AS64582 DockCloud', ip: '198.51.100.118' },
  { country: 'South Korea', city: 'Seoul', lat: 37.5665, lon: 126.978, asn: 'AS64590 MetroKR', ip: '192.0.2.211' },
  { country: 'Canada', city: 'Montreal', lat: 45.5017, lon: -73.5673, asn: 'AS64595 NorthVPS', ip: '198.51.100.241' },
  { country: 'India', city: 'Mumbai', lat: 19.076, lon: 72.8777, asn: 'AS64599 WestCoastNet', ip: '203.0.113.155' },
];

export function createNextGeoVector(sequenceIndex: number, forceCritical = false): GeoAttackVector {
  const origin = STREAM_GEO_ORIGINS[sequenceIndex % STREAM_GEO_ORIGINS.length];
  const hub = SOC_DEFENSE_HUBS[sequenceIndex % SOC_DEFENSE_HUBS.length];
  const vectors: Array<{
    type: GeoAttackVector['vectorType'];
    proto: string;
    sev: GeoAttackVector['severity'];
    act: GeoAttackVector['action'];
    mbps: number;
    pps: number;
  }> = [
    { type: 'SYN Flood', proto: 'TCP 443', sev: 'critical', act: 'Blocked', mbps: 420, pps: 71500 },
    { type: 'SQLi Probe', proto: 'HTTPS 443/TCP', sev: 'critical', act: 'Blocked', mbps: 165, pps: 21400 },
    { type: 'Redis Scan', proto: 'TCP 6379', sev: 'high', act: 'Quarantined', mbps: 88, pps: 11200 },
    { type: 'SSH Brute Force', proto: 'SSH 22/TCP', sev: 'high', act: 'Blocked', mbps: 64, pps: 8900 },
  ];

  const chosen = forceCritical ? vectors[sequenceIndex % 2] : vectors[sequenceIndex % vectors.length];

  return {
    id: `GEO-${910 + sequenceIndex}`,
    timestamp: new Date().toISOString(),
    sourceIp: origin.ip,
    originCountry: origin.country,
    originCity: origin.city,
    asn: origin.asn,
    sourceLat: origin.lat,
    sourceLon: origin.lon,
    targetHost: hub.host,
    targetCity: hub.city,
    targetLat: hub.lat,
    targetLon: hub.lon,
    vectorType: chosen.type,
    protocol: chosen.proto,
    severity: chosen.sev,
    action: chosen.act,
    throughputMbps: chosen.mbps,
    packetsPerSec: chosen.pps,
  };
}
