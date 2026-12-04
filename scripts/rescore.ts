import fs from 'node:fs'
import path from 'node:path'
import { compare, discoverPairs } from '../server/groundtruth.ts'

const root = 'D:/LURAPH_ANALYZE/pairs/Luraph_Obfuscated_&_Deobfuscated'
const file = path.join('verification', 'luraph-pairs.json')
const saved = JSON.parse(fs.readFileSync(file, 'utf8')) as { at: number; root: string; results: any[] }
const pairs = discoverPairs(root)
const outDir = path.join('data', 'verification')

const results = saved.results.map((row, index) => {
  const pair = pairs.find((p) => p.id === row.pair)
  const outFile = path.join(outDir, `out-${index}.lua`)
  if (!pair || !fs.existsSync(outFile)) return row
  const candidate = fs.readFileSync(outFile, 'utf8')
  const reference = fs.readFileSync(pair.reference, 'utf8')
  return { ...row, ...compare(reference, candidate) }
})

fs.writeFileSync(file, JSON.stringify({ ...saved, at: Date.now(), results }, null, 2))
const fallbacks = results.filter((r) => r.fallback).length
console.log(`rescored ${results.length} · avg ${Math.round(results.reduce((n, r) => n + r.score, 0) / results.length)} · fallback ${fallbacks}`)
for (const r of results) console.log(` ${r.pair} score=${r.score} fallback=${r.fallback} ${r.fallbackReason || ''}`)
