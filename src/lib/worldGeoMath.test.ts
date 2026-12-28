import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSubsolarPoint,
  computeTerminatorCurve,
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

test('computeSubsolarPoint and computeTerminatorCurve reflect UTC solar position', () => {
  const decNoon = new Date('2026-12-21T12:00:00Z');
  const subDec = computeSubsolarPoint(decNoon);
  assert.ok(subDec.lat < -22 && subDec.lat >= -23.44);
  assert.ok(Math.abs(subDec.lon) < 0.1);

  const juneSix = new Date('2026-06-21T06:00:00Z');
  const subJun = computeSubsolarPoint(juneSix);
  assert.ok(subJun.lat > 22 && subJun.lat <= 23.44);
  assert.ok(Math.abs(subJun.lon - 90) < 0.1);

  const curve = computeTerminatorCurve(subDec.lat, subDec.lon, 36);
  assert.equal(curve.length, 37);
  assert.equal(curve[0].lon, -180);
  assert.equal(curve[36].lon, 180);
  assert.ok(curve.every((pt) => pt.lat >= -90 && pt.lat <= 90));
});

test('computeCubicBezierArc3D produces elevated curve above sphere surface without NaN', async () => {
  const { computeCubicBezierArc3D } = await import('./worldGeoMath');
  const radius = 1.6;
  const arc = computeCubicBezierArc3D(39.04, -77.49, 11.5564, 104.9282, radius, 24);
  assert.equal(arc.points.length, 25);

  const startMag = Math.hypot(arc.start.x, arc.start.y, arc.start.z);
  const endMag = Math.hypot(arc.end.x, arc.end.y, arc.end.z);
  assert.ok(Math.abs(startMag - radius) < 1e-5);
  assert.ok(Math.abs(endMag - radius) < 1e-5);

  const mid = arc.points[12];
  const midMag = Math.hypot(mid.x, mid.y, mid.z);
  assert.ok(midMag > radius * 1.15);

  // Antipodal coordinates should still stay finite and elevated
  const anti = computeCubicBezierArc3D(0, 0, 0, 180, radius, 16);
  assert.ok(anti.points.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)));
  assert.ok(Math.hypot(anti.points[8].x, anti.points[8].y, anti.points[8].z) > radius);
});

