import { useEffect, useState } from 'react'
import { api, useOffice } from './api'
import { Hud } from './components/Hud'
import { CrewRail } from './components/CrewRail'
import { Feed } from './components/Feed'
import { Panel, type PanelTab } from './components/Panel'
import { AgentModal } from './components/AgentModal'
import { Office3D } from './scene3d/Office3D'

export default function App() {
  const { state, error, refresh } = useOffice(2500)
  const [panel, setPanel] = useState<PanelTab | null>(null)
  const [selected, setSelected] = useState('')
  const [resetKey, setResetKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const hash = window.location.hash.replace('#', '')
    if (hash === 'boss' || hash === 'intel' || hash === 'ops' || hash === 'crew' || hash === 'sys' || hash === 'engine') {
      setPanel(hash as PanelTab)
    }
    if (hash === 'allhands') {
      void allHands()
    }
  }, [])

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

  const allHands = async () => {
    try {
      const res = await api<{ ok: boolean; message: string }>('/api/cycle/all', {})
      notify(res.message)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'dispatch failed')
    } finally {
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

  const setModel = async (agentId: string, provider: string, model: string) => {
    try {
      await api(`/api/agents/${agentId}/model`, { provider, model }, 'PATCH')
      notify(`${agentId} → ${model}`)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'model switch failed')
    } finally {
      refresh()
    }
  }

  const cleanCache = async () => {
    try {
      const res = await api<{ removedFiles: number; freedBytes: number }>('/api/maintenance/clean', {})
      notify(`cache cleaned · ${res.removedFiles} file · ${Math.round(res.freedBytes / 1024)}KB`)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'clean failed')
    } finally {
      refresh()
    }
  }

  const markRead = async (id?: string) => {
    try {
      await api('/api/worklogs/read', id ? { id } : {})
    } catch {
      /* non-critical */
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
          <div className="boot-logo">ANTICOMPANY</div>
          <div className="boot-bar">
            <span />
          </div>
          <div className="boot-text">ANTICOMPANY · ESTABLISHING UPLINK TO LEVEL −3…</div>
          {error && <div className="boot-err">{error}</div>}
        </div>
      </div>
    )
  }

  const selectedAgent = state.crew.find((a) => a.id === selected)

  return (
    <div className="app">
      <div className="scene">
        <Office3D
          crew={state.crew}
          unread={state.worklogs.filter((w) => !w.read).length}
          onSelect={(id) => {
            if (id === 'boss') setPanel('boss')
            else setSelected(id)
          }}
          resetKey={resetKey}
        />
      </div>

      <div className="scene-frame">
        <i />
        <i />
        <i />
        <i />
        <div className="scene-label">
          <b>LEVEL −3</b> DEOBF BAY · {state.crew.length} STATIONS
        </div>
        <div className="scene-legend">
          <span>
            <i /> ONLINE
          </span>
          <span>DRAG · ORBIT</span>
          <span>SCROLL · ZOOM</span>
        </div>
      </div>

      <div className="fx-scanlines" />
      <div className="fx-vignette" />
      <div className="fx-grain" />

      <Hud
        state={state}
        onPanel={() => setPanel('crew')}
        onBoss={() => setPanel('boss')}
        unread={state.worklogs.filter((w) => !w.read).length}
        onTogglePause={() => control(state.paused ? 'resume' : 'pause')}
        onCycle={() => runAgent()}
        onAllHands={allHands}
        onResetView={() => setResetKey((n) => n + 1)}
        busy={busy}
        error={error}
      />

      <CrewRail crew={state.crew} onSelect={setSelected} selected={selected} />
      <Feed items={state.activity} crew={state.crew} />

      <div className="ticker">
        <span className="ticker-label">FEED</span>
        <span className="ticker-text">{state.activity[0]?.text || 'menunggu telemetri…'}</span>
        <span className="ticker-target">
          <span>
            ENGINE <b>v{state.engineVersion}</b>
          </span>
          <span>
            VM <b>{state.ir?.vmFiles ?? 0}</b>
          </span>
          <span>
            OPCODE <b>{state.ir?.opcodeTables ?? 0}</b>
          </span>
          <span>
            TARGET <b>{state.config.targetRepo}</b>
          </span>
        </span>
      </div>

      <div className="mobile-bar">
        <button className="btn" onClick={() => setPanel('boss')}>
          LAPORAN
        </button>
        <button className="btn" onClick={() => setPanel('crew')}>
          CREW
        </button>
        <button className="btn" onClick={() => setPanel('intel')}>
          INTEL
        </button>
        <button className="btn" onClick={() => setPanel('ops')}>
          OPS
        </button>
        <button className="btn" onClick={() => setPanel('engine')}>
          ENGINE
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
          onSetModel={setModel}
          onMarkRead={markRead}
          onClean={cleanCache}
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
          onSetModel={setModel}
          busy={busy}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
