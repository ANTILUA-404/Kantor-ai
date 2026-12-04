import fs from 'node:fs'
import path from 'node:path'

/**
 * Ground-truth baseline, produced by `npm run verify:pairs` on the reference
 * pairs (obfuscated file + its known deobfuscated source). The office can only
 * run the engine locally, so the measured result ships as a JSON baseline and
 * is surfaced read-only in the ENGINE tab.
 */

export interface VerificationPair {
  pair: string
  engine: string
  rc: number | null
  seconds: number
  score: number
  tokenF1: number
  lineCoverage: number
  linePrecision: number
  lengthRatio: number
  exact: boolean
  fallback?: boolean
  fallbackReason?: string
  outputBytes: number
  referenceBytes: number
}

export interface VerificationSummary {
  at: number
  source: string
  pairs: number
  avgScore: number
  exact: number
  fallbacks: number
  results: VerificationPair[]
}

export function loadVerification(): VerificationSummary | null {
  const file = path.join(process.cwd(), 'verification', 'luraph-pairs.json')
  try {
    if (!fs.existsSync(file)) return null
    const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as { at?: number; root?: string; results?: VerificationPair[] }
    const results = Array.isArray(raw.results) ? raw.results : []
    if (!results.length) return null
    return {
      at: raw.at || 0,
      source: 'Luraph v14.7 / v14.8 reference pairs',
      pairs: results.length,
      avgScore: Math.round(results.reduce((n, r) => n + r.score, 0) / results.length),
      exact: results.filter((r) => r.exact).length,
      fallbacks: results.filter((r) => r.fallback).length,
      results,
    }
  } catch {
    return null
  }
}
