import { feature, mesh } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, MultiLineString, Polygon, MultiPolygon, Position } from 'geojson';
import countries50m from 'world-atlas/countries-50m.json';

export interface WorldCountryFeature {
  id: string;
  name: string;
  rings: Array<Array<[number, number]>>; // [lon, lat] outer + holes per polygon path
  bbox: { minLon: number; maxLon: number; minLat: number; maxLat: number };
  geometry: Polygon | MultiPolygon;
}

export interface WorldAtlasCache {
  countries: WorldCountryFeature[];
  borders: MultiLineString;
}

let cachedAtlas: WorldAtlasCache | null = null;

function computeRings(geometry: Polygon | MultiPolygon): {
  rings: Array<Array<[number, number]>>;
  bbox: { minLon: number; maxLon: number; minLat: number; maxLat: number };
} {
  const rings: Array<Array<[number, number]>> = [];
  let minLon = 180;
  let maxLon = -180;
  let minLat = 90;
  let maxLat = -90;

  const pushRing = (ring: Position[]) => {
    const out: Array<[number, number]> = [];
    for (const pt of ring) {
      const lon = pt[0];
      const lat = pt[1];
      out.push([lon, lat]);
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
    rings.push(out);
  };

  if (geometry.type === 'Polygon') {
    for (const ring of geometry.coordinates) pushRing(ring);
  } else if (geometry.type === 'MultiPolygon') {
    for (const poly of geometry.coordinates) {
      for (const ring of poly) pushRing(ring);
    }
  }

  return { rings, bbox: { minLon, maxLon, minLat, maxLat } };
}

/**
 * Loads and caches real Natural Earth 1:50m country polygons and internal borders
 * locally from the bundled `world-atlas` package (zero external network fetches).
 */
export function getWorldAtlas(): WorldAtlasCache {
  if (cachedAtlas) return cachedAtlas;

  const topo = countries50m as unknown as Topology<{
    countries: GeometryCollection<{ name?: string }>;
  }>;

  const fc = feature(topo, topo.objects.countries) as unknown as FeatureCollection<
    Polygon | MultiPolygon,
    { name?: string }
  >;

  const borderLines = mesh(
    topo,
    topo.objects.countries,
    (a, b) => a !== b
  ) as unknown as MultiLineString;

  const countries: WorldCountryFeature[] = [];
  for (const f of fc.features) {
    if (!f.geometry) continue;
    const { rings, bbox } = computeRings(f.geometry);
    countries.push({
      id: String(f.id ?? f.properties?.name ?? countries.length),
      name: f.properties?.name ?? 'Unknown',
      rings,
      bbox,
      geometry: f.geometry,
    });
  }

  cachedAtlas = { countries, borders: borderLines };
  return cachedAtlas;
}

/**
 * Fast ray-casting point-in-ring test (lon, lat) ignoring antimeridian wrap artifacts.
 */
function pointInRing(lon: number, lat: number, ring: Position[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    if (Math.abs(xi - xj) > 180) continue;
    const intersect =
      yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Finds the real country name at a given geographic (lat, lon) coordinate.
 */
export function findCountryAtLatLon(lat: number, lon: number): string | null {
  const { countries } = getWorldAtlas();
  for (const country of countries) {
    if (
      lat < country.bbox.minLat ||
      lat > country.bbox.maxLat ||
      lon < country.bbox.minLon ||
      lon > country.bbox.maxLon
    ) {
      continue;
    }
    const geom = country.geometry;
    if (geom.type === 'Polygon') {
      if (pointInRing(lon, lat, geom.coordinates[0])) return country.name;
    } else if (geom.type === 'MultiPolygon') {
      for (const poly of geom.coordinates) {
        if (pointInRing(lon, lat, poly[0])) return country.name;
      }
    }
  }
  return null;
}
