import { CONFIG } from './config.ts'

export interface PublishResult {
  ok: boolean
  url?: string
  commit?: string
  message: string
}

export interface RepoFile {
  path: string
  content: string
}

function headers(): Record<string, string> {
  const h: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'User-Agent': 'anticompany',
    'X-GitHub-Api-Version': '2022-11-28',
  }
  if (CONFIG.github.token) h.Authorization = `Bearer ${CONFIG.github.token}`
  return h
}

const api = (p: string) => `https://api.github.com/repos/${CONFIG.github.owner}/${CONFIG.github.repo}${p}`

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(api(path), {
    method,
    headers: headers(),
    body: body ? JSON.stringify(body) : undefined,
  })
  const raw = await res.text()
  if (!res.ok) throw new Error(`GitHub ${method} ${path} → ${res.status}: ${raw.slice(0, 220)}`)
  return (raw ? JSON.parse(raw) : {}) as T
}

/**
 * One commit for the whole bundle (report + recovered artifacts) using the
 * Git Data API, so a shift never produces five separate commits.
 */
export async function publishFiles(files: RepoFile[], message: string): Promise<PublishResult> {
  if (!CONFIG.github.token) return { ok: false, message: 'GITHUB_TOKEN is not set — publish skipped' }
  if (!files.length) return { ok: false, message: 'nothing to publish' }

  try {
    const ref = await request<{ object: { sha: string } }>('GET', `/git/ref/heads/${CONFIG.github.branch}`)
    const parent = ref.object.sha

    const tree: Array<{ path: string; mode: string; type: string; sha: string }> = []
    for (const file of files) {
      const blob = await request<{ sha: string }>('POST', '/git/blobs', {
        content: Buffer.from(file.content, 'utf8').toString('base64'),
        encoding: 'base64',
      })
      tree.push({ path: file.path, mode: '100644', type: 'blob', sha: blob.sha })
    }

    const newTree = await request<{ sha: string }>('POST', '/git/trees', { base_tree: parent, tree })
    const commit = await request<{ sha: string; html_url?: string }>('POST', '/git/commits', {
      message,
      tree: newTree.sha,
      parents: [parent],
    })
    await request('PATCH', `/git/refs/heads/${CONFIG.github.branch}`, { sha: commit.sha, force: false })

    return {
      ok: true,
      commit: commit.sha,
      url: `https://github.com/${CONFIG.github.owner}/${CONFIG.github.repo}/commit/${commit.sha}`,
      message: `committed ${files.length} file(s)`,
    }
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : String(err) }
  }
}

export async function publishFile(path: string, content: string, message: string): Promise<PublishResult> {
  return publishFiles([{ path, content }], message)
}

export async function listDir(dir: string): Promise<Array<{ name: string; size: number }>> {
  if (!CONFIG.github.token) return []
  try {
    const res = await fetch(api(`/contents/${dir}?ref=${CONFIG.github.branch}`), { headers: headers() })
    if (!res.ok) return []
    const json = (await res.json()) as unknown
    if (!Array.isArray(json)) return []
    return (json as Array<{ name: string; size?: number }>).map((x) => ({ name: x.name, size: x.size || 0 }))
  } catch {
    return []
  }
}

export async function fileExists(filePath: string): Promise<boolean> {
  if (!CONFIG.github.token) return false
  try {
    const res = await fetch(api(`/contents/${filePath}?ref=${CONFIG.github.branch}`), { headers: headers() })
    return res.ok
  } catch {
    return false
  }
}

export async function recentCommits(limit = 8): Promise<Array<{ sha: string; message: string; url: string; at: number }>> {
  if (!CONFIG.github.token) return []
  try {
    const json = await request<Array<{ sha: string; html_url: string; commit: { message: string; author?: { date?: string } } }>>(
      'GET',
      `/commits?per_page=${limit}&sha=${CONFIG.github.branch}`,
    )
    return json.map((c) => ({
      sha: c.sha,
      message: c.commit.message.split('\n')[0],
      url: c.html_url,
      at: new Date(c.commit.author?.date || Date.now()).getTime(),
    }))
  } catch {
    return []
  }
}
