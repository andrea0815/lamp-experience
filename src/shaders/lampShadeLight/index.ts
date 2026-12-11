import * as THREE from 'three'
import lampShadeLightFragmentChunk from './lampShadeLight.frag.glsl?raw'

export type LampShadeLightUniforms = {
  uLampShadeLightScreenPosition: { value: THREE.Vector2 }
  uLampShadeLightScreenRadius: { value: number }
  uLampShadeLightMap: { value: THREE.Texture }
  uLampShadeLightRotation: { value: number }
  uLampShadeLightColor: { value: THREE.Color }
  uLampShadeLightIntensity: { value: number }
  uLampShadeLightStrength: { value: number }
}

export function applyLampShadeLight(
  material: THREE.MeshStandardMaterial,
  uniforms: LampShadeLightUniforms,
) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        [
          '#include <common>',
          'uniform sampler2D uLampShadeLightMap;',
          'uniform vec2 uLampShadeLightScreenPosition;',
          'uniform float uLampShadeLightScreenRadius;',
          'uniform float uLampShadeLightRotation;',
          'uniform vec3 uLampShadeLightColor;',
          'uniform float uLampShadeLightIntensity;',
          'uniform float uLampShadeLightStrength;',
        ].join('\n'),
      )
      .replace(
        '#include <opaque_fragment>',
        `${lampShadeLightFragmentChunk}\n#include <opaque_fragment>`,
      )
  }

  material.customProgramCacheKey = () => 'lamp-shade-screen-light-v5'
  material.needsUpdate = true
}
