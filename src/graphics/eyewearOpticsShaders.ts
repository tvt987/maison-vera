import * as THREE from 'three';

/**
 * Shader #1: OpticalLensSpectralGLSL
 * Physically inspired curved meniscus eyewear lens shader featuring:
 *  - Schlick Fresnel reflections (F0 = 0.048) with dual Atelier silk softbox ribbons
 *  - Thin-film iridescent Zeiss Anti-Reflective (AR) coating sheen
 *  - Vertical refractive tint gradient + Beer-Lambert radial edge absorption
 *  - Live Polarized Glare-Rejection simulation coupled to Malus's Law (cos^2 theta)
 */
const OPTICAL_LENS_VERTEX = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec2 vUv;
  varying vec3 vLocalPos;

  void main() {
    vUv = uv;
    vLocalPos = position;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const OPTICAL_LENS_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uTopColor;
  uniform vec3 uBottomColor;
  uniform vec3 uArSheenColor;
  uniform float uOpacity;
  uniform float uArIntensity;
  uniform float uGlareCutRatio;
  uniform float uPolarizerRigActive;
  uniform float uEveningMode;
  uniform float uHighlight;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec2 vUv;
  varying vec3 vLocalPos;

  void main() {
    vec3 N = normalize(gl_FrontFacing ? vWorldNormal : -vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float NdotV = max(dot(N, V), 0.001);

    // Schlick Fresnel for high-index optical glass (n ~ 1.67 -> F0 = 0.063)
    float fresnel = 0.063 + 0.937 * pow(1.0 - NdotV, 4.5);

    // Dual Atelier silk softbox reflection strips gliding dynamically across meniscus curvature
    vec3 R = reflect(-V, N);
    vec3 keySoftboxDir = normalize(vec3(0.45, 0.72, 0.52));
    vec3 rimSoftboxDir = normalize(vec3(-0.62, 0.42, 0.66));

    float keySpec = pow(max(dot(R, keySoftboxDir), 0.0), 42.0);
    float softStrip = smoothstep(0.62, 0.94, dot(R, normalize(vec3(0.28, 0.85, 0.45))));
    float rimSpec = pow(max(dot(R, rimSoftboxDir), 0.0), 28.0);

    // Diagonal curved gallery window reflection ribbon
    float diagCoord = vUv.x * 0.78 + vUv.y * 0.62 + R.x * 0.25;
    float ribbonA = smoothstep(0.46, 0.51, diagCoord) * (1.0 - smoothstep(0.57, 0.63, diagCoord));
    float ribbonB = smoothstep(0.68, 0.71, diagCoord) * (1.0 - smoothstep(0.74, 0.78, diagCoord));

    // Vertical refractive tint gradient (crown -> lower reading zone)
    float gradT = clamp(1.0 - vUv.y, 0.0, 1.0);
    vec3 tintBody = mix(uTopColor, uBottomColor, smoothstep(0.12, 0.92, gradT));

    // Beer-Lambert meniscus edge thickness absorption
    float radial = length((vUv - vec2(0.5)) * vec2(1.85, 2.0));
    float edgeDarken = smoothstep(0.45, 1.05, radial);
    vec3 glassCore = tintBody * (1.0 - edgeDarken * 0.32);

    // Thin-film dielectric AR iridescence shifting subtly across view angles
    float filmPhase = (1.0 - NdotV) * 3.14159 + vUv.x * 0.9;
    vec3 iridShift = mix(uArSheenColor, vec3(0.62, 0.92, 0.86), 0.5 + 0.5 * sin(filmPhase * 2.0));
    vec3 arSheen = iridShift * (fresnel * 0.72 + rimSpec * 0.55 + ribbonB * 0.28) * uArIntensity;

    // Warm Milanese brass studio softbox specular reflection
    vec3 softboxWarm = mix(vec3(1.0, 0.97, 0.91), vec3(1.0, 0.84, 0.58), uEveningMode);
    vec3 specularCol = softboxWarm * (keySpec * 1.45 + softStrip * 0.34 + ribbonA * 0.36);

    // Live Polarization Test Rig horizontal glare-rejection wave band
    // When uGlareCutRatio -> 0.994 (90 deg crossed), horizontal glare vanishes completely!
    // When user rotates analyzer toward 0 deg (uGlareCutRatio -> 0.42), blinding glare flares across lens.
    float residualGlare = clamp(1.0 - uGlareCutRatio, 0.006, 0.92);
    float glareBandY = exp(-pow((vUv.y - 0.52) / 0.19, 2.0));
    float glareStreak = 0.65 + 0.35 * sin(vUv.x * 26.0 - uTime * 2.8 + vUv.y * 8.0);
    vec3 polarizedGlare = vec3(1.0, 0.95, 0.84) * glareBandY * glareStreak * residualGlare * (0.22 + uPolarizerRigActive * 1.45);

    // Crisp micro-bevel glass rim catchlight
    float rimGlow = smoothstep(0.84, 0.99, radial) * (0.28 + uHighlight * 0.45);

    vec3 color = glassCore + arSheen + specularCol + polarizedGlare + vec3(0.92, 0.82, 0.62) * rimGlow;
    color += vec3(0.86, 0.68, 0.36) * uHighlight * 0.18;

    float alpha = clamp(uOpacity + fresnel * 0.26 + keySpec * 0.35 + residualGlare * uPolarizerRigActive * 0.35, 0.28, 0.97);
    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createOpticalLensSpectralMaterial(): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    vertexShader: OPTICAL_LENS_VERTEX,
    fragmentShader: OPTICAL_LENS_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color('#B86A2A') },
      uBottomColor: { value: new THREE.Color('#7D4114') },
      uArSheenColor: { value: new THREE.Color('#F2C078') },
      uOpacity: { value: 0.78 },
      uArIntensity: { value: 0.82 },
      uGlareCutRatio: { value: 0.994 },
      uPolarizerRigActive: { value: 0.0 },
      uEveningMode: { value: 0.0 },
      uHighlight: { value: 0.0 },
    },
  });
  mat.userData.tvtCustomShader = 'OpticalLensSpectralGLSL';
  return mat;
}

/**
 * Shader #2: AtelierNicheGlowGLSL
 * Warm recessed architectural Via Montenapoleone gallery niche illumination
 * with overhead cove bloom, radial spotlight falloff, and evening salon mood shift.
 */
const NICHE_GLOW_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const NICHE_GLOW_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uTopCoveColor;
  uniform vec3 uMidWallColor;
  uniform vec3 uLowerShadowColor;
  uniform float uSpotlightIntensity;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    // Fast subtle Venetian lime-plaster micro-texture (zero flat plastic rectangle, SwiftShader fast!)
    float plaster =
      sin(vUv.x * 46.0 + sin(vUv.y * 31.0) * 1.4) * cos(vUv.y * 58.0 + cos(vUv.x * 23.0)) * 0.014 +
      sin((vUv.x + vUv.y) * 92.0) * 0.006;

    // Deep vertical architectural recess gradient + curved vault side-vignette shadows
    float horizDist = abs(vUv.x - 0.5) * 2.0;
    float vaultShadow = smoothstep(0.32, 1.0, horizDist);
    vec3 baseCol = mix(uLowerShadowColor, uMidWallColor, smoothstep(0.08, 0.85, vUv.y));
    baseCol = mix(baseCol, uLowerShadowColor * 0.62, vaultShadow * 0.78);
    baseCol += plaster;

    // Tight overhead conical museum gallery downlight descending from the arch apex
    float coneSpread = 0.16 + (1.0 - vUv.y) * 0.24;
    float beamX = exp(-pow((vUv.x - 0.5) / coneSpread, 2.0));
    float beamY = smoothstep(0.14, 0.96, vUv.y) * exp(-pow((1.0 - vUv.y) * 1.45, 1.25));
    float heroHalo = exp(-dot((vUv - vec2(0.5, 0.52)) * vec2(2.3, 1.85), (vUv - vec2(0.5, 0.52)) * vec2(2.3, 1.85)));
    float breathe = 0.97 + 0.03 * sin(uTime * 0.85);

    vec3 downlight = uTopCoveColor * (beamX * beamY * 0.92 + heroHalo * 0.46) * uSpotlightIntensity * breathe;
    vec3 col = max(vec3(0.0), baseCol + downlight);

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createAtelierNicheGlowMaterial(): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    vertexShader: NICHE_GLOW_VERTEX,
    fragmentShader: NICHE_GLOW_FRAGMENT,
    side: THREE.FrontSide,
    uniforms: {
      uTime: { value: 0 },
      uTopCoveColor: { value: new THREE.Color('#FFF0D6') },
      uMidWallColor: { value: new THREE.Color('#DDD4C6') },
      uLowerShadowColor: { value: new THREE.Color('#A89C8B') },
      uSpotlightIntensity: { value: 0.52 },
    },
  });
  mat.userData.tvtCustomShader = 'AtelierNicheGlowGLSL';
  return mat;
}

/**
 * Overhead Silk Diffuser Softbox GLSL Shader (keeps 4 active GLSL shaders mounted
 * even when the retractable Polarizer Rig panel is hidden in Hero/Evening views).
 */
export function createAtelierSoftboxDiffuserMaterial(): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    vertexShader: NICHE_GLOW_VERTEX,
    fragmentShader: /* glsl */ `
      uniform vec3 uGlowColor;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        vec2 d = (vUv - vec2(0.5)) * vec2(1.6, 1.8);
        float falloff = exp(-dot(d, d) * 1.45);
        vec3 col = uGlowColor * (0.45 + falloff * 0.85) * uIntensity;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    uniforms: {
      uGlowColor: { value: new THREE.Color('#FFF5E6') },
      uIntensity: { value: 1.0 },
    },
  });
  mat.userData.tvtCustomShader = 'AtelierSoftboxDiffuserGLSL';
  return mat;
}

/**
 * Shader #3: OpticalCausticProjectionGLSL
 * Dual refractive lens light caustics cast gracefully onto the burgundy stitched calfskin tray.
 */
const CAUSTIC_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CAUSTIC_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uCausticColor;
  uniform float uStrength;

  varying vec2 vUv;

  float lensCausticLobe(vec2 p, vec2 center) {
    vec2 d = (p - center) * vec2(1.0, 1.38);
    float r = length(d);
    float core = exp(-r * r * 14.5);
    float rim = exp(-pow((r - 0.19) * 14.0, 2.0)) * 0.85;
    float shimmer = 0.88 + 0.12 * sin(p.x * 22.0 + uTime * 1.6) * cos(p.y * 18.0 - uTime * 1.2);
    return (core * 0.65 + rim) * shimmer;
  }

  void main() {
    float leftLobe = lensCausticLobe(vUv, vec2(0.32, 0.52));
    float rightLobe = lensCausticLobe(vUv, vec2(0.68, 0.52));
    float energy = clamp((leftLobe + rightLobe) * uStrength, 0.0, 1.0);
    if (energy < 0.008) discard;

    vec3 col = mix(uCausticColor, vec3(1.0, 0.94, 0.82), clamp(energy * 0.55, 0.0, 0.65));
    gl_FragColor = vec4(col, energy * 0.72);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createOpticalCausticProjectionMaterial(): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    vertexShader: CAUSTIC_VERTEX,
    fragmentShader: CAUSTIC_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uCausticColor: { value: new THREE.Color('#D9863B') },
      uStrength: { value: 0.72 },
    },
  });
  mat.userData.tvtCustomShader = 'OpticalCausticProjectionGLSL';
  return mat;
}

/**
 * Shader #4: PolarizedGlareRigGLSL
 * Integrated architectural bronze optical calibration target behind the eyewear vitrine.
 * Activates a Brewster-angle horizontal glare emitter + Malus analyzer reticle in Polarization Rig mode.
 */
const POLARIZER_RIG_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const POLARIZER_RIG_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uRigActive;
  uniform float uGlareCutRatio;
  uniform float uAnalyzerAngleRad;
  uniform float uEveningMode;

  varying vec2 vUv;

  void main() {
    // Subtle architectural bronze diffuser when inactive
    vec3 idleBase = mix(vec3(0.24, 0.20, 0.17), vec3(0.09, 0.08, 0.075), uEveningMode);
    float idleRib = 0.5 + 0.5 * cos(vUv.x * 96.0);
    vec3 idleCol = idleBase * (0.9 + idleRib * 0.12);

    // Optical polarization test rig pattern: horizontal ocean/asphalt Brewster glare bands + precision reticle
    float horizon = smoothstep(0.42, 0.54, vUv.y);
    vec3 sea = vec3(0.05, 0.24, 0.34);
    vec3 sky = vec3(0.86, 0.68, 0.48);
    vec3 sceneCol = mix(sea, sky, horizon);

    // Horizontal blinding glare waves below horizon (extinguished proportionally by uGlareCutRatio)
    float waveMask = (1.0 - horizon) * smoothstep(0.08, 0.45, vUv.y);
    float hGlare = pow(0.5 + 0.5 * sin(vUv.y * 62.0 - uTime * 3.5 + sin(vUv.x * 14.0) * 1.5), 3.0);
    float centerBeam = exp(-pow((vUv.x - 0.5) / 0.26, 2.0));
    float residual = clamp(1.0 - uGlareCutRatio, 0.01, 0.95);
    vec3 glareFlare = vec3(1.0, 0.96, 0.86) * waveMask * (0.45 + hGlare * 0.85) * centerBeam * (0.3 + residual * 1.9);

    // Precision analyzer axis reticle ring
    vec2 p = (vUv - vec2(0.5)) * vec2(1.75, 1.0);
    float r = length(p);
    float ring = smoothstep(0.008, 0.0, abs(r - 0.32));
    vec2 axisDir = vec2(cos(uAnalyzerAngleRad), sin(uAnalyzerAngleRad));
    float axisLine = smoothstep(0.006, 0.0, abs(dot(p, vec2(-axisDir.y, axisDir.x)))) * step(r, 0.32);

    vec3 rigCol = sceneCol + glareFlare + vec3(0.95, 0.82, 0.52) * (ring * 0.85 + axisLine * 0.9);
    vec3 finalCol = mix(idleCol, rigCol, uRigActive);

    gl_FragColor = vec4(finalCol, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createPolarizedGlareRigMaterial(): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    vertexShader: POLARIZER_RIG_VERTEX,
    fragmentShader: POLARIZER_RIG_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uRigActive: { value: 0.0 },
      uGlareCutRatio: { value: 0.994 },
      uAnalyzerAngleRad: { value: Math.PI / 2 },
      uEveningMode: { value: 0.0 },
    },
  });
  mat.userData.tvtCustomShader = 'PolarizedGlareRigGLSL';
  return mat;
}
