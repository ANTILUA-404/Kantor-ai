import { useState } from 'react'
import { api, useOffice } from './api'
import { Hud } from './components/Hud'
import { CrewRail } from './components/CrewRail'
import { Feed } from './components/Feed'
import { Panel, type Tab } from './components/Panel'
import { AgentModal } from './components/AgentModal'
import { Office3D } from './scene3d/Office3D'

export default function App() {
  const { state, error, refresh } = useOffice(2500)
  const [panel, setPanel] = useState<Tab | null>(null)
  const [selected, setSelected] = useState('')
  const [resetKey, setResetKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const notify = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3200)
  }

  const runAgent = async (agentId?: string) => {
    if (busy) return
    setBusy(true)
    try {
      const res = await api<{ ok: boolean; message: string }>('/api/cycle', agentId ? { agentId } : {})
      notify(res.message)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'cycle failed')
    } finally {
      setBusy(false)
      refresh()
    }
  }

  const control = async (action: string) => {
    try {
      await api('/api/control', { action })
      notify(`control: ${action}`)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'control failed')
    } finally {
      refresh()
    }
  }

  const probe = async () => {
    try {
      const res = await api<{ ok: boolean; message: string }>('/api/probe', {})
      notify(res.ok ? `LLM link ok · ${res.message}` : `LLM link failed: ${res.message}`)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'probe failed')
    } finally {
      refresh()
    }
  }

  if (!state) {
    return (
      <div className="boot">
        <div className="boot-inner">
          <div className="boot-logo">KANTOR//AI</div>
          <div className="boot-bar">
            <span />
          </div>
          <div className="boot-text">ESTABLISHING UPLINK TO LEVEL −3…</div>
          {error && <div className="boot-err">{error}</div>}
        </div>
      </div>
    )
  }

  const selectedAgent = state.crew.find((a) => a.id === selected)

  return (
    <div className="app">
      <div className="scene">
        <Office3D crew={state.crew} onSelect={setSelected} resetKey={resetKey} />
      </div>
      <div className="fx-scanlines" />
      <div className="fx-vignette" />
      <div className="fx-grain" />

      <Hud
        state={state}
        onPanel={() => setPanel('crew')}
        onTogglePause={() => control(state.paused ? 'resume' : 'pause')}
        onCycle={() => runAgent()}
        onResetView={() => setResetKey((n) => n + 1)}
        busy={busy}
        error={error}
      />

      <CrewRail crew={state.crew} onSelect={setSelected} selected={selected} />
      <Feed items={state.activity} crew={state.crew} />

      <div className="ticker">
        <span className="ticker-label">▮ FEED</span>
        <span className="ticker-text">
          {state.activity[0]?.text || 'menunggu telemetri…'}
        </span>
        <span className="ticker-target">TARGET {state.config.targetRepo}</span>
      </div>

      <div className="mobile-bar">
        <button className="btn" onClick={() => setPanel('crew')}>
          CREW
        </button>
        <button className="btn" onClick={() => setPanel('intel')}>
          INTEL
        </button>
        <button className="btn" onClick={() => setPanel('ops')}>
          OPS
        </button>
        <button className="btn" onClick={() => runAgent()} disabled={busy}>
          {busy ? '…' : 'CYCLE'}
        </button>
      </div>

      {panel && (
        <Panel
          state={state}
          tab={panel}
          setTab={setPanel}
          onClose={() => setPanel(null)}
          onRunAgent={(id) => runAgent(id)}
          onProbe={probe}
          onReset={() => {
            if (confirm('Reset seluruh state kantor? Coverage, findings, dan report akan hilang.')) control('reset')
          }}
          onRefreshCommits={async () => {
            try {
              await api('/api/commits/refresh', {})
              notify('commit log refreshed')
            } catch (err) {
              notify(err instanceof Error ? err.message : 'refresh failed')
            } finally {
              refresh()
            }
          }}
          busy={busy}
        />
      )}

      {selectedAgent && (
        <AgentModal
          agent={selectedAgent}
          state={state}
          onClose={() => setSelected('')}
          onRun={() => runAgent(selectedAgent.id)}
          busy={busy}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
