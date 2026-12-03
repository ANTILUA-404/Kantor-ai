import { useMemo } from 'react'
import * as THREE from 'three'
import { ROOM, RACKS, LAMPS, STATIONS } from './layout'
import { concreteTexture, floorDecalTexture, gratingTexture, hazardTexture, signTexture } from './textures'
import {
  BigScreen,
  BossDesk,
  Cables,
  CeilingLamp,
  Chair,
  Crate,
  Desk,
  Dust,
  Elevator,
  HoloTable,
  Neon,
  ServerRack,
  VendingMachine,
  WarningStrip,
} from './props'

function Shell() {
  const concrete = useMemo(() => concreteTexture(), [])
  const floor = useMemo(() => gratingTexture(), [])
  const hazard = useMemo(() => hazardTexture(), [])
  const levelSign = useMemo(() => signTexture('LEVEL −3', 'ANTILUA UNDERGROUND', '#22d3ee'), [])
  const vaultSign = useMemo(() => signTexture('SERVER VAULT', 'KEEP DOOR SEALED', '#f472b6'), [])
  const labSign = useMemo(() => signTexture('DEOBF LAB', 'STATIC ANALYSIS ONLY', '#a3e635'), [])
  const decal = useMemo(() => floorDecalTexture(), [])

  const width = ROOM.maxX - ROOM.minX
  const depth = ROOM.maxZ - ROOM.minZ

  return (
    <group>
      {/* bedrock outside the room so the cutaway never shows a void */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]}>
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color="#080c13" roughness={1} metalness={0} />
      </mesh>

      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 6]} receiveShadow>
        <planeGeometry args={[width + 4, depth + 14]} />
        <meshStandardMaterial
          map={floor}
          color="#c3d3e6"
          roughness={0.5}
          metalness={0.55}
          emissive="#0a1722"
          emissiveIntensity={0.9}
        />
      </mesh>

      {/* walls (single sided, facing inward → automatic cutaway) */}
      <mesh position={[0, ROOM.height / 2, ROOM.minZ]} receiveShadow>
        <planeGeometry args={[width, ROOM.height]} />
        <meshStandardMaterial map={concrete} color="#aebccf" roughness={0.95} metalness={0.05} emissive="#0a1420" emissiveIntensity={0.65} />
      </mesh>
      <mesh position={[0, ROOM.height / 2, ROOM.maxZ]} rotation={[0, Math.PI, 0]} receiveShadow>
        <planeGeometry args={[width, ROOM.height]} />
        <meshStandardMaterial map={concrete} color="#93a2b6" roughness={0.95} metalness={0.05} emissive="#0a1420" emissiveIntensity={0.65} />
      </mesh>
      <mesh position={[ROOM.minX, ROOM.height / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[depth, ROOM.height]} />
        <meshStandardMaterial map={concrete} color="#a2b1c5" roughness={0.95} metalness={0.05} emissive="#0a1420" emissiveIntensity={0.65} />
      </mesh>
      <mesh position={[ROOM.maxX, ROOM.height / 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[depth, ROOM.height]} />
        <meshStandardMaterial map={concrete} color="#a2b1c5" roughness={0.95} metalness={0.05} emissive="#0a1420" emissiveIntensity={0.65} />
      </mesh>

      {/* structural ribs on the back wall */}
      {[-12.7, -9.4, 9.4, 12.7].map((x) => (
        <mesh key={x} position={[x, ROOM.height / 2, ROOM.minZ + 0.14]}>
          <boxGeometry args={[0.34, ROOM.height, 0.28]} />
          <meshStandardMaterial color="#151b25" metalness={0.5} roughness={0.6} />
        </mesh>
      ))}

      {/* neon rails: floor + ceiling perimeter */}
      <Neon position={[0, 0.06, ROOM.minZ + 0.1]} size={[width - 0.6, 0.03, 0.05]} color="#22d3ee" />
      <Neon position={[0, 0.06, ROOM.maxZ - 0.1]} size={[width - 0.6, 0.03, 0.05]} color="#22d3ee" opacity={0.6} />
      <Neon position={[ROOM.minX + 0.1, 0.06, 0]} size={[0.05, 0.03, depth - 0.6]} color="#f472b6" opacity={0.7} />
      <Neon position={[ROOM.maxX - 0.1, 0.06, 0]} size={[0.05, 0.03, depth - 0.6]} color="#f472b6" opacity={0.7} />
      <Neon position={[0, ROOM.height - 0.1, ROOM.minZ + 0.12]} size={[width - 1, 0.035, 0.05]} color="#22d3ee" opacity={0.85} />
      <Neon position={[0, ROOM.height - 0.1, ROOM.maxZ - 0.12]} size={[width - 1, 0.035, 0.05]} color="#22d3ee" opacity={0.55} />
      <Neon position={[ROOM.minX + 0.12, ROOM.height - 0.1, 0]} size={[0.05, 0.035, depth - 1]} color="#f472b6" opacity={0.55} />
      <Neon position={[ROOM.maxX - 0.12, ROOM.height - 0.1, 0]} size={[0.05, 0.035, depth - 1]} color="#f472b6" opacity={0.55} />

      {/* wall conduits */}
      {[-11.5, -8.2, 5.2, 10.4].map((x) => (
        <mesh key={x} position={[x, 2.6, ROOM.minZ + 0.22]}>
          <boxGeometry args={[0.1, 4.6, 0.1]} />
          <meshStandardMaterial color="#101720" metalness={0.5} roughness={0.7} />
        </mesh>
      ))}

      {/* vertical wall accents */}
      {[-6.4, -1.8, 2.8, 7.2].map((z, i) => (
        <group key={`acc-${z}`}>
          <Neon position={[ROOM.minX + 0.18, 2.5, z]} size={[0.03, 3.6, 0.05]} color={i % 2 ? '#f472b6' : '#22d3ee'} opacity={0.4} />
          <Neon position={[ROOM.maxX - 0.18, 2.5, z]} size={[0.03, 3.6, 0.05]} color={i % 2 ? '#22d3ee' : '#f472b6'} opacity={0.4} />
        </group>
      ))}

      {/* signs */}
      <mesh position={[-11.2, 4.5, ROOM.minZ + 0.2]}>
        <planeGeometry args={[2.6, 1.3]} />
        <meshBasicMaterial map={levelSign} toneMapped={false} />
      </mesh>
      <mesh position={[10.9, 4.45, ROOM.minZ + 0.2]}>
        <planeGeometry args={[2.4, 1.2]} />
        <meshBasicMaterial map={vaultSign} toneMapped={false} />
      </mesh>
      <mesh position={[ROOM.minX + 0.2, 4.2, -5.4]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[2.4, 1.2]} />
        <meshBasicMaterial map={labSign} toneMapped={false} />
      </mesh>

      {/* operations floor plate: makes the seating ring read as one unit */}
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[8.7, 64]} />
        <meshStandardMaterial color="#0d1620" roughness={0.55} metalness={0.45} transparent opacity={0.9} />
      </mesh>
      <mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[8.62, 8.78, 72]} />
        <meshBasicMaterial color="#22d3ee" toneMapped={false} transparent opacity={0.55} side={THREE.DoubleSide} />
      </mesh>

      {/* ceiling frame — defines the room without covering the cutaway view */}
      {[[0, 5.66, ROOM.minZ + 0.12, width, 0.22], [0, 5.66, ROOM.maxZ - 0.12, width, 0.22]].map(([x, y, z, w, d], i) => (
        <mesh key={`beam-z-${i}`} position={[x as number, y as number, z as number]}>
          <boxGeometry args={[w as number, 0.18, d as number]} />
          <meshStandardMaterial color="#1b2431" metalness={0.6} roughness={0.45} />
        </mesh>
      ))}
      {[[ROOM.minX + 0.12, 5.66, 0], [ROOM.maxX - 0.12, 5.66, 0]].map(([x, y, z], i) => (
        <mesh key={`beam-x-${i}`} position={[x, y, z]}>
          <boxGeometry args={[0.22, 0.18, depth - 0.4]} />
          <meshStandardMaterial color="#1b2431" metalness={0.6} roughness={0.45} />
        </mesh>
      ))}

      {/* hazard strip along the back wall base */}
      <mesh position={[0, 0.22, ROOM.minZ + 0.02]}>
        <planeGeometry args={[width - 1.2, 0.3]} />
        <meshBasicMaterial map={hazard} toneMapped={false} transparent opacity={0.7} />
      </mesh>

      {/* floor decal */}
      <mesh position={[0, 0.014, 8.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7.2, 3.4]} />
        <meshBasicMaterial map={decal} transparent opacity={0.42} depthWrite={false} toneMapped={false} />
      </mesh>

      {/* support pillars */}
      {[[-13.3, -9.3], [13.3, -9.3], [-13.3, 9.3], [13.3, 9.3], [-13.3, 2.2], [13.3, 6.6]].map(([x, z]) => (
        <mesh key={`${x}:${z}`} position={[x, ROOM.height / 2, z]} castShadow>
          <boxGeometry args={[0.7, ROOM.height, 0.7]} />
          <meshStandardMaterial map={concrete} color="#7f8da1" roughness={0.9} metalness={0.1} />
        </mesh>
      ))}
    </group>
  )
}

export function Bunker({
  crew,
  unread,
  onSelect,
}: {
  crew: import('../types').AgentView[]
  unread: number
  onSelect: (id: string) => void
}) {
  return (
    <group>
      <Shell />

      <ambientLight intensity={0.55} color="#8fb6d6" />
      <hemisphereLight args={['#6d93b0', '#0d131c', 0.6]} />
      <pointLight position={[-11, 4.2, 7]} color="#3f7fa8" intensity={12} distance={22} decay={2} />
      <pointLight position={[11, 4.2, 7]} color="#8a4f7a" intensity={10} distance={22} decay={2} />
      <pointLight position={[0, 3.2, 8.4]} color="#2f5f7d" intensity={8} distance={16} decay={2} />

      <BigScreen />
      <HoloTable />
      <BossDesk unread={unread} onSelect={onSelect} />
      <Elevator />
      <Cables />

      {RACKS.map((position, i) => (
        <ServerRack key={`${position[0]}:${position[1]}`} position={position} seed={i} />
      ))}
      {LAMPS.map((position) => (
        <CeilingLamp key={`${position[0]}:${position[1]}`} position={position} />
      ))}

      {STATIONS.map((station) => {
        const agent = crew.find((c) => c.id === station.id)
        return (
          <group key={station.id}>
            <Desk station={station} color={agent?.color || '#22d3ee'} />
            <Chair station={station} />
          </group>
        )
      })}

      <Crate position={[-12.4, 2.4]} rotation={0.4} />
      <Crate position={[-11.5, 3.3]} rotation={-0.2} scale={0.8} />
      <Crate position={[12.0, 6.6]} rotation={1.1} scale={0.9} />
      <VendingMachine position={[-12.0, 8.5]} rotation={2.19} />
      <WarningStrip position={[0, -6.9]} width={4.5} />
      <WarningStrip position={[-6.5, 6.2]} rotation={0.5} width={3} />
      <WarningStrip position={[6.4, 6.2]} rotation={-0.5} width={3} />

      <Dust />
    </group>
  )
}
