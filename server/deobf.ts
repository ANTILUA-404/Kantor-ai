import { createHash } from 'node:crypto'
import zlib from 'node:zlib'

/**
 * Real (if focused) Lua deobfuscation:
 *  - decodes `string.char(...)` chains
 *  - decodes `\ddd` / `\xNN` escapes
 *  - recovers strings from the classic LuaObfuscator/MoonSec XOR decoder
 *    (`f("cipher", "key")` where f is built on bit.bxor + string.char)
 *  - extracts base64 / hex payloads (and inflates zlib when it is one)
 *  - rebuilds a readable copy with the decoded literals inlined
 *
 * It is deliberately static: nothing from the sample is executed.
 */

export interface RecoveredString {
  line: number
  raw: string
  decoded: string
  method: 'xor' | 'blind-xor' | 'single-xor' | 'addsub' | 'reverse' | 'char' | 'escape' | 'base64' | 'hex' | 'zlib' | 'utf16' | 'assembled'
  bytes: number
}

export interface ExtractedPayload {
  line: number
  kind: 'loader' | 'base64' | 'hex' | 'zlib'
  bytes: number
  preview: string
  text: string
}

export interface StrategyFlags {
  singleByteXor?: boolean
  addSub?: boolean
  reverse?: boolean
}

export interface DeobfOptions {
  strategies?: StrategyFlags
}

export interface DeobfResult {
  file: string
  recovered: RecoveredString[]
  payloads: ExtractedPayload[]
  rebuilt: string
  changed: boolean
  stats: {
    decodedStrings: number
    decodedBytes: number
    payloads: number
    replacements: number
    printableRatio: number
  }
  artifacts: Array<{ path: string; content: string; kind: string }>
}

const LIT = String.raw`"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'`
const CALL_RE = new RegExp(String.raw`([A-Za-z_]\w*)\s*\(\s*(${LIT})\s*,\s*(${LIT})\s*\)`, 'g')
const CHAR_RE = /string\s*\.\s*char\s*\(([\d\s,]+)\)/g
const B64_RE = /["']([A-Za-z0-9+/]{120,}={0,2})["']/g
const HEX_RE = /["']((?:\\x[0-9a-fA-F]{2}){24,})["']/g
const LOADER_RE = /\b(?:loadstring|load)\s*\(\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g
const ALL_LIT_RE = /"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'/g
const LONG_HEX_RE = /^(?:[0-9A-Fa-f]{2}){32,}$/

function unquote(lit: string): string {
  return lit.slice(1, -1)
}

/** Lua 5.x string escape parser → bytes. */
export function parseLuaString(inner: string): Buffer {
  const out: number[] = []
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i]
    if (ch !== '\\') {
      if (ch.charCodeAt(0) < 128) out.push(ch.charCodeAt(0))
      else out.push(...Buffer.from(ch, 'utf8'))
      continue
    }
    const next = inner[(i += 1)]
    if (next === undefined) break
    if (next >= '0' && next <= '9') {
      let digits = next
      while (digits.length < 3 && inner[i + 1] >= '0' && inner[i + 1] <= '9') {
        digits += inner[(i += 1)]
      }
      out.push(Number(digits) & 0xff)
    } else if (next === 'x') {
      let hex = ''
      while (hex.length < 2 && /[0-9a-fA-F]/.test(inner[i + 1] || '')) hex += inner[(i += 1)]
      out.push(parseInt(hex || '0', 16) & 0xff)
    } else if (next === 'z') {
      while (/\s/.test(inner[i + 1] || '')) i += 1
    } else {
      const map: Record<string, number> = {
        n: 10, t: 9, r: 13, a: 7, b: 8, f: 12, v: 11,
        '\\': 92, '"': 34, "'": 39, '\n': 10,
      }
      out.push(map[next] ?? next.charCodeAt(0) & 0xff)
    }
  }
  return Buffer.from(out)
}

export function xorDecode(data: Buffer, key: Buffer, offset = 0): Buffer {
  if (!key.length) return Buffer.alloc(0)
  const out = Buffer.alloc(data.length)
  for (let i = 0; i < data.length; i += 1) {
    out[i] = data[i] ^ key[(i + offset) % key.length]
  }
  return out
}

export function printableRatio(buf: Buffer): number {
  if (!buf.length) return 0
  let ok = 0
  for (const b of buf) {
    if ((b >= 32 && b <= 126) || b === 9 || b === 10 || b === 13) ok += 1
  }
  return ok / buf.length
}

function luaQuote(text: string): string {
  const escaped = text
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')
  return `"${escaped}"`
}

function lineAt(src: string, index: number): number {
  let line = 1
  for (let i = 0; i < index && i < src.length; i += 1) if (src.charCodeAt(i) === 10) line += 1
  return line
}

function looksObfuscatedLiteral(inner: string): boolean {
  return /\\\d{1,3}|\\x[0-9a-fA-F]{2}/.test(inner) || inner.length > 80
}

function decodeXorCalls(src: string, result: DeobfResult, replacements: Array<{ start: number; end: number; text: string }>) {
  const hasBitops = /\bbxor\b|\bbit32\b|\bbit\s*\./.test(src)
  if (!hasBitops) return
  for (const match of src.matchAll(CALL_RE)) {
    const [full, , litA, litB] = match
    const innerA = unquote(litA)
    const innerB = unquote(litB)
    if (!looksObfuscatedLiteral(innerA) || !innerB.length) continue
    const cipher = parseLuaString(innerA)
    const key = parseLuaString(innerB)
    if (cipher.length < 6 || key.length < 2) continue

    let best: { buf: Buffer; offset: number; ratio: number } | null = null
    for (const offset of [0, 1]) {
      const buf = xorDecode(cipher, key, offset)
      const ratio = printableRatio(buf)
      if (!best || ratio > best.ratio) best = { buf, offset, ratio }
    }
    if (!best || best.ratio < 0.72) continue

    const decoded = best.buf.toString('utf8')
    result.recovered.push({
      line: lineAt(src, match.index ?? 0),
      raw: innerA.slice(0, 96),
      decoded,
      method: 'xor',
      bytes: cipher.length,
    })
    replacements.push({
      start: match.index ?? 0,
      end: (match.index ?? 0) + full.length,
      text: luaQuote(decoded),
    })
  }
}

function decodeCharCalls(src: string, result: DeobfResult, replacements: Array<{ start: number; end: number; text: string }>) {
  for (const match of src.matchAll(CHAR_RE)) {
    const numbers = (match[1] || '')
      .split(',')
      .map((n) => Number(n.trim()))
      .filter((n) => Number.isFinite(n) && n >= 0 && n <= 255)
    if (numbers.length < 4) continue
    const decoded = Buffer.from(numbers).toString('utf8')
    result.recovered.push({
      line: lineAt(src, match.index ?? 0),
      raw: match[0].slice(0, 96),
      decoded,
      method: 'char',
      bytes: numbers.length,
    })
    replacements.push({
      start: match.index ?? 0,
      end: (match.index ?? 0) + match[0].length,
      text: luaQuote(decoded),
    })
  }
}

function decodeBlobs(src: string, result: DeobfResult, payloads: ExtractedPayload[]) {
  for (const match of src.matchAll(B64_RE)) {
    const raw = match[1]
    try {
      const buf = Buffer.from(raw, 'base64')
      if (buf.length < 24) continue
      if (buf[0] === 0x78 && buf[1] === 0x9c) {
        try {
          const inflated = zlib.inflateSync(buf)
          if (inflated.length > 8) {
            payloads.push({
              line: lineAt(src, match.index ?? 0),
              kind: 'zlib',
              bytes: inflated.length,
              preview: inflated.toString('utf8').slice(0, 160),
              text: inflated.toString('utf8'),
            })
            continue
          }
        } catch {
          /* not actually zlib */
        }
      }
      const ratio = printableRatio(buf)
      if (ratio < 0.85) continue
      payloads.push({
        line: lineAt(src, match.index ?? 0),
        kind: 'base64',
        bytes: buf.length,
        preview: buf.toString('utf8').slice(0, 160),
        text: buf.toString('utf8'),
      })
    } catch {
      /* ignore malformed base64 */
    }
  }

  for (const match of src.matchAll(HEX_RE)) {
    const buf = parseLuaString(match[1])
    if (buf.length < 16 || printableRatio(buf) < 0.85) continue
    payloads.push({
      line: lineAt(src, match.index ?? 0),
      kind: 'hex',
      bytes: buf.length,
      preview: buf.toString('utf8').slice(0, 160),
      text: buf.toString('utf8'),
    })
  }

  for (const match of src.matchAll(LOADER_RE)) {
    const inner = unquote(match[1])
    const buf = parseLuaString(inner)
    if (buf.length < 40) continue
    payloads.push({
      line: lineAt(src, match.index ?? 0),
      kind: 'loader',
      bytes: buf.length,
      preview: buf.toString('utf8').slice(0, 160),
      text: buf.toString('utf8'),
    })
  }
}

function applyReplacements(src: string, replacements: Array<{ start: number; end: number; text: string }>): string {
  const sorted = [...replacements].sort((a, b) => b.start - a.start)
  let out = src
  for (const rep of sorted) {
    out = out.slice(0, rep.start) + rep.text + out.slice(rep.end)
  }
  return out
}

/** Cheap sanity check so we never publish a broken rebuild. */
export function sanityCheck(src: string): { ok: boolean; reason?: string } {
  if (src.includes('\u0000')) return { ok: false, reason: 'contains NUL byte' }
  const stripped = src
    .replace(/--\[(=*)\[[\s\S]*?\]\1\]/g, '')
    .replace(/--[^\n]*/g, '')
    .replace(/"(?:[^"\\]|\\.)*"/g, '""')
    .replace(/'(?:[^'\\]|\\.)*'/g, "''")
  const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' }
  const stack: string[] = []
  for (const ch of stripped) {
    if (ch === '(' || ch === '[' || ch === '{') stack.push(ch)
    else if (pairs[ch]) {
      if (stack.pop() !== pairs[ch]) return { ok: false, reason: `unbalanced ${ch}` }
    }
  }
  if (stack.length) return { ok: false, reason: 'unclosed bracket' }
  return { ok: true }
}

interface LiteralRef {
  index: number
  inner: string
  buf: Buffer
}

function collectLiterals(src: string): LiteralRef[] {
  const out: LiteralRef[] = []
  for (const match of src.matchAll(ALL_LIT_RE)) {
    const inner = match[1] ?? match[2] ?? ''
    if (!inner.length || inner.length > 40000) continue
    out.push({ index: match.index ?? 0, inner, buf: parseLuaString(inner) })
  }
  return out
}

function looksLikeCodeFragment(text: string): boolean {
  if (/^https?:/i.test(text)) return false
  if (/[(){}\[\];=]/.test(text)) return true
  return /\b(local|then|end|function|while|return|elseif)\b/.test(text)
}

function hasLetters(text: string, runs = 4): boolean {
  return (text.match(/[A-Za-z]{2,}/g) || []).length >= runs
}

/** Escaped literals that are already plaintext once decoded (`\101\116` → "et"). */
function decodeLiteralTable(literals: LiteralRef[], src: string, result: DeobfResult, seen: Set<string>) {
  for (const lit of literals) {
    if (lit.inner.length > 4000) continue
    if (!/\\\d{1,3}|\\x[0-9a-fA-F]{2}/.test(lit.inner)) continue
    const ratio = printableRatio(lit.buf)
    if (ratio < 0.9 || lit.buf.length < 3) continue
    const text = lit.buf.toString('utf8')
    if (seen.has(text) || !hasLetters(text, 1)) continue
    if (looksLikeCodeFragment(text)) continue
    seen.add(text)
    result.recovered.push({
      line: lineAt(src, lit.index),
      raw: lit.inner.slice(0, 96),
      decoded: text,
      method: 'escape',
      bytes: lit.buf.length,
    })
  }
}

/**
 * Blind repeating-key XOR search. String-table obfuscators keep the ciphertext
 * and the key as separate literals with no direct call between them, so we try
 * every plausible pair and keep only results that look like real text.
 */
function blindXor(literals: LiteralRef[], src: string, result: DeobfResult, seen: Set<string>) {
  const ciphers = literals
    .filter((l) => l.buf.length >= 8 && l.buf.length <= 4096 && printableRatio(l.buf) < 0.55)
    .slice(0, 60)
  const keys = literals.filter((l) => l.buf.length >= 2 && l.buf.length <= 64).slice(0, 140)
  if (!ciphers.length || !keys.length) return

  let attempts = 0
  for (const cipher of ciphers) {
    for (const key of keys) {
      if (key === cipher || attempts > 16000) continue
      attempts += 1
      for (const offset of [0, 1]) {
        const buf = xorDecode(cipher.buf, key.buf, offset)
        const ratio = printableRatio(buf)
        if (ratio < 0.94) continue
        const text = buf.toString('utf8')
        if (text.length < 8 || seen.has(text) || !hasLetters(text, 4)) continue
        if (!/[\s:/._-]/.test(text)) continue
        seen.add(text)
        result.recovered.push({
          line: lineAt(src, cipher.index),
          raw: cipher.inner.slice(0, 96),
          decoded: text,
          method: 'blind-xor',
          bytes: cipher.buf.length,
        })
        break
      }
    }
  }
}

/** Luraph-style UTF-16LE hex tables (`6C006F00630061006C00` → "local"). */
function decodeUtf16Hex(literals: LiteralRef[], src: string, result: DeobfResult, seen: Set<string>) {
  for (const lit of literals) {
    const compact = lit.inner.replace(/^[^0-9A-Fa-f]+/, '')
    if (!LONG_HEX_RE.test(compact) || compact.length < 64) continue
    const buf = Buffer.from(compact, 'hex')
    if (buf.length > 60000) continue
    const raw = buf.toString('utf16le')
    const text = raw
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (text.length < 8 || seen.has(text) || !hasLetters(text, 2)) continue
    const good = [...text].filter((ch) => /[\p{L}\p{N}\p{P}\p{Z}]/u.test(ch)).length / text.length
    if (good < 0.7) continue
    seen.add(text)
    result.recovered.push({
      line: lineAt(src, lit.index),
      raw: lit.inner.slice(0, 96),
      decoded: text,
      method: 'utf16',
      bytes: buf.length,
    })
  }
}

/**
 * Research strategies. They are data-driven passes, not generated code:
 * ECHO can enable them after a benchmark proves they recover more plaintext.
 */
function strategyPass(
  literals: LiteralRef[],
  src: string,
  result: DeobfResult,
  seen: Set<string>,
  flags: StrategyFlags,
) {
  if (!flags.singleByteXor && !flags.addSub && !flags.reverse) return
  const ciphers = literals
    .filter((l) => l.buf.length >= 6 && l.buf.length <= 2048 && printableRatio(l.buf) < 0.55)
    .slice(0, 40)
  let budget = 7000

  const accept = (buf: Buffer): string | null => {
    if (printableRatio(buf) < 0.95) return null
    const text = buf.toString('utf8')
    if (text.length < 8 || seen.has(text) || !hasLetters(text, 4)) return null
    if (!/[\s:/._-]/.test(text)) return null
    if (looksLikeCodeFragment(text)) return null
    return text
  }

  const record = (lit: LiteralRef, method: RecoveredString['method'], text: string) => {
    seen.add(text)
    result.recovered.push({
      line: lineAt(src, lit.index),
      raw: lit.inner.slice(0, 96),
      decoded: text,
      method,
      bytes: lit.buf.length,
    })
  }

  for (const lit of ciphers) {
    if (flags.singleByteXor) {
      for (let key = 1; key < 256 && budget > 0; key += 1, budget -= 1) {
        const buf = Buffer.from(lit.buf.map((b) => b ^ key))
        const text = accept(buf)
        if (text) {
          record(lit, 'single-xor', text)
          break
        }
      }
    }
    if (flags.addSub) {
      for (let key = 1; key < 256 && budget > 0; key += 1, budget -= 2) {
        const added = Buffer.from(lit.buf.map((b) => (b + key) & 0xff))
        const subText = accept(added)
        if (subText) {
          record(lit, 'addsub', subText)
          break
        }
        const subbed = Buffer.from(lit.buf.map((b) => (b - key + 256) & 0xff))
        const addText = accept(subbed)
        if (addText) {
          record(lit, 'addsub', addText)
          break
        }
      }
    }
    if (flags.reverse && budget > 0) {
      budget -= 1
      const text = accept(Buffer.from([...lit.buf].reverse()))
      if (text) record(lit, 'reverse', text)
    }
  }
}

const IDENT_DICT = [
  'string', 'table', 'math', 'bit32', 'os', 'coroutine', 'debug', 'utf8',
  'getfenv', 'setfenv', 'loadstring', 'load', 'require', 'select', 'unpack',
  'tostring', 'tonumber', 'typeof', 'pairs', 'ipairs', 'next', 'rawget', 'rawset',
  'setmetatable', 'getmetatable', 'pcall', 'xpcall', 'error', 'assert', 'print', 'warn',
  'game', 'workspace', 'script', 'Instance', 'Vector3', 'Vector2', 'CFrame', 'Color3',
  'UDim2', 'Enum', 'HttpService', 'TweenService', 'RunService', 'UserInputService',
  'Players', 'LocalPlayer', 'Character', 'Humanoid', 'HumanoidRootPart', 'Backpack',
  'ScreenGui', 'TextLabel', 'TextButton', 'Frame', 'ImageLabel', 'BillboardGui',
  'GetChildren', 'GetDescendants', 'FindFirstChild', 'WaitForChild', 'IsA',
  'FireServer', 'InvokeServer', 'Connect', 'Disconnect', 'Wait', 'Spawn', 'Delay',
  'task', 'tick', 'time', 'wait', 'spawn', 'delay', 'discord', 'webhook', 'token',
  'key', 'secret', 'password', 'username', 'HttpPost', 'HttpGet', 'JSONDecode', 'JSONEncode',
]

function assembleWord(word: string, fragments: string[], maxParts: number): string[] | null {
  const memo = new Map<string, string[] | null>()
  const go = (pos: number, start: number, parts: number): string[] | null => {
    if (pos === word.length) return []
    if (parts === 0) return null
    const key = `${pos}:${start}:${parts}`
    if (memo.has(key)) return memo.get(key) ?? null
    for (let i = start; i < fragments.length; i += 1) {
      const fragment = fragments[i]
      if (!fragment || !word.startsWith(fragment, pos)) continue
      const rest = go(pos + fragment.length, i + 1, parts - 1)
      if (rest) {
        const found = [fragment, ...rest]
        memo.set(key, found)
        return found
      }
    }
    memo.set(key, null)
    return null
  }
  return go(0, 0, maxParts)
}

/**
 * String-table reconstruction: obfuscators split identifiers into fragments
 * (`"st","ri","ng"`). If the fragments are present in order we can rebuild the
 * identifier without executing the VM. Dictionary-constrained, so no invention.
 */
function assembleFragments(literals: LiteralRef[], src: string, result: DeobfResult, seen: Set<string>) {
  const fragments = literals
    .map((l) => l.buf.toString('utf8'))
    .filter((t) => t.length >= 1 && t.length <= 14 && /^[A-Za-z0-9_]+$/.test(t))
    .slice(0, 500)
  if (fragments.length < 4) return

  for (const word of IDENT_DICT) {
    if (word.length < 4 || seen.has(word)) continue
    const parts = assembleWord(word, fragments, 5)
    if (!parts || parts.length < 2) continue
    seen.add(word)
    result.recovered.push({
      line: 1,
      raw: parts.join(' + '),
      decoded: word,
      method: 'assembled',
      bytes: word.length,
    })
  }
}

function slug(file: string): string {
  return file.replace(/[^A-Za-z0-9._-]+/g, '_').slice(-90)
}

export function deobfuscate(file: string, src: string, options: DeobfOptions = {}): DeobfResult {
  const recovered: RecoveredString[] = []
  const payloads: ExtractedPayload[] = []
  const replacements: Array<{ start: number; end: number; text: string }> = []
  const result: DeobfResult = {
    file,
    recovered,
    payloads,
    rebuilt: src,
    changed: false,
    stats: { decodedStrings: 0, decodedBytes: 0, payloads: 0, replacements: 0, printableRatio: 0 },
    artifacts: [],
  }

  const isLua = /\.(lua|luau)$/i.test(file)
  const literals = collectLiterals(src)
  if (isLua) {
    decodeXorCalls(src, result, replacements)
    decodeCharCalls(src, result, replacements)
    const seen = new Set(recovered.map((r) => r.decoded))
    decodeLiteralTable(literals, src, result, seen)
    blindXor(literals, src, result, seen)
    decodeUtf16Hex(literals, src, result, seen)
    strategyPass(literals, src, result, seen, options.strategies || {})
    assembleFragments(literals, src, result, seen)
  }
  decodeBlobs(src, result, payloads)

  if (recovered.length > 120) recovered.length = 120
  recovered.sort((a, b) => a.line - b.line)

  const rebuilt = replacements.length ? applyReplacements(src, replacements) : src
  const check = sanityCheck(rebuilt)
  result.rebuilt = check.ok ? rebuilt : src
  result.changed = check.ok && replacements.length > 0

  const decodedBytes = recovered.reduce((n, r) => n + r.bytes, 0)
  const avgRatio = recovered.length
    ? recovered.reduce((n, r) => n + printableRatio(Buffer.from(r.decoded, 'utf8')), 0) / recovered.length
    : 0

  result.stats = {
    decodedStrings: recovered.length,
    decodedBytes,
    payloads: payloads.length,
    replacements: result.changed ? replacements.length : 0,
    printableRatio: Math.round(avgRatio * 100) / 100,
  }

  const hash = createHash('sha256').update(src).digest('hex').slice(0, 16)
  const base = `recovered/${slug(file)}`
  result.artifacts = [
    {
      path: `${base}/strings.json`,
      kind: 'strings',
      content: JSON.stringify(
        {
          source: file,
          sha256: hash,
          generatedAt: new Date().toISOString(),
          stats: result.stats,
          strings: recovered.map((r) => ({
            line: r.line,
            method: r.method,
            bytes: r.bytes,
            decoded: r.decoded.slice(0, 4000),
          })),
          payloads: payloads.map((p) => ({
            line: p.line,
            kind: p.kind,
            bytes: p.bytes,
            preview: p.preview,
          })),
        },
        null,
        2,
      ),
    },
    {
      path: `${base}/manifest.json`,
      kind: 'manifest',
      content: JSON.stringify(
        {
          source: file,
          sha256: hash,
          rebuilt: result.changed,
          sanity: check,
          stats: result.stats,
        },
        null,
        2,
      ),
    },
  ]

  if (result.changed) {
    result.artifacts.push({ path: `${base}/rebuilt.lua`, kind: 'rebuilt', content: result.rebuilt })
  }

  return result
}
