import fs from 'node:fs'
import path from 'node:path'

/** Minimal .env loader so the server works the same locally and on Railway. */
function loadDotEnv() {
  for (const name of ['.env', '.env.local']) {
    const file = path.join(process.cwd(), name)
    if (!fs.existsSync(file)) continue
    const raw = fs.readFileSync(file, 'utf8')
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const eq = trimmed.indexOf('=')
      if (eq === -1) continue
      const key = trimmed.slice(0, eq).trim()
      let value = trimmed.slice(eq + 1).trim()
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1)
      }
      if (!(key in process.env)) process.env[key] = value
    }
  }
}

loadDotEnv()

const target = (process.env.TARGET_REPO || 'ANTILUA-404/ANTILUA-DEOBFUSCATOR').split('/')

export const CONFIG = {
  port: Number(process.env.PORT || 3001),
  host: process.env.HOST || '0.0.0.0',
  dataDir: process.env.DATA_DIR || path.join(process.cwd(), 'data'),
  cycleMs: Number(process.env.AGENT_CYCLE_MS || 45000),
  autorun: process.env.AGENT_AUTORUN !== '0',
  batchFiles: Number(process.env.AGENT_BATCH_FILES || 6),
  maxFileBytes: Number(process.env.MAX_FILE_BYTES || 150000),
  publishMinIntervalMs: Number(process.env.PUBLISH_MIN_INTERVAL_MS || 1800000),
  localProjectPath: process.env.LOCAL_PROJECT_PATH || '',
  corpusPath: process.env.CORPUS_PATH || '',
  llm: {
    baseUrl: (process.env.LLM_BASE_URL || 'https://api.tokenrouter.com/v1').replace(/\/+$/, ''),
    apiKey: process.env.LLM_API_KEY || '',
    model: process.env.LLM_MODEL || 'deepseek/deepseek-v4.1-flash-1017-free',
    fallbackModels: (process.env.LLM_FALLBACK_MODELS || 'deepseek/deepseek-v4.1-flash:free')
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean),
    maxTokens: Number(process.env.LLM_MAX_TOKENS || 1100),
    timeoutMs: Number(process.env.LLM_TIMEOUT_MS || 90000),
  },
  github: {
    token: process.env.GITHUB_TOKEN || '',
    owner: target[0] || 'ANTILUA-404',
    repo: target[1] || 'ANTILUA-DEOBFUSCATOR',
    branch: process.env.GITHUB_BRANCH || 'main',
    reportsDir: process.env.GITHUB_REPORTS_DIR || 'reports',
  },
}

export const ENGINE_VERSION = '2.0.1'

export const TARGET_REPO = `${CONFIG.github.owner}/${CONFIG.github.repo}`

export function ensureDirs() {
  for (const dir of [CONFIG.dataDir, path.join(CONFIG.dataDir, 'reports'), path.join(CONFIG.dataDir, 'cache')]) {
    fs.mkdirSync(dir, { recursive: true })
  }
}
