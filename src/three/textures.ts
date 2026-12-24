import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  tex: THREE.CanvasTexture,
  isColor: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic pseudo-random generator for reproducible textures */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Buttercream horizontal spatula swirl bump map */
export function createButtercreamBump(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 256);

  // Soft wavy horizontal ridges simulating artisanal spatula sweeps
  for (let y = 0; y < 256; y += 2) {
    const base = 128 + Math.sin((y / 256) * Math.PI * 18) * 28 + Math.sin((y / 256) * Math.PI * 42) * 10;
    ctx.beginPath();
    ctx.strokeStyle = `rgb(${base | 0},${base | 0},${base | 0})`;
    ctx.lineWidth = 3;
    for (let x = 0; x <= 512; x += 16) {
      const wave = Math.sin((x / 512) * Math.PI * 4 + y * 0.08) * 2.2;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  // Subtle creamy micro-grain
  const rand = mulberry32(101);
  for (let i = 0; i < 3200; i++) {
    const x = rand() * 512;
    const y = rand() * 256;
    const v = 110 + rand() * 36;
    ctx.fillStyle = `rgba(${v | 0},${v | 0},${v | 0},0.18)`;
    ctx.fillRect(x, y, 2, 1.5);
  }

  return configureTexture(new THREE.CanvasTexture(canvas), false, maxAniso, 2, 1);
}

/** Smooth satin micro-grain bump for fondant */
export function createFondantBump(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(202);
  for (let i = 0; i < 4500; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const v = 120 + rand() * 16;
    ctx.fillStyle = `rgba(${v | 0},${v | 0},${v | 0},0.22)`;
    ctx.fillRect(x, y, 2, 2);
  }
  return configureTexture(new THREE.CanvasTexture(canvas), false, maxAniso, 2, 2);
}

/** Semi-naked frosting side map blending frosting base with exposed sponge bands */
export function createSemiNakedAlbedo(
  frostingHex: string,
  spongeHex: string,
  maxAniso: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = frostingHex;
  ctx.fillRect(0, 0, 512, 256);

  const rand = mulberry32(303);
  const bands = [
    { y: 58, h: 44 },
    { y: 158, h: 46 },
  ];

  for (const band of bands) {
    ctx.save();
    for (let x = 0; x < 512; x += 2) {
      const topJitter = Math.sin(x * 0.045) * 4 + (rand() - 0.5) * 5;
      const botJitter = Math.cos(x * 0.038) * 4 + (rand() - 0.5) * 5;
      const alpha = 0.58 + Math.sin(x * 0.025 + band.y) * 0.16 + rand() * 0.14;
      ctx.fillStyle = spongeHex;
      ctx.globalAlpha = Math.max(0.25, Math.min(0.88, alpha));
      ctx.fillRect(x, band.y + topJitter, 3, band.h + botJitter);
    }
    ctx.restore();
  }

  // Crumb flecks
  ctx.fillStyle = spongeHex;
  for (let i = 0; i < 900; i++) {
    ctx.globalAlpha = 0.25 + rand() * 0.4;
    ctx.fillRect(rand() * 512, rand() * 256, 1.5 + rand() * 1.5, 1.2 + rand() * 1.2);
  }
  ctx.globalAlpha = 1;

  // Horizontal thin frosting scrapes
  ctx.fillStyle = frostingHex;
  for (let i = 0; i < 180; i++) {
    ctx.globalAlpha = 0.12 + rand() * 0.18;
    ctx.fillRect(rand() * 512, rand() * 256, 20 + rand() * 55, 1.5 + rand() * 2);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAniso));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(1.5, 1);
  tex.needsUpdate = true;
  return tex;
}

/** White Carrara marble texture for cake stand */
export function createMarbleTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#F2F2F4';
  ctx.fillRect(0, 0, 512, 512);

  const rand = mulberry32(404);
  // Soft clouds
  for (let i = 0; i < 40; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const rad = 40 + rand() * 110;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, rad);
    grad.addColorStop(0, 'rgba(185, 188, 198, 0.14)');
    grad.addColorStop(1, 'rgba(242, 242, 244, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }

  // Delicate gray veins
  for (let v = 0; v < 14; v++) {
    ctx.beginPath();
    let x = rand() * 512;
    let y = rand() * 512;
    ctx.moveTo(x, y);
    const angle = rand() * Math.PI * 2;
    for (let s = 0; s < 35; s++) {
      x += Math.cos(angle + Math.sin(s * 0.4 + v) * 0.9) * 16;
      y += Math.sin(angle + Math.cos(s * 0.35 + v) * 0.9) * 16;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(130, 134, 146, ${0.14 + rand() * 0.18})`;
    ctx.lineWidth = 0.8 + rand() * 1.8;
    ctx.stroke();
  }

  return configureTexture(new THREE.CanvasTexture(canvas), true, maxAniso, 1, 1);
}

/** Walnut wood grain texture for cake stand */
export function createWalnutTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#5E3D27';
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(505);
  for (let y = 0; y < 512; y += 2) {
    const shade = Math.sin(y * 0.09) * 14 + Math.sin(y * 0.27) * 6 + (rand() - 0.5) * 6;
    const r = Math.min(255, Math.max(0, 94 + shade));
    const g = Math.min(255, Math.max(0, 61 + shade * 0.7));
    const b = Math.min(255, Math.max(0, 39 + shade * 0.5));
    ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
    ctx.fillRect(0, y, 512, 2.5);
  }
  return configureTexture(new THREE.CanvasTexture(canvas), true, maxAniso, 1, 1);
}

/** Strawberry seed-speckled texture */
export function createStrawberryTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#B5172E');
  grad.addColorStop(0.7, '#D4223B');
  grad.addColorStop(1, '#E0535E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = '#F3D089';
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 10; col++) {
      const x = (col + (row % 2) * 0.5) * 12.8;
      const y = row * 12.8 + 6;
      ctx.beginPath();
      ctx.ellipse(x, y, 1.4, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return configureTexture(new THREE.CanvasTexture(canvas), true, maxAniso, 1, 1);
}

/** Diagonal striped birthday candle texture */
export function createCandleTexture(accentHex: string, maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#FAF6F0';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 14;
  for (let i = -128; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();
  }
  return configureTexture(new THREE.CanvasTexture(canvas), true, maxAniso, 1, 2);
}

/** Soft radial contact shadow beneath pedestal */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
  grad.addColorStop(0, 'rgba(20, 18, 26, 0.34)');
  grad.addColorStop(0.45, 'rgba(20, 18, 26, 0.14)');
  grad.addColorStop(1, 'rgba(20, 18, 26, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** High-DPI Arabic/English inscription texture for chocolate/fondant plaque */
export function createPlaqueTexture(
  text: string,
  bgHex: string,
  textHex: string,
  maxAniso: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 384);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 1024, 384);

  // Subtle inner hairline frame
  ctx.strokeStyle = textHex;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(26, 26, 972, 332, 34);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const trimmed = text.trim() || 'دار غاناش';
  ctx.fillStyle = textHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = /[\u0600-\u06FF]/.test(trimmed) ? 'rtl' : 'ltr';

  let fontSize = 104;
  if (trimmed.length > 14) fontSize = 84;
  if (trimmed.length > 20) fontSize = 68;
  ctx.font = `700 ${fontSize}px "Amiri", "IBM Plex Sans Arabic", Georgia, serif`;
  ctx.fillText(trimmed, 512, 198, 900);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAniso));
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}
