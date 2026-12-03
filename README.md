# KANTOR//AI — ANTILUA Underground Office

Kantor 3D cyberpunk bawah tanah untuk divisi deobfuscation **ANTILUA**.
Bukan sekadar visual: ada 5 agent yang benar-benar bekerja — memindai repo
`ANTILUA-404/ANTILUA-DEOBFUSCATOR`, menghasilkan intel report, dan
mendorong report itu kembali ke GitHub.

![Kantor-AI](docs/office.png)

---

## Apa yang jalan di dalamnya

| Agent | Peran | Skill | Tugas |
| --- | --- | --- | --- |
| **KURO** | Deobfuscation Analyst | `deobf` | Triage signature, entropy, string table, loader stub |
| **NYX** | VM & Control-Flow Analyst | `deobf` | Mapping opcode handler, rekonstruksi dispatcher/CFG |
| **ZERO** | Code Quality Gate | `no-slop` | Audit dead code, debug print, bare except, duplikasi |
| **VEX** | Intel Rapporteur | `deobf` | Korelasi temuan, shift brief, coverage |
| **GHOST** | Release Engineer | `ops` | Commit report ke GitHub + maintain `reports/INDEX.md` |

Loop-nya nyata, bukan mock:

1. **Scan** — server membaca file kode target (lokal atau lewat GitHub API),
   menjalankan analyzer statis (pola loader, VM loop, string encoding,
   entropy, kualitas kode) dan mencatat temuan per baris.
2. **Reason** — temuan dikirim ke LLM OpenAI-compatible; agent menulis
   assessment + next actions yang grounded ke data scan.
3. **Publish** — GHOST meng-commit report Markdown ke
   `reports/` di repo target lewat GitHub Contents API, lalu memperbarui index.

Kalau LLM kena rate-limit, report tetap dibuat secara deterministik
(engine `fallback`) — kantor tidak pernah berhenti.

## Tampilan

- Kantor bunker 3D prosedural (tanpa file model/tekstur): neon cyan/magenta,
  server rack berkedip, holo table, 5 workstation, lift, vending machine,
  kabel, hazard stripe, debu.
- Karakter agent berjalan saat idle, duduk di station saat bekerja,
  dengan nameplate + speech bubble task.
- HUD: crew aktif, coverage, signal count, uptime, clock.
- Panel: **CREW**, **INTEL** (signal + report viewer), **OPS** (coverage,
  commit log), **SYS** (LLM link, reset).
- Klik agent di 3D atau di rail kiri untuk personnel file + run shift manual.

## Stack

- Vite + React 19 + TypeScript
- three.js via `@react-three/fiber`
- Express 5 + `tsx` (satu proses: serve `dist/` + API)
- Tanpa database eksternal — state disimpan di `data/state.json`

```
server/
  analyzer.ts    # static analysis engine (Lua/Luau/Python/JS)
  runtime.ts     # scheduler + agent loop + report builder
  source.ts      # local filesystem atau GitHub tree/contents
  github.ts      # publish via Contents API
  llm.ts         # OpenAI-compatible client + retry/fallback
  store.ts       # state + activity log
src/
  scene3d/       # bunker, props, karakter, tekstur prosedural
  components/    # HUD, crew rail, feed, panel, agent modal
```

## Jalan lokal

```bash
cp .env.example .env      # isi LLM_API_KEY + GITHUB_TOKEN
npm install
npm run dev               # API :3001 + Vite :5173
```

Produksi:

```bash
npm run build
npm start                 # http://localhost:3001
```

### Environment

| Variable | Fungsi |
| --- | --- |
| `LLM_BASE_URL` | endpoint OpenAI-compatible, mis. `https://api.tokenrouter.com/v1` |
| `LLM_API_KEY` | key provider |
| `LLM_MODEL` | model utama (default `deepseek/deepseek-v4.1-flash-1017-free`) |
| `LLM_FALLBACK_MODELS` | daftar model cadangan, pisah koma |
| `GITHUB_TOKEN` | PAT dengan **Contents: Read and write** ke repo target |
| `TARGET_REPO` | `owner/repo` tujuan publish |
| `GITHUB_BRANCH` | default `main` |
| `GITHUB_REPORTS_DIR` | default `reports` |
| `LOCAL_PROJECT_PATH` | opsional; kalau ada, analisis baca folder lokal |
| `AGENT_CYCLE_MS` | interval antar shift (default 90000) |
| `AGENT_BATCH_FILES` | file per shift (default 6) |
| `PUBLISH_MIN_INTERVAL_MS` | jeda minimum antar commit report (default 30 menit) |
| `AGENT_AUTORUN` | `0` untuk mulai dalam keadaan pause |
| `DATA_DIR` | lokasi state + report (default `./data`) |

Tanpa `LOCAL_PROJECT_PATH` (mis. di Railway), server membaca repo target
lewat GitHub API — jadi agent tetap bisa bekerja di cloud.

## Deploy ke Railway

**Via dashboard**

1. New Project → Deploy from GitHub repo → pilih `Kantor-ai`.
2. Railway otomatis memakai `Dockerfile` + `railway.json`.
3. Set variables: `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`,
   `GITHUB_TOKEN`, `TARGET_REPO`, `GITHUB_BRANCH`, `AGENT_CYCLE_MS`.
4. Generate domain → buka. Healthcheck: `/api/health`.

**Via CLI**

```bash
npm i -g @railway/cli
railway login
railway init
railway variables set LLM_API_KEY=... GITHUB_TOKEN=... TARGET_REPO=ANTILUA-404/ANTILUA-DEOBFUSCATOR
railway up
railway domain
```

Atau jalankan helper-nya (membaca `.env`, melewati path Windows):

```bash
bash scripts/deploy-railway.sh
```

> Di Railway **jangan** set `LOCAL_PROJECT_PATH` — path Windows tidak ada di container.
> Tambahkan volume di `/app/data` kalau ingin state & report bertahan setelah redeploy.

## API

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/health` | healthcheck |
| `GET /api/state` | snapshot lengkap (crew, findings, reports, commits) |
| `POST /api/cycle` | jalankan satu shift (`{"agentId":"kuro"}` opsional) |
| `POST /api/control` | `pause` / `resume` / `reset` / `sync` |
| `POST /api/probe` | tes koneksi LLM |
| `POST /api/commits/refresh` | tarik commit terbaru dari GitHub |

## Keamanan

- `.env` di-gitignore. **Jangan pernah** commit token.
- Report yang dipublish tidak pernah memuat token atau isi `.env`.
- Kalau token pernah dibagikan di chat/log, rotasi di
  GitHub → Settings → Developer settings → Personal access tokens.
- Aplikasi ini tidak punya login. Kalau dipublish publik, pasang
  Railway private networking / basic auth di depan, atau batasi akses.

## Kredit

Terinspirasi [ruang](https://github.com/yugienugraha/ruang) (MIT) —
3D virtual office untuk agent. Scene, tema, dan runtime di sini ditulis ulang
untuk kebutuhan ANTILUA.

MIT.
