import * as THREE from 'three';
import type { OpticianPoseTargets } from '../engines/atelierOpticianDirector';
import { DisposableRegistry } from './proceduralPbrFoundry';
import { dampValue } from './studioStageRuntime';

export interface LivingOpticianActorsOptions {
  readonly registry: DisposableRegistry;
  readonly goldMap?: THREE.Texture;
}

export interface LivingOpticianActorsRig {
  readonly root: THREE.Group;
  readonly opticianGroup: THREE.Group;
  readonly fittingHaloGroup: THREE.Group;
  readonly malusCurtainGroup: THREE.Group;
  readonly sealRingGroup: THREE.Group;
  update(
    targets: OpticianPoseTargets,
    dt: number,
    elapsedSec: number,
    glareCutRatio: number
  ): void;
}

function createCaliperScaleTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 64);
    grad.addColorStop(0, '#EED394');
    grad.addColorStop(0.5, '#D7B368');
    grad.addColorStop(1, '#BC964D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 64);

    // Engraved millimeter vernier graduations
    ctx.fillStyle = '#2B2014';
    for (let i = 0; i <= 40; i++) {
      const x = 14 + (i / 40) * 228;
      const h = i % 10 === 0 ? 24 : i % 5 === 0 ? 17 : 11;
      ctx.fillRect(x, 6, i % 5 === 0 ? 2.2 : 1.2, h);
    }
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#241A0E';
    ctx.fillText('56', 16, 48);
    ctx.fillText('60', 76, 48);
    ctx.fillText('64', 132, 48);
    ctx.fillText('70 mm', 184, 48);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftUvSpotTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0.0, 'rgba(244, 224, 255, 0.92)');
    grad.addColorStop(0.32, 'rgba(168, 122, 255, 0.52)');
    grad.addColorStop(0.68, 'rgba(130, 88, 240, 0.16)');
    grad.addColorStop(1.0, 'rgba(130, 88, 240, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSculptedOpticianHeadGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.292, 26, 20);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Refined oval Parisian cranial & mandibular contour
    x *= 0.88;
    y *= 1.11;
    z *= 0.94;

    if (y < 0) {
      const jawT = Math.min(1, -y / 0.32);
      const taper = 1.0 - jawT * jawT * 0.25;
      x *= taper;
      if (z > 0.04) {
        z += Math.exp(-Math.pow((y + 0.23) / 0.085, 2)) * Math.exp(-Math.pow(x / 0.11, 2)) * 0.02;
      }
    }

    // Subtle sculpted cheekbone contour
    const cheek =
      Math.exp(-Math.pow((y + 0.025) / 0.075, 2)) *
      Math.exp(-Math.pow((Math.abs(x) - 0.15) / 0.065, 2)) *
      (z > 0 ? 1 : 0);
    x += Math.sign(x) * cheek * 0.014;
    z += cheek * 0.015;

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createBlazerTorsoGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.31, 0.0),
    new THREE.Vector2(0.32, 0.14),
    new THREE.Vector2(0.27, 0.34), // tailored Parisian waist cinch
    new THREE.Vector2(0.295, 0.56),
    new THREE.Vector2(0.355, 0.86), // structured chest
    new THREE.Vector2(0.405, 1.08), // tailored couture shoulder
    new THREE.Vector2(0.32, 1.18),
    new THREE.Vector2(0.145, 1.22), // collar opening
    new THREE.Vector2(0.01, 1.22),
  ];
  const geo = new THREE.LatheGeometry(pts, 26);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    pos.setXYZ(i, x * 1.03, y, z * 0.62);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createMalusWaveCurtainMaterial(): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uGlareCutRatio: { value: 0.994 },
      uAnalyzerAngleRad: { value: Math.PI * 0.5 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uGlareCutRatio;
      uniform float uAnalyzerAngleRad;
      varying vec2 vUv;

      void main() {
        if (uOpacity < 0.01) discard;

        vec2 p = (vUv - vec2(0.5)) * vec2(2.0, 2.0);
        float edgeFade = smoothstep(1.0, 0.42, length(p * vec2(0.95, 1.05)));

        // Vertical dichroic polarizer grating hairlines
        float grating = pow(0.5 + 0.5 * cos(vUv.x * 135.0), 6.0) * 0.24;

        // Horizontal Brewster glare waves arriving from outer flanks and extinguishing through central lenses
        float lensZone = exp(-pow((vUv.x - 0.5) / 0.28, 2.0));
        float extinguish = mix(1.0, clamp(1.0 - uGlareCutRatio * 0.92, 0.06, 0.85), lensZone);

        float waveA = exp(-pow((vUv.y - 0.66 - 0.045 * sin(vUv.x * 14.0 - uTime * 3.4)) / 0.024, 2.0));
        float waveB = exp(-pow((vUv.y - 0.50 - 0.055 * sin(vUv.x * 16.0 - uTime * 3.9 + 1.1)) / 0.026, 2.0));
        float waveC = exp(-pow((vUv.y - 0.34 - 0.045 * sin(vUv.x * 14.0 - uTime * 3.2 + 2.3)) / 0.024, 2.0));
        float waves = (waveA + waveB * 1.18 + waveC) * extinguish;

        vec2 rp = (vUv - vec2(0.5)) * vec2(2.1, 1.0);
        float r = length(rp);
        float ring = smoothstep(0.014, 0.0, abs(r - 0.34)) * 0.45;
        vec2 axisDir = vec2(cos(uAnalyzerAngleRad), sin(uAnalyzerAngleRad));
        float axisLine = smoothstep(0.008, 0.0, abs(dot(rp, vec2(-axisDir.y, axisDir.x)))) * step(r, 0.34) * 0.38;

        vec3 glareGold = vec3(1.0, 0.91, 0.68);
        vec3 filterTeal = vec3(0.58, 0.86, 0.80);
        vec3 col = glareGold * (waves * 0.95 + ring + axisLine) + filterTeal * (grating * (0.35 + lensZone * 0.85));

        float alpha = clamp((waves * 0.68 + grating * 0.38 + ring * 0.5 + axisLine * 0.4) * edgeFade * uOpacity, 0.0, 0.86);
        if (alpha < 0.006) discard;

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  mat.userData.tvtCustomShader = 'MalusWaveCurtainGLSL';
  return mat;
}

/**
 * Builds the Wave 18 Living Parisian Eyewear Atelier Actors:
 *  - Expressive 3D Parisian Master Optician ("Maître Lunetier") with open sunlit smiling face,
 *    3D eyes with catchlights, arched brows, chic titanium spectacles, lush back-tilted wavy brunette hair,
 *    seamless tailored obsidian blazer & draped ivory silk scarf
 *  - World-leveled Champagne-Gold Optical PD Vernier Caliper + Auto-Aimed Riviera 385 nm UV Light Wand & Beam
 *  - Sleek Parisian Burgundy Velvet Presentation Tray + Glowing Champagne Maison Seal Ring
 *  - Warm Atelier Fitting Halo + Custom GLSL Malus Polarization Wave Curtain
 * ZERO PointLights; 100% DisposableRegistry tracked; zero allocations per frame.
 */
export function createLivingOpticianActors(
  options: LivingOpticianActorsOptions
): LivingOpticianActorsRig {
  const reg = options.registry;
  const root = new THREE.Group();
  root.name = 'living-optician-atelier-actors';

  // --- Shared Couture & Optical Materials (ZERO PointLights!) ---
  const skinMat = reg.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#EAC5A8'),
      roughness: 0.54,
      metalness: 0.02,
    })
  );
  const blushMat = reg.track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#DC887A'),
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    })
  );
  const lipMat = reg.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#C46D63'),
      roughness: 0.40,
      metalness: 0.04,
    })
  );
  const smileTeethMat = reg.track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#FAF6EE'),
    })
  );
  const hairMat = reg.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#372218'),
      roughness: 0.46,
      metalness: 0.08,
    })
  );
  const browMat = reg.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#2B1B12'),
      roughness: 0.56,
      metalness: 0.04,
    })
  );
  const scleraMat = reg.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#FFFFFF'),
      emissive: new THREE.Color('#463E38'),
      emissiveIntensity: 0.38,
      roughness: 0.2,
      metalness: 0.0,
    })
  );
  const irisMat = reg.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#4E311C'),
      emissive: new THREE.Color('#2C1A0C'),
      emissiveIntensity: 0.30,
      roughness: 0.24,
    })
  );
  const pupilMat = reg.track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#09080B'),
    })
  );
  const catchlightMat = reg.track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#FFFFFF'),
    })
  );
  const obsidianBlazerMat = reg.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1A191D'),
      roughness: 0.72,
      metalness: 0.08,
    })
  );
  const satinLapelMat = reg.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#2A2830'),
      roughness: 0.36,
      metalness: 0.18,
    })
  );
  const ivorySilkMat = reg.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#F5EFE5'),
      roughness: 0.34,
      metalness: 0.10,
    })
  );
  const trousersMat = reg.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#151417'),
      roughness: 0.78,
      metalness: 0.05,
    })
  );
  const shoeMat = reg.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#141110'),
      roughness: 0.26,
      metalness: 0.22,
    })
  );
  const champagneGoldMat = reg.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#E4C582'),
      map: options.goldMap ?? null,
      metalness: 0.92,
      roughness: 0.22,
    })
  );
  const opticianSpecsGlassMat = reg.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#E8F2F0'),
      transparent: true,
      opacity: 0.13,
      roughness: 0.08,
      metalness: 0.2,
      depthWrite: false,
    })
  );
  const caliperTex = createCaliperScaleTexture();
  if (caliperTex) reg.track(caliperTex);
  const caliperScaleMat = reg.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#F0D492'),
      map: caliperTex,
      metalness: 0.86,
      roughness: 0.22,
    })
  );
  const caliperLaserTickMat = reg.track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#F7DB8F'),
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const wandBodyMat = reg.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1C1B22'),
      metalness: 0.74,
      roughness: 0.24,
    })
  );
  const uvEmitterMat = reg.track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#C29BFF'),
    })
  );
  const uvOuterBeamMat = reg.track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#8A5FF5'),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
  );
  const uvInnerBeamMat = reg.track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#E8CEFF'),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
  );
  const uvSpotTex = createSoftUvSpotTexture();
  if (uvSpotTex) reg.track(uvSpotTex);
  const uvSpotMat = reg.track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#FFFFFF'),
      map: uvSpotTex,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
  );
  const velvetTrayMat = reg.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#38131B'),
      roughness: 0.90,
      metalness: 0.04,
    })
  );
  const sealHaloMat = reg.track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#F6DB96'),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const sealDiscMat = reg.track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ECC672'),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
  );
  const fittingHaloMat = reg.track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#E8C67D'),
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const fittingHaloInnerMat = reg.track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#F6E2B0'),
      transparent: true,
      opacity: 0.30,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const contactShadowMat = reg.track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#090706'),
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    })
  );
  const malusCurtainMat = reg.track(createMalusWaveCurtainMaterial());

  // =========================================================================
  // 1. 3D PARISIAN MASTER OPTICIAN ("MAÎTRE LUNETIER")
  // =========================================================================
  const opticianGroup = new THREE.Group();
  opticianGroup.name = 'parisian-master-optician';
  opticianGroup.position.set(2.36, -1.68, -0.46);
  opticianGroup.rotation.y = -0.48;
  root.add(opticianGroup);

  // Soft Grounded Contact Shadow Disc on Gallery Floor (zero GPU shadow-map overhead!)
  const floorShadowGeo = reg.track(new THREE.CircleGeometry(0.54, 24));
  floorShadowGeo.rotateX(-Math.PI / 2);
  const floorShadow = new THREE.Mesh(floorShadowGeo, contactShadowMat);
  floorShadow.position.set(0, 0.008, 0.02);
  opticianGroup.add(floorShadow);

  // Legs & Polished Parisian Oxfords
  const legGeo = reg.track(new THREE.CylinderGeometry(0.122, 0.092, 1.84, 14));
  const shoeGeo = reg.track(new THREE.BoxGeometry(0.155, 0.095, 0.33));
  for (const side of [-1, 1] as const) {
    const leg = new THREE.Mesh(legGeo, trousersMat);
    leg.position.set(side * 0.14, 0.96, 0);
    opticianGroup.add(leg);

    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(side * 0.14, 0.048, 0.06);
    opticianGroup.add(shoe);
  }

  // Pelvis / Blazer Skirt Hem
  const pelvisGeo = reg.track(new THREE.CylinderGeometry(0.28, 0.315, 0.32, 20));
  pelvisGeo.scale(1.03, 1.0, 0.64);
  const pelvis = new THREE.Mesh(pelvisGeo, obsidianBlazerMat);
  pelvis.position.set(0, 1.95, 0);
  opticianGroup.add(pelvis);

  // Articulated Upper Body Pivot
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 2.04, 0);
  opticianGroup.add(torsoPivot);

  const torsoGeo = reg.track(createBlazerTorsoGeometry());
  const torsoMesh = new THREE.Mesh(torsoGeo, obsidianBlazerMat);
  torsoPivot.add(torsoMesh);

  // Sculpted Satin Notched Blazer Lapels (sitting cleanly ON TOP of chest front z = +0.225!)
  const lapelGeo = reg.track(new THREE.BoxGeometry(0.088, 0.56, 0.028));
  for (const side of [-1, 1] as const) {
    const lapel = new THREE.Mesh(lapelGeo, satinLapelMat);
    lapel.position.set(side * 0.125, 0.91, 0.215);
    lapel.rotation.set(-0.06, side * -0.22, side * -0.22);
    torsoPivot.add(lapel);
  }

  // Champagne-Silk Pocket Square & Two Brushed Gold Blazer Buttons
  const pocketSqGeo = reg.track(new THREE.BoxGeometry(0.085, 0.032, 0.02));
  const pocketSq = new THREE.Mesh(pocketSqGeo, champagneGoldMat);
  pocketSq.position.set(0.215, 0.87, 0.215);
  pocketSq.rotation.set(0, 0.22, 0.10);
  torsoPivot.add(pocketSq);

  const btnGeo = reg.track(new THREE.CylinderGeometry(0.021, 0.021, 0.014, 14));
  btnGeo.rotateX(Math.PI / 2);
  for (const by of [0.50, 0.35]) {
    const btn = new THREE.Mesh(btnGeo, champagneGoldMat);
    btn.position.set(0.02, by, 0.212);
    torsoPivot.add(btn);
  }

  // Draped Ivory Silk Atelier Scarf (graceful collar wrap + sculpted front ascot knot & flowing drape — ZERO blazer clipping!)
  const scarfCollarGeo = reg.track(new THREE.TorusGeometry(0.168, 0.056, 12, 28));
  scarfCollarGeo.rotateX(Math.PI / 2);
  scarfCollarGeo.scale(1.06, 1.0, 0.94);
  const scarfCollar = new THREE.Mesh(scarfCollarGeo, ivorySilkMat);
  scarfCollar.position.set(0, 1.20, 0.025);
  torsoPivot.add(scarfCollar);

  const scarfKnotGeo = reg.track(new THREE.SphereGeometry(0.072, 14, 12));
  scarfKnotGeo.scale(1.18, 0.88, 0.78);
  const scarfKnot = new THREE.Mesh(scarfKnotGeo, ivorySilkMat);
  scarfKnot.position.set(0, 1.13, 0.205);
  torsoPivot.add(scarfKnot);

  const scarfDrapeCurveA = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.032, 1.11, 0.235),
    new THREE.Vector3(-0.075, 0.92, 0.262),
    new THREE.Vector3(-0.055, 0.68, 0.246),
  ]);
  const scarfDrapeGeoA = reg.track(new THREE.TubeGeometry(scarfDrapeCurveA, 14, 0.038, 8, false));
  scarfDrapeGeoA.scale(1.18, 1.0, 0.45);
  const scarfDrapeA = new THREE.Mesh(scarfDrapeGeoA, ivorySilkMat);
  scarfDrapeA.position.z = 0.135;
  torsoPivot.add(scarfDrapeA);

  const scarfDrapeCurveB = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.035, 1.10, 0.23),
    new THREE.Vector3(0.082, 0.94, 0.256),
    new THREE.Vector3(0.068, 0.75, 0.238),
  ]);
  const scarfDrapeGeoB = reg.track(new THREE.TubeGeometry(scarfDrapeCurveB, 12, 0.033, 8, false));
  scarfDrapeGeoB.scale(1.15, 1.0, 0.44);
  const scarfDrapeB = new THREE.Mesh(scarfDrapeGeoB, ivorySilkMat);
  scarfDrapeB.position.z = 0.132;
  torsoPivot.add(scarfDrapeB);

  // Refined Natural Sculpted Neck (harmonious Parisian proportion)
  const neckGeo = reg.track(new THREE.CylinderGeometry(0.092, 0.112, 0.22, 16));
  const neckMesh = new THREE.Mesh(neckGeo, skinMat);
  neckMesh.position.set(0, 1.30, 0.015);
  torsoPivot.add(neckMesh);

  // =========================================================================
  // 2. EXPRESSIVE SCULPTED PARISIAN HEAD (OPEN BRIGHT FACE + LUSH BACK-TILTED HAIR)
  // =========================================================================
  const headPivot = new THREE.Group();
  headPivot.name = 'optician-head-pivot';
  headPivot.position.set(0, 1.38, 0.02);
  torsoPivot.add(headPivot);

  const headGeo = reg.track(createSculptedOpticianHeadGeometry());
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.position.set(0, 0.30, 0);
  headPivot.add(headMesh);

  // Delicate Ears + Champagne-Gold Atelier Studs
  const earGeo = reg.track(new THREE.SphereGeometry(0.054, 12, 10));
  earGeo.scale(0.45, 1.24, 0.76);
  const studGeo = reg.track(new THREE.SphereGeometry(0.014, 8, 8));
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(side * 0.252, 0.285, -0.01);
    headPivot.add(ear);

    const stud = new THREE.Mesh(studGeo, champagneGoldMat);
    stud.position.set(side * 0.262, 0.232, 0.005);
    headPivot.add(stud);
  }

  // Sculpted Classical Nose
  const noseBridgeGeo = reg.track(new THREE.ConeGeometry(0.030, 0.105, 12));
  const noseBridge = new THREE.Mesh(noseBridgeGeo, skinMat);
  noseBridge.position.set(0, 0.285, 0.272);
  noseBridge.rotation.x = 0.25;
  headPivot.add(noseBridge);

  const noseTipGeo = reg.track(new THREE.SphereGeometry(0.023, 12, 10));
  noseTipGeo.scale(1.12, 0.84, 0.90);
  const noseTip = new THREE.Mesh(noseTipGeo, skinMat);
  noseTip.position.set(0, 0.244, 0.288);
  headPivot.add(noseTip);

  // Soft Warm Rose Cheek Blush Discs
  const blushGeo = reg.track(new THREE.CircleGeometry(0.048, 14));
  for (const side of [-1, 1] as const) {
    const blush = new THREE.Mesh(blushGeo, blushMat);
    blush.position.set(side * 0.136, 0.232, 0.232);
    blush.rotation.y = side * 0.42;
    headPivot.add(blush);
  }

  // 3D Expressive Eyes (White Sclera + Hazel-Espresso Iris + Obsidian Pupil + White Catchlight + Blink Lids)
  const scleraGeo = reg.track(new THREE.SphereGeometry(0.042, 16, 12));
  scleraGeo.scale(1.14, 0.86, 0.62);
  const irisGeo = reg.track(new THREE.SphereGeometry(0.024, 14, 10));
  irisGeo.scale(1.0, 1.0, 0.42);
  const pupilGeo = reg.track(new THREE.SphereGeometry(0.013, 10, 8));
  pupilGeo.scale(1.0, 1.0, 0.45);
  const catchlightGeo = reg.track(new THREE.SphereGeometry(0.007, 8, 6));
  const eyelidGeo = reg.track(new THREE.SphereGeometry(0.045, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52));
  eyelidGeo.scale(1.16, 0.88, 0.68);

  const eyelids: THREE.Mesh[] = [];
  for (const side of [-1, 1] as const) {
    const eyeSocket = new THREE.Group();
    eyeSocket.position.set(side * 0.088, 0.332, 0.244);
    eyeSocket.rotation.y = side * 0.14;
    headPivot.add(eyeSocket);

    eyeSocket.add(new THREE.Mesh(scleraGeo, scleraMat));

    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.position.set(0, 0, 0.019);
    eyeSocket.add(iris);

    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(0, 0, 0.026);
    eyeSocket.add(pupil);

    const catchlight = new THREE.Mesh(catchlightGeo, catchlightMat);
    catchlight.position.set(0.009, 0.009, 0.031);
    eyeSocket.add(catchlight);

    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.044, 0.008, 0.022),
      new THREE.Vector3(0.0, 0.029, 0.027),
      new THREE.Vector3(0.044, 0.008, 0.022),
    ]);
    const lashGeo = reg.track(new THREE.TubeGeometry(lashCurve, 10, 0.0052, 6, false));
    eyeSocket.add(new THREE.Mesh(lashGeo, browMat));

    const eyelid = new THREE.Mesh(eyelidGeo, skinMat);
    eyelid.position.set(0, 0.004, 0.002);
    eyelid.rotation.x = -1.25;
    eyeSocket.add(eyelid);
    eyelids.push(eyelid);
  }

  // Arched Expressive Eyebrows (100% open & unobstructed!)
  for (const side of [-1, 1] as const) {
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.042, 0.398, 0.256),
      new THREE.Vector3(side * 0.094, 0.415, 0.254),
      new THREE.Vector3(side * 0.146, 0.398, 0.230),
    ]);
    const browGeo = reg.track(new THREE.TubeGeometry(browCurve, 12, 0.0085, 6, false));
    headPivot.add(new THREE.Mesh(browGeo, browMat));
  }

  // Warm Expressive Parisian Smile
  const upperLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.064, 0.184, 0.244),
    new THREE.Vector3(-0.024, 0.179, 0.262),
    new THREE.Vector3(0.0, 0.175, 0.265),
    new THREE.Vector3(0.024, 0.179, 0.262),
    new THREE.Vector3(0.064, 0.184, 0.244),
  ]);
  headPivot.add(new THREE.Mesh(reg.track(new THREE.TubeGeometry(upperLipCurve, 14, 0.0115, 6, false)), lipMat));

  const lowerLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.056, 0.178, 0.246),
    new THREE.Vector3(0.0, 0.155, 0.263),
    new THREE.Vector3(0.056, 0.178, 0.246),
  ]);
  headPivot.add(new THREE.Mesh(reg.track(new THREE.TubeGeometry(lowerLipCurve, 14, 0.0125, 6, false)), lipMat));

  const smileHintCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.044, 0.176, 0.250),
    new THREE.Vector3(0.0, 0.168, 0.260),
    new THREE.Vector3(0.044, 0.176, 0.250),
  ]);
  headPivot.add(new THREE.Mesh(reg.track(new THREE.TubeGeometry(smileHintCurve, 10, 0.006, 6, false)), smileTeethMat));

  // Chic Signature Champagne-Titanium Spectacles Worn by the Master Optician
  const specsGroup = new THREE.Group();
  specsGroup.position.set(0, 0.332, 0.294);
  headPivot.add(specsGroup);

  const specRimGeo = reg.track(new THREE.TorusGeometry(0.064, 0.0056, 10, 26));
  const specLensGeo = reg.track(new THREE.CircleGeometry(0.061, 20));
  for (const side of [-1, 1] as const) {
    const rim = new THREE.Mesh(specRimGeo, champagneGoldMat);
    rim.position.set(side * 0.090, 0, 0);
    specsGroup.add(rim);

    const lens = new THREE.Mesh(specLensGeo, opticianSpecsGlassMat);
    lens.position.set(side * 0.090, 0, -0.002);
    specsGroup.add(lens);

    const templeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.154, 0.012, -0.004),
      new THREE.Vector3(side * 0.232, 0.008, -0.10),
      new THREE.Vector3(side * 0.250, -0.008, -0.26),
      new THREE.Vector3(side * 0.244, -0.066, -0.34),
    ]);
    specsGroup.add(
      new THREE.Mesh(reg.track(new THREE.TubeGeometry(templeCurve, 12, 0.0048, 6, false)), champagneGoldMat)
    );
  }
  const specBridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.026, 0.012, 0.002),
    new THREE.Vector3(0.0, 0.026, 0.012),
    new THREE.Vector3(0.026, 0.012, 0.002),
  ]);
  specsGroup.add(
    new THREE.Mesh(reg.track(new THREE.TubeGeometry(specBridgeCurve, 10, 0.0052, 6, false)), champagneGoldMat)
  );

  // BACK-TILTED WAVY BRUNETTE HAIR (STRICTLY NEVER COVERING FOREHEAD OR FACE!)
  // thetaLength = Math.PI * 0.46 (< 0.5*PI), rotation.x = -0.50, z = -0.07 -> lush chic hairline with 100% open sunlit face!
  const hairCrownGeo = reg.track(
    new THREE.SphereGeometry(0.312, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.46)
  );
  hairCrownGeo.scale(0.95, 1.07, 0.98);
  const hairCrown = new THREE.Mesh(hairCrownGeo, hairMat);
  hairCrown.position.set(0, 0.358, -0.068);
  hairCrown.rotation.x = -0.50;
  headPivot.add(hairCrown);

  // Soft parted Parisian upper-crown framing swoops strictly ABOVE the forehead (y >= 0.48, NEVER near eyebrows!)
  for (const side of [-1, 1] as const) {
    const crownSwoopCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.02, 0.59, 0.14),
      new THREE.Vector3(side * 0.145, 0.555, 0.145),
      new THREE.Vector3(side * 0.245, 0.465, 0.055),
      new THREE.Vector3(side * 0.268, 0.33, -0.045),
      new THREE.Vector3(side * 0.245, 0.17, -0.095),
      new THREE.Vector3(side * 0.16, 0.08, -0.18),
    ]);
    const crownSwoopGeo = reg.track(new THREE.TubeGeometry(crownSwoopCurve, 18, 0.062, 8, false));
    headPivot.add(new THREE.Mesh(crownSwoopGeo, hairMat));
  }

  // Lush back cranial waves + chic Parisian low chignon bun with champagne hairpin
  const hairBackGeo = reg.track(new THREE.SphereGeometry(0.284, 18, 14));
  hairBackGeo.scale(0.98, 1.02, 0.88);
  const hairBack = new THREE.Mesh(hairBackGeo, hairMat);
  hairBack.position.set(0, 0.30, -0.11);
  headPivot.add(hairBack);

  const chignonGeo = reg.track(new THREE.SphereGeometry(0.15, 16, 12));
  chignonGeo.scale(1.12, 0.92, 0.92);
  const chignon = new THREE.Mesh(chignonGeo, hairMat);
  chignon.position.set(0, 0.16, -0.295);
  headPivot.add(chignon);

  const hairPinGeo = reg.track(new THREE.CylinderGeometry(0.006, 0.004, 0.24, 8));
  hairPinGeo.rotateZ(1.12);
  const hairPin = new THREE.Mesh(hairPinGeo, champagneGoldMat);
  hairPin.position.set(0.01, 0.19, -0.32);
  headPivot.add(hairPin);

  // =========================================================================
  // 3. SEAMLESS ARTICULATED ARMS, WORLD-LEVELED PD CALIPER & RIVIERA UV WAND
  // =========================================================================
  const shoulderCapGeo = reg.track(new THREE.SphereGeometry(0.104, 14, 12));
  const elbowCapGeo = reg.track(new THREE.SphereGeometry(0.080, 12, 10));
  const upperArmGeo = reg.track(new THREE.CylinderGeometry(0.092, 0.078, 0.72, 14));
  const forearmGeo = reg.track(new THREE.CylinderGeometry(0.076, 0.062, 0.66, 14));
  const cuffGeo = reg.track(new THREE.CylinderGeometry(0.066, 0.063, 0.075, 14));
  const palmGeo = reg.track(new THREE.SphereGeometry(0.068, 12, 10));
  palmGeo.scale(0.88, 1.12, 0.56);

  // --- Right Arm (Local -X: closest to the eyewear vitrine!) ---
  const rightShoulderPivot = new THREE.Group();
  rightShoulderPivot.position.set(-0.375, 1.07, 0.025);
  torsoPivot.add(rightShoulderPivot);

  rightShoulderPivot.add(new THREE.Mesh(shoulderCapGeo, obsidianBlazerMat));
  const rightUpperArm = new THREE.Mesh(upperArmGeo, obsidianBlazerMat);
  rightUpperArm.position.set(0, -0.35, 0);
  rightShoulderPivot.add(rightUpperArm);

  const rightElbowPivot = new THREE.Group();
  rightElbowPivot.position.set(0, -0.70, 0);
  rightShoulderPivot.add(rightElbowPivot);

  rightElbowPivot.add(new THREE.Mesh(elbowCapGeo, obsidianBlazerMat));
  const rightForearm = new THREE.Mesh(forearmGeo, obsidianBlazerMat);
  rightForearm.position.set(0, -0.32, 0);
  rightElbowPivot.add(rightForearm);

  const rightCuff = new THREE.Mesh(cuffGeo, ivorySilkMat);
  rightCuff.position.set(0, -0.63, 0);
  rightElbowPivot.add(rightCuff);

  const rightHandPivot = new THREE.Group();
  rightHandPivot.position.set(0, -0.69, 0);
  rightElbowPivot.add(rightHandPivot);

  const rightPalm = new THREE.Mesh(palmGeo, skinMat);
  rightPalm.position.set(0, -0.035, 0.02);
  rightHandPivot.add(rightPalm);

  // --- Instrument A: Gleaming Champagne-Gold Optical PD Vernier Caliper (leveled horizontally in world space!) ---
  const caliperGroup = new THREE.Group();
  caliperGroup.name = 'optical-pd-vernier-caliper';
  caliperGroup.position.set(-0.08, -0.02, 0.14);
  rightHandPivot.add(caliperGroup);

  const caliperBarGeo = reg.track(new THREE.BoxGeometry(0.96, 0.075, 0.024));
  const caliperBar = new THREE.Mesh(caliperBarGeo, caliperScaleMat);
  caliperBar.position.set(-0.28, 0, 0);
  caliperGroup.add(caliperBar);

  const fixedJawGeo = reg.track(new THREE.BoxGeometry(0.034, 0.28, 0.026));
  const fixedJaw = new THREE.Mesh(fixedJawGeo, champagneGoldMat);
  fixedJaw.position.set(0.18, -0.135, 0);
  caliperGroup.add(fixedJaw);

  const slidingJawGroup = new THREE.Group();
  slidingJawGroup.position.set(-0.34, 0, 0);
  caliperGroup.add(slidingJawGroup);

  const sliderCollarGeo = reg.track(new THREE.BoxGeometry(0.14, 0.105, 0.036));
  slidingJawGroup.add(new THREE.Mesh(sliderCollarGeo, champagneGoldMat));

  const movingJaw = new THREE.Mesh(fixedJawGeo, champagneGoldMat);
  movingJaw.position.set(0.05, -0.135, 0);
  slidingJawGroup.add(movingJaw);

  const tickLineGeo = reg.track(new THREE.CylinderGeometry(0.0045, 0.0045, 0.24, 6));
  const fixedTick = new THREE.Mesh(tickLineGeo, caliperLaserTickMat);
  fixedTick.position.set(0.18, -0.36, 0);
  caliperGroup.add(fixedTick);

  const movingTick = new THREE.Mesh(tickLineGeo, caliperLaserTickMat);
  movingTick.position.set(0.05, -0.36, 0);
  slidingJawGroup.add(movingTick);

  // --- Instrument B: Riviera 385 nm UV Photochromic Inspection Light Wand ---
  const uvWandGroup = new THREE.Group();
  uvWandGroup.name = 'riviera-uv-light-wand';
  uvWandGroup.position.set(-0.04, -0.04, 0.10);
  uvWandGroup.rotation.set(0.0, 0.55, 0.12);
  rightHandPivot.add(uvWandGroup);

  const wandBarrelGeo = reg.track(new THREE.CylinderGeometry(0.028, 0.034, 0.44, 14));
  wandBarrelGeo.rotateX(Math.PI / 2);
  const wandBarrel = new THREE.Mesh(wandBarrelGeo, wandBodyMat);
  wandBarrel.position.set(0, 0, 0.12);
  uvWandGroup.add(wandBarrel);

  const wandCollarGeo = reg.track(new THREE.CylinderGeometry(0.037, 0.033, 0.075, 14));
  wandCollarGeo.rotateX(Math.PI / 2);
  const wandCollar = new THREE.Mesh(wandCollarGeo, champagneGoldMat);
  wandCollar.position.set(0, 0, 0.34);
  uvWandGroup.add(wandCollar);

  const uvEmitterGeo = reg.track(new THREE.SphereGeometry(0.029, 12, 10));
  const uvEmitter = new THREE.Mesh(uvEmitterGeo, uvEmitterMat);
  uvEmitter.position.set(0, 0, 0.382);
  uvWandGroup.add(uvEmitter);

  // Aimed UV Photochromic Activation Beam (apex at z=0, expanding cleanly along +Z onto lenses!)
  const uvBeamPivot = new THREE.Group();
  uvBeamPivot.name = 'uv-photochromic-beam-pivot';
  uvBeamPivot.position.set(0, 0, 0.388);
  uvWandGroup.add(uvBeamPivot);

  const outerBeamGeo = reg.track(new THREE.ConeGeometry(0.22, 1.0, 18, 1, true));
  outerBeamGeo.rotateX(-Math.PI / 2);
  outerBeamGeo.translate(0, 0, 0.5);
  const outerBeamMesh = new THREE.Mesh(outerBeamGeo, uvOuterBeamMat);
  uvBeamPivot.add(outerBeamMesh);

  const innerBeamGeo = reg.track(new THREE.ConeGeometry(0.085, 1.0, 14, 1, true));
  innerBeamGeo.rotateX(-Math.PI / 2);
  innerBeamGeo.translate(0, 0, 0.5);
  const innerBeamMesh = new THREE.Mesh(innerBeamGeo, uvInnerBeamMat);
  uvBeamPivot.add(innerBeamMesh);

  const uvSpotGeo = reg.track(new THREE.PlaneGeometry(0.68, 0.68));
  const uvSpotMesh = new THREE.Mesh(uvSpotGeo, uvSpotMat);
  uvSpotMesh.position.set(0, 1.24, 0.24);
  root.add(uvSpotMesh);

  // --- Left Arm (Local +X: cradles Parisian Velvet Presentation Tray + Glowing Maison Seal Ring) ---
  const leftShoulderPivot = new THREE.Group();
  leftShoulderPivot.position.set(0.375, 1.07, 0.025);
  torsoPivot.add(leftShoulderPivot);

  leftShoulderPivot.add(new THREE.Mesh(shoulderCapGeo, obsidianBlazerMat));
  const leftUpperArm = new THREE.Mesh(upperArmGeo, obsidianBlazerMat);
  leftUpperArm.position.set(0, -0.35, 0);
  leftShoulderPivot.add(leftUpperArm);

  const leftElbowPivot = new THREE.Group();
  leftElbowPivot.position.set(0, -0.70, 0);
  leftShoulderPivot.add(leftElbowPivot);

  leftElbowPivot.add(new THREE.Mesh(elbowCapGeo, obsidianBlazerMat));
  const leftForearm = new THREE.Mesh(forearmGeo, obsidianBlazerMat);
  leftForearm.position.set(0, -0.32, 0);
  leftElbowPivot.add(leftForearm);

  const leftCuff = new THREE.Mesh(cuffGeo, ivorySilkMat);
  leftCuff.position.set(0, -0.63, 0);
  leftElbowPivot.add(leftCuff);

  const leftHandPivot = new THREE.Group();
  leftHandPivot.position.set(0, -0.69, 0);
  leftElbowPivot.add(leftHandPivot);

  const leftPalm = new THREE.Mesh(palmGeo, skinMat);
  leftPalm.position.set(0.02, -0.015, 0.05);
  leftPalm.rotation.x = Math.PI / 2;
  leftHandPivot.add(leftPalm);

  // Sleek Parisian Burgundy Velvet Presentation Tray (resting cleanly on top of left palm, world-leveled!)
  const velvetTrayGroup = new THREE.Group();
  velvetTrayGroup.name = 'parisian-velvet-presentation-tray';
  velvetTrayGroup.position.set(0.08, 0.035, 0.14);
  leftHandPivot.add(velvetTrayGroup);

  const trayPadGeo = reg.track(new THREE.BoxGeometry(0.76, 0.048, 0.52));
  velvetTrayGroup.add(new THREE.Mesh(trayPadGeo, velvetTrayMat));

  const longRailGeo = reg.track(new THREE.BoxGeometry(0.80, 0.068, 0.024));
  const shortRailGeo = reg.track(new THREE.BoxGeometry(0.024, 0.068, 0.54));
  for (const sz of [-0.26, 0.26]) {
    const rail = new THREE.Mesh(longRailGeo, champagneGoldMat);
    rail.position.set(0, 0.008, sz);
    velvetTrayGroup.add(rail);
  }
  for (const sx of [-0.39, 0.39]) {
    const rail = new THREE.Mesh(shortRailGeo, champagneGoldMat);
    rail.position.set(sx, 0.008, 0);
    velvetTrayGroup.add(rail);
  }

  const clothGeo = reg.track(new THREE.BoxGeometry(0.24, 0.022, 0.24));
  const clothMesh = new THREE.Mesh(clothGeo, ivorySilkMat);
  clothMesh.position.set(-0.18, 0.035, 0.02);
  clothMesh.rotation.y = 0.14;
  velvetTrayGroup.add(clothMesh);

  const medallionGeo = reg.track(new THREE.CylinderGeometry(0.088, 0.092, 0.018, 22));
  const medallion = new THREE.Mesh(medallionGeo, champagneGoldMat);
  medallion.position.set(0.14, 0.034, -0.02);
  velvetTrayGroup.add(medallion);

  // Warm Champagne Maison Seal Ring hovering above the Velvet Tray (glows warmly in Phase 4!)
  const sealRingGroup = new THREE.Group();
  sealRingGroup.name = 'maison-champagne-seal-ring';
  sealRingGroup.position.set(0.0, 0.24, 0.0);
  sealRingGroup.visible = false;
  velvetTrayGroup.add(sealRingGroup);

  const sealOuterGeo = reg.track(new THREE.TorusGeometry(0.26, 0.013, 10, 36));
  sealOuterGeo.rotateX(Math.PI / 2);
  sealRingGroup.add(new THREE.Mesh(sealOuterGeo, sealHaloMat));

  const sealInnerGeo = reg.track(new THREE.TorusGeometry(0.18, 0.006, 8, 32));
  sealInnerGeo.rotateX(Math.PI / 2);
  sealRingGroup.add(new THREE.Mesh(sealInnerGeo, sealHaloMat));

  const sealDiscGeo = reg.track(new THREE.CircleGeometry(0.24, 24));
  sealDiscGeo.rotateX(-Math.PI / 2);
  sealRingGroup.add(new THREE.Mesh(sealDiscGeo, sealDiscMat));

  // =========================================================================
  // 4. WARM ATELIER FITTING HALO (AROUND HERO EYEWEAR VITRINE)
  // =========================================================================
  const fittingHaloGroup = new THREE.Group();
  fittingHaloGroup.name = 'warm-atelier-fitting-halo';
  fittingHaloGroup.position.set(0.0, 1.24, 0.04);
  root.add(fittingHaloGroup);

  const haloOuterGeo = reg.track(new THREE.TorusGeometry(1.74, 0.011, 8, 64));
  fittingHaloGroup.add(new THREE.Mesh(haloOuterGeo, fittingHaloMat));

  const haloInnerGeo = reg.track(new THREE.TorusGeometry(1.62, 0.0055, 6, 64));
  fittingHaloGroup.add(new THREE.Mesh(haloInnerGeo, fittingHaloInnerMat));

  const cardinalTickGeo = reg.track(new THREE.BoxGeometry(0.09, 0.016, 0.014));
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const tick = new THREE.Mesh(cardinalTickGeo, fittingHaloMat);
    tick.position.set(Math.cos(ang) * 1.68, Math.sin(ang) * 1.68, 0);
    tick.rotation.z = ang;
    fittingHaloGroup.add(tick);
  }

  // =========================================================================
  // 5. MALUS POLARIZATION WAVE CURTAIN (CUSTOM GLSL OPTICAL PLANE)
  // =========================================================================
  const malusCurtainGroup = new THREE.Group();
  malusCurtainGroup.name = 'malus-polarization-wave-curtain';
  malusCurtainGroup.position.set(0.0, 1.24, -0.46);
  malusCurtainGroup.visible = false;
  root.add(malusCurtainGroup);

  const curtainPlaneGeo = reg.track(new THREE.PlaneGeometry(3.35, 1.54));
  malusCurtainGroup.add(new THREE.Mesh(curtainPlaneGeo, malusCurtainMat));

  const curtainRailGeo = reg.track(new THREE.CylinderGeometry(0.012, 0.012, 1.52, 8));
  for (const sx of [-1.68, 1.68]) {
    const rail = new THREE.Mesh(curtainRailGeo, champagneGoldMat);
    rail.position.set(sx, 0, 0);
    malusCurtainGroup.add(rail);
  }

  // =========================================================================
  // ZERO-ALLOCATION SCRATCH STATE FOR 60 FPS SMOOTH ANIMATION
  // =========================================================================
  const smooth = {
    headYaw: -0.22,
    headPitch: 0.08,
    headTilt: 0.04,
    torsoYaw: -0.14,
    torsoLean: 0.05,
    rShPitch: -0.94,
    rShRoll: -0.12,
    rElbow: -0.82,
    rWrist: 0.12,
    lShPitch: -0.42,
    lShRoll: 0.18,
    lElbow: -1.12,
    trayLift: 0.25,
    caliperDeploy: 1.0,
    caliperJawMm: 64.0,
    uvWandDeploy: 0.0,
    uvBeamIntensity: 0.0,
    malusOpacity: 0.0,
    haloOpacity: 0.62,
    haloTilt: 1.32,
    haloUvMix: 0.0,
    sealIntensity: 0.0,
  };

  const champagneColor = new THREE.Color('#E8C67D');
  const uvHaloColor = new THREE.Color('#B58CFF');
  const scratchColor = new THREE.Color();
  const scratchBeamOrigin = new THREE.Vector3();
  const scratchBeamTarget = new THREE.Vector3();
  const scratchWorldQuat = new THREE.Quaternion();
  const scratchInvParentQuat = new THREE.Quaternion();
  const scratchLevelEuler = new THREE.Euler(0, 0, 0, 'YXZ');

  function update(
    targets: OpticianPoseTargets,
    dt: number,
    elapsedSec: number,
    glareCutRatio: number
  ): void {
    const k = 7.2;
    smooth.headYaw = dampValue(smooth.headYaw, targets.headYawRad, k, dt);
    smooth.headPitch = dampValue(smooth.headPitch, targets.headPitchRad, k, dt);
    smooth.headTilt = dampValue(smooth.headTilt, targets.headTiltRad, k, dt);
    smooth.torsoYaw = dampValue(smooth.torsoYaw, targets.torsoYawRad, k, dt);
    smooth.torsoLean = dampValue(smooth.torsoLean, targets.torsoLeanRad, k, dt);

    smooth.rShPitch = dampValue(smooth.rShPitch, targets.rightShoulderPitch, k, dt);
    smooth.rShRoll = dampValue(smooth.rShRoll, targets.rightShoulderRoll, k, dt);
    smooth.rElbow = dampValue(smooth.rElbow, targets.rightElbowBend, k, dt);
    smooth.rWrist = dampValue(smooth.rWrist, targets.rightWristYaw, k, dt);

    smooth.lShPitch = dampValue(smooth.lShPitch, targets.leftShoulderPitch, k, dt);
    smooth.lShRoll = dampValue(smooth.lShRoll, targets.leftShoulderRoll, k, dt);
    smooth.lElbow = dampValue(smooth.lElbow, targets.leftElbowBend, k, dt);
    smooth.trayLift = dampValue(smooth.trayLift, targets.trayLift, 6.2, dt);

    smooth.caliperDeploy = dampValue(smooth.caliperDeploy, targets.caliperDeploy, 8.0, dt);
    smooth.caliperJawMm = dampValue(smooth.caliperJawMm, targets.caliperJawMm, 8.0, dt);
    smooth.uvWandDeploy = dampValue(smooth.uvWandDeploy, targets.uvWandDeploy, 8.0, dt);
    smooth.uvBeamIntensity = dampValue(smooth.uvBeamIntensity, targets.uvBeamIntensity, 8.5, dt);
    smooth.malusOpacity = dampValue(smooth.malusOpacity, targets.malusCurtainOpacity, 6.5, dt);
    smooth.haloOpacity = dampValue(smooth.haloOpacity, targets.fittingHaloOpacity, 6.0, dt);
    smooth.haloTilt = dampValue(smooth.haloTilt, targets.fittingHaloTiltRad, 5.5, dt);
    smooth.haloUvMix = dampValue(smooth.haloUvMix, targets.fittingHaloUvMix, 6.0, dt);
    smooth.sealIntensity = dampValue(smooth.sealIntensity, targets.sealRingIntensity, 6.0, dt);

    // 1. Torso Breathing, Poise & Head Expression
    torsoPivot.position.y = 2.04 + targets.breathOffset;
    torsoPivot.rotation.set(smooth.torsoLean, smooth.torsoYaw, 0);
    headPivot.rotation.set(smooth.headPitch, smooth.headYaw, smooth.headTilt);

    const lidRotX = -1.25 + targets.blinkWeight * 1.15;
    for (let i = 0; i < eyelids.length; i++) {
      eyelids[i].rotation.x = lidRotX;
    }

    // 2. Articulated Arms
    rightShoulderPivot.rotation.set(smooth.rShPitch, 0, smooth.rShRoll);
    rightElbowPivot.rotation.set(smooth.rElbow, 0, 0);
    rightHandPivot.rotation.set(0, smooth.rWrist, 0);

    leftShoulderPivot.rotation.set(smooth.lShPitch, 0, smooth.lShRoll);
    leftElbowPivot.rotation.set(smooth.lElbow, 0, 0);

    // Update world matrices once before world-space alignment for caliper, UV beam & velvet tray
    opticianGroup.updateMatrixWorld(true);

    // 3. Precision Optical PD Vernier Caliper (held crisp & horizontal in world space!)
    const calVis = smooth.caliperDeploy > 0.03;
    caliperGroup.visible = calVis;
    if (calVis) {
      const s = 0.25 + 0.75 * smooth.caliperDeploy;
      caliperGroup.scale.setScalar(s);
      rightHandPivot.getWorldQuaternion(scratchWorldQuat);
      scratchInvParentQuat.copy(scratchWorldQuat).invert();
      scratchLevelEuler.set(0.06, 0.14 + Math.sin(elapsedSec * 1.25) * 0.08, 0.0);
      caliperGroup.quaternion.setFromEuler(scratchLevelEuler).premultiply(scratchInvParentQuat);

      const pdNorm = (smooth.caliperJawMm - 54) / 20;
      slidingJawGroup.position.x = -0.20 - pdNorm * 0.34;
      caliperLaserTickMat.opacity = Math.max(0, (smooth.caliperDeploy - 0.35) * 1.15);
    }

    // 4. Riviera 385 nm UV Light Wand & Auto-Aimed Photochromic Beam
    const wandVis = smooth.uvWandDeploy > 0.03;
    uvWandGroup.visible = wandVis;
    const beamVis = smooth.uvBeamIntensity > 0.03 && wandVis;
    uvBeamPivot.visible = beamVis;
    uvSpotMesh.visible = beamVis;

    const wandScale = 0.25 + 0.75 * smooth.uvWandDeploy;
    if (wandVis) {
      uvWandGroup.scale.setScalar(wandScale);
      scratchBeamTarget.set(
        targets.uvSweepNorm * 0.72,
        1.24 + Math.cos(targets.uvSweepNorm * 1.9) * 0.055,
        0.16
      );
      // Coaxially aim the entire obsidian-and-gold UV torch barrel + beam directly onto the curved lens!
      uvWandGroup.lookAt(scratchBeamTarget);
      uvWandGroup.updateMatrixWorld(true);
    }

    if (beamVis) {
      uvBeamPivot.getWorldPosition(scratchBeamOrigin);
      const beamLen =
        Math.max(0.35, Math.min(3.4, scratchBeamOrigin.distanceTo(scratchBeamTarget))) /
        Math.max(0.25, wandScale);
      uvBeamPivot.rotation.set(0, 0, 0);
      outerBeamMesh.scale.set(1.0, 1.0, beamLen);
      innerBeamMesh.scale.set(1.0, 1.0, beamLen);

      uvOuterBeamMat.opacity = smooth.uvBeamIntensity * 0.16;
      uvInnerBeamMat.opacity = smooth.uvBeamIntensity * 0.24;

      uvSpotMesh.position.set(
        scratchBeamTarget.x,
        scratchBeamTarget.y,
        scratchBeamTarget.z + 0.08
      );
      const spotPulse = 0.94 + 0.10 * Math.sin(elapsedSec * 5.0);
      uvSpotMesh.scale.setScalar(spotPulse);
      uvSpotMat.opacity = smooth.uvBeamIntensity * 0.48;
    }

    // 5. Keep Parisian Velvet Presentation Tray serenely level atop left palm
    leftHandPivot.getWorldQuaternion(scratchWorldQuat);
    scratchInvParentQuat.copy(scratchWorldQuat).invert();
    scratchLevelEuler.set(0, -0.28 + smooth.trayLift * 0.20, 0);
    velvetTrayGroup.quaternion.setFromEuler(scratchLevelEuler).premultiply(scratchInvParentQuat);
    velvetTrayGroup.position.set(0.08, 0.04 + smooth.trayLift * 0.05, 0.14 + smooth.trayLift * 0.05);

    // Warm Champagne Maison Seal Ring hovering over Velvet Tray (dramatic glow during Phase 4)
    sealRingGroup.visible = smooth.sealIntensity > 0.04;
    if (sealRingGroup.visible) {
      sealRingGroup.position.y = 0.22 + smooth.trayLift * 0.05 + Math.sin(elapsedSec * 2.2) * 0.02;
      sealRingGroup.rotation.y = elapsedSec * 0.75;
      const sealScale = 0.72 + smooth.sealIntensity * 0.34;
      sealRingGroup.scale.setScalar(sealScale);
      sealHaloMat.opacity = smooth.sealIntensity * 0.88;
      sealDiscMat.opacity = smooth.sealIntensity * 0.28;
    }

    // 6. Warm Atelier Fitting Halo around Hero Eyewear
    fittingHaloGroup.visible = smooth.haloOpacity > 0.02;
    fittingHaloGroup.rotation.set(smooth.haloTilt, 0, elapsedSec * 0.24);
    const haloScale = 0.96 + smooth.sealIntensity * 0.06 + Math.sin(elapsedSec * 1.4) * 0.012;
    fittingHaloGroup.scale.setScalar(haloScale);
    scratchColor.copy(champagneColor).lerp(uvHaloColor, smooth.haloUvMix);
    fittingHaloMat.color.copy(scratchColor);
    fittingHaloMat.opacity = smooth.haloOpacity * 0.56;
    fittingHaloInnerMat.color.copy(scratchColor);
    fittingHaloInnerMat.opacity = smooth.haloOpacity * 0.32;

    // 7. Malus Polarization Wave Curtain (GLSL Optical Plane)
    malusCurtainGroup.visible = smooth.malusOpacity > 0.02;
    malusCurtainMat.uniforms.uTime.value = elapsedSec;
    malusCurtainMat.uniforms.uOpacity.value = smooth.malusOpacity;
    malusCurtainMat.uniforms.uGlareCutRatio.value = glareCutRatio;
    malusCurtainMat.uniforms.uAnalyzerAngleRad.value = targets.malusAnalyzerAngleRad;
  }

  return {
    root,
    opticianGroup,
    fittingHaloGroup,
    malusCurtainGroup,
    sealRingGroup,
    update,
  };
}
