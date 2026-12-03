import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { CONFIG } from './config.ts'
import { getState, log, persist } from './store.ts'

export interface CacheStats {
  bytes: number
  files: number
  artifacts: number
  reportFiles: number
  reports: number
  worklogs: number
  findings: number
  activity: number
  lastCleanAt: number | null
  lastFreedBytes: number
  pendingDeletes: number
}

export interface CleanResult extends CacheStats {
  removedFiles: number
  freedBytes: number
}

const KEEP_REPORTS = 40
const KEEP_WORKLOGS = 150
const KEEP_FINDINGS = 300
const KEEP_ACTIVITY = 120
const KEEP_COMMITS = 20
const MAX_ARTIFACT_AGE_MS = 7 * 24 * 60 * 60 * 1000
/** Deleting on Windows can cost ~1s per file (AV filter); spread it over runs. */
const MAX_DELETES_PER_RUN = 24
const CONCURRENCY = 4

let cached: { at: number; stats: CacheStats } | null = null
let lastCleanAt: number | null = null
let lastFreedBytes = 0
let pendingDeletes = 0

function walk(dir: string): { bytes: number; files: number } {
  if (!fs.existsSync(dir)) return { bytes: 0, files: 0 }
  let bytes = 0
  let files = 0
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      const sub = walk(full)
      bytes += sub.bytes
      files += sub.files
    } else {
      try {
        bytes += fs.statSync(full).size
        files += 1
      } catch {
        /* vanished mid-walk */
      }
    }
  }
  return { bytes, files }
}

export function cacheStats(): CacheStats {
  const state = getState()
  const root = walk(CONFIG.dataDir)
  const artifactDir = path.join(CONFIG.dataDir, 'artifacts')
  const reportDir = path.join(CONFIG.dataDir, 'reports')
  return {
    bytes: root.bytes,
    files: root.files,
    artifacts: fs.existsSync(artifactDir) ? fs.readdirSync(artifactDir).length : 0,
    reportFiles: fs.existsSync(reportDir) ? fs.readdirSync(reportDir).length : 0,
    reports: state.reports.length,
    worklogs: state.worklogs.length,
    findings: state.findings.length,
    activity: state.activity.length,
    lastCleanAt,
    lastFreedBytes,
    pendingDeletes,
  }
}

export function getCacheStats(force = false): CacheStats {
  if (!force && cached && Date.now() - cached.at < 60_000) return cached.stats
  const stats = cacheStats()
  cached = { at: Date.now(), stats }
  return stats
}

async function deleteBatch(files: string[]): Promise<number> {
  let removed = 0
  const queue = [...files]
  const workers = Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
    while (queue.length) {
      const file = queue.pop()
      if (!file) break
      try {
        await fsp.rm(file, { force: true })
        removed += 1
      } catch {
        /* locked or already gone */
      }
    }
  })
  await Promise.all(workers)
  return removed
}

/**
 * Bounded housekeeping. Never blocks startup: arrays are trimmed synchronously,
 * file deletions are async and capped per run (Windows + AV makes each unlink
 * cost ~1s, so a full sweep would stall the event loop).
 */
export async function cleanData(): Promise<CleanResult> {
  const state = getState()
  const before = walk(CONFIG.dataDir)
  const keep = new Set(state.reports.slice(0, KEEP_REPORTS).map((r) => r.id))

  state.reports = state.reports.slice(0, KEEP_REPORTS)
  state.worklogs = state.worklogs.slice(0, KEEP_WORKLOGS)
  state.findings = state.findings.slice(0, KEEP_FINDINGS)
  state.activity = state.activity.slice(0, KEEP_ACTIVITY)
  state.commits = state.commits.slice(0, KEEP_COMMITS)

  const stale: string[] = []
  const artifactDir = path.join(CONFIG.dataDir, 'artifacts')
  if (fs.existsSync(artifactDir)) {
    for (const name of fs.readdirSync(artifactDir)) {
      const full = path.join(artifactDir, name)
      const id = name.replace(/\.json$/, '')
      let expired = false
      try {
        expired = Date.now() - fs.statSync(full).mtimeMs > MAX_ARTIFACT_AGE_MS
      } catch {
        expired = true
      }
      if (!keep.has(id) || expired) stale.push(full)
    }
  }

  const reportDir = path.join(CONFIG.dataDir, 'reports')
  if (fs.existsSync(reportDir)) {
    for (const name of fs.readdirSync(reportDir)) {
      const id = name.replace(/\.md$/, '')
      if (!keep.has(id)) stale.push(path.join(reportDir, name))
    }
  }

  pendingDeletes = Math.max(0, stale.length - MAX_DELETES_PER_RUN)
  const removedFiles = await deleteBatch(stale.slice(0, MAX_DELETES_PER_RUN))

  persist(true)
  const after = walk(CONFIG.dataDir)
  const freedBytes = Math.max(0, before.bytes - after.bytes)
  lastCleanAt = Date.now()
  lastFreedBytes = freedBytes

  log({
    agentId: 'system',
    kind: 'system',
    level: 'good',
    text: `cache cleaned · ${removedFiles} file(s) removed · ${Math.round(freedBytes / 1024)}KB freed${pendingDeletes ? ` · ${pendingDeletes} queued` : ''}`,
  })
  persist(true)

  cached = null
  return { ...cacheStats(), removedFiles, freedBytes }
}
