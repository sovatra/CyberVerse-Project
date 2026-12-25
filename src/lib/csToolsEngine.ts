// Pure deterministic Computer Science engineering tool engines.

/* -------------------------------------------------------------------------- */
/* 1. Number Base, Bitwise & IEEE-754 Float32 Engine                          */
/* -------------------------------------------------------------------------- */

export interface BaseConversionResult {
  ok: boolean;
  error?: string;
  decimalBigInt: string;
  binary: string;
  octal: string;
  hex: string;
  signed8?: number;
  signed16?: number;
  signed32?: number;
  asciiPreview: string;
}

export function convertNumberBase(rawInput: string, radix: 2 | 8 | 10 | 16): BaseConversionResult {
  const cleaned = rawInput.trim().replace(/^0[bBoOxX]/, '').replace(/[_\s]/g, '');
  if (!cleaned) {
    return {
      ok: false,
      error: 'Enter a numeric value to convert.',
      decimalBigInt: '',
      binary: '',
      octal: '',
      hex: '',
      asciiPreview: '',
    };
  }
  const patterns: Record<2 | 8 | 10 | 16, RegExp> = {
    2: /^-?[01]+$/,
    8: /^-?[0-7]+$/,
    10: /^-?[0-9]+$/,
    16: /^-?[0-9a-fA-F]+$/,
  };
  if (!patterns[radix].test(cleaned)) {
    return {
      ok: false,
      error: `Invalid base-${radix} digits.`,
      decimalBigInt: '',
      binary: '',
      octal: '',
      hex: '',
      asciiPreview: '',
    };
  }
  const neg = cleaned.startsWith('-');
  const digits = neg ? cleaned.slice(1) : cleaned;
  let value: bigint;
  try {
    const prefix = radix === 2 ? '0b' : radix === 8 ? '0o' : radix === 16 ? '0x' : '';
    value = BigInt(`${prefix}${digits}`);
    if (neg) value = -value;
  } catch {
    return {
      ok: false,
      error: 'Could not parse integer value.',
      decimalBigInt: '',
      binary: '',
      octal: '',
      hex: '',
      asciiPreview: '',
    };
  }
  const nNum = Number(value);
  const in32 = value >= -2147483648n && value <= 4294967295n;
  const binRaw = value < 0n ? `-${(-value).toString(2)}` : value.toString(2);
  const octRaw = value < 0n ? `-${(-value).toString(8)}` : value.toString(8);
  const hexRaw = (value < 0n ? `-${(-value).toString(16)}` : value.toString(16)).toUpperCase();
  const asciiPreview =
    value >= 32n && value <= 126n ? String.fromCharCode(nNum) : value >= 0n && value < 32n ? 'Control char' : '—';
  return {
    ok: true,
    decimalBigInt: value.toString(10),
    binary: binRaw,
    octal: octRaw,
    hex: hexRaw,
    signed8: value >= -128n && value <= 255n ? ((nNum << 24) >> 24) : undefined,
    signed16: value >= -32768n && value <= 65535n ? ((nNum << 16) >> 16) : undefined,
    signed32: in32 ? (nNum | 0) : undefined,
    asciiPreview,
  };
}

export function computeBitwiseOp(
  a: number,
  b: number,
  op: 'AND' | 'OR' | 'XOR' | 'NOT_A' | 'SHL' | 'SHR'
): { result: number; binary32: string; hex: string } {
  const ai = a | 0;
  const bi = b | 0;
  let r = 0;
  switch (op) {
    case 'AND':
      r = ai & bi;
      break;
    case 'OR':
      r = ai | bi;
      break;
    case 'XOR':
      r = ai ^ bi;
      break;
    case 'NOT_A':
      r = ~ai;
      break;
    case 'SHL':
      r = ai << (bi & 31);
      break;
    case 'SHR':
      r = ai >>> (bi & 31);
      break;
  }
  const unsigned = r >>> 0;
  return {
    result: r,
    binary32: unsigned.toString(2).padStart(32, '0'),
    hex: `0x${unsigned.toString(16).toUpperCase().padStart(8, '0')}`,
  };
}

export interface Ieee754Breakdown {
  ok: boolean;
  sign: string;
  exponentBits: string;
  mantissaBits: string;
  unbiasedExponent: number;
  hex: string;
  specialNote: string;
}

export function inspectIeee754Float32(value: number): Ieee754Breakdown {
  if (!Number.isFinite(value) && !Number.isNaN(value)) {
    return {
      ok: true,
      sign: value < 0 ? '1' : '0',
      exponentBits: '11111111',
      mantissaBits: '00000000000000000000000',
      unbiasedExponent: 128,
      hex: value < 0 ? '0xFF800000' : '0x7F800000',
      specialNote: value < 0 ? '-Infinity' : '+Infinity',
    };
  }
  const buf = new ArrayBuffer(4);
  const view = new DataView(buf);
  view.setFloat32(0, value, false);
  const bits = view.getUint32(0, false);
  const bin = bits.toString(2).padStart(32, '0');
  const sign = bin.slice(0, 1);
  const exponentBits = bin.slice(1, 9);
  const mantissaBits = bin.slice(9);
  const expVal = parseInt(exponentBits, 2);
  let specialNote = 'Normalized float';
  if (expVal === 255) {
    specialNote = mantissaBits.includes('1') ? 'NaN' : sign === '1' ? '-Infinity' : '+Infinity';
  } else if (expVal === 0) {
    specialNote = mantissaBits.includes('1') ? 'Subnormal number' : 'Zero';
  }
  return {
    ok: true,
    sign,
    exponentBits,
    mantissaBits,
    unbiasedExponent: expVal - 127,
    hex: `0x${bits.toString(16).toUpperCase().padStart(8, '0')}`,
    specialNote,
  };
}

/* -------------------------------------------------------------------------- */
/* 2. Big-O Complexity Engine                                                 */
/* -------------------------------------------------------------------------- */

export interface ComplexityEstimate {
  id: string;
  notation: string;
  nameEn: string;
  nameKm: string;
  exampleEn: string;
  opsLabel: string;
  opsNumeric: number;
  runtimeLabel: string;
  tier: 'optimal' | 'good' | 'fair' | 'slow' | 'danger';
}

function formatOps(val: number): string {
  if (!Number.isFinite(val) || val > 1e30) return '> 10^30 (infeasible)';
  if (val >= 1e9) return val.toExponential(2);
  return Math.round(val).toLocaleString('en-US');
}

function formatRuntime(ops: number): string {
  const opsPerSec = 1e8; // ~100M simple CPU ops/sec reference
  if (!Number.isFinite(ops) || ops / opsPerSec > 3.15e12) return '> 100,000 years';
  const sec = ops / opsPerSec;
  if (sec < 1e-6) return '< 1 µs';
  if (sec < 1e-3) return `${(sec * 1e6).toFixed(1)} µs`;
  if (sec < 1) return `${(sec * 1e3).toFixed(2)} ms`;
  if (sec < 60) return `${sec.toFixed(2)} s`;
  if (sec < 3600) return `${(sec / 60).toFixed(1)} min`;
  if (sec < 86400) return `${(sec / 3600).toFixed(1)} hr`;
  if (sec < 31536000) return `${(sec / 86400).toFixed(1)} days`;
  return `${(sec / 31536000).toExponential(1)} yrs`;
}

export function evaluateBigO(nRaw: number): ComplexityEstimate[] {
  const n = Math.max(1, Math.min(1_000_000, Math.floor(Number.isFinite(nRaw) ? nRaw : 100)));
  const log2n = Math.log2(n);
  const expVal = n > 1000 ? Infinity : Math.pow(2, n);
  const rows: Array<{
    id: string;
    notation: string;
    nameEn: string;
    nameKm: string;
    exampleEn: string;
    ops: number;
    tier: ComplexityEstimate['tier'];
  }> = [
    { id: 'const', notation: 'O(1)', nameEn: 'Constant', nameKm: 'ថេរ', exampleEn: 'Hash map lookup, array index', ops: 1, tier: 'optimal' },
    { id: 'log', notation: 'O(log n)', nameEn: 'Logarithmic', nameKm: 'ឡូការីត', exampleEn: 'Binary search, B-Tree lookup', ops: Math.max(1, log2n), tier: 'optimal' },
    { id: 'linear', notation: 'O(n)', nameEn: 'Linear', nameKm: 'លីនេអ៊ែរ', exampleEn: 'Single loop, linear scan', ops: n, tier: 'good' },
    { id: 'nlogn', notation: 'O(n log n)', nameEn: 'Linearithmic', nameKm: 'Linearithmic', exampleEn: 'Merge Sort, Quick Sort avg, Heap Sort', ops: n * Math.max(1, log2n), tier: 'good' },
    { id: 'quad', notation: 'O(n²)', nameEn: 'Quadratic', nameKm: 'ការ៉េ', exampleEn: 'Nested loops, Bubble/Selection Sort', ops: n * n, tier: 'fair' },
    { id: 'cubic', notation: 'O(n³)', nameEn: 'Cubic', nameKm: 'គូប', exampleEn: 'Naive matrix multiply, Floyd-Warshall', ops: n * n * n, tier: 'slow' },
    { id: 'exp', notation: 'O(2ⁿ)', nameEn: 'Exponential', nameKm: 'អិចស្ប៉ូណង់ស្យែល', exampleEn: 'Naive recursive subsets / Fibonacci', ops: expVal, tier: 'danger' },
  ];
  return rows.map((r) => ({
    id: r.id,
    notation: r.notation,
    nameEn: r.nameEn,
    nameKm: r.nameKm,
    exampleEn: r.exampleEn,
    opsNumeric: r.ops,
    opsLabel: formatOps(r.ops),
    runtimeLabel: formatRuntime(r.ops),
    tier: r.tier,
  }));
}

/* -------------------------------------------------------------------------- */
/* 3. Sorting & Binary Search Step Visualizer Engine                          */
/* -------------------------------------------------------------------------- */

export type SortAlgorithmId = 'bubble' | 'selection' | 'insertion' | 'merge' | 'quick';

export interface AlgoStep {
  array: number[];
  activeIndices: number[];
  swappedIndices: number[];
  sortedIndices: number[];
  comparisons: number;
  swaps: number;
  note: string;
}

export function generateSortingSteps(input: number[], algo: SortAlgorithmId): AlgoStep[] {
  const arr = input.slice(0, 24).map((v) => Math.max(1, Math.min(999, Math.round(v))));
  if (arr.length === 0) return [];
  const steps: AlgoStep[] = [];
  let comparisons = 0;
  let swaps = 0;
  const sorted = new Set<number>();

  const push = (active: number[], swapped: number[], note: string) => {
    steps.push({
      array: [...arr],
      activeIndices: active,
      swappedIndices: swapped,
      sortedIndices: Array.from(sorted),
      comparisons,
      swaps,
      note,
    });
  };

  push([], [], `Initial array (${arr.length} items)`);

  if (algo === 'bubble') {
    for (let i = 0; i < arr.length - 1; i++) {
      for (let j = 0; j < arr.length - 1 - i; j++) {
        comparisons++;
        push([j, j + 1], [], `Compare arr[${j}]=${arr[j]} and arr[${j + 1}]=${arr[j + 1]}`);
        if (arr[j] > arr[j + 1]) {
          [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
          swaps++;
          push([j, j + 1], [j, j + 1], `Swap index ${j} and ${j + 1}`);
        }
      }
      sorted.add(arr.length - 1 - i);
    }
    sorted.add(0);
  } else if (algo === 'selection') {
    for (let i = 0; i < arr.length - 1; i++) {
      let minIdx = i;
      for (let j = i + 1; j < arr.length; j++) {
        comparisons++;
        push([minIdx, j], [], `Compare current min arr[${minIdx}]=${arr[minIdx]} with arr[${j}]=${arr[j]}`);
        if (arr[j] < arr[minIdx]) minIdx = j;
      }
      if (minIdx !== i) {
        [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
        swaps++;
        push([i, minIdx], [i, minIdx], `Place minimum ${arr[i]} at index ${i}`);
      }
      sorted.add(i);
    }
    sorted.add(arr.length - 1);
  } else if (algo === 'insertion') {
    sorted.add(0);
    for (let i = 1; i < arr.length; i++) {
      const key = arr[i];
      let j = i - 1;
      while (j >= 0) {
        comparisons++;
        push([j, j + 1], [], `Check if arr[${j}]=${arr[j]} > key ${key}`);
        if (arr[j] > key) {
          arr[j + 1] = arr[j];
          swaps++;
          push([j, j + 1], [j + 1], `Shift ${arr[j]} right to index ${j + 1}`);
          j--;
        } else {
          break;
        }
      }
      arr[j + 1] = key;
      sorted.add(i);
      push([j + 1], [j + 1], `Insert key ${key} at index ${j + 1}`);
    }
  } else if (algo === 'merge') {
    const mergeSort = (l: number, r: number) => {
      if (l >= r) return;
      const m = Math.floor((l + r) / 2);
      mergeSort(l, m);
      mergeSort(m + 1, r);
      const left = arr.slice(l, m + 1);
      const right = arr.slice(m + 1, r + 1);
      let i = 0;
      let j = 0;
      let k = l;
      while (i < left.length && j < right.length) {
        comparisons++;
        push([k], [], `Merge [${l}..${r}]: compare ${left[i]} vs ${right[j]}`);
        if (left[i] <= right[j]) {
          arr[k] = left[i++];
        } else {
          arr[k] = right[j++];
        }
        swaps++;
        push([k], [k], `Write ${arr[k]} to index ${k}`);
        k++;
      }
      while (i < left.length) {
        arr[k] = left[i++];
        swaps++;
        push([k], [k], `Copy remaining ${arr[k]} to index ${k}`);
        k++;
      }
      while (j < right.length) {
        arr[k] = right[j++];
        swaps++;
        push([k], [k], `Copy remaining ${arr[k]} to index ${k}`);
        k++;
      }
    };
    mergeSort(0, arr.length - 1);
    for (let i = 0; i < arr.length; i++) sorted.add(i);
  } else if (algo === 'quick') {
    const quickSort = (lo: number, hi: number) => {
      if (lo >= hi) {
        if (lo === hi) sorted.add(lo);
        return;
      }
      const pivot = arr[hi];
      let i = lo;
      for (let j = lo; j < hi; j++) {
        comparisons++;
        push([j, hi], [], `Compare arr[${j}]=${arr[j]} against pivot ${pivot}`);
        if (arr[j] < pivot) {
          if (i !== j) {
            [arr[i], arr[j]] = [arr[j], arr[i]];
            swaps++;
            push([i, j], [i, j], `Swap ${arr[i]} and ${arr[j]}`);
          }
          i++;
        }
      }
      [arr[i], arr[hi]] = [arr[hi], arr[i]];
      swaps++;
      sorted.add(i);
      push([i, hi], [i, hi], `Place pivot ${pivot} at index ${i}`);
      quickSort(lo, i - 1);
      quickSort(i + 1, hi);
    };
    quickSort(0, arr.length - 1);
  }

  for (let i = 0; i < arr.length; i++) sorted.add(i);
  push([], [], `Sorted complete — ${comparisons} comparisons, ${swaps} writes/swaps`);
  return steps;
}

export interface BinarySearchStep {
  low: number;
  mid: number;
  high: number;
  midValue: number;
  outcome: 'searching' | 'found' | 'go-right' | 'go-left' | 'not-found';
}

export function traceBinarySearch(unsortedOrSorted: number[], target: number): {
  sortedArray: number[];
  steps: BinarySearchStep[];
  foundIndex: number;
} {
  const sortedArray = [...unsortedOrSorted].sort((a, b) => a - b);
  const steps: BinarySearchStep[] = [];
  let low = 0;
  let high = sortedArray.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const val = sortedArray[mid];
    if (val === target) {
      steps.push({ low, mid, high, midValue: val, outcome: 'found' });
      return { sortedArray, steps, foundIndex: mid };
    }
    if (val < target) {
      steps.push({ low, mid, high, midValue: val, outcome: 'go-right' });
      low = mid + 1;
    } else {
      steps.push({ low, mid, high, midValue: val, outcome: 'go-left' });
      high = mid - 1;
    }
  }
  steps.push({ low, mid: -1, high, midValue: 0, outcome: 'not-found' });
  return { sortedArray, steps, foundIndex: -1 };
}

/* -------------------------------------------------------------------------- */
/* 4. JSON Validator, Sorter & TypeScript Interface Generator                 */
/* -------------------------------------------------------------------------- */

export interface JsonAnalysisResult {
  valid: boolean;
  error?: string;
  formatted: string;
  minified: string;
  byteSize: number;
  maxDepth: number;
  keyCount: number;
  tsInterface: string;
}

function sortJsonKeys(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(sortJsonKeys);
  if (val && typeof val === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const k of Object.keys(val as Record<string, unknown>).sort()) {
      sorted[k] = sortJsonKeys((val as Record<string, unknown>)[k]);
    }
    return sorted;
  }
  return val;
}

function measureJsonStats(val: unknown, depth = 1): { maxDepth: number; keyCount: number } {
  if (Array.isArray(val)) {
    let maxD = depth;
    let keys = 0;
    for (const item of val) {
      const s = measureJsonStats(item, depth + 1);
      if (s.maxDepth > maxD) maxD = s.maxDepth;
      keys += s.keyCount;
    }
    return { maxDepth: maxD, keyCount: keys };
  }
  if (val && typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>);
    let maxD = depth;
    let keys = entries.length;
    for (const [, v] of entries) {
      const s = measureJsonStats(v, depth + 1);
      if (s.maxDepth > maxD) maxD = s.maxDepth;
      keys += s.keyCount;
    }
    return { maxDepth: maxD, keyCount: keys };
  }
  return { maxDepth: depth - 1, keyCount: 0 };
}

function inferTsType(val: unknown, indent = 2): string {
  if (val === null) return 'null';
  if (Array.isArray(val)) {
    if (val.length === 0) return 'unknown[]';
    const types = Array.from(new Set(val.slice(0, 8).map((v) => inferTsType(v, indent))));
    return types.length === 1 ? `${types[0]}[]` : `Array<${types.join(' | ')}>`;
  }
  if (typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>);
    if (entries.length === 0) return 'Record<string, unknown>';
    const pad = ' '.repeat(indent);
    const closePad = ' '.repeat(Math.max(0, indent - 2));
    const lines = entries.map(([k, v]) => {
      const key = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
      return `${pad}${key}: ${inferTsType(v, indent + 2)};`;
    });
    return `{\n${lines.join('\n')}\n${closePad}}`;
  }
  return typeof val;
}

export function analyzeJsonPayload(raw: string, sortKeys = false, rootName = 'RootPayload'): JsonAnalysisResult {
  try {
    const parsed = JSON.parse(raw);
    const normalized = sortKeys ? sortJsonKeys(parsed) : parsed;
    const formatted = JSON.stringify(normalized, null, 2);
    const minified = JSON.stringify(normalized);
    const byteSize = new TextEncoder().encode(minified).length;
    const stats = measureJsonStats(normalized);
    const safeName = /^[A-Za-z_][A-Za-z0-9_]*$/.test(rootName) ? rootName : 'RootPayload';
    const tsInterface =
      normalized && typeof normalized === 'object' && !Array.isArray(normalized)
        ? `export interface ${safeName} ${inferTsType(normalized, 2)}`
        : `export type ${safeName} = ${inferTsType(normalized, 2)};`;
    return {
      valid: true,
      formatted,
      minified,
      byteSize,
      maxDepth: stats.maxDepth,
      keyCount: stats.keyCount,
      tsInterface,
    };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'Invalid JSON syntax.',
      formatted: '',
      minified: '',
      byteSize: 0,
      maxDepth: 0,
      keyCount: 0,
      tsInterface: '',
    };
  }
}

/* -------------------------------------------------------------------------- */
/* 5. Regex Tester & Safety Heuristic                                         */
/* -------------------------------------------------------------------------- */

export interface RegexMatchDetail {
  match: string;
  index: number;
  groups: string[];
}

export interface RegexEvaluationResult {
  ok: boolean;
  error?: string;
  matches: RegexMatchDetail[];
  redosWarning?: string;
}

export function evaluateRegex(pattern: string, flags: string, sample: string): RegexEvaluationResult {
  if (!pattern) return { ok: true, matches: [] };
  const nestedQuantifier = /\([^)]*[+*][^)]*\)[+*]/.test(pattern);
  const cleanFlags = Array.from(new Set(flags.replace(/[^gimsuy]/g, '').split(''))).join('');
  let re: RegExp;
  try {
    re = new RegExp(pattern, cleanFlags);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid regex pattern.', matches: [] };
  }
  const matches: RegexMatchDetail[] = [];
  if (cleanFlags.includes('g')) {
    let m: RegExpExecArray | null;
    let safety = 0;
    while ((m = re.exec(sample)) !== null && safety < 150) {
      safety++;
      matches.push({ match: m[0], index: m.index, groups: m.slice(1).map((g) => g ?? '') });
      if (m[0].length === 0) re.lastIndex++;
    }
  } else {
    const m = re.exec(sample);
    if (m) {
      matches.push({ match: m[0], index: m.index, groups: m.slice(1).map((g) => g ?? '') });
    }
  }
  return {
    ok: true,
    matches,
    redosWarning: nestedQuantifier
      ? 'Nested quantifier detected (e.g. (a+)+) — review for potential ReDoS backtracking risk.'
      : undefined,
  };
}

export const REGEX_PRESETS = [
  { id: 'email', label: 'Email', pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}', flags: 'g', sample: 'Contact student@rupp.edu.kh or admin@cyberverse.io for details.' },
  { id: 'ipv4', label: 'IPv4 Address', pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.){3}(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\b', flags: 'g', sample: 'Gateway 192.168.1.1 routed traffic to 10.0.42.9 and rejected 999.1.2.3.' },
  { id: 'url', label: 'HTTPS URL', pattern: 'https://[a-zA-Z0-9.-]+(?::\\d+)?(?:/[^\\s]*)?', flags: 'g', sample: 'Docs at https://developer.mozilla.org/en-US/ and API https://api.example.com:8443/v1/health' },
  { id: 'date', label: 'ISO Date', pattern: '\\b(\\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])\\b', flags: 'g', sample: 'Deadlines: 2026-03-15, 2026-12-31 (ignore 2026-13-45).' },
  { id: 'khphone', label: 'Cambodia Phone', pattern: '(?:\\+855|0)[1-9]\\d{1,2}[\\s-]?\\d{3}[\\s-]?\\d{3,4}', flags: 'g', sample: 'Office: +855 12 345 678, Lab: 098-765-4321, Alt: 015 222 333' },
  { id: 'semver', label: 'SemVer', pattern: '\\bv?(\\d+)\\.(\\d+)\\.(\\d+)(?:-([0-9A-Za-z.-]+))?\\b', flags: 'g', sample: 'Releases: v1.0.0, 2.14.3-beta.1, 3.0.0-rc2' },
];

/* -------------------------------------------------------------------------- */
/* 6. Offline JWT Decoder & Security Inspector                                */
/* -------------------------------------------------------------------------- */

export interface JwtDecodeResult {
  ok: boolean;
  error?: string;
  header?: Record<string, unknown>;
  payload?: Record<string, unknown>;
  signaturePresent: boolean;
  isExpired?: boolean;
  expiresAtIso?: string;
  issuedAtIso?: string;
  warnings: string[];
}

function base64UrlDecodeUtf8(segment: string): string {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  if (typeof atob === 'function') {
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(padded, 'base64').toString('utf8');
}

export function decodeJwtOffline(token: string, nowSec = Math.floor(Date.now() / 1000)): JwtDecodeResult {
  const parts = token.trim().split('.');
  if (parts.length !== 3) {
    return { ok: false, error: 'JWT must have exactly 3 dot-separated segments (header.payload.signature).', signaturePresent: false, warnings: [] };
  }
  try {
    const header = JSON.parse(base64UrlDecodeUtf8(parts[0])) as Record<string, unknown>;
    const payload = JSON.parse(base64UrlDecodeUtf8(parts[1])) as Record<string, unknown>;
    const warnings: string[] = [];
    const alg = String(header.alg || '').toLowerCase();
    if (!alg || alg === 'none') {
      warnings.push('Critical: alg is "none" — token allows signature bypass.');
    }
    if (alg.startsWith('hs')) {
      warnings.push('Note: Symmetric HS* algorithm requires protecting the shared secret key server-side.');
    }
    let isExpired: boolean | undefined;
    let expiresAtIso: string | undefined;
    let issuedAtIso: string | undefined;
    if (typeof payload.exp === 'number') {
      isExpired = payload.exp < nowSec;
      expiresAtIso = new Date(payload.exp * 1000).toISOString();
      if (isExpired) warnings.push('Token has expired (exp < current time).');
    } else {
      warnings.push('Missing "exp" claim — long-lived tokens increase hijacking risk.');
    }
    if (typeof payload.iat === 'number') {
      issuedAtIso = new Date(payload.iat * 1000).toISOString();
    }
    const sigPresent = parts[2].length > 0;
    if (!sigPresent) warnings.push('Signature segment is empty.');
    return {
      ok: true,
      header,
      payload,
      signaturePresent: sigPresent,
      isExpired,
      expiresAtIso,
      issuedAtIso,
      warnings,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? `Failed to decode JWT: ${err.message}` : 'Malformed Base64URL or JSON in JWT.',
      signaturePresent: false,
      warnings: [],
    };
  }
}

/* -------------------------------------------------------------------------- */
/* 7. Mini In-Browser SQL Sandbox & Anti-Pattern Linter                       */
/* -------------------------------------------------------------------------- */

export interface StudentRow {
  id: number;
  name: string;
  major: string;
  year: number;
  gpa: number;
  city: string;
}

export const SAMPLE_CS_STUDENTS: StudentRow[] = [
  { id: 101, name: 'Sokha Chan', major: 'Computer Science', year: 4, gpa: 3.85, city: 'Phnom Penh' },
  { id: 102, name: 'Dara Pich', major: 'Cybersecurity', year: 3, gpa: 3.72, city: 'Siem Reap' },
  { id: 103, name: 'Sreymom Ly', major: 'Data Science', year: 4, gpa: 3.91, city: 'Phnom Penh' },
  { id: 104, name: 'Vannak Heng', major: 'Software Eng', year: 2, gpa: 3.45, city: 'Battambang' },
  { id: 105, name: 'Bopha Kem', major: 'Cybersecurity', year: 4, gpa: 3.68, city: 'Phnom Penh' },
  { id: 106, name: 'Rithy Seng', major: 'AI & ML', year: 3, gpa: 3.88, city: 'Kampong Cham' },
  { id: 107, name: 'Channary Ouk', major: 'Software Eng', year: 3, gpa: 3.56, city: 'Siem Reap' },
  { id: 108, name: 'Kosal Meas', major: 'Networking', year: 2, gpa: 3.29, city: 'Kandal' },
  { id: 109, name: 'Malis Touch', major: 'Data Science', year: 2, gpa: 3.79, city: 'Phnom Penh' },
  { id: 110, name: 'Visal Ros', major: 'AI & ML', year: 4, gpa: 3.94, city: 'Battambang' },
];

export interface SqlLintFinding {
  severity: 'warn' | 'info' | 'danger';
  message: string;
}

export function lintSqlQuery(sql: string): SqlLintFinding[] {
  const findings: SqlLintFinding[] = [];
  const trimmed = sql.trim();
  if (/select\s+\*/i.test(trimmed)) {
    findings.push({ severity: 'info', message: 'Avoid SELECT * in production APIs; list explicit columns for stability & less bandwidth.' });
  }
  if (/^(delete|update)\b/i.test(trimmed) && !/\bwhere\b/i.test(trimmed)) {
    findings.push({ severity: 'danger', message: 'Dangerous DELETE/UPDATE without a WHERE clause would modify every row!' });
  }
  if (/like\s+'%/i.test(trimmed)) {
    findings.push({ severity: 'warn', message: 'Leading wildcard LIKE "%..." prevents standard B-Tree index usage on large tables.' });
  }
  if (/\$\{|'\s*\+|\+\s*'/.test(trimmed)) {
    findings.push({ severity: 'danger', message: 'String interpolation detected — use parameterized queries ($1 / ?) to prevent SQL Injection.' });
  }
  return findings;
}

export interface MiniSqlResult {
  ok: boolean;
  error?: string;
  columns: string[];
  rows: Array<Record<string, string | number>>;
  lintFindings: SqlLintFinding[];
}

export function runMiniSqlQuery(sql: string, dataset: StudentRow[] = SAMPLE_CS_STUDENTS): MiniSqlResult {
  const lintFindings = lintSqlQuery(sql);
  const clean = sql.trim().replace(/;+\s*$/, '').replace(/\s+/g, ' ');
  const m = /^SELECT\s+(.+?)\s+FROM\s+students(?:\s+WHERE\s+(.+?))?(?:\s+GROUP\s+BY\s+(\w+))?(?:\s+ORDER\s+BY\s+([\w()]+)(?:\s+(ASC|DESC))?)?(?:\s+LIMIT\s+(\d+))?$/i.exec(clean);
  if (!m) {
    return {
      ok: false,
      error: 'Mini sandbox supports: SELECT <cols|COUNT(*)|AVG(gpa)> FROM students [WHERE col op val] [GROUP BY col] [ORDER BY col ASC|DESC] [LIMIT n]',
      columns: [],
      rows: [],
      lintFindings,
    };
  }
  const [, rawCols, whereClause, groupCol, orderCol, orderDir, limitStr] = m;
  let working: StudentRow[] = [...dataset];

  if (whereClause) {
    const clauses = whereClause.split(/\s+AND\s+/i);
    for (const c of clauses) {
      const wm = /^(\w+)\s*(=|!=|<>|>=|<=|>|<|LIKE)\s*(?:'([^']*)'|"([^"]*)"|([0-9.]+))$/i.exec(c.trim());
      if (!wm) {
        return { ok: false, error: `Could not parse WHERE clause: "${c.trim()}"`, columns: [], rows: [], lintFindings };
      }
      const field = wm[1].toLowerCase() as keyof StudentRow;
      const op = wm[2].toUpperCase();
      const rawVal = wm[3] ?? wm[4] ?? wm[5] ?? '';
      const numVal = Number(rawVal);
      working = working.filter((row) => {
        const rv = row[field];
        if (rv === undefined) return false;
        if (op === 'LIKE') {
          const pattern = new RegExp(`^${rawVal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*')}$`, 'i');
          return pattern.test(String(rv));
        }
        const compareNum = typeof rv === 'number' && !Number.isNaN(numVal);
        const lv = compareNum ? rv : String(rv).toLowerCase();
        const right = compareNum ? numVal : rawVal.toLowerCase();
        if (op === '=') return lv === right;
        if (op === '!=' || op === '<>') return lv !== right;
        if (op === '>') return lv > right;
        if (op === '<') return lv < right;
        if (op === '>=') return lv >= right;
        if (op === '<=') return lv <= right;
        return false;
      });
    }
  }

  let outputRows: Array<Record<string, string | number>> = [];
  let columns: string[] = [];

  if (groupCol) {
    const gk = groupCol.toLowerCase() as keyof StudentRow;
    const buckets = new Map<string, StudentRow[]>();
    for (const row of working) {
      const key = String(row[gk] ?? 'Unknown');
      const list = buckets.get(key) ?? [];
      list.push(row);
      buckets.set(key, list);
    }
    const colTokens = rawCols.split(',').map((s) => s.trim());
    columns = colTokens.map((ct) => ct.replace(/\s+AS\s+\w+/i, '').trim());
    const outCols = colTokens.map((ct) => {
      const asMatch = /\s+AS\s+(\w+)$/i.exec(ct);
      return asMatch ? asMatch[1] : ct;
    });
    columns = outCols;
    outputRows = Array.from(buckets.entries()).map(([k, list]) => {
      const rec: Record<string, string | number> = {};
      colTokens.forEach((ct, idx) => {
        const expr = ct.replace(/\s+AS\s+\w+$/i, '').trim();
        const outName = outCols[idx];
        if (/^count\(\*\)$/i.test(expr)) {
          rec[outName] = list.length;
        } else if (/^avg\(gpa\)$/i.test(expr)) {
          const avg = list.reduce((acc, r) => acc + r.gpa, 0) / Math.max(1, list.length);
          rec[outName] = Number(avg.toFixed(2));
        } else if (/^max\(gpa\)$/i.test(expr)) {
          rec[outName] = Math.max(...list.map((r) => r.gpa));
        } else if (expr.toLowerCase() === gk) {
          rec[outName] = k;
        } else {
          rec[outName] = String((list[0] as unknown as Record<string, unknown>)[expr.toLowerCase()] ?? '');
        }
      });
      return rec;
    });
  } else {
    const validCols: Array<keyof StudentRow> = ['id', 'name', 'major', 'year', 'gpa', 'city'];
    columns =
      rawCols.trim() === '*'
        ? [...validCols]
        : rawCols.split(',').map((c) => c.trim().toLowerCase()).filter((c): c is keyof StudentRow => validCols.includes(c as keyof StudentRow));
    if (columns.length === 0) {
      return { ok: false, error: 'No valid columns selected. Available: id, name, major, year, gpa, city', columns: [], rows: [], lintFindings };
    }
    outputRows = working.map((r) => {
      const rec: Record<string, string | number> = {};
      for (const c of columns) {
        rec[c] = r[c as keyof StudentRow];
      }
      return rec;
    });
  }

  if (orderCol) {
    const key = Object.keys(outputRows[0] ?? {}).find((k) => k.toLowerCase() === orderCol.toLowerCase()) ?? orderCol;
    const desc = (orderDir || 'ASC').toUpperCase() === 'DESC';
    outputRows.sort((a, b) => {
      const va = a[key];
      const vb = b[key];
      if (va === undefined || vb === undefined) return 0;
      if (typeof va === 'number' && typeof vb === 'number') return desc ? vb - va : va - vb;
      return desc ? String(vb).localeCompare(String(va)) : String(va).localeCompare(String(vb));
    });
  }

  if (limitStr) {
    const lim = Math.max(0, Math.min(100, Number.parseInt(limitStr, 10)));
    outputRows = outputRows.slice(0, lim);
  }

  return { ok: true, columns, rows: outputRows, lintFindings };
}

/* -------------------------------------------------------------------------- */
/* 8. Cron Parser, Base64 (UTF-8 Safe) & Hash Helpers                         */
/* -------------------------------------------------------------------------- */

function parseCronField(field: string, min: number, max: number): number[] | null {
  const values = new Set<number>();
  for (const part of field.split(',')) {
    const stepParts = part.split('/');
    if (stepParts.length > 2) return null;
    const rangeStr = stepParts[0];
    const step = stepParts[1] ? Number.parseInt(stepParts[1], 10) : 1;
    if (!Number.isInteger(step) || step <= 0) return null;

    let start = min;
    let end = max;
    if (rangeStr !== '*') {
      const dash = rangeStr.split('-');
      if (dash.length === 1) {
        const single = Number.parseInt(dash[0], 10);
        if (!Number.isInteger(single) || single < min || single > max) return null;
        start = single;
        end = stepParts[1] ? max : single;
      } else if (dash.length === 2) {
        const s = Number.parseInt(dash[0], 10);
        const e = Number.parseInt(dash[1], 10);
        if (!Number.isInteger(s) || !Number.isInteger(e) || s < min || e > max || s > e) return null;
        start = s;
        end = e;
      } else {
        return null;
      }
    }
    for (let v = start; v <= end; v += step) values.add(v);
  }
  return Array.from(values).sort((a, b) => a - b);
}

export interface CronParseResult {
  ok: boolean;
  error?: string;
  summary: string;
  nextRuns: string[];
}

export function parseCronExpression(expr: string, fromDate = new Date()): CronParseResult {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) {
    return { ok: false, error: 'Cron expression must have 5 fields: minute hour day month weekday', summary: '', nextRuns: [] };
  }
  const mins = parseCronField(parts[0], 0, 59);
  const hours = parseCronField(parts[1], 0, 23);
  const doms = parseCronField(parts[2], 1, 31);
  const months = parseCronField(parts[3], 1, 12);
  const dows = parseCronField(parts[4], 0, 6);
  if (!mins || !hours || !doms || !months || !dows) {
    return { ok: false, error: 'Invalid range, step, or number in cron expression.', summary: '', nextRuns: [] };
  }

  const minSet = new Set(mins);
  const hourSet = new Set(hours);
  const domSet = new Set(doms);
  const monthSet = new Set(months);
  const dowSet = new Set(dows);

  const summary = `Minute [${parts[0]}] · Hour [${parts[1]}] · Day [${parts[2]}] · Month [${parts[3]}] · Weekday [${parts[4]}]`;
  const nextRuns: string[] = [];
  const cursor = new Date(fromDate.getTime());
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);

  let guard = 0;
  while (nextRuns.length < 5 && guard < 525_600) {
    guard++;
    if (
      monthSet.has(cursor.getMonth() + 1) &&
      domSet.has(cursor.getDate()) &&
      dowSet.has(cursor.getDay()) &&
      hourSet.has(cursor.getHours()) &&
      minSet.has(cursor.getMinutes())
    ) {
      nextRuns.push(cursor.toISOString().slice(0, 16).replace('T', ' ') + ' UTC');
    }
    cursor.setMinutes(cursor.getMinutes() + 1);
  }
  return { ok: true, summary, nextRuns };
}

export function encodeBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

export function decodeBase64Utf8(b64: string): { ok: boolean; text: string; error?: string } {
  try {
    const clean = b64.trim();
    const binary = atob(clean);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return { ok: true, text: new TextDecoder().decode(bytes) };
  } catch {
    return { ok: false, text: '', error: 'Invalid Base64 string.' };
  }
}

/* -------------------------------------------------------------------------- */
/* 9. Linux chmod & IPv4 CIDR Subnet Engine                                   */
/* -------------------------------------------------------------------------- */

export interface ChmodState {
  owner: { r: boolean; w: boolean; x: boolean };
  group: { r: boolean; w: boolean; x: boolean };
  other: { r: boolean; w: boolean; x: boolean };
}

export function calculateChmod(state: ChmodState): {
  octal: string;
  symbolic: string;
  command: string;
  riskWarning?: string;
} {
  const digit = (p: { r: boolean; w: boolean; x: boolean }) =>
    (p.r ? 4 : 0) + (p.w ? 2 : 0) + (p.x ? 1 : 0);
  const sym = (p: { r: boolean; w: boolean; x: boolean }) =>
    `${p.r ? 'r' : '-'}${p.w ? 'w' : '-'}${p.x ? 'x' : '-'}`;
  const octal = `${digit(state.owner)}${digit(state.group)}${digit(state.other)}`;
  const symbolic = `-${sym(state.owner)}${sym(state.group)}${sym(state.other)}`;
  let riskWarning: string | undefined;
  if (state.other.w) {
    riskWarning = 'World-writable permissions (o+w / 777 / 666) allow any local user to modify or inject code.';
  } else if (state.other.r && state.other.x && octal === '755') {
    riskWarning = undefined;
  }
  return {
    octal,
    symbolic,
    command: `chmod ${octal} <target-file>`,
    riskWarning,
  };
}

export interface CidrSummary {
  ok: boolean;
  error?: string;
  networkAddress: string;
  broadcastAddress: string;
  subnetMask: string;
  firstHost: string;
  lastHost: string;
  totalAddresses: number;
  usableHosts: number;
  isPrivate: boolean;
}

function ipToUint32(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let val = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    val = (val << 8) | n;
  }
  return val >>> 0;
}

function uint32ToIp(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

export function calculateIpv4Cidr(cidrInput: string): CidrSummary {
  const parts = cidrInput.trim().split('/');
  if (parts.length !== 2) {
    return { ok: false, error: 'Use CIDR format like 192.168.10.0/24', networkAddress: '', broadcastAddress: '', subnetMask: '', firstHost: '', lastHost: '', totalAddresses: 0, usableHosts: 0, isPrivate: false };
  }
  const ip = ipToUint32(parts[0]);
  const prefix = Number.parseInt(parts[1], 10);
  if (ip === null || !/^\d+$/.test(parts[1]) || prefix < 0 || prefix > 32) {
    return { ok: false, error: 'Invalid IPv4 address or prefix length (/0–/32).', networkAddress: '', broadcastAddress: '', subnetMask: '', firstHost: '', lastHost: '', totalAddresses: 0, usableHosts: 0, isPrivate: false };
  }
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const network = (ip & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;
  const total = Math.pow(2, 32 - prefix);
  const usable = prefix === 32 ? 1 : prefix === 31 ? 2 : Math.max(0, total - 2);
  const first = prefix >= 31 ? network : (network + 1) >>> 0;
  const last = prefix >= 31 ? broadcast : (broadcast - 1) >>> 0;
  const firstOctet = (network >>> 24) & 255;
  const secondOctet = (network >>> 16) & 255;
  const isPrivate =
    firstOctet === 10 ||
    (firstOctet === 172 && secondOctet >= 16 && secondOctet <= 31) ||
    (firstOctet === 192 && secondOctet === 168) ||
    firstOctet === 127;

  return {
    ok: true,
    networkAddress: uint32ToIp(network),
    broadcastAddress: uint32ToIp(broadcast),
    subnetMask: uint32ToIp(mask),
    firstHost: uint32ToIp(first),
    lastHost: uint32ToIp(last),
    totalAddresses: total,
    usableHosts: usable,
    isPrivate,
  };
}
