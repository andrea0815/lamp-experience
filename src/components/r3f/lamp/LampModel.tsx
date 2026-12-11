import { useEffect, useMemo, useRef } from 'react'
import { Html, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import lampModelUrl from '../../../assets/models/gltf/Lamp.gltf?url'
import lampBufferUrl from '../../../assets/models/gltf/Lamp.bin?url'
import lampColor1Url from '../../../assets/models/gltf/textures/Lamp Color 1.png?url'
import lampColor2Url from '../../../assets/models/gltf/textures/Lamp Color 2.png?url'
import lampMetallicRoughness1Url from '../../../assets/models/gltf/textures/Lamp Metallic 1-Lamp Roughness 1.png?url'
import lampMetallicRoughness2Url from '../../../assets/models/gltf/textures/Lamp Metallic 2-Lamp Roughness 2.png?url'
import lampNormal1Url from '../../../assets/models/gltf/textures/Lamp Normals Tangent 1.png?url'
import lampNormal2Url from '../../../assets/models/gltf/textures/Lamp Normals Tangent 2.png?url'
import {
  LAMP_JOINTS,
  PENDULUM_BONE,
  createBeamSettings,
  createLightSettings,
  createPendulumSettings,
  type LampColor,
} from '../../../config/lamp'
import LampLight from './LampLight'
import useBulbGlow from './useBulbGlow'
import useLampGui from './useLampGui'
import useLampMaterials from './useLampMaterials'
import useLampRigAnimation from './useLampRigAnimation'
import useLampFlicker from './useLampFlicker'
import useLampShadeLight from './useLampShadeLight'

type LampModelProps = {
  power: boolean
  color: LampColor
  brightness: number
  jointTargets: Record<string, number>
  selectedJoint: string | null
}

const SELECTED_JOINT_DOM_OFFSET = new THREE.Vector3(0.2, 0.2, 0)

const LAMP_ASSET_URLS: Record<string, string> = {
  'Lamp.bin': lampBufferUrl,
  'textures/Lamp Color 1.png': lampColor1Url,
  'textures/Lamp Color 2.png': lampColor2Url,
  'textures/Lamp Metallic 1-Lamp Roughness 1.png': lampMetallicRoughness1Url,
  'textures/Lamp Metallic 2-Lamp Roughness 2.png': lampMetallicRoughness2Url,
  'textures/Lamp Normals Tangent 1.png': lampNormal1Url,
  'textures/Lamp Normals Tangent 2.png': lampNormal2Url,
}

function configureLampLoader(loader: { manager: THREE.LoadingManager }) {
  loader.manager.setURLModifier((url) => {
    const decodedUrl = decodeURIComponent(url)
    const asset = Object.entries(LAMP_ASSET_URLS).find(([path]) => decodedUrl.endsWith(path))
    return asset?.[1] ?? url
  })
}

function SelectedJointDom({ anchor }: { anchor: THREE.Object3D }) {
  const group = useRef<THREE.Group>(null)
  const position = useMemo(() => new THREE.Vector3(), [])

  useFrame(() => {
    if (!group.current) return
    anchor.getWorldPosition(position)
    group.current.position.copy(position).add(SELECTED_JOINT_DOM_OFFSET)
  })

  return (
    <group ref={group}>
      <Html center style={{ pointerEvents: 'none' }}>
        <div className="selected-joint-dom">Press{"  "}
          <span className='tracking-widest px-1 border inline'>W</span>
          /
          <span className='tracking-widest px-1 border inline'>S</span>
        </div>
      </Html>
    </group>
  )
}

export default function LampModel({ power, color, brightness, jointTargets, selectedJoint }: LampModelProps) {
  const gltf = useGLTF(lampModelUrl, true, true, configureLampLoader)
  const scene = useMemo(() => clone(gltf.scene), [gltf.scene])
  const beam = useMemo(createBeamSettings, [])
  const light = useMemo(createLightSettings, [])
  const pendulum = useMemo(createPendulumSettings, [])
  const jointValues = useMemo(
    () => Object.fromEntries(LAMP_JOINTS.map((joint) => [joint.bone, joint.initial])),
    [],
  )
  Object.assign(jointValues, jointTargets)

  const flicker = useLampFlicker({
    color,
    brightness,
    power,
  })

  const shadeBone = useMemo(() => scene.getObjectByName(PENDULUM_BONE), [scene])
  useLampMaterials(scene)
  useLampGui(jointValues, beam, light, pendulum)
  const powerLevel = useLampRigAnimation(scene, power, jointValues, pendulum)
  useLampShadeLight(scene, shadeBone, light, color, brightness, powerLevel, flicker)
  useBulbGlow(scene, color, brightness, light, powerLevel, flicker)

  const selectedBone = useMemo(
    () => selectedJoint ? scene.getObjectByName(selectedJoint) : null,
    [scene, selectedJoint],
  )

  useEffect(() => {
    return () => {
      scene.traverse((object) => {
        if (object instanceof THREE.SkinnedMesh) object.skeleton.dispose()
      })
    }
  }, [scene])

  return (
    <>
      <primitive object={scene} />
      {selectedBone && <SelectedJointDom anchor={selectedBone} />}
      {shadeBone && (
        <LampLight
          anchor={shadeBone}
          debug={false}
          beam={beam}
          settings={light}
          color={color}
          brightness={brightness}
          powerLevel={powerLevel}
          flicker={flicker}
        />
      )}
    </>
  )
}

useGLTF.preload(lampModelUrl, true, true, configureLampLoader)
