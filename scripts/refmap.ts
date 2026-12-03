import fs from 'node:fs'
import path from 'node:path'
import { analyzeReference } from '../server/reference.ts'
import { analyzeFile } from '../server/analyzer.ts'

const input = process.argv[2]
const out = process.argv[3]
if (!input) {
  console.error('usage: tsx scripts/refmap.ts <recovered.luau> [out.json]')
  process.exit(1)
}

const src = fs.readFileSync(input, 'utf8')
const name = path.basename(input)
const map = analyzeReference(name, src)
const scan = analyzeFile(name, src, 'echo')

console.log(JSON.stringify(map, null, 2))
console.log('\nDETECTED BEHAVIORS')
for (const finding of scan.findings) {
  console.log(`  [${finding.severity}] ${finding.kind} L${finding.line} :: ${finding.note.slice(0, 90)}`)
}
console.log(`\nscore ${scan.score}/100 · ${scan.lines} lines · ${src.length} bytes`)

if (out) {
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(
    out,
    JSON.stringify(
      {
        ...map,
        detected: scan.findings.map((f) => ({ severity: f.severity, kind: f.kind, line: f.line })),
        score: scan.score,
      },
      null,
      2,
    ),
  )
  console.log(`wrote ${out}`)
}
