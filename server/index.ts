import path from 'node:path'
import fs from 'node:fs'
import express from 'express'
import { CONFIG, TARGET_REPO } from './config.ts'
import { loadState, getState, log, markWorklogRead, persist, publicState, resetState, updateAgent } from './store.ts'
import { startRuntime, runAll, runCycle, runtimeInfo } from './runtime.ts'
import { probe } from './llm.ts'
import { recentCommits } from './github.ts'
import { resetSource, getSource } from './source.ts'
import { getProviders, invalidateModels, listModels } from './providers.ts'
import { cleanData, getCacheStats } from './maintenance.ts'
import { restoreSnapshot, saveSnapshot } from './snapshot.ts'
import { loadVerification } from './verification.ts'

loadState()

const app = express()
app.use(express.json({ limit: '256kb' }))

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    uptime: process.uptime(),
    target: TARGET_REPO,
    mode: getSource().mode,
    agents: Object.keys(getState().agents).length,
  })
})

app.get('/api/state', (_req, res) => {
  res.json({ ...publicState(), cache: getCacheStats(), verification: loadVerification() })
})

app.get('/api/cache', (_req, res) => {
  res.json(getCacheStats(true))
})

app.post('/api/maintenance/clean', async (_req, res) => {
  const result = await cleanData()
  res.json({ ok: true, ...result })
})

app.get('/api/reports/:id', (req, res) => {
  const report = getState().reports.find((r) => r.id === req.params.id)
  if (!report) {
    res.status(404).json({ error: 'report not found' })
    return
  }
  res.json(report)
})

app.post('/api/cycle/all', (_req, res) => {
  const result = runAll()
  res.status(result.ok ? 200 : 409).json(result)
})

app.post('/api/cycle', async (req, res) => {
  const agentId = typeof req.body?.agentId === 'string' ? req.body.agentId : undefined
  const result = await runCycle(agentId)
  res.status(result.ok ? 200 : 409).json(result)
})

app.post('/api/control', (req, res) => {
  const action = String(req.body?.action || '')
  const state = getState()
  if (action === 'pause') {
    state.paused = true
    log({ agentId: 'system', kind: 'system', level: 'warn', text: 'runtime paused by operator' })
  } else if (action === 'resume') {
    state.paused = false
    log({ agentId: 'system', kind: 'system', level: 'good', text: 'runtime resumed by operator' })
  } else if (action === 'reset') {
    resetState()
    resetSource()
    log({ agentId: 'system', kind: 'system', level: 'warn', text: 'state reset — coverage cleared' })
  } else if (action === 'sync') {
    resetSource()
    log({ agentId: 'system', kind: 'system', level: 'info', text: 'source cache cleared, next cycle re-reads the repo' })
  } else {
    res.status(400).json({ error: 'unknown action' })
    return
  }
  persist(true)
  res.json({ ok: true, state: publicState() })
})

app.get('/api/models', async (_req, res) => {
  try {
    const models = await listModels()
    res.json({ providers: getProviders().map((p) => ({ id: p.id, name: p.name, core: p.core })), models })
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) })
  }
})

app.patch('/api/agents/:id/model', (req, res) => {
  const state = getState()
  const agent = state.agents[req.params.id]
  if (!agent) {
    res.status(404).json({ error: 'unknown agent' })
    return
  }
  const provider = String(req.body?.provider || '')
  const model = String(req.body?.model || '')
  if (!provider || !model) {
    res.status(400).json({ error: 'provider and model are required' })
    return
  }
  updateAgent(req.params.id, { model: { provider, model } })
  log({ agentId: req.params.id, kind: 'system', level: 'info', text: `model switched to ${provider}/${model}` })
  persist(true)
  res.json({ ok: true, agent: state.agents[req.params.id] })
})

app.post('/api/models/refresh', (_req, res) => {
  invalidateModels()
  res.json({ ok: true })
})

app.post('/api/worklogs/read', (req, res) => {
  const id = typeof req.body?.id === 'string' ? req.body.id : undefined
  markWorklogRead(id)
  res.json({ ok: true })
})

app.post('/api/probe', async (req, res) => {
  const providerId = typeof req.body?.providerId === 'string' ? req.body.providerId : undefined
  const model = typeof req.body?.model === 'string' ? req.body.model : undefined
  const result = await probe(providerId, model)
  const state = getState()
  state.llm = {
    status: result.ok ? 'ok' : 'error',
    model: model || CONFIG.llm.model,
    lastError: result.ok ? null : result.message,
    lastAt: Date.now(),
  }
  log({
    agentId: 'system',
    kind: 'llm',
    level: result.ok ? 'good' : 'error',
    text: result.ok ? `LLM link verified (${result.message})` : `LLM probe failed: ${result.message.slice(0, 140)}`,
  })
  persist()
  res.json(result)
})

app.post('/api/commits/refresh', async (_req, res) => {
  try {
    const commits = await recentCommits(10)
    const state = getState()
    const known = new Set(state.commits.map((c) => c.sha))
    for (const c of commits) {
      if (!known.has(c.sha)) state.commits.push({ ...c, files: [] })
    }
    state.commits.sort((a, b) => b.at - a.at)
    state.commits = state.commits.slice(0, 40)
    persist()
    res.json({ ok: true, count: commits.length })
  } catch (err) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) })
  }
})

app.get('/api/runtime', (_req, res) => {
  const info = runtimeInfo()
  res.json({ busy: info.busy, lastCycleAt: info.lastCycleAt, inFlight: info.inFlight, concurrency: info.concurrency, nextRunAt: info.nextRunAt })
})

const dist = path.join(process.cwd(), 'dist')
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { maxAge: '1h', index: false }))
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) {
      next()
      return
    }
    res.sendFile(path.join(dist, 'index.html'))
  })
} else {
  app.get('/', (_req, res) => {
    res.type('text/plain').send('KANTOR-AI API is up. Run `npm run dev` for the UI, or `npm run build` for production.')
  })
}

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[api] unhandled', err)
  res.status(500).json({ error: err instanceof Error ? err.message : 'internal error' })
})

void restoreSnapshot().finally(() => startRuntime())

process.on('SIGTERM', () => {
  void Promise.race([saveSnapshot(true), new Promise((r) => setTimeout(r, 3000))]).finally(() => process.exit(0))
})

app.listen(CONFIG.port, CONFIG.host, () => {
  console.log(`[kantor-ai] listening on http://${CONFIG.host}:${CONFIG.port}`)
  console.log(`[kantor-ai] target ${TARGET_REPO} · source ${getSource().label}`)
  console.log(`[kantor-ai] llm ${CONFIG.llm.model} · cycle ${CONFIG.cycleMs}ms · autorun ${CONFIG.autorun}`)
  void cleanData()
  setInterval(() => {
    void cleanData()
  }, 30 * 60 * 1000).unref()
})
