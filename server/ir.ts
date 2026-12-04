import type { DeobfResult } from './deobf.ts'

/**
 * Static IR / VM analysis.
 *
 * The old pipeline answered "which strings decode?". This layer answers the
 * questions that decide whether a VM family is crackable at all: is there a
 * dispatch loop, is there an opcode table, how many handlers are visible, and
 * how much of the bytecode is actually mapped. Nothing here executes a sample.
 */

export interface ConstantPool {
  kind: 'numeric' | 'function' | 'mixed'
  line: number
  entries: number
  min: number
  max: number
  sequential: number
  sample: string
}

export interface HandlerRef {
  opcode: number
  line: number
  name: string
  snippet: string
}

export interface DispatchInfo {
  line: number
  kind: 'while-true' | 'repeat' | 'goto-loop' | 'state-machine'
  comparisons: number
  snippet: string
}

export interface VerifyResult {
  ok: boolean
  score: number
  issues: string[]
  openBlocks: number
  closeBlocks: number
}

export interface IrReport {
  file: string
  lines: number
  bytes: number
  vm: {
    detected: boolean
    confidence: number
    family: string
    dispatch: DispatchInfo | null
    pools: ConstantPool[]
    opcodeTable: { line: number; entries: number; min: number; max: number } | null
    handlers: HandlerRef[]
    states: { variable: string; count: number; values: number[] } | null
    handlerCoverage: number
    feasibility: number
    reasons: string[]
  }
  structure: {
    functions: number
    locals: number
    loops: number
    branches: number
    gotos: number
    calls: number
    bitops: number
    envHooks: number
    loaders: number
    maxNesting: number
  }
  verify: VerifyResult
  recovered: {
    strings: number
    payloads: number
    rebuiltBytes: number
    methods: Record<string, number>
  }
  artifacts: Array<{ path: string; content: string; kind: string }>
}

/* ----------------------------------------------------------------- helpers */

function lineAt(src: string, index: number): number {
  let line = 1
  for (let i = 0; i < index && i < src.length; i += 1) {
    if (src[i] === '\n') line += 1
  }
  return line
}

function slug(file: string): string {
  return file.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 90)
}

function snippet(src: string, index: number, length = 90): string {
  return src.slice(index, index + length).replace(/\s+/g, ' ').trim()
}

function count(src: string, re: RegExp): number {
  return (src.match(re) || []).length
}

/** Remove comments and string bodies so keyword counting is not fooled. */
function stripLua(src: string): string {
  let out = ''
  let i = 0
  while (i < src.length) {
    const ch = src[i]
    const next = src[i + 1]
    if (ch === '-' && next === '-') {
      if (src.startsWith('--[[', i) || src.startsWith('--[=[', i)) {
        const close = src.startsWith('--[[', i) ? ']]' : ']=]'
        const end = src.indexOf(close, i + 4)
        i = end === -1 ? src.length : end + close.length
        continue
      }
      const end = src.indexOf('\n', i)
      i = end === -1 ? src.length : end
      continue
    }
    if (ch === '"' || ch === "'") {
      const quote = ch
      i += 1
      while (i < src.length) {
        if (src[i] === '\\') {
          i += 2
          continue
        }
        if (src[i] === quote) {
          i += 1
          break
        }
        i += 1
      }
      out += '""'
      continue
    }
    if (ch === '[' && (next === '[' || next === '=')) {
      const longOpen = /^\[(=*)\[/.exec(src.slice(i, i + 8))
      if (longOpen) {
        const close = `]${longOpen[1]}]`
        const end = src.indexOf(close, i + longOpen[0].length)
        i = end === -1 ? src.length : end + close.length
        out += '""'
        continue
      }
    }
    out += ch
    i += 1
  }
  return out
}

/* ------------------------------------------------------------ verification */

/**
 * Cheap but honest Lua/Luau sanity check for the rebuilt output: balanced
 * blocks, no dangling long strings, no VM placeholders left behind.
 */
export function verifyLua(text: string): VerifyResult {
  const code = stripLua(text)
  const issues: string[] = []

  const functions = count(code, /\bfunction\b/g)
  const ifs = count(code, /\bif\b/g)
  const fors = count(code, /\bfor\b/g)
  const whiles = count(code, /\bwhile\b/g)
  const dos = count(code, /\bdo\b/g)
  const repeats = count(code, /\brepeat\b/g)
  const ends = count(code, /\bend\b/g)
  const untils = count(code, /\buntil\b/g)

  // `for ... do` and `while ... do` carry their own `do`; only standalone `do`
  // opens an extra block.
  const standaloneDo = Math.max(0, dos - fors - whiles)
  const open = functions + ifs + fors + whiles + standaloneDo + repeats
  const close = ends + untils
  const delta = open - close

  if (delta !== 0) issues.push(`${delta > 0 ? 'missing' : 'extra'} ${Math.abs(delta)} block terminator(s)`)
  if (/\(nil\)/.test(text)) issues.push('contains unresolved (nil) VM placeholders')
  if (/--\[\[/.test(text) && !/\]\]/.test(text)) issues.push('unterminated long comment')
  if (text.length > 0 && text.length < 24) issues.push('output is suspiciously short')

  let score = 100
  score -= Math.min(60, Math.abs(delta) * 8)
  score -= issues.filter((i) => i.includes('(nil)')).length * 12
  score -= issues.filter((i) => i.includes('unterminated')).length * 10
  score = Math.max(0, Math.min(100, score))

  return { ok: issues.length === 0, score, issues, openBlocks: open, closeBlocks: close }
}

/* ------------------------------------------------------------------ pools */

function numericPools(src: string): ConstantPool[] {
  const out: ConstantPool[] = []
  const re = /\{([\d\s,.\-]{80,})\}/g
  for (const match of src.matchAll(re)) {
    const body = match[1]
    const numbers = body
      .split(',')
      .map((v) => Number(v.trim()))
      .filter((n) => Number.isFinite(n))
    if (numbers.length < 48) continue
    const min = Math.min(...numbers)
    const max = Math.max(...numbers)
    let sequential = 0
    for (let i = 1; i < numbers.length; i += 1) if (numbers[i] === numbers[i - 1] + 1) sequential += 1
    out.push({
      kind: 'numeric',
      line: lineAt(src, match.index ?? 0),
      entries: numbers.length,
      min,
      max,
      sequential: Math.round((sequential / Math.max(1, numbers.length - 1)) * 100),
      sample: numbers.slice(0, 10).join(', '),
    })
  }
  return out.sort((a, b) => b.entries - a.entries).slice(0, 6)
}

function functionPools(src: string): ConstantPool[] {
  const out: ConstantPool[] = []
  const re = /\{([^{}]{200,})\}/g
  for (const match of src.matchAll(re)) {
    const body = match[1]
    const entries = count(body, /\bfunction\b/g)
    if (entries < 6) continue
    out.push({
      kind: 'function',
      line: lineAt(src, match.index ?? 0),
      entries,
      min: 0,
      max: entries - 1,
      sequential: 100,
      sample: body.replace(/\s+/g, ' ').slice(0, 80),
    })
  }
  return out.sort((a, b) => b.entries - a.entries).slice(0, 4)
}

/* --------------------------------------------------------------- dispatch */

/** Flattened scripts dispatch on a state variable (`if Cz == 52 then ...`). */
function findStateMachine(src: string): { variable: string; count: number; values: number[]; line: number } | null {
  const byVar = new Map<string, { values: Set<number>; line: number }>()
  for (const match of src.matchAll(/\b([A-Za-z_]\w*)\s*==\s*(\d+)/g)) {
    const name = match[1]
    const value = Number(match[2])
    const entry = byVar.get(name) || { values: new Set<number>(), line: lineAt(src, match.index ?? 0) }
    entry.values.add(value)
    byVar.set(name, entry)
  }
  let best: { variable: string; count: number; values: number[]; line: number } | null = null
  for (const [variable, entry] of byVar) {
    if (entry.values.size < 8) continue
    if (!best || entry.values.size > best.count) {
      best = { variable, count: entry.values.size, values: [...entry.values].sort((a, b) => a - b), line: entry.line }
    }
  }
  return best
}

function findDispatch(src: string): DispatchInfo | null {
  const loops = [
    { kind: 'while-true' as const, re: /while\s+true\s+do/g },
    { kind: 'repeat' as const, re: /\brepeat\b/g },
    { kind: 'goto-loop' as const, re: /::\s*[A-Za-z0-9_]+\s*::/g },
  ]
  let best: DispatchInfo | null = null
  for (const loop of loops) {
    for (const match of src.matchAll(loop.re)) {
      const index = match.index ?? 0
      const window = src.slice(index, index + 2400)
      const comparisons = count(window, /\b(?:if|elseif)\b[^\n]{0,60}==\s*\d+/g)
      const tableLookup = count(window, /\[\s*[A-Za-z_]\w*\s*\]\s*\(/g)
      if (comparisons < 3 && tableLookup < 2) continue
      const candidate: DispatchInfo = {
        line: lineAt(src, index),
        kind: loop.kind,
        comparisons: comparisons + tableLookup,
        snippet: snippet(src, index, 110),
      }
      if (!best || candidate.comparisons > best.comparisons) best = candidate
    }
  }
  return best
}

/* --------------------------------------------------------------- handlers */


/**
 * Function-array VMs (IronBrew-style) store handlers as a table of closures
 * rather than `if op == N` chains. Walk balanced braces and index every
 * top-level `function` entry so the opcode -> handler map exists at all.
 */
function functionTableHandlers(src: string): HandlerRef[] {
  const out: HandlerRef[] = []
  for (const match of src.matchAll(/=\s*\{/g)) {
    const open = (match.index ?? 0) + match[0].length - 1
    let depth = 0
    let i = open
    let entryStart = open + 1
    let index = 0
    const entries: Array<{ index: number; line: number; snippet: string }> = []

    while (i < src.length) {
      const ch = src[i]
      if (ch === '{') depth += 1
      else if (ch === '}') {
        depth -= 1
        if (depth === 0) {
          const body = src.slice(entryStart, i)
          if (/\bfunction\b/.test(body)) {
            index += 1
            entries.push({ index, line: lineAt(src, entryStart), snippet: snippet(src, entryStart, 60) })
          }
          break
        }
      } else if (ch === ',' && depth === 1) {
        const body = src.slice(entryStart, i)
        const explicit = /^\s*\[\s*(\d+)\s*\]\s*=/.exec(body)
        if (/\bfunction\b/.test(body)) {
          index += 1
          entries.push({
            index: explicit ? Number(explicit[1]) : index,
            line: lineAt(src, entryStart),
            snippet: snippet(src, entryStart, 60),
          })
        }
        entryStart = i + 1
      }
      i += 1
    }

    if (entries.length >= 8) {
      for (const entry of entries) {
        out.push({
          opcode: entry.index,
          line: entry.line,
          name: `table[${entry.index}]`,
          snippet: entry.snippet,
        })
      }
      if (out.length >= 8) break
    }
  }
  return out
}

function findHandlers(src: string): { handlers: HandlerRef[]; tableLine: number | null } {
  const handlers = new Map<number, HandlerRef>()

  // Opcode comparisons are only credible when one variable is compared against
  // many distinct numbers — a lone `if x == 5 then` is ordinary logic, not a VM.
  const byVar = new Map<string, Map<number, { line: number; snippet: string }>>()
  for (const match of src.matchAll(/\b(?:if|elseif)\s+([A-Za-z_]\w*)\s*==\s*(\d+)\s+then/g)) {
    const name = match[1]
    const opcode = Number(match[2])
    const ops = byVar.get(name) || new Map()
    if (!ops.has(opcode)) {
      ops.set(opcode, {
        line: lineAt(src, match.index ?? 0),
        snippet: snippet(src, (match.index ?? 0) + match[0].length, 70),
      })
    }
    byVar.set(name, ops)
  }

  for (const [name, ops] of byVar) {
    if (ops.size < 6) continue
    for (const [opcode, info] of ops) {
      if (handlers.has(opcode)) continue
      handlers.set(opcode, { opcode, line: info.line, name: `${name} == ${opcode}`, snippet: info.snippet })
    }
  }

  for (const match of src.matchAll(/\[\s*(\d+)\s*\]\s*=\s*function/g)) {
    const opcode = Number(match[1])
    if (handlers.has(opcode)) continue
    handlers.set(opcode, {
      opcode,
      line: lineAt(src, match.index ?? 0),
      name: `handler[${opcode}]`,
      snippet: snippet(src, match.index ?? 0, 70),
    })
  }

  if (handlers.size < 8) {
    for (const ref of functionTableHandlers(src)) {
      if (!handlers.has(ref.opcode)) handlers.set(ref.opcode, ref)
    }
  }

  const tableMatch = /\b(?:local\s+)?([A-Za-z_]\w*)\s*=\s*\{/.exec(src)
  const tableLine = tableMatch ? lineAt(src, tableMatch.index) : null

  return {
    handlers: [...handlers.values()].sort((a, b) => a.opcode - b.opcode).slice(0, 256),
    tableLine,
  }
}

/* -------------------------------------------------------------------- main */

const PATH_FAMILIES: Array<[RegExp, string]> = [
  [/^77fuscator$/i, '77fuscator'],
  [/^boronide$/i, 'Boronide'],
  [/^hercules$/i, 'Hercules'],
  [/^ironbrew1$/i, 'IronBrew 1'],
  [/^ironbrew2$/i, 'IronBrew 2'],
  [/^ironbrew3$/i, 'IronBrew 3'],
  [/^lps$/i, 'LPS'],
  [/^luaobfuscator$/i, 'LuaObfuscator'],
  [/^luraph$/i, 'Luraph'],
  [/^moonsec$/i, 'MoonSec'],
  [/^moonveil$/i, 'MoonVeil'],
  [/^prometheus$/i, 'Prometheus'],
  [/^psu$/i, 'PSU'],
  [/^synapsexen$/i, 'SynapseXen'],
  [/^wynfuscate$/i, 'wYnFuscate'],
]

const FAMILY_MARKERS: Array<[string, RegExp, number]> = [
  ['Luraph', /\bLuraph\b/gi, 2],
  ['IronBrew', /\bIronBrew\b/gi, 2],
  ['Boronide', /\bBoronide\b/gi, 1],
  ['SynapseXen', /\bSynapseXen\b|\bSynapse\s+Xen\b/gi, 1],
  ['MoonSec', /\bMoonSec\b/gi, 2],
  ['PSU', /\bPSU\b/g, 2],
  ['Prometheus', /\bPrometheus\b/gi, 2],
  ['LuaObfuscator', /\bLuaObfuscator\b/gi, 1],
]

export function analyzeStructure(file: string, src: string, deobf?: DeobfResult): IrReport {
  const code = stripLua(src)
  const lines = src.split('\n').length

  const pools = [...numericPools(src), ...functionPools(src)].sort((a, b) => b.entries - a.entries)
  const stateMachine = findStateMachine(src)
  const dispatch = findDispatch(src) || (stateMachine
    ? {
        line: stateMachine.line,
        kind: 'state-machine' as const,
        comparisons: stateMachine.count,
        snippet: snippet(src, 0, 110),
      }
    : null)
  const { handlers, tableLine } = findHandlers(src)

  const numeric = pools.filter((p) => p.kind === 'numeric')
  const biggest = numeric[0]
  const opcodeTable = biggest
    ? { line: biggest.line, entries: biggest.entries, min: biggest.min, max: biggest.max }
    : null

  let family = 'unknown'
  let familyHits = 0
  for (const segment of file.split('/')) {
    const hit = PATH_FAMILIES.find(([re]) => re.test(segment))
    if (hit) {
      family = hit[1]
      break
    }
  }
  let markerFamily = 'unknown'
  for (const [name, re, threshold] of FAMILY_MARKERS) {
    const hits = count(src, re)
    if (hits >= threshold && hits > familyHits) {
      markerFamily = name
      familyHits = hits
    }
  }
  if (family === 'unknown') family = markerFamily

  const structure = {
    functions: count(code, /\bfunction\b/g),
    locals: count(code, /\blocal\b/g),
    loops: count(code, /\bwhile\b|\bfor\b|\brepeat\b/g),
    branches: count(code, /\bif\b|\belseif\b/g),
    gotos: count(code, /::\s*[A-Za-z0-9_]+\s*::/g),
    calls: count(code, /[A-Za-z_]\w*\s*\(/g),
    bitops: count(code, /\bbxor\b|\bbit32\b|\bbit\s*\./g),
    envHooks: count(code, /\bgetfenv\b|\bsetfenv\b/g),
    loaders: count(code, /\bloadstring\b|\bload\s*\(/g),
    maxNesting: 0,
  }

  let depth = 0
  for (const token of code.matchAll(/\b(function|if|for|while|do|end)\b/g)) {
    if (token[1] === 'end') depth = Math.max(0, depth - 1)
    else depth += 1
    structure.maxNesting = Math.max(structure.maxNesting, depth)
  }

  let confidence = 0
  const reasons: string[] = []

  if (biggest && biggest.entries >= 48) {
    confidence += 30
    reasons.push(`${biggest.entries}-entry numeric pool at line ${biggest.line}`)
  }
  if (dispatch) {
    confidence += 25
    reasons.push(
      dispatch.kind === 'state-machine'
        ? `flattened state machine: ${stateMachine?.count ?? dispatch.comparisons} states on ${stateMachine?.variable} at line ${dispatch.line}`
        : `${dispatch.kind} dispatch with ${dispatch.comparisons} opcode comparisons at line ${dispatch.line}`,
    )
  }
  if (stateMachine && stateMachine.count >= 16) confidence += 10
  if (handlers.length >= 8) {
    confidence += 20
    reasons.push(`${handlers.length} opcode handlers visible`)
  }
  if (structure.envHooks >= 2) {
    confidence += 10
    reasons.push(`${structure.envHooks} environment hooks (getfenv/setfenv)`)
  }
  if (structure.bitops >= 8) {
    confidence += 10
    reasons.push(`${structure.bitops} bit operations (xorshift/rol style VM math)`)
  }
  if (structure.loaders > 0) {
    confidence += 5
    reasons.push('loadstring/load present')
  }
  if (family !== 'unknown') {
    confidence += 5
    reasons.push(
      markerFamily === family
        ? `family marker: ${family} (${familyHits} hit${familyHits === 1 ? '' : 's'})`
        : `family from corpus path: ${family}${markerFamily !== 'unknown' ? ` (embedded ${markerFamily} marker)` : ''}`,
    )
  }
  confidence = Math.min(100, confidence)

  const maxOpcode = handlers.length ? Math.max(...handlers.map((h) => h.opcode)) : 0
  const opcodeSpan = opcodeTable
    ? Math.max(1, opcodeTable.max - opcodeTable.min + 1)
    : maxOpcode > 0
      ? maxOpcode + 1
      : 0
  const handlerCoverage = opcodeSpan ? Math.min(100, Math.round((handlers.length / opcodeSpan) * 100)) : 0

  const decoded = deobf?.recovered.length ?? 0
  const stringScore = deobf ? Math.min(100, Math.round((decoded / 24) * 100)) : 0
  const feasibility = Math.round(
    (opcodeTable ? 30 : 0) +
      (dispatch ? 25 : 0) +
      (stateMachine && stateMachine.count >= 16 ? 10 : 0) +
      Math.min(20, handlers.length) +
      Math.min(15, Math.round(stringScore / 7)) +
      (deobf?.changed ? 10 : 0),
  )

  const verify = verifyLua(deobf?.rebuilt || src)

  const recovered = {
    strings: decoded,
    payloads: deobf?.payloads.length ?? 0,
    rebuiltBytes: deobf?.rebuilt?.length ?? 0,
    methods: (deobf?.recovered || []).reduce<Record<string, number>>((acc, item) => {
      acc[item.method] = (acc[item.method] || 0) + 1
      return acc
    }, {}),
  }

  const report: IrReport = {
    file,
    lines,
    bytes: src.length,
    vm: {
      detected: confidence >= 45,
      confidence,
      family,
      dispatch,
      pools: pools.slice(0, 6),
      opcodeTable,
      handlers,
      states: stateMachine
        ? { variable: stateMachine.variable, count: stateMachine.count, values: stateMachine.values.slice(0, 64) }
        : null,
      handlerCoverage,
      feasibility: Math.min(100, feasibility),
      reasons,
    },
    structure,
    verify,
    recovered,
    artifacts: [],
  }

  const plan = {
    file,
    generatedAt: new Date().toISOString(),
    stages: [
      { stage: 'collect', status: 'ok', detail: `${lines} lines · ${src.length} bytes` },
      { stage: 'decode-strings', status: decoded ? 'ok' : 'empty', detail: `${decoded} strings · ${deobf?.payloads.length ?? 0} payloads` },
      { stage: 'detect-vm', status: report.vm.detected ? 'ok' : 'skip', detail: `confidence ${confidence}/100 · family ${family}` },
      { stage: 'opcode-table', status: opcodeTable ? 'ok' : 'missing', detail: opcodeTable ? `${opcodeTable.entries} entries (${opcodeTable.min}..${opcodeTable.max})` : 'no numeric pool >= 48' },
      { stage: 'map-handlers', status: handlers.length ? 'ok' : 'missing', detail: `${handlers.length} handlers · coverage ${handlerCoverage}%` },
      { stage: 'rebuild', status: deobf?.changed ? 'ok' : 'skip', detail: `${recovered.rebuiltBytes} bytes` },
      { stage: 'verify', status: verify.ok ? 'ok' : 'warn', detail: `score ${verify.score}/100${verify.issues.length ? ` · ${verify.issues.join('; ')}` : ''}` },
    ],
    vm: report.vm,
    structure,
    verify,
    recovered,
  }

  report.artifacts = [
    { path: `ir/${slug(file)}/plan.json`, content: JSON.stringify(plan, null, 2), kind: 'plan' },
    {
      path: `ir/${slug(file)}/handlers.json`,
      content: JSON.stringify(
        {
          file,
          family,
          opcodeTable,
          coverage: handlerCoverage,
          handlers,
          tableLine,
        },
        null,
        2,
      ),
      kind: 'handlers',
    },
  ]

  return report
}

/** Aggregate VM posture for a batch, used by the report header. */
export function summariseIr(reports: IrReport[]) {
  const detected = reports.filter((r) => r.vm.detected || r.vm.handlers.length >= 6)
  const tables = reports.filter((r) => r.vm.opcodeTable)
  const handlers = reports.reduce((n, r) => n + r.vm.handlers.length, 0)
  const verified = reports.filter((r) => r.verify.ok)
  const avgFeasibility = reports.length
    ? Math.round(reports.reduce((n, r) => n + r.vm.feasibility, 0) / reports.length)
    : 0

  return {
    files: reports.length,
    vmFiles: detected.length,
    opcodeTables: tables.length,
    handlers,
    verified: verified.length,
    avgFeasibility,
    families: [...new Set(reports.map((r) => r.vm.family).filter((f) => f !== 'unknown'))],
  }
}
