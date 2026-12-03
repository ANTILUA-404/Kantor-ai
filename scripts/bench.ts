import fs from 'node:fs'
import path from 'node:path'
import { deobfuscate, type StrategyFlags } from '../server/deobf.ts'

const root = process.argv[2] || 'D:/PROJECT-DEOBFUSCATOR/ANTILUA_V2/_recovery/corpus_min'
const sets: Array<{ name: string; flags: StrategyFlags }> = [
  { name: 'baseline', flags: {} },
  { name: '+single-xor', flags: { singleByteXor: true } },
  { name: '+addsub', flags: { addSub: true } },
  { name: '+reverse', flags: { reverse: true } },
  { name: 'all', flags: { singleByteXor: true, addSub: true, reverse: true } },
]

interface Family {
  name: string
  files: string[]
}

const families: Family[] = []
for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue
  const dir = path.join(root, entry.name)
  const files = fs
    .readdirSync(dir)
    .filter((f) => /\.(lua|luau)$/i.test(f))
    .map((f) => path.join(dir, f))
    .slice(0, 2)
  if (files.length) families.push({ name: entry.name, files })
}

const totals: Record<string, number> = {}
const rows: string[] = []

for (const family of families) {
  const cells: string[] = []
  for (const set of sets) {
    let count = 0
    let bytes = 0
    for (const file of family.files) {
      const src = fs.readFileSync(file, 'utf8')
      if (src.length > 150000) continue
      const res = deobfuscate(path.basename(file), src, { strategies: set.flags })
      count += res.recovered.length
      bytes += res.stats.decodedBytes
    }
    totals[set.name] = (totals[set.name] || 0) + count
    cells.push(String(count).padStart(4))
  }
  rows.push(`${family.name.padEnd(16)} ${cells.join(' ')}`)
}

console.log(`families ${families.length}`)
console.log(`${'family'.padEnd(16)} ${sets.map((s) => s.name.padStart(10)).join(' ')}`)
for (const row of rows) console.log(row)
console.log(`${'TOTAL'.padEnd(16)} ${sets.map((s) => String(totals[s.name] || 0).padStart(10)).join(' ')}`)
