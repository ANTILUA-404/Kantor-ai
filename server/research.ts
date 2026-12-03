import fs from 'node:fs'
import path from 'node:path'
import { CONFIG } from './config.ts'
import { deobfuscate, type StrategyFlags } from './deobf.ts'
import { recoveryMetrics, summariseRecovery, type RecoveryScore } from './recovery.ts'
import { getSource } from './source.ts'
import type { FileMeta } from './types.ts'

export interface FamilyScore {
  family: string
  files: number
  strings: number
  zeroFiles: number
  coverage: number | null
  rebuilt: number
}

export interface Benchmark {
  at: number
  files: number
  totalStrings: number
  ms: number
  families: FamilyScore[]
  recovery: RecoveryScore
}

export interface StrategyTrial {
  strategy: string
  extra: number
  filesImproved: number
  verdict: 'gain' | 'flat' | 'loss'
}

export interface ClassifierResult {
  at: number
  samples: number
  accuracy: number
  perFamily: Array<{ family: string; precision: number; recall: number; support: number }>
  topFeatures: Array<{ name: string; score: number }>
}

export interface ResearchModel {
  at: number
  families: Array<{ name: string; count: number; centroid: number[] }>
}

export interface Sample {
  file: string
  family: string
  src: string
}

const FEATURES = [
  'logSize', 'lines', 'avgLine', 'escapedLits', 'stringChar', 'bitops', 'gotoLabels',
  'vmLoops', 'loaders', 'digitDensity', 'hexRuns', 'maxLiteral', 'literalPrintable', 'b64Blobs',
  'locals', 'functions', 'concat', 'hexConst', 'pcall', 'metatable', 'lengthOp', 'longStrings',
]

export function flagsForEnabled(enabled: string[]): StrategyFlags {
  return {
    singleByteXor: enabled.includes('single-byte XOR'),
    addSub: enabled.includes('ADD/SUB cipher'),
    reverse: enabled.includes('reversed literals'),
  }
}

export interface CorpusRef {
  kind: 'local' | 'remote'
  label: string
  root?: string
}

/**
 * The lab must work in both modes: on a workstation it reads the corpus from
 * disk, in the cloud (Railway) the same corpus is read from the target repo via
 * the GitHub source. Returning null here is what used to leave ECHO BLOCKED.
 */
export function resolveCorpus(): CorpusRef | null {
  const candidates = [
    CONFIG.corpusPath,
    CONFIG.localProjectPath ? path.join(CONFIG.localProjectPath, '_recovery', 'corpus_min') : '',
    CONFIG.localProjectPath ? path.join(CONFIG.localProjectPath, 'corpus_min') : '',
  ].filter(Boolean)
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return { kind: 'local', label: `local:${candidate}`, root: candidate }
    }
  }
  const source = getSource()
  if (source.mode === 'github') {
    return { kind: 'remote', label: `${source.label}:_recovery/corpus_min` }
  }
  return null
}

export function corpusRoot(): string | null {
  return resolveCorpus()?.root ?? null
}

function localSamples(root: string, perFamily: number, maxFiles: number): Sample[] {
  const out: Sample[] = []
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || out.length >= maxFiles) continue
    const dir = path.join(root, entry.name)
    const files = fs
      .readdirSync(dir)
      .filter((f) => /\.(lua|luau)$/i.test(f))
      .slice(0, perFamily)
    for (const file of files) {
      const full = path.join(dir, file)
      const stat = fs.statSync(full)
      if (stat.size > CONFIG.maxFileBytes) continue
      out.push({ file: `${entry.name}/${file}`, family: entry.name, src: fs.readFileSync(full, 'utf8') })
    }
  }
  return out
}

/** Read corpus samples from the target repo, smallest files first per family. */
async function remoteSamples(perFamily: number, maxFiles: number): Promise<Sample[]> {
  const source = getSource()
  const files = (await source.listCodeFiles()).filter((f) =>
    /(?:^|\/)corpus_min\/[^/]+\/[^/]+\.(?:lua|luau)$/i.test(f.path),
  )
  if (!files.length) return []

  const byFamily = new Map<string, FileMeta[]>()
  for (const file of files) {
    const parts = file.path.split('/')
    const family = parts[parts.length - 2]
    const list = byFamily.get(family) || []
    list.push(file)
    byFamily.set(family, list)
  }

  const out: Sample[] = []
  for (const family of [...byFamily.keys()].sort()) {
    if (out.length >= maxFiles) break
    const picks = byFamily
      .get(family)!
      .sort((a, b) => a.size - b.size)
      .slice(0, perFamily)
    for (const file of picks) {
      if (out.length >= maxFiles) break
      try {
        const src = await source.readFile(file.path)
        if (!src || src.length > CONFIG.maxFileBytes) continue
        out.push({ file: `${family}/${file.path.split('/').pop()}`, family, src })
      } catch {
        /* one unreadable sample must not sink the whole benchmark */
      }
    }
  }
  return out
}

export async function collectSamples(perFamily = 2, maxFiles = 40): Promise<Sample[]> {
  const corpus = resolveCorpus()
  if (!corpus) return []
  if (corpus.kind === 'local' && corpus.root) return localSamples(corpus.root, perFamily, maxFiles)
  return remoteSamples(perFamily, maxFiles)
}

function count(src: string, re: RegExp): number {
  return (src.match(re) || []).length
}

export function features(src: string): number[] {
  const lines = src.split(/\r?\n/)
  const literals = [...src.matchAll(/"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1] ?? m[2] ?? '')
  const escaped = literals.filter((l) => /\\\d{1,3}|\\x[0-9a-fA-F]{2}/.test(l)).length
  const printable = literals.length
    ? literals.filter((l) => /^[\x20-\x7e\s]*$/.test(l)).length / literals.length
    : 0
  const maxLiteral = literals.reduce((m, l) => Math.max(m, l.length), 0)
  const digits = (src.match(/\d/g) || []).length

  return [
    Math.log10(Math.max(10, src.length)),
    Math.log10(Math.max(10, lines.length)),
    src.length / Math.max(1, lines.length) / 100,
    escaped / 10,
    count(src, /string\s*\.\s*char/g),
    count(src, /\bbxor\b|\bbit32\b|\bbit\s*\./g) / 10,
    count(src, /::\s*[A-Za-z0-9_]+\s*::|\bgoto\s+/g) / 10,
    count(src, /while\s+true\s+do/g),
    count(src, /\bloadstring\b|\bload\s*\(/g) / 10,
    digits / Math.max(1, src.length),
    count(src, /\\x[0-9a-fA-F]{2}/g) / 100,
    Math.log10(Math.max(10, maxLiteral)),
    printable,
    count(src, /[A-Za-z0-9+/]{240,}={0,2}/g),
    count(src, /\blocal\s/g) / 100,
    count(src, /\bfunction\b/g) / 50,
    count(src, /\.\./g) / 200,
    count(src, /0x[0-9a-fA-F]+/g) / 100,
    count(src, /\bpcall\b/g) / 20,
    count(src, /\bsetmetatable\b/g) / 20,
    count(src, /#\s*[A-Za-z_(]/g) / 100,
    count(src, /\[\[/g) / 20,
  ]
}

export function benchmark(samples: Sample[], flags: StrategyFlags = {}): Benchmark {
  const started = Date.now()
  const perFamily = new Map<string, FamilyScore>()
  const coverage = new Map<string, { sum: number; files: number }>()
  const metrics = []
  let totalStrings = 0

  for (const sample of samples) {
    const res = deobfuscate(sample.file, sample.src, { strategies: flags })
    const metric = recoveryMetrics(sample.file, sample.src, res)
    metric.family = sample.family
    metrics.push(metric)

    const score = perFamily.get(sample.family) || {
      family: sample.family,
      files: 0,
      strings: 0,
      zeroFiles: 0,
      coverage: null,
      rebuilt: 0,
    }
    score.files += 1
    score.strings += res.recovered.length
    if (!res.recovered.length) score.zeroFiles += 1
    if (res.changed) score.rebuilt += 1
    perFamily.set(sample.family, score)

    const agg = coverage.get(sample.family) || { sum: 0, files: 0 }
    if (metric.coverage !== null) {
      agg.sum += metric.coverage
      agg.files += 1
    }
    coverage.set(sample.family, agg)

    totalStrings += res.recovered.length
  }

  for (const [family, agg] of coverage) {
    const score = perFamily.get(family)
    if (score) score.coverage = agg.files ? Math.round((agg.sum / agg.files) * 10) / 10 : null
  }

  return {
    at: Date.now(),
    files: samples.length,
    totalStrings,
    ms: Date.now() - started,
    families: [...perFamily.values()].sort((a, b) => b.strings - a.strings),
    recovery: summariseRecovery(metrics),
  }
}

function meanStd(matrix: number[][]): { mean: number[]; std: number[] } {
  const dims = matrix[0]?.length || 0
  const mean = new Array(dims).fill(0)
  const std = new Array(dims).fill(0)
  for (const row of matrix) for (let i = 0; i < dims; i += 1) mean[i] += row[i]
  for (let i = 0; i < dims; i += 1) mean[i] /= Math.max(1, matrix.length)
  for (const row of matrix) for (let i = 0; i < dims; i += 1) std[i] += (row[i] - mean[i]) ** 2
  for (let i = 0; i < dims; i += 1) std[i] = Math.sqrt(std[i] / Math.max(1, matrix.length)) || 1
  return { mean, std }
}

function normalise(row: number[], mean: number[], std: number[]): number[] {
  return row.map((v, i) => (v - mean[i]) / std[i])
}

function centroid(rows: number[][]): number[] {
  const dims = rows[0]?.length || 0
  const out = new Array(dims).fill(0)
  for (const row of rows) for (let i = 0; i < dims; i += 1) out[i] += row[i]
  return out.map((v) => v / Math.max(1, rows.length))
}

function distance(a: number[], b: number[]): number {
  let sum = 0
  for (let i = 0; i < a.length; i += 1) sum += (a[i] - b[i]) ** 2
  return sum
}

/** Leave-one-out nearest-centroid evaluation — no training/test leakage. */
export function classify(samples: Sample[]): { result: ClassifierResult; model: ResearchModel } {
  const raw = samples.map((s) => features(s.src))
  const { mean, std } = meanStd(raw)
  const rows = raw.map((r) => normalise(r, mean, std))
  const labels = samples.map((s) => s.family)

  const confusion: Record<string, Record<string, number>> = {}
  let correct = 0
  let evaluated = 0

  for (let i = 0; i < rows.length; i += 1) {
    const byFamily = new Map<string, number[][]>()
    for (let j = 0; j < rows.length; j += 1) {
      if (j === i) continue
      const list = byFamily.get(labels[j]) || []
      list.push(rows[j])
      byFamily.set(labels[j], list)
    }
    if (byFamily.size < 2) continue
    let best = ''
    let bestDist = Number.POSITIVE_INFINITY
    for (const [family, list] of byFamily) {
      const d = distance(rows[i], centroid(list))
      if (d < bestDist) {
        bestDist = d
        best = family
      }
    }
    evaluated += 1
    if (best === labels[i]) correct += 1
    confusion[labels[i]] = confusion[labels[i]] || {}
    confusion[labels[i]][best] = (confusion[labels[i]][best] || 0) + 1
  }

  const families = [...new Set(labels)]
  const perFamily = families.map((family) => {
    const support = labels.filter((l) => l === family).length
    const tp = confusion[family]?.[family] || 0
    const predicted = Object.values(confusion).reduce((n, row) => n + (row[family] || 0), 0)
    return {
      family,
      support,
      recall: support ? Math.round((tp / support) * 100) : 0,
      precision: predicted ? Math.round((tp / predicted) * 100) : 0,
    }
  })

  // Fisher score: between-class variance / within-class variance.
  const overall = centroid(rows)
  const topFeatures = FEATURES.map((name, dim) => {
    let between = 0
    let within = 0
    for (const family of families) {
      const idx = labels.map((l, i) => (l === family ? i : -1)).filter((i) => i >= 0)
      const rowsOf = idx.map((i) => rows[i])
      const c = centroid(rowsOf)
      between += rowsOf.length * (c[dim] - overall[dim]) ** 2
      for (const row of rowsOf) within += (row[dim] - c[dim]) ** 2
    }
    return { name, score: Math.round((between / Math.max(1e-6, within)) * 100) / 100 }
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)

  const model: ResearchModel = {
    at: Date.now(),
    families: families.map((family) => {
      const idx = labels.map((l, i) => (l === family ? i : -1)).filter((i) => i >= 0)
      return { name: family, count: idx.length, centroid: centroid(idx.map((i) => rows[i])) }
    }),
  }

  return {
    result: {
      at: Date.now(),
      samples: evaluated,
      accuracy: evaluated ? Math.round((correct / evaluated) * 1000) / 10 : 0,
      perFamily: perFamily.sort((a, b) => a.recall - b.recall),
      topFeatures,
    },
    model,
  }
}

export function trialStrategies(samples: Sample[], baseline: Benchmark): StrategyTrial[] {
  const candidates: Array<{ name: string; flags: StrategyFlags }> = [
    { name: 'single-byte XOR', flags: { singleByteXor: true } },
    { name: 'ADD/SUB cipher', flags: { addSub: true } },
    { name: 'reversed literals', flags: { reverse: true } },
  ]

  return candidates.map((candidate) => {
    const run = benchmark(samples, candidate.flags)
    const extra = run.totalStrings - baseline.totalStrings
    const improved = run.families.filter((f) => {
      const base = baseline.families.find((b) => b.family === f.family)
      return f.strings > (base?.strings || 0)
    }).length
    return {
      strategy: candidate.name,
      extra,
      filesImproved: improved,
      verdict: extra > 0 ? 'gain' : extra < 0 ? 'loss' : 'flat',
    }
  })
}
