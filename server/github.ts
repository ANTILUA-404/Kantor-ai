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

export async function getFile(filePath: string): Promise<string | null> {
  if (!CONFIG.github.token) return null
  try {
    const res = await fetch(api(`/contents/${filePath}?ref=${CONFIG.github.branch}`), {
      headers: { ...headers(), Accept: 'application/vnd.github.raw' },
    })
    if (!res.ok) return null
    return await res.text()
  } catch {
    return null
  }
}

/** True when the repo already holds exactly this content at this path. */
export async function fileMatches(filePath: string, content: string): Promise<boolean> {
  const current = await getFile(filePath)
  if (current === null) return false
  return current.replace(/\r\n/g, '\n') === content.replace(/\r\n/g, '\n')
}

export interface PullRequestResult {
  ok: boolean
  url?: string
  number?: number
  branch?: string
  message: string
}

/**
 * Publish a verified patch on its own branch and open a PR against the default
 * branch. The engine repo is never modified directly by the office.
 */
export async function openPullRequest(opts: {
  branch: string
  files: RepoFile[]
  title: string
  body: string
}): Promise<PullRequestResult> {
  if (!CONFIG.github.token) return { ok: false, message: 'GITHUB_TOKEN is not set — PR skipped' }
  if (!opts.files.length) return { ok: false, message: 'nothing to propose' }

  try {
    // Idempotent: a second instance (or a restart) must not open a twin PR.
    const open = await request<Array<{ number: number; html_url: string; title: string; head: { ref: string } }>>(
      'GET',
      '/pulls?state=open&per_page=30',
    )
    const existing = open.find(
      (pr) => pr.head.ref.startsWith('anticompany/engine-') && pr.title.startsWith('engine: auto-learned'),
    )
    if (existing) {
      if (existing.head.ref === opts.branch) {
        const head = await request<{ object: { sha: string } }>('GET', `/git/ref/heads/${opts.branch}`)
        const headCommit = await request<{ tree: { sha: string } }>('GET', `/git/commits/${head.object.sha}`)
        const tree: Array<{ path: string; mode: string; type: string; sha: string }> = []
        for (const file of opts.files) {
          const blob = await request<{ sha: string }>('POST', '/git/blobs', {
            content: Buffer.from(file.content, 'utf8').toString('base64'),
            encoding: 'base64',
          })
          tree.push({ path: file.path, mode: '100644', type: 'blob', sha: blob.sha })
        }
        const nextTree = await request<{ sha: string }>('POST', '/git/trees', { base_tree: head.object.sha, tree })
        if (nextTree.sha === headCommit.tree.sha) {
          return {
            ok: true,
            url: existing.html_url,
            number: existing.number,
            branch: existing.head.ref,
            message: `PR #${existing.number} already up to date`,
          }
        }
        const next = await request<{ sha: string }>('POST', '/git/commits', {
          message: opts.title,
          tree: nextTree.sha,
          parents: [head.object.sha],
        })
        await request('PATCH', `/git/refs/heads/${opts.branch}`, { sha: next.sha, force: false })
        return {
          ok: true,
          url: existing.html_url,
          number: existing.number,
          branch: existing.head.ref,
          message: `PR #${existing.number} updated (${next.sha.slice(0, 7)})`,
        }
      }
      return {
        ok: true,
        url: existing.html_url,
        number: existing.number,
        branch: existing.head.ref,
        message: `PR #${existing.number} is already open`,
      }
    }

    const ref = await request<{ object: { sha: string } }>('GET', `/git/ref/heads/${CONFIG.github.branch}`)
    const base = ref.object.sha

    let branch = opts.branch
    try {
      await request('POST', '/git/refs', { ref: `refs/heads/${branch}`, sha: base })
    } catch {
      // The old branch may still exist after a merge; never reuse it.
      branch = `${opts.branch}-${Date.now().toString(36).slice(-4)}`
      await request('POST', '/git/refs', { ref: `refs/heads/${branch}`, sha: base })
    }

    const tree: Array<{ path: string; mode: string; type: string; sha: string }> = []
    for (const file of opts.files) {
      const blob = await request<{ sha: string }>('POST', '/git/blobs', {
        content: Buffer.from(file.content, 'utf8').toString('base64'),
        encoding: 'base64',
      })
      tree.push({ path: file.path, mode: '100644', type: 'blob', sha: blob.sha })
    }

    const newTree = await request<{ sha: string }>('POST', '/git/trees', { base_tree: base, tree })
    const commit = await request<{ sha: string }>('POST', '/git/commits', {
      message: opts.title,
      tree: newTree.sha,
      parents: [base],
    })
    await request('PATCH', `/git/refs/heads/${branch}`, { sha: commit.sha, force: true })

    const pr = await request<{ html_url: string; number: number }>('POST', '/pulls', {
      title: opts.title,
      head: branch,
      base: CONFIG.github.branch,
      body: opts.body,
    })

    return {
      ok: true,
      url: pr.html_url,
      number: pr.number,
      branch,
      message: `opened PR #${pr.number}`,
    }
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : String(err) }
  }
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
