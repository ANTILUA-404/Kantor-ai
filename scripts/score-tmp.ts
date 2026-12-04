import fs from 'node:fs'
import { compare } from '../server/groundtruth.ts'
const ref = fs.readFileSync('D:/LURAPH_ANALYZE/pairs/Luraph_Obfuscated_&_Deobfuscated/Luraph_v14.7/Deobfuscated/Sample1.lua','utf8')
for (const f of ['C:/Users/LENOVO/AppData/Local/Temp/s1-l147.lua','C:/Users/LENOVO/AppData/Local/Temp/s1-los.lua']) {
  if (!fs.existsSync(f)) continue
  const cand = fs.readFileSync(f,'utf8')
  const c = compare(ref, cand)
  console.log(f, 'bytes', cand.length, 'score', c.score, 'tokenF1', c.tokenF1, 'lineCov', c.lineCoverage)
}
