import { CONFIG } from './config.ts'
import { getState, log, persist } from './store.ts'
import type { OfficeState } from './types.ts'

/**
 * State durability without a Railway volume.
 *
 * The container filesystem is wiped on every deploy, which used to reset
 * coverage, the pattern ledger and the research history. The office now mirrors
 * a compact snapshot into its own repo (state/snapshot.json) and restores it on
 * boot when local state is empty.
 */

const OFFICE_REPO = process.env.OFFICE_REPO || 'ANTILUA-404/Kantor-ai'
const SNAPSHOT_PATH = 'state/snapshot.json'
const INTERVAL_MS = Number(process.env.SNAPSHOT_INTERVAL_MS || 15 * 60 * 1000)

let lastSaveAt = 0
let saving = false

function headers(): Record<string, string> {
  const h: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'User-Agent': 'anticompany-snapshot',
    'X-GitHub-Api-Version': '2022-11-28',
  }
  if (CONFIG.github.token) h.Authorization = `Bearer ${CONFIG.github.token}`
  return h
}

const api = (p: string) => `https://api.github.com/repos/${OFFICE_REPO}${p}`

interface Snapshot {
  version: number
  at: number
  engineVersion: string
  coverage: OfficeState['coverage']
  research: OfficeState['research']
  ir: OfficeState['ir']
  patterns: OfficeState['patterns']
  stats: Pick<OfficeState['stats'], 'cycles' | 'scans' | 'published' | 'llmOk' | 'llmFail'>
}

export function buildSnapshot(state: OfficeState): Snapshot {
  return {
    version: 1,
    at: Date.now(),
    engineVersion: state.engineVersion,
    coverage: state.coverage,
    research: state.research,
    ir: state.ir,
    patterns: state.patterns,
    stats: {
      cycles: state.stats.cycles,
      scans: state.stats.scans,
      published: state.stats.published,
      llmOk: state.stats.llmOk,
      llmFail: state.stats.llmFail,
    },
  }
}

async function remoteSha(): Promise<string | null> {
  try {
    const res = await fetch(api(`/contents/${SNAPSHOT_PATH}`), { headers: headers() })
    if (!res.ok) return null
    const json = (await res.json()) as { sha?: string }
    return json.sha || null
  } catch {
    return null
  }
}

export async function saveSnapshot(force = false): Promise<boolean> {
  if (!CONFIG.github.token || saving) return false
  if (!force && Date.now() - lastSaveAt < INTERVAL_MS) return false
  saving = true
  try {
    const state = getState()
    const snapshot = buildSnapshot(state)
    const body = JSON.stringify(snapshot)
    const sha = await remoteSha()
    const res = await fetch(api(`/contents/${SNAPSHOT_PATH}`), {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify({
        message: `state: snapshot · ${snapshot.coverage.analyzed.length} files · ${snapshot.patterns.total} patterns · ${snapshot.stats.cycles} cycles`,
        content: Buffer.from(body, 'utf8').toString('base64'),
        ...(sha ? { sha } : {}),
      }),
    })
    if (!res.ok) {
      console.warn('[snapshot] save failed', res.status, (await res.text()).slice(0, 160))
      return false
    }
    lastSaveAt = Date.now()
    return true
  } catch (err) {
    console.warn('[snapshot] save error', err instanceof Error ? err.message : err)
    return false
  } finally {
    saving = false
  }
}

export async function restoreSnapshot(): Promise<boolean> {
  if (!CONFIG.github.token) return false
  const state = getState()
  if (state.coverage.analyzed.length > 0) return false

  try {
    const res = await fetch(api(`/contents/${SNAPSHOT_PATH}`), {
      headers: { ...headers(), Accept: 'application/vnd.github.raw' },
    })
    if (!res.ok) return false
    const snapshot = JSON.parse(await res.text()) as Snapshot
    if (!snapshot || snapshot.version !== 1) return false

    state.coverage.analyzed = [...new Set([...(snapshot.coverage?.analyzed || []), ...state.coverage.analyzed])].slice(-2000)
    state.coverage.totalFiles = Math.max(state.coverage.totalFiles, snapshot.coverage?.totalFiles || 0)
    state.coverage.lastScanned = { ...(snapshot.coverage?.lastScanned || {}), ...state.coverage.lastScanned }
    state.coverage.lastSyncAt = snapshot.coverage?.lastSyncAt || state.coverage.lastSyncAt
    state.coverage.source = snapshot.coverage?.source || state.coverage.source

    if ((snapshot.patterns?.total || 0) > (state.patterns?.total || 0)) {
      state.patterns = snapshot.patterns
    }
    if (!state.research.lastBenchmark && snapshot.research?.lastBenchmark) {
      state.research = { ...snapshot.research, enabled: [...new Set([...(snapshot.research.enabled || []), ...state.research.enabled])] }
    }
    state.ir = {
      files: Math.max(state.ir.files, snapshot.ir?.files || 0),
      vmFiles: Math.max(state.ir.vmFiles, snapshot.ir?.vmFiles || 0),
      opcodeTables: Math.max(state.ir.opcodeTables, snapshot.ir?.opcodeTables || 0),
      handlers: Math.max(state.ir.handlers, snapshot.ir?.handlers || 0),
      verified: Math.max(state.ir.verified, snapshot.ir?.verified || 0),
      avgFeasibility: Math.max(state.ir.avgFeasibility, snapshot.ir?.avgFeasibility || 0),
      families: [...new Set([...(state.ir.families || []), ...(snapshot.ir?.families || [])])].slice(0, 12),
      updatedAt: Math.max(state.ir.updatedAt || 0, snapshot.ir?.updatedAt || 0) || null,
    }
    state.stats.cycles = Math.max(state.stats.cycles, snapshot.stats?.cycles || 0)
    state.stats.scans = Math.max(state.stats.scans, snapshot.stats?.scans || 0)
    state.stats.published = Math.max(state.stats.published, snapshot.stats?.published || 0)

    persist(true)
    log({
      agentId: 'system',
      kind: 'system',
      level: 'good',
      text: `state restored · ${state.coverage.analyzed.length} files · ${state.patterns.total} patterns · ${state.stats.cycles} cycles`,
    })
    return true
  } catch (err) {
    console.warn('[snapshot] restore failed', err instanceof Error ? err.message : err)
    return false
  }
}
