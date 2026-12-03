/**
 * Reference-map for recovered scripts.
 *
 * A "recovered" file is evidence, not a sample to execute: we only read it,
 * list what it touches, and use that to teach the analyzer what a real
 * loadstring-dumper looks like.
 */

export interface ReferenceMap {
  file: string
  bytes: number
  lines: number
  functions: string[]
  services: string[]
  classes: string[]
  enumHints: string[]
  behaviors: string[]
  remoteUrls: string[]
}

const GUI_CLASSES = new Set([
  'ScreenGui', 'Frame', 'TextLabel', 'TextButton', 'TextBox', 'ImageLabel', 'ImageButton',
  'ScrollingFrame', 'UICorner', 'UIStroke', 'UIListLayout', 'UIPadding', 'UIGradient',
  'CanvasGroup', 'BillboardGui', 'SurfaceGui', 'ViewportFrame',
])

const ENUM_HINTS = [
  'EasingStyle', 'EasingDirection', 'Font', 'TextXAlignment', 'TextYAlignment',
  'UserInputType', 'KeyCode', 'MouseButton', 'CoreGuiType', 'ZIndexBehavior',
]

export function analyzeReference(file: string, src: string): ReferenceMap {
  const functions = new Set<string>()
  for (const match of src.matchAll(/^\s*(?:local\s+)?function\s+([A-Za-z_]\w*)/gm)) functions.add(match[1])
  for (const match of src.matchAll(/^\s*([A-Za-z_]\w*)\s*=\s*function\b/gm)) functions.add(match[1])

  const services = new Set<string>()
  for (const match of src.matchAll(/GetService\s*\(\s*["']([A-Za-z0-9_]+)["']/g)) services.add(match[1])

  const classes = new Set<string>()
  for (const match of src.matchAll(/\.new\s*\(\s*["']([A-Z][A-Za-z0-9_]+)["']/g)) {
    if (GUI_CLASSES.has(match[1])) classes.add(match[1])
  }
  for (const cls of GUI_CLASSES) {
    if (new RegExp(`["']${cls}["']`).test(src)) classes.add(cls)
  }

  const enumHints = ENUM_HINTS.filter((name) => new RegExp(`\\b${name}\\b`).test(src))

  const behaviors: string[] = []
  if (/getgenv\b/.test(src) && /\.loadstring\s*=/.test(src)) behaviors.push('loadstring-hook')
  if (/HttpGet|HttpGetAsync|request\s*\(/.test(src)) behaviors.push('remote-fetch')
  if (classes.has('ScreenGui')) behaviors.push('ui-overlay')
  if (/loadstring\s*\(/.test(src) && /capture/i.test(src)) behaviors.push('chunk-capture')
  if (/anti_tamper|antitamper/i.test(src)) behaviors.push('anti-tamper')

  const remoteUrls = [...src.matchAll(/["'](https?:\/\/[^"'\s]{8,200})["']/g)].map((m) => m[1])

  return {
    file,
    bytes: Buffer.byteLength(src, 'utf8'),
    lines: src.split(/\r?\n/).length,
    functions: [...functions],
    services: [...services],
    classes: [...classes],
    enumHints,
    behaviors,
    remoteUrls: [...new Set(remoteUrls)].slice(0, 10),
  }
}
