import fs from 'node:fs'
import path from 'node:path'
import { CONFIG, ensureDirs, TARGET_REPO } from './config.ts'
import { AGENTS } from './agents.ts'
import type { ActivityItem, AgentView, OfficeState, PublicState } from './types.ts'

const STATE_FILE = () => path.join(CONFIG.dataDir, 'state.json')

function emptyAgent(id: string): OfficeState['agents'][string] {
  return {
    id,
    state: 'idle',
    task: 'Standing by',
    detail: '',
    cycles: 0,
    tokens: 0,
    findings: 0,
    lastActionAt: null,
  }
}

export function initialState(): OfficeState {
  const agents: OfficeState['agents'] = {}
  for (const a of AGENTS) agents[a.id] = emptyAgent(a.id)
  return {
    bootedAt: Date.now(),
    paused: false,
    agents,
    findings: [],
    reports: [],
    commits: [],
    activity: [
      {
        id: 'boot',
        at: Date.now(),
        agentId: 'system',
        kind: 'system',
        level: 'good',
        text: `Bunker online. Target: ${TARGET_REPO}. Awaiting first cycle.`,
      },
    ],
    coverage: { totalFiles: 0, analyzed: [], lastSyncAt: null, source: 'none' },
    stats: { cycles: 0, tokens: 0, scans: 0, published: 0, llmOk: 0, llmFail: 0, lastPublishAt: null },
    llm: { status: 'unknown', model: CONFIG.llm.model, lastError: null, lastAt: null },
    target: {
      owner: CONFIG.github.owner,
      repo: CONFIG.github.repo,
      branch: CONFIG.github.branch,
      mode: CONFIG.localProjectPath ? 'local' : 'github',
      path: CONFIG.localProjectPath || null,
    },
  }
}

let state: OfficeState = initialState()
let saveTimer: NodeJS.Timeout | null = null

export function loadState() {
  ensureDirs()
  try {
    if (fs.existsSync(STATE_FILE())) {
      const raw = fs.readFileSync(STATE_FILE(), 'utf8')
      const parsed = JSON.parse(raw) as OfficeState
      // merge forward-compatible: keep fresh agent defs, restore runtime fields
      state = { ...initialState(), ...parsed }
      state.agents = { ...initialState().agents, ...(parsed.agents || {}) }
      state.paused = Boolean(parsed.paused)
      state.findings = Array.isArray(parsed.findings) ? parsed.findings.slice(0, 600) : []
      state.reports = Array.isArray(parsed.reports) ? parsed.reports.slice(0, 120) : []
      state.commits = Array.isArray(parsed.commits) ? parsed.commits.slice(0, 60) : []
      state.activity = Array.isArray(parsed.activity) ? parsed.activity.slice(0, 250) : []
      state.coverage.analyzed = Array.isArray(parsed.coverage?.analyzed) ? parsed.coverage.analyzed : []
    }
  } catch (err) {
    console.error('[store] failed to load state, starting fresh:', err)
    state = initialState()
  }
  return state
}

export function getState(): OfficeState {
  return state
}

export function persist(immediate = false) {
  if (saveTimer) clearTimeout(saveTimer)
  const write = () => {
    try {
      ensureDirs()
      const tmp = `${STATE_FILE()}.tmp`
      fs.writeFileSync(tmp, JSON.stringify(state, null, 2))
      fs.renameSync(tmp, STATE_FILE())
    } catch (err) {
      console.error('[store] save failed:', err)
    }
  }
  if (immediate) write()
  else saveTimer = setTimeout(write, 400)
}

let seq = 0
export function nextId(prefix: string): string {
  seq += 1
  return `${prefix}-${Date.now().toString(36)}-${seq.toString(36)}`
}

export function log(item: Omit<ActivityItem, 'id' | 'at'> & { at?: number }) {
  const entry: ActivityItem = {
    id: nextId('act'),
    at: item.at ?? Date.now(),
    agentId: item.agentId,
    kind: item.kind,
    level: item.level,
    text: item.text,
  }
  state.activity.unshift(entry)
  if (state.activity.length > 250) state.activity.length = 250
  return entry
}

export function updateAgent(id: string, patch: Partial<OfficeState['agents'][string]>) {
  const current = state.agents[id]
  if (!current) return
  state.agents[id] = { ...current, ...patch }
}

export function publicState(): PublicState {
  const crew: AgentView[] = AGENTS.map((def) => ({
    ...def,
    ...(state.agents[def.id] || emptyAgent(def.id)),
  }))
  return {
    ...state,
    crew,
    uptimeMs: Date.now() - state.bootedAt,
    config: {
      hasGithubToken: Boolean(CONFIG.github.token),
      hasLlmKey: Boolean(CONFIG.llm.apiKey),
      model: CONFIG.llm.model,
      targetRepo: TARGET_REPO,
      cycleMs: CONFIG.cycleMs,
      autorun: CONFIG.autorun,
    },
  }
}

export function resetState() {
  state = initialState()
  persist(true)
}
