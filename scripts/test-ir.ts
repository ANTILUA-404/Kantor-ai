import { collectSamples } from '../server/research.ts'
import { deobfuscate } from '../server/deobf.ts'
import { analyzeStructure, summariseIr } from '../server/ir.ts'

const samples = await collectSamples(2, 30)
const reports = samples.map((s) => analyzeStructure(s.file, s.src, deobfuscate(s.file, s.src)))
console.log('summary', summariseIr(reports))
for (const r of reports) {
  console.log(
    [
      r.vm.family.padEnd(14),
      r.file.slice(0, 46).padEnd(46),
      `conf ${String(r.vm.confidence).padStart(3)}`,
      `table ${r.vm.opcodeTable ? r.vm.opcodeTable.entries : 0}`.padEnd(10),
      `hand ${String(r.vm.handlers.length).padStart(3)}`,
      `cov ${String(r.vm.handlerCoverage).padStart(3)}%`,
      `feas ${String(r.vm.feasibility).padStart(3)}%`,
      `verify ${r.verify.score}`,
      `str ${r.recovered.strings}`,
    ].join(' | '),
  )
}
