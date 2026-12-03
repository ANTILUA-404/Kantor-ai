import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import type { AgentView, ModelOption } from '../types'

export function ModelSelect({
  agent,
  onSave,
}: {
  agent: AgentView
  onSave: (agentId: string, provider: string, model: string) => void
}) {
  const [models, setModels] = useState<ModelOption[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let alive = true
    api<{ models: ModelOption[] }>('/api/models')
      .then((res) => {
        if (alive) setModels(res.models || [])
      })
      .catch(() => {
        if (alive) setModels([])
      })
    return () => {
      alive = false
    }
  }, [])

  const grouped = useMemo(() => {
    const map = new Map<string, { name: string; core: boolean; items: ModelOption[] }>()
    for (const option of models) {
      const entry = map.get(option.provider) || { name: option.providerName, core: option.core, items: [] }
      entry.items.push(option)
      map.set(option.provider, entry)
    }
    return [...map.entries()]
  }, [models])

  const current = `${agent.model.provider}|${agent.model.model}`

  return (
    <label className="model-select">
      <span className="model-label">
        MODEL {agent.model.provider === 'antilua' ? <em className="core-tag">CORE</em> : null}
      </span>
      <select
        className="select model-input"
        value={current}
        disabled={saving}
        onChange={async (event) => {
          const [provider, ...rest] = event.target.value.split('|')
          const model = rest.join('|')
          setSaving(true)
          try {
            await api(`/api/agents/${agent.id}/model`, { provider, model }, 'PATCH')
            onSave(agent.id, provider, model)
          } finally {
            setSaving(false)
          }
        }}
      >
        {!models.length && <option value={current}>{agent.model.model}</option>}
        {grouped.map(([providerId, group]) => (
          <optgroup key={providerId} label={`${group.name}${group.core ? ' · CORE' : ''}`}>
            {group.items.map((option) => (
              <option key={`${option.provider}|${option.model}`} value={`${option.provider}|${option.model}`}>
                {option.model}
                {option.free ? ' · free' : ''}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  )
}
