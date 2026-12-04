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
// Never commit state to the deployed branch: every commit there triggers a
// Railway redeploy. A dedicated branch keeps the ledger without the churn.
const SNAPSHOT_BRANCH = process.env.SNAPSHOT_BRANCH || 'anticompany-state'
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

async function ensureBranch(): Promise<boolean> {
  try {
    const check = await fetch(api(`/git/ref/heads/${SNAPSHOT_BRANCH}`), { headers: headers() })
    if (check.ok) return true
    const main = await fetch(api('/git/ref/heads/main'), { headers: headers() })
    if (!main.ok) return false
    const sha = ((await main.json()) as { object: { sha: string } }).object.sha
    const created = await fetch(api('/git/refs'), {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ ref: `refs/heads/${SNAPSHOT_BRANCH}`, sha }),
    })
    return created.ok || created.status === 422
  } catch {
    return false
  }
}

async function fetchRemote(): Promise<Snapshot | null> {
  try {
    const res = await fetch(api(`/contents/${SNAPSHOT_PATH}?ref=${SNAPSHOT_BRANCH}`), {
      headers: { ...headers(), Accept: 'application/vnd.github.raw' },
    })
    if (!res.ok) return null
    const parsed = JSON.parse(await res.text()) as Snapshot
    return parsed?.version === 1 ? parsed : null
  } catch {
    return null
  }
}

/** Never let a freshly deployed instance shrink the durable state. */
function mergeSnapshots(remote: Snapshot | null, local: Snapshot): Snapshot {
  if (!remote) return local
  const families = new Map<string, Snapshot['patterns']['families'][number]>()
  for (const f of [...(remote.patterns?.families || []), ...(local.patterns?.families || [])]) {
    const current = families.get(f.family)
    if (!current || f.score >= current.score) families.set(f.family, f)
  }
  const bestPatterns = (remote.patterns?.total || 0) >= (local.patterns?.total || 0) ? remote.patterns : local.patterns

  return {
    version: 1,
    at: Date.now(),
    engineVersion: local.engineVersion || remote.engineVersion,
    coverage: {
      analyzed: [...new Set([...(remote.coverage?.analyzed || []), ...(local.coverage?.analyzed || [])])].slice(-2000),
      totalFiles: Math.max(remote.coverage?.totalFiles || 0, local.coverage?.totalFiles || 0),
      lastScanned: { ...(remote.coverage?.lastScanned || {}), ...(local.coverage?.lastScanned || {}) },
      lastSyncAt: Math.max(remote.coverage?.lastSyncAt || 0, local.coverage?.lastSyncAt || 0) || null,
      source: local.coverage?.source && local.coverage.source !== 'none' ? local.coverage.source : remote.coverage?.source,
    },
    research: local.research?.lastBenchmark ? local.research : remote.research || local.research,
    ir: {
      files: Math.max(remote.ir?.files || 0, local.ir?.files || 0),
      vmFiles: Math.max(remote.ir?.vmFiles || 0, local.ir?.vmFiles || 0),
      opcodeTables: Math.max(remote.ir?.opcodeTables || 0, local.ir?.opcodeTables || 0),
      handlers: Math.max(remote.ir?.handlers || 0, local.ir?.handlers || 0),
      verified: Math.max(remote.ir?.verified || 0, local.ir?.verified || 0),
      avgFeasibility: Math.max(remote.ir?.avgFeasibility || 0, local.ir?.avgFeasibility || 0),
      families: [...new Set([...(remote.ir?.families || []), ...(local.ir?.families || [])])].slice(0, 12),
      updatedAt: Math.max(remote.ir?.updatedAt || 0, local.ir?.updatedAt || 0) || null,
    },
    patterns: { ...bestPatterns, families: [...families.values()].sort((a, b) => b.score - a.score).slice(0, 24) },
    stats: {
      cycles: Math.max(remote.stats?.cycles || 0, local.stats?.cycles || 0),
      scans: Math.max(remote.stats?.scans || 0, local.stats?.scans || 0),
      published: Math.max(remote.stats?.published || 0, local.stats?.published || 0),
      llmOk: Math.max(remote.stats?.llmOk || 0, local.stats?.llmOk || 0),
      llmFail: Math.max(remote.stats?.llmFail || 0, local.stats?.llmFail || 0),
    },
  }
}

async function remoteSha(): Promise<string | null> {
  try {
    const res = await fetch(api(`/contents/${SNAPSHOT_PATH}?ref=${SNAPSHOT_BRANCH}`), { headers: headers() })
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
    const snapshot = mergeSnapshots(await fetchRemote(), buildSnapshot(state))
    const body = JSON.stringify(snapshot)
    await ensureBranch()
    const sha = await remoteSha()
    const res = await fetch(api(`/contents/${SNAPSHOT_PATH}`), {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify({
        message: `state: snapshot · ${snapshot.coverage.analyzed.length} files · ${snapshot.patterns.total} patterns · ${snapshot.stats.cycles} cycles`,
        content: Buffer.from(body, 'utf8').toString('base64'),
        branch: SNAPSHOT_BRANCH,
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
    const snapshot = await fetchRemote()
    if (!snapshot) return false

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
