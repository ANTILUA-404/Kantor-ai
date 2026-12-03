# Reference artifacts

## `dump.readable.luau`

- Size: 186,587 bytes · 5,342 lines
- SHA-256 (first 16): `c688fa658a2ea755`
- Origin: static recovery of `dump.txt`; **the sample was not executed**.

### What it actually is (observed)

A recovered **loadstring dumper** for Roblox, credited in its own string table:

```
slots.slot_0 = "loadstring dumper by 2zvh"
```

Evidence in the file:

| Evidence | Where |
| --- | --- |
| `captureLoadstringInput`, `fetchRemoteSource`, `executeRemoteSource`, `destroyNotification` | recovered function names |
| `getgenv()` + `temp1.loadstring = ...` | replaces `loadstring` process-wide |
| `game:HttpGet(url)` then `loadstring(response)` | remote payload fetch |
| `ScreenGui`, `Frame`, `TextLabel`, `TextButton`, `TextBox`, `UICorner`, `UIStroke` | dumper UI |
| `anti_tamper_fallback` | anti-tamper guard |

### What it is **not**

- **Not an env logger.** It does not proxy the environment; it hooks `loadstring`
  and renders captured chunks in a GUI.
- **Not a VM interpreter.** The VM dispatcher was lifted into ordinary branches;
  the file is the recovered *application*, not the interpreter.

### Why it is kept

1. **Detection reference.** `server/analyzer.ts` now has behaviour rules derived
   from this file: `dumper-behavior` (critical), `loader-hook` (high),
   `remote-fetch`, `ui-overlay`. Running the analyzer on this file yields
   **100/100** with 7 findings — the rule fires on the real thing, not a guess.
2. **Shape of a good recovery.** Slot indices are preserved, branches are
   structured, function names are descriptive but the unknown parts stay
   explicit — a useful model for our own `rebuilt.lua` output.

### How to reproduce

```bash
npm run refmap reference/dump.readable.luau reference/dump.api.json
```

`dump.api.json` lists 38 functions, 7 GUI classes, enum hints and behaviours.

### Limit

The original obfuscated sample is **not** in the corpus, so no 1:1 diff against
the pre-obfuscation source is possible. Everything above is static observation.

---

## `oxygen.env.luau`

- Size: 499,152 bytes · 15,367 lines
- Origin: Lune-based Roblox environment/API dumper (Oxygen). It reads
  `core/io/apidump.json`, builds classes/enums/datatypes, and exposes executor
  globals (`getgenv`, `hookfunction`, `getrawmetatable`, file I/O, `request`,
  `decompile`, `saveinstance`, …).

### Extracted surface (`oxygen.api.json`)

| Bucket | Count |
| --- | ---: |
| `_G` globals (incl. datatypes) | 116 |
| executor globals (`senv.*`) | 43 |
| executor functions | 48 |

### Gap vs ANTILUA `envlog.luau`

`envlog.gap.json` records the diff. 69 names were absent; **24 were added as
additive stubs** in `ANTILUA_V2/envlog.luau`:

```
firesignal replicatesignal delfolder dofile loadfile getscriptbytecode
getscripthash decompile saveinstance getfpscap setfpscap getconstants
setconstant isscriptable setscriptable getscriptcallstack base64 cache
rconsoleprint rconsolewarn rconsoleerr rconsoleclear rconsolename rconsoleinput
```

Remaining gaps: `WebSocket` (needs a real event object), `lfs`/`lune`
(Lune-specific, irrelevant to Roblox). 31 datatypes are provided by the harness
datatype layer, not `E.*`, so they are not runtime gaps.

**Verification (parse + runtime):**

1. `bin/luau-compile --only-parse envlog.luau` → OK.
2. `git diff` = +39 lines, additive only.
3. Differential harness run on `Luraph/9cfd0d1d7470941b.lua`
   (`cli.py --engine 14.7 --timeout 60`), baseline vs patched:
   **byte-identical output** (`print("hi")`), same `run status: finished`.

That proves the stubs do not break this sample. It does **not** prove every
executor path is correct — coverage is one sample, not the corpus.
