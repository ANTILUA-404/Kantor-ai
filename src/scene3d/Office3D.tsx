import { useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Bunker } from './environment'
import { AgentAvatar } from './props'
import type { AgentView } from '../types'

function Controls() {
  const { camera, gl } = useThree()
  const controls = useRef<OrbitControls | null>(null)

  useEffect(() => {
    const c = new OrbitControls(camera, gl.domElement)
    c.target.set(0, 2.05, 0)
    c.enableDamping = true
    c.dampingFactor = 0.07
    c.rotateSpeed = 0.6
    c.zoomSpeed = 0.8
    c.panSpeed = 0.55
    c.screenSpacePanning = false
    c.minDistance = 6
    c.maxDistance = 26
    c.minPolarAngle = 0.3
    c.maxPolarAngle = Math.PI / 2 - 0.02
    c.autoRotate = false
    controls.current = c
    return () => {
      c.dispose()
      controls.current = null
    }
  }, [camera, gl])

  useFrame(() => controls.current?.update())
  return null
}

function CameraDrift({ active }: { active: boolean }) {
  const { camera } = useThree()
  const base = useRef<THREE.Vector3 | null>(null)
  useFrame(({ clock }) => {
    if (!active) return
    if (!base.current) base.current = camera.position.clone()
    const t = clock.elapsedTime * 0.08
    camera.position.x = base.current.x + Math.sin(t) * 0.35
    camera.position.y = base.current.y + Math.sin(t * 1.3) * 0.18
  })
  return null
}

export function Office3D({
  crew,
  onSelect,
  resetKey,
}: {
  crew: AgentView[]
  onSelect: (id: string) => void
  resetKey: number
}) {
  return (
    <Canvas
      key={resetKey}
      shadows
      dpr={[1, 1.8]}
      camera={{ position: [0.4, 5.3, 15.4], fov: 48, near: 0.1, far: 140 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.08
      }}
      onPointerMissed={() => onSelect('')}
      fallback={
        <div className="webgl-fallback">
          <p>WebGL tidak tersedia di browser ini.</p>
          <p>Buka panel CREW untuk melihat status tim.</p>
        </div>
      }
    >
      <color attach="background" args={['#04060b']} />
      <fog attach="fog" args={['#04060b', 20, 52]} />
      <Controls />
      <CameraDrift active={false} />
      <Bunker crew={crew} onSelect={onSelect} />
      {crew.map((agent, index) => (
        <AgentAvatar key={agent.id} agent={agent} index={index} onSelect={onSelect} />
      ))}
    </Canvas>
  )
}
