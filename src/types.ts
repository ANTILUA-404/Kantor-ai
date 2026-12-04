export type AgentState = 'idle' | 'working' | 'publishing' | 'blocked' | 'offline'
export type Severity = 'info' | 'low' | 'medium' | 'high' | 'critical'

export interface ModelOption {
  provider: string
  providerName: string
  model: string
  free: boolean
  core: boolean
}

export interface AgentModel {
  provider: string
  model: string
}

export interface Worklog {
  id: string
  agentId: string
  at: number
  kind: 'scan' | 'brief' | 'publish' | 'research' | 'engine' | 'qa'
  title: string
  summary: string
  files: string[]
  findings: number
  decoded: number
  payloads: number
  artifacts: string[]
  tokens: number
  model: string
  durationMs: number
  read: boolean
  reportId?: string
}

export interface AgentView {
  id: string
  model: AgentModel
  codename: string
  role: string
  skill: string
  color: string
  accent: string
  station: { x: number; z: number; rot: number }
  bio: string
  duties: string[]
  state: AgentState
  task: string
  detail: string
  cycles: number
  tokens: number
  findings: number
  lastActionAt: number | null
}

export interface Finding {
  id: string
  agentId: string
  file: string
  line: number
  kind: string
  severity: Severity
  evidence: string
  note: string
  at: number
}

export interface Report {
  id: string
  title: string
  agentId: string
  at: number
  summary: string
  markdown: string
  files: string[]
  findings: number
  engine: 'llm' | 'fallback'
  category?: 'intel' | 'research'
  decoded: number
  artifacts: string[]
  published: boolean
  url?: string
  commit?: string
  path?: string
}

export interface CommitInfo {
  sha: string
  message: string
  url: string
  at: number
  files: string[]
}

export interface ActivityItem {
  id: string
  at: number
  agentId: string
  kind: 'scan' | 'report' | 'publish' | 'system' | 'error' | 'llm'
  level: 'info' | 'warn' | 'error' | 'good'
  text: string
}

export interface OfficeState {
  bootedAt: number
  engineVersion: string
  paused: boolean
  agents: Record<string, Partial<AgentView>>
  findings: Finding[]
  reports: Report[]
  worklogs: Worklog[]
  ir: IrSummary
  patterns: PatternSummary
  lab: LabState
  verification: VerificationSummary | null
  research: {
    enabled: string[]
    corpus: string
    lastBenchmark: null | {
      at: number
      files: number
      totalStrings: number
      ms: number
      families: Array<{ family: string; files: number; strings: number; zeroFiles: number; coverage?: number | null; rebuilt?: number }>
    }
    lastRecovery: null | {
      at: number
      overallCoverage: number | null
      filesMeasured: number
      filesRebuilt: number
      assembled: number
      families: Array<{ family: string; coverage: number | null; files: number; rebuilt: number }>
    }
    lastClassifier: null | {
      at: number
      samples: number
      accuracy: number
      perFamily: Array<{ family: string; precision: number; recall: number; support: number }>
      topFeatures: Array<{ name: string; score: number }>
    }
    trials: Array<{ strategy: string; extra: number; filesImproved: number; verdict: string }>
    model: unknown
    notes: string[]
    proposal: null | {
      id: string
      at: number
      status: 'verified' | 'rejected' | 'published'
      branch: string
      title: string
      reason?: string
      contentHash?: string
      qa?: {
        approved: boolean
        at: number
        summary: string
        added: number
        removed: number
        checks: Array<{ id: string; label: string; ok: boolean; detail: string }>
      }
      prUrl?: string
      prNumber?: number
      metrics: { samples: number; literals: number; identifiers: number; tests: number; ms: number }
    }
  }
  commits: CommitInfo[]
  activity: ActivityItem[]
  coverage: { totalFiles: number; analyzed: string[]; lastSyncAt: number | null; source: string }
  stats: {
    cycles: number
    tokens: number
    scans: number
    published: number
    llmOk: number
    llmFail: number
  }
  llm: { status: string; model: string; lastError: string | null; lastAt: number | null }
  target: { owner: string; repo: string; branch: string; mode: string; path: string | null }
}

export interface CacheStats {
  bytes: number
  files: number
  artifacts: number
  reportFiles: number
  reports: number
  worklogs: number
  findings: number
  activity: number
  lastCleanAt: number | null
  lastFreedBytes: number
}

export interface IrSummary {
  files: number
  vmFiles: number
  opcodeTables: number
  handlers: number
  verified: number
  avgFeasibility: number
  families: string[]
  updatedAt: number | null
}

export interface VerificationSummary {
  at: number
  source: string
  pairs: number
  avgScore: number
  exact: number
  fallbacks: number
  results: Array<{
    pair: string
    engine: string
    rc: number | null
    seconds: number
    score: number
    tokenF1: number
    lineCoverage: number
    lengthRatio: number
    exact: boolean
    fallback?: boolean
    fallbackReason?: string
    outputBytes: number
    referenceBytes: number
  }>
}

export interface LabEntry {
  id: string
  at: number
  experimentId: string
  title: string
  hypothesis: string
  result: { metric: string; baseline: number; result: number; delta: number; verdict: string; evidence: string[] }
  verdict: 'win' | 'flat' | 'loss'
}

export interface LabState {
  entries: LabEntry[]
  wins: number
  updatedAt: number | null
}

export interface PatternSummary {
  total: number
  families: Array<{ family: string; samples: number; recovered: number; best: string; score: number; methods: string[] }>
  updatedAt: number | null
}

export interface PublicState extends OfficeState {
  cache: CacheStats
  crew: AgentView[]
  uptimeMs: number
  config: {
    hasGithubToken: boolean
    hasLlmKey: boolean
    model: string
    targetRepo: string
    cycleMs: number
    autorun: boolean
  }
}
