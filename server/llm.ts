import { CONFIG } from './config.ts'
import { coreModel, getProvider, type ProviderConfig } from './providers.ts'

export interface LlmResult {
  text: string
  tokens: number
  model: string
  provider: string
}

export interface ChatOptions {
  providerId?: string
  model?: string
  maxTokens?: number
}

interface ChatResponse {
  choices?: Array<{
    message?: { content?: string | null; reasoning_content?: string | null }
    finish_reason?: string
  }>
  usage?: { total_tokens?: number }
  model?: string
  error?: { message?: string }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function callModel(
  provider: ProviderConfig,
  model: string,
  system: string,
  user: string,
  maxTokens: number,
): Promise<LlmResult> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), CONFIG.llm.timeoutMs)
  try {
    const res = await fetch(`${provider.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${provider.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        temperature: 0.5,
        top_p: 0.9,
        max_tokens: maxTokens,
        stream: false,
      }),
      signal: controller.signal,
    })

    const raw = await res.text()
    if (!res.ok) throw new Error(`LLM ${res.status}: ${raw.slice(0, 200)}`)

    let json: ChatResponse
    try {
      json = JSON.parse(raw) as ChatResponse
    } catch {
      throw new Error(`LLM returned non-JSON: ${raw.slice(0, 160)}`)
    }
    const message = json.choices?.[0]?.message
    const text = (message?.content || '').trim() || (message?.reasoning_content || '').trim()
    if (!text) throw new Error('LLM returned an empty message')
    return {
      text,
      tokens: json.usage?.total_tokens || Math.ceil((system.length + user.length + text.length) / 4),
      model: json.model || model,
      provider: provider.id,
    }
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Every employee can run a different model. Free routers rate-limit hard
 * (429 / "cache-only admission"), so we retry the chosen model, then fall
 * back to the core ANTILUA model before degrading to a deterministic report.
 */
export async function chat(system: string, user: string, options: ChatOptions = {}): Promise<LlmResult> {
  const provider = getProvider(options.providerId || '')
  if (!provider) throw new Error('no LLM provider configured')
  const primaryModel = options.model || (provider.core ? coreModel() : coreModel())
  const maxTokens = options.maxTokens || CONFIG.llm.maxTokens

  const attempts: Array<{ provider: ProviderConfig; model: string; tries: number }> = [
    { provider, model: primaryModel, tries: 2 },
  ]
  for (const fallback of CONFIG.llm.fallbackModels) {
    if (fallback !== primaryModel) attempts.push({ provider, model: fallback, tries: 1 })
  }
  const core = getProvider('antilua') || provider
  if (core.id !== provider.id || primaryModel !== coreModel()) {
    attempts.push({ provider: core, model: coreModel(), tries: 1 })
  }

  let lastError: unknown = null
  for (const attempt of attempts) {
    for (let i = 0; i < attempt.tries; i += 1) {
      try {
        return await callModel(attempt.provider, attempt.model, system, user, maxTokens)
      } catch (err) {
        lastError = err
        const msg = err instanceof Error ? err.message : String(err)
        const retryable = /429|500|502|503|504|timeout|aborted|fetch failed|empty|capacity/i.test(msg)
        if (!retryable) break
        if (i < attempt.tries - 1) await sleep(2000 + i * 2500)
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError))
}

export async function probe(providerId?: string, model?: string): Promise<{ ok: boolean; message: string }> {
  try {
    const res = await chat('You are a health probe. Reply with exactly: OK', 'probe', {
      providerId,
      model,
      maxTokens: 24,
    })
    return { ok: true, message: `${res.provider}/${res.model} · ${res.text.slice(0, 30)}` }
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : String(err) }
  }
}
