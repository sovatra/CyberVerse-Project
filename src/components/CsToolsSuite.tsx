import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Binary,
  Calculator,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  FileCode2,
  KeyRound,
  Pause,
  Play,
  RotateCcw,
  SearchCode,
  Shield,
  SkipBack,
  SkipForward,
  Terminal,
} from 'lucide-react';
import { CS_TOOLS_CATALOG, type CsToolTabId } from '../lib/csCareerData';
import {
  REGEX_PRESETS,
  SAMPLE_CS_STUDENTS,
  analyzeJsonPayload,
  calculateChmod,
  calculateIpv4Cidr,
  computeBitwiseOp,
  convertNumberBase,
  decodeBase64Utf8,
  decodeJwtOffline,
  encodeBase64Utf8,
  evaluateBigO,
  evaluateRegex,
  generateSortingSteps,
  inspectIeee754Float32,
  parseCronExpression,
  runMiniSqlQuery,
  traceBinarySearch,
  type ChmodState,
  type SortAlgorithmId,
} from '../lib/csToolsEngine';
import type { Language } from '../lib/types';

interface CsToolsSuiteProps {
  lang: Language;
  activeTool: CsToolTabId;
  onSelectTool: (tool: CsToolTabId) => void;
}

const TOOL_ICONS: Record<CsToolTabId, typeof Binary> = {
  base: Binary,
  bigo: Calculator,
  algo: Play,
  json: FileCode2,
  regex: SearchCode,
  jwt: KeyRound,
  sql: Database,
  'cron-hash': Clock,
  'chmod-subnet': Terminal,
};

function CopyBtn({ text, km }: { text: string; km: boolean }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    });
  };
  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:border-emerald-500/50 hover:text-emerald-300"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
      <span>{copied ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លង' : 'Copy'}</span>
    </button>
  );
}

/* ── Tool 1: Base Converter, Bitwise & IEEE-754 ── */
function BaseBitwiseTool({ km }: { km: boolean }) {
  const [valueStr, setValueStr] = useState('255');
  const [radix, setRadix] = useState<2 | 8 | 10 | 16>(10);
  const [bitA, setBitA] = useState('42');
  const [bitB, setBitB] = useState('15');
  const [bitOp, setBitOp] = useState<'AND' | 'OR' | 'XOR' | 'NOT_A' | 'SHL' | 'SHR'>('XOR');
  const [floatStr, setFloatStr] = useState('3.5');

  const conv = useMemo(() => convertNumberBase(valueStr, radix), [valueStr, radix]);
  const bitwise = useMemo(
    () => computeBitwiseOp(Number.parseInt(bitA, 10) || 0, Number.parseInt(bitB, 10) || 0, bitOp),
    [bitA, bitB, bitOp]
  );
  const floatRes = useMemo(() => inspectIeee754Float32(Number.parseFloat(floatStr) || 0), [floatStr]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
        <h3 className="font-display text-base font-semibold text-slate-100">
          {km ? 'បម្លែងប្រព័ន្ធគោល (Binary / Octal / Decimal / Hex)' : 'Number Base Converter'}
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-8">
            <label htmlFor="cs-base-input" className="block text-xs font-medium text-slate-400">
              {km ? 'បញ្ចូលតម្លៃលេខ' : 'Input value'}
            </label>
            <input
              id="cs-base-input"
              type="text"
              value={valueStr}
              onChange={(e) => setValueStr(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 font-mono text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div className="md:col-span-4">
            <label htmlFor="cs-base-radix" className="block text-xs font-medium text-slate-400">
              {km ? 'ប្រព័ន្ធគោលដើម' : 'Input radix'}
            </label>
            <select
              id="cs-base-radix"
              value={radix}
              onChange={(e) => setRadix(Number(e.target.value) as 2 | 8 | 10 | 16)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
            >
              <option value={2}>Binary (Base 2)</option>
              <option value={8}>Octal (Base 8)</option>
              <option value={10}>Decimal (Base 10)</option>
              <option value={16}>Hexadecimal (Base 16)</option>
            </select>
          </div>
        </div>

        {!conv.ok ? (
          <p className="mt-3 text-xs text-red-400">{conv.error}</p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Binary (2)', value: conv.binary },
              { label: 'Octal (8)', value: conv.octal },
              { label: 'Decimal (10)', value: conv.decimalBigInt },
              { label: 'Hex (16)', value: `0x${conv.hex}` },
            ].map((row) => (
              <div key={row.label} className="flex flex-col justify-between rounded-lg border border-slate-800 bg-[#090C12] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-400">{row.label}</span>
                  <CopyBtn text={row.value} km={km} />
                </div>
                <p className="mt-2 break-all font-mono text-sm font-semibold tabular-nums text-emerald-300">
                  {row.value}
                </p>
              </div>
            ))}
          </div>
        )}
        {conv.ok && (
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-400">
            <span>ASCII: <strong className="font-mono text-slate-200">{conv.asciiPreview}</strong></span>
            <span>Int8: <strong className="font-mono tabular-nums text-slate-200">{conv.signed8 ?? '—'}</strong></span>
            <span>Int16: <strong className="font-mono tabular-nums text-slate-200">{conv.signed16 ?? '—'}</strong></span>
            <span>Int32: <strong className="font-mono tabular-nums text-slate-200">{conv.signed32 ?? '—'}</strong></span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
          <h3 className="font-display text-base font-semibold text-slate-100">
            {km ? 'ម៉ាស៊ីនគិតលេខ Bitwise (32-bit)' : 'Bitwise Operations Lab (32-bit)'}
          </h3>
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="cs-bit-a" className="block text-xs text-slate-400">A</label>
              <input id="cs-bit-a" type="number" value={bitA} onChange={(e) => setBitA(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090C12] px-2.5 py-1.5 font-mono text-sm text-slate-100" />
            </div>
            <div>
              <label htmlFor="cs-bit-op" className="block text-xs text-slate-400">Operator</label>
              <select id="cs-bit-op" value={bitOp} onChange={(e) => setBitOp(e.target.value as typeof bitOp)} className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090C12] px-2 py-1.5 font-mono text-sm text-slate-100">
                <option value="AND">AND (&amp;)</option>
                <option value="OR">OR (|)</option>
                <option value="XOR">XOR (^)</option>
                <option value="NOT_A">NOT (~A)</option>
                <option value="SHL">A &lt;&lt; B</option>
                <option value="SHR">A &gt;&gt;&gt; B</option>
              </select>
            </div>
            <div>
              <label htmlFor="cs-bit-b" className="block text-xs text-slate-400">B</label>
              <input id="cs-bit-b" type="number" value={bitB} onChange={(e) => setBitB(e.target.value)} disabled={bitOp === 'NOT_A'} className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090C12] px-2.5 py-1.5 font-mono text-sm text-slate-100 disabled:opacity-40" />
            </div>
          </div>
          <div className="mt-4 space-y-2 rounded-lg border border-slate-800 bg-[#090C12] p-3 font-mono text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Result (Decimal / Hex)</span>
              <span className="font-semibold tabular-nums text-emerald-300">{bitwise.result} · {bitwise.hex}</span>
            </div>
            <div className="break-all text-cyan-300">{bitwise.binary32.replace(/(.{8})/g, '$1 ').trim()}</div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
          <h3 className="font-display text-base font-semibold text-slate-100">
            {km ? 'វិភាគទសភាគ IEEE-754 (Float 32-bit)' : 'IEEE-754 Float32 Bit Inspector'}
          </h3>
          <div className="mt-3 flex items-end gap-2">
            <div className="flex-1">
              <label htmlFor="cs-float-in" className="block text-xs text-slate-400">{km ? 'លេខទសភាគ' : 'Floating-point value'}</label>
              <input id="cs-float-in" type="text" value={floatStr} onChange={(e) => setFloatStr(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-1.5 font-mono text-sm text-slate-100" />
            </div>
            <div className="font-mono text-xs text-slate-400 pb-2">{floatRes.hex}</div>
          </div>
          <div className="mt-4 grid grid-cols-12 gap-1.5 font-mono text-xs">
            <div className="col-span-2 rounded-md border border-rose-500/40 bg-rose-950/20 p-2 text-center">
              <div className="text-[10px] text-rose-300">Sign</div>
              <div className="mt-1 font-bold text-slate-100">{floatRes.sign}</div>
            </div>
            <div className="col-span-4 rounded-md border border-amber-500/40 bg-amber-950/20 p-2 text-center">
              <div className="text-[10px] text-amber-300">Exp ({floatRes.unbiasedExponent})</div>
              <div className="mt-1 break-all font-bold text-slate-100">{floatRes.exponentBits}</div>
            </div>
            <div className="col-span-6 rounded-md border border-cyan-500/40 bg-cyan-950/20 p-2 text-center">
              <div className="text-[10px] text-cyan-300">Mantissa (23-bit)</div>
              <div className="mt-1 break-all font-bold text-slate-100">{floatRes.mantissaBits}</div>
            </div>
          </div>
          <p className="mt-2.5 text-xs text-slate-400">{floatRes.specialNote}</p>
        </div>
      </div>
    </div>
  );
}

/* ── Tool 2: Big-O Complexity Lab ── */
function BigOTool({ km }: { km: boolean }) {
  const [n, setN] = useState(1000);
  const rows = useMemo(() => evaluateBigO(n), [n]);

  const chartPoints = useMemo(() => {
    const xs = [10, 50, 100, 200, 400, 700, 1000];
    const maxLog = Math.log10(1000 * 1000 * 1000 + 1);
    const toPoint = (xIdx: number, val: number) => {
      const x = 44 + (xIdx / (xs.length - 1)) * 490;
      const ly = Math.log10(Math.max(1, val)) / maxLog;
      const y = 175 - Math.min(1, ly) * 148;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    };
    return {
      xs,
      series: [
        { label: 'O(1)', color: '#10b981', pts: xs.map((_, i) => toPoint(i, 1)).join(' ') },
        { label: 'O(log n)', color: '#22d3ee', pts: xs.map((v, i) => toPoint(i, Math.log2(v))).join(' ') },
        { label: 'O(n)', color: '#38bdf8', pts: xs.map((v, i) => toPoint(i, v)).join(' ') },
        { label: 'O(n log n)', color: '#fbbf24', pts: xs.map((v, i) => toPoint(i, v * Math.log2(v))).join(' ') },
        { label: 'O(n²)', color: '#f97316', pts: xs.map((v, i) => toPoint(i, v * v)).join(' ') },
        { label: 'O(n³)', color: '#ef4444', pts: xs.map((v, i) => toPoint(i, v * v * v)).join(' ') },
      ],
    };
  }, []);

  const tierClass = (tier: string) =>
    tier === 'optimal'
      ? 'text-emerald-400'
      : tier === 'good'
        ? 'text-cyan-400'
        : tier === 'fair'
          ? 'text-amber-400'
          : 'text-rose-400';

  return (
    <div className="space-y-6 rounded-xl border border-slate-800 bg-[#0E131B] p-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-100">
            {km ? 'គណនាភាពស្មុគស្មាញ Big-O និងពេលវេលាដំណើរការ' : 'Big-O Growth Rate & Operations Calculator'}
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            {km
              ? 'ប៉ាន់ស្មានចំនួនប្រតិបត្តិការធៀបនឹងទំហំទិន្នន័យ n (ឧទាហរណ៍ CPU ~10⁸ ops/sec)។'
              : 'Estimates total operations and runtime at ~100 million simple operations/second.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="cs-bigo-n" className="text-xs font-medium text-slate-300">n =</label>
          <input
            id="cs-bigo-n"
            type="number"
            min={1}
            max={1000000}
            value={n}
            onChange={(e) => setN(Number(e.target.value) || 1)}
            className="w-32 rounded-lg border border-slate-700 bg-[#090C12] px-3 py-1.5 font-mono text-sm tabular-nums text-slate-100"
          />
          {[20, 100, 1000, 100000].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setN(preset)}
              className={`rounded-md border px-2 py-1 font-mono text-xs tabular-nums transition-colors ${
                n === preset
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-800 bg-[#090C12] text-slate-400 hover:text-slate-200'
              }`}
            >
              {preset.toLocaleString()}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="overflow-x-auto xl:col-span-7">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-3 font-medium">Big-O</th>
                <th className="py-2 pr-3 font-medium">{km ? 'ប្រភេទ' : 'Class'}</th>
                <th className="py-2 pr-3 text-right font-medium">{km ? 'ប្រតិបត្តិការ' : 'Operations'}</th>
                <th className="py-2 pr-3 text-right font-medium">{km ? 'ពេលប៉ាន់ស្មាន' : 'Est. Time'}</th>
                <th className="py-2 font-medium">{km ? 'ឧទាហរណ៍' : 'Example'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className={`py-2.5 pr-3 font-mono font-semibold ${tierClass(r.tier)}`}>{r.notation}</td>
                  <td className="py-2.5 pr-3 text-slate-200">{km ? r.nameKm : r.nameEn}</td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-200">{r.opsLabel}</td>
                  <td className={`py-2.5 pr-3 text-right font-mono tabular-nums ${tierClass(r.tier)}`}>{r.runtimeLabel}</td>
                  <td className="py-2.5 text-slate-400">{r.exampleEn}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#090C12] p-4 xl:col-span-5">
          <div className="mb-2 text-xs font-medium text-slate-300">
            {km ? 'ក្រាហ្វិកប្រៀបធៀប (Log Scale · n = 10 ដល់ 1,000)' : 'Log-Scale Growth Comparison (n = 10 to 1,000)'}
          </div>
          <svg viewBox="0 0 560 205" className="h-auto w-full" role="img" aria-label="Big-O growth comparison chart">
            <line x1="44" y1="22" x2="44" y2="176" stroke="#334155" strokeWidth="1" />
            <line x1="44" y1="176" x2="540" y2="176" stroke="#334155" strokeWidth="1" />
            {chartPoints.series.map((s) => (
              <polyline key={s.label} fill="none" stroke={s.color} strokeWidth="2.2" points={s.pts} />
            ))}
            {chartPoints.xs.map((v, i) => (
              <text key={v} x={44 + (i / (chartPoints.xs.length - 1)) * 490} y="194" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="monospace">
                {v}
              </text>
            ))}
            <text x="10" y="34" fill="#64748b" fontSize="9" fontFamily="monospace">10⁹</text>
            <text x="10" y="102" fill="#64748b" fontSize="9" fontFamily="monospace">10⁴</text>
            <text x="18" y="176" fill="#64748b" fontSize="9" fontFamily="monospace">1</text>
          </svg>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono">
            {chartPoints.series.map((s) => (
              <span key={s.label} style={{ color: s.color }}>{s.label}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Tool 3: Sorting & Binary Search Step Visualizer ── */
function AlgoVisualizerTool({ km }: { km: boolean }) {
  const [algo, setAlgo] = useState<SortAlgorithmId>('quick');
  const [arrayInput, setArrayInput] = useState('42, 17, 89, 5, 31, 64, 12, 53, 28, 76');
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [searchTarget, setSearchTarget] = useState('53');

  const numbers = useMemo(() => {
    const parsed = arrayInput
      .split(/[,\s]+/)
      .map((s) => Number.parseInt(s, 10))
      .filter((n) => Number.isFinite(n) && n > 0);
    return parsed.length >= 2 ? parsed.slice(0, 20) : [42, 17, 89, 5, 31, 64];
  }, [arrayInput]);

  const steps = useMemo(() => generateSortingSteps(numbers, algo), [numbers, algo]);
  const safeIdx = Math.min(stepIdx, Math.max(0, steps.length - 1));
  const current = steps[safeIdx];
  const maxVal = Math.max(...numbers, 1);

  const searchTrace = useMemo(
    () => traceBinarySearch(numbers, Number.parseInt(searchTarget, 10) || 0),
    [numbers, searchTarget]
  );

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [algo, arrayInput]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev + 1 >= steps.length) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 280);
    return () => window.clearInterval(timer);
  }, [playing, steps.length]);

  const randomize = () => {
    const arr = Array.from({ length: 12 }, () => Math.floor(Math.random() * 90) + 8);
    setArrayInput(arr.join(', '));
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-100">
              {km ? 'ពិសោធន៍ Sorting Algorithms (ជំហានម្តងមួយៗ)' : 'Interactive Sorting Visualizer'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {km ? 'ជ្រើសរើសក្បួនដោះស្រាយ ឬបញ្ចូលលេខផ្ទាល់ខ្លួនដើម្បីមើលការប្រៀបធៀប និងការផ្លាស់ទី។' : 'Step forward, back, or play through live comparisons and swaps.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['bubble', 'selection', 'insertion', 'merge', 'quick'] as SortAlgorithmId[]).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAlgo(a)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  algo === a
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'border border-slate-800 bg-[#090C12] text-slate-300 hover:border-slate-600'
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <input
            aria-label={km ? 'បញ្ជីលេខ' : 'Numbers list'}
            type="text"
            value={arrayInput}
            onChange={(e) => setArrayInput(e.target.value)}
            className="min-w-[240px] flex-1 rounded-lg border border-slate-700 bg-[#090C12] px-3 py-1.5 font-mono text-xs text-slate-100"
          />
          <button type="button" onClick={randomize} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-500/50">
            <RotateCcw className="h-3.5 w-3.5" />
            {km ? 'ចៃដន្យ' : 'Shuffle'}
          </button>
          <button type="button" onClick={() => { setPlaying(false); setStepIdx((p) => Math.max(0, p - 1)); }} aria-label="Previous step" className="rounded-lg border border-slate-700 bg-[#090C12] p-1.5 text-slate-200 hover:border-cyan-500/50">
            <SkipBack className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => { if (safeIdx >= steps.length - 1) setStepIdx(0); setPlaying((p) => !p); }} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400">
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{playing ? (km ? 'ផ្អាក' : 'Pause') : km ? 'លេង' : 'Play'}</span>
          </button>
          <button type="button" onClick={() => { setPlaying(false); setStepIdx((p) => Math.min(steps.length - 1, p + 1)); }} aria-label="Next step" className="rounded-lg border border-slate-700 bg-[#090C12] p-1.5 text-slate-200 hover:border-cyan-500/50">
            <SkipForward className="h-4 w-4" />
          </button>
        </div>

        {current && (
          <>
            <div className="mt-5 flex h-44 items-end gap-1.5 rounded-lg border border-slate-800 bg-[#090C12] px-3 pb-3 pt-6">
              {current.array.map((val, i) => {
                const isSwapped = current.swappedIndices.includes(i);
                const isActive = current.activeIndices.includes(i);
                const isSorted = current.sortedIndices.includes(i);
                const barColor = isSwapped
                  ? 'bg-rose-400'
                  : isActive
                    ? 'bg-amber-400'
                    : isSorted
                      ? 'bg-emerald-400'
                      : 'bg-sky-500/80';
                const heightPct = Math.max(10, Math.round((val / maxVal) * 100));
                return (
                  <div key={`${i}-${current.array.length}`} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                    <span className="font-mono text-[10px] tabular-nums text-slate-400">{val}</span>
                    <div className={`w-full rounded-t transition-all duration-150 ${barColor}`} style={{ height: `${heightPct}%` }} />
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono text-slate-200">{current.note}</span>
              <span className="font-mono tabular-nums text-slate-400">
                Step {safeIdx + 1}/{steps.length} · Comparisons: {current.comparisons} · Writes: {current.swaps}
              </span>
            </div>
          </>
        )}
      </div>

      <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-base font-semibold text-slate-100">
            {km ? 'តាមដាន Binary Search (O(log n))' : 'Binary Search Step Trace'}
          </h3>
          <div className="flex items-center gap-2">
            <label htmlFor="cs-bs-target" className="text-xs text-slate-400">{km ? 'តម្លៃស្វែងរក' : 'Target'}:</label>
            <input id="cs-bs-target" type="number" value={searchTarget} onChange={(e) => setSearchTarget(e.target.value)} className="w-24 rounded-lg border border-slate-700 bg-[#090C12] px-2.5 py-1 font-mono text-xs tabular-nums text-slate-100" />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-xs">
          {searchTrace.sortedArray.map((val, idx) => (
            <div key={idx} className={`rounded border px-2.5 py-1 tabular-nums ${idx === searchTrace.foundIndex ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200 font-bold' : 'border-slate-800 bg-[#090C12] text-slate-300'}`}>
              <span className="mr-1 text-[10px] text-slate-500">[{idx}]</span>{val}
            </div>
          ))}
        </div>
        <ol className="mt-3 space-y-1 font-mono text-xs text-slate-300">
          {searchTrace.steps.map((s, i) => (
            <li key={i}>
              {i + 1}. low={s.low}, high={s.high}
              {s.mid >= 0 ? ` → mid=${s.mid} (val=${s.midValue}) → ` : ' → '}
              <span className={s.outcome === 'found' ? 'font-semibold text-emerald-400' : s.outcome === 'not-found' ? 'text-rose-400' : 'text-cyan-300'}>
                {s.outcome}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/* ── Tool 4: JSON Validator & TypeScript Interface Generator ── */
function JsonTool({ km }: { km: boolean }) {
  const [raw, setRaw] = useState(
    '{\n  "studentId": 2026101,\n  "fullName": "Sokha Chan",\n  "major": "Computer Science",\n  "gpa": 3.85,\n  "skills": ["TypeScript", "SQL", "Linux"],\n  "active": true\n}'
  );
  const [sortKeys, setSortKeys] = useState(false);
  const [rootName, setRootName] = useState('StudentProfile');
  const [viewMode, setViewMode] = useState<'formatted' | 'minified' | 'ts'>('formatted');

  const analysis = useMemo(() => analyzeJsonPayload(raw, sortKeys, rootName), [raw, sortKeys, rootName]);
  const outputText = viewMode === 'ts' ? analysis.tsInterface : viewMode === 'minified' ? analysis.minified : analysis.formatted;

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-base font-semibold text-slate-100">
          {km ? 'វិភាគ JSON & បង្កើត TypeScript Interface' : 'JSON Formatter, Inspector & TS Generator'}
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-300">
            <input type="checkbox" checked={sortKeys} onChange={(e) => setSortKeys(e.target.checked)} className="accent-emerald-500" />
            {km ? 'តម្រៀប Keys' : 'Sort keys'}
          </label>
          <input aria-label="Interface name" type="text" value={rootName} onChange={(e) => setRootName(e.target.value)} className="w-36 rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1 font-mono text-xs text-slate-100" />
          <div className="flex rounded-lg border border-slate-800 bg-[#090C12] p-0.5 text-xs">
            {([['formatted', 'Pretty'], ['minified', 'Minify'], ['ts', 'TypeScript']] as const).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setViewMode(id)} className={`rounded px-2.5 py-1 font-medium ${viewMode === id ? 'bg-slate-800 text-emerald-300' : 'text-slate-400 hover:text-slate-200'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <label htmlFor="cs-json-in" className="block text-xs font-medium text-slate-400">{km ? 'JSON បញ្ចូល' : 'Input JSON'}</label>
          <textarea
            id="cs-json-in"
            rows={12}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090C12] p-3 font-mono text-xs leading-relaxed text-slate-100 focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <div className="flex flex-col">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              {analysis.valid
                ? `${analysis.keyCount} keys · depth ${analysis.maxDepth} · ${analysis.byteSize} bytes`
                : km ? 'JSON មិនត្រឹមត្រូវ' : 'Invalid JSON'}
            </span>
            {analysis.valid && <CopyBtn text={outputText} km={km} />}
          </div>
          {analysis.valid ? (
            <pre className="mt-1 h-full max-h-[268px] overflow-auto rounded-lg border border-slate-800 bg-[#090C12] p-3 font-mono text-xs leading-relaxed text-emerald-300">
              {outputText}
            </pre>
          ) : (
            <div className="mt-1 flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-950/20 p-3 text-xs text-rose-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{analysis.error}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Tool 5: Regex Tester & Presets ── */
function RegexTool({ km }: { km: boolean }) {
  const [pattern, setPattern] = useState(REGEX_PRESETS[0].pattern);
  const [flags, setFlags] = useState(REGEX_PRESETS[0].flags);
  const [sample, setSample] = useState(REGEX_PRESETS[0].sample);
  const res = useMemo(() => evaluateRegex(pattern, flags, sample), [pattern, flags, sample]);

  return (
    <div className="space-y-4 rounded-xl border border-slate-800 bg-[#0E131B] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-base font-semibold text-slate-100">
          {km ? 'សាកល្បង Regular Expression (Regex)' : 'Regex Tester & Production Presets'}
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {REGEX_PRESETS.map((p) => (
            <button key={p.id} type="button" onClick={() => { setPattern(p.pattern); setFlags(p.flags); setSample(p.sample); }} className="rounded-md border border-slate-800 bg-[#090C12] px-2.5 py-1 text-xs text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300">
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-9">
          <label htmlFor="cs-rx-pat" className="block text-xs text-slate-400">Pattern</label>
          <input id="cs-rx-pat" type="text" value={pattern} onChange={(e) => setPattern(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 font-mono text-xs text-cyan-300" />
        </div>
        <div className="md:col-span-3">
          <label htmlFor="cs-rx-flags" className="block text-xs text-slate-400">Flags (g, i, m)</label>
          <input id="cs-rx-flags" type="text" value={flags} onChange={(e) => setFlags(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 font-mono text-xs text-slate-100" />
        </div>
      </div>
      <div>
        <label htmlFor="cs-rx-sample" className="block text-xs text-slate-400">{km ? 'អត្ថបទសាកល្បង' : 'Test string'}</label>
        <textarea id="cs-rx-sample" rows={4} value={sample} onChange={(e) => setSample(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090C12] p-3 font-mono text-xs text-slate-100" />
      </div>
      {res.redosWarning && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-950/20 p-3 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{res.redosWarning}</span>
        </div>
      )}
      {!res.ok ? (
        <p className="text-xs text-rose-400">{res.error}</p>
      ) : (
        <div className="rounded-lg border border-slate-800 bg-[#090C12] p-3">
          <div className="text-xs font-medium text-emerald-400">{res.matches.length} {km ? 'លទ្ធផលត្រូវគ្នា' : 'match(es) found'}</div>
          {res.matches.length > 0 && (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-1 pr-3">#</th>
                    <th className="py-1 pr-3">Index</th>
                    <th className="py-1 pr-3">Match</th>
                    <th className="py-1">Capture Groups</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {res.matches.slice(0, 30).map((m, idx) => (
                    <tr key={`${m.index}-${idx}`}>
                      <td className="py-1.5 pr-3 text-slate-500">{idx + 1}</td>
                      <td className="py-1.5 pr-3 tabular-nums text-slate-400">{m.index}</td>
                      <td className="py-1.5 pr-3 text-emerald-300">{m.match}</td>
                      <td className="py-1.5 text-cyan-300">{m.groups.length > 0 ? m.groups.join(' | ') : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Tool 6: Offline JWT Decoder ── */
function JwtTool({ km }: { km: boolean }) {
  const sampleToken =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJDUy0yMDI2LTAwMSIsIm5hbWUiOiJTb2toYSBDaGFuIiwicm9sZSI6InN0dWRlbnQiLCJpYXQiOjE3MzUxMjMyMDAsImV4cCI6MTg5MzQ1NjAwMH0.demo-signature-not-verified';
  const [token, setToken] = useState(sampleToken);
  const decoded = useMemo(() => decodeJwtOffline(token), [token]);

  return (
    <div className="space-y-4 rounded-xl border border-slate-800 bg-[#0E131B] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-100">
            {km ? 'បកប្រែ JWT Token ដោយសុវត្ថិភាពក្នុងម៉ាស៊ីន (Offline)' : 'Offline JWT Decoder & Risk Inspector'}
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            {km ? 'Token មិនត្រូវបានផ្ញើទៅកាន់ Server ណាមួយឡើយ។' : 'Decoded 100% locally in your browser — never sent over the network.'}
          </p>
        </div>
        <button type="button" onClick={() => setToken(sampleToken)} className="rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1 text-xs text-slate-300 hover:border-emerald-500/50">
          {km ? 'ដាក់គំរូ' : 'Load Sample'}
        </button>
      </div>
      <textarea
        aria-label="JWT token"
        rows={3}
        value={token}
        onChange={(e) => setToken(e.target.value)}
        className="w-full rounded-lg border border-slate-700 bg-[#090C12] p-3 font-mono text-xs text-amber-300 focus:border-emerald-500 focus:outline-none"
      />
      {!decoded.ok ? (
        <p className="text-xs text-rose-400">{decoded.error}</p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
                <span>Header (Algorithm & Type)</span>
                <CopyBtn text={JSON.stringify(decoded.header, null, 2)} km={km} />
              </div>
              <pre className="overflow-auto rounded-lg border border-slate-800 bg-[#090C12] p-3 font-mono text-xs text-rose-300">
                {JSON.stringify(decoded.header, null, 2)}
              </pre>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
                <span>Payload (Claims)</span>
                <CopyBtn text={JSON.stringify(decoded.payload, null, 2)} km={km} />
              </div>
              <pre className="overflow-auto rounded-lg border border-slate-800 bg-[#090C12] p-3 font-mono text-xs text-cyan-300">
                {JSON.stringify(decoded.payload, null, 2)}
              </pre>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-400">
            <span>Signature: <strong className={decoded.signaturePresent ? 'text-emerald-400' : 'text-rose-400'}>{decoded.signaturePresent ? 'Present (not cryptographically verified)' : 'Missing'}</strong></span>
            {decoded.issuedAtIso && <span>iat: <strong className="font-mono text-slate-200">{decoded.issuedAtIso}</strong></span>}
            {decoded.expiresAtIso && <span>exp: <strong className={`font-mono ${decoded.isExpired ? 'text-rose-400' : 'text-emerald-300'}`}>{decoded.expiresAtIso} ({decoded.isExpired ? 'EXPIRED' : 'ACTIVE'})</strong></span>}
          </div>
          {decoded.warnings.length > 0 && (
            <ul className="space-y-1 rounded-lg border border-amber-500/40 bg-amber-950/20 p-3 text-xs text-amber-200">
              {decoded.warnings.map((w, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

/* ── Tool 7: Mini SQL Sandbox & Linter ── */
function SqlSandboxTool({ km }: { km: boolean }) {
  const presets = [
    'SELECT name, major, gpa FROM students WHERE gpa >= 3.7 ORDER BY gpa DESC',
    'SELECT major, COUNT(*) AS count, AVG(gpa) AS avg_gpa FROM students GROUP BY major ORDER BY avg_gpa DESC',
    "SELECT id, name, city FROM students WHERE city = 'Phnom Penh' ORDER BY name ASC",
    'SELECT * FROM students LIMIT 5',
  ];
  const [query, setQuery] = useState(presets[1]);
  const res = useMemo(() => runMiniSqlQuery(query, SAMPLE_CS_STUDENTS), [query]);

  return (
    <div className="space-y-4 rounded-xl border border-slate-800 bg-[#0E131B] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-100">
            {km ? 'ពិសោធន៍ SQL ផ្ទាល់ និងពិនិត្យសុវត្ថិភាពកូដ' : 'In-Browser SQL Sandbox & Anti-Pattern Linter'}
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Table: <code className="text-cyan-300">students (id, name, major, year, gpa, city)</code> · {SAMPLE_CS_STUDENTS.length} rows
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {presets.map((p, i) => (
            <button key={i} type="button" onClick={() => setQuery(p)} className="rounded-md border border-slate-800 bg-[#090C12] px-2.5 py-1 text-xs text-slate-300 hover:border-emerald-500/50">
              Query {i + 1}
            </button>
          ))}
        </div>
      </div>

      <textarea
        aria-label="SQL query"
        rows={3}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full rounded-lg border border-slate-700 bg-[#090C12] p-3 font-mono text-xs text-emerald-300 focus:border-emerald-500 focus:outline-none"
      />

      {res.lintFindings.length > 0 && (
        <div className="space-y-1.5">
          {res.lintFindings.map((f, i) => (
            <div key={i} className={`flex items-start gap-2 rounded-lg border p-2.5 text-xs ${f.severity === 'danger' ? 'border-rose-500/40 bg-rose-950/20 text-rose-300' : f.severity === 'warn' ? 'border-amber-500/40 bg-amber-950/20 text-amber-200' : 'border-cyan-500/40 bg-cyan-950/20 text-cyan-200'}`}>
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{f.message}</span>
            </div>
          ))}
        </div>
      )}

      {!res.ok ? (
        <p className="text-xs text-rose-400">{res.error}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#090C12]">
          <table className="w-full text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                {res.columns.map((c) => (
                  <th key={c} className="px-3 py-2 font-medium">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {res.rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {res.columns.map((c) => (
                    <td key={c} className="px-3 py-2 tabular-nums text-slate-200">{row[c]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-slate-800 px-3 py-1.5 text-[11px] text-slate-500">
            {res.rows.length} row(s) returned locally
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Tool 8: Cron Parser, Base64 UTF-8 & Web Crypto SHA Hashing ── */
function CronHashTool({ km }: { km: boolean }) {
  const [cronExpr, setCronExpr] = useState('0 9 * * 1-5');
  const [plain, setPlain] = useState('CyberVerse CS Engineering');
  const [b64In, setB64In] = useState('');
  const [sha256, setSha256] = useState('');
  const [sha512, setSha512] = useState('');

  const cron = useMemo(() => parseCronExpression(cronExpr), [cronExpr]);
  const encoded = useMemo(() => {
    try {
      return encodeBase64Utf8(plain);
    } catch {
      return '';
    }
  }, [plain]);
  const decoded = useMemo(() => (b64In ? decodeBase64Utf8(b64In) : null), [b64In]);

  useEffect(() => {
    let active = true;
    const hashAll = async () => {
      if (!globalThis.crypto?.subtle) return;
      const bytes = new TextEncoder().encode(plain);
      const toHex = (buf: ArrayBuffer) =>
        Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
      const [h256, h512] = await Promise.all([
        crypto.subtle.digest('SHA-256', bytes),
        crypto.subtle.digest('SHA-512', bytes),
      ]);
      if (active) {
        setSha256(toHex(h256));
        setSha512(toHex(h512));
      }
    };
    void hashAll();
    return () => { active = false; };
  }, [plain]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-slate-100">
            {km ? 'វិភាគកាលវិភាគ Cron Job (5-Field)' : 'Cron Schedule Expression Parser'}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {[['0 9 * * 1-5', 'Weekdays 9am'], ['*/15 * * * *', 'Every 15m'], ['0 2 * * 0', 'Sun 2am']].map(([expr, lbl]) => (
              <button key={expr} type="button" onClick={() => setCronExpr(expr)} className="rounded-md border border-slate-800 bg-[#090C12] px-2.5 py-1 text-xs text-slate-300 hover:border-cyan-500/50">
                {lbl}
              </button>
            ))}
          </div>
        </div>
        <input aria-label="Cron expression" type="text" value={cronExpr} onChange={(e) => setCronExpr(e.target.value)} className="mt-3 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 font-mono text-sm text-cyan-300" />
        {!cron.ok ? (
          <p className="mt-2 text-xs text-rose-400">{cron.error}</p>
        ) : (
          <div className="mt-3 rounded-lg border border-slate-800 bg-[#090C12] p-3">
            <p className="font-mono text-xs text-slate-300">{cron.summary}</p>
            <div className="mt-2 text-xs text-slate-400">{km ? 'ម៉ោងដំណើរការ ៥ ដងបន្ទាប់ (UTC)៖' : 'Next 5 scheduled runs (UTC):'}</div>
            <ul className="mt-1 grid grid-cols-1 gap-1 font-mono text-xs text-emerald-300 sm:grid-cols-2 lg:grid-cols-3">
              {cron.nextRuns.map((run) => <li key={run}>{run}</li>)}
            </ul>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
          <h3 className="font-display text-base font-semibold text-slate-100">
            {km ? 'បង្កើត Hash ពិត (SHA-256 / SHA-512)' : 'Web Crypto Hash Lab'}
          </h3>
          <textarea aria-label="Text to hash" rows={3} value={plain} onChange={(e) => setPlain(e.target.value)} className="mt-3 w-full rounded-lg border border-slate-700 bg-[#090C12] p-3 font-mono text-xs text-slate-100" />
          <div className="mt-3 space-y-2.5">
            <div className="rounded-lg border border-slate-800 bg-[#090C12] p-2.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400"><span>SHA-256</span><CopyBtn text={sha256} km={km} /></div>
              <p className="mt-1 break-all font-mono text-[11px] text-emerald-300">{sha256 || '—'}</p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#090C12] p-2.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400"><span>SHA-512</span><CopyBtn text={sha512} km={km} /></div>
              <p className="mt-1 break-all font-mono text-[11px] text-cyan-300">{sha512 || '—'}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
          <h3 className="font-display text-base font-semibold text-slate-100">
            {km ? 'បម្លែង Base64 (គាំទ្រភាសាខ្មែរ UTF-8)' : 'Base64 Encode / Decode (UTF-8 Safe)'}
          </h3>
          <div className="mt-3 rounded-lg border border-slate-800 bg-[#090C12] p-2.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400"><span>Encoded Base64</span><CopyBtn text={encoded} km={km} /></div>
            <p className="mt-1 break-all font-mono text-xs text-emerald-300">{encoded}</p>
          </div>
          <label htmlFor="cs-b64-dec" className="mt-3 block text-xs text-slate-400">{km ? 'បិទភ្ជាប់ Base64 ដើម្បីបកប្រែវិញ' : 'Paste Base64 to decode'}</label>
          <input id="cs-b64-dec" type="text" value={b64In} onChange={(e) => setB64In(e.target.value)} placeholder="Q3liZXJWZXJzZQ==" className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 font-mono text-xs text-slate-100" />
          {decoded && (
            <p className={`mt-2 break-all font-mono text-xs ${decoded.ok ? 'text-cyan-300' : 'text-rose-400'}`}>
              {decoded.ok ? decoded.text : decoded.error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Tool 9: Linux chmod & IPv4 CIDR Subnet Lab ── */
function ChmodSubnetTool({ km }: { km: boolean }) {
  const [perm, setPerm] = useState<ChmodState>({
    owner: { r: true, w: true, x: true },
    group: { r: true, w: false, x: true },
    other: { r: true, w: false, x: true },
  });
  const [cidr, setCidr] = useState('192.168.10.0/24');

  const chmod = useMemo(() => calculateChmod(perm), [perm]);
  const subnet = useMemo(() => calculateIpv4Cidr(cidr), [cidr]);

  const toggle = (scope: keyof ChmodState, bit: 'r' | 'w' | 'x') => {
    setPerm((prev) => ({
      ...prev,
      [scope]: { ...prev[scope], [bit]: !prev[scope][bit] },
    }));
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
        <h3 className="font-display text-base font-semibold text-slate-100">
          {km ? 'គណនាសិទ្ធិឯកសារ Linux (chmod)' : 'Linux File Permissions (chmod)'}
        </h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-center text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 text-left font-medium">Scope</th>
                <th className="py-2 font-medium">Read (4)</th>
                <th className="py-2 font-medium">Write (2)</th>
                <th className="py-2 font-medium">Execute (1)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {(['owner', 'group', 'other'] as Array<keyof ChmodState>).map((scope) => (
                <tr key={scope}>
                  <td className="py-2.5 text-left font-medium capitalize text-slate-200">{scope}</td>
                  {(['r', 'w', 'x'] as const).map((bit) => (
                    <td key={bit} className="py-2.5">
                      <input type="checkbox" aria-label={`${scope} ${bit}`} checked={perm[scope][bit]} onChange={() => toggle(scope, bit)} className="h-4 w-4 accent-emerald-500" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-center justify-between rounded-lg border border-slate-800 bg-[#090C12] p-3 font-mono text-sm">
          <div>
            <span className="font-bold text-emerald-300">{chmod.octal}</span>
            <span className="ml-3 text-cyan-300">{chmod.symbolic}</span>
          </div>
          <CopyBtn text={chmod.command} km={km} />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[
            ['600', { owner: { r: true, w: true, x: false }, group: { r: false, w: false, x: false }, other: { r: false, w: false, x: false } }, 'SSH key (600)'],
            ['644', { owner: { r: true, w: true, x: false }, group: { r: true, w: false, x: false }, other: { r: true, w: false, x: false } }, 'Config (644)'],
            ['755', { owner: { r: true, w: true, x: true }, group: { r: true, w: false, x: true }, other: { r: true, w: false, x: true } }, 'Script (755)'],
          ].map(([code, st, lbl]) => (
            <button key={code as string} type="button" onClick={() => setPerm(st as ChmodState)} className="rounded border border-slate-800 bg-[#090C12] px-2 py-1 text-[11px] text-slate-300 hover:border-emerald-500/50">
              {lbl as string}
            </button>
          ))}
        </div>
        {chmod.riskWarning && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-950/20 p-3 text-xs text-rose-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{chmod.riskWarning}</span>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-800 bg-[#0E131B] p-5">
        <h3 className="font-display text-base font-semibold text-slate-100">
          {km ? 'គណនាបណ្តាញ IPv4 CIDR / Subnet' : 'IPv4 CIDR Subnet Calculator'}
        </h3>
        <div className="mt-3 flex gap-2">
          <input aria-label="CIDR block" type="text" value={cidr} onChange={(e) => setCidr(e.target.value)} className="flex-1 rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 font-mono text-sm text-cyan-300" />
          {['10.0.0.0/16', '172.16.4.0/22', '192.168.1.0/28'].map((p) => (
            <button key={p} type="button" onClick={() => setCidr(p)} className="hidden rounded border border-slate-800 bg-[#090C12] px-2 font-mono text-[11px] text-slate-400 hover:text-slate-200 sm:inline">
              /{p.split('/')[1]}
            </button>
          ))}
        </div>
        {!subnet.ok ? (
          <p className="mt-3 text-xs text-rose-400">{subnet.error}</p>
        ) : (
          <dl className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
            {[
              ['Network Address', subnet.networkAddress],
              ['Broadcast Address', subnet.broadcastAddress],
              ['Subnet Mask', subnet.subnetMask],
              ['Usable Range', `${subnet.firstHost} – ${subnet.lastHost}`],
              ['Total Addresses', subnet.totalAddresses.toLocaleString()],
              ['Usable Hosts', subnet.usableHosts.toLocaleString()],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-slate-800 bg-[#090C12] p-2.5">
                <dt className="text-[11px] text-slate-400">{k}</dt>
                <dd className="mt-1 font-mono font-semibold tabular-nums text-emerald-300">{v}</dd>
              </div>
            ))}
            <div className="col-span-2 flex items-center gap-2 text-xs text-slate-300">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>{subnet.isPrivate ? 'RFC1918 Private / Internal Network' : 'Public Routable IPv4 Block'}</span>
            </div>
          </dl>
        )}
      </div>
    </div>
  );
}

export function CsToolsSuite({ lang, activeTool, onSelectTool }: CsToolsSuiteProps) {
  const km = lang === 'km';
  const activeMeta = CS_TOOLS_CATALOG.find((t) => t.id === activeTool) ?? CS_TOOLS_CATALOG[0];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {CS_TOOLS_CATALOG.map((tool) => {
          const Icon = TOOL_ICONS[tool.id];
          const selected = tool.id === activeTool;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectTool(tool.id)}
              className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                selected
                  ? 'border-emerald-500/60 bg-emerald-500/10 text-slate-50'
                  : 'border-slate-800 bg-[#0E131B] text-slate-300 hover:border-slate-700 hover:bg-[#131A26]'
              }`}
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${selected ? 'text-emerald-400' : 'text-cyan-400'}`} />
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold">
                  {km ? tool.titleKm : tool.titleEn}
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-slate-400">
                  {km ? tool.shortKm : tool.shortEn}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3 text-xs">
        <p className="text-slate-300">{km ? activeMeta.descKm : activeMeta.descEn}</p>
        <span className="text-slate-500">
          {km ? 'ប្រើដោយ៖ ' : 'Used by: '}
          <strong className="font-medium text-slate-300">
            {km ? activeMeta.usedByRolesKm : activeMeta.usedByRolesEn}
          </strong>
        </span>
      </div>

      {activeTool === 'base' && <BaseBitwiseTool km={km} />}
      {activeTool === 'bigo' && <BigOTool km={km} />}
      {activeTool === 'algo' && <AlgoVisualizerTool km={km} />}
      {activeTool === 'json' && <JsonTool km={km} />}
      {activeTool === 'regex' && <RegexTool km={km} />}
      {activeTool === 'jwt' && <JwtTool km={km} />}
      {activeTool === 'sql' && <SqlSandboxTool km={km} />}
      {activeTool === 'cron-hash' && <CronHashTool km={km} />}
      {activeTool === 'chmod-subnet' && <ChmodSubnetTool km={km} />}
    </div>
  );
}
