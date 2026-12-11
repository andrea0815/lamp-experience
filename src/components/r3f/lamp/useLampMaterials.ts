import { useLayoutEffect } from 'react'
import * as THREE from 'three'

export default function useLampMaterials(scene: THREE.Object3D) {
  useLayoutEffect(() => {
    const restoreMaterials: Array<() => void> = []

    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return

      object.frustumCulled = false

      if (object.name.includes('Collider')) {
        object.visible = false
        object.castShadow = false
        object.receiveShadow = false
        object.raycast = () => null
        return
      }

      const isLampBulb = object.name === 'Lamp_Bulb'
      object.castShadow = !isLampBulb
      object.receiveShadow = !isLampBulb

      const isLampShade = object.name === 'Lamp_Shade_Glass'
      const needsTwoSidedMaterial = isLampShade || isLampBulb
      if (!needsTwoSidedMaterial) return

      const originalMaterial = object.material
      const source = Array.isArray(originalMaterial) ? originalMaterial : [originalMaterial]
      const materials = source.map((material) => {
        const clone = material.clone()
        clone.side = THREE.DoubleSide
        clone.shadowSide = THREE.DoubleSide
        clone.transparent = false
        clone.opacity = 1
        clone.depthWrite = true

        return clone
      })
      object.material = Array.isArray(originalMaterial) ? materials : materials[0]
      restoreMaterials.push(() => {
        object.material = originalMaterial
        materials.forEach((material) => material.dispose())
      })
    })

    return () => restoreMaterials.forEach((restore) => restore())
  }, [scene])
}
