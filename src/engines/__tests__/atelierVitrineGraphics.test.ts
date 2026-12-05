import { describe, expect, it } from 'vitest';
import { DisposableRegistry } from '../../graphics/proceduralPbrFoundry';
import {
  createCalfskinSuedeTrayPbr,
  createMazzucchelliTortoisePbr,
  createSmokedHornPbr,
} from '../../graphics/eyewearMaterialsPbr';
import {
  createAtelierNicheGlowMaterial,
  createOpticalCausticProjectionMaterial,
  createOpticalLensSpectralMaterial,
  createPolarizedGlareRigMaterial,
} from '../../graphics/eyewearOpticsShaders';
import { VITRINE_CAMERA_PRESETS } from '../atelierVitrine3dEngine';
import { ATELIER_PART_SPECS } from '../atelierBespokeEngine';

describe('Milanese Atelier Vitrine 3D graphics, shaders & procedural PBR foundry', () => {
  it('generates deterministic non-empty procedural PBR stacks and tracks disposal cleanly', () => {
    const reg = new DisposableRegistry();
    const tortoise = createMazzucchelliTortoisePbr(reg);
    const horn = createSmokedHornPbr(reg);
    const suede = createCalfskinSuedeTrayPbr(reg);

    expect(tortoise.map.image.width).toBe(256);
    expect(horn.normalMap.image.width).toBe(256);
    expect(suede.roughnessMap.image.width).toBe(512);
    expect(reg.textureCount).toBe(9);

    reg.disposeAll();
    expect(reg.count).toBe(0);
    expect(reg.textureCount).toBe(0);
  }, 30_000);

  it('instantiates all 4 custom GLSL ShaderMaterials with tvtCustomShader runtime tags', () => {
    const lensMat = createOpticalLensSpectralMaterial();
    const nicheMat = createAtelierNicheGlowMaterial();
    const causticMat = createOpticalCausticProjectionMaterial();
    const rigMat = createPolarizedGlareRigMaterial();

    expect(lensMat.userData.tvtCustomShader).toBe('OpticalLensSpectralGLSL');
    expect(nicheMat.userData.tvtCustomShader).toBe('AtelierNicheGlowGLSL');
    expect(causticMat.userData.tvtCustomShader).toBe('OpticalCausticProjectionGLSL');
    expect(rigMat.userData.tvtCustomShader).toBe('PolarizedGlareRigGLSL');

    expect(lensMat.uniforms.uGlareCutRatio.value).toBeCloseTo(0.994, 3);
    expect(rigMat.uniforms.uAnalyzerAngleRad.value).toBeCloseTo(Math.PI / 2, 3);

    lensMat.dispose();
    nicheMat.dispose();
    causticMat.dispose();
    rigMat.dispose();
  });

  it('exposes all 6 distinct vitrine camera presets and 6 pickable 3D eyewear parts', () => {
    const camKeys = Object.keys(VITRINE_CAMERA_PRESETS);
    expect(camKeys).toEqual([
      'hero',
      'macro-hinge',
      'exploded',
      'polarization-rig',
      'evening-spotlight',
      'temple-profile',
    ]);
    expect(VITRINE_CAMERA_PRESETS.exploded.defaultExploded).toBe(1.0);
    expect(VITRINE_CAMERA_PRESETS['polarization-rig'].polarizerRigActive).toBe(true);
    expect(VITRINE_CAMERA_PRESETS['evening-spotlight'].forceEvening).toBe(true);

    expect(Object.keys(ATELIER_PART_SPECS)).toHaveLength(6);
  });
});
