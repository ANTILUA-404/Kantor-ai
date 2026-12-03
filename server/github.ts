import { CONFIG } from './config.ts'

export interface PublishResult {
  ok: boolean
  url?: string
  commit?: string
  path: string
  message: string
}

function headers(): Record<string, string> {
  const h: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'User-Agent': 'kantor-ai',
    'X-GitHub-Api-Version': '2022-11-28',
  }
  if (CONFIG.github.token) h.Authorization = `Bearer ${CONFIG.github.token}`
  return h
}

const api = (p: string) =>
  `https://api.github.com/repos/${CONFIG.github.owner}/${CONFIG.github.repo}${p}`

async function getSha(filePath: string): Promise<string | null> {
  const res = await fetch(api(`/contents/${filePath}?ref=${CONFIG.github.branch}`), { headers: headers() })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`GitHub lookup ${res.status} for ${filePath}`)
  const json = (await res.json()) as { sha?: string }
  return json.sha || null
}

export async function publishFile(
  filePath: string,
  content: string,
  commitMessage: string,
): Promise<PublishResult> {
  if (!CONFIG.github.token) {
    return { ok: false, path: filePath, message: 'GITHUB_TOKEN is not set — publish skipped' }
  }
  try {
    const sha = await getSha(filePath)
    const body: Record<string, unknown> = {
      message: commitMessage,
      content: Buffer.from(content, 'utf8').toString('base64'),
      branch: CONFIG.github.branch,
    }
    if (sha) body.sha = sha

    const res = await fetch(api(`/contents/${filePath}`), {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify(body),
    })
    const raw = await res.text()
    if (!res.ok) {
      return {
        ok: false,
        path: filePath,
        message: `GitHub PUT ${res.status}: ${raw.slice(0, 200)}`,
      }
    }
    const json = JSON.parse(raw) as {
      content?: { html_url?: string; path?: string }
      commit?: { sha?: string; html_url?: string }
    }
    return {
      ok: true,
      path: filePath,
      url: json.content?.html_url,
      commit: json.commit?.sha,
      message: `${sha ? 'updated' : 'created'} ${filePath}`,
    }
  } catch (err) {
    return { ok: false, path: filePath, message: err instanceof Error ? err.message : String(err) }
  }
}

export async function recentCommits(limit = 8): Promise<Array<{ sha: string; message: string; url: string; at: number }>> {
  if (!CONFIG.github.token) return []
  const res = await fetch(api(`/commits?per_page=${limit}&sha=${CONFIG.github.branch}`), { headers: headers() })
  if (!res.ok) return []
  const json = (await res.json()) as Array<{
    sha: string
    html_url: string
    commit: { message: string; author?: { date?: string } }
  }>
  return json.map((c) => ({
    sha: c.sha,
    message: c.commit.message.split('\n')[0],
    url: c.html_url,
    at: new Date(c.commit.author?.date || Date.now()).getTime(),
  }))
}
