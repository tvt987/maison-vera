import * as THREE from 'three';
import {
  DisposableRegistry,
  type PbrTextureStack,
} from './proceduralPbrFoundry';
import type { EngravingStyleId } from '../types/atelierWorkbench';

function clampByte(v: number): number {
  const n = Math.round(v * 255);
  return n < 0 ? 0 : n > 255 ? 255 : n;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function hash2D(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function vnoise(u: number, v: number, freq: number, seed: number): number {
  const period = Math.max(1, Math.round(freq));
  const fx = u * period;
  const fy = v * period;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fade(fx - x0);
  const ty = fade(fy - y0);
  const a = hash2D(x0, y0, period, seed);
  const b = hash2D(x0 + 1, y0, period, seed);
  const c = hash2D(x0, y0 + 1, period, seed);
  const d = hash2D(x0 + 1, y0 + 1, period, seed);
  return lerp(lerp(a, b, tx), lerp(c, d, tx), ty);
}

function fbm(u: number, v: number, baseFreq: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;
  for (let i = 0; i < octaves; i++) {
    sum += amp * vnoise(u, v, freq, seed + i * 79);
    norm += amp;
    freq *= 2;
    amp *= 0.5;
  }
  return norm > 0 ? sum / norm : 0;
}

function buildNormalFromHeight(height: Float32Array, size: number, strength: number): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(size * size * 4));
  const mask = size - 1;
  const sample = (x: number, y: number) => height[(y & mask) * size + (x & mask)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);
      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const inv = 1.0 / Math.hypot(nx, ny, nz);
      const idx = (y * size + x) * 4;
      out[idx] = clampByte(nx * inv * 0.5 + 0.5);
      out[idx + 1] = clampByte(ny * inv * 0.5 + 0.5);
      out[idx + 2] = clampByte(nz * inv * 0.5 + 0.5);
      out[idx + 3] = 255;
    }
  }
  return out;
}

function makeTex(
  data: Uint8Array<ArrayBuffer>,
  size: number,
  colorSpace: THREE.ColorSpace,
  repeatX = 1,
  repeatY = 1
): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function packStack(
  id: string,
  size: number,
  albedo: Uint8Array<ArrayBuffer>,
  height: Float32Array,
  rough: Uint8Array<ArrayBuffer>,
  normalStrength: number,
  registry?: DisposableRegistry,
  repeatX = 1,
  repeatY = 1
): PbrTextureStack {
  const normal = buildNormalFromHeight(height, size, normalStrength);
  const map = makeTex(albedo, size, THREE.SRGBColorSpace, repeatX, repeatY);
  const normalMap = makeTex(normal, size, THREE.NoColorSpace, repeatX, repeatY);
  const roughnessMap = makeTex(rough, size, THREE.NoColorSpace, repeatX, repeatY);
  const list = [map, normalMap, roughnessMap];
  if (registry) registry.trackMany(list);
  const stack: PbrTextureStack = {
    id,
    size,
    map,
    normalMap,
    roughnessMap,
    setRepeat(rx: number, ry: number) {
      for (const tex of list) tex.repeat.set(rx, ry);
      return stack;
    },
    dispose() {
      for (const tex of list) tex.dispose();
    },
  };
  return stack;
}

/**
 * Mazzucchelli 1849 Havana Tortoiseshell Cellulose Acetate PBR stack:
 * Rich organic amber-cognac translucent pockets suspended inside deep espresso-mahogany resin.
 */
export function createMazzucchelliTortoisePbr(registry?: DisposableRegistry): PbrTextureStack {
  const size = 256;
  const albedo = new Uint8Array(new ArrayBuffer(size * size * 4));
  const rough = new Uint8Array(new ArrayBuffer(size * size * 4));
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const warpX = fbm(u, v, 3, 4, 411) * 0.28;
      const warpY = fbm(u + 0.31, v + 0.17, 3, 4, 523) * 0.28;
      const blotch = fbm(u + warpX, v + warpY, 5, 4, 617);
      const amberCell = Math.pow(clamp01((blotch - 0.34) / 0.42), 1.35);
      const darkSwirl = clamp01((0.52 - blotch) * 2.4);
      const goldSpark = Math.pow(clamp01((fbm(u * 1.4 - warpY, v * 1.4 + warpX, 7, 3, 739) - 0.56) * 2.6), 2.0);

      // Deep espresso (#160B06) -> Chestnut Mahogany (#5B2810) -> Glowing Cognac Amber (#D68534)
      let r = lerp(0.11, 0.52, amberCell);
      let g = lerp(0.05, 0.23, amberCell);
      let b = lerp(0.025, 0.075, amberCell);

      r = lerp(r, 0.88, goldSpark * 0.72) * (1 - darkSwirl * 0.45);
      g = lerp(g, 0.54, goldSpark * 0.72) * (1 - darkSwirl * 0.5);
      b = lerp(b, 0.16, goldSpark * 0.65) * (1 - darkSwirl * 0.55);

      const idx = (y * size + x) * 4;
      albedo[idx] = clampByte(r);
      albedo[idx + 1] = clampByte(g);
      albedo[idx + 2] = clampByte(b);
      albedo[idx + 3] = 255;

      const rg = clamp01(0.13 + darkSwirl * 0.08 + (1 - amberCell) * 0.05);
      const rb = clampByte(rg);
      rough[idx] = rough[idx + 1] = rough[idx + 2] = rb;
      rough[idx + 3] = 255;

      height[y * size + x] = clamp01(0.5 + (amberCell - 0.5) * 0.16 + goldSpark * 0.12);
    }
  }

  return packStack('mazzucchelli-tortoise', size, albedo, height, rough, 1.15, registry, 2, 2);
}

/**
 * Natural Asian Water Buffalo Smoked Horn PBR stack:
 * Elongated striated fibrous mineral bands in smoked charcoal, warm taupe, and ivory wisps.
 */
export function createSmokedHornPbr(registry?: DisposableRegistry): PbrTextureStack {
  const size = 256;
  const albedo = new Uint8Array(new ArrayBuffer(size * size * 4));
  const rough = new Uint8Array(new ArrayBuffer(size * size * 4));
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const warp = fbm(u * 0.8, v * 2.2, 4, 4, 821) * 0.16;
      const stria = 0.5 + 0.5 * Math.sin((v * 18 + warp * 16 + u * 2.5) * Math.PI * 2);
      const fine = fbm(u * 1.2, v * 8.0, 8, 3, 919);
      const band = clamp01(Math.pow(stria, 1.6) * 0.65 + fine * 0.35);

      const r = lerp(0.13, 0.44, band);
      const g = lerp(0.11, 0.39, band);
      const b = lerp(0.095, 0.33, band);

      const idx = (y * size + x) * 4;
      albedo[idx] = clampByte(r);
      albedo[idx + 1] = clampByte(g);
      albedo[idx + 2] = clampByte(b);
      albedo[idx + 3] = 255;

      const rg = clamp01(0.24 + (1 - band) * 0.14);
      const rb = clampByte(rg);
      rough[idx] = rough[idx + 1] = rough[idx + 2] = rb;
      rough[idx + 3] = 255;

      height[y * size + x] = clamp01(0.45 + band * 0.35 + (fine - 0.5) * 0.14);
    }
  }

  return packStack('smoked-horn', size, albedo, height, rough, 1.8, registry, 2, 2);
}

/**
 * Dark Burgundy-Espresso Stitched Calfskin & Matte Suede Presentation Tray PBR stack:
 * Fine pebbled Tuscan grain with delicate golden perimeter saddle-stitching emboss.
 */
export function createCalfskinSuedeTrayPbr(registry?: DisposableRegistry): PbrTextureStack {
  const size = 512;
  const albedo = new Uint8Array(new ArrayBuffer(size * size * 4));
  const rough = new Uint8Array(new ArrayBuffer(size * size * 4));
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const pebble = fbm(u * 10, v * 10, 12, 3, 307);
      const suedeNap = fbm(u * 2, v * 2, 6, 4, 353);

      // Perimeter saddle-stitch margin track at 4.5% inset from edge
      const edgeDist = Math.min(u, 1 - u, v, 1 - v);
      const onStitchLine = Math.abs(edgeDist - 0.048) < 0.0045;
      const stitchCoord = edgeDist === u || edgeDist === 1 - u ? v * 58 : u * 58;
      const stitchDash = (stitchCoord % 1) < 0.58;
      const isStitch = onStitchLine && stitchDash;
      const isCrease = Math.abs(edgeDist - 0.032) < 0.003;

      // Deep Milanese oxblood burgundy-obsidian (#2A1115 -> #3F191F)
      let r = lerp(0.16, 0.26, suedeNap * 0.65 + pebble * 0.35);
      let g = lerp(0.065, 0.105, suedeNap * 0.65 + pebble * 0.35);
      let b = lerp(0.075, 0.12, suedeNap * 0.65 + pebble * 0.35);
      let rg = clamp01(0.74 + (1 - pebble) * 0.16);
      let h = 0.5 + (pebble - 0.5) * 0.24;

      if (isCrease) {
        r *= 0.62;
        g *= 0.62;
        b *= 0.62;
        h = 0.22;
      }
      if (isStitch) {
        // Warm saddle-gold linen thread
        r = 0.78;
        g = 0.62;
        b = 0.38;
        rg = 0.45;
        h = 0.88;
      }

      const idx = (y * size + x) * 4;
      albedo[idx] = clampByte(r);
      albedo[idx + 1] = clampByte(g);
      albedo[idx + 2] = clampByte(b);
      albedo[idx + 3] = 255;

      const rb = clampByte(rg);
      rough[idx] = rough[idx + 1] = rough[idx + 2] = rb;
      rough[idx + 3] = 255;

      height[y * size + x] = h;
    }
  }

  return packStack('calfskin-suede-tray', size, albedo, height, rough, 2.4, registry, 1, 1);
}

/**
 * Dynamic Inner-Temple Laser Monogram Engraving CanvasTexture (updates live!).
 */
export function createLaserMonogramTexture(
  monogramText: string,
  engravingStyle: EngravingStyleId,
  serialCode: string,
  frameIsDark: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = frameIsDark ? '#1A1715' : '#B7B4AC';
    ctx.fillRect(0, 0, 512, 96);

    // Subtle brushed grain
    ctx.strokeStyle = frameIsDark ? 'rgba(255,255,255,0.035)' : 'rgba(20,18,16,0.05)';
    for (let y = 0; y < 96; y += 3) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    const ink =
      engravingStyle === 'gold-18k-inlay'
        ? '#EED089'
        : frameIsDark
        ? '#E6DFD3'
        : '#23201C';

    ctx.fillStyle = ink;
    ctx.textBaseline = 'middle';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('MAISON VERA · MILANO', 22, 34);

    ctx.font = '500 15px "JetBrains Mono", monospace';
    ctx.fillStyle = engravingStyle === 'gold-18k-inlay' ? '#F6DE9E' : ink;
    const monoPart =
      engravingStyle !== 'none' && monogramText.trim().length > 0
        ? `BESPOKE: ${monogramText.trim().toUpperCase()}  |  ${serialCode}`
        : `SABAE GRADE-5 TI  |  ${serialCode}`;
    ctx.fillText(monoPart, 22, 66);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Brushed Solid-Brass Museum Vitrine Edition Plaque mounted on the presentation tray.
 */
export function createBrassEditionPlaqueTexture(
  serialCode: string,
  materialCode: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 160);
    grad.addColorStop(0, '#CFAF72');
    grad.addColorStop(0.5, '#E4C88D');
    grad.addColorStop(1, '#AE8C4F');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 160);

    // Fine brushed hairline lines
    ctx.strokeStyle = 'rgba(42, 30, 14, 0.08)';
    for (let y = 0; y < 160; y += 2) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Recessed perimeter rule
    ctx.strokeStyle = '#332411';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, 488, 136);

    ctx.fillStyle = '#20160A';
    ctx.textAlign = 'center';
    ctx.font = '600 32px Georgia, serif';
    ctx.fillText('MAISON VÉRA', 256, 62);

    ctx.font = '500 16px "JetBrains Mono", monospace';
    ctx.fillText(`VIA MONTENAPOLEONE · ${serialCode}`, 256, 102);

    ctx.font = '500 14px "JetBrains Mono", monospace';
    ctx.fillStyle = '#4A3418';
    ctx.fillText(`SABAE ATELIER · ${materialCode}`, 256, 130);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
