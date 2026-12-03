import * as THREE from 'three'

const cache = new Map<string, THREE.Texture>()

function canvas(w: number, h: number) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  const ctx = el.getContext('2d')
  if (!ctx) throw new Error('2d context unavailable')
  return { el, ctx }
}

function finish(el: HTMLCanvasElement, repeat?: [number, number]): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(el)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(repeat[0], repeat[1])
  }
  return tex
}

/** Poured concrete with grime, used for the bunker shell. */
export function concreteTexture(base = '#1a1f2b'): THREE.Texture {
  const key = `concrete:${base}`
  const hit = cache.get(key)
  if (hit) return hit
  const { el, ctx } = canvas(512, 512)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 512, 512)

  for (let i = 0; i < 26000; i += 1) {
    const x = Math.random() * 512
    const y = Math.random() * 512
    const v = Math.random()
    ctx.fillStyle = v > 0.5 ? `rgba(255,255,255,${0.02 + Math.random() * 0.05})` : `rgba(0,0,0,${0.05 + Math.random() * 0.12})`
    ctx.fillRect(x, y, 1 + Math.random() * 2, 1 + Math.random() * 2)
  }
  // panel seams
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'
  ctx.lineWidth = 3
  ctx.strokeRect(2, 2, 508, 508)
  ctx.strokeStyle = 'rgba(255,255,255,0.045)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(256, 0)
  ctx.lineTo(256, 512)
  ctx.moveTo(0, 256)
  ctx.lineTo(512, 256)
  ctx.stroke()

  // drips
  for (let i = 0; i < 18; i += 1) {
    const x = Math.random() * 512
    const w = 2 + Math.random() * 6
    const h = 40 + Math.random() * 160
    const grad = ctx.createLinearGradient(x, 0, x, h)
    grad.addColorStop(0, 'rgba(0,0,0,0.22)')
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = grad
    ctx.fillRect(x, 0, w, h)
  }

  const tex = finish(el, [3, 2])
  cache.set(key, tex)
  return tex
}

/** Steel floor grating. */
export function gratingTexture(): THREE.Texture {
  const key = 'grating'
  const hit = cache.get(key)
  if (hit) return hit
  const { el, ctx } = canvas(256, 256)
  ctx.fillStyle = '#1a2431'
  ctx.fillRect(0, 0, 256, 256)
  ctx.strokeStyle = '#3b4c63'
  ctx.lineWidth = 6
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, 256)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, i)
    ctx.lineTo(256, i)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(34,211,238,0.18)'
  ctx.lineWidth = 1
  for (let i = 16; i <= 256; i += 32) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, 256)
    ctx.stroke()
  }
  for (let i = 0; i < 240; i += 1) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.4})`
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3)
  }
  const tex = finish(el, [14, 10])
  cache.set(key, tex)
  return tex
}

/** Yellow/black hazard stripes. */
export function hazardTexture(): THREE.Texture {
  const key = 'hazard'
  const hit = cache.get(key)
  if (hit) return hit
  const { el, ctx } = canvas(256, 64)
  ctx.fillStyle = '#0a0a0a'
  ctx.fillRect(0, 0, 256, 64)
  ctx.fillStyle = '#d9a520'
  for (let i = -64; i < 320; i += 48) {
    ctx.beginPath()
    ctx.moveTo(i, 64)
    ctx.lineTo(i + 24, 64)
    ctx.lineTo(i + 48, 0)
    ctx.lineTo(i + 24, 0)
    ctx.closePath()
    ctx.fill()
  }
  const tex = finish(el, [6, 1])
  cache.set(key, tex)
  return tex
}

/** The big wall display: live-looking ops board. */
export function screenTexture(): THREE.Texture {
  const key = 'screen'
  const hit = cache.get(key)
  if (hit) return hit
  const { el, ctx } = canvas(1536, 512)
  const g = ctx.createLinearGradient(0, 0, 0, 512)
  g.addColorStop(0, '#061018')
  g.addColorStop(1, '#03070c')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 1536, 512)

  // grid
  ctx.strokeStyle = 'rgba(34,211,238,0.10)'
  ctx.lineWidth = 1
  for (let x = 0; x <= 1536; x += 48) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, 512)
    ctx.stroke()
  }
  for (let y = 0; y <= 512; y += 48) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(1536, y)
    ctx.stroke()
  }

  ctx.font = '700 66px "Courier New", monospace'
  ctx.fillStyle = '#7ff3ff'
  ctx.shadowColor = '#22d3ee'
  ctx.shadowBlur = 26
  ctx.fillText('ANTICOMPANY // DEOBF DIVISION', 84, 114)
  ctx.shadowBlur = 0

  ctx.font = '400 30px "Courier New", monospace'
  ctx.fillStyle = '#f472b6'
  ctx.fillText('LEVEL −3  ·  UNDERGROUND  ·  BOSS: ANTILUA', 52, 168)

  ctx.strokeStyle = 'rgba(34,211,238,0.5)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(48, 196)
  ctx.lineTo(1488, 196)
  ctx.stroke()

  const rows = [
    ['TARGET', 'ANTILUA-DEOBFUSCATOR'],
    ['MODE', 'CONTINUOUS STATIC ANALYSIS'],
    ['CREW', 'KURO / NYX / ZERO / VEX / GHOST'],
    ['BOSS', 'ANTILUA — REPORTS INBOX'],
    ['STATUS', 'NOMINAL — INTAKE OPEN'],
  ]
  ctx.font = '400 30px "Courier New", monospace'
  rows.forEach(([k, v], i) => {
    const y = 248 + i * 46
    ctx.fillStyle = '#4b6a7d'
    ctx.fillText(k, 52, y)
    ctx.fillStyle = i === 3 ? '#a3e635' : '#c9e9f2'
    ctx.fillText(v, 250, y)
  })

  // waveform
  ctx.strokeStyle = '#22d3ee'
  ctx.lineWidth = 3
  ctx.beginPath()
  for (let x = 0; x < 700; x += 4) {
    const y = 380 + Math.sin(x / 26) * 22 * Math.sin(x / 190) + (Math.random() - 0.5) * 10
    if (x === 0) ctx.moveTo(840 + x, y)
    else ctx.lineTo(840 + x, y)
  }
  ctx.stroke()

  // bars
  for (let i = 0; i < 14; i += 1) {
    const h = 20 + Math.random() * 110
    ctx.fillStyle = i % 3 === 0 ? '#f472b6' : 'rgba(34,211,238,0.7)'
    ctx.fillRect(860 + i * 44, 460 - h, 22, h)
  }

  // scanlines
  for (let y = 0; y < 512; y += 3) {
    ctx.fillStyle = 'rgba(0,0,0,0.16)'
    ctx.fillRect(0, y, 1536, 1)
  }

  const tex = finish(el)
  cache.set(key, tex)
  return tex
}

export function signTexture(title: string, sub: string, color = '#22d3ee'): THREE.Texture {
  const key = `sign:${title}:${sub}:${color}`
  const hit = cache.get(key)
  if (hit) return hit
  const { el, ctx } = canvas(512, 256)
  ctx.fillStyle = '#05080d'
  ctx.fillRect(0, 0, 512, 256)
  ctx.strokeStyle = color
  ctx.lineWidth = 6
  ctx.strokeRect(10, 10, 492, 236)
  ctx.font = '700 68px "Courier New", monospace'
  ctx.fillStyle = color
  ctx.shadowColor = color
  ctx.shadowBlur = 24
  ctx.textAlign = 'center'
  ctx.fillText(title, 256, 118)
  ctx.shadowBlur = 0
  ctx.font = '400 28px "Courier New", monospace'
  ctx.fillStyle = 'rgba(200,235,245,0.75)'
  ctx.fillText(sub, 256, 176)
  const tex = finish(el)
  cache.set(key, tex)
  return tex
}

export function nameplateTexture(name: string, role: string, color: string): THREE.Texture {
  const key = `plate:${name}:${role}:${color}`
  const hit = cache.get(key)
  if (hit) return hit
  const { el, ctx } = canvas(512, 160)
  ctx.clearRect(0, 0, 512, 160)
  ctx.fillStyle = 'rgba(4,8,14,0.82)'
  ctx.beginPath()
  ctx.roundRect(6, 6, 500, 148, 16)
  ctx.fill()
  ctx.strokeStyle = color
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.font = '700 58px "Courier New", monospace'
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.fillText(name, 256, 74)
  ctx.font = '400 24px "Courier New", monospace'
  ctx.fillStyle = 'rgba(190,220,232,0.8)'
  ctx.fillText(role.toUpperCase(), 256, 116)
  const tex = finish(el)
  cache.set(key, tex)
  return tex
}

export function bubbleTexture(text: string, color: string): THREE.Texture {
  const key = `bubble:${text}:${color}`
  const hit = cache.get(key)
  if (hit) return hit
  const { el, ctx } = canvas(512, 128)
  ctx.clearRect(0, 0, 512, 128)
  ctx.fillStyle = 'rgba(3,7,12,0.88)'
  ctx.beginPath()
  ctx.roundRect(8, 8, 496, 96, 14)
  ctx.fill()
  ctx.strokeStyle = color
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.font = '400 24px "Courier New", monospace'
  ctx.fillStyle = '#d9f4fb'
  ctx.textAlign = 'center'
  const clipped = text.length > 46 ? `${text.slice(0, 43)}...` : text
  ctx.fillText(clipped, 256, 68)
  const tex = finish(el)
  cache.set(key, tex)
  return tex
}

export function floorDecalTexture(): THREE.Texture {
  const key = 'decal'
  const hit = cache.get(key)
  if (hit) return hit
  const { el, ctx } = canvas(1024, 512)
  ctx.clearRect(0, 0, 1024, 512)
  ctx.strokeStyle = 'rgba(34,211,238,0.5)'
  ctx.lineWidth = 4
  ctx.strokeRect(24, 24, 976, 464)
  ctx.font = '700 132px "Courier New", monospace'
  ctx.fillStyle = 'rgba(34,211,238,0.55)'
  ctx.textAlign = 'center'
  ctx.fillText('ANTILUA', 512, 240)
  ctx.font = '400 46px "Courier New", monospace'
  ctx.fillStyle = 'rgba(244,114,182,0.6)'
  ctx.fillText('DEOBFUSCATION DIVISION · LEVEL −3', 512, 320)
  ctx.font = '400 34px "Courier New", monospace'
  ctx.fillStyle = 'rgba(163,230,53,0.5)'
  ctx.fillText('AUTHORISED PERSONNEL ONLY', 512, 400)
  const tex = finish(el)
  cache.set(key, tex)
  return tex
}

export function glowTexture(color = '#22d3ee'): THREE.Texture {  const key = `glow:${color}`
  const hit = cache.get(key)
  if (hit) return hit
  const { el, ctx } = canvas(128, 128)
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, color)
  g.addColorStop(0.35, `${color}66`)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const tex = finish(el)
  cache.set(key, tex)
  return tex
}
