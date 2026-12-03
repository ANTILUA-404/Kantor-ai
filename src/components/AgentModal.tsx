import { fmtDate } from '../api'
import type { AgentView, PublicState } from '../types'
import { ModelSelect } from './ModelSelect'

export function AgentModal({
  agent,
  state,
  onClose,
  onRun,
  onSetModel,
  busy,
}: {
  agent: AgentView
  state: PublicState
  onClose: () => void
  onRun: () => void
  onSetModel: (agentId: string, provider: string, model: string) => void
  busy: boolean
}) {
  const reports = state.reports.filter((r) => r.agentId === agent.id).slice(0, 3)
  const latest = reports[0]

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="agent-modal" onClick={(e) => e.stopPropagation()} style={{ ['--accent' as string]: agent.color }}>
        <div className="agent-modal-head">
          <div>
            <div className="panel-kicker">PERSONNEL FILE</div>
            <h2>{agent.codename}</h2>
            <div className="agent-role">{agent.role}</div>
          </div>
          <div className="agent-modal-state">
            <span className={`crew-state s-${agent.state}`}>{agent.state.toUpperCase()}</span>
            <button className="panel-close" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        <p className="agent-bio">{agent.bio}</p>

        <div className="agent-modal-grid">
          <div>
            <div className="ops-label">DUTIES</div>
            <ul className="agent-duties">
              {agent.duties.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="ops-label">SKILL</div>
            <div className="skill-badge">@{agent.skill}</div>
            <div style={{ marginTop: 12 }}>
              <ModelSelect agent={agent} onSave={onSetModel} />
            </div>
            <div className="ops-label" style={{ marginTop: 14 }}>
              TELEMETRY
            </div>
            <div className="ops-row">
              <span>Shifts</span>
              <strong>{agent.cycles}</strong>
            </div>
            <div className="ops-row">
              <span>Signals</span>
              <strong>{agent.findings}</strong>
            </div>
            <div className="ops-row">
              <span>Tokens</span>
              <strong>{agent.tokens}</strong>
            </div>
            <div className="ops-row">
              <span>Last action</span>
              <strong>{agent.lastActionAt ? fmtDate(agent.lastActionAt) : '—'}</strong>
            </div>
          </div>
        </div>

        <div className="ops-label">CURRENT TASK</div>
        <div className="agent-task big">{agent.task}</div>
        {agent.detail && <div className="agent-detail">{agent.detail}</div>}

        {latest && (
          <>
            <div className="ops-label" style={{ marginTop: 16 }}>
              LATEST INTEL
            </div>
            <div className="latest-report">
              <div className="report-row active">
                <span className="report-title">{latest.title}</span>
                <span className="report-meta">
                  {fmtDate(latest.at)} · {latest.published ? 'LIVE' : 'QUEUED'}
                </span>
              </div>
            </div>
          </>
        )}

        <div className="agent-modal-actions">
          <button className="btn btn-primary" onClick={onRun} disabled={busy}>
            {busy ? 'RUNNING…' : 'RUN SHIFT NOW'}
          </button>
          <button className="btn" onClick={onClose}>
            CLOSE
          </button>
        </div>
      </div>
    </div>
  )
}
