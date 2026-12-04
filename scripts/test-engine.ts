import { collectSamples } from '../server/research.ts'
import { engineFiles, verifyProposal } from '../server/engine.ts'

const samples = await collectSamples(2, 30)
console.log('samples', samples.length, 'families', new Set(samples.map((s) => s.family)).size)
const res = await verifyProposal(await engineFiles(), samples)
console.log(JSON.stringify(res, null, 2))
