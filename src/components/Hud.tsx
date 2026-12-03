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

function Stat({ label, value, tone }: { label: string; value: string | number; tone?: string }) {
  return (
    <div className={`stat ${tone ? `tone-${tone}` : ''}`}>
      <span className="k">{label}</span>
      <span className="v">{value}</span>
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
        <span className="brand-glyph">◢</span>
        <div className="brand-mark">
          <span className="brand-name">ANTICOMPANY</span>
          <div className="brand-sub">
            ANTILUA · DEOBFUSCATION LAB · LEVEL −3 ·{' '}
            <span className={state.paused ? 'paused' : 'live'}>{state.paused ? 'PAUSED' : 'LIVE'}</span>
          </div>
        </div>
      </div>

      <div className="hud-mid">
        <div className="hud-target">
          <span className="cap">TARGET REPOSITORY</span>
          <span className="val" title={state.config.targetRepo}>
            {state.config.targetRepo.split('/').pop()}
          </span>
        </div>
        <div className="hud-stats">
          <Stat label="CREW" value={`${active}/${state.crew.length}`} tone="cyan" />
          <Stat label="COVERAGE" value={`${coverage}%`} tone="lime" />
          <Stat label="VM FILES" value={state.ir?.vmFiles ?? 0} tone="amber" />
          <Stat label="HANDLERS" value={state.ir?.handlers ?? 0} tone="cyan" />
          <Stat label="PUSHED" value={state.stats.published} tone="magenta" />
          <Stat label="UPTIME" value={fmtDuration(state.uptimeMs)} />
        </div>
      </div>

      <div className="hud-right">
        <div className="clock">
          <span className="clock-time">{now.toLocaleTimeString('id-ID', { hour12: false })}</span>
          <span className="clock-zone">WIB · SHIFT 03</span>
        </div>
        <div className="hud-actions">
          <button className={`btn ${unread ? 'btn-warn' : ''}`} onClick={onBoss} title="Reports inbox">
            LAPORAN{unread ? ` · ${unread}` : ''}
          </button>
          <button className="btn" onClick={onPanel}>
            PANEL
          </button>
          <button className={`btn ${state.paused ? 'btn-good' : ''}`} onClick={onTogglePause}>
            {state.paused ? 'RESUME' : 'PAUSE'}
          </button>
          <button className="btn btn-primary" onClick={onCycle} disabled={busy}>
            {busy ? 'RUNNING…' : 'RUN'}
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
