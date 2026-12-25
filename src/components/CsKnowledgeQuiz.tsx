import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  HelpCircle,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  CS_CAREER_PATHS,
  CS_TOOLS_CATALOG,
  type CsToolTabId,
  type CsTrackId,
} from '../lib/csCareerData';
import {
  CS_QUIZ_BANK,
  getBestScoreByTrack,
  getQuizQuestions,
  getReadinessTierCopy,
  scoreQuizAttempt,
  type CsQuizQuestion,
  type QuizAttemptRecord,
  type QuizDifficulty,
} from '../lib/csQuizEngine';
import type { Language } from '../lib/types';

interface CsKnowledgeQuizProps {
  lang: Language;
  preselectedTrack?: CsTrackId | 'all';
  onOpenTool: (toolId: CsToolTabId) => void;
  onInspectCareer: (careerId: CsTrackId) => void;
}

type QuizStage = 'setup' | 'running' | 'results';

const QUIZ_HISTORY_KEY = 'cyberverse_cs_quiz_v1';

function loadQuizHistory(): QuizAttemptRecord[] {
  try {
    const raw = window.localStorage.getItem(QUIZ_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function CsKnowledgeQuiz({
  lang,
  preselectedTrack = 'all',
  onOpenTool,
  onInspectCareer,
}: CsKnowledgeQuizProps) {
  const km = lang === 'km';

  const [stage, setStage] = useState<QuizStage>('setup');
  const [trackId, setTrackId] = useState<CsTrackId | 'all'>(preselectedTrack);
  const [difficulty, setDifficulty] = useState<QuizDifficulty | 'all'>('all');
  const [questionCount, setQuestionCount] = useState<number>(8);

  const [activeQuestions, setActiveQuestions] = useState<CsQuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [showReview, setShowReview] = useState<boolean>(true);
  const [history, setHistory] = useState<QuizAttemptRecord[]>(() => loadQuizHistory());

  useEffect(() => {
    setTrackId(preselectedTrack);
  }, [preselectedTrack]);

  useEffect(() => {
    try {
      window.localStorage.setItem(QUIZ_HISTORY_KEY, JSON.stringify(history.slice(0, 20)));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    if (stage !== 'running') return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage]);

  const bestByTrack = useMemo(() => getBestScoreByTrack(history), [history]);

  const availablePoolCount = useMemo(() => {
    return CS_QUIZ_BANK.filter((q) => {
      if (trackId !== 'all' && q.trackId !== trackId) return false;
      if (difficulty !== 'all' && q.difficulty !== difficulty) return false;
      return true;
    }).length;
  }, [difficulty, trackId]);

  const effectiveCount = Math.min(questionCount, Math.max(1, availablePoolCount));

  const currentQuestion = activeQuestions[currentIdx];
  const selectedAnswerForCurrent = currentQuestion ? answers[currentQuestion.id] : undefined;
  const hasAnsweredCurrent = selectedAnswerForCurrent !== undefined;

  const liveCorrectCount = useMemo(() => {
    return activeQuestions.reduce((sum, q) => sum + (answers[q.id] === q.correctIndex ? 1 : 0), 0);
  }, [activeQuestions, answers]);

  const finalResult = useMemo(() => {
    if (stage !== 'results') return null;
    return scoreQuizAttempt(activeQuestions, answers);
  }, [activeQuestions, answers, stage]);

  const getTrackLabel = (id: CsTrackId | 'all'): string => {
    if (id === 'all') return km ? 'គ្រប់តួនាទីទាំង ១២ (ចម្រុះ)' : 'All 12 CS Roles (Mixed)';
    const c = CS_CAREER_PATHS.find((item) => item.id === id);
    if (!c) return id;
    return km ? c.titleKm : c.titleEn;
  };

  const getDifficultyLabel = (d: QuizDifficulty | 'all'): string => {
    if (d === 'all') return km ? 'គ្រប់កម្រិត' : 'All Levels';
    if (d === 'foundations') return km ? 'មូលដ្ឋានគ្រឹះ' : 'Foundations';
    if (d === 'intermediate') return km ? 'មធ្យម' : 'Intermediate';
    return km ? 'កម្រិតខ្ពស់' : 'Advanced';
  };

  const startQuiz = (customQuestions?: CsQuizQuestion[], customTrack?: CsTrackId | 'all') => {
    const pickedTrack = customTrack ?? trackId;
    const picked =
      customQuestions && customQuestions.length > 0
        ? customQuestions
        : getQuizQuestions({
            trackId: pickedTrack,
            difficulty,
            count: effectiveCount,
            seed: Date.now(),
          });

    if (picked.length === 0) return;
    setActiveQuestions(picked);
    setAnswers({});
    setCurrentIdx(0);
    setElapsedSec(0);
    setStage('running');
  };

  const handleSelectOption = (optionIndex: number) => {
    if (!currentQuestion || hasAnsweredCurrent) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIndex }));
  };

  const handleNextOrFinish = () => {
    if (!currentQuestion || !hasAnsweredCurrent) return;
    if (currentIdx < activeQuestions.length - 1) {
      setCurrentIdx((prev) => prev + 1);
      return;
    }

    const result = scoreQuizAttempt(activeQuestions, answers);
    const record: QuizAttemptRecord = {
      id: `QZ-${Date.now()}`,
      completedAt: new Date().toISOString(),
      trackId,
      difficulty,
      correctCount: result.correctCount,
      totalCount: result.totalCount,
      scorePct: result.scorePct,
      durationSec: elapsedSec,
    };
    setHistory((prev) => [record, ...prev].slice(0, 20));
    setStage('results');
  };

  // Keyboard shortcuts during quiz (1-4 to pick option, Enter for Next/Finish)
  useEffect(() => {
    if (stage !== 'running' || !currentQuestion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (!hasAnsweredCurrent && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number.parseInt(e.key, 10) - 1;
        setAnswers((prev) => ({ ...prev, [currentQuestion.id]: idx }));
      } else if (hasAnsweredCurrent && e.key === 'Enter') {
        e.preventDefault();
        if (currentIdx < activeQuestions.length - 1) {
          setCurrentIdx((prev) => prev + 1);
        } else {
          const result = scoreQuizAttempt(activeQuestions, answers);
          const record: QuizAttemptRecord = {
            id: `QZ-${Date.now()}`,
            completedAt: new Date().toISOString(),
            trackId,
            difficulty,
            correctCount: result.correctCount,
            totalCount: result.totalCount,
            scorePct: result.scorePct,
            durationSec: elapsedSec,
          };
          setHistory((prev) => [record, ...prev].slice(0, 20));
          setStage('results');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeQuestions, answers, currentIdx, currentQuestion, difficulty, elapsedSec, hasAnsweredCurrent, stage, trackId]);

  const handleRetryMissed = () => {
    if (!finalResult) return;
    const missed = activeQuestions.filter((q) => finalResult.missedQuestionIds.includes(q.id));
    if (missed.length > 0) {
      startQuiz(missed, trackId);
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    try {
      window.localStorage.removeItem(QUIZ_HISTORY_KEY);
    } catch {
      // Ignore storage error
    }
  };

  /* ── SETUP STAGE ── */
  if (stage === 'setup') {
    const avgScore =
      history.length > 0
        ? Math.round(history.reduce((s, r) => s + r.scorePct, 0) / history.length)
        : null;

    return (
      <section className="space-y-5">
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Quiz Builder */}
          <div className="space-y-5 rounded-2xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6 xl:col-span-8">
            <div>
              <p className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-emerald-400">
                <Target className="h-4 w-4" />
                <span>
                  {km
                    ? `តេស្តវាស់សមត្ថភាព · ${CS_QUIZ_BANK.length} សំណួរបច្ចេកទេសពិត`
                    : `ROLE READINESS ASSESSMENT · ${CS_QUIZ_BANK.length} REAL QUESTIONS`}
                </span>
              </p>
              <h2 className="mt-1.5 font-display text-xl font-bold text-slate-50">
                {km
                  ? 'សាកល្បងចំណេះដឹង Computer Science របស់អ្នកតាមតួនាទីការងារ'
                  : 'Test Your Readiness Across Real Tech Careers'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                {km
                  ? 'ជ្រើសរើសតួនាទី និងកម្រិតលំបាក។ ក្រោយឆ្លើយសំណួរនីមួយៗ ប្រព័ន្ធនឹងពន្យល់មូលហេតុភ្លាមៗ និងណែនាំឧបករណ៍ CS ពាក់ព័ន្ធដើម្បីអនុវត្តបន្ថែម។'
                  : 'Choose a target career or a mixed readiness check. Every question includes an instant explanation and links directly to the matching live CS tool when you want hands-on practice.'}
              </p>
            </div>

            {/* Role Selector */}
            <div className="space-y-2.5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {km ? '១. ជ្រើសរើសតួនាទីការងារ' : '1. Select Career Track'}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setTrackId('all')}
                  aria-pressed={trackId === 'all'}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors sm:col-span-2 lg:col-span-3 ${
                    trackId === 'all'
                      ? 'border-emerald-500/60 bg-emerald-950/30 text-emerald-200'
                      : 'border-slate-800 bg-[#090C12] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="truncate font-semibold">
                    {km ? 'គ្រប់តួនាទី (ចម្រុះ)' : 'All 12 Roles (Mix)'}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] tabular-nums text-cyan-400">
                    {bestByTrack.all !== undefined ? `${bestByTrack.all}%` : '36'}
                  </span>
                </button>

                {CS_CAREER_PATHS.map((career) => {
                  const active = trackId === career.id;
                  const best = bestByTrack[career.id];
                  return (
                    <button
                      key={career.id}
                      type="button"
                      onClick={() => setTrackId(career.id)}
                      aria-pressed={active}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                        active
                          ? 'border-emerald-500/60 bg-emerald-950/30 text-emerald-200'
                          : 'border-slate-800 bg-[#090C12] text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className="truncate">{km ? career.titleKm : career.titleEn}</span>
                      <span
                        className={`shrink-0 font-mono text-[11px] tabular-nums ${
                          best !== undefined ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      >
                        {best !== undefined ? `${best}%` : '3'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty & Count */}
            <div className="grid grid-cols-1 gap-4 border-t border-slate-800/90 pt-4 sm:grid-cols-2">
              <div className="space-y-2">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {km ? '២. កម្រិតលំបាក' : '2. Difficulty Level'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(['all', 'foundations', 'intermediate', 'advanced'] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficulty(level)}
                      aria-pressed={difficulty === level}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        difficulty === level
                          ? 'bg-emerald-500 font-semibold text-slate-950'
                          : 'border border-slate-800 bg-[#090C12] text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      {getDifficultyLabel(level)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {km ? '៣. ចំនួនសំណួរ' : '3. Question Count'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[3, 5, 8, 12].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setQuestionCount(num)}
                      aria-pressed={questionCount === num}
                      className={`rounded-lg px-3 py-1.5 font-mono text-xs font-medium tabular-nums transition-colors ${
                        questionCount === num
                          ? 'bg-cyan-500 font-semibold text-slate-950'
                          : 'border border-slate-800 bg-[#090C12] text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {km
                    ? `សំណួរដែលអាចប្រើបាន៖ ${availablePoolCount} · នឹងចាប់ផ្តើម ${effectiveCount} សំណួរ`
                    : `${availablePoolCount} matching questions available · starting ${effectiveCount}`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/90 pt-4">
              <p className="text-xs text-slate-400">
                {km
                  ? 'គន្លឹះ៖ ចុចលេខ 1–4 ដើម្បីជ្រើសចម្លើយ និង Enter ដើម្បីទៅសំណួរបន្ទាប់។'
                  : 'Shortcut: press keys 1–4 to answer and Enter for Next.'}
              </p>
              <button
                type="button"
                disabled={availablePoolCount === 0}
                onClick={() => startQuiz()}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play className="h-4 w-4 shrink-0" />
                <span>
                  {km ? `ចាប់ផ្តើមតេស្ត (${effectiveCount} សំណួរ)` : `Start Quiz (${effectiveCount} Qs)`}
                </span>
              </button>
            </div>
          </div>

          {/* Right Summary: Attempt History */}
          <aside className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-[#0E131B] p-5 xl:col-span-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-display text-sm font-bold text-slate-50">
                  <Award className="h-4 w-4 text-cyan-400" />
                  <span>{km ? 'ប្រវត្តិលទ្ធផលតេស្ត' : 'Your Quiz Progress'}</span>
                </h3>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-500 hover:bg-slate-800 hover:text-slate-200"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>{km ? 'សម្អាត' : 'Clear'}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-slate-800 bg-[#090C12] p-3">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    {km ? 'ចំនួនដងតេស្ត' : 'Attempts'}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-50">
                    {history.length}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#090C12] p-3">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    {km ? 'មធ្យមភាគពិន្ទុ' : 'Avg Score'}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-400">
                    {avgScore !== null ? `${avgScore}%` : '—'}
                  </p>
                </div>
              </div>

              {history.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 bg-[#090C12] p-4 text-center text-xs text-slate-500">
                  <HelpCircle className="mx-auto mb-1.5 h-5 w-5 text-slate-600" />
                  <p>
                    {km
                      ? 'មិនទាន់មានលទ្ធផលតេស្តទេ។ សាកល្បងតេស្តលើកដំបូងរបស់អ្នកឥឡូវនេះ!'
                      : 'No attempts saved yet. Start your first readiness check to track scores per role.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {history.slice(0, 6).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#090C12] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-200">
                          {getTrackLabel(item.trackId)}
                        </p>
                        <p className="font-mono text-[10px] text-slate-500 tabular-nums">
                          {getDifficultyLabel(item.difficulty)} · {item.correctCount}/{item.totalCount} ·{' '}
                          {formatDuration(item.durationSec)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-sm font-bold tabular-nums ${
                          item.scorePct >= 80
                            ? 'text-emerald-400'
                            : item.scorePct >= 55
                              ? 'text-cyan-400'
                              : 'text-amber-400'
                        }`}
                      >
                        {item.scorePct}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      </section>
    );
  }

  /* ── RUNNING QUIZ STAGE ── */
  if (stage === 'running' && currentQuestion) {
    const progressPct = Math.round(((currentIdx + (hasAnsweredCurrent ? 1 : 0)) / activeQuestions.length) * 100);
    const linkedToolMeta = currentQuestion.linkedTool
      ? CS_TOOLS_CATALOG.find((t) => t.id === currentQuestion.linkedTool)
      : undefined;
    const isCorrect = selectedAnswerForCurrent === currentQuestion.correctIndex;

    return (
      <section className="mx-auto max-w-4xl space-y-5">
        <div className="rounded-2xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
          {/* Header Progress Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-400">
              <span className="font-semibold text-emerald-400 tabular-nums">
                {km
                  ? `សំណួរទី ${currentIdx + 1} / ${activeQuestions.length}`
                  : `Q ${currentIdx + 1} / ${activeQuestions.length}`}
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-cyan-400">{getTrackLabel(currentQuestion.trackId)}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>{getDifficultyLabel(currentQuestion.difficulty)}</span>
            </div>

            <div className="flex items-center gap-3 text-slate-300 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                {liveCorrectCount}
              </span>
              <span className="inline-flex items-center gap-1 text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                {formatDuration(elapsedSec)}
              </span>
              <button
                type="button"
                onClick={() => setStage('setup')}
                className="rounded-md border border-slate-700 px-2 py-0.5 text-[11px] text-slate-400 hover:text-slate-100"
              >
                {km ? 'ចាកចេញ' : 'Exit'}
              </button>
            </div>
          </div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Question Text */}
          <h2 className="mt-6 font-display text-lg font-bold leading-snug text-slate-50 sm:text-xl">
            {km ? currentQuestion.questionKm : currentQuestion.questionEn}
          </h2>
          {km && (
            <p className="mt-1.5 text-xs text-slate-400">{currentQuestion.questionEn}</p>
          )}

          {/* Answer Options */}
          <div className="mt-5 space-y-2.5">
            {currentQuestion.options.map((opt, idx) => {
              const chosen = selectedAnswerForCurrent === idx;
              const isAnswer = idx === currentQuestion.correctIndex;
              let stateClass =
                'border-slate-800 bg-[#090C12] text-slate-200 hover:border-slate-600 hover:bg-[#131A26]';
              if (hasAnsweredCurrent) {
                if (isAnswer) {
                  stateClass = 'border-emerald-500/70 bg-emerald-950/35 text-emerald-100';
                } else if (chosen) {
                  stateClass = 'border-rose-500/70 bg-rose-950/35 text-rose-100';
                } else {
                  stateClass = 'border-slate-800/70 bg-[#090C12]/60 text-slate-500';
                }
              }

              return (
                <button
                  key={opt.labelEn}
                  type="button"
                  disabled={hasAnsweredCurrent}
                  onClick={() => handleSelectOption(idx)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition-colors ${stateClass}`}
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-slate-900 font-mono text-xs font-semibold tabular-nums text-slate-300">
                    {idx + 1}
                  </span>
                  <span className="flex-1 leading-relaxed">{km ? opt.labelKm : opt.labelEn}</span>
                  {hasAnsweredCurrent && isAnswer && (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  )}
                  {hasAnsweredCurrent && chosen && !isAnswer && (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant Feedback & Tool Practice Link */}
          {hasAnsweredCurrent && (
            <div
              className={`mt-5 space-y-3 rounded-xl border p-4 ${
                isCorrect
                  ? 'border-emerald-500/40 bg-emerald-950/20'
                  : 'border-amber-500/40 bg-amber-950/20'
              }`}
            >
              <div className="flex items-center gap-2 font-display text-sm font-bold">
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span className="text-emerald-300">
                      {km ? 'ចម្លើយត្រឹមត្រូវ!' : 'Correct!'}
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 text-rose-400" />
                    <span className="text-amber-300">
                      {km ? 'មិនទាន់ត្រូវទេ — អានការពន្យល់ខាងក្រោម' : 'Not quite — here is why'}
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs leading-relaxed text-slate-200">
                {km ? currentQuestion.explanationKm : currentQuestion.explanationEn}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {linkedToolMeta && currentQuestion.linkedTool ? (
                  <button
                    type="button"
                    onClick={() => onOpenTool(currentQuestion.linkedTool!)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-[#090C12] px-3 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500 hover:text-slate-950"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    <span>
                      {km
                        ? `អនុវត្តផ្ទាល់៖ ${linkedToolMeta.shortKm}`
                        : `Practice in ${linkedToolMeta.shortEn}`}
                    </span>
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={handleNextOrFinish}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  <span>
                    {currentIdx < activeQuestions.length - 1
                      ? km
                        ? 'សំណួរបន្ទាប់'
                        : 'Next Question'
                      : km
                        ? 'មើលលទ្ធផលសរុប'
                        : 'View Results'}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  /* ── RESULTS STAGE ── */
  if (stage === 'results' && finalResult) {
    const tierCopy = getReadinessTierCopy(finalResult.tier, lang);
    const tierColor =
      finalResult.tier === 'ready'
        ? 'text-emerald-400'
        : finalResult.tier === 'developing'
          ? 'text-cyan-400'
          : 'text-amber-400';

    return (
      <section className="space-y-5">
        <div className="rounded-2xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Sparkles className={`h-4 w-4 ${tierColor}`} />
                <span>{getTrackLabel(trackId)}</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="tabular-nums">{formatDuration(elapsedSec)}</span>
              </p>
              <h2 className={`font-display text-2xl font-bold ${tierColor}`}>{tierCopy.title}</h2>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-300">{tierCopy.advice}</p>
            </div>

            <div className="shrink-0 rounded-2xl border border-slate-800 bg-[#090C12] px-6 py-4 text-center">
              <p className={`font-mono text-4xl font-bold tabular-nums ${tierColor}`}>
                {finalResult.scorePct}%
              </p>
              <p className="mt-1 font-mono text-xs tabular-nums text-slate-400">
                {finalResult.correctCount} / {finalResult.totalCount}{' '}
                {km ? 'ចម្លើយត្រឹមត្រូវ' : 'correct'}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5 border-t border-slate-800/90 pt-4">
            <button
              type="button"
              onClick={() => startQuiz()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{km ? 'តេស្តម្តងទៀត' : 'Retake Quiz'}</span>
            </button>

            {finalResult.missedQuestionIds.length > 0 && (
              <button
                type="button"
                onClick={handleRetryMissed}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-950/20 px-4 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500 hover:text-slate-950"
              >
                <span>
                  {km
                    ? `សាកល្បងសំណួរខុស (${finalResult.missedQuestionIds.length})`
                    : `Retry Missed (${finalResult.missedQuestionIds.length})`}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setStage('setup')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#090C12] px-4 py-2 text-xs font-medium text-slate-200 hover:border-slate-500"
            >
              <span>{km ? 'ជ្រើសរើសតួនាទីផ្សេង' : 'Choose Another Role'}</span>
            </button>
          </div>
        </div>

        {/* Breakdown & Recommended Tools */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="rounded-2xl border border-slate-800 bg-[#0E131B] p-5 xl:col-span-7">
            <h3 className="font-display text-sm font-bold text-slate-50">
              {km ? 'ពិន្ទុបែងចែកតាមតួនាទី' : 'Score Breakdown by Role'}
            </h3>
            <div className="mt-3 space-y-3">
              {finalResult.byTrack.map((item) => (
                <div key={item.trackId} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => onInspectCareer(item.trackId)}
                      className="truncate font-medium text-slate-200 hover:text-emerald-300"
                    >
                      {getTrackLabel(item.trackId)}
                    </button>
                    <span className="shrink-0 font-mono tabular-nums text-slate-300">
                      {item.correct}/{item.total} ({item.pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${
                        item.pct >= 80
                          ? 'bg-emerald-500'
                          : item.pct >= 55
                            ? 'bg-cyan-500'
                            : 'bg-amber-500'
                      }`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0E131B] p-5 xl:col-span-5">
            <h3 className="flex items-center gap-2 font-display text-sm font-bold text-slate-50">
              <Wrench className="h-4 w-4 text-cyan-400" />
              <span>{km ? 'ឧបករណ៍ CS ណែនាំឱ្យអនុវត្តបន្ថែម' : 'Recommended Tools to Practice'}</span>
            </h3>
            {finalResult.missedTools.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-emerald-300">
                {km
                  ? 'អស្ចារ្យ! អ្នកមិនមានសំណួរខុសដែលត្រូវការអនុវត្តឧបករណ៍បន្ថែមទេ។'
                  : 'Great work — no missed tool-linked questions in this round!'}
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {finalResult.missedTools.map((toolId) => {
                  const meta = CS_TOOLS_CATALOG.find((t) => t.id === toolId);
                  if (!meta) return null;
                  return (
                    <button
                      key={toolId}
                      type="button"
                      onClick={() => onOpenTool(toolId)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-cyan-500/35 bg-[#090C12] px-3.5 py-2.5 text-left text-xs transition-colors hover:border-cyan-400"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-cyan-300">
                          {km ? meta.titleKm : meta.titleEn}
                        </p>
                        <p className="truncate text-[11px] text-slate-400">
                          {km ? meta.shortKm : meta.shortEn}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-cyan-400" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Full Review Accordion */}
        <div className="rounded-2xl border border-slate-800 bg-[#0E131B] p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-slate-50">
              {km ? 'ពិនិត្យចម្លើយទាំងអស់ឡើងវិញ' : 'Answer Review'}
            </h3>
            <button
              type="button"
              onClick={() => setShowReview((prev) => !prev)}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              {showReview ? (km ? 'លាក់' : 'Hide') : km ? 'បង្ហាញ' : 'Show'}
            </button>
          </div>

          {showReview && (
            <div className="mt-4 space-y-3">
              {activeQuestions.map((q, idx) => {
                const chosen = answers[q.id];
                const ok = chosen === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className={`rounded-xl border p-4 text-xs ${
                      ok
                        ? 'border-emerald-500/30 bg-emerald-950/15'
                        : 'border-rose-500/30 bg-rose-950/15'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-slate-100">
                        <span className="mr-1.5 font-mono text-slate-400">{idx + 1}.</span>
                        {km ? q.questionKm : q.questionEn}
                      </p>
                      {ok ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                      )}
                    </div>
                    <p className="mt-2 text-emerald-300">
                      <strong>{km ? 'ចម្លើយត្រឹមត្រូវ៖ ' : 'Correct answer: '}</strong>
                      {km ? q.options[q.correctIndex].labelKm : q.options[q.correctIndex].labelEn}
                    </p>
                    {!ok && chosen !== undefined && (
                      <p className="mt-1 text-rose-300">
                        <strong>{km ? 'ចម្លើយរបស់អ្នក៖ ' : 'Your answer: '}</strong>
                        {km ? q.options[chosen].labelKm : q.options[chosen].labelEn}
                      </p>
                    )}
                    <p className="mt-1.5 leading-relaxed text-slate-300">
                      {km ? q.explanationKm : q.explanationEn}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  }

  return null;
}
