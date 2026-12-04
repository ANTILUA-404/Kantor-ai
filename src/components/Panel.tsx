import { useMemo, useState } from 'react'
import { fmtBytes, fmtDate, pct } from '../api'
import type { AgentView, PublicState, Report, Worklog } from '../types'
import { ModelSelect } from './ModelSelect'

export type Tab = 'crew' | 'boss' | 'intel' | 'ops' | 'engine' | 'sys'

const SEV_ORDER = ['critical', 'high', 'medium', 'low', 'info']

const KIND_LABEL: Record<Worklog['kind'], string> = {
  scan: 'SCAN',
  brief: 'BRIEF',
  publish: 'PUSH',
  research: 'LAB',
  engine: 'ENGINE',
  qa: 'QA',
}

function BossTab({
  state,
  onMarkRead,
}: {
  state: PublicState
  onMarkRead: (id?: string) => void
}) {
  const [selected, setSelected] = useState<string | null>(null)
  const [filter, setFilter] = useState('all')
  const unread = state.worklogs.filter((w) => !w.read).length

  const list = useMemo(() => {
    const items = filter === 'all' ? state.worklogs : state.worklogs.filter((w) => w.agentId === filter)
    return items.slice(0, 120)
  }, [state.worklogs, filter])

  const active = state.worklogs.find((w) => w.id === selected) || list[0]
  const report = active?.reportId ? state.reports.find((r) => r.id === active.reportId) : undefined
  const nameOf = (id: string) => state.crew.find((a) => a.id === id)?.codename || id.toUpperCase()
  const colorOf = (id: string) => state.crew.find((a) => a.id === id)?.color || '#22d3ee'

  return (
    <div className="boss-layout">
      <div className="boss-head">
        <div>
          <div className="ops-label">REPORTS TO</div>
          <div className="boss-name">ANTILUA <span className="boss-role">// BOSS</span></div>
        </div>
        <div className="boss-stats">
          <div>
            <span className="boss-num">{state.worklogs.length}</span>
            <span className="boss-cap">LAPORAN</span>
          </div>
          <div>
            <span className="boss-num warn">{unread}</span>
            <span className="boss-cap">BELUM DIBACA</span>
          </div>
          <div>
            <span className="boss-num good">{state.reports.reduce((n, r) => n + (r.decoded || 0), 0)}</span>
            <span className="boss-cap">STRING DIPULIHKAN</span>
          </div>
          <div>
            <span className="boss-num">{state.stats.published}</span>
            <span className="boss-cap">DI-PUSH</span>
          </div>
        </div>
        <div className="boss-actions">
          <select className="select" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">SEMUA KARYAWAN</option>
            {state.crew.map((a) => (
              <option key={a.id} value={a.id}>
                {a.codename}
              </option>
            ))}
          </select>
          <button className="btn btn-small" onClick={() => onMarkRead()} disabled={!unread}>
            TANDAI SEMUA DIBACA
          </button>
        </div>
      </div>

      <div className="boss-grid">
        <div className="boss-list">
          {list.map((item) => (
            <button
              key={item.id}
              className={`worklog ${item.read ? '' : 'unread'} ${active?.id === item.id ? 'active' : ''}`}
              style={{ ['--accent' as string]: colorOf(item.agentId) }}
              onClick={() => {
                setSelected(item.id)
                if (!item.read) onMarkRead(item.id)
              }}
            >
              <span className="worklog-dot" />
              <div className="worklog-top">
                <span className="worklog-agent">{nameOf(item.agentId)}</span>
                <span className={`worklog-kind k-${item.kind}`}>{KIND_LABEL[item.kind]}</span>
                <span className="worklog-time">{fmtDate(item.at)}</span>
              </div>
              <div className="worklog-title">{item.title}</div>
              <div className="worklog-meta">
                <span>{item.findings} signals</span>
                <span>{item.decoded} strings</span>
                <span>{item.artifacts.length} artifacts</span>
                <span>{Math.round(item.durationMs / 1000)}s</span>
              </div>
            </button>
          ))}
          {!list.length && <div className="empty">Belum ada laporan. Jalankan satu shift.</div>}
        </div>

        <div className="boss-detail">
          {active ? (
            <>
              <div className="boss-detail-head">
                <div>
                  <div className="ops-label">LAPORAN KERJA</div>
                  <h3>{active.title}</h3>
                </div>
                <span className={`worklog-kind k-${active.kind}`}>{KIND_LABEL[active.kind]}</span>
              </div>

              <div className="boss-kv">
                <div>
                  <span>Karyawan</span>
                  <strong style={{ color: colorOf(active.agentId) }}>{nameOf(active.agentId)}</strong>
                </div>
                <div>
                  <span>Waktu</span>
                  <strong>{fmtDate(active.at)}</strong>
                </div>
                <div>
                  <span>Model</span>
                  <strong className="mono-small">{active.model}</strong>
                </div>
                <div>
                  <span>Durasi</span>
                  <strong>{Math.round(active.durationMs / 1000)}s</strong>
                </div>
                <div>
                  <span>Token</span>
                  <strong>{active.tokens}</strong>
                </div>
                <div>
                  <span>Signals</span>
                  <strong>{active.findings}</strong>
                </div>
                <div>
                  <span>Strings recovered</span>
                  <strong className="good">{active.decoded}</strong>
                </div>
                <div>
                  <span>Payloads</span>
                  <strong>{active.payloads}</strong>
                </div>
              </div>

              <p className="boss-summary">{active.summary}</p>

              {!!active.files.length && (
                <>
                  <div className="ops-label">FILE DISENTUH</div>
                  <div className="boss-files">
                    {active.files.map((f) => (
                      <code key={f}>{f}</code>
                    ))}
                  </div>
                </>
              )}

              {!!active.artifacts.length && (
                <>
                  <div className="ops-label">ARTIFACT</div>
                  <div className="boss-files">
                    {active.artifacts.map((a) => (
                      <code key={a}>{a}</code>
                    ))}
                  </div>
                </>
              )}

              {report && (
                <div className="boss-report">
                  <div className="report-view-head">
                    <span>{report.id}</span>
                    {report.url && (
                      <a href={report.url} target="_blank" rel="noreferrer">
                        OPEN ON GITHUB ↗
                      </a>
                    )}
                  </div>
                  <pre>{report.markdown.slice(0, 4000)}</pre>
                </div>
              )}
            </>
          ) : (
            <div className="empty">Pilih laporan.</div>
          )}
        </div>
      </div>
    </div>
  )
}


function EngineTab({ state }: { state: PublicState }) {
  const ir = state.ir
  const recovery = state.research.lastRecovery
  const proposal = state.research.proposal
  const families = (recovery?.families || [])
    .slice()
    .sort((a, b) => (b.coverage ?? -1) - (a.coverage ?? -1))
    .slice(0, 10)

  const stages = [
    {
      n: '01',
      name: 'Collect source',
      detail: `${state.coverage.analyzed.length}/${state.coverage.totalFiles} files · ${state.coverage.source}`,
      status: state.coverage.analyzed.length ? 'ok' : 'empty',
    },
    {
      n: '02',
      name: 'Decode strings',
      detail: `${state.research.lastBenchmark?.totalStrings ?? 0} strings on corpus · ${state.research.enabled.length} extra strategies`,
      status: (state.research.lastBenchmark?.totalStrings ?? 0) > 0 ? 'ok' : 'empty',
    },
    {
      n: '03',
      name: 'Detect VM / dispatch',
      detail: `${ir?.vmFiles ?? 0} of ${ir?.files ?? 0} files show VM structure`,
      status: (ir?.vmFiles ?? 0) > 0 ? 'ok' : 'empty',
    },
    {
      n: '04',
      name: 'Map opcodes → handlers',
      detail: `${ir?.handlers ?? 0} handlers · ${ir?.opcodeTables ?? 0} opcode table(s)`,
      status: (ir?.handlers ?? 0) > 0 ? 'ok' : 'warn',
    },
    {
      n: '05',
      name: 'Rebuild + verify',
      detail: `${ir?.verified ?? 0}/${ir?.files ?? 0} rebuilt outputs pass block check`,
      status: (ir?.verified ?? 0) > 0 ? 'ok' : 'warn',
    },
  ]

  return (
    <div className="engine-layout">
      <div className="engine-hero">
        <div className="engine-tile">
          <span className="k">FILES ANALYSED</span>
          <span className="v">{ir?.files ?? 0}</span>
          <span className="s">latest batch with IR</span>
        </div>
        <div className="engine-tile">
          <span className="k">VM STRUCTURE</span>
          <span className="v">{ir?.vmFiles ?? 0}</span>
          <span className="s">dispatch detected</span>
        </div>
        <div className="engine-tile">
          <span className="k">OPCODE TABLES</span>
          <span className="v">{ir?.opcodeTables ?? 0}</span>
          <span className="s">numeric pools ≥ 48</span>
        </div>
        <div className="engine-tile">
          <span className="k">HANDLERS MAPPED</span>
          <span className="v">{ir?.handlers ?? 0}</span>
          <span className="s">opcode → location</span>
        </div>
        <div className="engine-tile">
          <span className="k">FEASIBILITY</span>
          <span className="v">{ir?.avgFeasibility ?? 0}%</span>
          <span className="s">devirtualisation estimate</span>
        </div>
      </div>

      <div className="engine-grid">
        <div className="engine-card">
          <h4>PIPELINE · STATIC FIRST, NO EXECUTION</h4>
          <div className="pipe">
            {stages.map((stage) => (
              <div key={stage.n} className={`pipe-step ${stage.status}`}>
                <b>{stage.n}</b>
                <span>{stage.name}</span>
                <em>{stage.detail}</em>
              </div>
            ))}
          </div>
          <p className="engine-note">
            VM families never expose literals, so the pipeline reports structure instead of pretending to decode
            them: dispatch loop, opcode pool, handler map and a feasibility score. Families without an opcode
            table are marked as such.
          </p>
        </div>

        <div className="engine-card">
          <h4>RECOVERY BY FAMILY</h4>
          {families.length ? (
            families.map((f) => (
              <div key={f.family} className="fam-row">
                <span className="name">{f.family}</span>
                <span className="fam-bar">
                  <i style={{ width: `${Math.max(2, f.coverage ?? 0)}%` }} />
                </span>
                <span className="pctv">{f.coverage === null ? 'n/a' : `${f.coverage}%`}</span>
              </div>
            ))
          ) : (
            <p className="engine-note">Belum ada benchmark. Jalankan shift ECHO untuk mengisi scorecard.</p>
          )}
          <p className="engine-note">
            Coverage = literal terenkode yang benar-benar didekode. Bukan klaim 1:1 — korpus tidak menyediakan
            source asli untuk di-diff.
          </p>
        </div>
      </div>

      <div className="engine-card">
        <h4>PATTERN LIBRARY · FOR THE ENGINE TEAM</h4>
        {(state.patterns?.families || []).length ? (
          <div className="pat-list">
            {state.patterns.families.slice(0, 8).map((f) => (
              <div key={f.family} className="pat-row">
                <span className="pat-name">{f.family}</span>
                <span className={`pat-level lv-${f.best}`}>{f.best}</span>
                <span className="pat-meta">
                  hits {f.recovered} / runs {f.samples} · score {f.score}
                </span>
                <span className="pat-methods">{f.methods.slice(0, 3).join(' · ') || '—'}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="engine-note">Belum ada pattern. Jalankan shift analis untuk mengisi library.</p>
        )}
        <p className="engine-note">
          Tiap record berisi metode decode, lokasi opcode table, jumlah handler, dan satu langkah konkret
          untuk engine. Dipublikasikan sebagai <code>patterns/&lt;family&gt;/*.json</code> +{' '}
          <code>patterns/INDEX.md</code>.
        </p>
      </div>

      <div className="engine-card lab-card">
        <h4>LAB NOTEBOOK · FORGE</h4>
        {(state.lab?.entries || []).length ? (
          <div className="lab-list">
            {state.lab.entries.slice(0, 6).map((e) => (
              <div key={e.id} className={`lab-entry v-${e.verdict}`}>
                <span className="lab-v">{e.verdict}</span>
                <div className="lab-body">
                  <span className="lab-title">{e.title}</span>
                  <span className="lab-metric">
                    {e.result.metric}: {e.result.baseline} → {e.result.result} ({e.result.delta >= 0 ? '+' : ''}
                    {e.result.delta})
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="engine-note">FORGE belum menjalankan eksperimen. Jalankan shift FORGE untuk mengisi notebook.</p>
        )}
        <p className="engine-note">
          Tiap entri punya hipotesis, delta terukur, dan verdict. Yang flat/gagal tetap disimpan supaya tidak diulang.
          {state.lab?.wins ? ` ${state.lab.wins} eksperimen menang.` : ''}
        </p>
      </div>

      <div className="engine-card gt-card">
        <h4>GROUND TRUTH · 1:1 AGAINST KNOWN SOURCE</h4>
        {state.verification ? (
          <>
            <div className="gt-head">
              <span className="gt-score">{state.verification.avgScore}<em>/100</em></span>
              <span className="gt-meta">
                {state.verification.pairs} pair diuji · exact {state.verification.exact}/{state.verification.pairs} ·{' '}
                trace fallback {state.verification.fallbacks}/{state.verification.pairs}
              </span>
              <span className="gt-src">{state.verification.source}</span>
            </div>
            <div className="gt-rows">
              {state.verification.results.slice(0, 6).map((r) => (
                <div key={r.pair} className="gt-row">
                  <span className="gt-name">{r.pair.replace(/^Luraph_/, '')}</span>
                  <span className="gt-bar">
                    <i style={{ width: `${Math.max(2, r.score)}%` }} />
                  </span>
                  <span className="gt-val">{r.score}</span>
                  <span className="gt-sub">
                    token {r.tokenF1}% · line {r.lineCoverage}%
                  </span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="engine-note">
            Belum ada baseline. Jalankan <code>npm run verify:pairs</code> dengan folder pasangan
            obfuscated/deobfuscated.
          </p>
        )}
        <p className="engine-note">
          Skor = token F1 (55%) + line coverage (30%) + rasio panjang (15%). Ini pengukuran nyata terhadap source
          asli, bukan klaim. Baseline rendah = jarak yang harus ditutup engine.
        </p>
      </div>

      <div className="engine-card">
        <h4>ENGINE REPOSITORY</h4>
        {proposal ? (
          <div className="engine-pr">
            <span>
              {proposal.status === 'published'
                ? `PR #${proposal.prNumber} OPEN`
                : proposal.status === 'verified'
                  ? 'PATCH VERIFIED · WAITING FOR GHOST'
                  : 'GATE FAILED'}
            </span>
            <span>
              {proposal.metrics.identifiers} identifiers · {proposal.metrics.samples} samples ·{' '}
              {proposal.metrics.tests} tests
            </span>
            {proposal.prUrl ? (
              <a href={proposal.prUrl} target="_blank" rel="noreferrer">
                OPEN ON GITHUB ↗
              </a>
            ) : (
              <span>{proposal.reason || ''}</span>
            )}
            {proposal.qa && (
              <span className={`qa-verdict ${proposal.qa.approved ? 'ok' : 'bad'}`}>
                QA {proposal.qa.approved ? 'APPROVED' : 'BLOCKED'} ·{' '}
                {proposal.qa.checks.filter((c) => c.ok).length}/{proposal.qa.checks.length}
              </span>
            )}
          </div>
        ) : (
          <p className="engine-note">
            Belum ada proposal. ECHO akan membuat patch setelah decoder baru lolos gate verifikasi.
          </p>
        )}
        <p className="engine-note">
          Patch dikirim sebagai pull request ke <code>{state.config.targetRepo}</code>, tidak pernah push langsung ke
          main. Korpus: <code>{state.research.corpus || '—'}</code>.
        </p>
      </div>
    </div>
  )
}

export function Panel({
  state,
  tab,
  setTab,
  onClose,
  onRunAgent,
  onProbe,
  onReset,
  onRefreshCommits,
  onSetModel,
  onMarkRead,
  onClean,
  busy,
}: {
  state: PublicState
  tab: Tab
  setTab: (t: Tab) => void
  onClose: () => void
  onRunAgent: (id: string) => void
  onProbe: () => void
  onReset: () => void
  onRefreshCommits: () => void
  onSetModel: (agentId: string, provider: string, model: string) => void
  onMarkRead: (id?: string) => void
  onClean: () => void
  busy: boolean
}) {
  const [reportId, setReportId] = useState<string | null>(null)
  const [sev, setSev] = useState<string>('all')
  const report = state.reports.find((r) => r.id === reportId) || state.reports[0]
  const unread = state.worklogs.filter((w) => !w.read).length

  const findings = useMemo(() => {
    const list = sev === 'all' ? state.findings : state.findings.filter((f) => f.severity === sev)
    return list.slice(0, 120)
  }, [state.findings, sev])

  const coverage = pct(state.coverage.analyzed.length, state.coverage.totalFiles)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="panel" onClick={(e) => e.stopPropagation()}>
        <div className="panel-head">
          <div className="panel-title">
            <span className="panel-kicker">ANTICOMPANY · RECOVERY OPERATIONS</span>
            <h2>DEOBFUSCATION LAB</h2>
          </div>
          <nav className="tabs">
            {(['crew', 'boss', 'intel', 'ops', 'engine', 'sys'] as Tab[]).map((t) => (
              <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
                {t === 'boss' ? `LAPORAN${unread ? ` (${unread})` : ''}` : t.toUpperCase()}
              </button>
            ))}
          </nav>
          <button className="panel-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="panel-body">
          {tab === 'crew' && (
            <div className="panel-grid">
              {state.crew.map((agent: AgentView) => (
                <div key={agent.id} className="agent-card" style={{ ['--accent' as string]: agent.color }}>
                  <div className="agent-card-top">
                    <span className="agent-name">{agent.codename}</span>
                    <span className={`crew-state s-${agent.state}`}>{agent.state.toUpperCase()}</span>
                  </div>
                  <div className="agent-role">{agent.role}</div>
                  <p className="agent-bio">{agent.bio}</p>
                  <ul className="agent-duties">
                    {agent.duties.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                  <div className="agent-stats">
                    <span>{agent.cycles} shifts</span>
                    <span>{agent.findings} signals</span>
                    <span>{agent.tokens} tok</span>
                  </div>
                  <div className="agent-task">{agent.task}</div>
                  <ModelSelect agent={agent} onSave={onSetModel} />
                  <button className="btn btn-small" disabled={busy} onClick={() => onRunAgent(agent.id)}>
                    RUN SHIFT
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'boss' && <BossTab state={state} onMarkRead={onMarkRead} />}

          {tab === 'intel' && (
            <div className="intel-layout">
              <div className="intel-col">
                <div className="col-head">
                  <span>SIGNALS · {state.findings.length}</span>
                  <select className="select" value={sev} onChange={(e) => setSev(e.target.value)}>
                    <option value="all">ALL</option>
                    {SEV_ORDER.map((s) => (
                      <option key={s} value={s}>
                        {s.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="signal-list">
                  {findings.map((f) => (
                    <div key={f.id} className={`signal sev-${f.severity}`}>
                      <div className="signal-top">
                        <span className="sev">{f.severity.toUpperCase()}</span>
                        <span className="kind">{f.kind}</span>
                        <span className="loc">
                          {f.file}:{f.line}
                        </span>
                      </div>
                      <div className="signal-note">{f.note}</div>
                      <code className="signal-ev">{f.evidence}</code>
                    </div>
                  ))}
                  {!findings.length && <div className="empty">Belum ada signal. Jalankan satu cycle.</div>}
                </div>
              </div>
              <div className="intel-col">
                <div className="col-head">
                  <span>INTEL REPORTS · {state.reports.length}</span>
                </div>
                <div className="report-list">
                  {state.reports.map((r: Report) => (
                    <button
                      key={r.id}
                      className={`report-row ${report?.id === r.id ? 'active' : ''}`}
                      onClick={() => setReportId(r.id)}
                    >
                      <span className="report-title">{r.title}</span>
                      <span className="report-meta">
                        {fmtDate(r.at)} · {r.engine} · {r.decoded || 0} strings
                        {r.published ? ' · LIVE' : ' · QUEUED'}
                      </span>
                    </button>
                  ))}
                  {!state.reports.length && <div className="empty">Belum ada report.</div>}
                </div>
                {report && (
                  <div className="report-view">
                    <div className="report-view-head">
                      <span>{report.id}</span>
                      {report.url && (
                        <a href={report.url} target="_blank" rel="noreferrer">
                          OPEN ON GITHUB ↗
                        </a>
                      )}
                    </div>
                    <pre>{report.markdown}</pre>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'engine' && <EngineTab state={state} />}

          {tab === 'ops' && (
            <div className="ops-layout">
              <div className="ops-card">
                <div className="ops-label">TARGET REPOSITORY</div>
                <div className="ops-value">
                  <a href={`https://github.com/${state.config.targetRepo}`} target="_blank" rel="noreferrer">
                    {state.config.targetRepo}
                  </a>
                </div>
                <div className="ops-meta">
                  branch {state.target.branch} · source {state.coverage.source} · token{' '}
                  {state.config.hasGithubToken ? 'armed' : 'missing'}
                </div>
              </div>

              <div className="ops-card">
                <div className="ops-label">COVERAGE</div>
                <div className="big-num">{coverage}%</div>
                <div className="bar">
                  <span style={{ width: `${coverage}%` }} />
                </div>
                <div className="ops-meta">
                  {state.coverage.analyzed.length} / {state.coverage.totalFiles} code files scanned
                </div>
              </div>

              <div className="ops-card">
                <div className="ops-label">PUBLISHER</div>
                <div className="ops-row">
                  <span>Reports live</span>
                  <strong>{state.stats.published}</strong>
                </div>
                <div className="ops-row">
                  <span>Queued</span>
                  <strong>{state.reports.filter((r) => !r.published).length}</strong>
                </div>
                <div className="ops-row">
                  <span>Strings recovered</span>
                  <strong className="good">{state.reports.reduce((n, r) => n + (r.decoded || 0), 0)}</strong>
                </div>
                <button className="btn btn-small" onClick={onRefreshCommits}>
                  REFRESH COMMITS
                </button>
              </div>

              <div className="ops-card ops-wide">
                <div className="ops-label">RESEARCH LAB · ECHO</div>
                <div className="lab-grid">
                  <div className="lab-stat">
                    <span className="lab-num">{state.research.lastBenchmark?.totalStrings ?? 0}</span>
                    <span className="boss-cap">STRINGS / CORPUS</span>
                  </div>
                  <div className="lab-stat">
                    <span className="lab-num">{state.research.lastBenchmark?.files ?? 0}</span>
                    <span className="boss-cap">SAMPLES</span>
                  </div>
                  <div className="lab-stat">
                    <span className="lab-num good">{state.research.lastClassifier?.accuracy ?? 0}%</span>
                    <span className="boss-cap">CLASSIFIER ACC</span>
                  </div>
                  <div className="lab-stat">
                    <span className="lab-num lime">
                      {state.research.lastRecovery?.overallCoverage ?? 0}%
                    </span>
                    <span className="boss-cap">RECOVERY</span>
                  </div>
                  <div className="lab-stat">
                    <span className="lab-num">{state.research.enabled.length}</span>
                    <span className="boss-cap">STRATEGI AKTIF</span>
                  </div>
                </div>
                {!!state.research.trials.length && (
                  <div className="lab-trials">
                    {state.research.trials.map((t) => (
                      <div key={t.strategy} className={`lab-trial ${t.verdict}`}>
                        <span>{t.strategy}</span>
                        <strong>
                          {t.extra >= 0 ? '+' : ''}
                          {t.extra}
                        </strong>
                        <em>{t.verdict}</em>
                      </div>
                    ))}
                  </div>
                )}
                {state.research.proposal && (
                  <div className="lab-engine">
                    <span className={`lab-engine-state ${state.research.proposal.status}`}>
                      {state.research.proposal.status === 'published'
                        ? `PR #${state.research.proposal.prNumber}`
                        : state.research.proposal.status === 'verified'
                          ? 'PR QUEUED'
                          : 'GATE FAILED'}
                    </span>
                    {state.research.proposal.status === 'published' && state.research.proposal.prUrl ? (
                      <a href={state.research.proposal.prUrl} target="_blank" rel="noreferrer">
                        {state.research.proposal.metrics.identifiers} identifiers verified → open PR
                      </a>
                    ) : (
                      <code>{state.research.proposal.reason || state.research.proposal.title}</code>
                    )}
                  </div>
                )}
                {!!state.research.corpus && (
                  <div className="lab-corpus">
                    <span>CORPUS</span>
                    <code>{state.research.corpus}</code>
                  </div>
                )}
                {!!state.research.notes.length && (
                  <div className="lab-notes">
                    {state.research.notes.slice(0, 3).map((n) => (
                      <code key={n}>{n}</code>
                    ))}
                  </div>
                )}
              </div>

              <div className="ops-card ops-wide">
                <div className="ops-label">COMMIT LOG</div>
                <div className="commit-list">
                  {state.commits.map((c) => (
                    <a key={`${c.sha}-${c.at}`} className="commit" href={c.url} target="_blank" rel="noreferrer">
                      <span className="commit-sha">{c.sha.slice(0, 7)}</span>
                      <span className="commit-msg">{c.message}</span>
                      <span className="commit-time">{fmtDate(c.at)}</span>
                    </a>
                  ))}
                  {!state.commits.length && <div className="empty">Belum ada commit dari GHOST.</div>}
                </div>
              </div>
            </div>
          )}

          {tab === 'sys' && (
            <div className="sys-layout">
              <div className="sys-card">
                <div className="ops-label">RUNTIME</div>
                <div className="ops-row">
                  <span>State</span>
                  <strong className={state.paused ? 'warn' : 'good'}>{state.paused ? 'PAUSED' : 'RUNNING'}</strong>
                </div>
                <div className="ops-row">
                  <span>Cycle interval</span>
                  <strong>{Math.round(state.config.cycleMs / 1000)}s</strong>
                </div>
                <div className="ops-row">
                  <span>Total cycles</span>
                  <strong>{state.stats.cycles}</strong>
                </div>
                <div className="ops-row">
                  <span>Tokens burned</span>
                  <strong>{state.stats.tokens.toLocaleString('id-ID')}</strong>
                </div>
                <div className="ops-row">
                  <span>LLM ok / fail</span>
                  <strong>
                    {state.stats.llmOk} / {state.stats.llmFail}
                  </strong>
                </div>
              </div>

              <div className="sys-card">
                <div className="ops-label">LLM LINK</div>
                <div className="ops-row">
                  <span>Core model</span>
                  <strong className="mono-small">{state.config.model}</strong>
                </div>
                <div className="ops-row">
                  <span>API key</span>
                  <strong className={state.config.hasLlmKey ? 'good' : 'warn'}>
                    {state.config.hasLlmKey ? 'SET' : 'MISSING'}
                  </strong>
                </div>
                <div className="ops-row">
                  <span>Status</span>
                  <strong className={state.llm.status === 'ok' ? 'good' : state.llm.status === 'error' ? 'warn' : ''}>
                    {state.llm.status.toUpperCase()}
                  </strong>
                </div>
                {state.llm.lastError && <div className="err-box">{state.llm.lastError}</div>}
                <button className="btn btn-small" onClick={onProbe}>
                  TEST CORE LINK
                </button>
              </div>

              <div className="sys-card">
                <div className="ops-label">CACHE / DATA</div>
                <div className="ops-row">
                  <span>Disk</span>
                  <strong>{fmtBytes(state.cache?.bytes || 0)}</strong>
                </div>
                <div className="ops-row">
                  <span>Files</span>
                  <strong>{state.cache?.files || 0}</strong>
                </div>
                <div className="ops-row">
                  <span>Reports kept</span>
                  <strong>{state.cache?.reports || 0}</strong>
                </div>
                <div className="ops-row">
                  <span>Last clean</span>
                  <strong>{state.cache?.lastCleanAt ? fmtDate(state.cache.lastCleanAt) : '—'}</strong>
                </div>
                <button className="btn btn-small" onClick={onClean}>
                  CLEAN NOW
                </button>
              </div>

              <div className="sys-card">
                <div className="ops-label">DANGER ZONE</div>
                <p className="sys-note">
                  Reset menghapus coverage, findings, report, worklog, dan commit log di memori + data/state.json. Repo
                  GitHub tidak disentuh.
                </p>
                <button className="btn btn-small btn-warn" onClick={onReset}>
                  RESET STATE
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export type { Tab as PanelTab }
