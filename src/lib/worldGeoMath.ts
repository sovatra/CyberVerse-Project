export type MapViewMode = 'globe3d' | 'worldmap';
export type EarthSurfaceStyle = 'satellite' | 'tactical';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface GreatCircleSample {
  lat: number;
  lon: number;
  altitudeScale: number;
}

export interface CityLightPoint {
  name: string;
  lat: number;
  lon: number;
  intensity: number;
  radiusDeg: number;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Converts geographic latitude/longitude (degrees) into Three.js SphereGeometry
 * right-handed coordinates so markers match default equirectangular UV mapping
 * (u = (lon + 180) / 360, v = (lat + 90) / 180 with flipY = true).
 */
export function latLonToVector3Coords(latDeg: number, lonDeg: number, radius = 1): Vec3 {
  const lat = latDeg * DEG_TO_RAD;
  const lon = lonDeg * DEG_TO_RAD;
  const cosLat = Math.cos(lat);
  return {
    x: radius * cosLat * Math.cos(lon),
    y: radius * Math.sin(lat),
    z: -radius * cosLat * Math.sin(lon),
  };
}

/**
 * Computes camera spherical target angles so the camera faces a given lat/lon
 * on the SphereGeometry coordinate frame above.
 */
export function cameraPositionForLatLon(latDeg: number, lonDeg: number, distance: number): Vec3 {
  return latLonToVector3Coords(latDeg, lonDeg, distance);
}

/**
 * Projects geographic coordinates onto a 2D equirectangular Real World Map canvas.
 */
export function equirectToMapXY(
  latDeg: number,
  lonDeg: number,
  width: number,
  height: number
): { x: number; y: number } {
  const clampedLat = Math.max(-90, Math.min(90, latDeg));
  const normLon = ((((lonDeg + 180) % 360) + 360) % 360) - 180;
  return {
    x: ((normLon + 180) / 360) * width,
    y: ((90 - clampedLat) / 180) * height,
  };
}

/**
 * Inverse projection from equirectangular map pixel coordinates back to lat/lon.
 */
export function mapXYToLatLon(
  x: number,
  y: number,
  width: number,
  height: number
): { lat: number; lon: number } {
  const lon = (x / Math.max(1, width)) * 360 - 180;
  const lat = 90 - (y / Math.max(1, height)) * 180;
  return {
    lat: Math.max(-90, Math.min(90, lat)),
    lon: Math.max(-180, Math.min(180, lon)),
  };
}

/**
 * Samples a spherical great-circle path between two coordinates with parabolic altitude arc.
 */
export function sampleGreatCircleLatLon(
  lat1Deg: number,
  lon1Deg: number,
  lat2Deg: number,
  lon2Deg: number,
  segments = 48
): GreatCircleSample[] {
  const p1 = latLonToVector3Coords(lat1Deg, lon1Deg, 1);
  const p2 = latLonToVector3Coords(lat2Deg, lon2Deg, 1);
  const dot = Math.max(-1, Math.min(1, p1.x * p2.x + p1.y * p2.y + p1.z * p2.z));
  const omega = Math.acos(dot);
  const sinOmega = Math.sin(omega);

  // Scale arc height smoothly with angular distance so short hops stay tidy
  const arcPeak = 0.06 + Math.min(0.28, (omega / Math.PI) * 0.34);

  const out: GreatCircleSample[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    let x: number;
    let y: number;
    let z: number;
    if (omega < 1e-5) {
      x = p1.x;
      y = p1.y;
      z = p1.z;
    } else {
      const a = Math.sin((1 - t) * omega) / sinOmega;
      const b = Math.sin(t * omega) / sinOmega;
      x = a * p1.x + b * p2.x;
      y = a * p1.y + b * p2.y;
      z = a * p1.z + b * p2.z;
    }
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;
    const lat = Math.asin(Math.max(-1, Math.min(1, ny))) * RAD_TO_DEG;
    const lon = Math.atan2(-nz, nx) * RAD_TO_DEG;
    const altitudeScale = 1 + arcPeak * Math.sin(Math.PI * t);
    out.push({ lat, lon, altitudeScale });
  }
  return out;
}

/**
 * Splits a sampled lat/lon polyline wherever consecutive points cross the ±180° antimeridian,
 * preventing ugly horizontal wrap-around streaks on flat world maps.
 */
export function splitAntimeridianSegments(
  samples: Array<{ lat: number; lon: number }>
): Array<Array<{ lat: number; lon: number }>> {
  if (samples.length === 0) return [];
  const chunks: Array<Array<{ lat: number; lon: number }>> = [];
  let current: Array<{ lat: number; lon: number }> = [samples[0]];

  for (let i = 1; i < samples.length; i += 1) {
    const prev = samples[i - 1];
    const next = samples[i];
    if (Math.abs(next.lon - prev.lon) > 180) {
      chunks.push(current);
      current = [next];
    } else {
      current.push(next);
    }
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

/**
 * Real-world major metropolitan centers used to render warm night-side city lights on 3D Earth.
 */
export const REAL_WORLD_CITY_LIGHTS: CityLightPoint[] = [
  // Southeast Asia & East Asia
  { name: 'Phnom Penh', lat: 11.56, lon: 104.93, intensity: 0.9, radiusDeg: 2.0 },
  { name: 'Bangkok', lat: 13.75, lon: 100.5, intensity: 1.0, radiusDeg: 2.5 },
  { name: 'Ho Chi Minh', lat: 10.82, lon: 106.63, intensity: 0.95, radiusDeg: 2.2 },
  { name: 'Hanoi', lat: 21.03, lon: 105.85, intensity: 0.85, radiusDeg: 2.1 },
  { name: 'Singapore', lat: 1.35, lon: 103.82, intensity: 1.0, radiusDeg: 2.3 },
  { name: 'Kuala Lumpur', lat: 3.14, lon: 101.69, intensity: 0.85, radiusDeg: 1.9 },
  { name: 'Jakarta', lat: -6.21, lon: 106.85, intensity: 1.0, radiusDeg: 2.8 },
  { name: 'Manila', lat: 14.6, lon: 120.98, intensity: 0.9, radiusDeg: 2.2 },
  { name: 'Hong Kong', lat: 22.32, lon: 114.17, intensity: 1.0, radiusDeg: 2.8 },
  { name: 'Shanghai', lat: 31.23, lon: 121.47, intensity: 1.0, radiusDeg: 3.6 },
  { name: 'Beijing', lat: 39.9, lon: 116.41, intensity: 1.0, radiusDeg: 3.8 },
  { name: 'Chengdu', lat: 30.57, lon: 104.07, intensity: 0.8, radiusDeg: 2.6 },
  { name: 'Taipei', lat: 25.03, lon: 121.57, intensity: 0.9, radiusDeg: 1.8 },
  { name: 'Seoul', lat: 37.57, lon: 126.98, intensity: 1.0, radiusDeg: 2.6 },
  { name: 'Tokyo', lat: 35.68, lon: 139.65, intensity: 1.0, radiusDeg: 3.5 },
  { name: 'Osaka', lat: 34.69, lon: 135.5, intensity: 0.9, radiusDeg: 2.4 },
  // South & West Asia
  { name: 'Delhi', lat: 28.61, lon: 77.21, intensity: 1.0, radiusDeg: 3.8 },
  { name: 'Mumbai', lat: 19.08, lon: 72.88, intensity: 1.0, radiusDeg: 3.1 },
  { name: 'Bengaluru', lat: 12.97, lon: 77.59, intensity: 0.85, radiusDeg: 2.5 },
  { name: 'Kolkata', lat: 22.57, lon: 88.36, intensity: 0.9, radiusDeg: 2.6 },
  { name: 'Karachi', lat: 24.86, lon: 67.0, intensity: 0.85, radiusDeg: 2.4 },
  { name: 'Tehran', lat: 35.69, lon: 51.39, intensity: 0.85, radiusDeg: 2.5 },
  { name: 'Dubai', lat: 25.2, lon: 55.27, intensity: 0.95, radiusDeg: 2.3 },
  { name: 'Riyadh', lat: 24.71, lon: 46.68, intensity: 0.85, radiusDeg: 2.3 },
  { name: 'Istanbul', lat: 41.01, lon: 28.98, intensity: 0.95, radiusDeg: 2.6 },
  // Europe
  { name: 'London', lat: 51.51, lon: -0.13, intensity: 1.0, radiusDeg: 3.3 },
  { name: 'Paris', lat: 48.86, lon: 2.35, intensity: 1.0, radiusDeg: 3.3 },
  { name: 'Amsterdam', lat: 52.37, lon: 4.9, intensity: 0.95, radiusDeg: 2.7 },
  { name: 'Frankfurt', lat: 50.11, lon: 8.68, intensity: 1.0, radiusDeg: 3.2 },
  { name: 'Berlin', lat: 52.52, lon: 13.4, intensity: 0.9, radiusDeg: 2.7 },
  { name: 'Zurich', lat: 47.38, lon: 8.54, intensity: 0.9, radiusDeg: 2.4 },
  { name: 'Milan', lat: 45.46, lon: 9.19, intensity: 0.95, radiusDeg: 2.7 },
  { name: 'Rome', lat: 41.9, lon: 12.5, intensity: 0.85, radiusDeg: 2.2 },
  { name: 'Madrid', lat: 40.42, lon: -3.7, intensity: 0.9, radiusDeg: 2.4 },
  { name: 'Warsaw', lat: 52.23, lon: 21.01, intensity: 0.8, radiusDeg: 2.4 },
  { name: 'Bucharest', lat: 44.43, lon: 26.1, intensity: 0.75, radiusDeg: 2.0 },
  { name: 'Stockholm', lat: 59.33, lon: 18.07, intensity: 0.75, radiusDeg: 2.0 },
  { name: 'Moscow', lat: 55.76, lon: 37.62, intensity: 1.0, radiusDeg: 3.7 },
  // Africa
  { name: 'Cairo', lat: 30.04, lon: 31.24, intensity: 1.0, radiusDeg: 3.0 },
  { name: 'Casablanca', lat: 33.57, lon: -7.59, intensity: 0.75, radiusDeg: 2.0 },
  { name: 'Lagos', lat: 6.52, lon: 3.38, intensity: 0.85, radiusDeg: 2.2 },
  { name: 'Nairobi', lat: -1.29, lon: 36.82, intensity: 0.75, radiusDeg: 1.9 },
  { name: 'Johannesburg', lat: -26.2, lon: 28.05, intensity: 0.9, radiusDeg: 2.5 },
  { name: 'Cape Town', lat: -33.92, lon: 18.42, intensity: 0.75, radiusDeg: 1.9 },
  // North America
  { name: 'New York', lat: 40.71, lon: -74.01, intensity: 1.0, radiusDeg: 3.9 },
  { name: 'Ashburn', lat: 39.04, lon: -77.49, intensity: 0.95, radiusDeg: 2.8 },
  { name: 'Boston', lat: 42.36, lon: -71.06, intensity: 0.9, radiusDeg: 2.4 },
  { name: 'Montreal', lat: 45.5, lon: -73.57, intensity: 0.85, radiusDeg: 2.4 },
  { name: 'Toronto', lat: 43.65, lon: -79.38, intensity: 0.9, radiusDeg: 2.6 },
  { name: 'Chicago', lat: 41.88, lon: -87.63, intensity: 0.95, radiusDeg: 3.2 },
  { name: 'Atlanta', lat: 33.75, lon: -84.39, intensity: 0.9, radiusDeg: 2.7 },
  { name: 'Miami', lat: 25.76, lon: -80.19, intensity: 0.9, radiusDeg: 2.4 },
  { name: 'Dallas', lat: 32.78, lon: -96.8, intensity: 0.95, radiusDeg: 3.0 },
  { name: 'Houston', lat: 29.76, lon: -95.37, intensity: 0.95, radiusDeg: 2.8 },
  { name: 'Denver', lat: 39.74, lon: -104.99, intensity: 0.8, radiusDeg: 2.2 },
  { name: 'Los Angeles', lat: 34.05, lon: -118.24, intensity: 1.0, radiusDeg: 3.5 },
  { name: 'San Francisco', lat: 37.77, lon: -122.42, intensity: 0.95, radiusDeg: 2.6 },
  { name: 'Seattle', lat: 47.61, lon: -122.33, intensity: 0.85, radiusDeg: 2.4 },
  { name: 'Mexico City', lat: 19.43, lon: -99.13, intensity: 0.95, radiusDeg: 2.8 },
  // South America
  { name: 'Bogota', lat: 4.71, lon: -74.07, intensity: 0.8, radiusDeg: 2.0 },
  { name: 'Lima', lat: -12.05, lon: -77.04, intensity: 0.8, radiusDeg: 2.0 },
  { name: 'Sao Paulo', lat: -23.55, lon: -46.63, intensity: 1.0, radiusDeg: 3.4 },
  { name: 'Rio', lat: -22.91, lon: -43.17, intensity: 0.9, radiusDeg: 2.5 },
  { name: 'Buenos Aires', lat: -34.6, lon: -58.38, intensity: 0.9, radiusDeg: 2.6 },
  { name: 'Santiago', lat: -33.45, lon: -70.67, intensity: 0.8, radiusDeg: 2.1 },
  // Oceania
  { name: 'Sydney', lat: -33.87, lon: 151.21, intensity: 0.95, radiusDeg: 2.5 },
  { name: 'Melbourne', lat: -37.81, lon: 144.96, intensity: 0.85, radiusDeg: 2.2 },
  { name: 'Perth', lat: -31.95, lon: 115.86, intensity: 0.75, radiusDeg: 1.9 },
  { name: 'Auckland', lat: -36.85, lon: 174.76, intensity: 0.75, radiusDeg: 1.8 },
];

export const WORLD_CONTINENT_LABELS: Array<{ label: string; lat: number; lon: number }> = [
  { label: 'NORTH AMERICA', lat: 46, lon: -102 },
  { label: 'SOUTH AMERICA', lat: -16, lon: -58 },
  { label: 'EUROPE', lat: 53, lon: 15 },
  { label: 'AFRICA', lat: 5, lon: 22 },
  { label: 'ASIA', lat: 44, lon: 92 },
  { label: 'AUSTRALIA', lat: -25, lon: 134 },
];

export const WORLD_OCEAN_LABELS: Array<{ label: string; lat: number; lon: number }> = [
  { label: 'Pacific Ocean', lat: 8, lon: -145 },
  { label: 'Atlantic Ocean', lat: 22, lon: -40 },
  { label: 'Indian Ocean', lat: -22, lon: 78 },
];
