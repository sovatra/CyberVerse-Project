import test from 'node:test';
import assert from 'node:assert/strict';
import { CS_CAREER_PATHS, CS_TOOLS_CATALOG } from './csCareerData';
import {
  CS_QUIZ_BANK,
  getBestScoreByTrack,
  getQuizQuestions,
  getReadinessTierCopy,
  scoreQuizAttempt,
  type QuizAttemptRecord,
} from './csQuizEngine';

test('CS_QUIZ_BANK covers all 12 career tracks with 3 difficulty levels and valid options', () => {
  assert.equal(CS_QUIZ_BANK.length, 36);
  const validToolIds = new Set(CS_TOOLS_CATALOG.map((t) => t.id));
  const seenIds = new Set<string>();

  for (const q of CS_QUIZ_BANK) {
    assert.equal(seenIds.has(q.id), false, `Duplicate question id: ${q.id}`);
    seenIds.add(q.id);
    assert.equal(q.options.length, 4, `Question ${q.id} must have 4 options`);
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3);
    assert.ok(q.questionEn.trim().length > 10);
    assert.ok(q.questionKm.trim().length > 10);
    assert.ok(q.explanationEn.trim().length > 10);
    assert.ok(q.explanationKm.trim().length > 10);
    if (q.linkedTool) {
      assert.ok(validToolIds.has(q.linkedTool), `Invalid tool ${q.linkedTool} on ${q.id}`);
    }
    const uniqueEn = new Set(q.options.map((o) => o.labelEn));
    assert.equal(uniqueEn.size, 4, `Duplicate option label in ${q.id}`);
  }

  for (const career of CS_CAREER_PATHS) {
    const qs = CS_QUIZ_BANK.filter((q) => q.trackId === career.id);
    assert.equal(qs.length, 3, `Expected 3 questions for track ${career.id}`);
    const diffs = new Set(qs.map((q) => q.difficulty));
    assert.deepEqual(
      ['foundations', 'intermediate', 'advanced'].every((d) => diffs.has(d as 'foundations')),
      true,
      `Missing difficulty tier for ${career.id}`
    );
  }
});

test('getQuizQuestions filters accurately and shuffles deterministically with seed', () => {
  const secOnly = getQuizQuestions({ trackId: 'security', difficulty: 'all', count: 5, seed: 42 });
  assert.equal(secOnly.length, 3);
  assert.ok(secOnly.every((q) => q.trackId === 'security'));

  const advOnly = getQuizQuestions({ trackId: 'all', difficulty: 'advanced', count: 6, seed: 7 });
  assert.equal(advOnly.length, 6);
  assert.ok(advOnly.every((q) => q.difficulty === 'advanced'));

  const runA = getQuizQuestions({ trackId: 'all', difficulty: 'all', count: 8, seed: 99 });
  const runB = getQuizQuestions({ trackId: 'all', difficulty: 'all', count: 8, seed: 99 });
  assert.deepEqual(
    runA.map((q) => q.id),
    runB.map((q) => q.id)
  );
});

test('scoreQuizAttempt computes score, readiness tiers, track breakdown, and missed tools', () => {
  const sample = [
    CS_QUIZ_BANK.find((q) => q.id === 'sw-1')!,
    CS_QUIZ_BANK.find((q) => q.id === 'sec-1')!,
    CS_QUIZ_BANK.find((q) => q.id === 'net-1')!,
    CS_QUIZ_BANK.find((q) => q.id === 'cld-2')!,
  ];

  const allRight = scoreQuizAttempt(sample, {
    'sw-1': 0,
    'sec-1': 1,
    'net-1': 1,
    'cld-2': 1,
  });
  assert.equal(allRight.correctCount, 4);
  assert.equal(allRight.scorePct, 100);
  assert.equal(allRight.tier, 'ready');
  assert.equal(allRight.missedTools.length, 0);

  const half = scoreQuizAttempt(sample, {
    'sw-1': 0,
    'sec-1': 1,
    'net-1': 0, // wrong -> chmod-subnet
    'cld-2': 0, // wrong -> chmod-subnet (deduped)
  });
  assert.equal(half.correctCount, 2);
  assert.equal(half.scorePct, 50);
  assert.equal(half.tier, 'building');
  assert.deepEqual(half.missedTools, ['chmod-subnet']);
  assert.equal(half.byTrack.length, 4);
  assert.ok(getReadinessTierCopy('ready', 'km').title.includes('Job-Ready'));
  assert.ok(getReadinessTierCopy('developing', 'en').title.includes('Developing'));
});

test('getBestScoreByTrack returns highest score per track from attempt history', () => {
  const history: QuizAttemptRecord[] = [
    {
      id: '1',
      completedAt: '2026-12-25T00:00:00Z',
      trackId: 'security',
      difficulty: 'all',
      correctCount: 1,
      totalCount: 3,
      scorePct: 33,
      durationSec: 22,
    },
    {
      id: '2',
      completedAt: '2026-12-25T00:05:00Z',
      trackId: 'security',
      difficulty: 'all',
      correctCount: 3,
      totalCount: 3,
      scorePct: 100,
      durationSec: 18,
    },
    {
      id: '3',
      completedAt: '2026-12-25T00:10:00Z',
      trackId: 'all',
      difficulty: 'intermediate',
      correctCount: 5,
      totalCount: 8,
      scorePct: 63,
      durationSec: 65,
    },
  ];
  const best = getBestScoreByTrack(history);
  assert.equal(best.security, 100);
  assert.equal(best.all, 63);
  assert.equal(best.software, undefined);
});
