import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { compare, discoverPairs } from '../server/groundtruth.ts'

const args = process.argv.slice(2)
const root = args[0] || 'D:/LURAPH_ANALYZE/pairs/Luraph_Obfuscated_&_Deobfuscated'
const perVersion = Number(args[1] || 2)
const repo = process.env.REPO_ROOT || 'D:/PROJECT-DEOBFUSCATOR/ANTILUA_V2'
const py = process.env.REPO_PYTHON || path.join(repo, '.venv/Scripts/python.exe')

const only = (process.env.VERSIONS || 'Luraph_v14.7,Luraph_v14.8').split(',').map((v) => v.trim()).filter(Boolean)
const pairs = discoverPairs(root).filter((p) => only.some((v) => p.version.includes(v)))
const byVersion = new Map<string, number>()
const chosen = pairs.filter((p) => {
  const n = byVersion.get(p.version) || 0
  if (n >= perVersion) return false
  byVersion.set(p.version, n + 1)
  return true
})

console.log(`pairs found ${pairs.length} · running ${chosen.length} · repo ${repo}`)
const outDir = path.join('data', 'verification')
fs.mkdirSync(outDir, { recursive: true })

const results: any[] = []
for (const [index, pair] of chosen.entries()) {
  const engine = pair.version.includes('14.8') ? '14.8' : '14.7'
  const out = path.resolve(outDir, `out-${index}.lua`)
  fs.rmSync(out, { force: true })
  const started = Date.now()
  const run = spawnSync(
    py,
    ['cli.py', pair.obfuscated, '-o', out, '--engine', engine, '--timeout', '150', '--stall', '45'],
    { cwd: repo, encoding: 'utf8', timeout: 420_000, maxBuffer: 20 * 1024 * 1024 },
  )
  const candidate = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : ''
  const reference = fs.readFileSync(pair.reference, 'utf8')
  const cmp = compare(reference, candidate)
  const row = {
    pair: pair.id,
    engine,
    rc: run.status,
    seconds: Math.round((Date.now() - started) / 1000),
    outputBytes: candidate.length,
    referenceBytes: reference.length,
    ...cmp,
  }
  results.push(row)
  console.log(
    `${pair.id.padEnd(52)} rc=${run.status} ${String(row.seconds).padStart(4)}s score=${String(cmp.score).padStart(3)} tokenF1=${String(cmp.tokenF1).padStart(5)} lineCov=${String(cmp.lineCoverage).padStart(5)} len=${cmp.lengthRatio}`,
  )
  fs.writeFileSync(path.join(outDir, 'pairs.json'), JSON.stringify({ at: Date.now(), root, results }, null, 2))
}

const avg = results.length ? Math.round(results.reduce((n, r) => n + r.score, 0) / results.length) : 0
console.log(`\naverage score ${avg} · exact ${results.filter((r) => r.exact).length}/${results.length}`)
