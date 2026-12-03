import { useEffect, useState } from 'react'
import { fmtDuration, pct } from '../api'
import type { PublicState } from '../types'

interface Props {
  state: PublicState
  onPanel: () => void
  onBoss: () => void
  unread: number
  onTogglePause: () => void
  onCycle: () => void
  onAllHands: () => void
  onResetView: () => void
  busy: boolean
  error: string | null
}

function Chip({ label, value, tone = 'cyan' }: { label: string; value: string | number; tone?: string }) {
  return (
    <div className={`chip chip-${tone}`}>
      <span className="chip-label">{label}</span>
      <span className="chip-value">{value}</span>
    </div>
  )
}

export function Hud({ state, onPanel, onBoss, unread, onTogglePause, onCycle, onAllHands, onResetView, busy, error }: Props) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const active = state.crew.filter((a) => a.state === 'working' || a.state === 'publishing').length
  const coverage = pct(state.coverage.analyzed.length, state.coverage.totalFiles)
  const critical = state.findings.filter((f) => f.severity === 'critical' || f.severity === 'high').length

  return (
    <header className="hud">
      <div className="hud-brand">
        <div className="brand-mark">
          <span className="brand-bracket">[</span>
          <span className="brand-name">ANTICOMPANY</span>
          <span className="brand-bracket">]</span>
        </div>
        <div className="brand-sub">
          ANTILUA · DEOBF DIVISION <span className="dim">·</span> LEVEL −3 <span className="dim">·</span>{' '}
          <span className={state.paused ? 'paused' : 'live'}>{state.paused ? 'PAUSED' : 'LIVE'}</span>
        </div>
      </div>

      <div className="hud-chips">
        <Chip label="CREW" value={`${active}/${state.crew.length}`} tone="cyan" />
        <Chip label="COVERAGE" value={`${coverage}%`} tone="lime" />
        <Chip label="SIGNALS" value={state.findings.length} tone="amber" />
        <Chip label="HIGH" value={critical} tone="magenta" />
        <Chip label="PUSHED" value={state.stats.published} tone="cyan" />
        <button className={`chip chip-btn ${unread ? 'chip-magenta' : 'chip-dim'}`} onClick={onBoss}>
          <span className="chip-label">LAPORAN</span>
          <span className="chip-value">{unread ? `${unread} BARU` : 'BOS'}</span>
        </button>
        <Chip label="UPTIME" value={fmtDuration(state.uptimeMs)} tone="dim" />
      </div>

      <div className="hud-right">
        <div className="clock">
          <span className="clock-time">{now.toLocaleTimeString('id-ID', { hour12: false })}</span>
          <span className="clock-zone">WIB</span>
        </div>
        <div className="hud-actions">
          <button className="btn" onClick={onPanel}>
            PANEL
          </button>
          <button className={`btn ${state.paused ? 'btn-good' : 'btn-warn'}`} onClick={onTogglePause}>
            {state.paused ? 'RESUME' : 'PAUSE'}
          </button>
          <button className="btn btn-primary" onClick={onCycle} disabled={busy}>
            {busy ? 'RUNNING…' : 'RUN CYCLE'}
          </button>
          <button className="btn btn-warn" onClick={onAllHands} title="Dispatch every idle agent">
            ALL HANDS
          </button>
          <button className="btn btn-ghost" onClick={onResetView} title="Reset camera">
            ⌖
          </button>
        </div>
      </div>

      {error && <div className="hud-error">LINK LOST · {error}</div>}
    </header>
  )
}
