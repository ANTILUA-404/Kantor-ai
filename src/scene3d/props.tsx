import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { bubbleTexture, glowTexture, hazardTexture, nameplateTexture, screenTexture, signTexture } from './textures'
import { HOLO, ROUTES, STATIONS, type Station } from './layout'
import type { AgentView } from '../types'

/* ------------------------------------------------------------------ atoms */

export function RBox({
  position,
  size,
  color = '#1b2230',
  roughness = 0.65,
  metalness = 0.35,
  emissive,
  emissiveIntensity = 1,
  opacity = 1,
}: {
  position: [number, number, number]
  size: [number, number, number]
  color?: string
  roughness?: number
  metalness?: number
  emissive?: string
  emissiveIntensity?: number
  opacity?: number
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        roughness={roughness}
        metalness={metalness}
        emissive={emissive || '#000000'}
        emissiveIntensity={emissive ? emissiveIntensity : 0}
        transparent={opacity < 1}
        opacity={opacity}
      />
    </mesh>
  )
}

export function Neon({
  position,
  size,
  color,
  rotation,
  opacity = 1,
}: {
  position: [number, number, number]
  size: [number, number, number]
  color: string
  rotation?: [number, number, number]
  opacity?: number
}) {
  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={size} />
      <meshBasicMaterial color={color} toneMapped={false} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  )
}

export function Glow({
  position,
  scale,
  color,
  opacity = 0.5,
}: {
  position: [number, number, number]
  scale: number | [number, number]
  color: string
  opacity?: number
}) {
  const tex = useMemo(() => glowTexture(color), [color])
  const s = Array.isArray(scale) ? scale : [scale, scale]
  return (
    <sprite position={position} scale={[s[0], s[1], 1]}>
      <spriteMaterial map={tex} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  )
}

/* --------------------------------------------------------------- furniture */

export function Desk({ station, color }: { station: Station; color: string }) {
  const screen = useMemo(() => screenTexture(), [])
  return (
    <group position={[station.desk[0], 0, station.desk[1]]} rotation={[0, station.rot, 0]}>
      {/* top */}
      <RBox position={[0, 0.8, 0]} size={[2.5, 0.08, 1.05]} color="#26313f" metalness={0.5} roughness={0.4} />
      <RBox position={[0, 0.755, 0]} size={[2.42, 0.04, 0.98]} color="#131b26" />
      <Neon position={[0, 0.795, -0.53]} size={[2.44, 0.015, 0.015]} color={color} opacity={0.85} />
      {/* legs */}
      <RBox position={[-1.12, 0.4, 0]} size={[0.08, 0.8, 0.9]} color="#1a2130" />
      <RBox position={[1.12, 0.4, 0]} size={[0.08, 0.8, 0.9]} color="#1a2130" />
      <RBox position={[0, 0.16, 0]} size={[2.1, 0.06, 0.1]} color="#1a2130" />
      {/* monitors */}
      {[-0.62, 0.62].map((x, i) => (
        <group key={x} position={[x, 0.86, 0.28]} rotation={[0, Math.PI + (i === 0 ? 0.16 : -0.16), 0]}>
          <RBox position={[0, 0.3, 0]} size={[1.02, 0.62, 0.05]} color="#080b10" />
          <mesh position={[0, 0.3, 0.031]}>
            <planeGeometry args={[0.95, 0.55]} />
            <meshBasicMaterial map={screen} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.3, 0.04]}>
            <planeGeometry args={[1.1, 0.7]} />
            <meshBasicMaterial
              map={glowTexture(color)}
              transparent
              opacity={0.28}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
          <RBox position={[0, -0.02, 0]} size={[0.1, 0.16, 0.1]} color="#0a0e14" />
          <Neon position={[0, -0.12, 0.03]} size={[0.9, 0.012, 0.01]} color={color} opacity={0.8} />
          <Neon position={[0, 0.34, -0.035]} size={[0.9, 0.02, 0.01]} color={color} opacity={0.55} />
        </group>
      ))}
      {/* keyboard + mug + papers */}
      <RBox position={[0, 0.855, -0.2]} size={[0.78, 0.03, 0.26]} color="#0a0e14" />
      <mesh position={[0, 0.847, -0.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.1, 0.8]} />
        <meshBasicMaterial
          map={glowTexture(color)}
          transparent
          opacity={0.12}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh position={[0.98, 0.9, -0.24]}>
        <cylinderGeometry args={[0.055, 0.045, 0.1, 10]} />
        <meshStandardMaterial color="#20262f" roughness={0.5} />
      </mesh>
      <Neon position={[0.98, 0.94, -0.24]} size={[0.1, 0.01, 0.1]} color="#f472b6" opacity={0.6} />
      <RBox position={[-0.98, 0.845, -0.24]} size={[0.24, 0.02, 0.3]} color="#c8ccd2" roughness={0.9} metalness={0} />
      {/* underglow */}
      <Neon position={[0, 0.72, -0.52]} size={[2.3, 0.02, 0.02]} color={color} opacity={0.9} />
      <Glow position={[0, 0.4, -0.6]} scale={[2.6, 1.1]} color={color} opacity={0.14} />
      <pointLight position={[0, 1.35, 0.15]} color={color} intensity={4.5} distance={4.2} decay={2} />
    </group>
  )
}

export function Chair({ station }: { station: Station }) {
  const backX = station.x - Math.sin(station.rot) * 0.66
  const backZ = station.z - Math.cos(station.rot) * 0.66
  return (
    <group position={[backX, 0, backZ]} rotation={[0, station.rot, 0]}>
      <RBox position={[0, 0.46, 0]} size={[0.5, 0.07, 0.5]} color="#141922" />
      <RBox position={[0, 0.78, -0.22]} size={[0.5, 0.56, 0.07]} color="#141922" />
      <RBox position={[0, 0.24, 0]} size={[0.08, 0.4, 0.08]} color="#0f141c" />
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.28, 0.3, 0.05, 12]} />
        <meshStandardMaterial color="#0b0f15" metalness={0.6} roughness={0.5} />
      </mesh>
    </group>
  )
}

export function ServerRack({ position, seed }: { position: [number, number]; seed: number }) {
  const leds = useRef<Array<THREE.Mesh | null>>([])
  const colors = ['#22d3ee', '#a3e635', '#f472b6', '#fbbf24']
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    leds.current.forEach((mesh, i) => {
      if (!mesh) return
      const on = Math.sin(t * (1.6 + ((i + seed) % 5) * 0.45) + i * 1.7) > -0.25
      mesh.visible = on
    })
  })
  return (
    <group position={[position[0], 0, position[1]]} rotation={[0, position[0] > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
      <RBox position={[0, 1.25, 0]} size={[1.7, 2.5, 1.0]} color="#0d1219" metalness={0.55} roughness={0.45} />
      <RBox position={[0, 2.52, 0]} size={[1.74, 0.06, 1.04]} color="#1b2230" />
      {/* front vents */}
      {Array.from({ length: 9 }).map((_, row) => (
        <group key={row} position={[0, 0.35 + row * 0.24, 0.505]}>
          <RBox position={[0, 0, 0]} size={[1.5, 0.19, 0.03]} color="#111823" />
          <Neon position={[-0.66, 0, 0.02]} size={[0.03, 0.05, 0.01]} color={colors[(row + seed) % colors.length]} opacity={0.9} />
          {Array.from({ length: 4 }).map((_, i) => (
            <mesh
              key={i}
              ref={(el) => {
                leds.current[row * 4 + i] = el
              }}
              position={[-0.34 + i * 0.2, 0, 0.025]}
            >
              <boxGeometry args={[0.05, 0.03, 0.01]} />
              <meshBasicMaterial color={colors[(row + i) % colors.length]} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
      <Neon position={[0, 0.12, 0.52]} size={[1.4, 0.015, 0.01]} color="#22d3ee" opacity={0.5} />
      <Glow position={[0, 1.3, 0.9]} scale={[2.4, 2.8]} color="#22d3ee" opacity={0.1} />
    </group>
  )
}

export function HoloTable() {
  const holo = useRef<THREE.Group>(null)
  const ring = useRef<THREE.Mesh>(null)
  const bars = useRef<THREE.Group>(null)
  const screen = useMemo(() => screenTexture(), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (holo.current) {
      holo.current.rotation.y = t * 0.35
      holo.current.position.y = 1.95 + Math.sin(t * 1.4) * 0.04
    }
    if (ring.current) ring.current.rotation.z = -t * 0.6
    if (bars.current) bars.current.rotation.y = -t * 0.5
  })
  return (
    <group position={[HOLO.x, 0, HOLO.z]}>
      <mesh position={[0, 0.16, 0]} receiveShadow>
        <cylinderGeometry args={[1.9, 2.05, 0.32, 32]} />
        <meshStandardMaterial color="#0e141d" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.33, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.55, 1.75, 48]} />
        <meshBasicMaterial color="#22d3ee" toneMapped={false} transparent opacity={0.75} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={ring} position={[0, 0.36, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.15, 1.2, 48, 1, 0.3, 4.2]} />
        <meshBasicMaterial color="#f472b6" toneMapped={false} transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.34, 0.52, 0.6, 16]} />
        <meshStandardMaterial color="#131a24" metalness={0.6} roughness={0.4} />
      </mesh>

      <group ref={holo} position={[0, 1.95, 0]}>
        <mesh>
          <icosahedronGeometry args={[0.72, 1]} />
          <meshBasicMaterial color="#22d3ee" wireframe toneMapped={false} transparent opacity={0.55} />
        </mesh>
        <mesh rotation={[0.4, 0.2, 0.6]}>
          <torusGeometry args={[0.95, 0.008, 8, 64]} />
          <meshBasicMaterial color="#f472b6" toneMapped={false} />
        </mesh>
        <mesh rotation={[1.2, 0.8, 0.2]}>
          <torusGeometry args={[1.08, 0.006, 8, 64]} />
          <meshBasicMaterial color="#a3e635" toneMapped={false} />
        </mesh>
        <group ref={bars}>
          {Array.from({ length: 10 }).map((_, i) => {
            const a = (i / 10) * Math.PI * 2
            return (
              <mesh key={i} position={[Math.cos(a) * 1.3, -0.1 + (i % 3) * 0.09, Math.sin(a) * 1.3]}>
                <boxGeometry args={[0.02, 0.18 + (i % 4) * 0.07, 0.02]} />
                <meshBasicMaterial color={i % 3 === 0 ? '#fbbf24' : '#22d3ee'} toneMapped={false} />
              </mesh>
            )
          })}
        </group>
      </group>

      <Glow position={[0, 1.9, 0]} scale={[4.4, 4.4]} color="#22d3ee" opacity={0.2} />
      <pointLight position={[0, 1.8, 0]} color="#22d3ee" intensity={9} distance={7} decay={2} />

      {/* floating console screens */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 1.55, 1.5, 0.15]} rotation={[0, -side * 0.9, 0]}>
          <RBox position={[0, 0, 0]} size={[0.72, 0.44, 0.02]} color="#060a10" />
          <mesh position={[0, 0, 0.014]}>
            <planeGeometry args={[0.66, 0.38]} />
            <meshBasicMaterial map={screen} toneMapped={false} />
          </mesh>
          <Neon position={[0, -0.23, 0.01]} size={[0.7, 0.01, 0.01]} color="#f472b6" />
        </group>
      ))}
    </group>
  )
}

export function BigScreen() {
  const tex = useMemo(() => screenTexture(), [])
  const glow = useMemo(() => glowTexture('#22d3ee'), [])
  return (
    <group position={[0, 3.15, -9.93]}>
      <RBox position={[0, 0, -0.08]} size={[12.7, 3.6, 0.16]} color="#0a0f16" metalness={0.6} roughness={0.4} />
      <mesh position={[0, 0, 0.015]}>
        <planeGeometry args={[12.2, 3.3]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.03]}>
        <planeGeometry args={[13.6, 4.6]} />
        <meshBasicMaterial map={glow} transparent opacity={0.22} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <pointLight position={[0, 0, 1.6]} color="#22d3ee" intensity={14} distance={16} decay={2} />
      <Neon position={[0, -1.85, 0.04]} size={[12.4, 0.02, 0.02]} color="#f472b6" opacity={0.7} />
    </group>
  )
}

export function CeilingLamp({ position }: { position: [number, number] }) {
  const shade = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!shade.current) return
    const flicker = 0.92 + Math.sin(clock.elapsedTime * 7.3 + position[0]) * 0.04 + Math.random() * 0.03
    shade.current.scale.y = flicker
  })
  return (
    <group position={[position[0], 0, position[1]]}>
      <mesh position={[0, 5.15, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.65, 6]} />
        <meshStandardMaterial color="#1a2130" />
      </mesh>
      <group ref={shade} position={[0, 4.72, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.5, 0.1, 0.5]} />
          <meshStandardMaterial color="#1a2130" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.06, 0]}>
          <boxGeometry args={[1.35, 0.02, 0.38]} />
          <meshBasicMaterial color="#cdf6ff" toneMapped={false} />
        </mesh>
      </group>
      <pointLight position={[0, 4.45, 0]} color="#bfefff" intensity={22} distance={13} decay={2} />
      <Glow position={[0, 4.62, 0]} scale={[2.6, 1.4]} color="#bfefff" opacity={0.28} />
      <Glow position={[0, 0.03, 0]} scale={[4.2, 4.2]} color="#9fe8ff" opacity={0.07} />
    </group>
  )
}

export function Crate({ position, rotation = 0, scale = 1 }: { position: [number, number]; rotation?: number; scale?: number }) {
  const hazard = useMemo(() => hazardTexture(), [])
  return (
    <group position={[position[0], 0, position[1]]} rotation={[0, rotation, 0]} scale={scale}>
      <RBox position={[0, 0.45, 0]} size={[1.1, 0.9, 0.9]} color="#1c232f" metalness={0.4} roughness={0.6} />
      <mesh position={[0, 0.45, 0.451]}>
        <planeGeometry args={[1.05, 0.16]} />
        <meshBasicMaterial map={hazard} toneMapped={false} />
      </mesh>
      <Neon position={[0, 0.86, 0.4]} size={[0.5, 0.01, 0.01]} color="#fbbf24" opacity={0.6} />
    </group>
  )
}

export function VendingMachine({ position, rotation = 0 }: { position: [number, number]; rotation?: number }) {
  const tex = useMemo(() => signTexture('DRINK', 'LEVEL −3', '#f472b6'), [])
  return (
    <group position={[position[0], 0, position[1]]} rotation={[0, rotation, 0]}>
      <RBox position={[0, 1.05, 0]} size={[1.25, 2.1, 0.85]} color="#101722" metalness={0.5} roughness={0.45} />
      <mesh position={[0, 1.25, 0.431]}>
        <planeGeometry args={[0.98, 1.1]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      <Neon position={[0, 0.42, 0.44]} size={[0.9, 0.02, 0.01]} color="#f472b6" opacity={0.8} />
      <Glow position={[0, 1.2, 0.7]} scale={[2, 2.4]} color="#f472b6" opacity={0.16} />
    </group>
  )
}

export function Elevator() {
  const tex = useMemo(() => signTexture('LIFT', 'SURFACE ACCESS', '#a3e635'), [])
  return (
    <group position={[-13.93, 0, 6.6]} rotation={[0, Math.PI / 2, 0]}>
      <RBox position={[0, 1.8, 0]} size={[3.1, 3.6, 0.14]} color="#0c1119" metalness={0.7} roughness={0.4} />
      <RBox position={[-0.78, 1.8, 0.09]} size={[1.42, 3.1, 0.06]} color="#1a2330" metalness={0.8} roughness={0.3} />
      <RBox position={[0.78, 1.8, 0.09]} size={[1.42, 3.1, 0.06]} color="#1a2330" metalness={0.8} roughness={0.3} />
      <Neon position={[0, 1.8, 0.13]} size={[0.03, 3.0, 0.01]} color="#22d3ee" opacity={0.8} />
      <mesh position={[0, 3.5, 0.1]}>
        <planeGeometry args={[1.5, 0.5]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      <mesh position={[1.55, 1.35, 0.12]}>
        <boxGeometry args={[0.16, 0.3, 0.03]} />
        <meshBasicMaterial color="#a3e635" toneMapped={false} />
      </mesh>
      <Glow position={[0, 1.9, 0.5]} scale={[3.4, 3.6]} color="#a3e635" opacity={0.12} />
    </group>
  )
}

export function Cables() {
  const paths: Array<Array<[number, number, number]>> = [
    [[-12, 0.03, -1], [-7, 0.03, 1.2], [-2, 0.03, 0.4], [3, 0.03, 1.6], [9, 0.03, -0.6]],
    [[12.4, 0.03, -7], [10.5, 0.03, -3], [10.8, 0.03, 2.4]],
    [[-10, 0.03, 6], [-6, 0.03, 5.2], [-1.2, 0.03, 6.4]],
  ]
  const geos = useMemo(
    () =>
      paths.map((points) => {
        const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)))
        return new THREE.TubeGeometry(curve, 40, 0.035, 6, false)
      }),
    [],
  )
  return (
    <group>
      {geos.map((geo, i) => (
        <mesh key={i} geometry={geo} castShadow>
          <meshStandardMaterial color={i === 1 ? '#12161c' : '#0c1016'} roughness={0.9} metalness={0.1} />
        </mesh>
      ))}
    </group>
  )
}

export function WarningStrip({ position, rotation = 0, width = 3 }: { position: [number, number]; rotation?: number; width?: number }) {
  const tex = useMemo(() => hazardTexture(), [])
  return (
    <mesh position={[position[0], 0.012, position[1]]} rotation={[-Math.PI / 2, 0, rotation]}>
      <planeGeometry args={[width, 0.45]} />
      <meshBasicMaterial map={tex} toneMapped={false} transparent opacity={0.85} />
    </mesh>
  )
}

/* ------------------------------------------------------------------ agents */

function shortestAngle(from: number, to: number) {
  let d = to - from
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return d
}

export function AgentAvatar({
  agent,
  index,
  onSelect,
}: {
  agent: AgentView
  index: number
  onSelect: (id: string) => void
}) {
  const group = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const plate = useMemo(
    () => nameplateTexture(agent.codename, agent.role.split(' ')[0], agent.color),
    [agent.codename, agent.role, agent.color],
  )
  const bubble = useMemo(() => bubbleTexture(agent.task, agent.color), [agent.task, agent.color])
  const station = STATIONS.find((s) => s.id === agent.id) || STATIONS[0]
  const route = ROUTES[agent.id] || [[station.x, station.z]]
  const pos = useRef(new THREE.Vector3(station.x, 0, station.z))
  const facing = useRef(station.rot)
  const working = agent.state === 'working' || agent.state === 'publishing' || agent.state === 'blocked'

  useFrame(({ clock }, dt) => {
    if (!group.current) return
    const t = clock.elapsedTime
    let targetX = station.x
    let targetZ = station.z
    if (agent.state === 'idle') {
      const step = Math.floor(t / 13 + index * 1.7) % route.length
      targetX = route[step][0]
      targetZ = route[step][1]
    }
    const dx = targetX - pos.current.x
    const dz = targetZ - pos.current.z
    const dist = Math.hypot(dx, dz)
    if (dist > 0.08) {
      const speed = Math.min(dist, dt * 1.35)
      pos.current.x += (dx / dist) * speed
      pos.current.z += (dz / dist) * speed
      const want = Math.atan2(dx, dz)
      facing.current += shortestAngle(facing.current, want) * Math.min(1, dt * 4)
    } else {
      facing.current += shortestAngle(facing.current, station.rot) * Math.min(1, dt * 3)
    }
    group.current.position.set(pos.current.x, 0, pos.current.z)
    group.current.rotation.y = facing.current

    if (body.current) {
      const moving = dist > 0.15
      body.current.position.y = moving ? Math.abs(Math.sin(t * 7)) * 0.05 : Math.sin(t * 1.6 + index) * 0.012
      body.current.rotation.x = moving ? Math.sin(t * 7) * 0.04 : 0
    }
  })

  return (
    <group ref={group} position={[station.x, 0, station.z]} rotation={[0, station.rot, 0]}>
      <group
        ref={body}
        onClick={(e) => {
          e.stopPropagation()
          onSelect(agent.id)
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'default'
        }}
      >
        {/* floor ring */}
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.38, 0.52, 24]} />
          <meshBasicMaterial color={agent.color} transparent opacity={working ? 0.9 : 0.3} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
        {/* legs */}
        <RBox position={[-0.1, 0.4, 0]} size={[0.15, 0.8, 0.18]} color="#0d1118" />
        <RBox position={[0.1, 0.4, 0]} size={[0.15, 0.8, 0.18]} color="#0d1118" />
        {/* torso */}
        <mesh position={[0, 1.05, 0]} castShadow>
          <capsuleGeometry args={[0.24, 0.55, 6, 12]} />
          <meshStandardMaterial color="#232d3d" roughness={0.5} metalness={0.4} />
        </mesh>
        {/* chest light */}
        <Neon position={[0, 1.16, 0.23]} size={[0.12, 0.03, 0.01]} color={agent.color} />
        {/* shoulder rim */}
        <Neon position={[-0.29, 1.32, 0]} size={[0.02, 0.02, 0.26]} color={agent.color} opacity={0.85} />
        <Neon position={[0.29, 1.32, 0]} size={[0.02, 0.02, 0.26]} color={agent.color} opacity={0.85} />
        {/* shoulders */}
        <RBox position={[-0.27, 1.3, 0]} size={[0.14, 0.14, 0.3]} color="#0f141c" />
        <RBox position={[0.27, 1.3, 0]} size={[0.14, 0.14, 0.3]} color="#0f141c" />
        {/* head */}
        <mesh position={[0, 1.62, 0]} castShadow>
          <sphereGeometry args={[0.17, 16, 16]} />
          <meshStandardMaterial color="#1b2330" roughness={0.5} metalness={0.4} />
        </mesh>
        {/* visor */}
        <mesh position={[0, 1.63, 0.15]}>
          <boxGeometry args={[0.26, 0.075, 0.03]} />
          <meshBasicMaterial color={agent.color} toneMapped={false} />
        </mesh>
        <Glow position={[0, 1.63, 0.24]} scale={[0.6, 0.32]} color={agent.color} opacity={working ? 0.55 : 0.3} />
        {/* headset */}
        <mesh position={[0, 1.7, -0.05]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.18, 0.012, 6, 20, Math.PI]} />
          <meshStandardMaterial color="#0b0f15" />
        </mesh>
      </group>

      {/* nameplate */}
      <sprite position={[0, 2.34, 0]} scale={[1.5, 0.47, 1]}>
        <spriteMaterial map={plate} transparent depthWrite={false} />
      </sprite>

      {working && (
        <sprite position={[0, 2.86, 0]} scale={[2.5, 0.62, 1]}>
          <spriteMaterial map={bubble} transparent depthWrite={false} />
        </sprite>
      )}

      {agent.state === 'blocked' && <Glow position={[0, 1.3, 0]} scale={[1.8, 2.2]} color="#ef4444" opacity={0.35} />}
    </group>
  )
}

/* -------------------------------------------------------------------- dust */

export function Dust({ count = 420 }: { count?: number }) {
  const points = useRef<THREE.Points>(null)
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i += 1) {
      arr[i * 3] = (Math.random() - 0.5) * 26
      arr[i * 3 + 1] = Math.random() * 5.4
      arr[i * 3 + 2] = (Math.random() - 0.5) * 18
    }
    return arr
  }, [count])
  useFrame(({ clock }) => {
    if (!points.current) return
    points.current.rotation.y = clock.elapsedTime * 0.012
    points.current.position.y = Math.sin(clock.elapsedTime * 0.2) * 0.1
  })
  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.035} color="#9fe8ff" transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  )
}

/* --------------------------------------------------------------- boss desk */

export function BossDesk({ unread, onSelect }: { unread: number; onSelect: (id: string) => void }) {
  const plate = useMemo(() => nameplateTexture('ANTILUA', 'BOSS', '#f472b6'), [])
  const screen = useMemo(() => screenTexture(), [])
  const papers = Math.min(8, unread)
  const rot = Math.atan2(10.2, 7.2)

  return (
    <group position={[-10.2, 0, -7.2]} rotation={[0, rot, 0]}>
      <group
        onClick={(e) => {
          e.stopPropagation()
          onSelect('boss')
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'default'
        }}
      >
        {/* raised platform */}
        <RBox position={[0, 0.09, 0.2]} size={[4.8, 0.18, 3.3]} color="#0b1018" metalness={0.6} roughness={0.5} />
        <Neon position={[0, 0.19, 1.86]} size={[4.6, 0.02, 0.02]} color="#f472b6" opacity={0.7} />
        <Neon position={[-2.36, 0.19, 0.2]} size={[0.02, 0.02, 3.2]} color="#22d3ee" opacity={0.4} />
        <Neon position={[2.36, 0.19, 0.2]} size={[0.02, 0.02, 3.2]} color="#22d3ee" opacity={0.4} />

        {/* desk */}
        <RBox position={[0, 0.98, 0.55]} size={[2.9, 0.09, 1.15]} color="#2a2233" metalness={0.5} roughness={0.45} />
        <RBox position={[0, 0.93, 0.55]} size={[2.8, 0.04, 1.05]} color="#141018" />
        <Neon position={[0, 1.03, 1.14]} size={[2.86, 0.02, 0.02]} color="#f472b6" opacity={0.9} />
        <RBox position={[-1.3, 0.5, 0.55]} size={[0.08, 0.9, 1.0]} color="#1a1420" />
        <RBox position={[1.3, 0.5, 0.55]} size={[0.08, 0.9, 1.0]} color="#1a1420" />

        {/* monitors facing the boss */}
        {[-0.72, 0.72].map((x) => (
          <group key={x} position={[x, 1.03, 0.92]} rotation={[0, Math.PI, 0]}>
            <RBox position={[0, 0.34, 0]} size={[1.06, 0.64, 0.05]} color="#080b10" />
            <mesh position={[0, 0.34, 0.031]}>
              <planeGeometry args={[0.99, 0.57]} />
              <meshBasicMaterial map={screen} toneMapped={false} />
            </mesh>
            <Neon position={[0, -0.02, 0.03]} size={[0.95, 0.012, 0.01]} color="#f472b6" opacity={0.8} />
          </group>
        ))}

        {/* report stack — grows with unread reports */}
        {Array.from({ length: papers }).map((_, i) => (
          <mesh key={i} position={[-1.02, 1.05 + i * 0.025, 0.35]} rotation={[0, i * 0.14, 0]}>
            <boxGeometry args={[0.42, 0.02, 0.3]} />
            <meshStandardMaterial color="#d8dee8" roughness={0.9} metalness={0} />
          </mesh>
        ))}
        {papers > 0 && <Glow position={[-1.02, 1.12, 0.35]} scale={[0.9, 0.9]} color="#f472b6" opacity={0.22} />}

        {/* chair */}
        <RBox position={[0, 0.55, -0.5]} size={[0.55, 0.08, 0.55]} color="#1a1420" />
        <RBox position={[0, 0.9, -0.76]} size={[0.55, 0.6, 0.08]} color="#1a1420" />

        {/* signage */}
        <mesh position={[0, 3.05, -0.1]}>
          <planeGeometry args={[2.6, 0.55]} />
          <meshBasicMaterial map={plate} transparent toneMapped={false} />
        </mesh>
        <Glow position={[0, 2.2, 0.4]} scale={[3.4, 2.2]} color="#f472b6" opacity={0.1} />
        <pointLight position={[0, 1.6, 0.6]} color="#f472b6" intensity={7} distance={6} decay={2} />

        {/* glass office shell */}
        <mesh position={[0, 1.7, -1.62]}>
          <boxGeometry args={[4.7, 3.2, 0.05]} />
          <meshStandardMaterial color="#9fe8ff" transparent opacity={0.12} roughness={0.05} metalness={0.2} />
        </mesh>
        <mesh position={[-2.33, 1.7, 0.2]}>
          <boxGeometry args={[0.05, 3.2, 3.3]} />
          <meshStandardMaterial color="#9fe8ff" transparent opacity={0.12} roughness={0.05} metalness={0.2} />
        </mesh>
        <mesh position={[0, 3.35, 0.2]}>
          <boxGeometry args={[4.7, 0.08, 3.4]} />
          <meshStandardMaterial color="#1b2230" metalness={0.6} roughness={0.4} />
        </mesh>
        <Neon position={[0, 3.28, 0.2]} size={[4.2, 0.02, 0.03]} color="#f472b6" opacity={0.5} />
      </group>
    </group>
  )
}
