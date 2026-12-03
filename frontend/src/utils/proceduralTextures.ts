import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeTexture(key: string, size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void, repeat = 2): THREE.CanvasTexture {
  const cacheKey = `${key}_${repeat}`;
  const existing = textureCache.get(cacheKey);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache.set(cacheKey, tex);
  return tex;
}

export function getFloorTexture(materialId: string): THREE.CanvasTexture {
  switch (materialId) {
    case 'parquet_herringbone':
      return makeTexture('parquet', 256, (ctx, s) => {
        ctx.fillStyle = '#9A6B43';
        ctx.fillRect(0, 0, s, s);
        const step = 32;
        for (let y = 0; y < s; y += step) {
          for (let x = 0; x < s; x += step) {
            ctx.fillStyle = (x + y) % 64 === 0 ? '#8C5E38' : '#A87950';
            ctx.fillRect(x + 1, y + 1, step - 2, step / 2 - 2);
            ctx.fillStyle = '#754C29';
            ctx.fillRect(x + 1, y + step / 2 + 1, step - 2, step / 2 - 2);
          }
        }
      }, 3);

    case 'tile_marble':
      return makeTexture('marble', 256, (ctx, s) => {
        ctx.fillStyle = '#D6EEF8';
        ctx.fillRect(0, 0, s, s);
        const tile = 64;
        for (let y = 0; y < s; y += tile) {
          for (let x = 0; x < s; x += tile) {
            ctx.fillStyle = (x + y) % 128 === 0 ? '#E3F4FC' : '#C5E6F5';
            ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
          }
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 2;
        for (let i = 0; i <= 4; i++) {
          ctx.beginPath();
          ctx.moveTo(0, i * tile);
          ctx.lineTo(s, i * tile);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(i * tile, 0);
          ctx.lineTo(i * tile, s);
          ctx.stroke();
        }
      }, 3);

    case 'tile_slate':
      return makeTexture('slate', 256, (ctx, s) => {
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, 0, s, s);
        const tile = 64;
        for (let y = 0; y < s; y += tile) {
          for (let x = 0; x < s; x += tile) {
            ctx.fillStyle = (x + y) % 128 === 0 ? '#3B495E' : '#2C3748';
            ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
          }
        }
      }, 2);

    case 'concrete_polished':
      return makeTexture('concrete', 256, (ctx, s) => {
        ctx.fillStyle = '#717B88';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 320; i++) {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.05)';
          ctx.fillRect((i * 37) % s, (i * 53) % s, 6, 6);
        }
      }, 2);

    case 'carpet_plush':
      return makeTexture('carpet', 256, (ctx, s) => {
        ctx.fillStyle = '#475569';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 600; i++) {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
          ctx.fillRect((i * 19) % s, (i * 29) % s, 2, 2);
        }
      }, 3);

    case 'hardwood_oak':
    default:
      return makeTexture('oak', 256, (ctx, s) => {
        ctx.fillStyle = '#A67B51';
        ctx.fillRect(0, 0, s, s);
        const plankH = 32;
        for (let y = 0; y < s; y += plankH) {
          ctx.fillStyle = (y / plankH) % 2 === 0 ? '#B0855B' : '#9B7047';
          ctx.fillRect(0, y + 1, s, plankH - 2);
          ctx.fillStyle = 'rgba(92,58,28,0.22)';
          ctx.fillRect(0, y + 10, s, 2);
          ctx.fillRect((y * 3) % s, y, 2, plankH);
        }
      }, 2);
  }
}

export function getWallTexture(materialId?: string): THREE.CanvasTexture | null {
  if (!materialId || materialId === 'drywall_warm') return null;
  if (materialId === 'brick_warm') {
    return makeTexture('brick', 256, (ctx, s) => {
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(0, 0, s, s);
      const bh = 24;
      const bw = 64;
      for (let row = 0; row < s / bh; row++) {
        const offset = (row % 2) * (bw / 2);
        for (let col = -1; col < s / bw + 1; col++) {
          ctx.fillStyle = (row + col) % 2 === 0 ? '#A84E3B' : '#944332';
          ctx.fillRect(col * bw + offset + 2, row * bh + 2, bw - 4, bh - 4);
        }
      }
    }, 2);
  }
  if (materialId === 'timber_cladding') {
    return makeTexture('timber', 256, (ctx, s) => {
      ctx.fillStyle = '#8B5E3C';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 28) {
        ctx.fillStyle = y % 56 === 0 ? '#9C6B46' : '#7D5333';
        ctx.fillRect(0, y + 1, s, 26);
      }
    }, 2);
  }
  return null;
}
