import type { AgentDef } from './types.ts'

/**
 * The night shift of ANTILUA's deobfuscation division.
 * Stations are laid out around the central holo-table, facing it.
 */
export const AGENTS: AgentDef[] = [
  {
    id: 'kuro',
    codename: 'KURO',
    role: 'Deobfuscation Analyst',
    skill: 'deobf',
    color: '#22d3ee',
    accent: '#0e7490',
    station: { x: -7.4, z: -2.6, rot: 0.62 },
    bio: 'Static triage specialist. Unwraps string tables, constant pools and loader stubs before anyone else touches the sample.',
    duties: ['Signature + entropy triage', 'String/constant table recovery', 'Loader & bootstrap stripping'],
  },
  {
    id: 'nyx',
    codename: 'NYX',
    role: 'VM & Control-Flow Analyst',
    skill: 'deobf',
    color: '#c084fc',
    accent: '#6d28d9',
    station: { x: -3.2, z: 1.9, rot: 0.16 },
    bio: 'Reads the dispatcher. Maps opcode handlers, reconstructs the instruction loop and rebuilds flattened control flow.',
    duties: ['Opcode handler mapping', 'CFG / dispatcher reconstruction', 'Devirtualisation notes'],
  },
  {
    id: 'zero',
    codename: 'ZERO',
    role: 'Code Quality Gate',
    skill: 'no-slop',
    color: '#a3e635',
    accent: '#3f6212',
    station: { x: 3.2, z: 1.9, rot: -0.16 },
    bio: 'Refuses to ship slop. Flags dead code, debug prints, swallowed exceptions and duplicated logic before it reaches main.',
    duties: ['Slop & dead-code audit', 'Error-handling review', 'Patch quality gate'],
  },
  {
    id: 'vex',
    codename: 'VEX',
    role: 'Intel Rapporteur',
    skill: 'deobf',
    color: '#fbbf24',
    accent: '#b45309',
    station: { x: 7.4, z: -2.6, rot: -0.62 },
    bio: 'Turns raw findings into readable intel. Keeps the report chain coherent so the next shift does not repeat work.',
    duties: ['Finding correlation', 'Report synthesis', 'Coverage bookkeeping'],
  },
  {
    id: 'echo',
    codename: 'ECHO',
    role: 'Research Engineer',
    skill: 'deobf',
    color: '#38bdf8',
    accent: '#075985',
    station: { x: -10.4, z: 4.6, rot: 0.42 },
    bio: 'Benchmarks the engine against the corpus, trains the family classifier and kills bad hypotheses before they reach production.',
    duties: ['Corpus benchmarking', 'Family classification (LOO)', 'Strategy experiments'],
  },
  {
    id: 'warden',
    codename: 'WARDEN',
    role: 'QA Reviewer',
    skill: 'no-slop',
    color: '#fb7185',
    accent: '#9f1239',
    station: { x: 0, z: -7.4, rot: 0 },
    bio: 'Independent gate for engine patches. Re-derives the diff, checks for secrets, compiles the CLI and runs the tests before GHOST is allowed to publish.',
    duties: ['Patch review', 'Secret + additive-diff audit', 'Compile / test gate'],
  },
  {
    id: 'forge',
    codename: 'FORGE',
    role: 'Development Engineer',
    skill: 'deobf',
    color: '#f59e0b',
    accent: '#92400e',
    station: { x: 0, z: -7.4, rot: 0 },
    bio: 'Runs engine experiments with a measured verdict: proposes a decoder change, benchmarks it, keeps the winners and writes the dead ends into the lab notebook.',
    duties: ['Decoder experiments', 'A/B benchmarks', 'Lab notebook'],
  },
  {
    id: 'ghost',
    codename: 'GHOST',
    role: 'Release Engineer',
    skill: 'ops',
    color: '#f472b6',
    accent: '#9d174d',
    station: { x: 0, z: 4.6, rot: Math.PI },
    bio: 'Pushes the intel to the public repo. Commits reports, refreshes the index, never touches the token on disk.',
    duties: ['Commit intel reports', 'Maintain reports/INDEX.md', 'Publish status + audit trail'],
  },
]

export const AGENT_IDS = AGENTS.map((a) => a.id)

export function agentDef(id: string): AgentDef | undefined {
  return AGENTS.find((a) => a.id === id)
}
