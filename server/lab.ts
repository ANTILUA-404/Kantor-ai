import fs from 'node:fs'
import path from 'node:path'
import { ENGINE_VERSION } from './config.ts'
import { benchmark, collectSamples } from './research.ts'
import { analyzeStructure } from './ir.ts'
import { deobfuscate } from './deobf.ts'
import type { LabResult } from './types.ts'

/**
 * FORGE's experiment bench.
 *
 * Each experiment is a falsifiable hypothesis with a measured result. Wins are
 * handed to the release loop; flat/loss results stay in the notebook so the
 * team does not re-run a dead end next shift. No experiment touches the engine
 * repo directly — that still goes through WARDEN + GHOST.
 */

export interface Experiment {
  id: string
  title: string
  hypothesis: string
  run: () => Promise<LabResult>
}

function numericPools(src: string): number[][] {
  const out: number[][] = []
  for (const match of src.matchAll(/\{([\d\s,.\-]{120,})\}/g)) {
    const nums = match[1]
      .split(',')
      .map((v) => Number(v.trim()))
      .filter((n) => Number.isFinite(n) && n >= 0 && n <= 255)
    if (nums.length >= 48) out.push(nums)
  }
  return out.slice(0, 3)
}

function printableRatio(buf: Buffer): number {
  if (!buf.length) return 0
  let ok = 0
  for (const byte of buf) if (byte === 9 || byte === 10 || byte === 13 || (byte >= 32 && byte < 127)) ok += 1
  return ok / buf.length
}

function letters(buf: Buffer): number {
  let n = 0
  for (const byte of buf) if ((byte >= 65 && byte <= 90) || (byte >= 97 && byte <= 122)) n += 1
  return n
}

const strategyGain: Experiment = {
  id: 'strategy-gain',
  title: 'Per-family decoder strategies',
  hypothesis:
    'Single-byte XOR, ADD/SUB and reversed-literal decoders recover strings in families that currently return zero.',
  async run() {
    const samples = await collectSamples(2, 24)
    const base = benchmark(samples, {})
    const all = benchmark(samples, { singleByteXor: true, addSub: true, reverse: true })
    const delta = all.totalStrings - base.totalStrings
    const improved = all.families.filter((f) => {
      const before = base.families.find((b) => b.family === f.family)?.strings || 0
      return f.strings > before
    })
    return {
      metric: 'strings recovered',
      baseline: base.totalStrings,
      result: all.totalStrings,
      delta,
      verdict: delta >= 3 ? 'win' : 'flat',
      evidence: [
        `${samples.length} samples · baseline ${base.totalStrings} strings · with strategies ${all.totalStrings}`,
        improved.length
          ? `improved: ${improved.map((f) => `${f.family} +${f.strings}`).join(', ')}`
          : 'no family improved; strategies stay disabled',
      ],
    }
  },
}

const poolXor: Experiment = {
  id: 'pool-xor',
  title: 'Constant-pool XOR sweep',
  hypothesis:
    'VM families store their string table as a numeric byte pool XORed with one byte; a sweep over all 255 keys should reveal plaintext.',
  async run() {
    const samples = await collectSamples(2, 24)
    const hits: string[] = []
    let pools = 0
    for (const sample of samples) {
      for (const pool of numericPools(sample.src)) {
        pools += 1
        let best: { key: number; text: string; ratio: number } | null = null
        for (let key = 1; key < 256; key += 1) {
          const buf = Buffer.from(pool.map((n) => n ^ key))
          const ratio = printableRatio(buf)
          if (ratio < 0.92 || letters(buf) < 8) continue
          const text = buf.toString('utf8')
          if (!best || ratio > best.ratio) best = { key, text, ratio }
        }
        if (best) hits.push(`${sample.file} key=${best.key} "${best.text.slice(0, 48)}"`)
      }
    }
    return {
      metric: 'pools decoding to text',
      baseline: 0,
      result: hits.length,
      delta: hits.length,
      verdict: hits.length >= 2 ? 'win' : 'flat',
      evidence: [
        `${pools} numeric pools inspected across ${samples.length} samples`,
        ...(hits.length ? hits.slice(0, 4) : ['every pool stayed binary under all 255 keys']),
      ],
    }
  },
}

const stateCoverage: Experiment = {
  id: 'state-machine',
  title: 'Flattened state-machine coverage',
  hypothesis:
    'IronBrew-style scripts hide control flow in a state variable; mapping states gives structural coverage where handler maps are empty.',
  async run() {
    const samples = await collectSamples(2, 24)
    let states = 0
    let files = 0
    const evidence: string[] = []
    for (const sample of samples) {
      const deobf = deobfuscate(sample.file, sample.src)
      const ir = analyzeStructure(sample.file, sample.src, deobf)
      if (ir.vm.states && ir.vm.states.count >= 8 && ir.vm.handlers.length === 0) {
        states += ir.vm.states.count
        files += 1
        evidence.push(`${sample.family}: ${ir.vm.states.count} states on ${ir.vm.states.variable}`)
      }
    }
    return {
      metric: 'files with structural coverage',
      baseline: 0,
      result: files,
      delta: files,
      verdict: files >= 1 ? 'win' : 'flat',
      evidence: [
        `${files} files mapped only by state (${states} states total)`,
        ...evidence.slice(0, 4),
      ],
    }
  },
}

const fallbackGap: Experiment = {
  id: 'fallback-gap',
  title: 'Ground-truth fallback rate',
  hypothesis:
    'The 1:1 score is low because the engine returns a behaviour trace, not lifted source.',
  async run() {
    const file = path.join(process.cwd(), 'verification', 'luraph-pairs.json')
    if (!fs.existsSync(file)) {
      return {
        metric: 'pairs measured',
        baseline: 0,
        result: 0,
        delta: 0,
        verdict: 'flat',
        evidence: ['no verification baseline in this checkout'],
      }
    }
    const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as { results?: Array<{ fallback?: boolean; score?: number }> }
    const results = raw.results || []
    const fallbacks = results.filter((r) => r.fallback).length
    const avg = results.length ? Math.round(results.reduce((n, r) => n + (r.score || 0), 0) / results.length) : 0
    return {
      metric: 'trace fallbacks',
      baseline: 0,
      result: fallbacks,
      delta: fallbacks,
      verdict: fallbacks > 0 ? 'loss' : 'flat',
      evidence: [
        `${results.length} reference pairs · avg score ${avg}/100 · ${fallbacks} trace fallbacks`,
        'target: make the lift succeed before chasing token similarity',
      ],
    }
  },
}

export const EXPERIMENTS: Experiment[] = [stateCoverage, poolXor, strategyGain, fallbackGap]

export function experimentById(id: string): Experiment | undefined {
  return EXPERIMENTS.find((e) => e.id === id)
}

export function notebookMarkdown(entries: Array<{ at: number; title: string; hypothesis: string; result: LabResult; verdict: string }>): string {
  const rows = entries
    .map(
      (e) =>
        `| ${new Date(e.at).toISOString().slice(0, 16).replace('T', ' ')} | ${e.title} | ${e.result.metric} | ${e.result.baseline} → ${e.result.result} | ${e.result.delta >= 0 ? '+' : ''}${e.result.delta} | **${e.verdict}** |`,
    )
    .join('\n')

  const details = entries
    .map(
      (e) =>
        `### ${e.title}\n\n**Hypothesis.** ${e.hypothesis}\n\n**Result.** ${e.result.metric}: ${e.result.baseline} → ${e.result.result} (${e.result.delta >= 0 ? '+' : ''}${e.result.delta}) — **${e.verdict}**\n\n${e.result.evidence.map((x) => `- ${x}`).join('\n')}`,
    )
    .join('\n\n')

  return `# LAB NOTEBOOK — FORGE

Experiments are falsifiable: each has a hypothesis, a measured delta and a
verdict. Flat/loss entries are kept so the team stops re-running dead ends.

| Time | Experiment | Metric | Before → after | Δ | Verdict |
| --- | --- | --- | --- | ---: | --- |
${rows}

${details}

---
*ANTICOMPANY · engine ${ENGINE_VERSION} · generated by FORGE*
`
}
