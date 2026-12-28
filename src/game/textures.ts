import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTextureSet {
  wood: THREE.CanvasTexture;
  stone: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  sand: THREE.CanvasTexture;
  ice: THREE.CanvasTexture;
  temple: THREE.CanvasTexture;
  obsidian: THREE.CanvasTexture;
  marble: THREE.CanvasTexture;
  target: THREE.CanvasTexture;
  lava: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function createWoodTexture(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#7e5432';
  ctx.fillRect(0, 0, 256, 256);

  const plankH = 32;
  for (let y = 0; y < 256; y += plankH) {
    const shade = (Math.sin(y * 1.7) * 14) | 0;
    ctx.fillStyle = `rgb(${128 + shade}, ${85 + shade * 0.7}, ${49 + shade * 0.5})`;
    ctx.fillRect(0, y, 256, plankH - 2);

    // Grain streaks
    ctx.strokeStyle = 'rgba(42, 24, 10, 0.22)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const gy = y + 4 + i * 4.5;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(80, gy + Math.sin(i + y) * 3, 180, gy - Math.cos(i) * 3, 256, gy);
      ctx.stroke();
    }

    // Plank gap
    ctx.fillStyle = 'rgba(30, 16, 8, 0.65)';
    ctx.fillRect(0, y + plankH - 2, 256, 2);

    // Vertical seam
    const seamX = ((y * 5 + 64) % 200) + 28;
    ctx.fillRect(seamX, y, 2, plankH);

    // Iron nails
    ctx.fillStyle = '#2d2926';
    ctx.fillRect(seamX - 6, y + 6, 3, 3);
    ctx.fillRect(seamX - 6, y + plankH - 10, 3, 3);
    ctx.fillRect(seamX + 5, y + 6, 3, 3);
    ctx.fillRect(seamX + 5, y + plankH - 10, 3, 3);
  }
  return finalizeTexture(c, aniso, 2, 1, true);
}

function createStoneTexture(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#4c4b4e';
  ctx.fillRect(0, 0, 256, 256);

  const rowH = 32;
  for (let row = 0; row < 8; row++) {
    const y = row * rowH;
    const offset = row % 2 === 0 ? 0 : 32;
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + offset;
      const tone = 104 + ((Math.sin(row * 13 + col * 7) * 18) | 0);
      ctx.fillStyle = `rgb(${tone}, ${tone - 2}, ${tone - 6})`;
      ctx.fillRect(x + 2, y + 2, 60, rowH - 4);

      // Highlight bevel
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.fillRect(x + 2, y + 2, 60, 3);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x + 2, y + rowH - 5, 60, 3);
    }
  }
  // Subtle speckles
  for (let i = 0; i < 650; i++) {
    const sx = (i * 73) % 256;
    const sy = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)';
    ctx.fillRect(sx, sy, 2, 2);
  }
  return finalizeTexture(c, aniso, 2, 1, true);
}

function createGrassTexture(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#497336';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * 256;
    const py = Math.abs(y) * 256;
    ctx.fillStyle = i % 3 === 0 ? '#5f8f42' : i % 3 === 1 ? '#3a6029' : '#739f49';
    ctx.fillRect(px, py, 3, 7);
  }
  return finalizeTexture(c, aniso, 2, 2, true);
}

function createSandTexture(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#cfa76e';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    ctx.strokeStyle = y % 16 === 0 ? 'rgba(255, 232, 185, 0.25)' : 'rgba(130, 88, 42, 0.16)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(64, y + 6, 192, y - 6, 256, y);
    ctx.stroke();
  }
  for (let i = 0; i < 500; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,245,210,0.16)' : 'rgba(120,76,30,0.14)';
    ctx.fillRect(x, y, 2, 2);
  }
  return finalizeTexture(c, aniso, 2, 2, true);
}

function createIceTexture(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#c8e4f4');
  grad.addColorStop(0.5, '#9ec9e6');
  grad.addColorStop(1, '#dceef9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    const x = (i * 41) % 256;
    const y = (i * 67) % 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 36, y + (i % 2 === 0 ? 18 : -16));
    ctx.lineTo(x + 62, y + 8);
    ctx.stroke();
  }
  return finalizeTexture(c, aniso, 2, 1, true);
}

function createTempleTexture(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#a8926d';
  ctx.fillRect(0, 0, 256, 256);

  // Carved blocks
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      const x = col * 64;
      const y = r * 64;
      ctx.fillStyle = (r + col) % 2 === 0 ? '#b7a07a' : '#a08a65';
      ctx.fillRect(x + 2, y + 2, 60, 60);
      ctx.strokeStyle = '#735f3e';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 8, y + 8, 48, 48);
    }
  }
  // Golden trim stripe
  ctx.fillStyle = '#d4a64a';
  ctx.fillRect(0, 122, 256, 12);
  ctx.fillStyle = '#6f592d';
  for (let x = 0; x < 256; x += 24) {
    ctx.fillRect(x, 125, 10, 6);
  }
  return finalizeTexture(c, aniso, 2, 1, true);
}

function createObsidianTexture(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#232024';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) {
    const x = (i * 89) % 256;
    const y = (i * 47) % 256;
    ctx.fillStyle = i % 5 === 0 ? '#3a3338' : '#19161a';
    ctx.fillRect(x, y, 8, 5);
  }
  // Glowing lava veins
  ctx.strokeStyle = 'rgba(255, 92, 24, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * 32 + 10);
    ctx.lineTo(80, i * 32 + 22);
    ctx.lineTo(170, i * 32 + 6);
    ctx.lineTo(256, i * 32 + 16);
    ctx.stroke();
  }
  return finalizeTexture(c, aniso, 2, 1, true);
}

function createMarbleTexture(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e5e0d5';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(130, 124, 112, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * 18);
    ctx.bezierCurveTo(85, i * 18 + 14, 175, i * 18 - 10, 256, i * 18 + 6);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(212, 172, 92, 0.5)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 248);
  return finalizeTexture(c, aniso, 2, 1, true);
}

function createLavaTexture(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#c22909';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 42; i++) {
    const x = (i * 61) % 256;
    const y = (i * 97) % 256;
    const r = 18 + (i % 24);
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, '#ffea5c');
    g.addColorStop(0.45, '#ff7714');
    g.addColorStop(1, 'rgba(194,41,9,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(c, aniso, 6, 6, true);
}

function createTargetTexture(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#dfd1b1';
  ctx.fillRect(0, 0, 256, 256);
  const cx = 128;
  const cy = 128;
  const rings: [number, string][] = [
    [122, '#3d3328'],
    [116, '#efe6d0'],
    [94, '#242322'],
    [72, '#2d6ea3'],
    [50, '#c83428'],
    [26, '#e8b931'],
  ];
  for (const [r, color] of rings) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = aniso;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0, 'rgba(0,0,0,0.55)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.2)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const wood = createWoodTexture(maxAnisotropy);
  const stone = createStoneTexture(maxAnisotropy);
  const grass = createGrassTexture(maxAnisotropy);
  const sand = createSandTexture(maxAnisotropy);
  const ice = createIceTexture(maxAnisotropy);
  const temple = createTempleTexture(maxAnisotropy);
  const obsidian = createObsidianTexture(maxAnisotropy);
  const marble = createMarbleTexture(maxAnisotropy);
  const target = createTargetTexture(maxAnisotropy);
  const lava = createLavaTexture(maxAnisotropy);
  const contactShadow = createContactShadowTexture();

  const all = [wood, stone, grass, sand, ice, temple, obsidian, marble, target, lava, contactShadow];
  return {
    wood,
    stone,
    grass,
    sand,
    ice,
    temple,
    obsidian,
    marble,
    target,
    lava,
    contactShadow,
    dispose: () => all.forEach((t) => t.dispose()),
  };
}
