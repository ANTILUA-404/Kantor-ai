import fs from 'node:fs'
import path from 'node:path'
import { deobfuscate } from '../server/deobf.ts'

const roots = process.argv.slice(2)
if (!roots.length) {
  console.error('usage: tsx scripts/test-deobf.ts <file-or-dir> [...]')
  process.exit(1)
}

function walk(p: string, out: string[] = []): string[] {
  const st = fs.statSync(p)
  if (st.isDirectory()) {
    for (const entry of fs.readdirSync(p, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(path.join(p, entry.name), out)
      else if (/\.(lua|luau)$/i.test(entry.name)) out.push(path.join(p, entry.name))
    }
  } else out.push(p)
  return out
}

const files = roots.flatMap((r) => walk(r))
let totalStrings = 0
let totalPayloads = 0
let totalRebuilt = 0

for (const file of files.slice(0, 40)) {
  const src = fs.readFileSync(file, 'utf8')
  const res = deobfuscate(path.basename(file), src)
  totalStrings += res.stats.decodedStrings
  totalPayloads += res.stats.payloads
  if (res.changed) totalRebuilt += 1
  console.log(`\n=== ${path.basename(file)} (${src.length}b)`)
  console.log(
    `    decoded=${res.stats.decodedStrings} bytes=${res.stats.decodedBytes} payloads=${res.stats.payloads} rebuilt=${res.changed}`,
  )
  for (const s of res.recovered.slice(0, 5)) {
    console.log(`    [${s.method}] L${s.line}: ${JSON.stringify(s.decoded.slice(0, 110))}`)
  }
  for (const p of res.payloads.slice(0, 2)) {
    console.log(`    [payload:${p.kind}] ${p.bytes}b: ${JSON.stringify(p.preview.slice(0, 90))}`)
  }
}

console.log(
  `\nTOTAL files=${files.length} decodedStrings=${totalStrings} payloads=${totalPayloads} rebuilt=${totalRebuilt}`,
)
