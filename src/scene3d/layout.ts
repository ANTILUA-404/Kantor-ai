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

export const STATIONS: Station[] = [
  station('kuro', -8.6, -3.4),
  station('nyx', -4.1, 2.7),
  station('zero', 4.1, 2.7),
  station('vex', 8.6, -3.4),
  station('echo', -10.4, 4.6),
  station('ghost', 10.4, 5.2),
]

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
  [-7.5, -6.6],
  [7.5, -6.6],
  [-8.6, -3.4],
  [8.6, -3.4],
  [-4.1, 2.7],
  [4.1, 2.7],
  [0, 7.4],
]

export const ROUTES: Record<string, Array<[number, number]>> = {
  kuro: [[-10.8, 3.2], [-11.6, -0.8], [0, 0.4], [-8.6, -3.4]],
  nyx: [[-2.0, -6.4], [5.6, -6.6], [1.4, 0.4], [-4.1, 2.7]],
  zero: [[10.4, 4.2], [3.2, -5.6], [0.6, 0.6], [4.1, 2.7]],
  vex: [[11.4, -0.4], [5.2, -7.2], [0, 0.4], [8.6, -3.4]],
  echo: [[-11.8, 1.8], [-5.4, 6.6], [1.2, 0.6], [-10.4, 4.6]],
  ghost: [[-4.6, 7.4], [6.2, 7.2], [1.2, 0.6], [10.4, 5.2]],
}

export const WALKABLE = {
  minX: -12.6,
  maxX: 12.6,
  minZ: -8.6,
  maxZ: 8.6,
}
