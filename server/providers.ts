import { CONFIG } from './config.ts'

export interface ProviderConfig {
  id: string
  name: string
  baseUrl: string
  apiKey: string
  core: boolean
}

export interface ModelOption {
  provider: string
  providerName: string
  model: string
  free: boolean
  core: boolean
}

const PROVIDERS: ProviderConfig[] = [
  {
    id: 'antilua',
    name: 'ANTILUA CORE',
    baseUrl: (process.env.ANTILUA_BASE_URL || CONFIG.llm.baseUrl).replace(/\/+$/, ''),
    apiKey: process.env.ANTILUA_API_KEY || CONFIG.llm.apiKey,
    core: true,
  },
  {
    id: 'antipremium',
    name: 'ANTIPREMIUM',
    baseUrl: (process.env.ANTIPREMIUM_BASE_URL || '').replace(/\/+$/, ''),
    apiKey: process.env.ANTIPREMIUM_API_KEY || '',
    core: false,
  },
].filter((p) => p.baseUrl && p.apiKey)

export function getProviders(): ProviderConfig[] {
  return PROVIDERS
}

export function getProvider(id: string): ProviderConfig | undefined {
  return PROVIDERS.find((p) => p.id === id) || PROVIDERS.find((p) => p.core) || PROVIDERS[0]
}

export function coreProvider(): ProviderConfig | undefined {
  return PROVIDERS.find((p) => p.core) || PROVIDERS[0]
}

export function coreModel(): string {
  return CONFIG.llm.model
}

let cache: { at: number; models: ModelOption[] } | null = null

export async function listModels(force = false): Promise<ModelOption[]> {
  if (!force && cache && Date.now() - cache.at < 5 * 60_000) return cache.models

  const out: ModelOption[] = []
  for (const provider of PROVIDERS) {
    try {
      const res = await fetch(`${provider.baseUrl}/models`, {
        headers: { Authorization: `Bearer ${provider.apiKey}` },
        signal: AbortSignal.timeout(15000),
      })
      if (!res.ok) continue
      const json = (await res.json()) as { data?: Array<{ id?: string }> }
      for (const item of json.data || []) {
        const model = item.id
        if (!model || /embed|whisper|tts|dall|image|audio|rerank/i.test(model)) continue
        out.push({
          provider: provider.id,
          providerName: provider.name,
          model,
          free: /free/i.test(model),
          core: provider.core,
        })
      }
    } catch {
      /* provider offline — other providers still list */
    }
  }

  if (!out.length) {
    // Provider listing blocked: still let the operator pick the configured model.
    for (const provider of PROVIDERS) {
      out.push({
        provider: provider.id,
        providerName: provider.name,
        model: provider.core ? CONFIG.llm.model : '',
        free: true,
        core: provider.core,
      })
    }
  }

  out.sort((a, b) => {
    if (a.core !== b.core) return a.core ? -1 : 1
    if (a.free !== b.free) return a.free ? -1 : 1
    return a.model.localeCompare(b.model)
  })
  cache = { at: Date.now(), models: out }
  return out
}

export function invalidateModels() {
  cache = null
}
