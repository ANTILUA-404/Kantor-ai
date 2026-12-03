import type { AgentView } from '../types'

const STATE_LABEL: Record<string, string> = {
  idle: 'IDLE',
  working: 'WORKING',
  publishing: 'PUSHING',
  blocked: 'BLOCKED',
  offline: 'OFFLINE',
}

export function CrewRail({
  crew,
  onSelect,
  selected,
}: {
  crew: AgentView[]
  onSelect: (id: string) => void
  selected: string
}) {
  return (
    <aside className="rail rail-left">
      <div className="rail-head">
        <span>NIGHT SHIFT</span>
        <span className="rail-count">{String(crew.length).padStart(2, '0')}</span>
      </div>
      <div className="crew-list">
        {crew.map((agent) => (
          <button
            key={agent.id}
            className={`crew-card ${selected === agent.id ? 'is-selected' : ''} state-${agent.state}`}
            style={{ ['--accent' as string]: agent.color }}
            onClick={() => onSelect(agent.id)}
          >
            <span className="crew-stripe" />
            <div className="crew-top">
              <span className="crew-name">{agent.codename}</span>
              <span className={`crew-state s-${agent.state}`}>{STATE_LABEL[agent.state] || agent.state}</span>
            </div>
            <div className="crew-role">{agent.role}</div>
            <div className="crew-task">{agent.task}</div>
            <div className="crew-meta">
              <span>{agent.cycles} shifts</span>
              <span>{agent.findings} signals</span>
              <span>{(agent.tokens / 1000).toFixed(1)}k tok</span>
            </div>
          </button>
        ))}
      </div>
      <div className="rail-foot">
        <span className="dot-live" /> LIVE TELEMETRY
      </div>
    </aside>
  )
}
