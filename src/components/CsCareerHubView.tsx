import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Circle,
  Code2,
  Compass,
  FileDown,
  FileText,
  GraduationCap,
  Layers,
  MessageSquareText,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  Wrench,
  X,
} from 'lucide-react';
import {
  CS_CAREER_PATHS,
  CS_COURSES,
  CS_TOOLS_CATALOG,
  computeChecklistProgress,
  matchCareersByCourses,
  type CsCareerPath,
  type CsToolTabId,
  type CsTrackId,
} from '../lib/csCareerData';
import { CS_QUIZ_BANK } from '../lib/csQuizEngine';
import {
  buildCsCareerGuidePrintHtml,
  downloadCsCareerGuideVectorPdf,
  printHtmlAsPdfViaIframe,
} from '../lib/csPdfExporter';
import type { Language, NavSection } from '../lib/types';
import { getToolEntry } from '../lib/workspaceCatalog';
import { CsKnowledgeQuiz } from './CsKnowledgeQuiz';
import { CsToolsSuite } from './CsToolsSuite';

interface CsCareerHubViewProps {
  lang: Language;
  studentName?: string;
  onNavigateSection: (section: NavSection) => void;
}

type HubTabId = 'careers' | 'courses' | 'tools' | 'quiz';
type DemandFilter = 'all' | 'Very High' | 'High' | 'Growing';

const SKILL_STORAGE_KEY = 'cyberverse_cs_skills_v1';
const DEFAULT_SELECTED_COURSES = ['dsa', 'web', 'db'];

function loadCompletedSkills(): string[] {
  try {
    const raw = window.localStorage.getItem(SKILL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function CsCareerHubView({
  lang,
  studentName = 'Computer Science Student',
  onNavigateSection,
}: CsCareerHubViewProps) {
  const km = lang === 'km';

  const [activeTab, setActiveTab] = useState<HubTabId>('careers');
  const [selectedCareerId, setSelectedCareerId] = useState<CsTrackId>('software');
  const [activeTool, setActiveTool] = useState<CsToolTabId>('base');
  const [quizTrack, setQuizTrack] = useState<CsTrackId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [demandFilter, setDemandFilter] = useState<DemandFilter>('all');
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>(DEFAULT_SELECTED_COURSES);
  const [completedSkillIds, setCompletedSkillIds] = useState<string[]>(() => loadCompletedSkills());

  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLang, setPreviewLang] = useState<Language>(lang);

  useEffect(() => {
    setPreviewLang(lang);
  }, [lang]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SKILL_STORAGE_KEY, JSON.stringify(completedSkillIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [completedSkillIds]);

  useEffect(() => {
    if (!previewOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewOpen]);

  const totalSkillsCount = useMemo(
    () => CS_CAREER_PATHS.reduce((sum, c) => sum + c.skills.length, 0),
    []
  );
  const overallProgressPct = useMemo(
    () =>
      totalSkillsCount > 0 ? Math.round((completedSkillIds.length / totalSkillsCount) * 100) : 0,
    [completedSkillIds.length, totalSkillsCount]
  );

  const filteredCareers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CS_CAREER_PATHS.filter((career) => {
      if (demandFilter !== 'all' && career.demandLevel !== demandFilter) return false;
      if (!q) return true;
      const haystack = [
        career.titleEn,
        career.titleKm,
        career.taglineEn,
        career.taglineKm,
        career.summaryEn,
        career.summaryKm,
        ...career.languages,
        ...career.frameworksAndTools,
        ...career.courseIds.map((id) => {
          const found = CS_COURSES.find((c) => c.id === id);
          return found ? `${found.labelEn} ${found.labelKm} ${found.shortEn}` : id;
        }),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [demandFilter, searchQuery]);

  const selectedCareer: CsCareerPath = useMemo(() => {
    return (
      CS_CAREER_PATHS.find((c) => c.id === selectedCareerId) ??
      filteredCareers[0] ??
      CS_CAREER_PATHS[0]
    );
  }, [filteredCareers, selectedCareerId]);

  const selectedCareerProgress = useMemo(
    () => computeChecklistProgress(selectedCareer, completedSkillIds),
    [selectedCareer, completedSkillIds]
  );

  const courseMatches = useMemo(
    () => matchCareersByCourses(selectedCourseIds),
    [selectedCourseIds]
  );

  const previewHtml = useMemo(() => {
    if (!previewOpen) return '';
    return buildCsCareerGuidePrintHtml(previewLang, studentName, completedSkillIds);
  }, [completedSkillIds, previewLang, previewOpen, studentName]);

  const toggleSkill = (skillId: string) => {
    setCompletedSkillIds((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId]
    );
  };

  const toggleCourse = (courseId: string) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const handleOpenTool = (toolId: CsToolTabId) => {
    setActiveTool(toolId);
    setActiveTab('tools');
  };

  const handleInspectCareer = (careerId: CsTrackId) => {
    setSelectedCareerId(careerId);
    setActiveTab('careers');
  };

  const handleOpenQuizForRole = (track: CsTrackId | 'all') => {
    setQuizTrack(track);
    setActiveTab('quiz');
  };

  const handleExportVectorPdf = () => {
    const filename = downloadCsCareerGuideVectorPdf(studentName, completedSkillIds);
    setPdfNotice(
      km
        ? `បានទាញយកសៀវភៅ PDF ភាសាអង់គ្លេស (${filename})`
        : `Downloaded English vector PDF (${filename})`
    );
    window.setTimeout(() => setPdfNotice(null), 5000);
  };

  const handlePrintPreviewPdf = () => {
    const html = previewHtml || buildCsCareerGuidePrintHtml(previewLang, studentName, completedSkillIds);
    printHtmlAsPdfViaIframe(html);
  };

  const getDemandClass = (level: CsCareerPath['demandLevel']) => {
    if (level === 'Very High') return 'text-emerald-400';
    if (level === 'High') return 'text-cyan-400';
    return 'text-amber-400';
  };

  const tabs: { id: HubTabId; label: string; count: number; icon: typeof Briefcase }[] = [
    {
      id: 'careers',
      label: km ? 'អាជីពទាំង ១២ & សៀវភៅណែនាំ' : '12 Careers & Guide',
      count: CS_CAREER_PATHS.length,
      icon: Briefcase,
    },
    {
      id: 'courses',
      label: km ? 'ផ្គូផ្គងមុខវិជ្ជាទៅការងារ' : 'Course-to-Job Finder',
      count: selectedCourseIds.length,
      icon: Compass,
    },
    {
      id: 'tools',
      label: km ? 'កញ្ចប់ឧបករណ៍ CS (៩)' : 'Interactive CS Toolkit',
      count: CS_TOOLS_CATALOG.length,
      icon: Wrench,
    },
    {
      id: 'quiz',
      label: km ? 'តេស្តសមត្ថភាពតាមការងារ' : 'Role Readiness Quiz',
      count: CS_QUIZ_BANK.length,
      icon: Target,
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Top Flagship Hero Header */}
      <section className="rounded-2xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
          <div className="max-w-3xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs font-semibold uppercase tracking-wider text-emerald-400">
              <GraduationCap className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{km ? 'មុខងារសំខាន់ · សម្រាប់និស្សិត Computer Science' : 'FLAGSHIP HUB · COMPUTER SCIENCE ACADEMY'}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-cyan-400 tabular-nums">
                {km
                  ? `${CS_CAREER_PATHS.length} ការងារ · ${CS_TOOLS_CATALOG.length} ឧបករណ៍ · ${CS_QUIZ_BANK.length} សំណួរ · PDF`
                  : `${CS_CAREER_PATHS.length} CAREERS · ${CS_TOOLS_CATALOG.length} TOOLS · ${CS_QUIZ_BANK.length}-Q QUIZ · PDF`}
              </span>
            </div>

            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
              {km
                ? 'មគ្គុទ្ទេសក៍អាជីព Computer Science និងឧបករណ៍វិស្វកម្មពិតប្រាកដ'
                : 'Computer Science Career Guide & Engineering Toolkit'}
            </h1>

            <p className="text-sm leading-relaxed text-slate-400">
              {km
                ? 'ស្វែងយល់ឱ្យស៊ីជម្រៅថាមុខវិជ្ជា Computer Science ដែលអ្នកកំពុងសិក្សា ពេលចេញធ្វើការពិតប្រាកដត្រូវនឹងតួនាទីអ្វីខ្លះ។ រួមមានសៀវភៅ PDF ណែនាំអាជីពទាំង ១២ វិថី ប្រាក់ខែប៉ាន់ស្មាន សំណួរសម្ភាសន៍ គម្រោង Portfolio និងឧបករណ៍វិស្វកម្មប្រើបានពិតទាំង ៩។'
                : 'Connect every university Computer Science course to 12 real-world careers with daily responsibilities, salary ranges, interview topics, portfolio projects, a downloadable PDF handbook, and 9 working interactive engineering tools.'}
            </p>

            {/* Flat Inline Telemetry Strip */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs text-slate-300">
              <span className="font-mono tabular-nums">
                <strong className="text-emerald-400">{CS_CAREER_PATHS.length}</strong>{' '}
                {km ? 'វិថីអាជីពពិត' : 'career tracks'}
              </span>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <span className="font-mono tabular-nums">
                <strong className="text-cyan-400">{CS_COURSES.length}</strong>{' '}
                {km ? 'មុខវិជ្ជាសាកលវិទ្យាល័យ' : 'core CS courses'}
              </span>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <span className="font-mono tabular-nums">
                <strong className="text-emerald-400">{CS_TOOLS_CATALOG.length}</strong>{' '}
                {km ? 'ឧបករណ៍ប្រើប្រាស់ផ្ទាល់' : 'live tools'}
              </span>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <span className="font-mono tabular-nums">
                <strong className="text-cyan-400">{CS_QUIZ_BANK.length}</strong>{' '}
                {km ? 'សំណួរតេស្តសមត្ថភាព' : 'quiz questions'}
              </span>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <span className="font-mono tabular-nums">
                <strong className="text-slate-50">
                  {completedSkillIds.length}/{totalSkillsCount}
                </strong>{' '}
                {km ? `ជំនាញត្រៀមរួច (${overallProgressPct}%)` : `skills checked (${overallProgressPct}%)`}
              </span>
            </div>
          </div>

          {/* PDF Export Controls */}
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row xl:flex-col">
            <button
              type="button"
              onClick={() => {
                setPreviewLang(lang);
                setPreviewOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
            >
              <Printer className="h-4 w-4 shrink-0" />
              <span>{km ? 'មើល & ទាញយក PDF ខ្មែរ/អង់គ្លេស' : 'Khmer / Bilingual PDF'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportVectorPdf}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-700 bg-[#090C12] px-4 py-2.5 text-sm font-medium text-slate-100 transition-colors hover:border-cyan-500/50 hover:text-cyan-300"
            >
              <FileDown className="h-4 w-4 shrink-0 text-cyan-400" />
              <span>{km ? 'ទាញយក PDF ភ្លាមៗ (EN)' : 'Export PDF (EN)'}</span>
            </button>
          </div>
        </div>

        {pdfNotice && (
          <p
            role="status"
            className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-950/30 px-3.5 py-2 text-xs font-medium text-emerald-300"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{pdfNotice}</span>
          </p>
        )}

        {/* Primary Tab Bar */}
        <div
          role="tablist"
          aria-label={km ? 'ផ្នែកសំខាន់ៗនៃ Computer Science Hub' : 'Computer Science Hub sections'}
          className="mt-5 flex flex-wrap gap-2 border-t border-slate-800/90 pt-4"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#172130] text-slate-50 ring-1 ring-inset ring-emerald-500/50'
                    : 'border border-slate-800 bg-[#090C12] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-emerald-400' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
                <span className="font-mono text-xs tabular-nums text-cyan-400">{tab.count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* TAB 1: 12 Careers & Detailed Guide */}
      {activeTab === 'careers' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left Column: Searchable Career List */}
          <aside className="space-y-4 xl:col-span-4">
            <div className="rounded-2xl border border-slate-800 bg-[#0E131B] p-4">
              <label htmlFor="cs-career-search" className="sr-only">
                {km ? 'ស្វែងរកការងារ ភាសាកូដ ឬមុខវិជ្ជា' : 'Search careers, languages, or courses'}
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="cs-career-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    km
                      ? 'ស្វែងរកការងារ, Python, SQL, Security...'
                      : 'Search role, Python, SQL, Security...'
                  }
                  className="w-full rounded-xl border border-slate-800 bg-[#090C12] py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500/60 focus:outline-none"
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', labelEn: 'All', labelKm: 'ទាំងអស់' },
                    { id: 'Very High', labelEn: 'Very High', labelKm: 'តម្រូវការខ្ពស់បំផុត' },
                    { id: 'High', labelEn: 'High', labelKm: 'តម្រូវការខ្ពស់' },
                    { id: 'Growing', labelEn: 'Growing', labelKm: 'កំពុងរីកចម្រើន' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDemandFilter(item.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      demandFilter === item.id
                        ? 'bg-emerald-500 text-slate-950 font-semibold'
                        : 'border border-slate-800 bg-[#090C12] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {km ? item.labelKm : item.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {filteredCareers.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-6 text-center text-sm text-slate-400">
                  {km
                    ? 'រកមិនឃើញអាជីពដែលត្រូវនឹងពាក្យស្វែងរកទេ។'
                    : 'No career tracks match your current search filter.'}
                </div>
              ) : (
                filteredCareers.map((career) => {
                  const active = selectedCareer.id === career.id;
                  const prog = computeChecklistProgress(career, completedSkillIds);
                  return (
                    <button
                      key={career.id}
                      type="button"
                      onClick={() => setSelectedCareerId(career.id)}
                      className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                        active
                          ? 'border-emerald-500/50 bg-[#172130]'
                          : 'border-slate-800 bg-[#0E131B] hover:border-slate-700 hover:bg-[#131A26]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 font-mono text-[11px]">
                            <span className="text-slate-500 tabular-nums">{career.order}</span>
                            <span aria-hidden="true" className="text-slate-700">·</span>
                            <span className={getDemandClass(career.demandLevel)}>
                              {km ? career.demandLevelKm : career.demandLevel}
                            </span>
                          </div>
                          <h2 className="mt-1 font-display text-sm font-bold text-slate-50">
                            {km ? career.titleKm : career.titleEn}
                          </h2>
                          {km && (
                            <p className="mt-0.5 truncate text-xs text-slate-400">
                              {career.titleEn}
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-cyan-400">
                          {prog.pct}%
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                        <span className="font-mono tabular-nums">{career.salaryLocalUsd}</span>
                        <span className="font-mono tabular-nums">
                          {prog.done}/{prog.total} {km ? 'ជំនាញ' : 'skills'}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{ width: `${prog.pct}%` }}
                        />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Column: Deep Career Inspector */}
          <article className="space-y-5 xl:col-span-8">
            <div className="rounded-2xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold text-emerald-400 tabular-nums">
                    {km
                      ? `វិថីអាជីពទី ${selectedCareer.order} / ${CS_CAREER_PATHS.length}`
                      : `TRACK ${selectedCareer.order} / ${CS_CAREER_PATHS.length}`}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className={getDemandClass(selectedCareer.demandLevel)}>
                    {km ? selectedCareer.demandLevelKm : selectedCareer.demandLevel}
                  </span>
                </div>
                <span className="tabular-nums text-slate-400">
                  {km ? 'ការត្រៀមខ្លួន៖' : 'Readiness:'}{' '}
                  <strong className="text-emerald-400">
                    {selectedCareerProgress.done}/{selectedCareerProgress.total} ({selectedCareerProgress.pct}%)
                  </strong>
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-50">
                    {km ? selectedCareer.titleKm : selectedCareer.titleEn}
                  </h2>
                  {km && (
                    <p className="mt-0.5 text-sm font-medium text-cyan-400">{selectedCareer.titleEn}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenQuizForRole(selectedCareer.id)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-500/45 bg-emerald-950/30 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500 hover:text-slate-950"
                >
                  <Target className="h-3.5 w-3.5" />
                  <span>{km ? 'តេស្តសមត្ថភាពតួនាទីនេះ' : 'Test Readiness'}</span>
                </button>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {km ? selectedCareer.summaryKm : selectedCareer.summaryEn}
              </p>

              {/* Compensation & Growth Row */}
              <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-800/90 pt-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-[#090C12] p-3.5">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                    {km ? 'ប្រាក់ខែប៉ាន់ស្មានក្នុងស្រុក (USD/ខែ)' : 'Local Market Est. (USD/mo)'}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-emerald-400">
                    {selectedCareer.salaryLocalUsd}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#090C12] p-3.5">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                    {km ? 'ការងារពីចម្ងាយអន្តរជាតិ (USD/ខែ)' : 'Global Remote Est. (USD/mo)'}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-cyan-400">
                    {selectedCareer.salaryRemoteUsd}
                  </p>
                </div>
              </div>

              {/* Career Growth Ladder */}
              <div className="mt-4 rounded-xl border border-slate-800 bg-[#090C12] p-3.5">
                <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                  {km ? 'ដំណាក់កាលរីកចម្រើនអាជីព' : 'Career Growth Ladder'}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-200">
                  {(km ? selectedCareer.growthPathKm : selectedCareer.growthPathEn).map(
                    (step, i, arr) => (
                      <span key={step} className="inline-flex items-center gap-2">
                        <span>{step}</span>
                        {i < arr.length - 1 && (
                          <ArrowRight className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        )}
                      </span>
                    )
                  )}
                </div>
              </div>

              {/* Linked Working CS Tools & CyberVerse Security Modules */}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-3.5">
                  <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                    <Wrench className="h-3.5 w-3.5" />
                    <span>{km ? 'បើកឧបករណ៍ CS ពាក់ព័ន្ធ' : 'Launch Linked CS Tools'}</span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {selectedCareer.linkedCsTools.map((toolId) => {
                      const meta = CS_TOOLS_CATALOG.find((t) => t.id === toolId);
                      if (!meta) return null;
                      return (
                        <button
                          key={toolId}
                          type="button"
                          onClick={() => handleOpenTool(toolId)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-[#090C12] px-2.5 py-1.5 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500 hover:text-slate-950"
                        >
                          <span>{km ? meta.shortKm : meta.shortEn}</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-cyan-500/25 bg-cyan-950/15 p-3.5">
                  <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{km ? 'ម៉ូឌុល CyberVerse ពាក់ព័ន្ធ' : 'Open Related CyberVerse Modules'}</span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {selectedCareer.linkedCyberVerseSections.map((sec) => {
                      const entry = getToolEntry(sec);
                      if (!entry) return null;
                      return (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => onNavigateSection(sec)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/35 bg-[#090C12] px-2.5 py-1.5 text-xs font-medium text-cyan-300 transition-colors hover:bg-cyan-500 hover:text-slate-950"
                        >
                          <span>{km ? entry.titleKm : entry.titleEn}</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Detail Cards Grid */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-[#0E131B] p-5">
                <h3 className="flex items-center gap-2 font-display text-sm font-bold text-slate-50">
                  <Briefcase className="h-4 w-4 text-emerald-400" />
                  <span>{km ? 'ភារកិច្ចការងារប្រចាំថ្ងៃ' : 'Daily Responsibilities'}</span>
                </h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
                  {(km ? selectedCareer.responsibilitiesKm : selectedCareer.responsibilitiesEn).map(
                    (item) => (
                      <li key={item} className="flex gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                        <span>{item}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#0E131B] p-5">
                <h3 className="flex items-center gap-2 font-display text-sm font-bold text-slate-50">
                  <BookOpen className="h-4 w-4 text-cyan-400" />
                  <span>{km ? 'មុខវិជ្ជាសាកលវិទ្យាល័យពាក់ព័ន្ធ' : 'University Courses & Relevance'}</span>
                </h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
                  {(km ? selectedCareer.courseRelevanceKm : selectedCareer.courseRelevanceEn).map(
                    (item) => (
                      <li key={item} className="flex gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                        <span>{item}</span>
                      </li>
                    )
                  )}
                </ul>
                <p className="mt-3 border-t border-slate-800 pt-2.5 text-xs text-slate-400">
                  <strong className="text-slate-200">{km ? 'មុខវិជ្ជាស្នូល៖ ' : 'Core tags: '}</strong>
                  {selectedCareer.courseIds
                    .map((id) => {
                      const c = CS_COURSES.find((x) => x.id === id);
                      return c ? (km ? c.labelKm : c.shortEn) : id;
                    })
                    .join(' · ')}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#0E131B] p-5">
                <h3 className="flex items-center gap-2 font-display text-sm font-bold text-slate-50">
                  <Code2 className="h-4 w-4 text-emerald-400" />
                  <span>{km ? 'ភាសាកូដ & បច្ចេកវិទ្យា' : 'Languages & Core Stack'}</span>
                </h3>
                <div className="mt-3 space-y-3 text-xs">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                      {km ? 'ភាសាសរសេរកូដ' : 'Languages'}
                    </p>
                    <p className="mt-1 leading-relaxed text-slate-200">
                      {selectedCareer.languages.join(' · ')}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                      {km ? 'Framework & ឧបករណ៍' : 'Tools & Frameworks'}
                    </p>
                    <p className="mt-1 leading-relaxed text-slate-300">
                      {selectedCareer.frameworksAndTools.join(' · ')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#0E131B] p-5">
                <h3 className="flex items-center gap-2 font-display text-sm font-bold text-slate-50">
                  <MessageSquareText className="h-4 w-4 text-cyan-400" />
                  <span>{km ? 'ប្រធានបទសម្ភាសន៍បច្ចេកទេស' : 'Technical Interview Topics'}</span>
                </h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
                  {(km ? selectedCareer.interviewTopicsKm : selectedCareer.interviewTopicsEn).map(
                    (item) => (
                      <li key={item} className="flex gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                        <span>{item}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            </div>

            {/* Portfolio Projects & Interactive Skill Checklist */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-[#0E131B] p-5">
                <h3 className="flex items-center gap-2 font-display text-sm font-bold text-slate-50">
                  <Layers className="h-4 w-4 text-emerald-400" />
                  <span>{km ? 'គម្រោង Portfolio ណែនាំ' : 'Recommended Portfolio Projects'}</span>
                </h3>
                <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-300">
                  {(km ? selectedCareer.portfolioProjectsKm : selectedCareer.portfolioProjectsEn).map(
                    (item, i) => (
                      <li key={item} className="flex gap-2.5">
                        <span className="font-mono font-bold text-emerald-400 tabular-nums">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span>{item}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#0E131B] p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 font-display text-sm font-bold text-slate-50">
                    <FileText className="h-4 w-4 text-emerald-400" />
                    <span>{km ? 'បញ្ជីត្រៀមជំនាញផ្ទាល់ខ្លួន' : 'Skill Readiness Checklist'}</span>
                  </h3>
                  <span className="font-mono text-xs font-semibold tabular-nums text-emerald-400">
                    {selectedCareerProgress.done}/{selectedCareerProgress.total}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {km
                    ? 'ធីកជំនាញដែលអ្នកបានចេះ វានឹងរក្សាទុក និងបញ្ចូលទៅក្នុង PDF ដោយស្វ័យប្រវត្តិ។'
                    : 'Checked skills persist locally and appear inside your exported PDF handbook.'}
                </p>

                <div className="mt-3 space-y-2">
                  {selectedCareer.skills.map((skill) => {
                    const checked = completedSkillIds.includes(skill.id);
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        onClick={() => toggleSkill(skill.id)}
                        aria-pressed={checked}
                        className={`flex w-full items-start gap-2.5 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                          checked
                            ? 'border-emerald-500/40 bg-emerald-950/25 text-emerald-200'
                            : 'border-slate-800 bg-[#090C12] text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {checked ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                        )}
                        <span className={checked ? 'line-through decoration-emerald-500/60' : ''}>
                          {km ? skill.labelKm : skill.labelEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </article>
        </div>
      )}

      {/* TAB 2: Interactive Course-to-Job Matcher */}
      {activeTab === 'courses' && (
        <section className="space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-50">
                  {km
                    ? 'ជ្រើសរើសមុខវិជ្ជាដែលអ្នកចូលចិត្ត ឬកំពុងរៀន'
                    : 'Select the CS Courses You Enjoy or Have Completed'}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {km
                    ? 'ប្រព័ន្ធនឹងគណនា និងរៀបលំដាប់វិថីអាជីពទាំង ១២ ដែលសក្តិសមបំផុតជាមួយមុខវិជ្ជារបស់អ្នក។'
                    : 'We rank all 12 real-world careers by exact overlap with your selected university subjects.'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCourseIds(CS_COURSES.map((c) => c.id))}
                  className="rounded-lg border border-slate-700 bg-[#090C12] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-500/40"
                >
                  {km ? 'ជ្រើសទាំងអស់' : 'Select All'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCourseIds([])}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#090C12] px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{km ? 'សម្អាត' : 'Clear'}</span>
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {CS_COURSES.map((course) => {
                const picked = selectedCourseIds.includes(course.id);
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => toggleCourse(course.id)}
                    aria-pressed={picked}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                      picked
                        ? 'border-emerald-500/50 bg-emerald-950/30 text-emerald-200'
                        : 'border-slate-800 bg-[#090C12] text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="truncate">{km ? course.labelKm : course.labelEn}</span>
                    {picked ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-slate-600" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {courseMatches.map(({ career, matchedCount, totalRequired, matchPct, matchedCourseIds }) => (
              <div
                key={career.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-[#0E131B] p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      #{career.order} ·{' '}
                      <span className={getDemandClass(career.demandLevel)}>
                        {km ? career.demandLevelKm : career.demandLevel}
                      </span>
                    </span>
                    <span
                      className={`font-mono text-lg font-bold tabular-nums ${
                        matchPct >= 65
                          ? 'text-emerald-400'
                          : matchPct >= 35
                            ? 'text-cyan-400'
                            : 'text-slate-400'
                      }`}
                    >
                      {matchPct}%
                    </span>
                  </div>

                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${matchPct}%` }}
                    />
                  </div>

                  <h3 className="mt-3 font-display text-base font-bold text-slate-50">
                    {km ? career.titleKm : career.titleEn}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {km ? career.taglineKm : career.taglineEn}
                  </p>

                  <p className="mt-3 font-mono text-[11px] text-slate-300 tabular-nums">
                    {km
                      ? `ត្រូវគ្នា ${matchedCount}/${totalRequired} មុខវិជ្ជា`
                      : `Matched ${matchedCount}/${totalRequired} core courses`}
                    {matchedCourseIds.length > 0 && (
                      <span className="text-emerald-400">
                        {' '}
                        ·{' '}
                        {matchedCourseIds
                          .map((id) => {
                            const c = CS_COURSES.find((x) => x.id === id);
                            return c ? (km ? c.shortKm : c.shortEn) : id;
                          })
                          .join(', ')}
                      </span>
                    )}
                  </p>
                  <p className="mt-1.5 font-mono text-[11px] text-slate-400 tabular-nums">
                    {km ? 'ក្នុងស្រុក៖' : 'Local:'} {career.salaryLocalUsd} ·{' '}
                    {km ? 'ពីចម្ងាយ៖' : 'Remote:'} {career.salaryRemoteUsd}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleInspectCareer(career.id)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#090C12] px-3.5 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-emerald-500/50 hover:text-emerald-300"
                >
                  <span>{km ? 'មើលព័ត៌មានលម្អិត & ឧបករណ៍' : 'Inspect Career & Tools'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: Interactive 9-Tool CS Engineering Suite */}
      {activeTab === 'tools' && (
        <CsToolsSuite lang={lang} activeTool={activeTool} onSelectTool={setActiveTool} />
      )}

      {/* TAB 4: Dynamic Interactive Role Readiness Quiz */}
      {activeTab === 'quiz' && (
        <CsKnowledgeQuiz
          lang={lang}
          preselectedTrack={quizTrack}
          onOpenTool={handleOpenTool}
          onInspectCareer={handleInspectCareer}
        />
      )}

      {/* In-Page HarfBuzz Khmer / Bilingual A4 PDF Preview Modal (Zero window.open) */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={km ? 'មើលសៀវភៅ PDF ណែនាំអាជីព CS' : 'Computer Science Career PDF Preview'}
        >
          <div className="fixed inset-0" onClick={() => setPreviewOpen(false)} />
          <div className="relative z-10 flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#0E131B] shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2.5">
                <FileText className="h-5 w-5 text-emerald-400" />
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-50">
                    {km
                      ? 'សៀវភៅ PDF មគ្គុទ្ទេសក៍អាជីព Computer Science (A4)'
                      : 'Computer Science Career Guide — A4 PDF Preview'}
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    {km
                      ? 'ចុច "បោះពុម្ព / រក្សាទុក PDF" ដើម្បី Save ជាឯកសារ PDF ដែលបង្ហាញអក្សរខ្មែរបានស្អាតឥតខូច'
                      : 'Use Print / Save as PDF for crisp OpenType font shaping (supports full Khmer & English)'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-slate-800 bg-[#090C12] p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewLang('km')}
                    className={`rounded px-2.5 py-1 text-xs font-medium ${
                      previewLang === 'km'
                        ? 'bg-slate-800 text-emerald-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    ខ្មែរ
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLang('en')}
                    className={`rounded px-2.5 py-1 text-xs font-medium ${
                      previewLang === 'en'
                        ? 'bg-slate-800 text-emerald-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    EN
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handlePrintPreviewPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>{km ? 'បោះពុម្ព / រក្សាទុក PDF' : 'Print / Save as PDF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  aria-label={km ? 'បិទផ្ទាំង' : 'Close preview'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-900 p-2 sm:p-4">
              <iframe
                title={km ? 'ទិដ្ឋភាព PDF មគ្គុទ្ទេសក៍ CS' : 'CS Career Guide PDF Preview'}
                srcDoc={previewHtml}
                className="h-full w-full rounded-lg border border-slate-700 bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
