import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { CONFIG } from './config.ts'
import type { FileMeta } from './types.ts'

const CODE_EXT = new Set([
  '.py', '.lua', '.luau', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx',
  '.go', '.rs', '.c', '.h', '.cpp', '.hpp', '.java', '.rb', '.php', '.sh', '.cs',
])

const SKIP_DIRS = new Set([
  'node_modules', '.git', '.venv', 'venv', '__pycache__', 'dist', 'build', 'data',
  '.next', '.cache', 'target', 'vendor', '.workbuddy-ai',
])

const PRIORITY_DIRS = [
  'antilua', 'detector', 'obfuscators', 'engines_ext', 'luaobfuscator', 'goofyscator',
  'funnyib1', 'LuaObfuscator-Deobfuscator', 'src', 'server', 'core', 'tools',
]

export interface Source {
  mode: 'local' | 'github' | 'none'
  label: string
  listCodeFiles(): Promise<FileMeta[]>
  readFile(file: string): Promise<string>
}

function extOf(file: string): string {
  return path.extname(file).toLowerCase()
}

function priorityOf(file: string): number {
  const lower = file.toLowerCase()
  let score = 0
  for (let i = 0; i < PRIORITY_DIRS.length; i += 1) {
    if (lower.startsWith(`${PRIORITY_DIRS[i].toLowerCase()}/`)) score += (PRIORITY_DIRS.length - i) * 10
  }
  if (lower.includes('corpus')) score += 150
  if (lower.includes('_recovery')) score -= 5
  if (lower.includes('test')) score -= 10
  if (lower.endsWith('.luau')) score += 3
  return score
}

/* ------------------------------------------------------------------ local */

class LocalSource implements Source {
  mode = 'local' as const
  label: string

  constructor(private root: string) {
    this.label = `local:${root}`
  }

  async listCodeFiles(): Promise<FileMeta[]> {
    const out: FileMeta[] = []
    const walk = async (dir: string, depth: number) => {
      if (depth > 6 || out.length > 4000) return
      let entries: fs.Dirent[]
      try {
        entries = await fsp.readdir(dir, { withFileTypes: true })
      } catch {
        return
      }
      for (const entry of entries) {
        if (entry.name.startsWith('.') && entry.name !== '.env.example') continue
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) {
          if (SKIP_DIRS.has(entry.name)) continue
          await walk(full, depth + 1)
        } else if (entry.isFile() && CODE_EXT.has(extOf(entry.name))) {
          try {
            const stat = await fsp.stat(full)
            if (stat.size === 0 || stat.size > CONFIG.maxFileBytes) continue
            out.push({
              path: path.relative(this.root, full).split(path.sep).join('/'),
              size: stat.size,
              ext: extOf(entry.name),
            })
          } catch {
            /* ignore */
          }
        }
      }
    }
    await walk(this.root, 0)
    return out.sort((a, b) => priorityOf(b.path) - priorityOf(a.path) || a.path.localeCompare(b.path))
  }

  async readFile(file: string): Promise<string> {
    const resolved = path.resolve(this.root, file)
    if (!resolved.startsWith(path.resolve(this.root))) throw new Error(`path escape blocked: ${file}`)
    return fsp.readFile(resolved, 'utf8')
  }
}

/* ----------------------------------------------------------------- github */

interface RepoInfo {
  default_branch?: string
  private?: boolean
  size?: number
  message?: string
}

class GithubSource implements Source {
  mode = 'github' as const
  label: string
  private cache = new Map<string, string>()
  private tree: FileMeta[] | null = null
  private branch: string | null = null
  private info: RepoInfo | null = null

  constructor() {
    this.label = `github:${CONFIG.github.owner}/${CONFIG.github.repo}`
  }

  private headers(): Record<string, string> {
    const h: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'anticompany',
      'X-GitHub-Api-Version': '2022-11-28',
    }
    if (CONFIG.github.token) h.Authorization = `Bearer ${CONFIG.github.token}`
    return h
  }

  private api(pathname: string): string {
    return `https://api.github.com/repos/${CONFIG.github.owner}/${CONFIG.github.repo}${pathname}`
  }

  private async repoInfo(): Promise<RepoInfo | null> {
    if (this.info) return this.info
    try {
      const res = await fetch(this.api(''), { headers: this.headers() })
      if (res.ok) this.info = (await res.json()) as RepoInfo
    } catch {
      /* offline — caller falls back to the configured branch */
    }
    return this.info
  }

  private async candidates(): Promise<string[]> {
    const refs = [CONFIG.github.branch]
    const info = await this.repoInfo()
    if (info?.default_branch && !refs.includes(info.default_branch)) refs.push(info.default_branch)
    return refs
  }

  private async fromTree(ref: string): Promise<FileMeta[] | null> {
    const res = await fetch(this.api(`/git/trees/${encodeURIComponent(ref)}?recursive=1`), {
      headers: this.headers(),
    })
    if (res.status === 404 || res.status === 409 || res.status === 422) return null
    if (!res.ok) throw new Error(`GitHub tree ${res.status} for ${ref}: ${(await res.text()).slice(0, 160)}`)
    const json = (await res.json()) as { tree?: Array<{ path: string; type: string; size?: number }> }
    const files: FileMeta[] = []
    for (const node of json.tree || []) {
      if (node.type !== 'blob') continue
      const ext = extOf(node.path)
      if (!CODE_EXT.has(ext)) continue
      const size = node.size || 0
      if (size === 0 || size > CONFIG.maxFileBytes) continue
      if (node.path.split('/').some((s) => SKIP_DIRS.has(s))) continue
      files.push({ path: node.path, size, ext })
    }
    this.branch = ref
    return files.sort((a, b) => priorityOf(b.path) - priorityOf(a.path) || a.path.localeCompare(b.path))
  }

  /** Last resort: walk the contents API when the tree endpoint is unavailable. */
  private async fromContents(ref: string): Promise<FileMeta[]> {
    const out: FileMeta[] = []
    const walk = async (dir: string, depth: number) => {
      if (depth > 5 || out.length > 3000) return
      const encoded = encodeURIComponent(dir).replace(/%2F/g, '/')
      const res = await fetch(this.api(`/contents/${encoded}?ref=${encodeURIComponent(ref)}`), {
        headers: this.headers(),
      })
      if (!res.ok) return
      const json = (await res.json()) as unknown
      if (!Array.isArray(json)) return
      for (const item of json as Array<{ type: string; name: string; path: string; size?: number }>) {
        if (item.type === 'dir') {
          if (SKIP_DIRS.has(item.name)) continue
          await walk(item.path, depth + 1)
        } else if (item.type === 'file') {
          const ext = extOf(item.name)
          if (!CODE_EXT.has(ext)) continue
          const size = item.size || 0
          if (!size || size > CONFIG.maxFileBytes) continue
          out.push({ path: item.path, size, ext })
        }
      }
    }
    await walk('', 0)
    this.branch = ref
    return out.sort((a, b) => priorityOf(b.path) - priorityOf(a.path) || a.path.localeCompare(b.path))
  }

  async listCodeFiles(): Promise<FileMeta[]> {
    if (this.tree) return this.tree
    const refs = await this.candidates()
    for (const ref of refs) {
      const files = await this.fromTree(ref)
      if (files && files.length) {
        this.tree = files
        return files
      }
    }
    for (const ref of refs) {
      const files = await this.fromContents(ref)
      if (files.length) {
        this.tree = files
        return files
      }
    }
    const info = await this.repoInfo()
    throw new Error(
      `no readable code in ${CONFIG.github.owner}/${CONFIG.github.repo} (refs tried: ${refs.join(', ')}, default: ${info?.default_branch || 'unknown'}, size: ${info?.size ?? '?'}KB)`,
    )
  }

  async readFile(file: string): Promise<string> {
    const cached = this.cache.get(file)
    if (cached !== undefined) return cached
    const ref = this.branch || CONFIG.github.branch
    const encoded = encodeURIComponent(file).replace(/%2F/g, '/')
    let res = await fetch(this.api(`/contents/${encoded}?ref=${encodeURIComponent(ref)}`), {
      headers: { ...this.headers(), Accept: 'application/vnd.github.raw' },
    })
    if (res.status === 404 && ref !== CONFIG.github.branch) {
      res = await fetch(this.api(`/contents/${encoded}?ref=${encodeURIComponent(CONFIG.github.branch)}`), {
        headers: { ...this.headers(), Accept: 'application/vnd.github.raw' },
      })
    }
    if (!res.ok) throw new Error(`GitHub read ${res.status} for ${file}`)
    const text = await res.text()
    this.cache.set(file, text)
    if (this.cache.size > 80) {
      const first = this.cache.keys().next().value
      if (first) this.cache.delete(first)
    }
    return text
  }
}

/* ---------------------------------------------------------------- factory */

let cached: Source | null = null

export function getSource(): Source {
  if (cached) return cached
  const local = CONFIG.localProjectPath
  cached = local && fs.existsSync(local) ? new LocalSource(local) : new GithubSource()
  return cached
}

export function resetSource() {
  cached = null
}
