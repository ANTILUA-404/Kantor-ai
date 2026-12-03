import { parseLuaString, printableRatio, type DeobfResult } from './deobf.ts'

export interface RecoveryMetrics {
  file: string
  family: string
  encodedLiterals: number
  decodedLiterals: number
  assembled: number
  /** null when the file has no encoded literals to recover. */
  coverage: number | null
  rebuilt: boolean
  sanity: boolean
  score: number | null
}

const LIT_RE = /"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'/g

/**
 * Honest recovery measurement.
 * We cannot claim 1:1 against the original source: the corpus only ships the
 * obfuscated file. What we can prove is literal coverage (how many encoded
 * literals were decoded) and whether the rebuilt file survives a sanity check.
 */
export function recoveryMetrics(file: string, src: string, res: DeobfResult): RecoveryMetrics {
  const encoded: string[] = []
  for (const match of src.matchAll(LIT_RE)) {
    const inner = match[1] ?? match[2] ?? ''
    if (!inner) continue
    const buf = parseLuaString(inner)
    const escaped = /\\\d{1,3}|\\x[0-9a-fA-F]{2}/.test(inner)
    if (escaped || printableRatio(buf) < 0.9) encoded.push(inner.slice(0, 96))
  }

  const decodedRaws = new Set(
    res.recovered.filter((r) => r.method !== 'assembled').map((r) => r.raw.slice(0, 96)),
  )
  const decoded = encoded.filter((prefix) => decodedRaws.has(prefix)).length
  const assembled = res.recovered.filter((r) => r.method === 'assembled').length

  const coverage = encoded.length ? Math.round((decoded / encoded.length) * 1000) / 10 : null
  const rebuilt = res.changed
  const sanity = rebuilt ? res.rebuilt !== src : true
  const score = coverage === null ? null : Math.round(coverage * 0.7 + (rebuilt && sanity ? 30 : 0))

  return {
    file,
    family: '',
    encodedLiterals: encoded.length,
    decodedLiterals: decoded,
    assembled,
    coverage,
    rebuilt,
    sanity,
    score,
  }
}

export interface RecoveryScore {
  at: number
  overallCoverage: number | null
  filesMeasured: number
  filesRebuilt: number
  assembled: number
  families: Array<{ family: string; coverage: number | null; files: number; rebuilt: number }>
}

export function summariseRecovery(items: RecoveryMetrics[]): RecoveryScore {
  const measured = items.filter((i) => i.coverage !== null)
  const coverage = measured.length
    ? Math.round((measured.reduce((n, i) => n + (i.coverage || 0), 0) / measured.length) * 10) / 10
    : null

  const byFamily = new Map<string, RecoveryMetrics[]>()
  for (const item of items) {
    const list = byFamily.get(item.family) || []
    list.push(item)
    byFamily.set(item.family, list)
  }

  return {
    at: Date.now(),
    overallCoverage: coverage,
    filesMeasured: measured.length,
    filesRebuilt: items.filter((i) => i.rebuilt).length,
    assembled: items.reduce((n, i) => n + i.assembled, 0),
    families: [...byFamily.entries()]
      .map(([family, list]) => {
        const withCoverage = list.filter((i) => i.coverage !== null)
        return {
          family,
          files: list.length,
          rebuilt: list.filter((i) => i.rebuilt).length,
          coverage: withCoverage.length
            ? Math.round((withCoverage.reduce((n, i) => n + (i.coverage || 0), 0) / withCoverage.length) * 10) / 10
            : null,
        }
      })
      .sort((a, b) => (b.coverage ?? -1) - (a.coverage ?? -1)),
  }
}
