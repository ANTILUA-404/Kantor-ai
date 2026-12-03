import path from 'node:path'
import fs from 'node:fs'
import express from 'express'
import { CONFIG, TARGET_REPO } from './config.ts'
import { loadState, getState, log, persist, publicState, resetState } from './store.ts'
import { startRuntime, runCycle, runtimeInfo } from './runtime.ts'
import { probe } from './llm.ts'
import { recentCommits } from './github.ts'
import { resetSource, getSource } from './source.ts'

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
  res.json(publicState())
})

app.get('/api/reports/:id', (req, res) => {
  const report = getState().reports.find((r) => r.id === req.params.id)
  if (!report) {
    res.status(404).json({ error: 'report not found' })
    return
  }
  res.json(report)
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

app.post('/api/probe', async (_req, res) => {
  const result = await probe()
  const state = getState()
  state.llm = {
    status: result.ok ? 'ok' : 'error',
    model: CONFIG.llm.model,
    lastError: result.ok ? null : result.message,
    lastAt: Date.now(),
  }
  log({
    agentId: 'system',
    kind: 'llm',
    level: result.ok ? 'good' : 'error',
    text: result.ok ? `LLM link verified (${CONFIG.llm.model})` : `LLM probe failed: ${result.message.slice(0, 140)}`,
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
  res.json({ busy: info.busy, lastCycleAt: info.lastCycleAt, cursor: info.cursor })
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

startRuntime()

app.listen(CONFIG.port, CONFIG.host, () => {
  console.log(`[kantor-ai] listening on http://${CONFIG.host}:${CONFIG.port}`)
  console.log(`[kantor-ai] target ${TARGET_REPO} · source ${getSource().label}`)
  console.log(`[kantor-ai] llm ${CONFIG.llm.model} · cycle ${CONFIG.cycleMs}ms · autorun ${CONFIG.autorun}`)
})
