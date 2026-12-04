import fs from 'node:fs'
import path from 'node:path'

/**
 * Ground-truth verification.
 *
 * The corpus alone can only prove "we decoded N literals". With a reference
 * pair (obfuscated file + its known deobfuscated source) we can finally measure
 * how close a recovery is to the original — the 1:1 question.
 */

export interface Pair {
  id: string
  version: string
  obfuscated: string
  reference: string
}

export interface Comparison {
  exact: boolean
  score: number
  tokenF1: number
  lineCoverage: number
  linePrecision: number
  lengthRatio: number
  referenceTokens: number
  candidateTokens: number
}

const TOKEN_RE =
  /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\[\[[\s\S]*?\]\]|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*\b|\.\.\.|\.\.|==|~=|<=|>=|\/\/|\S/g

export function tokenize(source: string): string[] {
  return source.match(TOKEN_RE) || []
}

function normalizeKey(name: string): string {
  return name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
}

/** Pair every Obfuscated/* with its Deobfuscated/* sibling by normalized name. */
export function discoverPairs(root: string): Pair[] {
  const pairs: Pair[] = []
  const versions = fs.readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory())

  for (const version of versions) {
    const base = path.join(root, version.name)
    const obfDir = path.join(base, 'Obfuscated')
    const refDir = path.join(base, 'Deobfuscated')
    if (!fs.existsSync(obfDir) || !fs.existsSync(refDir)) continue

    const refs = new Map<string, string>()
    for (const file of fs.readdirSync(refDir)) {
      refs.set(normalizeKey(file), path.join(refDir, file))
    }

    for (const file of fs.readdirSync(obfDir)) {
      const key = normalizeKey(file)
      const reference = refs.get(key) || refs.get(key.replace(/^sample/, 'sample'))
      if (!reference) continue
      pairs.push({
        id: `${version.name}/${file}`,
        version: version.name,
        obfuscated: path.join(obfDir, file),
        reference,
      })
    }
  }

  return pairs.sort((a, b) => a.id.localeCompare(b.id))
}

function multiset(tokens: string[]): Map<string, number> {
  const map = new Map<string, number>()
  for (const token of tokens) map.set(token, (map.get(token) || 0) + 1)
  return map
}

function overlap(a: Map<string, number>, b: Map<string, number>): number {
  let hits = 0
  for (const [token, count] of a) {
    const other = b.get(token) || 0
    hits += Math.min(count, other)
  }
  return hits
}

/** Compare a candidate recovery against the known deobfuscated source. */
export function compare(reference: string, candidate: string): Comparison {
  const refTokens = tokenize(reference)
  const candTokens = tokenize(candidate)
  const refSet = multiset(refTokens)
  const candSet = multiset(candTokens)

  const hits = overlap(refSet, candSet)
  const precision = candTokens.length ? hits / candTokens.length : 0
  const recall = refTokens.length ? hits / refTokens.length : 0
  const tokenF1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0

  const refLines = new Set(
    reference
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean),
  )
  const candLines = new Set(
    candidate
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean),
  )
  let covered = 0
  for (const line of refLines) if (candLines.has(line)) covered += 1
  let matched = 0
  for (const line of candLines) if (refLines.has(line)) matched += 1

  const lineCoverage = refLines.size ? covered / refLines.size : 0
  const linePrecision = candLines.size ? matched / candLines.size : 0
  const lengthRatio =
    Math.min(refTokens.length, candTokens.length) / Math.max(1, Math.max(refTokens.length, candTokens.length))

  const exact =
    reference.replace(/\r\n/g, '\n').trim() === candidate.replace(/\r\n/g, '\n').trim()

  const score = Math.round(
    (tokenF1 * 0.55 + lineCoverage * 0.3 + lengthRatio * 0.15) * 100,
  )

  return {
    exact,
    score,
    tokenF1: Math.round(tokenF1 * 1000) / 10,
    lineCoverage: Math.round(lineCoverage * 1000) / 10,
    linePrecision: Math.round(linePrecision * 1000) / 10,
    lengthRatio: Math.round(lengthRatio * 1000) / 10,
    referenceTokens: refTokens.length,
    candidateTokens: candTokens.length,
  }
}
