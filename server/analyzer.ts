import { nextId } from './store.ts'
import type { Finding, ScanResult, Severity } from './types.ts'

interface Rule {
  id: string
  kind: string
  severity: Severity
  weight: number
  re: RegExp
  note: string
  exts?: string[]
  /** count-based rules only fire after N hits */
  threshold?: number
}

const LUA_EXT = ['.lua', '.luau']

const RULES: Rule[] = [
  {
    id: 'dynamic-load',
    kind: 'dynamic-load',
    severity: 'high',
    weight: 18,
    re: /\b(loadstring|load)\s*\(/g,
    note: 'Runtime code loading — a classic unpacking stub. Trace the argument back to the string table.',
  },
  {
    id: 'string-char',
    kind: 'string-encoding',
    severity: 'medium',
    weight: 9,
    re: /string\s*\.\s*char\s*\(/g,
    note: 'Character-by-character string construction. Usually a decoded constant table.',
    exts: LUA_EXT,
    threshold: 12,
  },
  {
    id: 'decimal-escape',
    kind: 'string-encoding',
    severity: 'medium',
    weight: 7,
    re: /\\\d{1,3}/g,
    note: 'Decimal escape sequences in string literals — likely encoded payload.',
    exts: LUA_EXT,
    threshold: 25,
  },
  {
    id: 'env-access',
    kind: 'env-manipulation',
    severity: 'high',
    weight: 14,
    re: /\b(getfenv|setfenv|getgenv|getrenv|hookfunction|hookmetamethod)\b/g,
    note: 'Environment tampering / executor bridge. Map what it exposes to the payload.',
  },
  {
    id: 'anti-debug',
    kind: 'anti-analysis',
    severity: 'medium',
    weight: 11,
    re: /\bdebug\s*\.\s*(getinfo|getlocal|sethook|traceback)\b/g,
    note: 'Debug introspection, often paired with anti-tamper checks.',
  },
  {
    id: 'vm-loop',
    kind: 'vm-dispatcher',
    severity: 'critical',
    weight: 24,
    re: /\bwhile\s+true\s+do\b/g,
    note: 'Main interpreter loop candidate. Look for an opcode table indexed inside this block.',
    exts: LUA_EXT,
  },
  {
    id: 'label-goto',
    kind: 'flattened-cfg',
    severity: 'medium',
    weight: 8,
    re: /::\s*[A-Za-z0-9_]+\s*::|\bgoto\s+[A-Za-z0-9_]+/g,
    note: 'Label/goto scaffolding — typical of control-flow flattening.',
    exts: LUA_EXT,
    threshold: 10,
  },
  {
    id: 'bitops',
    kind: 'vm-arithmetic',
    severity: 'low',
    weight: 6,
    re: /\bbit32\b|\bbit\s*\.\s*(bxor|band|bor|lshift|rshift)\b/g,
    note: 'Bitwise operations, common in VM opcode decoding and hash checks.',
    exts: LUA_EXT,
    threshold: 6,
  },
  {
    id: 'exec-eval',
    kind: 'dynamic-exec',
    severity: 'high',
    weight: 16,
    re: /\b(exec|eval|compile|__import__)\s*\(/g,
    note: 'Dynamic execution of generated code. Verify the input is not attacker-controlled.',
    exts: ['.py'],
  },
  {
    id: 'marshal',
    kind: 'serialized-payload',
    severity: 'high',
    weight: 15,
    re: /\b(marshal\.loads|zlib\.decompress|bz2\.decompress|lzma\.decompress)\b/g,
    note: 'Packed payload loader. Dump the decompressed buffer before continuing.',
    exts: ['.py'],
  },
  {
    id: 'b64',
    kind: 'encoded-blob',
    severity: 'medium',
    weight: 10,
    re: /\b(base64\.b64decode|b64decode|atob|Buffer\.from\s*\([^)]*base64)\b/g,
    note: 'Base64 decoding of an embedded blob — extract and decode it statically.',
  },
  {
    id: 'js-eval',
    kind: 'dynamic-exec',
    severity: 'high',
    weight: 15,
    re: /\b(new\s+Function|eval)\s*\(/g,
    note: 'Dynamic JS execution. Deobfuscate the generated source rather than running it.',
    exts: ['.js', '.mjs', '.cjs', '.ts', '.jsx', '.tsx'],
  },
  {
    id: 'bare-except',
    kind: 'slop',
    severity: 'medium',
    weight: 9,
    re: /^\s*except\s*:/g,
    note: 'Bare except swallows every failure, including the one you actually need to see.',
    exts: ['.py'],
  },
  {
    id: 'debug-print',
    kind: 'slop',
    severity: 'low',
    weight: 4,
    re: /^\s*(print|console\.log)\s*\(/g,
    note: 'Debug output left in library code. Route it through a logger or drop it.',
    threshold: 4,
  },
  {
    id: 'todo',
    kind: 'slop',
    severity: 'info',
    weight: 2,
    re: /\b(TODO|FIXME|HACK|XXX)\b/g,
    note: 'Unfinished work marker. Either resolve it or file it as a tracked task.',
    threshold: 3,
  },
  {
    id: 'long-line',
    kind: 'readability',
    severity: 'low',
    weight: 3,
    re: /^.{400,}$/gm,
    note: 'Line far beyond a readable width — usually a minified/obfuscated payload.',
    threshold: 2,
  },
]

interface BehaviorRule {
  id: string
  kind: string
  severity: Severity
  weight: number
  note: string
  test: (src: string) => boolean
}

const BEHAVIOR_RULES: BehaviorRule[] = [
  {
    id: 'dumper',
    kind: 'dumper-behavior',
    severity: 'critical',
    weight: 32,
    note: 'Hooks loadstring through getgenv and pulls remote code — a script-dumper/exfiltration pattern.',
    test: (s) => /getgenv\b/.test(s) && /\.loadstring\s*=/.test(s) && /HttpGet|HttpGetAsync|request\s*\(/.test(s),
  },
  {
    id: 'loadstring-hook',
    kind: 'loader-hook',
    severity: 'high',
    weight: 20,
    note: 'Replaces loadstring in the shared environment. Every chunk in the process can be intercepted.',
    test: (s) => /getgenv\b/.test(s) && /\.loadstring\s*=/.test(s),
  },
  {
    id: 'remote-fetch',
    kind: 'remote-fetch',
    severity: 'medium',
    weight: 10,
    note: 'Fetches code or config over HTTP at runtime. The remote payload is not in this file.',
    test: (s) => /HttpGetAsync|HttpGet\s*\(|request\s*\(\s*\{/.test(s),
  },
  {
    id: 'ui-overlay',
    kind: 'ui-overlay',
    severity: 'low',
    weight: 4,
    note: 'Builds a ScreenGui overlay. Usually a control panel or a dumper interface.',
    test: (s) => /["']ScreenGui["']/.test(s),
  },
]

const BLOB_RULES: Array<{ re: RegExp; kind: string; severity: Severity; weight: number; note: string }> = [
  {
    re: /[A-Za-z0-9+/]{240,}={0,2}/g,
    kind: 'encoded-blob',
    severity: 'high',
    weight: 20,
    note: 'Very long base64-looking literal. Extract and decode it before dynamic analysis.',
  },
  {
    re: /(?:\\x[0-9a-fA-F]{2}){24,}/g,
    kind: 'encoded-blob',
    severity: 'high',
    weight: 18,
    note: 'Long hex escape run — packed bytes hidden in a string literal.',
  },
  {
    re: /\{[0-9,\s]{3000,}\}/g,
    kind: 'constant-pool',
    severity: 'high',
    weight: 18,
    note: 'Huge numeric constant pool — likely the VM opcode/prototype table.',
  },
]

const FAMILIES = [
  'ironbrew', 'luraph', 'moonsec', 'synapse', 'psu', 'boronide', 'hercules',
  'wynfuscate', 'prometheus', '77fuscator', 'luaobfuscator', 'moonveil', 'ironbrew2',
]

function entropy(sample: string): number {
  if (!sample) return 0
  const counts = new Map<string, number>()
  for (const ch of sample) counts.set(ch, (counts.get(ch) || 0) + 1)
  let h = 0
  for (const n of counts.values()) {
    const p = n / sample.length
    h -= p * Math.log2(p)
  }
  return Math.round(h * 100) / 100
}

function lineAt(content: string, index: number): number {
  let line = 1
  for (let i = 0; i < index && i < content.length; i += 1) {
    if (content.charCodeAt(i) === 10) line += 1
  }
  return line
}

function snippet(content: string, index: number): string {
  const start = content.lastIndexOf('\n', index) + 1
  const end = content.indexOf('\n', index)
  const raw = content.slice(start, end === -1 ? content.length : end).trim()
  return raw.length > 150 ? `${raw.slice(0, 147)}...` : raw
}

function detectFamily(file: string, content: string): string | null {
  const hay = `${file} ${content.slice(0, 4000)}`.toLowerCase()
  return FAMILIES.find((f) => hay.includes(f)) || null
}

export function analyzeFile(file: string, content: string, agentId: string): ScanResult {
  const ext = file.slice(file.lastIndexOf('.')).toLowerCase()
  const lines = content.split(/\r?\n/)
  const findings: Finding[] = []
  let score = 0
  const family = detectFamily(file, content)

  const add = (line: number, kind: string, severity: Severity, evidence: string, note: string) => {
    if (findings.length >= 40) return
    const withFamily =
      family && (severity === 'high' || severity === 'critical') ? `${note} Family marker: ${family}.` : note
    findings.push({
      id: nextId('f'),
      agentId,
      file,
      line,
      kind,
      severity,
      evidence,
      note: withFamily,
      at: Date.now(),
    })
  }

  for (const rule of RULES) {
    if (rule.exts && !rule.exts.includes(ext)) continue
    const matches = [...content.matchAll(rule.re)]
    if (!matches.length) continue
    if (rule.threshold && matches.length < rule.threshold) continue
    const gain = Math.min(rule.weight * (rule.threshold ? 1 : Math.min(matches.length, 4)), 40)
    score += gain
    const worst = rule.threshold ? matches[Math.min(matches.length - 1, 5)] : matches[0]
    add(
      lineAt(content, worst.index ?? 0),
      rule.kind,
      rule.severity,
      snippet(content, worst.index ?? 0),
      `${rule.note} (${matches.length} hit${matches.length > 1 ? 's' : ''})`,
    )
  }

  for (const blob of BLOB_RULES) {
    const matches = [...content.matchAll(blob.re)]
    if (!matches.length) continue
    score += blob.weight
    add(lineAt(content, matches[0].index ?? 0), blob.kind, blob.severity, snippet(content, matches[0].index ?? 0), blob.note)
  }

  // long function bodies: a cheap proxy for "this should be split"
  const defRe = /^(?:def |function |local function |async function )/gm
  const defs = [...content.matchAll(defRe)].map((m) => lineAt(content, m.index ?? 0))
  for (let i = 0; i < defs.length; i += 1) {
    const span = (defs[i + 1] ?? lines.length + 1) - defs[i]
    if (span > 160) {
      score += 6
      add(defs[i], 'long-function', 'low', lines[defs[i] - 1]?.trim().slice(0, 140) || '', `Function spans ~${span} lines. Split it before patching, or the diff will be unreviewable.`)
      break
    }
  }

  for (const behavior of BEHAVIOR_RULES) {
    if (!behavior.test(content)) continue
    const match = content.search(
      behavior.id === 'dumper' || behavior.id === 'loadstring-hook' ? /getgenv\b/ : /HttpGet|ScreenGui/,
    )
    score += behavior.weight
    add(
      match >= 0 ? lineAt(content, match) : 1,
      behavior.kind,
      behavior.severity,
      match >= 0 ? snippet(content, match) : behavior.id,
      behavior.note,
    )
  }

  const stringLiterals = [...content.matchAll(/"([^"\n]{24,})"|'([^'\n]{24,})'/g)]
    .slice(0, 200)
    .map((m) => m[1] || m[2] || '')
  const avgEntropy = stringLiterals.length
    ? Math.round((stringLiterals.reduce((sum, s) => sum + entropy(s), 0) / stringLiterals.length) * 100) / 100
    : 0
  if (avgEntropy > 4.6 && stringLiterals.length > 8) {
    score += 10
    add(1, 'high-entropy-strings', 'medium', `avg entropy ${avgEntropy} over ${stringLiterals.length} literals`, 'String literals look encrypted/compressed. Try a static XOR/RC4 sweep on the table.')
  }

  const sloc = lines.filter((l) => l.trim() && !/^\s*(#|--|\/\/)/.test(l)).length
  const comments = lines.filter((l) => /^\s*(#|--|\/\/)/.test(l)).length

  return {
    file,
    lines: lines.length,
    score: Math.max(0, Math.min(100, score)),
    findings: findings.sort((a, b) => severityRank(b.severity) - severityRank(a.severity)),
    metrics: {
      loc: lines.length,
      sloc,
      comments,
      strings: stringLiterals.length,
      maxLine: lines.reduce((m, l) => Math.max(m, l.length), 0),
      hexBlobs: (content.match(/(?:\\x[0-9a-fA-F]{2}){8,}/g) || []).length,
      entropy: avgEntropy,
    },
  }
}

export function severityRank(s: Severity): number {
  return { info: 0, low: 1, medium: 2, high: 3, critical: 4 }[s]
}

export function severityLabel(s: Severity): string {
  return { info: 'INFO', low: 'LOW', medium: 'MED', high: 'HIGH', critical: 'CRIT' }[s]
}

export function verdict(score: number): string {
  if (score >= 70) return 'HEAVILY PROTECTED'
  if (score >= 45) return 'OBFUSCATED'
  if (score >= 20) return 'SUSPICIOUS'
  return 'CLEAN-ISH'
}

export function digest(scan: ScanResult, max = 6): string {
  const top = scan.findings.slice(0, max).map((f) => `- [${f.severity}] ${f.kind} @ ${f.file}:${f.line} :: ${f.evidence}`)
  return [
    `FILE ${scan.file} | ${scan.lines} lines | score ${scan.score}/100 (${verdict(scan.score)})`,
    `metrics: sloc=${scan.metrics.sloc} strings=${scan.metrics.strings} entropy=${scan.metrics.entropy} maxLine=${scan.metrics.maxLine}`,
    ...top,
  ].join('\n')
}
