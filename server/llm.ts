import { CONFIG } from './config.ts'

export interface LlmResult {
  text: string
  tokens: number
  model: string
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

async function callModel(model: string, system: string, user: string, maxTokens: number): Promise<LlmResult> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), CONFIG.llm.timeoutMs)
  try {
    const res = await fetch(`${CONFIG.llm.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${CONFIG.llm.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        temperature: 0.55,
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
    }
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Free routers rate-limit aggressively (429 / "cache-only admission").
 * Try the primary model twice, then each fallback once, then give up —
 * the caller degrades to a deterministic report.
 */
export async function chat(system: string, user: string, maxTokens = CONFIG.llm.maxTokens): Promise<LlmResult> {
  if (!CONFIG.llm.apiKey) throw new Error('LLM_API_KEY is not set')

  const models = [CONFIG.llm.model, ...CONFIG.llm.fallbackModels]
  let lastError: unknown = null

  for (let i = 0; i < models.length; i += 1) {
    const attempts = i === 0 ? 2 : 1
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      try {
        return await callModel(models[i], system, user, maxTokens)
      } catch (err) {
        lastError = err
        const msg = err instanceof Error ? err.message : String(err)
        const retryable = /429|500|502|503|504|timeout|aborted|fetch failed|empty/i.test(msg)
        if (!retryable) throw err
        if (attempt < attempts - 1) await sleep(2500 + attempt * 2500)
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError))
}

export async function probe(): Promise<{ ok: boolean; message: string }> {
  try {
    const res = await chat('You are a health probe. Reply with exactly: OK', 'probe', 24)
    return { ok: true, message: `${res.model} · ${res.text.slice(0, 30)}` }
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : String(err) }
  }
}
