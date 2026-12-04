import fs from 'node:fs'
import path from 'node:path'
import { CONFIG, TARGET_REPO } from './config.ts'
import { AGENTS, agentDef } from './agents.ts'
import { analyzeFile, digest, severityLabel, verdict } from './analyzer.ts'
import { deobfuscate, type DeobfResult } from './deobf.ts'
import {
  benchmark,
  classify,
  collectSamples,
  resolveCorpus,
  flagsForEnabled,
  trialStrategies,
  type Sample,
  type StrategyTrial,
} from './research.ts'
import { chat } from './llm.ts'
import { fileExists, fileMatches, listDir, openPullRequest, publishFiles, type RepoFile } from './github.ts'
import { buildProposal, engineFiles, engineHash, verifyProposal } from './engine.ts'
import { reviewProposal } from './qa.ts'
import { EXPERIMENTS, notebookMarkdown } from './lab.ts'
import { saveSnapshot } from './snapshot.ts'
import { analyzeStructure, summariseIr, type IrReport } from './ir.ts'
import { extractPattern, patternArtifacts, type PatternRecord } from './patterns.ts'
import { getSource } from './source.ts'
import { addWorklog, getState, log, nextId, persist, publicState, updateAgent } from './store.ts'
import type { AgentDef, Finding, Report, ScanResult } from './types.ts'

let busy = false
let timer: NodeJS.Timeout | null = null
let cursor = 0
let lastCycleAt = 0

const ROLE_EXTS: Record<string, string[]> = {
  kuro: ['.lua', '.luau', '.js', '.mjs'],
  nyx: ['.lua', '.luau'],
  zero: ['.py', '.ts', '.tsx', '.js', '.mjs'],
  vex: [],
  ghost: [],
}

const ARTIFACT_MAX_FILES = 24
const ARTIFACT_MAX_BYTES = 450_000
const ARTIFACT_MAX_SINGLE = 120_000

function fmtTime(ts: number): string {
  return new Date(ts).toISOString().replace('T', ' ').slice(0, 19) + 'Z'
}

function pickAgent(force?: string): AgentDef {
  if (force) {
    const def = agentDef(force)
    if (!def) throw new Error(`unknown agent ${force}`)
    return def
  }
  const def = AGENTS[cursor % AGENTS.length]
  cursor += 1
  return def
}

function agentModel(id: string) {
  const state = getState()
  return state.agents[id]?.model || { provider: 'antilua', model: CONFIG.llm.model }
}

/* ------------------------------------------------------------- artifacts */

function artifactDir() {
  const dir = path.join(CONFIG.dataDir, 'artifacts')
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

function saveArtifacts(reportId: string, files: RepoFile[]) {
  try {
    fs.writeFileSync(path.join(artifactDir(), `${reportId}.json`), JSON.stringify(files))
  } catch (err) {
    console.error('[runtime] could not persist artifacts', err)
  }
}

function loadArtifacts(reportId: string): RepoFile[] {
  try {
    const file = path.join(artifactDir(), `${reportId}.json`)
    if (!fs.existsSync(file)) return []
    return JSON.parse(fs.readFileSync(file, 'utf8')) as RepoFile[]
  } catch {
    return []
  }
}

function irSlug(file: string): string {
  return file.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 70)
}

/** One aggregate VM plan per report, plus handler maps for the top VM files. */
function collectIrArtifacts(reportId: string, reports: IrReport[]): RepoFile[] {
  if (!reports.length) return []
  const summary = summariseIr(reports)
  const plan = {
    report: reportId,
    generatedAt: new Date().toISOString(),
    summary,
    files: reports.map((r) => ({
      file: r.file,
      lines: r.lines,
      family: r.vm.family,
      detected: r.vm.detected,
      confidence: r.vm.confidence,
      dispatch: r.vm.dispatch,
      opcodeTable: r.vm.opcodeTable,
      handlers: r.vm.handlers.length,
      handlerCoverage: r.vm.handlerCoverage,
      feasibility: r.vm.feasibility,
      structure: r.structure,
      recovered: r.recovered,
      verify: r.verify,
      reasons: r.vm.reasons,
    })),
  }

  const files: RepoFile[] = [
    { path: `ir/${reportId}/vm-plan.json`, content: JSON.stringify(plan, null, 2) },
  ]

  const top = reports
    .filter((r) => r.vm.detected && r.vm.handlers.length)
    .sort((a, b) => b.vm.handlers.length - a.vm.handlers.length)
    .slice(0, 2)
  for (const r of top) {
    files.push({
      path: `ir/${reportId}/handlers-${irSlug(r.file)}.json`,
      content: JSON.stringify(
        { file: r.file, family: r.vm.family, opcodeTable: r.vm.opcodeTable, coverage: r.vm.handlerCoverage, handlers: r.vm.handlers.slice(0, 64) },
        null,
        2,
      ),
    })
  }
  return files
}

function collectArtifacts(
  results: DeobfResult[],
  reportId: string,
  irs: IrReport[] = [],
  patterns: PatternRecord[] = [],
): RepoFile[] {
  const files: RepoFile[] = []
  let bytes = 0
  const push = (artifact: RepoFile) => {
    if (files.length >= ARTIFACT_MAX_FILES) return false
    if (artifact.content.length > ARTIFACT_MAX_SINGLE) return true
    if (bytes + artifact.content.length > ARTIFACT_MAX_BYTES) return false
    bytes += artifact.content.length
    files.push(artifact)
    return true
  }

  for (const artifact of patternArtifacts(patterns)) {
    if (!push(artifact)) return files
  }
  for (const artifact of collectIrArtifacts(reportId, irs)) {
    if (!push(artifact)) return files
  }
  for (const res of results) {
    for (const artifact of res.artifacts) {
      if (!push({ path: artifact.path, content: artifact.content })) return files
    }
  }
  return files
}

/* ---------------------------------------------------------------- analysis */

async function runAnalysis(def: AgentDef): Promise<void> {
  const started = Date.now()
  const state = getState()
  const source = getSource()
  const model = agentModel(def.id)

  updateAgent(def.id, {
    state: 'working',
    task: 'Syncing target repository',
    detail: `${source.label} · ${model.provider}/${model.model}`,
  })
  log({ agentId: def.id, kind: 'system', level: 'info', text: `sync ${TARGET_REPO} via ${source.mode}` })

  let all: Awaited<ReturnType<typeof source.listCodeFiles>>
  try {
    all = await source.listCodeFiles()
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    updateAgent(def.id, { state: 'blocked', task: 'Repository unreachable', detail: msg.slice(0, 240) })
    log({ agentId: def.id, kind: 'error', level: 'error', text: `source unavailable, retrying next shift: ${msg.slice(0, 180)}` })
    return
  }
  state.coverage.totalFiles = all.length
  state.coverage.source = source.mode
  state.coverage.lastSyncAt = Date.now()

  const allowed = ROLE_EXTS[def.id] || []
  const analyzed = new Set(state.coverage.analyzed)
  const scoped = all.filter((f) => (allowed.length ? allowed.includes(f.ext) : true))
  // When the target ships an obfuscated corpus, analysis stays on it. Otherwise
  // a 757-file repo would spend shifts on the tool's own 2-line JS stubs.
  const corpus = scoped.filter((f) => /corpus_min\//i.test(f.path))
  const pool = corpus.length ? corpus : scoped
  const pending = pool.filter((f) => !analyzed.has(f.path))
  const lastScanned = state.coverage.lastScanned || {}
  const batch = (
    pending.length
      ? pending
      : [...pool].sort((a, b) => (lastScanned[a.path] || 0) - (lastScanned[b.path] || 0))
  ).slice(0, CONFIG.batchFiles)

  if (!batch.length) {
    updateAgent(def.id, { state: 'idle', task: 'No scannable files in scope', detail: source.label })
    log({ agentId: def.id, kind: 'error', level: 'warn', text: 'No scannable code files found in target repo' })
    return
  }

  updateAgent(def.id, {
    state: 'working',
    task: `Scanning ${batch.length} file${batch.length > 1 ? 's' : ''} + deobf`,
    detail: batch.map((b) => b.path).join(', ').slice(0, 300),
  })

  const scans: ScanResult[] = []
  const deobfs: DeobfResult[] = []
  const irs: IrReport[] = []
  const patterns: PatternRecord[] = []

  for (const file of batch) {
    try {
      const content = await source.readFile(file.path)
      const scan = analyzeFile(file.path, content, def.id)
      scans.push(scan)
      state.findings.unshift(...scan.findings)
      if (!analyzed.has(file.path)) state.coverage.analyzed.push(file.path)
      analyzed.add(file.path)
      state.coverage.lastScanned[file.path] = Date.now()
      state.stats.scans += 1
      updateAgent(def.id, { findings: (state.agents[def.id]?.findings || 0) + scan.findings.length })

      if (/\.(lua|luau|py|js|mjs)$/i.test(file.path)) {
        const deobf = deobfuscate(file.path, content, {
          strategies: flagsForEnabled(state.research.enabled),
        })
        if (deobf.recovered.length || deobf.payloads.length) deobfs.push(deobf)
        if (/\.(lua|luau)$/i.test(file.path)) {
          const ir = analyzeStructure(file.path, content, deobf)
          irs.push(ir)
          patterns.push(extractPattern(file.path, content, deobf, ir))
        }
      }
    } catch (err) {
      log({
        agentId: def.id,
        kind: 'error',
        level: 'error',
        text: `read failed ${file.path}: ${err instanceof Error ? err.message : String(err)}`,
      })
    }
  }

  if (irs.length) {
    const irSummary = summariseIr(irs)
    // Peak observed, not last batch: a batch of clean files must not make the
    // dashboard look like the VM work disappeared.
    const prev = state.ir
    state.ir = {
      files: Math.max(prev.files, irSummary.files),
      vmFiles: Math.max(prev.vmFiles, irSummary.vmFiles),
      opcodeTables: Math.max(prev.opcodeTables, irSummary.opcodeTables),
      handlers: Math.max(prev.handlers, irSummary.handlers),
      verified: Math.max(prev.verified, irSummary.verified),
      avgFeasibility: Math.max(prev.avgFeasibility, irSummary.avgFeasibility),
      families: [...new Set([...(prev.families || []), ...irSummary.families])].slice(0, 12),
      updatedAt: Date.now(),
    }
  }

  if (patterns.length) {
    const merged = new Map((state.patterns?.families || []).map((f) => [f.family, { ...f }]))
    const rank: Record<string, number> = { none: 0, strings: 1, structural: 2, candidate: 3 }
    for (const pattern of patterns) {
      const current = merged.get(pattern.family) || {
        family: pattern.family,
        samples: 0,
        recovered: 0,
        best: 'none',
        score: 0,
        methods: [],
      }
      current.samples += 1
      if (pattern.strings.total > 0) current.recovered += 1
      if (rank[pattern.recovery.level] > rank[current.best]) current.best = pattern.recovery.level
      current.score = Math.max(current.score, pattern.recovery.score)
      current.methods = [...new Set([...current.methods, ...Object.keys(pattern.strings.methods)])].slice(0, 8)
      merged.set(pattern.family, current)
    }
    state.patterns = {
      total: (state.patterns?.total || 0) + patterns.length,
      families: [...merged.values()].sort((a, b) => b.score - a.score).slice(0, 24),
      updatedAt: Date.now(),
    }
  }

  if (state.findings.length > 600) state.findings.length = 600

  const totalFindings = scans.reduce((n, s) => n + s.findings.length, 0)
  const decodedTotal = deobfs.reduce((n, d) => n + d.recovered.length, 0)
  const payloadTotal = deobfs.reduce((n, d) => n + d.payloads.length, 0)
  const peak = scans.reduce((m, s) => Math.max(m, s.score), 0)

  log({
    agentId: def.id,
    kind: 'scan',
    level: totalFindings ? 'warn' : 'good',
    text: `scanned ${scans.length} files · ${totalFindings} signals · ${decodedTotal} strings recovered · ${payloadTotal} payloads · peak ${peak}/100`,
  })

  const scanDigest = scans
    .slice(0, 6)
    .map((s) => digest(s, 4))
    .join('\n\n')
    .slice(0, 4200)

  const recoveredDigest = deobfs
    .flatMap((d) => d.recovered.map((r) => `${d.file}:${r.line} [${r.method}] ${r.decoded.slice(0, 120)}`))
    .slice(0, 24)
    .join('\n')
    .slice(0, 2600)

  const system = `You are ${def.codename}, the ${def.role} at ANTICOMPANY — the deobfuscation division of ANTILUA.
You report to the boss, ANTILUA. You write terse, technical intel. No filler, no hype, no invented facts.
Rules:
- Ground every claim in the scan or recovered-string data given to you.
- If a file shows recovered plaintext (URLs, keys, service names), call it out — that is the payoff.
- Markdown only. Max 300 words.`

  const user = `TARGET REPO: ${TARGET_REPO} (branch ${CONFIG.github.branch})
AGENT SKILL: ${def.skill}
DUTIES: ${def.duties.join('; ')}
FILES: ${batch.map((b) => b.path).join(', ')}

SCAN RESULTS:
${scanDigest}

RECOVERED STRINGS (${decodedTotal}):
${recoveredDigest || 'none in this batch'}

VM ANALYSIS:
${irs.length ? summariseIr(irs).vmFiles + '/' + irs.length + ' files show VM structure; ' + summariseIr(irs).opcodeTables + ' opcode table(s); ' + summariseIr(irs).handlers + ' handlers mapped; avg feasibility ' + summariseIr(irs).avgFeasibility + '%' : 'no lua files in batch'}

Write exactly:
## Assessment
3-4 sentences: what this batch is, how protected, and the single most valuable recovered artifact.
## Next actions
3-5 concrete bullets for the next shift, naming files.`

  let body = ''
  let engine: Report['engine'] = 'fallback'
  let tokens = 0

  try {
    const res = await chat(system, user, { providerId: model.provider, model: model.model })
    body = res.text
    tokens = res.tokens
    engine = 'llm'
    state.stats.llmOk += 1
    state.llm = { status: 'ok', model: `${res.provider}/${res.model}`, lastError: null, lastAt: Date.now() }
    state.stats.tokens += tokens
    updateAgent(def.id, { tokens: (state.agents[def.id]?.tokens || 0) + tokens })
    log({ agentId: def.id, kind: 'llm', level: 'info', text: `intel drafted by ${res.provider}/${res.model} · ${tokens} tok` })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    state.stats.llmFail += 1
    state.llm = { status: 'error', model: `${model.provider}/${model.model}`, lastError: msg.slice(0, 200), lastAt: Date.now() }
    log({ agentId: def.id, kind: 'error', level: 'error', text: `LLM offline, deterministic report: ${msg.slice(0, 120)}` })
    body = fallbackBody(def, scans, deobfs, irs)
  }

  const reportAt = Date.now()
  const reportId = `intel-${new Date(reportAt).toISOString().slice(0, 10).replace(/-/g, '')}-${reportAt.toString(36).slice(-5)}`
  const artifacts = collectArtifacts(deobfs, reportId, irs, patterns)
  const report = buildReport(
    def,
    scans,
    deobfs,
    irs,
    patterns,
    body,
    engine,
    tokens,
    model,
    reportId,
    artifacts.map((a) => a.path),
  )
  saveReport(report)
  if (artifacts.length) saveArtifacts(report.id, artifacts)

  addWorklog({
    agentId: def.id,
    kind: 'scan',
    title: `${def.codename} · ${scans.length} files · ${decodedTotal} strings recovered`,
    summary: `${totalFindings} signals, ${decodedTotal} decoded strings, ${payloadTotal} payloads. Peak ${peak}/100. Artifacts: ${artifacts.length}.`,
    files: scans.map((s) => s.file).slice(0, 8),
    findings: totalFindings,
    decoded: decodedTotal,
    payloads: payloadTotal,
    artifacts: artifacts.map((a) => a.path).slice(0, 8),
    tokens,
    model: `${model.provider}/${model.model}`,
    durationMs: Date.now() - started,
    reportId: report.id,
  })

  updateAgent(def.id, {
    state: 'idle',
    task: `Report filed · ${report.id}`,
    detail: report.summary,
    cycles: (state.agents[def.id]?.cycles || 0) + 1,
    lastActionAt: Date.now(),
  })
  log({ agentId: def.id, kind: 'report', level: 'good', text: `filed ${report.title}` })
}

function fallbackBody(def: AgentDef, scans: ScanResult[], deobfs: DeobfResult[], irs: IrReport[] = []): string {
  const top = [...scans].sort((a, b) => b.score - a.score)[0]
  const kinds = new Map<string, number>()
  for (const s of scans) for (const f of s.findings) kinds.set(f.kind, (kinds.get(f.kind) || 0) + 1)
  const ranked = [...kinds.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4)
  const best = deobfs.flatMap((d) => d.recovered)[0]
  const vm = summariseIr(irs)
  const vmLine = vm.vmFiles
    ? `VM structure in ${vm.vmFiles}/${vm.files} files: ${vm.opcodeTables} opcode table(s), ${vm.handlers} handlers mapped, feasibility ${vm.avgFeasibility}%.`
    : 'No VM dispatch pattern detected in this batch.'
  return `## Assessment
Batch of ${scans.length} files processed by ${def.codename}. Highest protection score is ${top?.score ?? 0}/100 (${verdict(top?.score ?? 0)}) on \`${top?.file ?? 'n/a'}\`. ${best ? `Recovered plaintext sample: \`${best.decoded.slice(0, 90)}\`.` : 'No plaintext recovered in this batch.'} ${vmLine}

## Next actions
${ranked.slice(0, 3).map(([k]) => `- Expand the ${k} cluster: dump the surrounding table and diff it against the corpus.`).join('\n') || '- Extend coverage to the next batch of files.'}
- Review the recovered artifacts under \`recovered/\` and the VM plan under \`ir/\`.
- Re-run the scan after any patch to confirm the score dropped.`
}

function buildReport(
  def: AgentDef,
  scans: ScanResult[],
  deobfs: DeobfResult[],
  irs: IrReport[],
  patterns: PatternRecord[],
  body: string,
  engine: Report['engine'],
  tokens: number,
  model: { provider: string; model: string },
  id: string,
  artifactPaths: string[],
): Report {
  const at = Date.now()
  const totalFindings = scans.reduce((n, s) => n + s.findings.length, 0)
  const decodedTotal = deobfs.reduce((n, d) => n + d.recovered.length, 0)
  const payloadTotal = deobfs.reduce((n, d) => n + d.payloads.length, 0)
  const peak = scans.reduce((m, s) => Math.max(m, s.score), 0)

  const rows = scans
    .slice()
    .sort((a, b) => b.score - a.score)
    .map((s) => `| \`${s.file}\` | ${s.lines} | ${s.score} | ${verdict(s.score)} | ${s.findings.length} |`)
    .join('\n')

  const signals = scans
    .flatMap((s) => s.findings.map((f) => ({ ...f, file: s.file })))
    .sort((a, b) => b.at - a.at)
    .slice(0, 12)
    .map((f) => `| ${severityLabel(f.severity)} | ${f.kind} | \`${f.file}:${f.line}\` | ${f.note} |`)
    .join('\n')

  const recoveredRows = deobfs
    .flatMap((d) => d.recovered.map((r) => ({ ...r, file: d.file })))
    .slice(0, 24)
    .map((r) => `| ${r.method} | \`${r.file}:${r.line}\` | ${r.bytes} | \`${r.decoded.replace(/\|/g, '\\|').slice(0, 120)}\` |`)
    .join('\n')

  const artifacts = artifactPaths
  const vm = summariseIr(irs)
  const irRows = irs
    .slice()
    .sort((a, b) => b.vm.confidence - a.vm.confidence)
    .slice(0, 10)
    .map(
      (r) =>
        `| \`${r.file}\` | ${r.vm.family} | ${r.vm.confidence} | ${
          r.vm.opcodeTable ? `${r.vm.opcodeTable.entries} (${r.vm.opcodeTable.min}..${r.vm.opcodeTable.max})` : '—'
        } | ${r.vm.handlers.length} | ${r.vm.handlerCoverage}% | ${r.vm.feasibility}% | ${r.verify.score}/100 |`,
    )
    .join('\n')

  const title = `${def.codename} · ${scans.length} files · ${decodedTotal} strings · peak ${peak}/100`
  const markdown = `# INTEL REPORT — ${def.codename}

> **ANTICOMPANY** · deobfuscation division of ANTILUA
> Target: \`${TARGET_REPO}\` @ \`${CONFIG.github.branch}\`
> Agent: **${def.codename}** (${def.role}) · Skill: \`${def.skill}\`
> Model: \`${model.provider}/${model.model}\`
> Time: ${fmtTime(at)} · Engine: \`${engine}\` · Tokens: ${tokens}

## Scope

| File | Lines | Score | Verdict | Signals |
| --- | ---: | ---: | --- | ---: |
${rows}

Peak score: **${peak}/100** · Signals: **${totalFindings}** · Strings recovered: **${decodedTotal}** · Payloads: **${payloadTotal}**

## Signals

| Sev | Kind | Location | Analyst note |
| --- | --- | --- | --- |
${signals || '| — | — | — | No signals above threshold in this batch. |'}

## Recovered strings

| Method | Location | Bytes | Plaintext |
| --- | --- | ---: | --- |
${recoveredRows || '| — | — | — | No plaintext recovered in this batch. |'}

## VM / IR analysis

Posture: **${vm.vmFiles}/${vm.files} files show VM structure** · opcode tables **${vm.opcodeTables}** · handlers mapped **${vm.handlers}** · avg feasibility **${vm.avgFeasibility}%** · rebuild verified **${vm.verified}/${vm.files}**${vm.families.length ? ` · families: ${vm.families.join(', ')}` : ''}.

| File | Family | Conf. | Opcode table | Handlers | Coverage | Feasibility | Verify |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: |
${irRows || '| — | — | — | — | — | — | — | — |'}

Rebuilt output is checked with a block-balance verifier (server/ir.ts, verifyLua): a
score below 100 means the reconstruction still has unresolved structure, and it is
reported as such instead of being called recovered source.

## Patterns for the engine

| File | Family | Level | Score | Engine hint |
| --- | --- | --- | ---: | --- |
${
  patterns
    .slice()
    .sort((a, b) => b.recovery.score - a.recovery.score)
    .slice(0, 8)
    .map((p) => `| \`${p.file}\` | ${p.family} | ${p.recovery.level} | ${p.recovery.score} | ${p.engineHint.replace(/\|/g, '\\|')} |`)
    .join('\n') || '| — | — | — | — | No patterns in this batch. |'
}

Machine-readable records: \`patterns/<family>/*.json\` in this commit.

## Artifacts

${artifacts.length ? artifacts.map((a) => `- \`${a}\``).join('\n') : '- none this batch'}

${body.trim()}

---
*ANTICOMPANY · Level −3 · generated automatically. Do not edit by hand.*
`

  return {
    id,
    title,
    agentId: def.id,
    at,
    summary: `${scans.length} files · ${decodedTotal} strings · peak ${peak}/100 · ${totalFindings} signals`,
    markdown,
    files: scans.map((s) => s.file),
    findings: totalFindings,
    engine,
    decoded: decodedTotal,
    artifacts,
    published: false,
  }
}

function saveReport(report: Report) {
  const state = getState()
  state.reports.unshift(report)
  if (state.reports.length > 120) state.reports.length = 120
  try {
    const dir = path.join(CONFIG.dataDir, 'reports')
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, `${report.id}.md`), report.markdown)
  } catch (err) {
    console.error('[runtime] could not write report file', err)
  }
  persist()
}

/* --------------------------------------------------------------- synthesis */

async function runSynthesis(def: AgentDef): Promise<void> {
  const started = Date.now()
  const state = getState()
  const model = agentModel(def.id)
  const findings = state.findings.slice(0, 40)
  const analyzed = state.coverage.analyzed.length
  const total = state.coverage.totalFiles
  const coverage = total ? Math.round((analyzed / total) * 100) : 0
  const decoded = state.reports.reduce((n, r) => n + (r.decoded || 0), 0)

  updateAgent(def.id, {
    state: 'working',
    task: 'Correlating findings across shifts',
    detail: `${findings.length} signals · ${coverage}% coverage · ${decoded} strings`,
  })

  const byKind = new Map<string, Finding[]>()
  for (const f of findings) {
    const arr = byKind.get(f.kind) || []
    arr.push(f)
    byKind.set(f.kind, arr)
  }
  const clusterText = [...byKind.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 8)
    .map(([kind, list]) => `${kind}: ${list.length} hits, e.g. ${list[0].file}:${list[0].line} [${list[0].severity}] ${list[0].evidence.slice(0, 90)}`)
    .join('\n')

  const system = `You are ${def.codename}, the ${def.role} at ANTICOMPANY, reporting to ANTILUA.
You correlate raw findings into one shift brief. Terse, technical, no filler. Markdown only, max 300 words.
Never invent file names or numbers.`

  const user = `TARGET: ${TARGET_REPO}
COVERAGE: ${analyzed}/${total} files (${coverage}%)
STRINGS RECOVERED SO FAR: ${decoded}
RECENT SIGNALS (${findings.length}):
${clusterText || 'none yet'}

Write exactly:
## Shift summary
3 sentences on where the crew stands.
## Priority queue
3-4 bullets, highest leverage first, each naming a file or cluster.`

  let body = ''
  let engine: Report['engine'] = 'fallback'
  let tokens = 0
  try {
    const res = await chat(system, user, { providerId: model.provider, model: model.model })
    body = res.text
    tokens = res.tokens
    engine = 'llm'
    state.stats.llmOk += 1
    state.stats.tokens += tokens
    state.llm = { status: 'ok', model: `${res.provider}/${res.model}`, lastError: null, lastAt: Date.now() }
    updateAgent(def.id, { tokens: (state.agents[def.id]?.tokens || 0) + tokens })
    log({ agentId: def.id, kind: 'llm', level: 'info', text: `shift brief drafted · ${tokens} tok` })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    state.stats.llmFail += 1
    state.llm = { status: 'error', model: `${model.provider}/${model.model}`, lastError: msg.slice(0, 200), lastAt: Date.now() }
    log({ agentId: def.id, kind: 'error', level: 'error', text: `LLM offline, brief degraded: ${msg.slice(0, 110)}` })
    body = `## Shift summary
Coverage is ${coverage}% (${analyzed}/${total} files). ${findings.length} signals are on the board, clustered mostly around ${[...byKind.keys()].slice(0, 3).join(', ') || 'nothing yet'}. ${decoded} strings have been recovered so far.

## Priority queue
- Continue coverage on the unanalysed files.
- Re-check the highest severity cluster and confirm whether it is a real loader.
- Publish the pending intel reports.`
  }

  const report: Report = {
    id: `brief-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Date.now().toString(36).slice(-5)}`,
    title: `${def.codename} · shift brief · ${coverage}% coverage`,
    agentId: def.id,
    at: Date.now(),
    summary: `${analyzed}/${total} files · ${findings.length} signals · ${decoded} strings`,
    markdown: `# SHIFT BRIEF — ${def.codename}

> **ANTICOMPANY** · ${fmtTime(Date.now())} · engine \`${engine}\` · model \`${model.provider}/${model.model}\` · tokens ${tokens}
> Target \`${TARGET_REPO}\` · coverage ${analyzed}/${total} (${coverage}%) · strings recovered ${decoded}

${body.trim()}

---
*Level −3 intel. Auto-generated for ANTILUA.*
`,
    files: [],
    findings: findings.length,
    engine,
    decoded: 0,
    artifacts: [],
    published: false,
  }

  saveReport(report)
  addWorklog({
    agentId: def.id,
    kind: 'brief',
    title: report.title,
    summary: `${findings.length} signals correlated · coverage ${coverage}% · ${decoded} strings total`,
    files: [],
    findings: findings.length,
    decoded,
    payloads: 0,
    artifacts: [],
    tokens,
    model: `${model.provider}/${model.model}`,
    durationMs: Date.now() - started,
    reportId: report.id,
  })
  updateAgent(def.id, {
    state: 'idle',
    task: `Brief filed · ${report.id}`,
    detail: report.summary,
    cycles: (state.agents[def.id]?.cycles || 0) + 1,
    lastActionAt: Date.now(),
  })
  log({ agentId: def.id, kind: 'report', level: 'good', text: `filed ${report.title}` })
}

/* ----------------------------------------------------------------- research */

function researchFallbackBody(
  baseline: ReturnType<typeof benchmark>,
  trials: StrategyTrial[],
  accuracy: number,
  worst: Array<{ family: string; recall: number }>,
): string {
  const zero = baseline.families.filter((f) => f.strings === 0).map((f) => f.family)
  return `## Findings
Benchmark covered ${baseline.files} samples across ${baseline.families.length} families, recovering ${baseline.totalStrings} strings. ${zero.length ? `${zero.length} families still return zero: ${zero.join(', ')}.` : 'Every family yielded at least one string.'} Classifier leave-one-out accuracy is ${accuracy}%${worst.length ? `, weakest on ${worst.map((w) => `${w.family} (${w.recall}%)`).join(', ')}` : ''}.

## Hypothesis
${zero.length ? `The zero families store strings as VM constants rather than literals, so the current decoder never sees them. The next lever is opcode-table extraction, not another XOR sweep.` : 'Remaining gaps are per-file, not per-family.'}

## Next experiment
${trials.filter((t) => t.verdict === 'flat').map((t) => `- ${t.strategy}: no gain (${t.extra}) — close this line of inquiry.`).join('\n') || '- Keep the current decoder set.'}
- Add an opcode-table extractor for ${zero[0] || 'the weakest family'} and measure recovered strings before/after.
- Re-run this benchmark after every engine change; accuracy and recovery must both move.`
}

async function runResearch(def: AgentDef): Promise<void> {
  const started = Date.now()
  const state = getState()
  const model = agentModel(def.id)
  const corpus = resolveCorpus()

  if (!corpus) {
    updateAgent(def.id, {
      state: 'blocked',
      task: 'Corpus unreachable',
      detail: `No local corpus and source is "${getSource().mode}" — set CORPUS_PATH, or point TARGET_REPO at the repo that holds _recovery/corpus_min`,
      cycles: (state.agents[def.id]?.cycles || 0) + 1,
      lastActionAt: Date.now(),
    })
    log({ agentId: def.id, kind: 'error', level: 'warn', text: 'research skipped: no corpus (local or remote)' })
    return
  }

  state.research.corpus = corpus.label
  updateAgent(def.id, {
    state: 'working',
    task: corpus.kind === 'remote' ? 'Fetching corpus from repo' : 'Benchmarking corpus',
    detail: corpus.label,
  })
  log({ agentId: def.id, kind: 'system', level: 'info', text: `lab run · corpus ${corpus.label}` })

  const samples = await collectSamples(2, 36)
  if (!samples.length) {
    updateAgent(def.id, {
      state: 'idle',
      task: 'No usable samples',
      detail: `${corpus.label} · no .lua/.luau under the size cap`,
    })
    log({ agentId: def.id, kind: 'error', level: 'warn', text: `research: no samples from ${corpus.label}` })
    return
  }

  const flags = flagsForEnabled(state.research.enabled)
  const baseline = benchmark(samples, flags)
  updateAgent(def.id, { task: `Testing ${3} strategies`, detail: `${samples.length} samples` })
  const trials = trialStrategies(samples, baseline)
  updateAgent(def.id, { task: 'Training family classifier', detail: 'leave-one-out nearest centroid' })
  const { result: classifier, model: trained } = classify(samples)

  const adopted = trials.find(
    (t) =>
      t.verdict === 'gain' &&
      t.extra >= 3 &&
      t.filesImproved >= 2 &&
      !state.research.enabled.includes(t.strategy),
  )
  if (adopted) {
    state.research.enabled.push(adopted.strategy)
    log({
      agentId: def.id,
      kind: 'system',
      level: 'good',
      text: `adopted strategy "${adopted.strategy}" (+${adopted.extra} strings on ${adopted.filesImproved} families)`,
    })
  }

  const zeroFamilies = baseline.families.filter((f) => f.strings === 0)
  const worst = classifier.perFamily.slice(0, 3).map((f) => ({ family: f.family, recall: f.recall }))

  const system = `You are ${def.codename}, the ${def.role} at ANTICOMPANY, reporting to ANTILUA.
You run experiments on a Lua deobfuscation engine. Be terse and scientific: numbers, not adjectives.
Markdown only, max 300 words. Never invent measurements that are not in the data.`

  const user = `CORPUS: ${samples.length} samples / ${baseline.families.length} families
BENCHMARK: ${baseline.totalStrings} strings recovered in ${baseline.ms}ms
PER FAMILY:
${baseline.families.map((f) => `- ${f.family}: ${f.strings} strings across ${f.files} files${f.zeroFiles ? ` (${f.zeroFiles} zero)` : ''}`).join('\n')}
STRATEGY TRIALS:
${trials.map((t) => `- ${t.strategy}: extra=${t.extra}, families improved=${t.filesImproved}, verdict=${t.verdict}`).join('\n')}
CLASSIFIER: leave-one-out accuracy ${classifier.accuracy}% on ${classifier.samples} samples
WEAKEST FAMILIES: ${worst.map((w) => `${w.family} ${w.recall}%`).join(', ') || 'n/a'}
TOP FEATURES: ${classifier.topFeatures.map((f) => `${f.name} (${f.score})`).join(', ')}
ENABLED STRATEGIES: ${state.research.enabled.join(', ') || 'none'}

Write exactly:
## Findings
## Hypothesis
## Next experiment
Each 2-4 bullets/sentences. Propose ONE concrete engine change that could raise recovered strings.`

  let body = ''
  let engine: Report['engine'] = 'fallback'
  let tokens = 0
  try {
    const res = await chat(system, user, { providerId: model.provider, model: model.model })
    body = res.text
    tokens = res.tokens
    engine = 'llm'
    state.stats.llmOk += 1
    state.stats.tokens += tokens
    state.llm = { status: 'ok', model: `${res.provider}/${res.model}`, lastError: null, lastAt: Date.now() }
    updateAgent(def.id, { tokens: (state.agents[def.id]?.tokens || 0) + tokens })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    state.stats.llmFail += 1
    state.llm = { status: 'error', model: `${model.provider}/${model.model}`, lastError: msg.slice(0, 200), lastAt: Date.now() }
    log({ agentId: def.id, kind: 'error', level: 'error', text: `LLM offline, research note degraded: ${msg.slice(0, 110)}` })
    body = researchFallbackBody(baseline, trials, classifier.accuracy, worst)
  }

  const at = Date.now()
  const id = `research-${new Date(at).toISOString().slice(0, 10).replace(/-/g, '')}-${at.toString(36).slice(-5)}`
  const previous = state.research.lastClassifier
  const delta = previous ? Math.round((classifier.accuracy - previous.accuracy) * 10) / 10 : null

  const familyRows = baseline.families
    .map((f) => `| ${f.family} | ${f.files} | ${f.strings} | ${f.zeroFiles} |`)
    .join('\n')
  const trialRows = trials
    .map((t) => `| ${t.strategy} | ${t.extra >= 0 ? '+' : ''}${t.extra} | ${t.filesImproved} | ${t.verdict} |`)
    .join('\n')
  const coverageRows = baseline.recovery.families
    .map(
      (f) =>
        `| ${f.family} | ${f.files} | ${f.coverage === null ? 'n/a' : `${f.coverage}%`} | ${f.rebuilt} |`,
    )
    .join('\n')
  const classRows = classifier.perFamily
    .map((f) => `| ${f.family} | ${f.support} | ${f.precision}% | ${f.recall}% |`)
    .join('\n')

  const report: Report = {
    id,
    title: `${def.codename} · lab run · ${baseline.totalStrings} strings · acc ${classifier.accuracy}%`,
    agentId: def.id,
    at,
    summary: `${baseline.files} samples · ${baseline.totalStrings} strings · coverage ${baseline.recovery.overallCoverage ?? 0}% · classifier ${classifier.accuracy}%${delta !== null ? ` (${delta >= 0 ? '+' : ''}${delta}pp)` : ''}`,
    markdown: `# RESEARCH NOTE — ${def.codename}

> **ANTICOMPANY** · research division of ANTILUA
> Target corpus: \`${corpus.label}\`
> Model: \`${model.provider}/${model.model}\` · Engine: \`${engine}\` · Tokens: ${tokens}
> Time: ${fmtTime(at)} · Samples: ${baseline.files} · Runtime: ${baseline.ms}ms

## Corpus benchmark

| Family | Files | Strings recovered | Zero files |
| --- | ---: | ---: | ---: |
${familyRows}

**Total: ${baseline.totalStrings} strings** across ${baseline.families.length} families.

## Recovery coverage

| Family | Files | Literal coverage | Rebuilt |
| --- | ---: | ---: | ---: |
${coverageRows}

**Overall literal coverage: ${baseline.recovery.overallCoverage === null ? 'n/a' : `${baseline.recovery.overallCoverage}%`}** on ${baseline.recovery.filesMeasured} files with encoded literals · ${baseline.recovery.filesRebuilt} rebuilt · ${baseline.recovery.assembled} identifiers assembled from fragments.

> 1:1 against the original source is **not** claimed: the corpus only ships the
> obfuscated file, so there is no ground truth to diff. Coverage above is
> decoded-literal / encoded-literal, which is measurable and falsifiable.

## Strategy trials

| Strategy | Extra strings | Families improved | Verdict |
| --- | ---: | ---: | --- |
${trialRows}

${adopted ? `**Adopted:** ${adopted.strategy} is now enabled for all scans.` : '**No strategy adopted this run** — no candidate cleared the +3 strings / 2 families bar.'}

## Family classifier

Leave-one-out accuracy: **${classifier.accuracy}%** on ${classifier.samples} samples${delta !== null ? ` (${delta >= 0 ? '+' : ''}${delta}pp vs previous run)` : ''}.

| Family | Support | Precision | Recall |
| --- | ---: | ---: | ---: |
${classRows}

Top discriminative features: ${classifier.topFeatures.map((f) => `\`${f.name}\` (${f.score})`).join(', ')}.

${body.trim()}

## Enabled strategies

${state.research.enabled.length ? state.research.enabled.map((s) => `- ${s}`).join('\n') : '- none (baseline engine only)'}

---
*ANTICOMPANY lab · engine v${'2.0.1'} · auto-generated. Numbers are reproducible with \`npm run bench\`.*
`,
    files: samples.map((s) => s.file).slice(0, 12),
    findings: 0,
    engine,
    category: 'research',
    decoded: baseline.totalStrings,
    artifacts: [],
    published: false,
  }

  saveReport(report)

  state.research = {
    enabled: state.research.enabled,
    corpus: corpus.label,
    lastBenchmark: baseline,
    lastClassifier: classifier,
    lastRecovery: baseline.recovery,
    proposal: state.research.proposal,
    trials,
    model: trained,
    notes: [
      `${new Date(at).toISOString().slice(0, 16).replace('T', ' ')} · ${baseline.totalStrings} strings · acc ${classifier.accuracy}%${adopted ? ` · adopted ${adopted.strategy}` : ''}`,
      ...state.research.notes,
    ].slice(0, 8),
  }

  await maybeProposeEngine(def, samples, state)

  addWorklog({
    agentId: def.id,
    kind: 'research',
    title: report.title,
    summary: report.summary,
    files: samples.map((s) => s.file).slice(0, 8),
    findings: 0,
    decoded: baseline.totalStrings,
    payloads: 0,
    artifacts: [],
    tokens,
    model: `${model.provider}/${model.model}`,
    durationMs: Date.now() - started,
    reportId: report.id,
  })

  updateAgent(def.id, {
    state: 'idle',
    task: `Research note filed · ${report.id}`,
    detail: report.summary,
    cycles: (state.agents[def.id]?.cycles || 0) + 1,
    lastActionAt: Date.now(),
  })
  log({
    agentId: def.id,
    kind: 'report',
    level: 'good',
    text: `lab: ${baseline.totalStrings} strings · classifier ${classifier.accuracy}%${adopted ? ` · adopted ${adopted.strategy}` : ''}`,
  })
}

/* ---------------------------------------------------------- engine proposal */

let lastProposalAt = 0

/**
 * ECHO turns a proven decoder set into a patch for the target engine repo, but
 * only after the generated package passes its own unit tests and a corpus
 * benchmark in a throwaway sandbox. A failed gate is recorded, not shipped.
 */
async function maybeProposeEngine(
  def: AgentDef,
  samples: Sample[],
  state: ReturnType<typeof getState>,
): Promise<void> {
  const enabled = state.research.enabled
  const signature = enabled.slice().sort().join('|') || 'baseline'
  const current = state.research.proposal
  const files = await engineFiles()
  const contentHash = engineHash(files)

  // Nothing to propose when the repo already holds every generated file: this is
  // what keeps a merged proposal from turning into an empty PR.
  const onMain = (await Promise.all(files.map((f) => fileMatches(f.path, f.content)))).every(Boolean)
  if (onMain) {
    if (!current || current.contentHash !== contentHash || current.status !== 'published') {
      state.research.proposal = {
        id: current?.id || `engine-${Date.now().toString(36)}`,
        at: current?.at || Date.now(),
        signature,
        status: 'published',
        branch: current?.branch || '',
        title: 'engine: patch already on main',
        body: '',
        metrics: current?.metrics || { samples: 0, literals: 0, identifiers: 0, tests: 0, ms: 0 },
        contentHash,
        reason: 'already on main — no diff',
        attempts: 0,
      }
      log({
        agentId: def.id,
        kind: 'system',
        level: 'good',
        text: 'engine patch already on main · no PR needed',
      })
      persist(true)
    }
    return
  }

  if (current && current.status === 'verified') return
  if (current && current.status === 'published' && current.contentHash === contentHash) return
  if (
    current &&
    current.status === 'rejected' &&
    current.signature === signature &&
    !/rate limit/i.test(current.reason || '')
  ) {
    return
  }
  if (Date.now() - lastProposalAt < 5 * 60_000) return

  lastProposalAt = Date.now()
  updateAgent(def.id, { task: 'Verifying engine proposal', detail: 'unit tests + corpus bench in a sandbox' })
  log({
    agentId: def.id,
    kind: 'system',
    level: 'info',
    text: 'engine proposal: running generated tests + corpus bench',
  })

  const verdict = await verifyProposal(files, samples)
  if (!verdict.ok) {
    state.research.proposal = {
      id: `engine-${Date.now().toString(36)}`,
      at: Date.now(),
      signature,
      status: 'rejected',
      branch: '',
      title: 'engine proposal rejected',
      body: '',
      metrics: verdict.metrics,
      reason: verdict.reason,
      attempts: 0,
    }
    log({ agentId: def.id, kind: 'error', level: 'warn', text: `engine proposal rejected: ${verdict.reason}` })
    persist()
    return
  }

  const proposal = buildProposal(verdict.metrics, enabled, verdict.reason, {
    branch: current?.status === 'published' ? current.branch : undefined,
    contentHash,
    hasCli: files.some((f) => f.path === 'cli.py'),
  })
  state.research.proposal = proposal
  log({
    agentId: def.id,
    kind: 'system',
    level: 'good',
    text: `engine proposal verified · ${verdict.reason} · queued for GHOST`,
  })
  persist(true)
}

/** GHOST opens the PR. Additive branch, never a direct push to main. */
async function publishEngineProposal(def: AgentDef): Promise<boolean> {
  const state = getState()
  const proposal = state.research.proposal
  if (!proposal || proposal.status !== 'verified') return false
  if (!proposal.qa?.approved) return false

  updateAgent(def.id, { state: 'publishing', task: 'Opening engine PR', detail: proposal.branch })
  const files = await engineFiles()
  const onMain = (await Promise.all(files.map((f) => fileMatches(f.path, f.content)))).every(Boolean)
  if (onMain) {
    proposal.status = 'published'
    proposal.reason = 'already on main — no diff'
    log({ agentId: def.id, kind: 'system', level: 'good', text: 'engine patch already on main · PR skipped' })
    persist(true)
    return false
  }
  const result = await openPullRequest({
    branch: proposal.branch,
    files,
    title: proposal.title,
    body: proposal.body,
  })

  if (result.ok) {
    proposal.status = 'published'
    proposal.prUrl = result.url
    proposal.prNumber = result.number
    if (result.branch) proposal.branch = result.branch
    log({
      agentId: def.id,
      kind: 'system',
      level: 'good',
      text: `engine PR opened · #${result.number} · ${proposal.metrics.identifiers} identifiers verified`,
    })
    addWorklog({
      agentId: def.id,
      kind: 'engine',
      title: `ENGINE PR #${result.number} · ${proposal.title}`,
      summary: `${proposal.metrics.samples} samples · ${proposal.metrics.literals} literals · ${proposal.metrics.identifiers} identifiers · tests pass · ${result.url}`,
      files: files.map((f) => f.path),
      findings: 0,
      decoded: proposal.metrics.identifiers,
      payloads: 0,
      artifacts: [],
      tokens: 0,
      model: 'github:pr',
      durationMs: 0,
    })
    persist(true)
    return true
  }

  if (/rate limit|\b403\b/i.test(result.message)) {
    proposal.status = 'verified'
    log({ agentId: def.id, kind: 'system', level: 'warn', text: 'engine PR deferred · GitHub rate limit, retrying after reset' })
    persist()
    return false
  }

  proposal.attempts = (proposal.attempts || 0) + 1
  if (proposal.attempts >= 3) {
    proposal.status = 'rejected'
    proposal.reason = result.message
  }
  log({
    agentId: def.id,
    kind: 'error',
    level: 'warn',
    text: `engine PR failed (${proposal.attempts}/3): ${result.message.slice(0, 160)}`,
  })
  persist(true)
  return false
}

/* --------------------------------------------------------------------- lab */

async function runLab(def: AgentDef): Promise<void> {
  const state = getState()
  const recent = new Set(state.lab.entries.slice(0, 3).map((e) => e.experimentId))
  const experiment = EXPERIMENTS.find((e) => !recent.has(e.id)) || EXPERIMENTS[0]

  updateAgent(def.id, { state: 'working', task: `Experiment · ${experiment.title}`, detail: experiment.hypothesis })
  log({ agentId: def.id, kind: 'system', level: 'info', text: `lab: ${experiment.title}` })

  let result
  try {
    result = await experiment.run()
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    updateAgent(def.id, { state: 'blocked', task: 'Experiment failed', detail: msg.slice(0, 200) })
    log({ agentId: def.id, kind: 'error', level: 'error', text: `lab failed: ${msg.slice(0, 140)}` })
    return
  }

  const at = Date.now()
  const entry = {
    id: `lab-${at.toString(36)}`,
    at,
    experimentId: experiment.id,
    title: experiment.title,
    hypothesis: experiment.hypothesis,
    result,
    verdict: result.verdict,
  }

  state.lab = {
    entries: [entry, ...state.lab.entries].slice(0, 40),
    wins: state.lab.wins + (result.verdict === 'win' ? 1 : 0),
    updatedAt: at,
  }

  const report: Report = {
    id: `lab-${new Date(at).toISOString().slice(0, 10).replace(/-/g, '')}-${at.toString(36).slice(-5)}`,
    title: `FORGE · ${experiment.title} · ${result.verdict}`,
    agentId: def.id,
    at,
    summary: `${result.metric}: ${result.baseline} → ${result.result} (${result.delta >= 0 ? '+' : ''}${result.delta}) · ${result.verdict}`,
    markdown: notebookMarkdown(state.lab.entries.slice(0, 10)),
    files: [],
    findings: 0,
    engine: 'fallback',
    category: 'research',
    decoded: 0,
    artifacts: [],
    published: false,
  }
  saveReport(report)

  addWorklog({
    agentId: def.id,
    kind: 'research',
    title: `LAB ${result.verdict.toUpperCase()} · ${experiment.title}`,
    summary: report.summary,
    files: [],
    findings: 0,
    decoded: 0,
    payloads: 0,
    artifacts: [],
    tokens: 0,
    model: 'local:lab',
    durationMs: 0,
    reportId: report.id,
  })

  updateAgent(def.id, {
    state: 'idle',
    task: `Experiment ${result.verdict} · ${result.metric}`,
    detail: report.summary,
    cycles: (state.agents[def.id]?.cycles || 0) + 1,
    lastActionAt: at,
  })
  log({
    agentId: def.id,
    kind: 'system',
    level: result.verdict === 'win' ? 'good' : 'info',
    text: `lab ${result.verdict}: ${experiment.title} · ${result.metric} ${result.baseline}→${result.result}`,
  })
  persist(true)
}

/* ---------------------------------------------------------------------- QA */

async function runQa(def: AgentDef): Promise<void> {
  const state = getState()
  const proposal = state.research.proposal

  if (!proposal || proposal.status !== 'verified') {
    updateAgent(def.id, {
      state: 'idle',
      task: proposal ? `Nothing to review · ${proposal.status}` : 'No patch awaiting review',
      detail: 'Engine proposals land here before GHOST may publish',
      cycles: (state.agents[def.id]?.cycles || 0) + 1,
      lastActionAt: Date.now(),
    })
    return
  }

  updateAgent(def.id, { state: 'working', task: 'Reviewing engine patch', detail: proposal.branch })
  log({ agentId: def.id, kind: 'system', level: 'info', text: 'QA review: re-deriving diff, secrets, compile + tests' })

  const files = await engineFiles()
  const review = await reviewProposal(files, {
    identifiers: proposal.metrics.identifiers,
    samples: proposal.metrics.samples,
  })

  proposal.qa = review
  if (!review.approved) {
    proposal.status = 'rejected'
    proposal.reason = review.summary
    log({ agentId: def.id, kind: 'error', level: 'warn', text: `QA blocked patch · ${review.summary}` })
  } else {
    log({
      agentId: def.id,
      kind: 'system',
      level: 'good',
      text: `QA approved · +${review.added}/-${review.removed} · ${review.checks.length} checks`,
    })
  }

  addWorklog({
    agentId: def.id,
    kind: 'qa',
    title: `QA ${review.approved ? 'APPROVED' : 'BLOCKED'} · ${proposal.title}`,
    summary: `${review.summary} · ${review.checks.filter((c) => c.ok).length}/${review.checks.length} checks · ${review.checks
      .filter((c) => !c.ok)
      .map((c) => c.id)
      .join(', ') || 'all green'}`,
    files: files.map((f) => f.path),
    findings: review.checks.filter((c) => !c.ok).length,
    decoded: proposal.metrics.identifiers,
    payloads: 0,
    artifacts: [],
    tokens: 0,
    model: 'local:qa',
    durationMs: 0,
  })

  updateAgent(def.id, {
    state: 'idle',
    task: review.approved ? 'Patch approved for release' : 'Patch blocked',
    detail: review.summary,
    cycles: (state.agents[def.id]?.cycles || 0) + 1,
    lastActionAt: Date.now(),
  })
  persist(true)
}

/* ----------------------------------------------------------------- publish */

let lastAuditAt = 0
let lastAudit = { checked: 0, missing: 0 }

async function auditPublished(def: AgentDef): Promise<{ checked: number; missing: number }> {
  if (Date.now() - lastAuditAt < 10 * 60_000) return lastAudit
  const state = getState()
  const remote = await listDir(CONFIG.github.reportsDir)
  const remoteNames = new Set(remote.map((f) => f.name))
  const indexOk = remoteNames.has('INDEX.md')
  let checked = 0
  let empty = 0
  for (const file of remote) {
    if (!file.name.endsWith('.md')) continue
    checked += 1
    if (file.size === 0) empty += 1
  }

  const live = state.reports.filter((r) => r.published && r.path).slice(0, 12)
  let missing = 0
  for (const report of live) {
    const name = (report.path || '').split('/').pop() || ''
    if (remoteNames.has(name)) continue
    const ok = await fileExists(report.path as string)
    if (ok) continue
    missing += 1
    report.published = false
    log({ agentId: def.id, kind: 'error', level: 'warn', text: `audit: ${report.path} is missing on GitHub` })
  }

  log({
    agentId: def.id,
    kind: 'system',
    level: empty || !indexOk ? 'warn' : 'info',
    text: `remote audit · ${checked} file(s) · index ${indexOk ? 'ok' : 'missing'} · ${empty} empty`,
  })
  lastAuditAt = Date.now()
  lastAudit = { checked, missing }
  return { checked, missing }
}

async function runPublish(def: AgentDef): Promise<void> {
  const started = Date.now()
  const state = getState()
  await publishEngineProposal(def)
  const pending = state.reports
    .filter((r) => !r.published)
    .sort((a, b) => {
      // A report carrying patterns is the handoff the engine team needs; it
      // must not lose the slot to a research note with a bigger string count.
      const pa = a.artifacts.some((x) => x.startsWith('patterns/')) ? 1 : 0
      const pb = b.artifacts.some((x) => x.startsWith('patterns/')) ? 1 : 0
      return pb - pa || (b.decoded || 0) - (a.decoded || 0) || a.at - b.at
    })
    .slice(0, 1)
  if (!pending.length) {
    updateAgent(def.id, {
      state: 'idle',
      task: 'No unpublished intel',
      detail: 'All reports are already on GitHub',
      cycles: (state.agents[def.id]?.cycles || 0) + 1,
      lastActionAt: Date.now(),
    })
    log({ agentId: def.id, kind: 'system', level: 'info', text: 'nothing to publish, queue is clear' })
    return
  }

  const waitMs = CONFIG.publishMinIntervalMs
  const since = state.stats.lastPublishAt ? Date.now() - state.stats.lastPublishAt : Number.POSITIVE_INFINITY
  if (since < waitMs) {
    const minutes = Math.ceil((waitMs - since) / 60000)
    updateAgent(def.id, {
      state: 'publishing',
      task: 'Auditing published reports',
      detail: `Next push window in ~${minutes}m · checking live report paths`,
    })
    const audit = await auditPublished(def)
    updateAgent(def.id, {
      state: 'idle',
      task: audit.missing ? `${audit.missing} report(s) missing on GitHub` : 'Release queue healthy',
      detail: `audit: ${audit.checked} checked · next push window ~${minutes}m · ${state.reports.filter((r) => !r.published).length} queued`,
      cycles: (state.agents[def.id]?.cycles || 0) + 1,
      lastActionAt: Date.now(),
    })
    log({
      agentId: def.id,
      kind: 'system',
      level: audit.missing ? 'warn' : 'good',
      text: `release audit · ${audit.checked} checked · ${audit.missing} missing · next push ~${minutes}m`,
    })
    return
  }

  updateAgent(def.id, {
    state: 'publishing',
    task: `Pushing report + artifacts to GitHub`,
    detail: `${TARGET_REPO}/${CONFIG.github.reportsDir}`,
  })

  for (const report of pending) {
    const artifacts = loadArtifacts(report.id)
    const folder = report.category === 'research' ? 'research' : CONFIG.github.reportsDir
    const files: RepoFile[] = [
      { path: `${folder}/${report.id}.md`, content: report.markdown },
      ...artifacts,
    ]
    const result = await publishFiles(
      files,
      `intel: ${report.title} [${report.agentId}] + ${artifacts.length} artifact(s)`,
    )
    if (result.ok) {
      report.published = true
      report.url = result.url
      report.commit = result.commit
      report.path = `${folder}/${report.id}.md`
      state.stats.published += 1
      state.stats.lastPublishAt = Date.now()
      state.commits.unshift({
        sha: result.commit || 'local',
        message: `intel: ${report.title}`,
        url: result.url || `https://github.com/${TARGET_REPO}`,
        at: Date.now(),
        files: files.map((f) => f.path),
      })
      if (state.commits.length > 40) state.commits.length = 40
      log({
        agentId: def.id,
        kind: 'publish',
        level: 'good',
        text: `pushed ${files.length} file(s) → ${result.commit?.slice(0, 7) || 'ok'}`,
      })
      addWorklog({
        agentId: def.id,
        kind: 'publish',
        title: `Pushed ${report.title}`,
        summary: `${files.length} files committed (${artifacts.length} artifacts) to ${TARGET_REPO}.`,
        files: files.map((f) => f.path),
        findings: report.findings,
        decoded: report.decoded || 0,
        payloads: 0,
        artifacts: artifacts.map((a) => a.path),
        tokens: 0,
        model: agentModel(def.id).model,
        durationMs: Date.now() - started,
        reportId: report.id,
      })
    } else {
      log({ agentId: def.id, kind: 'error', level: 'error', text: `publish failed: ${result.message}` })
      updateAgent(def.id, { detail: result.message.slice(0, 240) })
    }
  }

  await refreshIndex(def)

  updateAgent(def.id, {
    state: 'idle',
    task: 'Release queue processed',
    detail: `${state.stats.published} reports live on GitHub`,
    cycles: (state.agents[def.id]?.cycles || 0) + 1,
    lastActionAt: Date.now(),
  })
  persist()
}

async function refreshIndex(def: AgentDef) {
  const state = getState()
  const live = state.reports.filter((r) => r.published)
  if (!live.length) return
  const rows = live
    .slice(0, 80)
    .map(
      (r) =>
        `| ${new Date(r.at).toISOString().slice(0, 16).replace('T', ' ')} | [${r.title}](${r.path || ''}) | ${r.agentId} | ${r.findings} | ${r.decoded || 0} |`,
    )
    .join('\n')
  const md = `# ANTICOMPANY INTEL INDEX

Auto-maintained by **ANTICOMPANY** (agent GHOST) for **ANTILUA**.

| Filed (UTC) | Report | Agent | Signals | Strings |
| --- | --- | --- | ---: | ---: |
${rows}

---
Target: \`${TARGET_REPO}\` · reports: ${live.length}
`
  const res = await publishFiles([{ path: `${CONFIG.github.reportsDir}/INDEX.md`, content: md }], 'intel: refresh report index')
  if (res.ok) log({ agentId: def.id, kind: 'publish', level: 'info', text: 'index refreshed' })
  else log({ agentId: def.id, kind: 'error', level: 'warn', text: `index refresh failed: ${res.message}` })
}

/* ------------------------------------------------------------------- cycle */

const inFlight = new Set<string>()
const agentNext: Record<string, number> = {}
const MAX_CONCURRENT = Math.max(1, Number(process.env.AGENT_CONCURRENCY || 6))

function intervalFor(_def: AgentDef): number {
  // Everyone runs on the same cadence; GHOST audits while its push window is shut.
  return CONFIG.cycleMs
}

function nextDueAgent(): AgentDef {
  const candidates = AGENTS.filter((a) => !inFlight.has(a.id))
  if (!candidates.length) return AGENTS[0]
  return [...candidates].sort((a, b) => (agentNext[a.id] || 0) - (agentNext[b.id] || 0))[0]
}

async function execute(def: AgentDef): Promise<{ ok: boolean; message: string }> {
  if (inFlight.has(def.id)) return { ok: false, message: `${def.codename} already running` }
  const state = getState()
  inFlight.add(def.id)
  busy = inFlight.size > 0
  lastCycleAt = Date.now()
  agentNext[def.id] = Date.now() + intervalFor(def)

  try {
    log({ agentId: def.id, kind: 'system', level: 'info', text: `shift start · ${def.role}` })
    if (def.id === 'ghost') await runPublish(def)
    else if (def.id === 'warden') await runQa(def)
    else if (def.id === 'forge') await runLab(def)
    else if (def.id === 'echo') await runResearch(def)
    else if (def.id === 'vex') await runSynthesis(def)
    else await runAnalysis(def)

    state.stats.cycles += 1
    persist()
    return { ok: true, message: `${def.codename} cycle complete` }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    log({ agentId: def.id, kind: 'error', level: 'error', text: `cycle crashed: ${msg.slice(0, 200)}` })
    updateAgent(def.id, { state: 'blocked', detail: msg.slice(0, 240), task: 'Cycle failed' })
    return { ok: false, message: msg }
  } finally {
    inFlight.delete(def.id)
    busy = inFlight.size > 0
    persist()
    void saveSnapshot()
  }
}

/** Manual: one specific agent, or whichever is due first. */
export async function runCycle(forceAgentId?: string): Promise<{ ok: boolean; message: string }> {
  const state = getState()
  if (state.paused && !forceAgentId) return { ok: false, message: 'runtime paused' }
  const def = forceAgentId ? agentDef(forceAgentId) : nextDueAgent()
  if (!def) return { ok: false, message: 'no agent available' }
  return execute(def)
}

/** All hands: fire every idle agent, capped by AGENT_CONCURRENCY. */
export function runAll(): { ok: boolean; message: string; started: number } {
  const state = getState()
  if (state.paused) return { ok: false, message: 'runtime paused', started: 0 }
  const slots = Math.max(0, MAX_CONCURRENT - inFlight.size)
  const queue = AGENTS.filter((a) => !inFlight.has(a.id)).slice(0, slots)
  let started = 0
  const workers = Array.from({ length: Math.min(MAX_CONCURRENT, queue.length) }, async () => {
    while (queue.length) {
      const def = queue.shift()
      if (!def) break
      started += 1
      await execute(def)
    }
  })
  void Promise.all(workers)
  return { ok: true, message: `${started} agents dispatched`, started }
}

function dispatchDue() {
  const state = getState()
  if (state.paused) return
  const now = Date.now()
  for (const def of AGENTS) {
    if (inFlight.size >= MAX_CONCURRENT) return
    if (inFlight.has(def.id)) continue
    if ((agentNext[def.id] || 0) > now) continue
    void execute(def)
  }
}

let watchdog: NodeJS.Timeout | null = null

export function startRuntime() {
  if (timer) return
  const state = getState()
  log({
    agentId: 'system',
    kind: 'system',
    level: 'good',
    text: `ANTICOMPANY online · every agent on its own clock · concurrency ${MAX_CONCURRENT} · source ${getSource().label}`,
  })
  if (!CONFIG.autorun) {
    state.paused = true
    log({ agentId: 'system', kind: 'system', level: 'warn', text: 'AGENT_AUTORUN=0 — runtime starts paused' })
  }

  AGENTS.forEach((def, index) => {
    agentNext[def.id] = Date.now() + 2500 + index * 1800
  })

  timer = setInterval(dispatchDue, 4000)
  watchdog = setInterval(() => {
    const s = getState()
    if (s.paused || inFlight.size > 0) return
    if (Date.now() - lastCycleAt > 6 * 60_000) {
      log({ agentId: 'system', kind: 'system', level: 'warn', text: 'watchdog: all agents idle, resetting schedules' })
      for (const def of AGENTS) agentNext[def.id] = Date.now()
    }
  }, 30_000)
  persist()
}

export function stopRuntime() {
  if (timer) clearInterval(timer)
  if (watchdog) clearInterval(watchdog)
  timer = null
  watchdog = null
}

export function runtimeInfo() {
  return {
    busy,
    lastCycleAt,
    inFlight: [...inFlight],
    concurrency: MAX_CONCURRENT,
    nextRunAt: Math.min(...AGENTS.map((a) => agentNext[a.id] || 0)),
    paused: getState().paused,
    snapshot: publicState(),
  }
}
