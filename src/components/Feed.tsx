import { fmtClock } from '../api'
import type { ActivityItem, AgentView } from '../types'

export function Feed({ items, crew }: { items: ActivityItem[]; crew: AgentView[] }) {
  const colorOf = (id: string) => crew.find((a) => a.id === id)?.color || '#22d3ee'
  const nameOf = (id: string) => crew.find((a) => a.id === id)?.codename || 'SYSTEM'
  return (
    <aside className="rail rail-right">
      <div className="rail-head">
        <span>ACTIVITY FEED</span>
        <span className="rail-count">{items.length}</span>
      </div>
      <div className="feed">
        {items.slice(0, 60).map((item) => (
          <div key={item.id} className={`feed-item lvl-${item.level}`}>
            <div className="feed-line">
              <span className="feed-time">{fmtClock(item.at)}</span>
              <span className="feed-agent" style={{ color: colorOf(item.agentId) }}>
                {nameOf(item.agentId)}
              </span>
              <span className={`feed-kind k-${item.kind}`}>{item.kind}</span>
            </div>
            <div className="feed-text">{item.text}</div>
          </div>
        ))}
      </div>
    </aside>
  )
}
