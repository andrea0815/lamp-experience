vec2 lampShadeLightUv = (
  gl_FragCoord.xy - uLampShadeLightScreenPosition
) / max(uLampShadeLightScreenRadius * 2.0, 1.0);

float lampShadeRotationCos = cos(uLampShadeLightRotation);
float lampShadeRotationSin = sin(uLampShadeLightRotation);
lampShadeLightUv = mat2(
  lampShadeRotationCos,
  -lampShadeRotationSin,
  lampShadeRotationSin,
  lampShadeRotationCos
) * lampShadeLightUv;
lampShadeLightUv += 0.5;

vec2 lampShadeInsideMin = step(vec2(0.0), lampShadeLightUv);
vec2 lampShadeInsideMax = step(lampShadeLightUv, vec2(1.0));
float lampShadeInside = lampShadeInsideMin.x * lampShadeInsideMin.y * lampShadeInsideMax.x * lampShadeInsideMax.y;
vec3 lampShadeLightSample = texture2D(uLampShadeLightMap, lampShadeLightUv).rgb;
float lampShadeLightMask = clamp(dot(
  lampShadeLightSample,
  vec3(0.2126, 0.7152, 0.0722)
), 0.0, 1.0);
float lampShadeLightAmount = lampShadeInside * lampShadeLightMask * uLampShadeLightIntensity;

float lampShadeWhiteHotspot = smoothstep(0.7, 1.0, lampShadeLightMask);
vec3 lampShadeEmissionColor = mix(
  uLampShadeLightColor,
  vec3(1.0),
  lampShadeWhiteHotspot
);
outgoingLight += lampShadeEmissionColor * lampShadeLightAmount * uLampShadeLightStrength;
