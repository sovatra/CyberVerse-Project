import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_SEASON_PREFS,
  detectCambodiaSeason,
  detectWorldSeason,
  normalizeSeasonPreferences,
  resolveActiveSeasonId,
  resolveParticleMode,
  SEASON_CATALOG,
} from './seasonEngine.ts';

test('detectCambodiaSeason maps Asia/Phnom_Penh months accurately', () => {
  assert.equal(detectCambodiaSeason(new Date('2026-01-15T06:00:00Z')), 'kh-cool');
  assert.equal(detectCambodiaSeason(new Date('2026-02-20T06:00:00Z')), 'kh-cool');
  assert.equal(detectCambodiaSeason(new Date('2026-11-10T06:00:00Z')), 'kh-cool');
  assert.equal(detectCambodiaSeason(new Date('2026-12-28T06:00:00Z')), 'kh-cool');

  assert.equal(detectCambodiaSeason(new Date('2026-03-10T06:00:00Z')), 'kh-hot');
  assert.equal(detectCambodiaSeason(new Date('2026-04-14T06:00:00Z')), 'kh-hot');
  assert.equal(detectCambodiaSeason(new Date('2026-05-25T06:00:00Z')), 'kh-hot');

  assert.equal(detectCambodiaSeason(new Date('2026-06-05T06:00:00Z')), 'kh-monsoon');
  assert.equal(detectCambodiaSeason(new Date('2026-08-18T06:00:00Z')), 'kh-monsoon');
  assert.equal(detectCambodiaSeason(new Date('2026-10-30T06:00:00Z')), 'kh-monsoon');
});

test('detectCambodiaSeason respects UTC+7 boundary rollover into Nov and Mar', () => {
  assert.equal(detectCambodiaSeason(new Date('2026-02-28T20:00:00Z')), 'kh-hot');
  assert.equal(detectCambodiaSeason(new Date('2026-10-31T20:00:00Z')), 'kh-cool');
});

test('detectWorldSeason handles Northern and Southern hemispheres', () => {
  assert.equal(detectWorldSeason(new Date('2026-04-10T00:00:00Z'), false), 'world-spring');
  assert.equal(detectWorldSeason(new Date('2026-07-10T00:00:00Z'), false), 'world-summer');
  assert.equal(detectWorldSeason(new Date('2026-10-10T00:00:00Z'), false), 'world-autumn');
  assert.equal(detectWorldSeason(new Date('2026-12-28T00:00:00Z'), false), 'world-winter');
  assert.equal(detectWorldSeason(new Date('2026-12-28T00:00:00Z'), true), 'world-summer');
});

test('resolveActiveSeasonId and resolveParticleMode respect overrides and density', () => {
  const decDate = new Date('2026-12-28T06:00:00Z');
  assert.equal(resolveActiveSeasonId(DEFAULT_SEASON_PREFS, decDate), 'kh-cool');
  assert.equal(
    resolveActiveSeasonId({ ...DEFAULT_SEASON_PREFS, mode: 'auto-world' }, decDate),
    'world-winter'
  );
  assert.equal(
    resolveActiveSeasonId(
      { ...DEFAULT_SEASON_PREFS, mode: 'manual', manualSeason: 'world-spring' },
      decDate
    ),
    'world-spring'
  );

  assert.equal(SEASON_CATALOG['world-spring'].particleMode, 'petals');
  assert.equal(SEASON_CATALOG['world-autumn'].particleMode, 'leaves');

  const monsoon = SEASON_CATALOG['kh-monsoon'];
  assert.equal(resolveParticleMode(monsoon, DEFAULT_SEASON_PREFS), 'rain');
  assert.equal(
    resolveParticleMode(monsoon, { ...DEFAULT_SEASON_PREFS, snowOverride: true }),
    'snow'
  );
  assert.equal(
    resolveParticleMode(monsoon, { ...DEFAULT_SEASON_PREFS, particleDensity: 0 }),
    'off'
  );
  assert.equal(
    resolveParticleMode(monsoon, { ...DEFAULT_SEASON_PREFS, particlesEnabled: false }),
    'off'
  );
});

test('normalizeSeasonPreferences clamps sliders and sanitizes invalid values', () => {
  assert.deepEqual(normalizeSeasonPreferences(null), DEFAULT_SEASON_PREFS);
  assert.deepEqual(
    normalizeSeasonPreferences({
      mode: 'unknown',
      manualSeason: 'invalid',
      snowOverride: 1,
      particlesEnabled: false,
      particleDensity: 185,
      windDrift: -250,
      snowAccumulation: false,
    }),
    {
      mode: 'auto-kh',
      manualSeason: 'kh-cool',
      snowOverride: true,
      particlesEnabled: false,
      particleDensity: 100,
      windDrift: -100,
      snowAccumulation: false,
    }
  );
});
