import fs from 'node:fs'
import path from 'node:path'
import { deobfuscate } from '../server/deobf.ts'

const root = 'D:/PROJECT-DEOBFUSCATOR/ANTILUA_V2/_recovery/corpus_min'
const families = ['Boronide', 'Hercules', 'Ironbrew1', 'IronBrew2', 'Ironbrew3', 'SynapseXen', 'Luraph', 'PSU', 'MoonSec']
const configs = {
  baseline: {},
  single: { singleByteXor: true },
  addsub: { addSub: true },
  reverse: { reverse: true },
  all: { singleByteXor: true, addSub: true, reverse: true },
}

for (const family of families) {
  const dir = path.join(root, family)
  if (!fs.existsSync(dir)) continue
  const files = fs.readdirSync(dir).filter((f) => /\.(lua|luau)$/i.test(f)).slice(0, 2)
  const line: string[] = [family.padEnd(12)]
  for (const [name, flags] of Object.entries(configs)) {
    let total = 0
    for (const file of files) {
      const src = fs.readFileSync(path.join(dir, file), 'utf8')
      total += deobfuscate(file, src, { strategies: flags }).recovered.length
    }
    line.push(`${name}=${total}`)
  }
  console.log(line.join('  '))
}
