export const ROOM = {
  minX: -14,
  maxX: 14,
  minZ: -10,
  maxZ: 10,
  height: 5.8,
}

export interface Station {
  id: string
  x: number
  z: number
  /** yaw the operator faces (towards the holo table) */
  rot: number
  desk: [number, number]
}

function station(id: string, x: number, z: number): Station {
  const len = Math.hypot(x, z) || 1
  const dx = -x / len
  const dz = -z / len
  return {
    id,
    x,
    z,
    rot: Math.atan2(dx, dz),
    desk: [x + dx * 0.85, z + dz * 0.85],
  }
}

const RING = 6.6
function ringStation(id: string, deg: number): Station {
  const a = (deg * Math.PI) / 180
  return station(id, Math.cos(a) * RING, Math.sin(a) * RING)
}

/** Six desks on an even hexagon, every operator facing the holo table. */
const ORDER = ['vex', 'echo', 'ghost', 'kuro', 'nyx', 'zero', 'warden', 'forge']

/** Every agent gets an evenly spaced desk facing the holo table. */
export const STATIONS: Station[] = ORDER.map((id, index) =>
  ringStation(id, (360 / ORDER.length) * index),
)

export const HOLO = { x: 0, z: -0.4 }

export const RACKS: Array<[number, number]> = [
  [13.1, -8.2],
  [13.1, -6.2],
  [13.1, -4.2],
  [13.1, -2.2],
  [13.1, -0.2],
  [13.1, 1.8],
  [-13.1, -8.2],
  [-13.1, -6.2],
  [-13.1, -4.2],
]

export const LAMPS: Array<[number, number]> = [
  ...STATIONS.map((s) => [s.x, s.z] as [number, number]),
  [0, -0.4],
  [-10.2, -7.2],
]

export const ROUTES: Record<string, Array<[number, number]>> = {
  kuro: [[-11.6, 2.2], [-9.0, 5.6], [-3.0, 1.2], [-7.2, 0]],
  nyx: [[-6.2, -7.4], [2.6, -7.6], [1.0, -2.8], [-3.6, -6.23]],
  zero: [[6.2, -7.4], [10.8, -4.2], [2.2, -2.8], [3.6, -6.23]],
  vex: [[10.8, 0.6], [6.4, 4.4], [1.6, 0.8], [7.2, 0]],
  echo: [[4.4, 7.4], [-2.6, 7.6], [1.0, 2.8], [3.6, 6.23]],
  ghost: [[-4.4, 7.4], [-9.6, 5.0], [-1.4, 2.2], [-3.6, 6.23]],
  warden: [[0.4, -4.2], [4.6, -5.4], [-2.2, -2.6], [0, -6.6]],
  forge: [[-0.4, -4.2], [-4.6, -5.4], [2.2, -2.6], [0, -6.6]],
}

export const WALKABLE = {
  minX: -12.6,
  maxX: 12.6,
  minZ: -8.6,
  maxZ: 8.6,
}
