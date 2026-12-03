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
  if (lower.includes('corpus')) score -= 40
  if (lower.includes('_recovery')) score -= 25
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

class GithubSource implements Source {
  mode = 'github' as const
  label: string
  private cache = new Map<string, string>()
  private tree: FileMeta[] | null = null

  constructor() {
    this.label = `github:${CONFIG.github.owner}/${CONFIG.github.repo}@${CONFIG.github.branch}`
  }

  private headers(): Record<string, string> {
    const h: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'kantor-ai',
      'X-GitHub-Api-Version': '2022-11-28',
    }
    if (CONFIG.github.token) h.Authorization = `Bearer ${CONFIG.github.token}`
    return h
  }

  private api(pathname: string): string {
    return `https://api.github.com/repos/${CONFIG.github.owner}/${CONFIG.github.repo}${pathname}`
  }

  async listCodeFiles(): Promise<FileMeta[]> {
    if (this.tree) return this.tree
    const res = await fetch(this.api(`/git/trees/${CONFIG.github.branch}?recursive=1`), { headers: this.headers() })
    if (!res.ok) throw new Error(`GitHub tree ${res.status}: ${(await res.text()).slice(0, 180)}`)
    const json = (await res.json()) as { tree?: Array<{ path: string; type: string; size?: number }> }
    const files: FileMeta[] = []
    for (const node of json.tree || []) {
      if (node.type !== 'blob') continue
      const ext = extOf(node.path)
      if (!CODE_EXT.has(ext)) continue
      const size = node.size || 0
      if (size === 0 || size > CONFIG.maxFileBytes) continue
      const segments = node.path.split('/')
      if (segments.some((s) => SKIP_DIRS.has(s))) continue
      files.push({ path: node.path, size, ext })
    }
    this.tree = files.sort(
      (a, b) => priorityOf(b.path) - priorityOf(a.path) || a.path.localeCompare(b.path),
    )
    return this.tree
  }

  async readFile(file: string): Promise<string> {
    const cached = this.cache.get(file)
    if (cached !== undefined) return cached
    const res = await fetch(this.api(`/contents/${encodeURIComponent(file).replace(/%2F/g, '/')}?ref=${CONFIG.github.branch}`), {
      headers: { ...this.headers(), Accept: 'application/vnd.github.raw' },
    })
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
  if (local && fs.existsSync(local)) {
    cached = new LocalSource(local)
  } else if (CONFIG.github.token || true) {
    cached = new GithubSource()
  } else {
    cached = {
      mode: 'none',
      label: 'no source',
      listCodeFiles: async () => [],
      readFile: async () => '',
    }
  }
  return cached
}

export function resetSource() {
  cached = null
}
