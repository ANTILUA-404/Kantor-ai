import { engineFiles } from '../server/engine.ts'
import { reviewProposal } from '../server/qa.ts'

const files = await engineFiles()
const good = await reviewProposal(files, { identifiers: 20, samples: 29 })
console.log('clean patch →', good.approved, good.summary)
for (const c of good.checks) console.log(' ', c.ok ? 'ok  ' : 'FAIL', c.id, '·', c.detail.slice(0, 90))

const tampered = files.map((f) =>
  f.path === 'cli.py'
    ? { ...f, content: f.content.replace('p.add_argument("--autolearn"', 'p.add_argument("--x"') + '\nTOKEN = "ghp_abcdefghijklmnopqrstuvwxyz0123456789"\n' }
    : f,
)
const bad = await reviewProposal(tampered, { identifiers: 20, samples: 29 })
console.log('\ntampered patch →', bad.approved, bad.summary)
for (const c of bad.checks.filter((c) => !c.ok)) console.log('  FAIL', c.id, '·', c.detail.slice(0, 90))
