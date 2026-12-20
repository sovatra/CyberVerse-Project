import test from 'node:test';
import assert from 'node:assert/strict';
import {
  equirectToMapXY,
  latLonToVector3Coords,
  mapXYToLatLon,
  sampleGreatCircleLatLon,
  splitAntimeridianSegments,
} from './worldGeoMath';

test('latLonToVector3Coords aligns with Three.js SphereGeometry UV frame', () => {
  const northPole = latLonToVector3Coords(90, 0, 2);
  assert.ok(Math.abs(northPole.x) < 1e-6);
  assert.ok(Math.abs(northPole.y - 2) < 1e-6);
  assert.ok(Math.abs(northPole.z) < 1e-6);

  const primeMeridian = latLonToVector3Coords(0, 0, 1);
  assert.ok(Math.abs(primeMeridian.x - 1) < 1e-6);
  assert.ok(Math.abs(primeMeridian.y) < 1e-6);
  assert.ok(Math.abs(primeMeridian.z) < 1e-6);

  const east90 = latLonToVector3Coords(0, 90, 1);
  assert.ok(Math.abs(east90.x) < 1e-6);
  assert.ok(Math.abs(east90.y) < 1e-6);
  assert.ok(Math.abs(east90.z + 1) < 1e-6);

  // Phnom Penh lies at radius 1.62
  const pnh = latLonToVector3Coords(11.5564, 104.9282, 1.62);
  const mag = Math.hypot(pnh.x, pnh.y, pnh.z);
  assert.ok(Math.abs(mag - 1.62) < 1e-6);
});

test('equirectToMapXY and mapXYToLatLon round-trip accurately', () => {
  const w = 1600;
  const h = 800;
  const pt = equirectToMapXY(11.5564, 104.9282, w, h);
  assert.ok(pt.x > w * 0.7 && pt.x < w * 0.85);
  assert.ok(pt.y > h * 0.35 && pt.y < h * 0.5);

  const inv = mapXYToLatLon(pt.x, pt.y, w, h);
  assert.ok(Math.abs(inv.lat - 11.5564) < 0.05);
  assert.ok(Math.abs(inv.lon - 104.9282) < 0.05);
});

test('sampleGreatCircleLatLon elevates arc at midpoint and anchors endpoints', () => {
  const samples = sampleGreatCircleLatLon(11.5564, 104.9282, 50.1109, 8.6821, 24);
  assert.equal(samples.length, 25);
  assert.ok(Math.abs(samples[0].altitudeScale - 1) < 1e-6);
  assert.ok(Math.abs(samples[24].altitudeScale - 1) < 1e-6);
  assert.ok(samples[12].altitudeScale > 1.1);
});

test('splitAntimeridianSegments splits Pacific crossings cleanly', () => {
  const chunks = splitAntimeridianSegments([
    { lat: 35.6, lon: 140 },
    { lat: 38.0, lon: 170 },
    { lat: 40.0, lon: -165 },
    { lat: 39.0, lon: -77 },
  ]);
  assert.equal(chunks.length, 2);
  assert.equal(chunks[0].length, 2);
  assert.equal(chunks[1].length, 2);
});
