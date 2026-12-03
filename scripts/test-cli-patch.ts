import fs from 'node:fs'
import path from 'node:path'
import { getFile } from '../server/github.ts'
import { engineFiles, patchCli, verifyProposal } from '../server/engine.ts'
import { collectSamples } from '../server/research.ts'

const remote = await getFile('cli.py')
console.log('remote cli.py bytes', remote?.length ?? 0)
if (!remote) process.exit(1)
const patched = patchCli(remote)
console.log('patch applied', Boolean(patched))
if (!patched) process.exit(1)

const tmp = path.join('data', 'cli-check')
fs.mkdirSync(tmp, { recursive: true })
fs.writeFileSync(path.join(tmp, 'cli.py'), patched)
const compile = await import('node:child_process').then((m) =>
  m.spawnSync('python', ['-m', 'py_compile', 'cli.py'], { cwd: tmp, encoding: 'utf8' }),
)
console.log('py_compile', compile.status, compile.stderr.slice(0, 200))

const local = 'D:/PROJECT-DEOBFUSCATOR/ANTILUA_V2/cli.py'
if (fs.existsSync(local)) {
  const mine = fs.readFileSync(local, 'utf8')
  console.log('matches local hand-patched cli.py:', mine.replace(/\r\n/g, '\n') === patched.replace(/\r\n/g, '\n'))
}

const files = await engineFiles()
console.log('files', files.map((f) => f.path))
const samples = await collectSamples(2, 20)
const verdict = await verifyProposal(files, samples)
console.log('verdict', verdict.ok, verdict.metrics, verdict.reason)
