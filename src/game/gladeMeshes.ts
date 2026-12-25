import * as THREE from 'three';
import type { GladeTextures } from './textures';

export interface SheepRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  hitMesh: THREE.Mesh;
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  yaw: number;
  waitTimer: number;
  hopVy: number;
  hopY: number;
  phase: number;
}

export interface LanternPropRig {
  root: THREE.Group;
  glassMat: THREE.MeshStandardMaterial;
  light: THREE.PointLight;
  hitMesh: THREE.Mesh;
  lit: boolean;
  x: number;
  z: number;
}

export interface ExplorerRig {
  root: THREE.Group;
  body: THREE.Group;
  scarf: THREE.Mesh;
  leftFoot: THREE.Mesh;
  rightFoot: THREE.Mesh;
  lanternGlow: THREE.PointLight;
  shadow: THREE.Mesh;
}

export interface FlagRig {
  mesh: THREE.Mesh;
  basePositions: Float32Array;
  phase: number;
}

export function createContactShadow(
  textures: GladeTextures,
  radius: number,
  opacity = 0.42,
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 20), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.03;
  return m;
}

function addWindow(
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
  woodMat: THREE.Material,
  arched = true,
  flowerBox = false,
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const paneMat = new THREE.MeshStandardMaterial({
    map: textures.windowGlow,
    emissiveMap: textures.windowGlow,
    emissive: new THREE.Color('#ffbe64'),
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.05,
  });
  windowMats.push(paneMat);

  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paneMat);
  pane.position.z = 0.06;
  g.add(pane);

  // Frame trim
  const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.12, 0.22), stoneMat);
  sill.position.set(0, -h / 2 - 0.04, 0.05);
  g.add(sill);

  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.11, h + 0.12, 0.16), stoneMat);
  sideL.position.set(-w / 2 - 0.04, 0, 0.04);
  g.add(sideL);
  const sideR = sideL.clone();
  sideR.position.x = w / 2 + 0.04;
  g.add(sideR);

  if (arched) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(w / 2 + 0.03, 0.065, 6, 12, Math.PI), stoneMat);
    arch.position.set(0, h / 2 - 0.04, 0.05);
    g.add(arch);
  } else {
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.12, 0.18), woodMat);
    lintel.position.set(0, h / 2 + 0.04, 0.04);
    g.add(lintel);
  }

  if (flowerBox) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.18, 0.26), woodMat);
    box.position.set(0, -h / 2 - 0.14, 0.18);
    g.add(box);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x456e3b, roughness: 0.9 });
    const bloomMat = new THREE.MeshStandardMaterial({ color: 0xd9738c, roughness: 0.78 });
    for (let i = -1; i <= 1; i++) {
      const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), i === 0 ? bloomMat : leafMat);
      tuft.position.set(i * (w * 0.28), -h / 2 - 0.02, 0.22);
      g.add(tuft);
    }
  }

  parent.add(g);
}

function addMerlons(
  parent: THREE.Group,
  radius: number,
  y: number,
  count: number,
  mat: THREE.Material,
  w = 0.56,
  h = 0.48,
  d = 0.42,
): void {
  const geo = new THREE.BoxGeometry(w, h, d);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const m = new THREE.Mesh(geo, mat);
    m.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius);
    m.rotation.y = -a + Math.PI / 2;
    m.castShadow = true;
    parent.add(m);
  }
}

function createPennantFlag(colorHex: number, x: number, y: number, z: number, phase: number): FlagRig {
  const geo = new THREE.PlaneGeometry(1.35, 0.44, 6, 1);
  // Taper right tip into a storybook pennant ribbon
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const t = (px + 0.675) / 1.35; // 0 left .. 1 tip
    pos.setX(i, px + 0.675);
    pos.setY(i, py * (1 - t * 0.78));
  }
  geo.computeVertexNormals();
  const basePositions = new Float32Array(pos.array);

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  return { mesh, basePositions, phase };
}

/**
 * Tiny Glade centerpiece: Bell Tower Keep with stone battlements, timber loft,
 * conical slate shingle turret roof, arched leaded windows, and fluttering pennant.
 */
export function buildBellTowerKeep(
  textures: GladeTextures,
  windowMats: THREE.MeshStandardMaterial[],
  flags: FlagRig[],
  chimneyAnchors: THREE.Vector3[],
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
    color: 0xffffff,
    map: textures.plasterAlbedo,
    bumpMap: textures.plasterBump,
    bumpScale: 0.04,
    roughness: 0.88,
  });
  const slateMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.slateRoofAlbedo,
    bumpMap: textures.slateRoofBump,
    bumpScale: 0.07,
    roughness: 0.74,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.terracottaRoofAlbedo,
    bumpMap: textures.slateRoofBump,
    bumpScale: 0.07,
    roughness: 0.78,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c412d,
    bumpMap: textures.woodBump,
    bumpScale: 0.04,
    roughness: 0.84,
  });

  // 1. Stone foundation terrace with crenellated parapet wall (like Tiny Glade Ref 1 & 2)
  const terrace = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.9, 1.35, 16), stoneMat);
  terrace.position.y = 0.675;
  terrace.castShadow = true;
  terrace.receiveShadow = true;
  g.add(terrace);

  const parapet = new THREE.Mesh(new THREE.CylinderGeometry(4.35, 4.45, 0.55, 16, 1, true), stoneMat);
  (parapet.material as THREE.Material).side = THREE.DoubleSide;
  parapet.position.y = 1.62;
  g.add(parapet);
  addMerlons(g, 4.18, 2.02, 14, stoneMat, 0.56, 0.44, 0.36);

  // Arched green timber doorway tucked into front terrace wall
  const doorArch = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.3, 12), new THREE.MeshStandardMaterial({ color: 0x4c6b53, roughness: 0.82 }));
  doorArch.rotation.x = Math.PI / 2;
  doorArch.position.set(1.1, 0.65, 4.45);
  g.add(doorArch);
  const doorFrame = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.14, 6, 14, Math.PI), stoneMat);
  doorFrame.position.set(1.1, 0.75, 4.48);
  g.add(doorFrame);

  // 2. Main Round Turret Tower (cream plaster + timber collar + conical slate spire!)
  const towerBase = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 2.05, 4.6, 16), plasterMat);
  towerBase.position.set(-0.95, 3.6, -0.35);
  towerBase.castShadow = true;
  towerBase.receiveShadow = true;
  g.add(towerBase);

  // Timber corbel ring under overhang
  const timberRing = new THREE.Mesh(new THREE.CylinderGeometry(1.98, 1.84, 0.42, 16), woodMat);
  timberRing.position.set(-0.95, 5.95, -0.35);
  g.add(timberRing);

  // Steep flared conical slate turret roof
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.48, 4.45, 16), slateMat);
  spire.position.set(-0.95, 8.35, -0.35);
  spire.castShadow = true;
  g.add(spire);

  // Little dormer window peeking from turret roof
  const dormer = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.88, 0.9), plasterMat);
  dormer.position.set(-0.2, 7.2, 1.2);
  dormer.rotation.y = 0.35;
  g.add(dormer);
  const dRoof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.65, 4), slateMat);
  dRoof.position.set(-0.2, 7.92, 1.2);
  dRoof.rotation.y = Math.PI / 4 + 0.35;
  g.add(dRoof);

  // Spire finial pole + fluttering pennant
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 1.7, 6), woodMat);
  pole.position.set(-0.95, 11.15, -0.35);
  g.add(pole);
  const flag1 = createPennantFlag(0x465b75, -0.95, 11.72, -0.35, 0.2);
  g.add(flag1.mesh);
  flags.push(flag1);

  // Windows on round tower
  addWindow(g, -0.95, 4.3, 1.56, 0, 0.56, 1.05, textures, windowMats, stoneMat, woodMat, true, false);
  addWindow(g, 0.84, 3.8, 0.45, 1.15, 0.48, 0.88, textures, windowMats, stoneMat, woodMat, true, false);
  addWindow(g, -2.65, 4.5, 0.42, -1.2, 0.5, 0.9, textures, windowMats, stoneMat, woodMat, true, false);

  // 3. Attached Square Side Keep Wing (with terracotta roof + chimney!)
  const wing = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.3, 3.2), plasterMat);
  wing.position.set(1.55, 2.95, -0.85);
  wing.castShadow = true;
  wing.receiveShadow = true;
  g.add(wing);

  // Half-timber crossbeams on front facade
  for (const bx of [0.15, 1.55, 2.95]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.35, 0.16), woodMat);
    beam.position.set(bx, 2.95, 0.78);
    g.add(beam);
  }
  const hBeam = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.18, 0.16), woodMat);
  hBeam.position.set(1.55, 3.1, 0.78);
  g.add(hBeam);

  // Pitched shingle roof
  const wingRoof = new THREE.Mesh(new THREE.ConeGeometry(2.9, 2.35, 4), terracottaMat);
  wingRoof.rotation.y = Math.PI / 4;
  wingRoof.scale.set(1.18, 1.0, 1.06);
  wingRoof.position.set(1.55, 5.72, -0.85);
  wingRoof.castShadow = true;
  g.add(wingRoof);

  // Chimney emitting cozy curling smoke
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.66, 2.25, 0.66), stoneMat);
  chimney.position.set(2.35, 5.85, -1.5);
  chimney.castShadow = true;
  g.add(chimney);
  chimneyAnchors.push(new THREE.Vector3(2.35, 7.1, -1.5));

  // Front flower-boxed window on wing
  addWindow(g, 1.55, 3.4, 0.76, 0, 0.76, 0.85, textures, windowMats, stoneMat, woodMat, false, true);

  // 4. Slender Secondary Turret behind keep (gives that iconic multi-spire Tiny Glade silhouette!)
  const miniTower = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 5.2, 12), stoneMat);
  miniTower.position.set(0.85, 3.9, -2.55);
  miniTower.castShadow = true;
  g.add(miniTower);
  const miniRoof = new THREE.Mesh(new THREE.ConeGeometry(1.42, 3.1, 12), slateMat);
  miniRoof.position.set(0.85, 8.0, -2.55);
  miniRoof.castShadow = true;
  g.add(miniRoof);
  const pole2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.2, 6), woodMat);
  pole2.position.set(0.85, 10.0, -2.55);
  g.add(pole2);
  const flag2 = createPennantFlag(0x526a82, 0.85, 10.45, -2.55, 1.9);
  g.add(flag2.mesh);
  flags.push(flag2);

  return g;
}

/**
 * Cozy Pondside Half-Timbered Cottage with shingled roof, chimney smoke,
 * flower boxes, round arched blue door, and stone steps running down to the shore!
 */
export function buildPondsideCottage(
  textures: GladeTextures,
  windowMats: THREE.MeshStandardMaterial[],
  chimneyAnchors: THREE.Vector3[],
): THREE.Group {
  const g = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.055,
    roughness: 0.9,
  });
  const plasterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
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
    roughness: 0.78,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3f2a,
    bumpMap: textures.woodBump,
    bumpScale: 0.04,
    roughness: 0.84,
  });

  // Stone cellar base
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.78, 3.85), stoneMat);
  base.position.y = 0.39;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Cream plaster cottage walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(4.65, 2.55, 3.45), plasterMat);
  walls.position.y = 2.02;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  // Timber frame detailing
  for (const x of [-2.26, -0.82, 0.82, 2.26]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.6, 0.14), woodMat);
    post.position.set(x, 2.02, 1.74);
    g.add(post);
  }
  const beamMid = new THREE.Mesh(new THREE.BoxGeometry(4.74, 0.18, 0.14), woodMat);
  beamMid.position.set(0, 2.08, 1.74);
  g.add(beamMid);

  // Steep gable-like roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.85, 2.55, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.22, 1.0, 0.96);
  roof.position.y = 4.42;
  roof.castShadow = true;
  g.add(roof);

  // Round-turret side pantry alcove (matches Tiny Glade Ref 5!)
  const alcove = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.28, 3.05, 14), plasterMat);
  alcove.position.set(2.55, 1.85, -0.35);
  alcove.castShadow = true;
  g.add(alcove);
  const alcoveRoof = new THREE.Mesh(new THREE.ConeGeometry(1.52, 2.15, 14), roofMat);
  alcoveRoof.position.set(2.55, 4.38, -0.35);
  alcoveRoof.castShadow = true;
  g.add(alcoveRoof);

  // Stone chimney with curling smoke anchor
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.15, 0.7), stoneMat);
  chim.position.set(-1.35, 4.6, -0.8);
  chim.castShadow = true;
  g.add(chim);
  chimneyAnchors.push(new THREE.Vector3(-1.35, 5.75, -0.8));

  // Charming muted-blue arched cottage door
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 1.48, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x567f8e, roughness: 0.78 }),
  );
  door.position.set(0, 1.5, 1.75);
  g.add(door);

  // Windows with flower boxes
  addWindow(g, -1.5, 2.15, 1.72, 0, 0.76, 0.8, textures, windowMats, stoneMat, woodMat, false, true);
  addWindow(g, 1.5, 2.15, 1.72, 0, 0.76, 0.8, textures, windowMats, stoneMat, woodMat, false, true);
  addWindow(g, 2.55, 2.45, 0.9, 0.25, 0.45, 0.72, textures, windowMats, stoneMat, woodMat, true, false);
  addWindow(g, -2.35, 2.2, 0, -Math.PI / 2, 0.65, 0.78, textures, windowMats, stoneMat, woodMat, true, true);

  // Stone stairway leading down from doorway toward pond path
  for (let i = 0; i < 4; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.48), stoneMat);
    step.position.set(0, 0.56 - i * 0.18, 2.15 + i * 0.44);
    step.receiveShadow = true;
    g.add(step);
  }

  return g;
}

/**
 * Arched stone footbridge spanning the brook with low stone parapets.
 */
export function buildArchedBridge(textures: GladeTextures): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.06,
    roughness: 0.9,
  });

  // Arched deck slabs matching walkableHeightAt math smoothly
  const segs = 12;
  const span = 8.6;
  for (let i = 0; i < segs; i++) {
    const t0 = -1 + (2 * i) / segs;
    const t1 = -1 + (2 * (i + 1)) / segs;
    const tm = (t0 + t1) * 0.5;
    const x = (tm * span) / 2;
    const archY = 0.82 + Math.max(0, 1 - tm * tm) * 1.15;
    const slope = (-2 * tm * 1.15) / (span / 2);
    const slabW = span / segs + 0.14;

    const deck = new THREE.Mesh(new THREE.BoxGeometry(slabW, 0.45, 3.25), stoneMat);
    deck.position.set(x, archY - 0.18, 0);
    deck.rotation.z = Math.atan(slope);
    deck.receiveShadow = true;
    deck.castShadow = true;
    g.add(deck);

    // Side parapet walls
    for (const sz of [-1.52, 1.52]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(slabW, 0.58, 0.3), stoneMat);
      rail.position.set(x, archY + 0.25, sz);
      rail.rotation.z = Math.atan(slope);
      rail.castShadow = true;
      g.add(rail);
    }
  }

  // Stone piers anchoring both banks deeply into the earth
  for (const sx of [-3.6, 3.6]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.8, 3.55), stoneMat);
    pier.position.set(sx, -0.25, 0);
    pier.receiveShadow = true;
    pier.castShadow = true;
    g.add(pier);
  }

  // Soft wide stone approach steps connecting bridge smoothly to ground banks
  for (const dir of [-1, 1]) {
    for (let s = 0; s < 3; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 3.1 + s * 0.25), stoneMat);
      step.position.set(dir * (4.45 + s * 0.42), 0.72 - s * 0.14, 0);
      step.receiveShadow = true;
      g.add(step);
    }
  }

  return g;
}

/**
 * Crumbling Mossy Ruins with curved stone wall & gothic arched window opening (Ref 4!)
 */
export function buildMossyRuins(textures: GladeTextures): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.065,
    roughness: 0.92,
  });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x567d46, roughness: 0.92 });

  // Tall rear wall with gothic arch pillars
  const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.9, 0.72), stoneMat);
  leftPillar.position.set(-1.65, 1.95, -0.5);
  leftPillar.castShadow = true;
  leftPillar.receiveShadow = true;
  g.add(leftPillar);

  const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.15, 0.72), stoneMat);
  rightPillar.position.set(1.35, 1.58, -0.5);
  rightPillar.castShadow = true;
  rightPillar.receiveShadow = true;
  g.add(rightPillar);

  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.4, 8, 16, Math.PI), stoneMat);
  arch.position.set(-0.15, 3.05, -0.5);
  arch.castShadow = true;
  g.add(arch);

  // Curved crumbled courtyard stones
  const stones = [
    [-2.55, 1.15, 0.35, 0.95, 2.3, 0.65, 0.5],
    [-2.9, 0.72, 1.55, 0.9, 1.45, 0.65, 0.18],
    [-2.1, 0.5, 2.45, 1.15, 1.0, 0.62, -0.45],
    [2.15, 0.95, 0.5, 0.9, 1.9, 0.65, -0.42],
    [2.45, 0.55, 1.75, 0.9, 1.1, 0.62, -0.15],
  ];
  for (const [x, y, z, w, h, d, ry] of stones) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stoneMat);
    s.position.set(x, y, z);
    s.rotation.y = ry;
    s.castShadow = true;
    s.receiveShadow = true;
    g.add(s);
  }

  // Lush draped moss & ivy puffs
  const mossPuffs = [
    [-1.65, 3.95, -0.35, 0.46],
    [-0.1, 4.45, -0.35, 0.42],
    [1.35, 3.22, -0.35, 0.44],
    [-2.5, 2.28, 0.4, 0.38],
    [2.1, 1.92, 0.55, 0.36],
  ];
  for (const [mx, my, mz, mr] of mossPuffs) {
    const p = new THREE.Mesh(new THREE.DodecahedronGeometry(mr, 0), mossMat);
    p.scale.set(1.2, 0.55, 0.95);
    p.position.set(mx, my, mz);
    g.add(p);
  }

  return g;
}

/**
 * Lush multi-puff painterly tree (sage green, dusty lavender-blossom, sunlit honey, or olive).
 */
export function buildPainterlyTree(
  textures: GladeTextures,
  primaryHex: number,
  secondaryHex: number,
  scale = 1,
  seed = 1,
): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x624b3a,
    bumpMap: textures.woodBump,
    bumpScale: 0.045,
    roughness: 0.92,
  });
  const matA = new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.96, metalness: 0.0 });
  const matB = new THREE.MeshStandardMaterial({ color: secondaryHex, roughness: 0.94, metalness: 0.0 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 2.45, 9), trunkMat);
  trunk.position.y = 1.2;
  trunk.rotation.z = ((seed % 5) - 2) * 0.04;
  trunk.castShadow = true;
  g.add(trunk);

  const puffs = [
    [0.0, 3.15, 0.0, 1.48, matA],
    [-1.02, 2.68, 0.42, 1.02, matB],
    [1.04, 2.72, -0.35, 1.08, matB],
    [0.24, 3.98, 0.18, 1.02, matA],
    [-0.44, 3.52, -0.64, 0.92, matB],
    [0.58, 2.46, 0.74, 0.88, matA],
    [-0.58, 2.38, -0.78, 0.86, matA],
    [0.48, 3.58, -0.58, 0.82, matB],
  ] as const;

  for (let i = 0; i < puffs.length; i++) {
    const [x, y, z, r, m] = puffs[i];
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m);
    puff.scale.set(1.08, 0.86 + (i % 2) * 0.15, 1.04);
    puff.position.set(x, y, z);
    puff.rotation.set(i * 0.45, seed + i * 0.75, 0);
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Adorable fluffy round white sheep with curled horns (iconic Tiny Glade Ref 1 & 4!).
 */
export function createSheepRig(
  textures: GladeTextures,
  x: number,
  z: number,
  phase: number,
): SheepRig {
  const root = new THREE.Group();
  root.add(createContactShadow(textures, 0.56, 0.42));

  const body = new THREE.Group();
  root.add(body);

  const woolMat = new THREE.MeshStandardMaterial({ color: 0xf4eee2, roughness: 0.94 });
  const faceMat = new THREE.MeshStandardMaterial({ color: 0x453b34, roughness: 0.82 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0x5c4637, roughness: 0.7 });

  // Plump rounded wool puff body
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), woolMat);
  torso.scale.set(0.95, 0.92, 1.18);
  torso.position.y = 0.48;
  torso.castShadow = true;
  body.add(torso);

  const fluffTop = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), woolMat);
  fluffTop.position.set(0, 0.65, -0.05);
  body.add(fluffTop);

  // Tiny dark legs
  const legGeo = new THREE.CylinderGeometry(0.05, 0.045, 0.28, 7);
  for (const [lx, lz] of [
    [-0.18, 0.22],
    [0.18, 0.22],
    [-0.18, -0.22],
    [0.18, -0.22],
  ]) {
    const leg = new THREE.Mesh(legGeo, faceMat);
    leg.position.set(lx, 0.14, lz);
    body.add(leg);
  }

  // Head group (gently bobs while grazing)
  const head = new THREE.Group();
  head.position.set(0, 0.55, 0.42);
  body.add(head);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), faceMat);
  snout.scale.set(0.92, 0.86, 1.05);
  head.add(snout);

  const forehead = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), woolMat);
  forehead.position.set(0, 0.12, -0.02);
  head.add(forehead);

  // Cute curled side horns
  const hornGeo = new THREE.TorusGeometry(0.085, 0.026, 6, 10, Math.PI * 1.35);
  const hL = new THREE.Mesh(hornGeo, hornMat);
  hL.position.set(-0.18, 0.06, -0.04);
  hL.rotation.y = Math.PI / 2;
  head.add(hL);
  const hR = hL.clone();
  hR.position.x = 0.18;
  head.add(hR);

  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 8, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 0.48;
  root.add(hitMesh);

  return {
    root,
    body,
    head,
    hitMesh,
    homeX: x,
    homeZ: z,
    x,
    z,
    targetX: x,
    targetZ: z,
    yaw: phase,
    waitTimer: 1 + phase * 0.4,
    hopVy: 0,
    hopY: 0,
    phase,
  };
}

/**
 * Interactive wrought-iron storybook path lantern post (click or press E to toggle!).
 */
export function createLanternPostRig(
  textures: GladeTextures,
  x: number,
  z: number,
  initiallyLit = true,
): LanternPropRig {
  const root = new THREE.Group();
  root.add(createContactShadow(textures, 0.42, 0.36));

  const ironMat = new THREE.MeshStandardMaterial({ color: 0x383430, roughness: 0.48, metalness: 0.72 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: initiallyLit ? 0xfff0c4 : 0x6e6a64,
    emissive: new THREE.Color(0xffb44a),
    emissiveIntensity: initiallyLit ? 1.85 : 0.0,
    roughness: 0.25,
  });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 2.05, 8), ironMat);
  post.position.y = 1.025;
  post.castShadow = true;
  root.add(post);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.06), ironMat);
  arm.position.set(0.2, 1.98, 0);
  root.add(arm);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 6), ironMat);
  cap.position.set(0.36, 1.86, 0);
  root.add(cap);

  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.095, 0.28, 6), glassMat);
  bulb.position.set(0.36, 1.66, 0);
  root.add(bulb);

  const light = new THREE.PointLight(0xffb85c, initiallyLit ? 1.8 : 0, 8.5, 2);
  light.position.set(0.36, 1.62, 0);
  root.add(light);

  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 2.4, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 1.2;
  root.add(hitMesh);

  return { root, glassMat, light, hitMesh, lit: initiallyLit, x, z };
}

export function createTinyDuck(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x6f5a45, roughness: 0.8 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0x2f684c, roughness: 0.65 });
  const billMat = new THREE.MeshStandardMaterial({ color: 0xe69f3e, roughness: 0.5 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), bodyMat);
  body.scale.set(0.88, 0.68, 1.25);
  body.position.y = 0.08;
  g.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), headMat);
  head.position.set(0, 0.22, 0.16);
  g.add(head);

  const bill = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.14), billMat);
  bill.position.set(0, 0.2, 0.28);
  g.add(bill);

  return g;
}

export function createExplorerRig(textures: GladeTextures): ExplorerRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const shadow = createContactShadow(textures, 0.68, 0.44);
  root.add(shadow);

  const cloakMat = new THREE.MeshStandardMaterial({ color: 0x3b6e66, roughness: 0.88 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xe8d9be, roughness: 0.9 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xd06a48, roughness: 0.88 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4cfb0, roughness: 0.65 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xc28a4f, roughness: 0.82 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdca84a, roughness: 0.28, metalness: 0.86 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x4b3526, roughness: 0.78 });

  const footGeo = new THREE.CapsuleGeometry(0.1, 0.13, 6, 8);
  const leftFoot = new THREE.Mesh(footGeo, bootMat);
  leftFoot.position.set(-0.15, 0.14, 0.03);
  leftFoot.rotation.x = Math.PI / 2;
  body.add(leftFoot);
  const rightFoot = leftFoot.clone();
  rightFoot.position.x = 0.15;
  body.add(rightFoot);

  const cloak = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.39, 0.7, 14), cloakMat);
  cloak.position.y = 0.5;
  cloak.castShadow = true;
  body.add(cloak);

  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.035, 6, 18), trimMat);
  hem.rotation.x = Math.PI / 2;
  hem.position.y = 0.18;
  body.add(hem);

  const cape = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), scarfMat);
  cape.scale.set(1.06, 0.68, 1.0);
  cape.position.y = 0.82;
  cape.castShadow = true;
  body.add(cape);

  const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.38), scarfMat);
  scarf.position.set(0, 0.8, -0.32);
  scarf.rotation.x = -0.3;
  body.add(scarf);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 12), skinMat);
  head.position.y = 1.06;
  head.castShadow = true;
  body.add(head);

  const hatGroup = new THREE.Group();
  hatGroup.position.y = 1.22;
  hatGroup.rotation.x = -0.06;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.05, 18), hatMat);
  brim.castShadow = true;
  hatGroup.add(brim);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.38, 16), hatMat);
  crown.position.y = 0.19;
  crown.castShadow = true;
  hatGroup.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.05, 16), brassMat);
  band.position.y = 0.05;
  hatGroup.add(band);
  body.add(hatGroup);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.18), bootMat);
  pack.position.set(0, 0.64, -0.27);
  body.add(pack);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.072, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffe8a8,
      emissive: 0xffb347,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
  );
  bulb.position.set(0.16, 0.55, -0.4);
  body.add(bulb);

  const lanternGlow = new THREE.PointLight(0xffb85c, 1.1, 7.0, 2);
  lanternGlow.position.set(0.16, 0.58, -0.45);
  body.add(lanternGlow);

  return { root, body, scarf, leftFoot, rightFoot, lanternGlow, shadow };
}

export function createCloudCluster(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xfbf5ea,
    roughness: 0.98,
    metalness: 0.0,
  });
  const puffs = [
    [0, 0, 0, 1.7],
    [-1.6, -0.25, 0.15, 1.25],
    [1.65, -0.2, -0.1, 1.35],
    [0.45, 0.65, 0.15, 1.1],
    [-0.55, 0.48, -0.15, 1.0],
  ];
  for (const [x, y, z, r] of puffs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    m.scale.set(1.22, 0.72, 0.95);
    m.position.set(x, y, z);
    g.add(m);
  }
  g.scale.setScalar(scale);
  return g;
}

export function createCozyGardenProps(textures: GladeTextures): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x6b4b34,
    bumpMap: textures.woodBump,
    bumpScale: 0.04,
    roughness: 0.85,
  });
  const clothMat = new THREE.MeshStandardMaterial({ color: 0xe6d6bc, roughness: 0.9 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xeee8dc, roughness: 0.28 });

  // Cozy round picnic tea table & teapot
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.64, 0.08, 14), woodMat);
  top.position.y = 0.64;
  top.castShadow = true;
  g.add(top);
  const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.03, 14), clothMat);
  cloth.position.y = 0.69;
  g.add(cloth);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 0.62, 8), woodMat);
  leg.position.y = 0.31;
  g.add(leg);
  const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), ceramicMat);
  teapot.position.set(-0.08, 0.81, 0.02);
  g.add(teapot);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.09, 8), ceramicMat);
  cup.position.set(0.22, 0.75, 0.12);
  g.add(cup);

  // Two small stools
  for (const [sx, sz] of [
    [-0.95, 0.15],
    [0.92, -0.18],
  ]) {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.38, 10), woodMat);
    stool.position.set(sx, 0.19, sz);
    stool.castShadow = true;
    g.add(stool);
  }

  return g;
}
