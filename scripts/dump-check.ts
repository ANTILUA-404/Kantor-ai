import fs from 'node:fs'
import path from 'node:path'
import { engineFiles } from '../server/engine.ts'

const dir = path.join('data', 'dump-check')
fs.rmSync(dir, { recursive: true, force: true })
for (const f of await engineFiles()) {
  const t = path.join(dir, f.path)
  fs.mkdirSync(path.dirname(t), { recursive: true })
  fs.writeFileSync(t, f.content)
}
console.log('dumped', dir)
