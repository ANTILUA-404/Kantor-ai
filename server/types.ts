export type AgentState = 'idle' | 'working' | 'publishing' | 'blocked' | 'offline'

export type Severity = 'info' | 'low' | 'medium' | 'high' | 'critical'

export interface Vec2 {
  x: number
  z: number
}

export interface AgentDef {
  id: string
  codename: string
  role: string
  skill: string
  color: string
  accent: string
  station: Vec2 & { rot: number }
  bio: string
  duties: string[]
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

export interface AgentView extends AgentDef {
  model: AgentModel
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

export interface FileMeta {
  path: string
  size: number
  ext: string
}

export interface ScanResult {
  file: string
  lines: number
  score: number
  findings: Finding[]
  metrics: {
    loc: number
    sloc: number
    comments: number
    strings: number
    maxLine: number
    hexBlobs: number
    entropy: number
  }
}

export interface Coverage {
  totalFiles: number
  analyzed: string[]
  lastScanned: Record<string, number>
  lastSyncAt: number | null
  source: 'local' | 'github' | 'none'
}

export interface EngineMetrics {
  samples: number
  literals: number
  identifiers: number
  tests: number
  ms: number
}

export interface EngineProposal {
  id: string
  at: number
  signature: string
  status: 'verified' | 'rejected' | 'published'
  branch: string
  title: string
  body: string
  metrics: EngineMetrics
  contentHash?: string
  qa?: import('./qa.ts').QaReview
  reason?: string
  attempts?: number
  prUrl?: string
  prNumber?: number
}

export interface ResearchState {
  enabled: string[]
  corpus: string
  lastBenchmark: import('./research.ts').Benchmark | null
  lastClassifier: import('./research.ts').ClassifierResult | null
  lastRecovery: import('./recovery.ts').RecoveryScore | null
  proposal: EngineProposal | null
  trials: import('./research.ts').StrategyTrial[]
  model: import('./research.ts').ResearchModel | null
  notes: string[]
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

export interface LabResult {
  metric: string
  baseline: number
  result: number
  delta: number
  verdict: 'win' | 'flat' | 'loss'
  evidence: string[]
}

export interface LabEntry {
  id: string
  at: number
  experimentId: string
  title: string
  hypothesis: string
  result: LabResult
  verdict: 'win' | 'flat' | 'loss'
}

export interface LabState {
  entries: LabEntry[]
  wins: number
  updatedAt: number | null
}

export interface PatternFamily {
  family: string
  samples: number
  recovered: number
  best: string
  score: number
  methods: string[]
}

export interface PatternSummary {
  total: number
  families: PatternFamily[]
  updatedAt: number | null
}

export interface OfficeState {
  bootedAt: number
  engineVersion: string
  paused: boolean
  agents: Record<string, Omit<AgentView, keyof AgentDef> & { id: string }>
  findings: Finding[]
  reports: Report[]
  worklogs: Worklog[]
  research: ResearchState
  ir: IrSummary
  patterns: PatternSummary
  lab: LabState
  commits: CommitInfo[]
  activity: ActivityItem[]
  coverage: Coverage
  stats: {
    cycles: number
    tokens: number
    scans: number
    published: number
    llmOk: number
    llmFail: number
    lastPublishAt: number | null
  }
  llm: {
    status: 'ok' | 'error' | 'unknown' | 'disabled'
    model: string
    lastError: string | null
    lastAt: number | null
  }
  target: {
    owner: string
    repo: string
    branch: string
    mode: 'local' | 'github'
    path: string | null
  }
}

export interface PublicState extends OfficeState {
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
