import * as THREE from 'three';

export interface GladeTextures {
  plasterAlbedo: THREE.CanvasTexture;
  plasterBump: THREE.CanvasTexture;
  stoneAlbedo: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  slateRoofAlbedo: THREE.CanvasTexture;
  slateRoofBump: THREE.CanvasTexture;
  terracottaRoofAlbedo: THREE.CanvasTexture;
  grassAlbedo: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  windowGlow: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dustSprite: THREE.CanvasTexture;
  heartSprite: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return [canvas, canvas.getContext('2d')!];
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createGladeTextures(maxAnisotropy: number): GladeTextures {
  const all: THREE.Texture[] = [];
  const aniso = Math.min(8, maxAnisotropy);

  const register = (canvas: HTMLCanvasElement, isColor: boolean, repeat = 1): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = aniso;
    all.push(tex);
    return tex;
  };

  // 1. Warm mottled storybook lime plaster
  const [pC, pCtx] = makeCanvas(256);
  const [pbC, pbCtx] = makeCanvas(256);
  pCtx.fillStyle = '#e7dac2';
  pCtx.fillRect(0, 0, 256, 256);
  pbCtx.fillStyle = '#808080';
  pbCtx.fillRect(0, 0, 256, 256);
  const rP = seededRand(101);
  for (let i = 0; i < 900; i++) {
    const x = rP() * 256;
    const y = rP() * 256;
    const r = 4 + rP() * 18;
    const warm = rP() > 0.5 ? 'rgba(206, 186, 154, 0.16)' : 'rgba(248, 240, 224, 0.18)';
    pCtx.fillStyle = warm;
    pCtx.beginPath();
    pCtx.arc(x, y, r, 0, Math.PI * 2);
    pCtx.fill();

    const bv = 110 + Math.floor(rP() * 38);
    pbCtx.fillStyle = `rgba(${bv},${bv},${bv},0.22)`;
    pbCtx.beginPath();
    pbCtx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    pbCtx.fill();
  }
  const plasterAlbedo = register(pC, true, 1.5);
  const plasterBump = register(pbC, false, 1.5);

  // 2. Ashlar storybook castle stone masonry (albedo + bump)
  const [sC, sCtx] = makeCanvas(256);
  const [sbC, sbCtx] = makeCanvas(256);
  sCtx.fillStyle = '#8c8172';
  sCtx.fillRect(0, 0, 256, 256);
  sbCtx.fillStyle = '#484848';
  sbCtx.fillRect(0, 0, 256, 256);
  const rS = seededRand(202);
  const rows = 8;
  const rowH = 256 / rows;
  for (let row = 0; row < rows; row++) {
    const offset = row % 2 === 0 ? 0 : 28;
    let x = -offset;
    while (x < 256) {
      const w = 44 + Math.floor(rS() * 26);
      const tone = 165 + Math.floor((rS() - 0.5) * 34);
      const rCol = tone + 12;
      const gCol = tone + 3;
      const bCol = tone - 14;
      sCtx.fillStyle = `rgb(${rCol},${gCol},${bCol})`;
      sCtx.beginPath();
      sCtx.roundRect(x + 2, row * rowH + 2, w - 4, rowH - 4, 4);
      sCtx.fill();

      const bv = 148 + Math.floor((rS() - 0.5) * 44);
      sbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      sbCtx.beginPath();
      sbCtx.roundRect(x + 3, row * rowH + 3, w - 6, rowH - 6, 4);
      sbCtx.fill();
      x += w;
    }
  }
  const stoneAlbedo = register(sC, true, 1.4);
  const stoneBump = register(sbC, false, 1.4);

  // 3. Slate shingle roof texture (blue-gray storybook shingles)
  const [srC, srCtx] = makeCanvas(256);
  const [rbC, rbCtx] = makeCanvas(256);
  srCtx.fillStyle = '#3e4e62';
  srCtx.fillRect(0, 0, 256, 256);
  rbCtx.fillStyle = '#505050';
  rbCtx.fillRect(0, 0, 256, 256);
  const rR = seededRand(303);
  const sRows = 12;
  const sH = 256 / sRows;
  for (let row = 0; row < sRows; row++) {
    const off = row % 2 === 0 ? 0 : 16;
    for (let x = -off; x < 256; x += 28) {
      const shade = Math.floor((rR() - 0.5) * 24);
      srCtx.fillStyle = `rgb(${78 + shade},${98 + shade},${122 + shade})`;
      srCtx.beginPath();
      srCtx.roundRect(x + 1, row * sH + 1, 26, sH - 2, [0, 0, 5, 5]);
      srCtx.fill();

      const bv = 155 + Math.floor((rR() - 0.5) * 40);
      rbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      rbCtx.beginPath();
      rbCtx.roundRect(x + 2, row * sH + 1, 24, sH - 3, [0, 0, 4, 4]);
      rbCtx.fill();
    }
  }
  const slateRoofAlbedo = register(srC, true, 2.2);
  const slateRoofBump = register(rbC, false, 2.2);

  // 4. Warm terracotta/cedar shingle roof
  const [trC, trCtx] = makeCanvas(256);
  trCtx.fillStyle = '#6b3e2e';
  trCtx.fillRect(0, 0, 256, 256);
  const rT = seededRand(404);
  for (let row = 0; row < sRows; row++) {
    const off = row % 2 === 0 ? 0 : 14;
    for (let x = -off; x < 256; x += 26) {
      const sh = Math.floor((rT() - 0.5) * 28);
      trCtx.fillStyle = `rgb(${150 + sh},${90 + Math.floor(sh * 0.7)},${66 + Math.floor(sh * 0.5)})`;
      trCtx.beginPath();
      trCtx.roundRect(x + 1, row * sH + 1, 24, sH - 2, [0, 0, 4, 4]);
      trCtx.fill();
    }
  }
  const terracottaRoofAlbedo = register(trC, true, 2.0);

  // 5. Soft painterly meadow grass modulation
  const [gC, gCtx] = makeCanvas(256);
  const [gbC, gbCtx] = makeCanvas(256);
  gCtx.fillStyle = '#ecebe6';
  gCtx.fillRect(0, 0, 256, 256);
  gbCtx.fillStyle = '#808080';
  gbCtx.fillRect(0, 0, 256, 256);
  const rG = seededRand(505);
  for (let i = 0; i < 1200; i++) {
    const x = rG() * 256;
    const y = rG() * 256;
    const shade = 205 + Math.floor(rG() * 48);
    gCtx.fillStyle = `rgba(${shade},${shade},${shade},0.22)`;
    gCtx.beginPath();
    gCtx.arc(x, y, 2 + rG() * 11, 0, Math.PI * 2);
    gCtx.fill();

    const bv = 92 + Math.floor(rG() * 80);
    gbCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    gbCtx.lineWidth = 1.4;
    gbCtx.beginPath();
    gbCtx.moveTo(x, y);
    gbCtx.lineTo(x + (rG() - 0.5) * 4, y - 4 - rG() * 5);
    gbCtx.stroke();
  }
  const grassAlbedo = register(gC, true, 6.0);
  const grassBump = register(gbC, false, 7.0);

  // 6. Warm wood plank bump map
  const [wC, wCtx] = makeCanvas(256);
  wCtx.fillStyle = '#808080';
  wCtx.fillRect(0, 0, 256, 256);
  const rW = seededRand(606);
  for (let y = 0; y < 256; y += 3) {
    const v = 95 + Math.floor(rW() * 70);
    wCtx.strokeStyle = `rgba(${v},${v},${v},0.48)`;
    wCtx.lineWidth = 1.6;
    wCtx.beginPath();
    wCtx.moveTo(0, y);
    wCtx.lineTo(256, y + (rW() - 0.5) * 2);
    wCtx.stroke();
  }
  const woodBump = register(wC, false, 1.0);

  // 7. Diamond-leaded glowing window pane
  const [winC, winCtx] = makeCanvas(128);
  const wGrad = winCtx.createRadialGradient(64, 68, 8, 64, 64, 72);
  wGrad.addColorStop(0, '#fff7cf');
  wGrad.addColorStop(0.65, '#f6be68');
  wGrad.addColorStop(1, '#c97b3e');
  winCtx.fillStyle = wGrad;
  winCtx.fillRect(0, 0, 128, 128);
  winCtx.strokeStyle = '#382c22';
  winCtx.lineWidth = 5;
  for (let i = -128; i < 256; i += 32) {
    winCtx.beginPath();
    winCtx.moveTo(i, 0);
    winCtx.lineTo(i + 128, 128);
    winCtx.stroke();
    winCtx.beginPath();
    winCtx.moveTo(i + 128, 0);
    winCtx.lineTo(i, 128);
    winCtx.stroke();
  }
  const windowGlow = new THREE.CanvasTexture(winC);
  windowGlow.colorSpace = THREE.SRGBColorSpace;
  windowGlow.anisotropy = aniso;
  all.push(windowGlow);

  // 8. Soft contact shadow disc
  const [csC, csCtx] = makeCanvas(128);
  const cGrad = csCtx.createRadialGradient(64, 64, 10, 64, 64, 60);
  cGrad.addColorStop(0, 'rgba(22, 20, 14, 0.56)');
  cGrad.addColorStop(0.55, 'rgba(22, 20, 14, 0.24)');
  cGrad.addColorStop(1, 'rgba(22, 20, 14, 0)');
  csCtx.fillStyle = cGrad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(csC);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  all.push(contactShadow);

  // 9. Soft dust / firefly mote
  const [dC, dCtx] = makeCanvas(64);
  const dGrad = dCtx.createRadialGradient(32, 32, 2, 32, 32, 28);
  dGrad.addColorStop(0, 'rgba(255, 248, 224, 1)');
  dGrad.addColorStop(0.4, 'rgba(255, 224, 150, 0.7)');
  dGrad.addColorStop(1, 'rgba(255, 204, 110, 0)');
  dCtx.fillStyle = dGrad;
  dCtx.fillRect(0, 0, 64, 64);
  const dustSprite = new THREE.CanvasTexture(dC);
  dustSprite.colorSpace = THREE.SRGBColorSpace;
  all.push(dustSprite);

  // 10. Cute soft coral heart sprite (when petting fluffy sheep!)
  const [hC, hCtx] = makeCanvas(64);
  hCtx.fillStyle = '#e86f60';
  hCtx.beginPath();
  hCtx.moveTo(32, 52);
  hCtx.bezierCurveTo(10, 36, 8, 18, 22, 16);
  hCtx.bezierCurveTo(28, 15, 32, 22, 32, 25);
  hCtx.bezierCurveTo(32, 22, 36, 15, 42, 16);
  hCtx.bezierCurveTo(56, 18, 54, 36, 32, 52);
  hCtx.fill();
  const heartSprite = new THREE.CanvasTexture(hC);
  heartSprite.colorSpace = THREE.SRGBColorSpace;
  all.push(heartSprite);

  return {
    plasterAlbedo,
    plasterBump,
    stoneAlbedo,
    stoneBump,
    slateRoofAlbedo,
    slateRoofBump,
    terracottaRoofAlbedo,
    grassAlbedo,
    grassBump,
    woodBump,
    windowGlow,
    contactShadow,
    dustSprite,
    heartSprite,
    dispose: () => all.forEach((t) => t.dispose()),
  };
}
