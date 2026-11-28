import * as THREE from 'three';
import { SakhiPalette } from './palettes';

/**
 * Generates a soft radial shadow disc texture for grounding the 3D Sakhi emblem on the screen.
 */
export function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.04,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(92, 28, 56, 0.36)');
  grad.addColorStop(0.45, 'rgba(110, 42, 72, 0.16)');
  grad.addColorStop(1, 'rgba(110, 42, 72, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a subtle tileable micro-brushed metal bump map for rose-gold bezels.
 */
export function createBrushedBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const shade = 114 + Math.floor(((Math.sin(y * 1.7) + Math.cos(y * 0.43)) * 0.5 + 0.5) * 28);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates the pearlescent phone screen display texture matching the active feminine palette.
 */
export function createScreenBackdropTexture(
  palette: SakhiPalette,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const width = 512;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Soft silk-ivory base gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, palette.screenHex);
  bg.addColorStop(0.55, '#FFFFFF');
  bg.addColorStop(1, palette.bgHex);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle luminous blossom halo in the center
  const bloom = ctx.createRadialGradient(
    width * 0.5,
    height * 0.44,
    20,
    width * 0.5,
    height * 0.44,
    width * 0.65,
  );
  bloom.addColorStop(0, `${palette.petalOuterHex}26`);
  bloom.addColorStop(0.55, `${palette.orbTintHex}14`);
  bloom.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, width, height);

  // Subtle top bar hairline ornament (purely graphic screen bezel detail)
  ctx.strokeStyle = `${palette.roseGoldHex}44`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width * 0.24, height * 0.94);
  ctx.lineTo(width * 0.76, height * 0.94);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Renders the crisp "Your gentle AI companion" tagline onto a transparent plane texture.
 */
export function createTaglineTexture(
  palette: SakhiPalette,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const width = 1024;
  const height = 192;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);

  // Subtle hairline ornament
  ctx.strokeStyle = `${palette.roseGoldHex}AA`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width * 0.32, 34);
  ctx.lineTo(width * 0.68, 34);
  ctx.stroke();

  ctx.fillStyle = palette.uiText;
  ctx.font = '600 40px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Your gentle AI companion', width / 2, 108);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}
