import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildHeatHotspots,
  classifyContinent,
  computeContinentHeatmap,
  intensityToRgba,
  intensityToTier,
} from './geoHeatmap.ts';
import { INITIAL_GEO_VECTORS } from './geoTelemetry.ts';
import type { GeoAttackVector } from './types.ts';

test('classifyContinent maps countries and fallback coordinates accurately', () => {
  assert.equal(classifyContinent(52.37, 4.9, 'Netherlands'), 'europe');
  assert.equal(classifyContinent(39.04, -77.49, 'United States'), 'north-america');
  assert.equal(classifyContinent(-23.55, -46.63, 'Brazil'), 'south-america');
  assert.equal(classifyContinent(11.56, 104.93, 'Cambodia'), 'asia');
  assert.equal(classifyContinent(-33.87, 151.21, 'Australia'), 'oceania');
  assert.equal(classifyContinent(6.52, 3.38, 'Nigeria'), 'africa');

  // Coordinate-only fallbacks
  assert.equal(classifyContinent(45, -100), 'north-america');
  assert.equal(classifyContinent(-20, -60), 'south-america');
  assert.equal(classifyContinent(50, 15), 'europe');
  assert.equal(classifyContinent(0, 20), 'africa');
  assert.equal(classifyContinent(25, 105), 'asia');
  assert.equal(classifyContinent(-25, 135), 'oceania');
});

test('computeContinentHeatmap handles empty vector list cleanly', () => {
  const result = computeContinentHeatmap([]);
  assert.equal(result.length, 6);
  for (const row of result) {
    assert.equal(row.vectorCount, 0);
    assert.equal(row.intensity, 0);
    assert.equal(row.tier, 'nominal');
    assert.deepEqual(row.countries, []);
  }
});

test('computeContinentHeatmap aggregates initial vectors and sorts hottest first', () => {
  const metrics = computeContinentHeatmap(INITIAL_GEO_VECTORS);
  assert.equal(metrics.length, 6);

  // North America has the 385 Mbps critical SYN Flood -> hottest continent (intensity = 1)
  assert.equal(metrics[0].id, 'north-america');
  assert.equal(metrics[0].intensity, 1);
  assert.equal(metrics[0].tier, 'critical');
  assert.equal(metrics[0].totalMbps, 385);
  assert.equal(metrics[0].criticalCount, 1);

  const europe = metrics.find((m) => m.id === 'europe');
  assert.ok(europe);
  assert.equal(europe.vectorCount, 2);
  assert.equal(europe.totalMbps, 210);
  assert.deepEqual(europe.countries, ['Germany', 'Netherlands']);

  const africa = metrics.find((m) => m.id === 'africa');
  assert.ok(africa);
  assert.equal(africa.vectorCount, 0);
  assert.equal(africa.tier, 'nominal');

  for (let i = 1; i < metrics.length; i += 1) {
    assert.ok(metrics[i - 1].weightedScore >= metrics[i].weightedScore);
    assert.ok(metrics[i].intensity >= 0 && metrics[i].intensity <= 1);
  }
});

test('buildHeatHotspots normalizes intensities and includes continent metadata', () => {
  const sample: GeoAttackVector[] = [
    INITIAL_GEO_VECTORS[0],
    INITIAL_GEO_VECTORS[1],
    {
      ...INITIAL_GEO_VECTORS[2],
      id: 'GEO-AF1',
      originCountry: 'South Africa',
      originCity: 'Johannesburg',
      sourceLat: -26.2041,
      sourceLon: 28.0473,
      throughputMbps: 110,
      severity: 'high',
    },
  ];

  const hotspots = buildHeatHotspots(sample);
  assert.equal(hotspots.length, 3);
  const maxIntensity = Math.max(...hotspots.map((h) => h.intensity));
  assert.equal(maxIntensity, 1);
  assert.equal(hotspots[2].continentId, 'africa');
  assert.deepEqual(buildHeatHotspots([]), []);
});

test('intensityToRgba and intensityToTier clamp inputs safely', () => {
  assert.equal(intensityToTier(0.95, 2), 'critical');
  assert.equal(intensityToTier(0.6, 1), 'high');
  assert.equal(intensityToTier(0.35, 1), 'moderate');
  assert.equal(intensityToTier(0.15, 1), 'low');
  assert.equal(intensityToTier(0.9, 0), 'nominal');

  const lowColor = intensityToRgba(-0.5, 0.5);
  const highColor = intensityToRgba(2.0, 0.8);
  assert.match(lowColor, /^rgba\(\d+, \d+, \d+, 0\.500\)$/);
  assert.match(highColor, /^rgba\(\d+, \d+, \d+, 0\.800\)$/);
});
