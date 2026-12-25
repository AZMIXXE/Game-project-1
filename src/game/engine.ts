import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GladeAudio } from './audio';
import {
  type ExplorerRig,
  type FlagRig,
  type LanternPropRig,
  type SheepRig,
  buildBellTowerKeep,
  buildMossyRuins,
  buildPainterlyTree,
  buildPondsideCottage,
  createCloudCluster,
  createCozyGardenProps,
  createExplorerRig,
  createLanternPostRig,
  createSheepRig,
  createTinyDuck,
} from './gladeMeshes';
import {
  type PortalRig,
  buildAmberCitadel,
  buildArchedRampart,
  buildPortalArchRig,
  buildStarlightHamlet,
} from './portalBuilders';
import { type GladeTextures, createGladeTextures } from './textures';
import type { CylinderCollider, ExplorerHudState, WorldDefinition, WorldId } from './types';
import {
  WORLD_CATALOG,
  WORLD_ORDER,
  findNearestPortal,
  getPortalPlacements,
  getWorldOrFallback,
} from './worldCatalog';
import {
  GLADE_RADIUS,
  RAMPART_BRIDGE_CENTER_Z,
  WATER_LEVEL,
  clamp,
  distanceToHubPath,
  getCardinalDirection,
  getLocationLabelForWorld,
  groundHeightForWorld,
  isOnWorldBridge,
  mulberry32,
  pondFieldForWorld,
  resolveGladeCollision,
  walkableHeightForWorld,
} from './worldLayout';

const _camFwd = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _ndc = new THREE.Vector2();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();

interface SmokePuff {
  mesh: THREE.Mesh;
  anchor: THREE.Vector3;
  age: number;
  life: number;
}

interface BirdActor {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  angle: number;
  radius: number;
  height: number;
  speed: number;
  phase: number;
}

interface HeartParticle {
  sprite: THREE.Sprite;
  velY: number;
  age: number;
  life: number;
  active: boolean;
}

interface MistPuff {
  sprite: THREE.Sprite;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
}

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/** Merges multiple indexed/non-indexed BufferGeometries into one flat BufferGeometry. */
function mergeSimpleGeometries(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let totalVerts = 0;
  const nonIndexed = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  for (const g of nonIndexed) {
    totalVerts += g.attributes.position.count;
  }
  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  let offset = 0;
  for (const g of nonIndexed) {
    g.computeVertexNormals();
    const p = g.attributes.position as THREE.BufferAttribute;
    const n = g.attributes.normal as THREE.BufferAttribute;
    pos.set(p.array as Float32Array, offset * 3);
    norm.set(n.array as Float32Array, offset * 3);
    offset += p.count;
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  for (const g of nonIndexed) {
    if (g !== parts[nonIndexed.indexOf(g)]) g.dispose();
  }
  return merged;
}

/** Curved 3-blade arched grass tuft for lush stylized meadows. */
function createGrassTuftGeometry(): THREE.BufferGeometry {
  const specs = [
    { angle: 0.0, height: 0.56, width: 0.09, lean: 0.22 },
    { angle: 2.08, height: 0.44, width: 0.08, lean: 0.19 },
    { angle: 4.18, height: 0.5, width: 0.085, lean: 0.24 },
    { angle: 1.05, height: 0.36, width: 0.07, lean: 0.16 },
  ];
  const verts: number[] = [];
  const cols: number[] = [];

  for (const s of specs) {
    const ca = Math.cos(s.angle);
    const sa = Math.sin(s.angle);
    const px = -sa;
    const pz = ca;
    const segs = 3;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const w0 = s.width * (1 - t0 * 0.85);
      const w1 = s.width * (1 - t1 * 0.96);
      const bend0 = t0 * t0 * s.lean;
      const bend1 = t1 * t1 * s.lean;
      const y0 = t0 * s.height;
      const y1 = t1 * s.height;
      const c0 = 0.62 + t0 * 0.38;
      const c1 = 0.62 + t1 * 0.38;

      const x0L = ca * bend0 - px * w0;
      const z0L = sa * bend0 - pz * w0;
      const x0R = ca * bend0 + px * w0;
      const z0R = sa * bend0 + pz * w0;

      const x1L = ca * bend1 - px * w1;
      const z1L = sa * bend1 - pz * w1;
      const x1R = ca * bend1 + px * w1;
      const z1R = sa * bend1 + pz * w1;

      verts.push(x0L, y0, z0L, x0R, y0, z0R, x1L, y1, z1L);
      cols.push(c0, c0, c0, c0, c0, c0, c1, c1, c1);
      verts.push(x0R, y0, z0R, x1R, y1, z1R, x1L, y1, z1L);
      cols.push(c0, c0, c0, c1, c1, c1, c1, c1, c1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  return geo;
}

/** Multi-bloom wildflower cluster (3 small offset florets). */
function createFlowerClusterGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const offsets: Array<[number, number, number, number]> = [
    [0.0, 0.24, 0.0, 0.11],
    [-0.14, 0.18, 0.1, 0.085],
    [0.13, 0.2, -0.09, 0.09],
  ];
  for (const [ox, oy, oz, r] of offsets) {
    const g = new THREE.DodecahedronGeometry(r, 0);
    g.scale(1.0, 0.85, 1.0);
    g.translate(ox, oy, oz);
    parts.push(g);
  }
  const merged = mergeSimpleGeometries(parts);
  for (const g of parts) g.dispose();
  return merged;
}

export class GladeExplorerEngine {
  private container: HTMLElement;
  private onHud: (state: ExplorerHudState) => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: GladeTextures;
  private texLoader = new THREE.TextureLoader();
  private audio = new GladeAudio();
  private isSoftwareGl: boolean;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private skyMat: THREE.ShaderMaterial;
  private moonGroup: THREE.Group;
  private explorer!: ExplorerRig;

  // Swappable world container & lifecycle disposables
  private worldGroup = new THREE.Group();
  private worldDisposables: Array<{ dispose(): void }> = [];
  private currentWorld: WorldDefinition = WORLD_CATALOG.cloudspire;
  private portals: PortalRig[] = [];
  private sheep: SheepRig[] = [];
  private lanterns: LanternPropRig[] = [];
  private flags: FlagRig[] = [];
  private swayTrees: Array<{ group: THREE.Group; phase: number; amp: number }> = [];
  private birds: BirdActor[] = [];
  private smokePuffs: SmokePuff[] = [];
  private hearts: HeartParticle[] = [];
  private clouds: Array<{ group: THREE.Group; angle: number; dist: number; height: number; speed: number }> = [];
  private duck: THREE.Group | null = null;
  private waterGeo: THREE.PlaneGeometry | null = null;
  private windowMats: THREE.MeshStandardMaterial[] = [];
  private colliders: CylinderCollider[] = [];
  private interactables: THREE.Object3D[] = [];
  private interactMeta = new Map<
    THREE.Object3D,
    { kind: 'sheep' | 'lantern' | 'portal'; index: number; worldId?: WorldId }
  >();

  // Weather actors (rebuilt cleanly per destination world)
  private dustPoints: THREE.Points | null = null;
  private dustBase: Float32Array | null = null;
  private rainLines: THREE.LineSegments | null = null;
  private rainSeeds: Float32Array | null = null;
  private snowPoints: THREE.Points | null = null;
  private snowBase: Float32Array | null = null;
  private mistPuffs: MistPuff[] = [];

  // Smooth portal warp transition state
  private transitionPhase: 'idle' | 'out' | 'in' = 'idle';
  private transitionAlpha = 0;
  private pendingWorldId: WorldId | null = null;
  private transitionLabel: string | null = null;
  private transitionAccent = '#8ad4ff';
  private portalCooldown = 2.6;
  private portalDwellTimer = 0;

  // Interaction prompt state
  private promptLabel: string | null = null;
  private activeTarget: { kind: 'sheep' | 'lantern' | 'portal'; index: number; worldId?: WorldId } | null = null;
  private noticeText = '';
  private noticeTimer = 0;

  // Player kinematics
  private playerX = 0.0;
  private playerZ = 5.8;
  private playerY = 0.85;
  private playerVy = 0;
  private playerYaw = Math.PI;
  private grounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private walkCycle = 0;
  private stepDist = 0;
  private squashX = 1;
  private squashY = 1;

  // Third-person camera orbit
  private camYaw = 0.1;
  private camPitch = 0.2;
  private camDist = 17.5;
  private camPos = new THREE.Vector3(2, 6.2, 22);
  private camLook = new THREE.Vector3(0, 2.8, -1.5);
  private isDragging = false;
  private dragMoved = false;
  private lastPX = 0;
  private lastPY = 0;

  // Input & loop
  private keys = new Set<string>();
  private raycaster = new THREE.Raycaster();
  private resizeObserver: ResizeObserver;
  private frameId = 0;
  private lastTime = 0;
  private clockTime = 0;
  private hudTimer = 0;
  private disposed = false;

  private readonly hudWorldList = WORLD_ORDER.map((id) => {
    const w = WORLD_CATALOG[id];
    return {
      slot: w.slot,
      id: w.id,
      name: w.name,
      accentColor: w.accentColor,
      timeLabel: w.timeLabel,
      weatherLabel: w.weatherLabel,
      imageUrl: w.imageUrl,
    };
  });

  constructor(container: HTMLElement, onHud: (state: ExplorerHudState) => void) {
    this.container = container;
    this.onHud = onHud;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.dataset.testid = 'glade-canvas';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(46, w / h, 0.25, 340);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    (this.scene as THREE.Scene & { environmentIntensity?: number }).environmentIntensity = 0.26;
    pmrem.dispose();

    this.textures = createGladeTextures(this.renderer.capabilities.getMaxAnisotropy());

    // Gradient sky dome
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        topColor: { value: new THREE.Color(WORLD_CATALOG.cloudspire.lighting.skyTop) },
        horizonColor: { value: new THREE.Color(WORLD_CATALOG.cloudspire.lighting.skyHorizon) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          float t = smoothstep(-0.04, 0.42, h);
          vec3 col = mix(horizonColor, topColor, t);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(185, 24, 16), this.skyMat));

    // Luminous crescent moon for Night world
    this.moonGroup = new THREE.Group();
    const moonDisc = new THREE.Mesh(
      new THREE.CircleGeometry(3.4, 24),
      new THREE.MeshBasicMaterial({ color: 0xf4f7ff, fog: false }),
    );
    const moonMask = new THREE.Mesh(
      new THREE.CircleGeometry(2.95, 24),
      new THREE.MeshBasicMaterial({ color: 0x182f59, fog: false }),
    );
    moonMask.position.set(1.25, 0.85, 0.15);
    this.moonGroup.add(moonDisc, moonMask);
    this.moonGroup.position.set(-10.0, 22.5, -68);
    this.moonGroup.lookAt(0, 6, 0);
    this.moonGroup.visible = false;
    this.scene.add(this.moonGroup);

    // Three-point warm/cool lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xa8cbf0, 0x545b42, 0.62);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4dc, 1.95);
    this.sunLight.position.set(18, 22, 16);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 85;
    const d = 28;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);

    this.scene.fog = new THREE.FogExp2(
      WORLD_CATALOG.cloudspire.lighting.fog,
      WORLD_CATALOG.cloudspire.lighting.fogDensity,
    );

    this.scene.add(this.worldGroup);

    // Persistent soft-styled explorer
    this.explorer = createExplorerRig(this.textures);
    this.scene.add(this.explorer.root);

    // Support initial URL query ?world=<id> for direct sharing/testing
    const params = new URLSearchParams(window.location.search);
    const startId = params.get('world');
    this.loadWorld(getWorldOrFallback(startId).id);

    document.body.dataset.state = 'playing';

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('wheel', this.handleWheel, { passive: true });
    dom.addEventListener('webglcontextlost', (e) => e.preventDefault(), false);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.emitHud();
    this.lastTime = performance.now();
    this.tick();
  }

  public warpToWorld(targetId: WorldId | string): void {
    const target = getWorldOrFallback(targetId);
    if (this.transitionPhase !== 'idle') return;
    if (target.id === this.currentWorld.id) {
      this.showNotice(`Already in ${target.name}`);
      return;
    }
    this.audio.unlock();
    this.audio.playPortalWarp();
    this.transitionPhase = 'out';
    this.pendingWorldId = target.id;
    this.transitionLabel = target.name;
    this.transitionAccent = target.accentColor;
    this.emitHud();
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.toggleMute();
    this.emitHud();
  }

  public triggerInteract(): void {
    if (!this.activeTarget) return;
    this.interactWith(this.activeTarget.kind, this.activeTarget.index, this.activeTarget.worldId);
  }

  private clearWorld(): void {
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    for (const d of this.worldDisposables) {
      try {
        d.dispose();
      } catch {
        // ignore double-dispose
      }
    }
    this.worldDisposables = [];
    this.portals = [];
    this.sheep = [];
    this.lanterns = [];
    this.flags = [];
    this.swayTrees = [];
    this.birds = [];
    this.smokePuffs = [];
    this.hearts = [];
    this.clouds = [];
    this.windowMats = [];
    this.colliders = [];
    this.interactables = [];
    this.interactMeta.clear();
    this.duck = null;
    this.waterGeo = null;
    this.dustPoints = null;
    this.dustBase = null;
    this.rainLines = null;
    this.rainSeeds = null;
    this.snowPoints = null;
    this.snowBase = null;
    this.mistPuffs = [];
  }

  private loadWorld(worldId: WorldId): void {
    this.clearWorld();
    const world = getWorldOrFallback(worldId);
    this.currentWorld = world;
    this.portalCooldown = 2.6;
    this.portalDwellTimer = 0;
    const rng = mulberry32(world.slot * 9973 + 421);

    // 1. Apply world-specific Time of Day lighting & fog
    const cfg = world.lighting;
    this.skyMat.uniforms.topColor.value.set(cfg.skyTop);
    this.skyMat.uniforms.horizonColor.value.set(cfg.skyHorizon);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(cfg.fog);
      this.scene.fog.density = cfg.fogDensity;
    }
    this.sunLight.color.set(cfg.sunColor);
    this.sunLight.intensity = cfg.sunIntensity;
    this.sunLight.position.set(...cfg.sunPos);
    this.hemiLight.color.set(cfg.hemiSky);
    this.hemiLight.groundColor.set(cfg.hemiGround);
    this.hemiLight.intensity = cfg.hemiIntensity;
    this.renderer.toneMappingExposure = cfg.exposure;
    this.moonGroup.visible = cfg.moonVisible;

    // 2. Terrain mesh with radiating hub paths & flat dry portal terraces
    const size = GLADE_RADIUS * 2.25;
    const segs = 60;
    const terrainGeo = new THREE.PlaneGeometry(size, size, segs, segs);
    terrainGeo.rotateX(-Math.PI / 2);
    const pos = terrainGeo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    const grassA = new THREE.Color(world.grassA);
    const grassB = new THREE.Color(world.grassB);
    const pathCol = new THREE.Color(world.pathColor);
    const shoreCol = new THREE.Color(world.shoreColor);
    const rockCol = new THREE.Color('#777265');

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const y = groundHeightForWorld(world.id, vx, vz);
      pos.setY(i, y);

      const n = (Math.sin(vx * 0.35 + vz * 0.25) + 1) * 0.5;
      _colorA.copy(grassA).lerp(grassB, n * 0.65);

      const pDist = distanceToHubPath(vx, vz);
      if (pDist < 1.95) {
        const pt = clamp(1 - pDist / 1.95, 0, 1);
        _colorA.lerp(pathCol, pt * pt * 0.88);
      }

      if (world.hasWater) {
        const pf = pondFieldForWorld(world.id, vx, vz);
        if (pf < 0.28) {
          const st = clamp(1 - (pf + 0.05) / 0.33, 0, 1);
          _colorA.lerp(shoreCol, st * 0.85);
        }
      }

      if (y > 2.15) {
        const rt = clamp((y - 2.15) / 1.4, 0, 1);
        _colorA.lerp(rockCol, rt * 0.58);
      }

      colors[i * 3] = _colorA.r;
      colors[i * 3 + 1] = _colorA.g;
      colors[i * 3 + 2] = _colorA.b;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.grassAlbedo,
      bumpMap: this.textures.grassBump,
      bumpScale: 0.045,
      vertexColors: true,
      roughness: 0.94,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    this.worldGroup.add(terrain);
    this.worldDisposables.push(terrainGeo, terrainMat);

    // 3. Unique world water basin (only in worlds that feature water)
    if (world.hasWater) {
      this.waterGeo = new THREE.PlaneGeometry(24, 24, 18, 18);
      this.waterGeo.rotateX(-Math.PI / 2);
      const waterMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(world.waterColor),
        roughness: 0.42,
        metalness: 0.1,
        transparent: true,
        opacity: 0.86,
      });
      const waterMesh = new THREE.Mesh(this.waterGeo, waterMat);
      waterMesh.position.set(world.id === 'cottage' ? 2.5 : 0.0, WATER_LEVEL, 1.2);
      waterMesh.receiveShadow = true;
      this.worldGroup.add(waterMesh);
      this.worldDisposables.push(this.waterGeo, waterMat);

      if (world.id === 'cottage') {
        const padMat = new THREE.MeshStandardMaterial({ color: 0x457842, roughness: 0.78 });
        const lotusMat = new THREE.MeshStandardMaterial({ color: 0xf4dce2, roughness: 0.52 });
        this.worldDisposables.push(padMat, lotusMat);
        for (let i = 0; i < 16; i++) {
          const a = rng() * Math.PI * 2;
          const dist = 0.8 + rng() * 3.8;
          const lx = 2.8 + Math.cos(a) * dist;
          const lz = 1.6 + Math.sin(a) * dist * 0.85;
          if (pondFieldForWorld('cottage', lx, lz) > -0.18) continue;
          const pad = new THREE.Mesh(
            new THREE.CylinderGeometry(0.32 + rng() * 0.22, 0.34, 0.04, 10, 1, false, 0.2, Math.PI * 1.82),
            padMat,
          );
          pad.position.set(lx, WATER_LEVEL + 0.03, lz);
          pad.rotation.y = rng() * Math.PI * 2;
          this.worldGroup.add(pad);
          if (i % 3 === 0) {
            const lotus = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), lotusMat);
            lotus.position.set(lx, WATER_LEVEL + 0.1, lz);
            this.worldGroup.add(lotus);
          }
        }
      }

      if (world.hasDuck) {
        this.duck = createTinyDuck();
        this.duck.position.set(2.8, WATER_LEVEL + 0.03, 1.6);
        this.worldGroup.add(this.duck);
      }
    }

    // 4. Centerpiece architecture — 100% distinct per uploaded image slot!
    const smokeAnchors: THREE.Vector3[] = [];
    if (world.id === 'cloudspire') {
      const chLoc: THREE.Vector3[] = [];
      const keep = buildBellTowerKeep(this.textures, this.windowMats, this.flags, chLoc);
      keep.position.set(0.0, groundHeightForWorld(world.id, 0, -3.8) - 0.5, -3.8);
      keep.rotation.y = 0.18;
      this.worldGroup.add(keep);
      this.colliders.push({ x: 0.0, z: -3.8, radius: 4.65 });
      keep.updateMatrixWorld(true);
      chLoc.forEach((loc) => smokeAnchors.push(loc.clone().applyMatrix4(keep.matrixWorld)));
    } else if (world.id === 'rampart') {
      const rampart = buildArchedRampart(this.textures, this.windowMats, this.flags);
      rampart.position.set(0, 0, RAMPART_BRIDGE_CENTER_Z);
      this.worldGroup.add(rampart);
      this.colliders.push(
        { x: -3.45, z: -2.6, radius: 1.88 },
        { x: 3.45, z: -3.0, radius: 1.65 },
      );
    } else if (world.id === 'citadel') {
      const chLoc: THREE.Vector3[] = [];
      const citadel = buildAmberCitadel(this.textures, this.windowMats, this.flags, chLoc);
      citadel.position.set(0, 0.0, -0.5);
      this.worldGroup.add(citadel);
      this.colliders.push({ x: -4.5, z: -3.0, radius: 2.35 }, { x: 4.5, z: -3.0, radius: 2.35 });
      citadel.updateMatrixWorld(true);
      chLoc.forEach((loc) => smokeAnchors.push(loc.clone().applyMatrix4(citadel.matrixWorld)));
    } else if (world.id === 'sanctum') {
      const ruins = buildMossyRuins(this.textures);
      ruins.position.set(0.0, groundHeightForWorld(world.id, 0, -2.5) - 0.25, -2.5);
      ruins.scale.setScalar(1.38);
      this.worldGroup.add(ruins);
      this.colliders.push(
        { x: -2.28, z: -3.19, radius: 0.95 },
        { x: 1.86, z: -3.19, radius: 0.95 },
        { x: -3.55, z: -2.0, radius: 0.85 },
        { x: -3.95, z: -0.35, radius: 0.85 },
        { x: -2.9, z: 0.85, radius: 0.72 },
        { x: 2.95, z: -1.8, radius: 0.82 },
        { x: 3.35, z: -0.1, radius: 0.82 },
      );

      // Iconic leaning hero oak inside the mossy cloister
      const oak = buildPainterlyTree(this.textures, 0x456e44, 0x739c68, 1.5, 42);
      oak.position.set(-2.5, groundHeightForWorld(world.id, -2.5, -1.8) - 0.2, -1.8);
      this.worldGroup.add(oak);
      this.swayTrees.push({ group: oak, phase: 0.2, amp: 0.015 });
    } else if (world.id === 'cottage') {
      const chLoc: THREE.Vector3[] = [];
      const cottage = buildPondsideCottage(this.textures, this.windowMats, chLoc);
      cottage.position.set(-2.6, groundHeightForWorld(world.id, -2.6, -3.6) - 0.25, -3.6);
      cottage.rotation.y = 0.28;
      this.worldGroup.add(cottage);
      this.colliders.push({ x: -2.6, z: -3.6, radius: 2.85 });
      cottage.updateMatrixWorld(true);
      chLoc.forEach((loc) => smokeAnchors.push(loc.clone().applyMatrix4(cottage.matrixWorld)));

      const tea = createCozyGardenProps(this.textures);
      tea.position.set(-4.8, groundHeightForWorld(world.id, -4.8, 1.5) - 0.04, 1.5);
      this.worldGroup.add(tea);
      this.colliders.push({ x: -4.8, z: 1.5, radius: 0.78 });
    } else if (world.id === 'hamlet') {
      const chLoc: THREE.Vector3[] = [];
      const hamlet = buildStarlightHamlet(this.textures, this.windowMats, chLoc);
      hamlet.position.set(0, groundHeightForWorld(world.id, 0, -1.8) - 0.15, -1.8);
      this.worldGroup.add(hamlet);
      this.colliders.push(
        { x: -3.2, z: -4.2, radius: 1.85 },
        { x: -1.1, z: -5.0, radius: 1.45 },
        { x: 3.2, z: -4.2, radius: 2.4 },
      );
      hamlet.updateMatrixWorld(true);
      chLoc.forEach((loc) => smokeAnchors.push(loc.clone().applyMatrix4(hamlet.matrixWorld)));
    }

    // Apply world window glow intensity
    for (const wm of this.windowMats) {
      wm.emissiveIntensity = cfg.windowEmissive;
    }

    // Delicate curling chimney smoke wisps
    if (smokeAnchors.length > 0) {
      const smokeGeo = new THREE.SphereGeometry(0.16, 8, 8);
      this.worldDisposables.push(smokeGeo);
      for (const anchor of smokeAnchors) {
        for (let i = 0; i < 6; i++) {
          const mat = new THREE.MeshBasicMaterial({
            color: world.id === 'hamlet' ? 0x9aa8bf : 0xf2ede4,
            transparent: true,
            opacity: 0.24,
            depthWrite: false,
          });
          const m = new THREE.Mesh(smokeGeo, mat);
          m.position.copy(anchor);
          this.worldGroup.add(m);
          this.smokePuffs.push({ mesh: m, anchor, age: i * 0.7, life: 4.2 });
          this.worldDisposables.push(mat);
        }
      }
    }

    // 5. All 6 Glowing Perimeter Portals (every map connects to Slots 1–6!)
    const placements = getPortalPlacements();
    for (const p of placements) {
      const targetWorld = getWorldOrFallback(p.targetWorldId);
      const isCurrent = targetWorld.id === world.id;
      const rig = buildPortalArchRig(
        this.textures,
        p,
        targetWorld,
        isCurrent,
        this.texLoader,
        this.worldDisposables,
      );
      this.worldGroup.add(rig.root);
      this.portals.push(rig);
      this.interactables.push(rig.hitMesh);
      this.interactMeta.set(rig.hitMesh, {
        kind: 'portal',
        index: rig.slot,
        worldId: targetWorld.id,
      });
    }

    // 6. Cozy path lanterns framing the courtyard
    const lanternSpots: Array<[number, number]> = [
      [-4.6, 2.2],
      [4.6, 2.2],
      [-5.2, -1.8],
      [5.2, -1.8],
    ];
    lanternSpots.forEach(([lx, lz], idx) => {
      if (world.hasWater && pondFieldForWorld(world.id, lx, lz) < 0.25) return;
      const rig = createLanternPostRig(this.textures, lx, lz, true);
      rig.root.position.set(lx, groundHeightForWorld(world.id, lx, lz) - 0.04, lz);
      rig.root.rotation.y = Math.atan2(-lx, -lz);
      rig.light.intensity = 1.65 * cfg.lanternScale;
      rig.glassMat.emissiveIntensity = 1.35 * cfg.lanternScale;
      this.worldGroup.add(rig.root);
      this.lanterns.push(rig);
      this.interactables.push(rig.hitMesh);
      this.interactMeta.set(rig.hitMesh, { kind: 'lantern', index: idx });
    });

    // 7. Instanced curved grass blade tufts, soft low shrubs, multi-bloom wildflower clusters & pebbles
    const dummy = new THREE.Object3D();
    const grassColors = [new THREE.Color(world.grassA).getHex(), new THREE.Color(world.grassB).getHex()];

    const grassGeo = createGrassTuftGeometry();
    const grassMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.92,
      side: THREE.DoubleSide,
    });
    const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, 400);
    let placedG = 0;
    for (let i = 0; i < 950 && placedG < 400; i++) {
      const a = rng() * Math.PI * 2;
      const d = 2.6 + rng() * 19.5;
      const gx = Math.cos(a) * d;
      const gz = Math.sin(a) * d;
      if (placements.some((p) => Math.hypot(gx - p.x, gz - p.z) < 2.75)) continue;
      if (world.hasWater && pondFieldForWorld(world.id, gx, gz) < 0.16) continue;
      if (isOnWorldBridge(world.id, gx, gz)) continue;
      if (distanceToHubPath(gx, gz) < 0.95 || Math.hypot(gx, gz + 3.0) < 4.2) continue;
      const s = 0.72 + rng() * 0.72;
      dummy.position.set(gx, groundHeightForWorld(world.id, gx, gz) - 0.03, gz);
      dummy.scale.set(s * (0.9 + rng() * 0.28), s * (0.85 + rng() * 0.42), s * (0.9 + rng() * 0.28));
      dummy.rotation.set((rng() - 0.5) * 0.08, rng() * Math.PI * 2, (rng() - 0.5) * 0.08);
      dummy.updateMatrix();
      grassInst.setMatrixAt(placedG, dummy.matrix);
      _colorA.setHex(grassColors[Math.floor(rng() * grassColors.length)]);
      _colorA.offsetHSL(0, 0, (rng() - 0.5) * 0.06);
      grassInst.setColorAt(placedG, _colorA);
      placedG++;
    }
    grassInst.count = placedG;
    grassInst.instanceMatrix.needsUpdate = true;
    if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
    this.worldGroup.add(grassInst);
    this.worldDisposables.push(grassGeo, grassMat);

    // Compact soft low shrub mounds nestled near outer forest ring and banks
    const shrubGeo = new THREE.DodecahedronGeometry(0.36, 1);
    const shrubMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96 });
    const shrubInst = new THREE.InstancedMesh(shrubGeo, shrubMat, 85);
    let placedS = 0;
    for (let i = 0; i < 360 && placedS < 85; i++) {
      const a = rng() * Math.PI * 2;
      const d = 12.2 + rng() * 10.6;
      const sx = Math.cos(a) * d;
      const sz = Math.sin(a) * d;
      if (placements.some((p) => Math.hypot(sx - p.x, sz - p.z) < 3.25)) continue;
      if (world.hasWater && pondFieldForWorld(world.id, sx, sz) < 0.28) continue;
      if (distanceToHubPath(sx, sz) < 1.85) continue;
      const s = 0.78 + rng() * 0.85;
      dummy.position.set(sx, groundHeightForWorld(world.id, sx, sz) + 0.08 * s, sz);
      dummy.scale.set(s * 0.96, s * 0.72, s * 0.96);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.updateMatrix();
      shrubInst.setMatrixAt(placedS, dummy.matrix);
      _colorA.setHex(grassColors[Math.floor(rng() * grassColors.length)]).multiplyScalar(0.88);
      shrubInst.setColorAt(placedS, _colorA);
      placedS++;
    }
    shrubInst.count = placedS;
    shrubInst.instanceMatrix.needsUpdate = true;
    if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;
    this.worldGroup.add(shrubInst);
    this.worldDisposables.push(shrubGeo, shrubMat);

    // Multi-bloom wildflower clusters
    const flowerGeo = createFlowerClusterGeometry();
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
    const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, 180);
    let placedF = 0;
    for (let i = 0; i < 560 && placedF < 180; i++) {
      const a = rng() * Math.PI * 2;
      const d = 2.8 + rng() * 18.0;
      const fx = Math.cos(a) * d;
      const fz = Math.sin(a) * d;
      if (placements.some((p) => Math.hypot(fx - p.x, fz - p.z) < 2.85)) continue;
      if (world.hasWater && pondFieldForWorld(world.id, fx, fz) < 0.22) continue;
      if (isOnWorldBridge(world.id, fx, fz)) continue;
      if (distanceToHubPath(fx, fz) < 1.15 || Math.hypot(fx, fz + 3.0) < 4.5) continue;
      const s = 0.72 + rng() * 0.75;
      dummy.position.set(fx, groundHeightForWorld(world.id, fx, fz), fz);
      dummy.scale.setScalar(s);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.updateMatrix();
      flowerInst.setMatrixAt(placedF, dummy.matrix);
      _colorB.setHex(world.bloomPalette[Math.floor(rng() * world.bloomPalette.length)]);
      flowerInst.setColorAt(placedF, _colorB);
      placedF++;
    }
    flowerInst.count = placedF;
    flowerInst.instanceMatrix.needsUpdate = true;
    if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
    this.worldGroup.add(flowerInst);
    this.worldDisposables.push(flowerGeo, flowerMat);

    // Flattened pebbles scattered along cobblestone paths & pond shores
    const pebbleGeo = new THREE.SphereGeometry(0.14, 7, 5);
    const pebbleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
    const pebbleInst = new THREE.InstancedMesh(pebbleGeo, pebbleMat, 140);
    const pebblePalette = [0x9e988c, 0x858077, 0xb5aa98, 0x76736c];
    let placedP = 0;
    for (let i = 0; i < 620 && placedP < 140; i++) {
      const a = rng() * Math.PI * 2;
      const d = 2.0 + rng() * 14.5;
      const px = Math.cos(a) * d;
      const pz = Math.sin(a) * d;
      const pd = distanceToHubPath(px, pz);
      const nearShore = world.hasWater && Math.abs(pondFieldForWorld(world.id, px, pz) - 0.14) < 0.22;
      if (pd > 1.85 && !nearShore) continue;
      if (world.hasWater && pondFieldForWorld(world.id, px, pz) < 0.04) continue;
      if (isOnWorldBridge(world.id, px, pz)) continue;
      if (placements.some((p) => Math.hypot(px - p.x, pz - p.z) < 2.2)) continue;
      const s = 0.65 + rng() * 0.95;
      dummy.position.set(px, groundHeightForWorld(world.id, px, pz) + 0.015, pz);
      dummy.scale.set(s * 1.3, s * 0.36, s * 1.0);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.updateMatrix();
      pebbleInst.setMatrixAt(placedP, dummy.matrix);
      _colorA.setHex(pebblePalette[Math.floor(rng() * pebblePalette.length)]);
      pebbleInst.setColorAt(placedP, _colorA);
      placedP++;
    }
    pebbleInst.count = placedP;
    pebbleInst.instanceMatrix.needsUpdate = true;
    if (pebbleInst.instanceColor) pebbleInst.instanceColor.needsUpdate = true;
    this.worldGroup.add(pebbleInst);
    this.worldDisposables.push(pebbleGeo, pebbleMat);

    // 8. Surrounding world-palette painterly forest ring (outside the 6 portal arches!)
    let placedT = 0;
    for (let i = 0; i < 360 && placedT < 30; i++) {
      const a = (i / 360) * Math.PI * 2 * 5.0 + (rng() - 0.5) * 0.22;
      const dist = 16.5 + rng() * 7.5;
      const tx = Math.cos(a) * dist;
      const tz = Math.sin(a) * dist;
      if (placements.some((p) => Math.hypot(tx - p.x, tz - p.z) < 3.6)) continue;
      // Keep entire south spawn camera corridor completely clear across all 6 worlds!
      if (tz > 9.5 && Math.abs(tx) < 13.5) continue;
      const [cA, cB] = world.treePalettes[placedT % world.treePalettes.length];
      const scale = 1.05 + rng() * 0.65;
      const tree = buildPainterlyTree(this.textures, cA, cB, scale, placedT + world.slot * 17);
      tree.position.set(tx, groundHeightForWorld(world.id, tx, tz) - 0.18, tz);
      tree.rotation.y = rng() * Math.PI * 2;
      this.worldGroup.add(tree);
      this.swayTrees.push({ group: tree, phase: rng() * Math.PI * 2, amp: 0.015 });
      placedT++;
    }

    // 9. Pettable sheep (in sunlit Keep, Rampart & Mossy Sanctum)
    const sheepOffsets: Array<[number, number]> = [
      [-6.2, 4.2],
      [6.4, 4.6],
      [-4.2, 7.6],
      [4.5, 7.2],
    ];
    for (let i = 0; i < world.sheepCount && i < sheepOffsets.length; i++) {
      const [sx, sz] = sheepOffsets[i];
      if (world.hasWater && pondFieldForWorld(world.id, sx, sz) < 0.28) continue;
      const rig = createSheepRig(this.textures, sx, sz, i * 1.4);
      rig.root.position.set(sx, groundHeightForWorld(world.id, sx, sz), sz);
      this.worldGroup.add(rig.root);
      this.sheep.push(rig);
      this.interactables.push(rig.hitMesh);
      this.interactMeta.set(rig.hitMesh, { kind: 'sheep', index: i });
    }

    // Pooled floating coral heart sprites for petting sheep
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.heartSprite,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const s = new THREE.Sprite(mat);
      s.visible = false;
      s.scale.set(0.55, 0.55, 1);
      this.worldGroup.add(s);
      this.hearts.push({ sprite: s, velY: 1.1, age: 0, life: 1.1, active: false });
      this.worldDisposables.push(mat);
    }

    // 10. Fluffy cumulus sky clouds tinted by Time of Day
    for (let i = 0; i < 8; i++) {
      const c = createCloudCluster(2.2 + rng() * 1.5);
      c.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
          mat.color.set(cfg.cloudTint);
        }
      });
      const angle = (i / 8) * Math.PI * 2;
      const dist = 48 + rng() * 16;
      const height = 14 + rng() * 11;
      c.position.set(Math.cos(angle) * dist, height, Math.sin(angle) * dist);
      c.rotation.y = -angle + Math.PI / 2;
      this.worldGroup.add(c);
      this.clouds.push({ group: c, angle, dist, height, speed: 0.008 + rng() * 0.007 });
    }

    // Soaring birds (Day/Dawn/Golden)
    if (world.timeOfDay !== 'night') {
      const wingGeo = new THREE.BoxGeometry(0.42, 0.03, 0.14);
      const birdMat = new THREE.MeshBasicMaterial({ color: 0x262933 });
      this.worldDisposables.push(wingGeo, birdMat);
      for (let i = 0; i < 5; i++) {
        const bg = new THREE.Group();
        const lw = new THREE.Mesh(wingGeo, birdMat);
        lw.position.x = -0.2;
        const rw = new THREE.Mesh(wingGeo, birdMat);
        rw.position.x = 0.2;
        bg.add(lw, rw);
        this.worldGroup.add(bg);
        this.birds.push({
          group: bg,
          leftWing: lw,
          rightWing: rw,
          angle: (i / 5) * Math.PI * 2,
          radius: 10 + rng() * 12,
          height: 12 + rng() * 5,
          speed: 0.2 + rng() * 0.14,
          phase: rng() * Math.PI * 2,
        });
      }
    }

    // 11. World-specific Weather System (clear | rain | snow | mist | fireflies)
    this.buildWeather(world, rng);

    // 12. Place explorer cleanly at world's safe arrival point facing the landmark & portals
    this.playerX = world.spawnPos.x;
    this.playerZ = world.spawnPos.z;
    this.playerY = walkableHeightForWorld(world.id, this.playerX, this.playerZ);
    this.playerVy = 0;
    this.playerYaw = world.spawnYaw;
    this.grounded = true;
    this.explorer.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.explorer.root.rotation.y = this.playerYaw;
    this.explorer.lanternGlow.intensity = 0.85 * cfg.lanternScale;

    this.camYaw = 0.04;
    this.camPitch = 0.22;
    this.camDist = 20.4;
    this.camPos.set(this.playerX + 0.8, this.playerY + 6.6, this.playerZ + 19.8);
    this.camLook.set(0, 2.7, -2.0);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    this.emitHud();
  }

  private buildWeather(world: WorldDefinition, rng: () => number): void {
    if (world.weather === 'rain') {
      const count = 280;
      const positions = new Float32Array(count * 6);
      this.rainSeeds = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const x = (rng() - 0.5) * 34;
        const y = rng() * 18;
        const z = (rng() - 0.5) * 34;
        this.rainSeeds[i * 3] = x;
        this.rainSeeds[i * 3 + 1] = y;
        this.rainSeeds[i * 3 + 2] = z;
        positions[i * 6] = x;
        positions[i * 6 + 1] = y;
        positions[i * 6 + 2] = z;
        positions[i * 6 + 3] = x - 0.14;
        positions[i * 6 + 4] = y - 0.95;
        positions[i * 6 + 5] = z;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: 0xc9dfe8,
        transparent: true,
        opacity: 0.52,
      });
      this.rainLines = new THREE.LineSegments(geo, mat);
      this.worldGroup.add(this.rainLines);
      this.worldDisposables.push(geo, mat);
      return;
    }

    if (world.weather === 'snow') {
      const count = 180;
      const pos = new Float32Array(count * 3);
      this.snowBase = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const x = (rng() - 0.5) * 34;
        const y = rng() * 15;
        const z = (rng() - 0.5) * 34;
        pos[i * 3] = x;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = z;
        this.snowBase[i * 3] = x;
        this.snowBase[i * 3 + 1] = y;
        this.snowBase[i * 3 + 2] = z;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        map: this.textures.dustSprite,
        color: world.id === 'citadel' ? 0xffe4b8 : 0xffffff,
        size: 0.28,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      });
      this.snowPoints = new THREE.Points(geo, mat);
      this.worldGroup.add(this.snowPoints);
      this.worldDisposables.push(geo, mat);
      return;
    }

    if (world.weather === 'mist') {
      for (let i = 0; i < 20; i++) {
        const mat = new THREE.SpriteMaterial({
          map: this.textures.dustSprite,
          color: world.id === 'rampart' ? 0xf5dce2 : 0xdce6e4,
          transparent: true,
          opacity: 0.14 + rng() * 0.08,
          depthWrite: false,
        });
        const s = new THREE.Sprite(mat);
        const bx = (rng() - 0.5) * 24;
        const bz = (rng() - 0.5) * 22;
        const by = groundHeightForWorld(world.id, bx, bz) + 0.65 + rng() * 1.4;
        s.scale.set(5.5 + rng() * 4.5, 2.2 + rng() * 1.2, 1);
        s.position.set(bx, by, bz);
        this.worldGroup.add(s);
        this.mistPuffs.push({
          sprite: s,
          baseX: bx,
          baseY: by,
          baseZ: bz,
          phase: rng() * Math.PI * 2,
          speed: 0.22 + rng() * 0.2,
        });
        this.worldDisposables.push(mat);
      }
    }

    // Clear pollen motes or vibrant Night fireflies
    const count = world.weather === 'fireflies' ? 88 : 55;
    const dustPos = new Float32Array(count * 3);
    this.dustBase = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2;
      const d = 1.5 + rng() * 18;
      const dx = Math.cos(a) * d;
      const dz = Math.sin(a) * d;
      const dy = groundHeightForWorld(world.id, dx, dz) + 0.7 + rng() * 4.8;
      dustPos[i * 3] = dx;
      dustPos[i * 3 + 1] = dy;
      dustPos[i * 3 + 2] = dz;
      this.dustBase[i * 3] = dx;
      this.dustBase[i * 3 + 1] = dy;
      this.dustBase[i * 3 + 2] = dz;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      map: this.textures.dustSprite,
      color: world.weather === 'fireflies' ? 0xffe48a : 0xfff0c4,
      size: world.weather === 'fireflies' ? 0.36 : 0.22,
      transparent: true,
      opacity: world.weather === 'fireflies' ? 0.94 : 0.32,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.dustPoints = new THREE.Points(dustGeo, dustMat);
    this.worldGroup.add(this.dustPoints);
    this.worldDisposables.push(dustGeo, dustMat);
  }

  private interactWith(
    kind: 'sheep' | 'lantern' | 'portal',
    index: number,
    worldId?: WorldId,
  ): void {
    if (kind === 'portal' && worldId) {
      this.warpToWorld(worldId);
      return;
    }
    if (kind === 'sheep') {
      const s = this.sheep[index];
      if (!s) return;
      s.hopVy = 4.2;
      this.audio.playSheepBleat();
      this.spawnHeart(s.x, groundHeightForWorld(this.currentWorld.id, s.x, s.z) + 1.15, s.z);
      this.showNotice('Happy bleat');
      this.emitHud();
    } else if (kind === 'lantern') {
      const l = this.lanterns[index];
      if (!l) return;
      l.lit = !l.lit;
      const scale = this.currentWorld.lighting.lanternScale;
      l.light.intensity = l.lit ? 1.65 * scale : 0;
      l.glassMat.color.set(l.lit ? 0xfff0c4 : 0x6e6a64);
      l.glassMat.emissiveIntensity = l.lit ? 1.35 * scale : 0;
      this.audio.playLanternToggle(l.lit);
    }
  }

  private spawnHeart(x: number, y: number, z: number): void {
    const slot = this.hearts.find((h) => !h.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.sprite.visible = true;
    slot.sprite.position.set(x, y, z);
    slot.sprite.material.opacity = 1;
  }

  private showNotice(text: string): void {
    this.noticeText = text;
    this.noticeTimer = 2.0;
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(Math.max((now - this.lastTime) / 1000, 0.001), 0.05);
    this.lastTime = now;
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
    if (this.isSoftwareGl) this.afterDraw(this.tick);
    else this.frameId = requestAnimationFrame(this.tick);
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) this.frameId = window.setTimeout(poll, 5);
      else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number): void {
    this.clockTime += dt;
    this.audio.tickAtmosphere(dt, this.currentWorld.timeOfDay, this.currentWorld.weather);

    // Smooth radial warp fade out -> swap world -> fade in
    if (this.transitionPhase === 'out') {
      this.transitionAlpha = Math.min(1, this.transitionAlpha + dt * 2.5);
      if (this.transitionAlpha >= 1 && this.pendingWorldId) {
        const nextId = this.pendingWorldId;
        this.pendingWorldId = null;
        this.loadWorld(nextId);
        this.transitionPhase = 'in';
      }
      this.emitHud();
    } else if (this.transitionPhase === 'in') {
      this.transitionAlpha = Math.max(0, this.transitionAlpha - dt * 2.2);
      if (this.transitionAlpha <= 0) {
        this.transitionPhase = 'idle';
        this.transitionLabel = null;
      }
      this.emitHud();
    }

    if (this.portalCooldown > 0) this.portalCooldown = Math.max(0, this.portalCooldown - dt);

    // Swirling portal cores, orbiting rune shards, depth halos & pulsing ground trigger rings
    for (const p of this.portals) {
      p.swirlMesh.rotation.z += dt * (p.isCurrent ? 0.3 : 0.85);
      const pulse = 1 + Math.sin(this.clockTime * 3.0 + p.phase) * 0.055;
      p.ringMesh.scale.setScalar(pulse);
      const near = this.activeTarget?.kind === 'portal' && this.activeTarget.worldId === p.targetWorldId;
      p.ringMat.opacity = p.isCurrent ? 0.34 : near ? 0.96 : 0.68;
      p.glowLight.intensity = p.isCurrent ? 0.5 : near ? 2.4 : 1.5;
      p.haloMat.opacity = p.isCurrent
        ? 0.24
        : (near ? 0.78 : 0.54) + Math.sin(this.clockTime * 2.2 + p.phase) * 0.08;
      for (let i = 0; i < p.runeShards.length; i++) {
        const shard = p.runeShards[i];
        const ang = (i / p.runeShards.length) * Math.PI * 2 + this.clockTime * 0.58 + p.phase;
        shard.position.x = Math.cos(ang) * 1.92;
        shard.position.z = Math.sin(ang) * 0.34 + 0.16;
        shard.position.y = 3.25 + Math.sin(this.clockTime * 1.9 + i * 1.4 + p.phase) * 0.25;
        shard.rotation.y += dt * 1.4;
      }
    }

    // Swaying trees
    for (const t of this.swayTrees) {
      t.group.rotation.z = Math.sin(this.clockTime * 0.9 + t.phase) * t.amp;
      t.group.rotation.x = Math.cos(this.clockTime * 0.7 + t.phase) * (t.amp * 0.45);
    }

    // Fluttering flags
    for (const f of this.flags) {
      const pos = f.mesh.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const bx = f.basePositions[i * 3];
        const by = f.basePositions[i * 3 + 1];
        const wave = Math.sin(this.clockTime * 4.5 + bx * 3.8 + f.phase) * 0.14 * (bx / 1.3);
        pos.setZ(i, wave);
        pos.setY(i, by + wave * 0.2);
      }
      pos.needsUpdate = true;
    }

    // Curling chimney smoke wisps
    for (const s of this.smokePuffs) {
      s.age += dt;
      if (s.age >= s.life) s.age = 0;
      const t = s.age / s.life;
      s.mesh.position.set(
        s.anchor.x + Math.sin(this.clockTime * 0.8 + t * 4) * 0.5 + t * 0.9,
        s.anchor.y + t * 3.2,
        s.anchor.z + Math.cos(this.clockTime * 0.6 + t * 3) * 0.3,
      );
      s.mesh.scale.setScalar(0.45 + t * 1.15);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = Math.sin(t * Math.PI) * 0.24;
    }

    // Gliding duck in Lily Pond Cottage
    if (this.duck) {
      const a = this.clockTime * 0.34;
      this.duck.position.set(
        2.8 + Math.cos(a) * 2.1,
        WATER_LEVEL + 0.03 + Math.sin(this.clockTime * 2.4) * 0.015,
        1.6 + Math.sin(a) * 1.8,
      );
      this.duck.rotation.y = -a;
    }

    // Gentle pond water ripples
    if (this.waterGeo) {
      const wPos = this.waterGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < wPos.count; i++) {
        const wx = wPos.getX(i);
        const wz = wPos.getZ(i);
        wPos.setY(
          i,
          Math.sin(wx * 1.1 + this.clockTime * 1.7) * 0.018 +
            Math.cos(wz * 1.25 - this.clockTime * 1.35) * 0.016,
        );
      }
      wPos.needsUpdate = true;
    }

    // Drifting sky clouds (oriented broadside toward glade)
    for (const c of this.clouds) {
      c.angle += c.speed * dt;
      c.group.position.set(Math.cos(c.angle) * c.dist, c.height, Math.sin(c.angle) * c.dist);
      c.group.rotation.y = -c.angle + Math.PI / 2;
    }

    // Soaring birds
    for (const b of this.birds) {
      b.angle += b.speed * dt;
      b.group.position.set(
        Math.cos(b.angle) * b.radius,
        b.height + Math.sin(this.clockTime * 1.1 + b.phase) * 0.7,
        Math.sin(b.angle) * b.radius,
      );
      b.group.rotation.y = -b.angle;
      const flap = Math.sin(this.clockTime * 7.2 + b.phase) * 0.55;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    // Weather updates
    if (this.rainLines && this.rainSeeds) {
      const rp = this.rainLines.geometry.attributes.position as THREE.BufferAttribute;
      const count = rp.count / 2;
      for (let i = 0; i < count; i++) {
        let y = this.rainSeeds[i * 3 + 1] - dt * 15.5;
        if (y < 0) y += 18;
        this.rainSeeds[i * 3 + 1] = y;
        const x = this.rainSeeds[i * 3];
        const z = this.rainSeeds[i * 3 + 2];
        rp.setXYZ(i * 2, x, y, z);
        rp.setXYZ(i * 2 + 1, x - 0.14, y - 0.95, z);
      }
      rp.needsUpdate = true;
    }

    if (this.snowPoints && this.snowBase) {
      const sp = this.snowPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < sp.count; i++) {
        let y = this.snowBase[i * 3 + 1] - dt * 1.45;
        if (y < 0.2) y += 15;
        this.snowBase[i * 3 + 1] = y;
        sp.setX(i, this.snowBase[i * 3] + Math.sin(this.clockTime * 0.8 + i) * 0.7);
        sp.setY(i, y);
        sp.setZ(i, this.snowBase[i * 3 + 2] + Math.cos(this.clockTime * 0.7 + i) * 0.7);
      }
      sp.needsUpdate = true;
    }

    for (const m of this.mistPuffs) {
      m.sprite.position.x = m.baseX + Math.sin(this.clockTime * m.speed + m.phase) * 1.9;
      m.sprite.position.y = m.baseY + Math.cos(this.clockTime * m.speed * 0.7 + m.phase) * 0.28;
    }

    if (this.dustPoints && this.dustBase) {
      const dp = this.dustPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < dp.count; i++) {
        dp.setX(i, this.dustBase[i * 3] + Math.sin(this.clockTime * 0.5 + i) * 0.65);
        dp.setY(i, this.dustBase[i * 3 + 1] + Math.sin(this.clockTime * 0.9 + i * 1.4) * 0.35);
        dp.setZ(i, this.dustBase[i * 3 + 2] + Math.cos(this.clockTime * 0.45 + i * 0.9) * 0.65);
      }
      dp.needsUpdate = true;
    }

    // Wandering sheep
    for (const s of this.sheep) {
      if (s.hopVy !== 0 || s.hopY > 0) {
        s.hopVy -= 15 * dt;
        s.hopY += s.hopVy * dt;
        if (s.hopY <= 0) {
          s.hopY = 0;
          s.hopVy = 0;
        }
      }
      const d = Math.hypot(s.targetX - s.x, s.targetZ - s.z);
      if (d > 0.2) {
        s.x += ((s.targetX - s.x) / d) * 0.7 * dt;
        s.z += ((s.targetZ - s.z) / d) * 0.7 * dt;
        s.yaw = Math.atan2(s.targetX - s.x, s.targetZ - s.z);
        s.head.rotation.x = 0.08 + Math.sin(this.clockTime * 4 + s.phase) * 0.08;
      } else {
        s.waitTimer -= dt;
        s.head.rotation.x = 0.45 + Math.sin(this.clockTime * 3 + s.phase) * 0.12;
        if (s.waitTimer <= 0) {
          s.waitTimer = 3.2 + Math.random() * 4.5;
          const a = Math.random() * Math.PI * 2;
          const tx = s.homeX + Math.cos(a) * (0.8 + Math.random() * 1.5);
          const tz = s.homeZ + Math.sin(a) * (0.8 + Math.random() * 1.5);
          if (!this.currentWorld.hasWater || pondFieldForWorld(this.currentWorld.id, tx, tz) > 0.35) {
            s.targetX = tx;
            s.targetZ = tz;
          }
        }
      }
      s.root.position.set(s.x, groundHeightForWorld(this.currentWorld.id, s.x, s.z) + s.hopY, s.z);
      s.root.rotation.y = s.yaw;
    }

    // Floating heart particles
    for (const h of this.hearts) {
      if (!h.active) continue;
      h.age += dt;
      if (h.age >= h.life) {
        h.active = false;
        h.sprite.visible = false;
      } else {
        h.sprite.position.y += h.velY * dt;
        h.sprite.material.opacity = 1 - h.age / h.life;
      }
    }

    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) this.noticeText = '';
    }

    if (this.transitionPhase === 'idle') {
      this.updateExplorer(dt);
      this.updateProximityTarget(dt);
    }

    // Smoothly damped third-person camera orbit
    const horiz = Math.cos(this.camPitch) * this.camDist;
    const cx = this.playerX + Math.sin(this.camYaw) * horiz;
    const cz = this.playerZ + Math.cos(this.camYaw) * horiz;
    const cy = Math.max(
      groundHeightForWorld(this.currentWorld.id, cx, cz) + 1.5,
      this.playerY + Math.sin(this.camPitch) * this.camDist + 1.9,
    );
    _targetCamPos.set(cx, cy, cz);
    _targetLook.set(this.playerX * 0.45, this.playerY + 2.0, this.playerZ * 0.35 - 2.6);
    const k = 1 - Math.exp(-6.5 * dt);
    this.camPos.lerp(_targetCamPos, k);
    this.camLook.lerp(_targetLook, k);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    this.hudTimer += dt;
    if (this.hudTimer >= 0.1) {
      this.hudTimer = 0;
      this.emitHud();
    }
  }

  private updateExplorer(dt: number): void {
    this.camera.getWorldDirection(_camFwd);
    _camFwd.y = 0;
    if (_camFwd.lengthSq() > 0.0001) _camFwd.normalize();
    _camRight.crossVectors(_camFwd, THREE.Object3D.DEFAULT_UP).normalize();

    let fwd = 0;
    let right = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) right += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) right -= 1;

    _moveDir.set(0, 0, 0);
    _moveDir.addScaledVector(_camFwd, fwd);
    _moveDir.addScaledVector(_camRight, right);
    const moving = _moveDir.lengthSq() > 0.01;
    const speed = 6.4;

    if (moving) {
      _moveDir.normalize();
      const res = resolveGladeCollision(
        this.currentWorld.id,
        this.playerX + _moveDir.x * speed * dt,
        this.playerZ + _moveDir.z * speed * dt,
        0.44,
        this.colliders,
      );
      const step = Math.hypot(res.x - this.playerX, res.z - this.playerZ);
      this.playerX = res.x;
      this.playerZ = res.z;

      const tYaw = Math.atan2(_moveDir.x, _moveDir.z);
      let diff = tYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * (1 - Math.exp(-12 * dt));

      this.walkCycle += step * 4.0;
      this.stepDist += step;
      if (this.grounded && this.stepDist > 1.75) {
        this.stepDist = 0;
        this.audio.playStep();
      }
    }

    const floorY = walkableHeightForWorld(this.currentWorld.id, this.playerX, this.playerZ);
    if (this.grounded) this.coyoteTimer = 0.1;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dt;
      if (this.coyoteTimer > 0) {
        this.playerVy = 6.5;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.squashX = 0.85;
        this.squashY = 1.18;
        this.audio.playHop();
      }
    }

    if (!this.grounded) {
      this.playerVy -= 17.5 * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= floorY) {
        this.playerY = floorY;
        this.playerVy = 0;
        this.grounded = true;
        this.squashX = 1.2;
        this.squashY = 0.8;
        this.audio.playLand();
      }
    } else {
      this.playerY = THREE.MathUtils.damp(this.playerY, floorY, 16, dt);
    }

    this.squashX = THREE.MathUtils.damp(this.squashX, 1, 12, dt);
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 12, dt);

    this.explorer.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.explorer.root.rotation.y = this.playerYaw;
    this.explorer.body.scale.set(this.squashX, this.squashY, this.squashX);
    this.explorer.body.position.y = moving && this.grounded ? Math.abs(Math.sin(this.walkCycle)) * 0.09 : 0;
    const sw = moving && this.grounded ? Math.sin(this.walkCycle) * 0.18 : 0;
    this.explorer.leftFoot.position.z = 0.03 + sw;
    this.explorer.rightFoot.position.z = 0.03 - sw;
    this.explorer.scarf.rotation.x =
      -0.3 - (moving ? 0.28 + Math.sin(this.clockTime * 7) * 0.08 : Math.sin(this.clockTime * 2) * 0.04);
    this.explorer.shadow.position.y = floorY - this.playerY + 0.03;
  }

  private updateProximityTarget(dt: number): void {
    // 1. Check portals first (require brief dwell inside inner ring to avoid accidental grazing warps)
    const prox = findNearestPortal(this.playerX, this.playerZ, this.currentWorld.id);
    if (prox) {
      if (prox.inTriggerRing && this.portalCooldown <= 0) {
        this.portalDwellTimer += dt;
        if (this.portalDwellTimer >= 0.22) {
          this.portalDwellTimer = 0;
          this.warpToWorld(prox.world.id);
          return;
        }
      } else {
        this.portalDwellTimer = 0;
      }
      this.activeTarget = { kind: 'portal', index: prox.portal.slot, worldId: prox.world.id };
      this.promptLabel =
        prox.world.id === this.currentWorld.id
          ? `Portal ${prox.portal.slot} · ${prox.world.name} (current)`
          : `E · Enter ${prox.world.name} (${prox.world.timeLabel} · ${prox.world.weatherLabel})`;
      return;
    }
    this.portalDwellTimer = 0;

    // 2. Sheep & lanterns
    let bestKind: 'sheep' | 'lantern' | null = null;
    let bestIdx = -1;
    let bestD = 2.65;
    for (let i = 0; i < this.sheep.length; i++) {
      const d = Math.hypot(this.sheep[i].x - this.playerX, this.sheep[i].z - this.playerZ);
      if (d < bestD) {
        bestD = d;
        bestKind = 'sheep';
        bestIdx = i;
      }
    }
    for (let i = 0; i < this.lanterns.length; i++) {
      const d = Math.hypot(this.lanterns[i].x - this.playerX, this.lanterns[i].z - this.playerZ);
      if (d < bestD) {
        bestD = d;
        bestKind = 'lantern';
        bestIdx = i;
      }
    }
    if (bestKind === null) {
      this.activeTarget = null;
      this.promptLabel = null;
    } else {
      this.activeTarget = { kind: bestKind, index: bestIdx };
      this.promptLabel =
        bestKind === 'sheep'
          ? 'E · Pet sheep'
          : this.lanterns[bestIdx].lit
            ? 'E · Dim lantern'
            : 'E · Light lantern';
    }
  }

  private emitHud(): void {
    const headingDeg = ((-this.camYaw * 180) / Math.PI + 360) % 360;
    this.onHud({
      currentWorldId: this.currentWorld.id,
      currentSlot: this.currentWorld.slot,
      worldName: this.currentWorld.name,
      timeLabel: this.currentWorld.timeLabel,
      weatherLabel: this.currentWorld.weatherLabel,
      weather: this.currentWorld.weather,
      timeOfDay: this.currentWorld.timeOfDay,
      accentColor: this.currentWorld.accentColor,
      locationName: getLocationLabelForWorld(this.currentWorld.id, this.playerX, this.playerZ),
      headingDeg,
      cardinal: getCardinalDirection(headingDeg),
      muted: this.audio.isMuted(),
      promptLabel: this.promptLabel,
      noticeText: this.noticeText,
      transitionAlpha: this.transitionAlpha,
      transitionLabel: this.transitionLabel,
      transitionAccent: this.transitionAccent,
      worlds: this.hudWorldList,
    });
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    this.keys.add(e.code);
    if (!e.repeat && e.code === 'Space') this.jumpBufferTimer = 0.12;
    if (!e.repeat && e.code === 'KeyE') this.triggerInteract();
    if (!e.repeat && e.code === 'KeyM') this.toggleMute();
    if (!e.repeat && e.code.startsWith('Digit')) {
      const slot = Number(e.code.replace('Digit', ''));
      if (slot >= 1 && slot <= 6) {
        this.warpToWorld(WORLD_ORDER[slot - 1]);
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.isDragging = false;
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.keys.clear();
      this.isDragging = false;
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.isDragging = true;
    this.dragMoved = false;
    this.lastPX = e.clientX;
    this.lastPY = e.clientY;
    this.audio.unlock();
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.lastPX;
    const dy = e.clientY - this.lastPY;
    if (Math.hypot(dx, dy) > 2) this.dragMoved = true;
    this.lastPX = e.clientX;
    this.lastPY = e.clientY;
    this.camYaw -= dx * 0.0065;
    this.camPitch = clamp(this.camPitch + dy * 0.005, 0.12, 0.92);
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.isDragging && !this.dragMoved) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      _ndc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      this.raycaster.setFromCamera(_ndc, this.camera);
      const hits = this.raycaster.intersectObjects(this.interactables, false);
      if (hits.length > 0) {
        const meta = this.interactMeta.get(hits[0].object);
        if (meta) this.interactWith(meta.kind, meta.index, meta.worldId);
      }
    }
    this.isDragging = false;
  };

  private handleWheel = (e: WheelEvent): void => {
    this.camDist = clamp(this.camDist + e.deltaY * 0.01, 8.0, 24);
  };

  private handleResize(): void {
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('wheel', this.handleWheel);
    this.clearWorld();
    this.textures.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) this.container.removeChild(dom);
  }
}
