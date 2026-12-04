import { loadState, getState } from '../server/store.ts'
import { saveSnapshot } from '../server/snapshot.ts'

loadState()
const state = getState()
console.log('local', state.coverage.analyzed.length, 'files', state.patterns.total, 'patterns')
const ok = await saveSnapshot(true)
console.log('saved', ok)
