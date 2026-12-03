import { useMemo, useState } from 'react'
import { fmtDate, pct } from '../api'
import type { AgentView, PublicState, Report } from '../types'

type Tab = 'crew' | 'intel' | 'ops' | 'sys'

const SEV_ORDER = ['critical', 'high', 'medium', 'low', 'info']

export function Panel({
  state,
  tab,
  setTab,
  onClose,
  onRunAgent,
  onProbe,
  onReset,
  onRefreshCommits,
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
  busy: boolean
}) {
  const [reportId, setReportId] = useState<string | null>(null)
  const [sev, setSev] = useState<string>('all')
  const report = state.reports.find((r) => r.id === reportId) || state.reports[0]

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
            <span className="panel-kicker">KANTOR//AI · MISSION CONTROL</span>
            <h2>UNDERGROUND OPS</h2>
          </div>
          <nav className="tabs">
            {(['crew', 'intel', 'ops', 'sys'] as Tab[]).map((t) => (
              <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
                {t.toUpperCase()}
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
                  <button className="btn btn-small" disabled={busy} onClick={() => onRunAgent(agent.id)}>
                    RUN SHIFT
                  </button>
                </div>
              ))}
            </div>
          )}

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
                        {fmtDate(r.at)} · {r.engine}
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
                  <span>Total scans</span>
                  <strong>{state.stats.scans}</strong>
                </div>
                <button className="btn btn-small" onClick={onRefreshCommits}>
                  REFRESH COMMITS
                </button>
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
                  <span>Model</span>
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
                  TEST LLM LINK
                </button>
              </div>

              <div className="sys-card">
                <div className="ops-label">DANGER ZONE</div>
                <p className="sys-note">
                  Reset menghapus coverage, findings, report, dan commit log di memori + data/state.json. Repo GitHub
                  tidak disentuh.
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

export type { Tab }
