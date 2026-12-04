import { spawnSync } from 'node:child_process'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { CONFIG } from './config.ts'
import { getFile } from './github.ts'

/**
 * Independent review of an engine proposal, run by WARDEN before GHOST is
 * allowed to publish. It re-derives the facts instead of trusting ECHO's
 * metrics: secrets, additive-only diff, idempotent CLI patch, compile + tests.
 */

export interface QaCheck {
  id: string
  label: string
  ok: boolean
  detail: string
}

export interface QaReview {
  approved: boolean
  at: number
  checks: QaCheck[]
  summary: string
  added: number
  removed: number
}

const SECRET_RE = /ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----/

function splitLines(text: string): string[] {
  return text.replace(/\r\n/g, '\n').split('\n')
}

function meaningful(text: string): string[] {
  return splitLines(text)
    .map((line) => line.trim())
    .filter(Boolean)
}

export async function reviewProposal(
  files: Array<{ path: string; content: string }>,
  meta: { identifiers: number; samples: number },
): Promise<QaReview> {
  const checks: QaCheck[] = []
  let added = 0
  let removed = 0

  const leaked = files.filter((file) => SECRET_RE.test(file.content)).map((file) => file.path)
  checks.push({
    id: 'secrets',
    label: 'No credentials in the patch',
    ok: leaked.length === 0,
    detail: leaked.length ? leaked.join(', ') : 'clean',
  })

  const regressions: string[] = []
  for (const file of files) {
    const current = await getFile(file.path)
    if (current === null) {
      added += meaningful(file.content).length
      continue
    }
    const before = new Set(meaningful(current))
    const after = new Set(meaningful(file.content))
    let lost = 0
    for (const line of before) if (!after.has(line)) lost += 1
    let gain = 0
    for (const line of after) if (!before.has(line)) gain += 1
    added += gain
    if (lost) {
      removed += lost
      regressions.push(`${file.path} (${lost} line${lost === 1 ? '' : 's'} removed)`)
    }
  }

  checks.push({
    id: 'additive',
    label: 'Additive only — no existing line removed',
    ok: removed === 0,
    detail: removed ? regressions.join(', ') : `+${added} / -0`,
  })

  const cli = files.find((file) => file.path === 'cli.py')
  if (cli) {
    const flags = (cli.content.match(/"--autolearn"/g) || []).length
    const helpers = (cli.content.match(/def _autolearn_sidecar/g) || []).length
    checks.push({
      id: 'idempotent',
      label: 'CLI patch cannot duplicate itself',
      ok: flags === 1 && helpers === 1,
      detail: `flag x${flags} · helper x${helpers}`,
    })
  }

  const dir = path.join(CONFIG.dataDir, 'qa-preview', `qa-${Date.now().toString(36)}`)
  let testsOk = true
  let detail = 'skipped'
  try {
    for (const file of files) {
      const target = path.join(dir, file.path)
      await fsp.mkdir(path.dirname(target), { recursive: true })
      await fsp.writeFile(target, file.content, 'utf8')
    }
    const py = process.env.PYTHON_BIN || 'python3'
    if (cli) {
      const compile = spawnSync(py, ['-m', 'py_compile', 'cli.py'], { cwd: dir, encoding: 'utf8', timeout: 60_000 })
      testsOk = compile.status === 0
      detail = testsOk ? 'cli.py compiles' : `cli.py compile failed: ${(compile.stderr || '').slice(0, 120)}`
    }
    const unit = spawnSync(py, ['-m', 'unittest', 'antilua.autolearn.test_autolearn'], {
      cwd: dir,
      encoding: 'utf8',
      timeout: 90_000,
    })
    testsOk = testsOk && unit.status === 0
    detail += ` · unittest ${unit.status === 0 ? 'pass' : 'fail'}`
  } catch (err) {
    testsOk = false
    detail = err instanceof Error ? err.message : String(err)
  } finally {
    await fsp.rm(dir, { recursive: true, force: true }).catch(() => undefined)
  }

  checks.push({ id: 'tests', label: 'Compiles and tests pass', ok: testsOk, detail: detail.slice(0, 200) })

  checks.push({
    id: 'scope',
    label: 'Patch stays reviewable',
    ok: added <= 1200,
    detail: `${added} added line${added === 1 ? '' : 's'}`,
  })

  const approved = checks.every((check) => check.ok)
  const failed = checks.filter((check) => !check.ok).map((check) => check.id)

  return {
    approved,
    at: Date.now(),
    checks,
    summary: approved
      ? `approved · ${files.length} files · +${added}/-${removed} · ${meta.identifiers} identifiers on ${meta.samples} samples`
      : `blocked: ${failed.join(', ')}`,
    added,
    removed,
  }
}
