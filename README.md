# ANTICOMPANY — underground deobfuscation office

Kantor 3D cyberpunk bawah tanah untuk divisi deobfuscation **ANTILUA**.
Isinya 5 karyawan AI yang benar-benar bekerja: membaca repo
`ANTILUA-404/ANTILUA-DEOBFUSCATOR`, membongkar string terenkripsi,
membangun ulang file hasil recovery, lalu melaporkan hasilnya ke bos.

![ANTICOMPANY](docs/office.png)

## Yang benar-benar dikerjakan (bukan visual)

Engine deobf statis di `server/deobf.ts` — tidak mengeksekusi sample:

| Teknik | Contoh nyata dari corpus |
| --- | --- |
| XOR decoder call-site (`f("cipher","key")`) | webhook Discord + username dari sample LuaObfuscator |
| Escape table (`\ddd`, `\xNN`) | `__index`, `setfenv`, pesan error VM |
| Blind repeating-key XOR | string table yang kunci & ciphertext-nya terpisah |
| UTF-16LE hex table | string table Luraph (`LPH|6C006F...`) |
| Fragment assembly | `st + ri + ng` → `string`, `ton + umb + er` → `tonumber` |
| base64 / hex / zlib payload | blob yang bisa di-inflate |
| Rebuild | `recovered/.../rebuilt.lua` dengan literal sudah didekode |

Setiap file yang punya hasil menghasilkan artifact:

```
recovered/<nama-file>/
  strings.json     # semua string + method + line + bytes
  manifest.json    # sha256, statistik, hasil sanity check
  rebuilt.lua      # source dengan string terdekode (kalau aman)
```

Artifact ini ikut di-commit ke repo target bersama report-nya — satu commit
per publish, bukan commit terpisah-pisah.

## Tiga pilar ANTICOMPANY

Kantor ini bukan tim aplikasi umum. Produknya satu: repo
`ANTILUA-404/ANTILUA-DEOBFUSCATOR`. Semua kerja dibagi tiga pilar.

### 1. Recovery — sample jadi bahan terbuka

Tiap sample diukur dengan level yang bisa diaudit:

| Level | Arti |
| --- | --- |
| `none` | tidak ada lever statis |
| `strings` | plaintext/identifier berhasil dipulihkan |
| `structural` | VM terdeteksi: dispatch + opcode table + handler terpetakan |
| `candidate` | hasil rebuild lolos verifikasi struktur |

`candidate` **bukan** klaim 1:1 — korpus tidak menyediakan source asli untuk
di-diff. Yang bisa dibuktikan: literal coverage, handler coverage, dan verifikasi
struktur.

### 2. Pattern — pengetahuan yang bisa dipakai engineer

`server/patterns.ts` mengubah tiap sample jadi record mesin:

- metode decode + bukti per baris,
- lokasi opcode table (entri, min..max),
- jumlah handler + coverage,
- satu **engine hint** konkret: langkah berikutnya untuk engine.

Record dipublikasikan ke repo target sebagai `patterns/<family>/*.json` dan
`patterns/INDEX.md` — inilah "materi riset penuh" yang bisa langsung dipakai
buat upgrade deobfuscator. Report yang membawa pattern selalu diprioritaskan
saat jendela publish, supaya tidak kalah dari research note yang kebetulan punya
hitungan string lebih besar.

### 3. Engine handoff — riset jadi PR

ECHO memverifikasi patch (unit test + benchmark + py_compile), GHOST membuka /
memperbarui PR ke repo engine. Tidak ada push langsung ke `main`.

## Engine v3 — IR / VM analysis

Analisis tidak lagi berhenti di "string mana yang kebaca". Tiap file Lua sekarang
lewat lapisan IR statis (`server/ir.ts`) yang menjawab pertanyaan yang menentukan
apakah sebuah VM family bisa dibongkar:

| Lapisan | Yang diukur |
| --- | --- |
| Structure | fungsi, local, loop, cabang, goto, bitops, env hooks, nesting |
| Constant pools | array numerik ≥48 entri, tabel fungsi, min/max, rasio sekuensial |
| Dispatch | `while true` / `repeat` / goto loop + jumlah perbandingan opcode |
| Opcode table | pool numerik yang dipakai sebagai tabel opcode |
| Handler map | `var == N` yang konsisten (≥6 opcode per variabel) dan `[N] = function` |
| State machine | script flattened: jumlah state + variabel dispatch (`if Cz == N`) |
| Feasibility | skor 0–100: tabel + dispatch + handler + string + rebuild |
| Verify | block-balance check pada output rebuild, bukan klaim "recovered" |

Hasil pada korpus (29 sample / 15 family): **5 file berstruktur VM**, **2 opcode
table**, **107 handler** terpetakan, rata-rata feasibility **33%**. Artefak baru
per report: `ir/<report>/vm-plan.json` dan `ir/<report>/handlers-*.json`.

Yang **tidak** diklaim: devirtualisasi penuh. Kalau opcode table tidak ada,
report menulis "missing" — bukan mengarang handler.

## Engine upgrade otomatis (loop ECHO → GHOST)

Sebelumnya GHOST hanya mengirim **laporan** ke repo target — kode engine tidak
pernah disentuh. Sekarang ada loop tertutup:

1. **ECHO** menyusun patch Python dari decoder yang sudah terbukti di korpus:
   `antilua/autolearn/` (fragment assembly, CLI, bench, unit test).
2. Patch itu **diverifikasi dulu di sandbox**: `python -m unittest` + benchmark
   korpus. Gate: test lulus, ≥8 sample, ≥8 identifier. Kalau gagal, statusnya
   `rejected` dan tidak pernah dikirim.
3. **GHOST** membuka **pull request** ke `ANTILUA-404/ANTILUA-DEOBFUSCATOR`
   (branch `anticompany/engine-<stamp>`), bukan push langsung ke `main`.
   Body PR memuat angka verifikasi; tidak ada file lama yang diubah.

Patch-nya sekarang menyentuh **pipeline asli**, bukan cuma modul sampingan:

- `cli.py` dapat flag `--autolearn`; setelah lift sukses, sidecar
  `<output>.autolearn.json` ditulis di sebelah hasil (isi: literal, identifier,
  detail fragment). Output Luau **tidak diubah**.
- Integrasi bersifat opsional: kalau komponen gagal, lift tetap jalan.
- PR yang sama diperbarui otomatis saat isi patch berubah (hash-based), jadi
  tidak ada PR kembar.

Hasil verifikasi nyata: 29 sample · 2.281 literal · **20 identifier** · 5 unit
test lulus · 3.0 detik → **PR #1: 8 file, +384 baris, 0 hapus, 2 commit**.

Dijalankan dari branch PR-nya sendiri pada sample Luraph:
`cli.py --autolearn` → output tetap `print("hi")`, sidecar berisi 29 literal.
Benchmark modul di korpus repo: **20 identifier** (PSU 14, MoonSec 6).

Kalau nanti ECHO mengadopsi strategi baru, signature berubah dan proposal
berikutnya otomatis dibuat. Merge tetap keputusan lo — kantor tidak pernah
menulis langsung ke `main` repo engine.

## Semua agent jalan paralel

Tiap karyawan punya jadwalnya sendiri (`AGENT_CONCURRENCY`, default 6). Dulu satu
cycle = satu agent; sekarang dispatch tiap 4 detik mengecek siapa yang jatuh tempo
dan menjalankan semuanya bersamaan. Tombol **ALL HANDS** (atau buka `#allhands`)
memaksa semua agent idle langsung jalan.

GHOST tetap bekerja saat jendela publish belum buka: dia mengaudit file report di
repo remote (jumlah file, INDEX, file kosong, file tak terbaca) dan mencatatnya.

## Verifikasi 1:1 (ground truth)

Kalau ada pasangan **obfuscated + source asli**, klaim recovery bisa diukur, bukan
ditebak. `npm run verify:pairs <folder> <n>` menjalankan engine pada file
obfuscated, lalu membandingkan hasilnya dengan source asli:

| Metrik | Bobot |
| --- | ---: |
| Token F1 (multiset token Luau) | 55% |
| Line coverage (baris referensi yang muncul di hasil) | 30% |
| Rasio panjang token | 15% |

Baseline pada 4 pasangan Luraph v14.7/v14.8:

| Pair | Skor | Token F1 | Line cov | Sumber output |
| --- | ---: | ---: | ---: | --- |
| v14.7 Sample_1 | 0 | 0.5% | 0% | trace (intersepsi `loadstring`) |
| v14.7 Sample_2 | 10 | 12.4% | 0% | trace (intersepsi `loadstring`) |
| v14.8 Sample_1 | 20 | 27.3% | 3.9% | trace-only (<5% panjang referensi) |
| v14.8 Sample_2 | 0 | 0.3% | 0.1% | trace-only (<5% panjang referensi) |
| **Rata-rata** | **8/100** | — | — | **4/4 fallback** |

Diagnosisnya bukan "skor jelek karena comparator", tapi **engine belum
menghasilkan source**: keempat run berakhir di behaviour trace. `luraphos`
bahkan menulis eksplisit `devirtualization produced no output` pada sample yang
sama. Verifier sekarang menandai `fallback: true` + alasannya, jadi gap-nya
bisa dilacak: selama fallback masih 4/4, targetnya adalah membuat lift berhasil,
bukan menaikkan token F1.

Baseline tersimpan di `verification/luraph-pairs.json` dan ditampilkan di tab
ENGINE (skor, pair, exact, fallback).

## Tampilan

Shell-nya sekarang satu sistem, bukan HUD menempel di demo 3D:

- **Top bar** — brand, target repo, crew/coverage/VM/handlers/pushed, jam, aksi.
- **Viewport** — scene 3D dibingkai corner bracket, label level, legend kontrol.
- **Rail kiri** — crew dengan status, peran, task, metrik; rail kanan — live feed.
- **Dock bawah** — event terakhir + engine version, VM files, opcode tables, target.
- **Panel** — tab CREW / LAPORAN / INTEL / OPS / **ENGINE** / SYS. Tab ENGINE
  menampilkan pipeline, recovery per family, dan status PR engine.

Design token ada di `src/design.css` (dimuat setelah `styles.css`), jadi warna,
tipografi, dan spacing konsisten di seluruh produk.

## Lab FORGE — eksperimen dengan verdict

Karyawan ke-8 (`forge`) menjalankan eksperimen yang bisa difalsifikasi, bukan
sekadar menulis ide:

| Eksperimen | Metrik | Hasil |
| --- | --- | --- |
| Flattened state-machine coverage | file yang hanya bisa dipetakan via state | **win** · 6 file, 135 state |
| Constant-pool XOR sweep | pool numerik yang decode jadi teks | flat · 0/2 pool |
| Per-family decoder strategies | string tambahan dari XOR/ADD-SUB/reverse | flat · +0 |
| Ground-truth fallback rate | fallback pada 4 pair | loss · 4/4 |

Entri yang flat/gagal tetap disimpan di `state.lab` + laporan `research/`, supaya
shift berikutnya tidak mengulang jalan buntu. Kemenangan pertama (state machine)
langsung dijadikan modul engine `antilua/autolearn/vm.py` + 2 unit test, lalu
masuk jalur WARDEN → GHOST.

## State tahan redeploy (tanpa volume)

Container Railway kehilangan `data/` tiap deploy. Sekarang kantor mem-mirror
snapshot ringkas ke repo-nya sendiri:

- `state/snapshot.json` di `ANTILUA-404/Kantor-ai` (coverage, patterns, research,
  IR, stats) — ditulis maksimal tiap 15 menit dan saat SIGTERM.
- Saat boot, kalau state lokal kosong, snapshot di-restore otomatis.
- Hasil uji: instance dengan `DATA_DIR` baru langsung punya **759 file coverage,
  4.496 pattern, 3.337 cycle** tanpa volume.

## QA gate (WARDEN)

Tidak ada patch yang boleh naik sebelum WARDEN mereview ulang, bukan percaya
metrik ECHO:

| Check | Yang diuji |
| --- | --- |
| `secrets` | tidak ada token/private key di patch |
| `additive` | tidak ada baris lama yang hilang |
| `idempotent` | `--autolearn` dan helper tidak terduplikasi |
| `tests` | `cli.py` compile + unit test lulus |
| `scope` | patch tetap reviewable (< 1200 baris tambahan) |

Patch bersih: **approved** (+0/−0, 5 check). Patch yang sengaja dirusak:
**blocked** (`secrets`, `additive`, `idempotent`) — terbukti gate-nya nyala.

## Cache & housekeeping

Kantor jalan 24/7, jadi `data/` nggak boleh numbuh tanpa batas:

- `server/maintenance.ts` memangkas state: 40 report, 150 worklog, 300 finding,
  120 activity, 20 commit.
- File artifact/report yang nggak lagi dirujuk (atau artifact > 7 hari) dihapus
  **async, maksimal 24 file per run** — di Windows satu unlink bisa ~1 detik
  (filter antivirus), jadi sweep penuh bakal ngeblok event loop.
- Jalan otomatis saat boot (setelah listen) dan tiap 30 menit.
- Manual: tombol **CLEAN NOW** di tab SYS, atau `POST /api/maintenance/clean`.
- Statistik: `GET /api/cache` (disk, files, reports kept, pending deletes).

## Ketahanan (tidak bisa mati)

- **Sumber repo tahan 404**: coba `GITHUB_BRANCH` → `default_branch` dari API →
  fallback walk `/contents`. Kalau repo benar-benar tidak bisa dibaca, agent
  ditandai `BLOCKED`, laporan error masuk activity, dan shift berikutnya retry —
  bukan `cycle crashed`.
- **Loop self-scheduling**: tiap tick menjadwalkan tick berikutnya di `finally`,
  jadi error/LLM timeout/rate-limit tidak pernah menghentikan kantor.
- **Watchdog**: kalau tidak ada cycle selama ±4 interval, loop di-restart otomatis.
- **LRU rescan**: setelah semua file pernah dianalisis, batch berikutnya diambil
  dari file yang paling lama tidak disentuh — bukan mengulang 6 file pertama.
- **Meja/kursi/monitor** di scene 3D sudah dibetulkan: monitor menghadap operator,
  keyboard di sisi operator, kursi di belakang — bukan kebalik lagi.
- **Layout** sekarang heksagon genap: 6 meja di ring radius 6.6 mengelilingi holo
  table, plus floor plate melingkar dan frame langit-langit supaya ruangannya
  kebaca sebagai satu gedung, bukan furniture acak.

## Karyawan

| Agent | Peran | Skill | Kerjaan nyata |
| --- | --- | --- | --- |
| **KURO** | Deobfuscation Analyst | `deobf` | Scan `.lua/.luau/js`, decode string table, loader stub |
| **NYX** | VM & Control-Flow Analyst | `deobf` | Sample korpus, VM dispatcher, flattened CFG |
| **ZERO** | Code Quality Gate | `no-slop` | Audit `.py/.ts/.js`: bare except, debug print, dead code |
| **VEX** | Intel Rapporteur | `deobf` | Korelasi temuan, shift brief, coverage |
| **ECHO** | Research Engineer | `deobf` | Benchmark korpus, latih classifier family, uji strategi baru |
| **WARDEN** | QA Reviewer | `no-slop` | Review diff patch: secret, additive-only, idempotensi, compile + test |
| **GHOST** | Release Engineer | `ops` | Commit report + artifact + `INDEX.md` ke GitHub |

Tiap shift menghasilkan **laporan kerja** untuk bos: file yang disentuh,
jumlah signal, string yang dipulihkan, artifact, model, durasi, token.

## Riset & belajar (lab ECHO)

**Sumber korpus** ditentukan otomatis (`server/research.ts:resolveCorpus`):

1. `CORPUS_PATH` kalau di-set;
2. `LOCAL_PROJECT_PATH/_recovery/corpus_min` kalau ada di disk;
3. kalau tidak ada disk (Railway/container), dibaca dari repo target lewat
   GitHub API — `_recovery/corpus_min/<family>/*.lua`, file terkecil per family.

Dulu langkah 3 tidak ada, jadi di Railway ECHO langsung `BLOCKED — Corpus not
found` dan tidak pernah menghasilkan laporan. Sekarang kedua mode menghasilkan
benchmark yang sama (29 sample, 119 string, coverage 16.6%).


ECHO tidak sekadar scan — dia mengukur engine-nya sendiri:

1. **Benchmark korpus** — 29 sample / 15 family, hitung string yang dipulihkan
   per family, catat yang masih 0.
2. **Uji strategi** — single-byte XOR, ADD/SUB, reversed literal dijalankan pada
   korpus yang sama; hanya diadopsi kalau menambah ≥3 string di ≥2 family.
   Kalau tidak, dicatat sebagai dead-end (biar shift berikutnya tidak mengulang).
3. **Classifier family** — nearest-centroid dengan evaluasi leave-one-out,
   jadi akurasinya jujur (bukan diukur di data latih). Model centroid disimpan.
4. **Research note** — hasil + hipotesis + eksperimen berikutnya, dipublish ke
   `research/` di repo target dan masuk inbox bos.

Hasil run pertama vs kedua (fitur `locals`, `functions`, `concat`, `hexConst`,
`pcall`, `metatable`, `lengthOp`, `longStrings` ditambahkan):

| Run | Accuracy (LOO) | Catatan |
| --- | ---: | --- |
| 1 | 51.7% | fitur dasar |
| 2 | **58.6%** (+6.9pp) | fitur diskriminatif baru |

Fragment assembly menaikkan hasil korpus: **PSU 21 → 35 string**, **MoonSec
6 → 12**, total **99 → 119**, plus 20 identifier yang direkonstruksi
(`string`, `table`, `math`, `tonumber`, `select`, `unpack`).

### Recovery scorecard (jujur, bukan klaim)

`server/recovery.ts` mengukur **literal coverage**: berapa persen literal
terenkode yang benar-benar didekode, plus berapa file yang berhasil di-rebuild.

| Family | Coverage | Family | Coverage |
| --- | ---: | --- | ---: |
| 77fuscator | 100% | PSU | 13.4% |
| LuaObfuscator | 46.2% | MoonSec | 10.9% |
| wYnFuscate | 33.3% | LPS | 1.6% |
| MoonVeil | 31.3% | Boronide / Hercules / IronBrew / SynapseXen | n/a (tanpa literal) |
| Prometheus | 21.5% | **Overall** | **16.6%** |

**1:1 terhadap source asli tidak diklaim.** Korpus cuma menyediakan file
terobfuscate, jadi tidak ada ground truth untuk di-diff. Yang bisa dibuktikan
dan difalsifikasi adalah coverage literal + rebuild yang lolos sanity check.
Untuk family VM (Boronide, Hercules, IronBrew, SynapseXen) string-nya dibangun
runtime dari opcode table — butuh ekstraksi opcode, bukan decoder string.

Strategi XOR/ADD-SUB/reverse: **flat** di 15 family — hasil negatif yang
disimpan, bukan disembunyikan.

Reproduksi: `npm run bench` dan `npm run test:deobf <folder>`.

## Bos: ANTILUA

- Tab **LAPORAN** di mission control = inbox bos. Unread badge, filter per
  karyawan, detail laporan, preview report, tombol tandai dibaca.
- Di kantor 3D ada meja bos (platform neon) — klik untuk buka inbox.
- Tumpukan kertas di meja bos bertambah sesuai jumlah laporan yang belum dibaca.
- Setiap laporan juga dikirim ke repo sebagai `reports/*.md` + `reports/INDEX.md`.

## Ganti model per karyawan

- Dropdown **MODEL** di kartu karyawan (tab CREW) dan di personnel file.
- Provider **ANTILUA CORE** (`api.tokenrouter.com`) adalah default semua karyawan;
  **ANTIPREMIUM** tersedia sebagai opsi kalau key-nya aktif.
- Pilihan disimpan di `data/state.json` dan dipakai saat shift berikutnya.
- Kalau model pilihan gagal (429 / quota), runtime retry lalu fallback ke core,
  dan activity log mencatat model yang benar-benar menjawab.

Daftar model diambil live dari `/v1/models` tiap provider (cache 5 menit).

## Stack

Vite + React 19 + TypeScript, three.js via `@react-three/fiber`, Express 5 + `tsx`.
Tanpa database eksternal: state di `data/state.json`, artifact di `data/artifacts/`.

```
server/
  deobf.ts       # XOR / escape / blind-xor / UTF-16 / blob recovery + rebuild
  analyzer.ts    # signal statis (loader, VM loop, entropy, slop)
  runtime.ts     # scheduler, report + worklog, publish bundle
  providers.ts   # ANTILUA core + ANTIPREMIUM, katalog model
  github.ts      # satu commit untuk report + artifact (Git Data API)
  source.ts      # filesystem lokal atau GitHub tree/contents
src/
  scene3d/       # bunker, meja bos, karakter, tekstur prosedural
  components/    # HUD, crew rail, feed, panel, boss inbox
```

## Jalan lokal

```bash
cp .env.example .env      # isi ANTILUA_API_KEY + GITHUB_TOKEN
npm install
npm run dev               # API :3001 + Vite :5173
```

Produksi: `npm run build && npm start` → http://localhost:3001

### Environment

| Variable | Fungsi |
| --- | --- |
| `ANTILUA_BASE_URL` / `ANTILUA_API_KEY` | provider core (wajib) |
| `ANTIPREMIUM_BASE_URL` / `ANTIPREMIUM_API_KEY` | provider opsional |
| `LLM_MODEL` | model core default |
| `LLM_FALLBACK_MODELS` | daftar model cadangan, pisah koma |
| `GITHUB_TOKEN` | PAT dengan **Contents: Read and write** |
| `TARGET_REPO` | `owner/repo` tujuan publish |
| `GITHUB_BRANCH` / `GITHUB_REPORTS_DIR` | default `main` / `reports` |
| `LOCAL_PROJECT_PATH` | opsional; kalau ada, analisis baca folder lokal |
| `AGENT_CYCLE_MS` | interval shift (default 45000) |
| `AGENT_BATCH_FILES` | file per shift (default 6) |
| `AGENT_CONCURRENCY` | jumlah agent yang boleh kerja bersamaan (default 6) |
| `PUBLISH_MIN_INTERVAL_MS` | jeda minimum antar commit (default 5 menit) |
| `AGENT_AUTORUN` | `0` untuk mulai pause |
| `DATA_DIR` | state + artifact (default `./data`) |

Tanpa `LOCAL_PROJECT_PATH` (mis. Railway), sumber dibaca lewat GitHub API.

## Deploy Railway

Dashboard: New Project → Deploy from GitHub → `Kantor-ai`. Railway memakai
`Dockerfile` + `railway.json`. Set variables provider + `GITHUB_TOKEN` +
`TARGET_REPO`, lalu generate domain. Healthcheck `/api/health`.

CLI:

```bash
npm i -g @railway/cli
railway login
bash scripts/deploy-railway.sh
```

> Jangan set `LOCAL_PROJECT_PATH` di Railway. Tambahkan volume di `/app/data`
> supaya state + artifact bertahan setelah redeploy.

## API

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/state` | crew, findings, reports, worklogs, commits |
| `POST /api/cycle` | jalankan satu shift (`{"agentId":"kuro"}`) |
| `GET /api/models` | katalog model per provider |
| `PATCH /api/agents/:id/model` | ganti model karyawan |
| `POST /api/worklogs/read` | tandai laporan dibaca (`{"id"}` atau semua) |
| `POST /api/control` | `pause` / `resume` / `reset` / `sync` |
| `POST /api/probe` | tes koneksi model |

## Reference: loadstring dumper

`reference/dump.readable.luau` adalah hasil recovery statis dari sebuah
**loadstring dumper** (`loadstring dumper by 2zvh`) — bukan env logger dan bukan
VM interpreter. Dari file ini analyzer dapat aturan perilaku baru:

| Rule | Severity | Bukti |
| --- | --- | --- |
| `dumper-behavior` | critical | `getgenv()` + `.loadstring =` + `HttpGet` |
| `loader-hook` | high | `loadstring` diganti process-wide |
| `remote-fetch` | medium | `game:HttpGet` lalu `loadstring(response)` |
| `ui-overlay` | low | `ScreenGui` / `TextButton` |

Dijalankan pada file itu: **100/100**, 7 findings. Peta API-nya di
`reference/dump.api.json` (38 fungsi, 7 class GUI).

`reference/oxygen.env.luau` adalah env/API dumper berbasis Lune. Dari surface-nya
(116 global, 48 executor function) ketemu **69 nama yang belum ada di envlog
ANTILUA**; 24 di antaranya sudah ditambahkan sebagai stub additive
(`firesignal`, `decompile`, `getscriptbytecode`, `base64`, `cache`, …) dan
di-parse-check dengan `luau-compile`. Detail + sisa gap:
[`reference/README.md`](reference/README.md).

## Keamanan

- `.env` di-gitignore; token tidak pernah masuk report/artifact.
- Report & artifact hanya berisi potongan sample, bukan kredensial runtime.
- Kalau token pernah dibagikan di chat, rotasi di GitHub → Developer settings.
- Belum ada login: kalau dipublish publik, pasang basic auth / private networking.

MIT. Terinspirasi [ruang](https://github.com/yugienugraha/ruang) (MIT).
