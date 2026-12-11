import { type RefObject, useLayoutEffect, useMemo, useRef } from 'react'
import { useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import lampShadeLightUrl from '../../../assets/textures/light.png?url'
import type { LampColor, LampLightSettings } from '../../../config/lamp'
import {
  applyLampShadeLight,
  type LampShadeLightUniforms,
} from '../../../shaders/lampShadeLight'

const ROTATION_INTERVAL_MS = 100
const PROJECTION_WORLD_RADIUS = 0.34
const LIGHT_OVERLAY_STRENGTH = 1.5

export default function useLampShadeLight(
  scene: THREE.Object3D,
  anchor: THREE.Object3D | undefined,
  settings: LampLightSettings,
  color: LampColor,
  brightness: number,
  powerLevel: RefObject<number>,
  flicker: RefObject<number>,
) {
  const lightMap = useTexture(lampShadeLightUrl)
  const nextRotationAt = useRef(0)
  const lightWorldPosition = useMemo(() => new THREE.Vector3(), [])
  const projectedLightPosition = useMemo(() => new THREE.Vector3(), [])
  const projectedRadiusX = useMemo(() => new THREE.Vector3(), [])
  const projectedRadiusZ = useMemo(() => new THREE.Vector3(), [])
  const framebufferSize = useMemo(() => new THREE.Vector2(), [])
  const radiusScreenX = useMemo(() => new THREE.Vector2(), [])
  const radiusScreenZ = useMemo(() => new THREE.Vector2(), [])
  const uniforms = useMemo<LampShadeLightUniforms>(() => ({
    uLampShadeLightScreenPosition: { value: new THREE.Vector2() },
    uLampShadeLightScreenRadius: { value: 1 },
    uLampShadeLightMap: { value: lightMap },
    uLampShadeLightRotation: { value: 0 },
    uLampShadeLightColor: { value: new THREE.Color() },
    uLampShadeLightIntensity: { value: 0 },
    uLampShadeLightStrength: { value: LIGHT_OVERLAY_STRENGTH },
  }), [lightMap])

  useLayoutEffect(() => {
    lightMap.colorSpace = THREE.NoColorSpace
    lightMap.wrapS = THREE.ClampToEdgeWrapping
    lightMap.wrapT = THREE.ClampToEdgeWrapping
    lightMap.needsUpdate = true

    const shade = scene.getObjectByName('Lamp_Shade_Glass')
    if (!(shade instanceof THREE.Mesh)) return

    const materials = Array.isArray(shade.material) ? shade.material : [shade.material]
    materials.forEach((material) => {
      if (material instanceof THREE.MeshStandardMaterial) {
        applyLampShadeLight(material, uniforms)
      }
    })
  }, [lightMap, scene, uniforms])

  useFrame(({ camera, gl }) => {
    if (!anchor) return

    const { width: framebufferWidth, height: framebufferHeight } = gl.getDrawingBufferSize(framebufferSize)

    lightWorldPosition
      .set(0, settings.lightOffset, 0)
      .applyMatrix4(anchor.matrixWorld)
    projectedLightPosition.copy(lightWorldPosition).project(camera)
    uniforms.uLampShadeLightScreenPosition.value.set(
      (projectedLightPosition.x * 0.5 + 0.5) * framebufferWidth,
      (projectedLightPosition.y * 0.5 + 0.5) * framebufferHeight,
    )

    projectedRadiusX
      .set(PROJECTION_WORLD_RADIUS, settings.lightOffset, 0)
      .applyMatrix4(anchor.matrixWorld)
      .project(camera)
    projectedRadiusZ
      .set(0, settings.lightOffset, PROJECTION_WORLD_RADIUS)
      .applyMatrix4(anchor.matrixWorld)
      .project(camera)
    radiusScreenX.set(
      (projectedRadiusX.x * 0.5 + 0.5) * framebufferWidth,
      (projectedRadiusX.y * 0.5 + 0.5) * framebufferHeight,
    )
    radiusScreenZ.set(
      (projectedRadiusZ.x * 0.5 + 0.5) * framebufferWidth,
      (projectedRadiusZ.y * 0.5 + 0.5) * framebufferHeight,
    )
    uniforms.uLampShadeLightScreenRadius.value = Math.max(
      uniforms.uLampShadeLightScreenPosition.value.distanceTo(radiusScreenX),
      uniforms.uLampShadeLightScreenPosition.value.distanceTo(radiusScreenZ),
      1,
    )

    uniforms.uLampShadeLightColor.value.set(settings.spotlightColors[color])
    uniforms.uLampShadeLightIntensity.value = THREE.MathUtils.clamp(
      brightness / 100,
      0.1,
      1,
    ) * powerLevel.current * flicker.current

    const now = performance.now()
    if (now >= nextRotationAt.current) {
      uniforms.uLampShadeLightRotation.value = Math.random() * Math.PI * 2
      nextRotationAt.current = now + ROTATION_INTERVAL_MS
    }
  })
}
