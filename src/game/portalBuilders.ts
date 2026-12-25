import * as THREE from 'three';
import type { GladeTextures } from './textures';
import type { PortalPlacement, WorldDefinition } from './types';
import type { FlagRig } from './gladeMeshes';
import {
  CITADEL_BRIDGE_CENTER_Z,
  CITADEL_BRIDGE_HALF_LEN,
  CITADEL_BRIDGE_HALF_WIDTH,
  RAMPART_BRIDGE_CENTER_Z,
  RAMPART_BRIDGE_HALF_LEN,
  RAMPART_BRIDGE_HALF_WIDTH,
  citadelBridgeDeckY,
  rampartBridgeDeckY,
} from './worldLayout';

export interface PortalRig {
  slot: number;
  targetWorldId: WorldDefinition['id'];
  root: THREE.Group;
  x: number;
  z: number;
  swirlMesh: THREE.Mesh;
  swirlMat: THREE.MeshBasicMaterial;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  haloMat: THREE.SpriteMaterial;
  runeShards: THREE.Mesh[];
  medallionMat: THREE.MeshBasicMaterial;
  hitMesh: THREE.Mesh;
  glowLight: THREE.PointLight;
  isCurrent: boolean;
  phase: number;
}

/**
 * Generates a crisp floating 3D portal banner texture showing the slot number,
 * destination world title, and time/weather subtitle without edge clipping.
 */
function createPortalLabelTexture(world: WorldDefinition, isCurrent: boolean): THREE.CanvasTexture {
  const w = 512;
  const h = 148;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const pad = 12;
  const r = 42;
  ctx.beginPath();
  ctx.roundRect(pad, 20, w - pad * 2, h - 36, r);
  ctx.fillStyle = isCurrent ? 'rgba(22, 24, 34, 0.92)' : 'rgba(18, 20, 28, 0.88)';
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = isCurrent ? '#f4cf7c' : world.accentColor;
  ctx.stroke();

  // Inner delicate accent highlight line
  ctx.beginPath();
  ctx.roundRect(pad + 6, 26, w - (pad + 6) * 2, h - 48, r - 4);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.stroke();

  // Slot badge circle
  ctx.beginPath();
  ctx.arc(74, 76, 30, 0, Math.PI * 2);
  ctx.fillStyle = isCurrent ? '#f4cf7c' : world.accentColor;
  ctx.fill();
  ctx.font = '700 32px "DM Sans", sans-serif';
  ctx.fillStyle = '#181a22';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(world.slot), 74, 77);

  // World destination name
  ctx.textAlign = 'left';
  ctx.font = '600 35px "Fraunces", Georgia, serif';
  ctx.fillStyle = '#faf5ea';
  ctx.fillText(world.name, 120, 64);

  // Concise atmosphere subtitle
  ctx.font = '600 20px "DM Sans", sans-serif';
  ctx.fillStyle = isCurrent ? '#f4cf7c' : world.portalGlowColor;
  const sub = isCurrent
    ? `CURRENT · ${world.timeLabel.toUpperCase()}`
    : `${world.timeLabel.toUpperCase()} · ${world.weatherLabel.toUpperCase()}`;
  ctx.fillText(sub, 120, 100);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Stylized procedural fallback thumbnail used before/if an uploaded image fails to load.
 */
function createFallbackPortalPreview(world: WorldDefinition): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, world.lighting.skyTop);
  grad.addColorStop(0.65, world.lighting.skyHorizon);
  grad.addColorStop(1, world.grassA);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = world.grassA;
  ctx.beginPath();
  ctx.arc(128, 250, 145, Math.PI, 0);
  ctx.fill();

  ctx.fillStyle = '#f2e8d5';
  ctx.fillRect(102, 118, 52, 66);
  ctx.fillStyle = world.accentColor;
  ctx.beginPath();
  ctx.moveTo(92, 120);
  ctx.lineTo(128, 66);
  ctx.lineTo(164, 120);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft swirling vortex texture inside each mystical portal arch.
 */
function createPortalSwirlTexture(innerHex: string, outerHex: string): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.28, innerHex);
  grad.addColorStop(0.68, outerHex);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  ctx.save();
  ctx.translate(128, 128);
  for (let arm = 0; arm < 5; arm++) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(20, 0, 62, 0.15, 1.9);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft radial depth halo behind each ornate portal ring.
 */
function createDepthHaloTexture(colorHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 126);
  grad.addColorStop(0, colorHex);
  grad.addColorStop(0.45, colorHex + '55');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Subtle carved emissive rune strip mapped onto the inner archway collar.
 */
function createRuneRingTexture(glowHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3b3d4a';
  ctx.fillRect(0, 0, 512, 64);

  ctx.strokeStyle = glowHex;
  ctx.lineWidth = 3.5;
  for (let i = 0; i < 16; i++) {
    const cx = i * 32 + 16;
    ctx.beginPath();
    if (i % 3 === 0) {
      ctx.moveTo(cx, 14);
      ctx.lineTo(cx, 50);
      ctx.moveTo(cx - 8, 26);
      ctx.lineTo(cx, 18);
      ctx.lineTo(cx + 8, 26);
    } else if (i % 3 === 1) {
      ctx.moveTo(cx, 16);
      ctx.lineTo(cx + 8, 32);
      ctx.lineTo(cx, 48);
      ctx.lineTo(cx - 8, 32);
      ctx.closePath();
    } else {
      ctx.moveTo(cx - 7, 16);
      ctx.lineTo(cx + 7, 48);
      ctx.moveTo(cx + 7, 16);
      ctx.lineTo(cx - 7, 48);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildPortalArchRig(
  textures: GladeTextures,
  portal: PortalPlacement,
  world: WorldDefinition,
  isCurrent: boolean,
  loader: THREE.TextureLoader,
  disposables: Array<{ dispose(): void }>,
): PortalRig {
  const root = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xf4eee2,
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.07,
    roughness: 0.88,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x767a84,
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.06,
    roughness: 0.78,
  });
  const runeTex = createRuneRingTexture(world.portalGlowColor);
  const runeMat = new THREE.MeshStandardMaterial({
    map: runeTex,
    emissiveMap: runeTex,
    emissive: new THREE.Color(world.portalGlowColor),
    emissiveIntensity: isCurrent ? 0.5 : 1.05,
    roughness: 0.4,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: isCurrent ? 0xf2cf7e : new THREE.Color(world.accentColor),
    emissive: new THREE.Color(isCurrent ? '#e6be6c' : world.portalGlowColor),
    emissiveIntensity: isCurrent ? 0.42 : 0.78,
    roughness: 0.28,
    metalness: 0.55,
  });
  disposables.push(stoneMat, darkStoneMat, runeTex, runeMat, trimMat);

  // 1. Two-tier beveled octagonal stone dais
  const daisBottom = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.58, 0.22, 8), darkStoneMat);
  daisBottom.position.y = 0.06;
  daisBottom.rotation.y = Math.PI / 8;
  daisBottom.receiveShadow = true;
  root.add(daisBottom);

  const daisTop = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 2.08, 0.16, 12), stoneMat);
  daisTop.position.y = 0.21;
  daisTop.receiveShadow = true;
  root.add(daisTop);

  // Glowing inner trigger ring (strictly matches PORTAL_TRIGGER_RADIUS = 1.15!)
  const ringMat = new THREE.MeshBasicMaterial({
    color: isCurrent ? 0xf2d085 : new THREE.Color(world.portalGlowColor),
    transparent: true,
    opacity: isCurrent ? 0.42 : 0.82,
    side: THREE.DoubleSide,
  });
  const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.18, 32), ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.305;
  root.add(ringMesh);
  disposables.push(ringMesh.geometry, ringMat);

  // 2. Ornate flanking stone bollards with glowing finial orbs
  for (const [bx, bz] of [
    [-1.78, 0.78],
    [1.78, 0.78],
  ]) {
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.68, 8), darkStoneMat);
    bol.position.set(bx, 0.46, bz);
    bol.castShadow = true;
    root.add(bol);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), trimMat);
    orb.position.set(bx, 0.92, bz);
    root.add(orb);
  }

  // 3. Layered beveled stone piers (plinth base + tapered fluted column + molded capital)
  for (const dir of [-1, 1]) {
    const px = dir * 1.38;

    const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.42, 0.86), darkStoneMat);
    pBase.position.set(px, 0.45, 0);
    pBase.castShadow = true;
    pBase.receiveShadow = true;
    root.add(pBase);

    const pShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.33, 2.38, 8), stoneMat);
    pShaft.position.set(px, 1.82, 0);
    pShaft.castShadow = true;
    pShaft.receiveShadow = true;
    root.add(pShaft);

    // Side decorative buttress rib
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.05, 0.62), darkStoneMat);
    rib.position.set(px + dir * 0.24, 1.65, 0);
    root.add(rib);

    const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.78), darkStoneMat);
    pCap.position.set(px, 3.04, 0);
    root.add(pCap);
  }

  // 4. Double concentric beveled stone arch + emissive inner rune band + keystone crest
  const outerArch = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.27, 10, 28, Math.PI), stoneMat);
  outerArch.position.set(0, 3.05, 0);
  outerArch.castShadow = true;
  root.add(outerArch);

  const bevelArch = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.1, 8, 28, Math.PI), darkStoneMat);
  bevelArch.position.set(0, 3.05, 0);
  root.add(bevelArch);

  const innerRuneArch = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.11, 8, 28, Math.PI), runeMat);
  innerRuneArch.position.set(0, 3.02, 0);
  root.add(innerRuneArch);

  const innerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.036, 6, 28, Math.PI), trimMat);
  innerTrim.position.set(0, 3.0, 0.06);
  root.add(innerTrim);

  // Carved keystone pediment crest at top center
  const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.68, 0.72), darkStoneMat);
  keystone.position.set(0, 4.42, 0);
  root.add(keystone);

  // 5. Soft radial depth halo glowing gently behind the vortex disc
  const haloTex = createDepthHaloTexture(world.portalGlowColor);
  const haloMat = new THREE.SpriteMaterial({
    map: haloTex,
    transparent: true,
    opacity: isCurrent ? 0.28 : 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.position.set(0, 2.22, -0.18);
  haloSprite.scale.set(4.1, 4.6, 1);
  root.add(haloSprite);
  disposables.push(haloTex, haloMat);

  // Swirling portal vortex energy disc
  const swirlTex = createPortalSwirlTexture(world.secondaryGlowColor, world.portalGlowColor);
  const swirlMat = new THREE.MeshBasicMaterial({
    map: swirlTex,
    transparent: true,
    opacity: isCurrent ? 0.34 : 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const swirlMesh = new THREE.Mesh(new THREE.CircleGeometry(1.1, 28), swirlMat);
  swirlMesh.position.set(0, 2.15, 0);
  swirlMesh.scale.set(0.96, 1.38, 1);
  root.add(swirlMesh);
  disposables.push(swirlTex, swirlMat, swirlMesh.geometry);

  // 6. Floating orbiting rune crystal shards around archway crown
  const runeShards: THREE.Mesh[] = [];
  const shardGeo = new THREE.OctahedronGeometry(0.11, 0);
  disposables.push(shardGeo);
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(shardGeo, trimMat);
    s.position.set(Math.cos((i / 4) * Math.PI * 2) * 1.9, 3.2, 0.22);
    root.add(s);
    runeShards.push(s);
  }

  // 7. Real uploaded image preview medallion tucked crisply inside ornate keystone bezel
  const fallbackTex = createFallbackPortalPreview(world);
  const medallionMat = new THREE.MeshBasicMaterial({
    map: fallbackTex,
    side: THREE.DoubleSide,
  });
  disposables.push(fallbackTex, medallionMat);

  loader.load(
    world.imageUrl,
    (loaded) => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      medallionMat.map = loaded;
      medallionMat.needsUpdate = true;
      disposables.push(loaded);
    },
    undefined,
    () => {
      // Keeps stylized procedural fallback preview if image fails
    },
  );

  const medFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 24), trimMat);
  medFrame.rotation.x = Math.PI / 2;
  medFrame.position.set(0, 4.46, 0.08);
  root.add(medFrame);

  const medFaceGeo = new THREE.CircleGeometry(0.55, 24);
  const medFront = new THREE.Mesh(medFaceGeo, medallionMat);
  medFront.position.set(0, 4.46, 0.15);
  root.add(medFront);
  const medBack = new THREE.Mesh(medFaceGeo, medallionMat);
  medBack.position.set(0, 4.46, 0.01);
  medBack.rotation.y = Math.PI;
  root.add(medBack);
  disposables.push(medFaceGeo);

  // 8. Clean non-overlapping floating 3D destination label banner (staggered Y per slot pair)
  const labelTex = createPortalLabelTexture(world, isCurrent);
  const labelMat = new THREE.SpriteMaterial({
    map: labelTex,
    transparent: true,
    depthTest: true,
  });
  const labelSprite = new THREE.Sprite(labelMat);
  // Stagger rear/side/front labels cleanly ABOVE the circular preview medallion!
  const labelY =
    portal.slot <= 2 ? 6.05 : portal.slot <= 4 ? 5.88 : 5.72;
  labelSprite.position.set(0, labelY, 0);
  labelSprite.scale.set(2.48, 0.72, 1);
  root.add(labelSprite);
  disposables.push(labelTex, labelMat);

  // Subtle colored glow illuminating dais & nearby foliage
  const glowLight = new THREE.PointLight(
    new THREE.Color(world.portalGlowColor),
    isCurrent ? 0.55 : 1.7,
    7.2,
    2,
  );
  glowLight.position.set(0, 2.3, 0.85);
  root.add(glowLight);

  // Raycast click target covering full portal arch
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.55, 5.0, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.set(0, 2.5, 0);
  root.add(hitMesh);

  root.position.set(portal.x, 0.72, portal.z);
  root.rotation.y = portal.rotY;

  return {
    slot: portal.slot,
    targetWorldId: world.id,
    root,
    x: portal.x,
    z: portal.z,
    swirlMesh,
    swirlMat,
    ringMesh,
    ringMat,
    haloMat,
    runeShards,
    medallionMat,
    hitMesh,
    glowLight,
    isCurrent,
    phase: portal.slot * 1.1,
  };
}

function addSimpleWindow(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  rotY: number,
  w: number,
  h: number,
  textures: GladeTextures,
  windowMats: THREE.MeshStandardMaterial[],
  stoneMat: THREE.Material,
  tint = '#ffbe64',
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const mat = new THREE.MeshStandardMaterial({
    map: textures.windowGlow,
    emissiveMap: textures.windowGlow,
    emissive: new THREE.Color(tint),
    emissiveIntensity: 1.0,
    roughness: 0.25,
  });
  windowMats.push(mat);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  pane.position.z = 0.05;
  g.add(pane);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.08), stoneMat);
  g.add(frame);
  parent.add(g);
}

/**
 * World 2 landmark: Arched Rampart (curved viaduct aligned 1:1 with rampartBridgeDeckY)
 */
export function buildArchedRampart(
  textures: GladeTextures,
  windowMats: THREE.MeshStandardMaterial[],
  flags: FlagRig[],
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.06,
    roughness: 0.9,
  });
  const plasterMat = new THREE.MeshStandardMaterial({
    color: 0xf4ece2,
    map: textures.plasterAlbedo,
    bumpMap: textures.plasterBump,
    bumpScale: 0.04,
    roughness: 0.88,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.terracottaRoofAlbedo,
    bumpMap: textures.slateRoofBump,
    bumpScale: 0.07,
    roughness: 0.8,
  });
  const slateMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.slateRoofAlbedo,
    bumpMap: textures.slateRoofBump,
    bumpScale: 0.07,
    roughness: 0.78,
  });

  // Curved crenellated rampart viaduct spanning north-south over misty brook
  // NOTE: g is positioned at (0, 0, RAMPART_BRIDGE_CENTER_Z) in engine.ts for exact 1:1 math!
  const segs = 12;
  const span = RAMPART_BRIDGE_HALF_LEN * 2;
  const deckW = RAMPART_BRIDGE_HALF_WIDTH * 2 + 0.7;
  for (let i = 0; i < segs; i++) {
    const tm = -1 + ((i + 0.5) * 2) / segs;
    const localZ = tm * RAMPART_BRIDGE_HALF_LEN;
    const worldZ = localZ + RAMPART_BRIDGE_CENTER_Z;
    const topY = rampartBridgeDeckY(worldZ);
    const slabLen = span / segs + 0.14;

    const slab = new THREE.Mesh(new THREE.BoxGeometry(deckW, 0.56, slabLen), stoneMat);
    slab.position.set(0, topY - 0.28, localZ);
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);

    // Continuous side stone parapets matching guardrail collision width
    for (const sx of [-(RAMPART_BRIDGE_HALF_WIDTH + 0.18), RAMPART_BRIDGE_HALF_WIDTH + 0.18]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.58, slabLen * 0.92), stoneMat);
      m.position.set(sx, topY + 0.29, localZ);
      m.castShadow = true;
      g.add(m);
    }
  }

  // Sloped bank entry steps connecting bridge cleanly to north/south paths
  for (const dir of [-1, 1]) {
    for (let s = 0; s < 3; s++) {
      const sz = dir * (RAMPART_BRIDGE_HALF_LEN + 0.36 + s * 0.36);
      const step = new THREE.Mesh(new THREE.BoxGeometry(deckW - 0.2, 0.32, 0.42), stoneMat);
      step.position.set(0, 0.92 - s * 0.08, sz);
      step.receiveShadow = true;
      g.add(step);
    }
  }

  // Deep stone abutment piers anchoring bridge beneath water
  for (const sz of [-2.8, 2.8]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(deckW + 0.2, 2.2, 1.35), stoneMat);
    pier.position.set(0, -0.1, sz);
    g.add(pier);
  }

  // Round cream plaster turret flanking west bank
  const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.88, 4.6, 16), plasterMat);
  turret.position.set(-3.45, 2.3, -2.0);
  turret.castShadow = true;
  g.add(turret);
  const tRoof = new THREE.Mesh(new THREE.ConeGeometry(2.22, 3.6, 16), roofMat);
  tRoof.position.set(-3.45, 6.2, -2.0);
  tRoof.castShadow = true;
  g.add(tRoof);
  addSimpleWindow(g, -3.45, 3.1, -0.25, 0, 0.55, 1.0, textures, windowMats, stoneMat);
  addSimpleWindow(g, -1.85, 2.5, -1.2, Math.PI / 3, 0.48, 0.85, textures, windowMats, stoneMat);

  // Twin slender castle watchtower flanking east bank
  const east = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.62, 5.2, 16), plasterMat);
  east.position.set(3.45, 2.6, -2.4);
  east.castShadow = true;
  g.add(east);
  const eRoof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 4.1, 16), slateMat);
  eRoof.position.set(3.45, 7.1, -2.4);
  eRoof.castShadow = true;
  g.add(eRoof);
  addSimpleWindow(g, 3.45, 3.5, -0.88, 0, 0.52, 0.96, textures, windowMats, stoneMat);

  // Banner pole on east tower
  const flagGeo = new THREE.PlaneGeometry(1.2, 0.36, 5, 1);
  const fPos = flagGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fPos.count; i++) {
    const px = fPos.getX(i);
    const t = (px + 0.6) / 1.2;
    fPos.setX(i, px + 0.6);
    fPos.setY(i, fPos.getY(i) * (1 - t * 0.72));
  }
  const flag = new THREE.Mesh(
    flagGeo,
    new THREE.MeshStandardMaterial({ color: 0x8b678a, side: THREE.DoubleSide, roughness: 0.85 }),
  );
  flag.position.set(3.45, 9.6, -2.4);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.3, 6), stoneMat);
  pole.position.set(3.45, 9.3, -2.4);
  g.add(pole, flag);
  flags.push({ mesh: flag, basePositions: new Float32Array(fPos.array), phase: 0.8 });

  return g;
}

/**
 * World 3 landmark: Amber Citadel (twin autumn fortress keeps + arched footbridge aligned 1:1 with citadelBridgeDeckY)
 */
export function buildAmberCitadel(
  textures: GladeTextures,
  windowMats: THREE.MeshStandardMaterial[],
  flags: FlagRig[],
  chimneyAnchors: THREE.Vector3[],
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xe8d9c0,
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.06,
    roughness: 0.9,
  });
  const warmWallMat = new THREE.MeshStandardMaterial({
    color: 0xecd0a8,
    map: textures.plasterAlbedo,
    bumpMap: textures.plasterBump,
    bumpScale: 0.04,
    roughness: 0.88,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xb08b6f,
    map: textures.slateRoofAlbedo,
    bumpMap: textures.slateRoofBump,
    bumpScale: 0.07,
    roughness: 0.76,
  });

  const buildKeepTower = (ox: number, oz: number, h: number) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 4.0), stoneMat);
    base.position.set(ox, 1.1, oz);
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.78, h, 14), warmWallMat);
    cyl.position.set(ox, 2.0 + h / 2, oz);
    cyl.castShadow = true;
    g.add(cyl);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.1, 3.6, 14), roofMat);
    spire.position.set(ox, 2.0 + h + 1.7, oz);
    spire.castShadow = true;
    g.add(spire);

    addSimpleWindow(g, ox, 3.8, oz + 1.68, 0, 0.56, 1.0, textures, windowMats, stoneMat, '#ffc46e');
    addSimpleWindow(g, ox, 5.4, oz + 1.62, 0, 0.48, 0.82, textures, windowMats, stoneMat, '#ffc46e');
  };

  buildKeepTower(-4.5, -2.5, 4.8);
  buildKeepTower(4.5, -2.5, 4.2);

  // Elevated skybridge linking twin autumn keeps across the gorge
  const skyBridge = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.72, 1.85), stoneMat);
  skyBridge.position.set(0, 4.6, -2.5);
  skyBridge.castShadow = true;
  g.add(skyBridge);
  for (let x = -2.8; x <= 2.8; x += 0.92) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.25), stoneMat);
    m.position.set(x, 5.18, -1.7);
    g.add(m);
  }

  // Exact arched southern footbridge aligned 1:1 with citadelBridgeDeckY!
  // Note: g is positioned at (0, 0, -0.5) so localZ = CITADEL_BRIDGE_CENTER_Z + 0.5 = 4.8
  const bridgeLocalZ = CITADEL_BRIDGE_CENTER_Z + 0.5;
  const segs = 12;
  const span = CITADEL_BRIDGE_HALF_LEN * 2;
  const deckDepth = CITADEL_BRIDGE_HALF_WIDTH * 2 + 0.65;
  for (let i = 0; i < segs; i++) {
    const tm = -1 + ((i + 0.5) * 2) / segs;
    const x = tm * CITADEL_BRIDGE_HALF_LEN;
    const topY = citadelBridgeDeckY(x);
    const slabW = span / segs + 0.14;

    const slab = new THREE.Mesh(new THREE.BoxGeometry(slabW, 0.52, deckDepth), stoneMat);
    slab.position.set(x, topY - 0.26, bridgeLocalZ);
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);

    for (const sz of [-(CITADEL_BRIDGE_HALF_WIDTH + 0.18), CITADEL_BRIDGE_HALF_WIDTH + 0.18]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(slabW * 0.92, 0.52, 0.3), stoneMat);
      rail.position.set(x, topY + 0.26, bridgeLocalZ + sz);
      rail.castShadow = true;
      g.add(rail);
    }
  }

  // Approach steps connecting east/west deck ends seamlessly down to ground banks
  for (const dir of [-1, 1]) {
    for (let s = 0; s < 3; s++) {
      const sx = dir * (CITADEL_BRIDGE_HALF_LEN + 0.35 + s * 0.35);
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, deckDepth - 0.2), stoneMat);
      step.position.set(sx, 0.88 - s * 0.08, bridgeLocalZ);
      step.receiveShadow = true;
      g.add(step);
    }
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.2, deckDepth + 0.2), stoneMat);
    pier.position.set(dir * 2.95, -0.1, bridgeLocalZ);
    g.add(pier);
  }

  chimneyAnchors.push(new THREE.Vector3(-4.5, 10.6, -2.5));

  const flagGeo = new THREE.PlaneGeometry(1.3, 0.4, 5, 1);
  const fPos = flagGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fPos.count; i++) {
    const px = fPos.getX(i);
    const t = (px + 0.65) / 1.3;
    fPos.setX(i, px + 0.65);
    fPos.setY(i, fPos.getY(i) * (1 - t * 0.76));
  }
  const flag = new THREE.Mesh(
    flagGeo,
    new THREE.MeshStandardMaterial({ color: 0xc26e45, side: THREE.DoubleSide, roughness: 0.86 }),
  );
  flag.position.set(-4.5, 10.8, -2.5);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.5, 6), stoneMat);
  pole.position.set(-4.5, 10.4, -2.5);
  g.add(pole, flag);
  flags.push({ mesh: flag, basePositions: new Float32Array(fPos.array), phase: 0.3 });

  return g;
}

/**
 * World 6 landmark: Starlight Hamlet (twin conical twilight spires + glowing amber/lavender leaded tavern)
 */
export function buildStarlightHamlet(
  textures: GladeTextures,
  windowMats: THREE.MeshStandardMaterial[],
  chimneyAnchors: THREE.Vector3[],
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x9fa8ba,
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.06,
    roughness: 0.88,
  });
  const plasterMat = new THREE.MeshStandardMaterial({
    color: 0xd0d4e2,
    map: textures.plasterAlbedo,
    bumpMap: textures.plasterBump,
    bumpScale: 0.04,
    roughness: 0.86,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x523c34,
    bumpMap: textures.woodBump,
    bumpScale: 0.04,
    roughness: 0.84,
  });
  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x536687,
    map: textures.slateRoofAlbedo,
    bumpMap: textures.slateRoofBump,
    bumpScale: 0.07,
    roughness: 0.72,
  });

  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.68, 3.8, 14), plasterMat);
  t1.position.set(-3.2, 1.9, -2.4);
  t1.castShadow = true;
  g.add(t1);
  const r1 = new THREE.Mesh(new THREE.ConeGeometry(2.05, 4.2, 14), slateMat);
  r1.position.set(-3.2, 5.8, -2.4);
  r1.castShadow = true;
  g.add(r1);

  const t2 = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.35, 5.4, 14), plasterMat);
  t2.position.set(-1.1, 2.7, -3.2);
  t2.castShadow = true;
  g.add(t2);
  const r2 = new THREE.Mesh(new THREE.ConeGeometry(1.65, 4.8, 14), slateMat);
  r2.position.set(-1.1, 7.6, -3.2);
  r2.castShadow = true;
  g.add(r2);

  addSimpleWindow(g, -3.2, 2.4, -0.82, 0, 0.56, 0.95, textures, windowMats, stoneMat, '#ffd078');
  addSimpleWindow(g, -1.1, 3.8, -1.94, 0, 0.48, 0.85, textures, windowMats, stoneMat, '#d5a8ff');
  addSimpleWindow(g, -1.1, 6.2, -2.45, 0, 0.36, 0.62, textures, windowMats, stoneMat, '#ffd078');

  const tavern = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.9, 3.6), plasterMat);
  tavern.position.set(3.2, 1.45, -2.4);
  tavern.castShadow = true;
  g.add(tavern);
  const tRoof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 2.8, 4), slateMat);
  tRoof.rotation.y = Math.PI / 4;
  tRoof.position.set(3.2, 4.2, -2.4);
  tRoof.castShadow = true;
  g.add(tRoof);

  for (const bx of [1.2, 3.2, 5.2]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.9, 0.14), woodMat);
    beam.position.set(bx, 1.45, -0.58);
    g.add(beam);
  }
  addSimpleWindow(g, 2.2, 1.9, -0.56, 0, 0.72, 0.85, textures, windowMats, stoneMat, '#c99eff');
  addSimpleWindow(g, 4.2, 1.9, -0.56, 0, 0.72, 0.85, textures, windowMats, stoneMat, '#ffca6b');

  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.1, 0.62), stoneMat);
  chim.position.set(1.9, 4.1, -3.2);
  g.add(chim);
  chimneyAnchors.push(new THREE.Vector3(1.9, 5.2, -3.2));

  const lampLight = new THREE.PointLight(0xffb85c, 2.4, 12, 2);
  lampLight.position.set(0.4, 2.4, 0.6);
  g.add(lampLight);

  return g;
}
