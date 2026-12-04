import type { DeobfResult } from './deobf.ts'
import type { IrReport } from './ir.ts'

/**
 * Pattern extraction.
 *
 * A "pattern" is the unit of knowledge the engine team can act on: how this
 * family hides strings, where its opcode table lives, which handlers are
 * visible, and what the next concrete engine change should be. It is derived
 * from measurements (deobf + IR), never invented.
 */

export type RecoveryLevel = 'none' | 'strings' | 'structural' | 'candidate'

export interface PatternRecord {
  id: string
  at: number
  file: string
  family: string
  confidence: number
  recovery: {
    level: RecoveryLevel
    score: number
    verified: boolean
  }
  strings: {
    total: number
    methods: Record<string, number>
    examples: string[]
  }
  decoding: Array<{ method: string; line: number; evidence: string }>
  vm: {
    detected: boolean
    dispatchLine: number | null
    dispatchKind: string | null
    opcodeTable: { line: number; entries: number; min: number; max: number } | null
    handlers: number
    coverage: number
    feasibility: number
  }
  evidence: string[]
  engineHint: string
}

function slug(file: string): string {
  return file.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 90)
}

function shortHash(text: string): string {
  let h = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(36).slice(0, 6)
}

function levelOf(deobf: DeobfResult | undefined, ir: IrReport): RecoveryLevel {
  const strings = deobf?.recovered.length ?? 0
  const rebuilt = Boolean(deobf?.changed) && ir.verify.ok
  if (rebuilt && strings >= 8) return 'candidate'
  if (ir.vm.detected && (ir.vm.opcodeTable || ir.vm.handlers.length >= 6)) return 'structural'
  if (strings > 0) return 'strings'
  return 'none'
}

function scoreOf(deobf: DeobfResult | undefined, ir: IrReport, level: RecoveryLevel): number {
  const strings = deobf?.recovered.length ?? 0
  const stringScore = Math.min(45, strings * 2)
  const verifyScore = Math.round(ir.verify.score / 4)
  const vmScore = Math.round(ir.vm.feasibility / 4)
  const levelBonus = level === 'candidate' ? 20 : level === 'structural' ? 12 : level === 'strings' ? 6 : 0
  return Math.min(100, stringScore + verifyScore + vmScore + levelBonus)
}

function hintFor(deobf: DeobfResult | undefined, ir: IrReport, level: RecoveryLevel): string {
  const table = ir.vm.opcodeTable
  const handlers = ir.vm.handlers.length

  if (ir.vm.states && handlers === 0) {
    return `Flattened state machine: ${ir.vm.states.count} states on variable ${ir.vm.states.variable}${table ? `, ${table.entries}-entry constant pool at line ${table.line}` : ''}. Next engine step: reconstruct the CFG by following state assignments (var = N) and lift block by block; there is no handler array to map.`
  }
  if (table && handlers > 0) {
    return `Opcode table at line ${table.line} (${table.entries} entries, ${table.min}..${table.max}) with ${handlers} handlers mapped (${ir.vm.handlerCoverage}% coverage). Next engine step: execute handler semantics for the mapped opcodes and lift the bytecode; this family cannot be solved by string decoding.`
  }
  if (table && handlers === 0) {
    return `Opcode table at line ${table.line} (${table.entries} entries) but no handler mapping yet. Next engine step: locate the dispatch loop and map opcode -> handler before lifting anything.`
  }
  if (ir.vm.detected) {
    return `VM dispatch detected at line ${ir.vm.dispatch?.line ?? '?'} but no numeric opcode table. Next engine step: follow the dispatch variable to its table (it may be built at runtime) and record the handler order.`
  }
  if (deobf && deobf.recovered.length > 0) {
    const methods = [...new Set(deobf.recovered.map((r) => r.method))].join(', ')
    const first = deobf.recovered[0]
    return `Strings recovered with ${methods}; first proof at line ${first.line}. Next engine step: port this decoder into the static pre-pass (see antilua/autolearn) and add a corpus regression for it.`
  }
  if (level === 'none') {
    return 'No static lever in this sample. Next engine step: classify the family and collect more samples before writing a decoder.'
  }
  return 'Rebuilt output exists but has not cleared the verification bar; next step is fixing structure, not adding decoders.'
}

export function extractPattern(file: string, src: string, deobf: DeobfResult | undefined, ir: IrReport): PatternRecord {
  const level = levelOf(deobf, ir)
  const methods = (deobf?.recovered || []).reduce<Record<string, number>>((acc, item) => {
    acc[item.method] = (acc[item.method] || 0) + 1
    return acc
  }, {})

  const evidence = [
    ...ir.vm.reasons,
    ...(deobf?.recovered.slice(0, 3).map((r) => `line ${r.line}: ${r.method} -> ${r.decoded.slice(0, 80)}`) || []),
    ...(ir.verify.ok ? [] : [`verify: ${ir.verify.issues.join('; ')}`]),
  ].slice(0, 8)

  return {
    id: `${ir.vm.family.toLowerCase().replace(/\s+/g, '-')}-${shortHash(file + src.length)}`,
    at: Date.now(),
    file,
    family: ir.vm.family,
    confidence: ir.vm.confidence,
    recovery: {
      level,
      score: scoreOf(deobf, ir, level),
      verified: ir.verify.ok,
    },
    strings: {
      total: deobf?.recovered.length ?? 0,
      methods,
      examples: (deobf?.recovered || []).slice(0, 6).map((r) => r.decoded.slice(0, 100)),
    },
    decoding: (deobf?.recovered || []).slice(0, 6).map((r) => ({
      method: r.method,
      line: r.line,
      evidence: r.decoded.slice(0, 90),
    })),
    vm: {
      detected: ir.vm.detected,
      dispatchLine: ir.vm.dispatch?.line ?? null,
      dispatchKind: ir.vm.dispatch?.kind ?? null,
      opcodeTable: ir.vm.opcodeTable,
      handlers: ir.vm.handlers.length,
      coverage: ir.vm.handlerCoverage,
      feasibility: ir.vm.feasibility,
    },
    evidence,
    engineHint: hintFor(deobf, ir, level),
  }
}

export function patternArtifacts(records: PatternRecord[]): Array<{ path: string; content: string }> {
  const files = records.map((record) => ({
    path: `patterns/${slug(record.family)}/${slug(record.file.split('/').pop() || record.id)}.json`,
    content: JSON.stringify(record, null, 2),
  }))
  if (!records.length) return files

  const rows = records
    .slice()
    .sort((a, b) => b.recovery.score - a.recovery.score)
    .map(
      (r) =>
        `| \`${r.file}\` | ${r.family} | ${r.recovery.level} | ${r.recovery.score} | ${r.strings.total} | ${
          r.vm.opcodeTable ? r.vm.opcodeTable.entries : '—'
        } | ${r.vm.handlers} |`,
    )
    .join('\n')

  const index = `# PATTERN LIBRARY — batch ${new Date().toISOString().slice(0, 16).replace('T', ' ')}

Machine-readable records live next to this file (\`patterns/<family>/*.json\`).
Each record is evidence-backed: decoding methods, opcode table location, handler
count, and one concrete next step for the engine.

| File | Family | Level | Score | Strings | Opcode table | Handlers |
| --- | --- | --- | ---: | ---: | ---: | ---: |
${rows}

Levels: \`none\` → \`strings\` → \`structural\` (VM mapped) → \`candidate\` (rebuilt + verified).
\`candidate\` is **not** a 1:1 source claim; the corpus has no ground truth to diff.
`

  return [...files, { path: 'patterns/INDEX.md', content: index }]
}
