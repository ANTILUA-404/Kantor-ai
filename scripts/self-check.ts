import fs from 'node:fs'
import { compare } from '../server/groundtruth.ts'
const ref = fs.readFileSync('D:/LURAPH_ANALYZE/pairs/Luraph_Obfuscated_&_Deobfuscated/Luraph_v14.7/Deobfuscated/Sample_2.lua','utf8')
console.log('self', compare(ref, ref).score, 'half', compare(ref, ref.slice(0, Math.floor(ref.length/2))).score)
