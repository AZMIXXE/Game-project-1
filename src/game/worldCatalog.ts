import type { PortalPlacement, WorldDefinition, WorldId } from './types';

export const WORLD_ORDER: WorldId[] = [
  'cloudspire',
  'rampart',
  'citadel',
  'sanctum',
  'cottage',
  'hamlet',
];

/**
 * Six distinct destination worlds derived 1:1 from the 6 uploaded reference scenes.
 * None of these share a merged layout — each builds its own architecture, palette,
 * atmosphere, lighting, and weather, while exposing 6 perimeter portals.
 */
export const WORLD_CATALOG: Record<WorldId, WorldDefinition> = {
  cloudspire: {
    slot: 1,
    id: 'cloudspire',
    name: 'Cloudspire Keep',
    shortLabel: 'Cloudspire',
    subtitle: 'Sunlit Castle Bastion',
    imageUrl: '/assets/aistudio/images_ba459314.webp',
    timeOfDay: 'day',
    timeLabel: 'Day',
    weather: 'clear',
    weatherLabel: 'Clear',
    accentColor: '#79b5f2',
    portalGlowColor: '#8ad4ff',
    secondaryGlowColor: '#d9ecff',
    grassA: '#4d7339',
    grassB: '#70944d',
    pathColor: '#c9b086',
    shoreColor: '#bba27a',
    waterColor: '#3a7a8a',
    treePalettes: [
      [0x507845, 0x769d5c],
      [0x9f8bb5, 0xcab8da],
      [0x657d47, 0x90a360],
    ],
    bloomPalette: [0x8c6dc4, 0xac90d9, 0xdfa2b5, 0xf4ede2],
    lighting: {
      skyTop: '#5688cf',
      skyHorizon: '#e6edf6',
      fog: '#d4e1ee',
      fogDensity: 0.0115,
      sunColor: '#fff4dc',
      sunIntensity: 1.95,
      sunPos: [18, 22, 16],
      hemiSky: '#a8cbf0',
      hemiGround: '#545b42',
      hemiIntensity: 0.62,
      exposure: 0.98,
      windowEmissive: 0.35,
      lanternScale: 0.7,
      cloudTint: '#fbf7f0',
      moonVisible: false,
    },
    spawnPos: { x: 0.0, z: 5.8 },
    spawnYaw: Math.PI,
    hasWater: false,
    sheepCount: 4,
    hasDuck: false,
  },

  rampart: {
    slot: 2,
    id: 'rampart',
    name: 'Arched Rampart',
    shortLabel: 'Rampart',
    subtitle: 'Misty Stone Viaduct',
    imageUrl: '/assets/aistudio/images_6b353cd3.webp',
    timeOfDay: 'dawn',
    timeLabel: 'Dawn',
    weather: 'mist',
    weatherLabel: 'Mist',
    accentColor: '#e4a3bd',
    portalGlowColor: '#f2b8cf',
    secondaryGlowColor: '#ffe7d8',
    grassA: '#4e6f48',
    grassB: '#738f62',
    pathColor: '#c9b399',
    shoreColor: '#b7a08a',
    waterColor: '#567c8f',
    treePalettes: [
      [0xbfa0ae, 0xebd0d6],
      [0x8f88a8, 0xc2b6d6],
      [0x597350, 0x829972],
    ],
    bloomPalette: [0x9a75c7, 0xdca0b8, 0xe8dbe6, 0x7f62b5],
    lighting: {
      skyTop: '#6c689c',
      skyHorizon: '#f2c8c0',
      fog: '#dfc0c4',
      fogDensity: 0.0175,
      sunColor: '#ffd4be',
      sunIntensity: 1.55,
      sunPos: [-22, 11, 14],
      hemiSky: '#dfb8cf',
      hemiGround: '#4b4046',
      hemiIntensity: 0.62,
      exposure: 0.96,
      windowEmissive: 1.05,
      lanternScale: 1.35,
      cloudTint: '#f5dede',
      moonVisible: false,
    },
    spawnPos: { x: 0.0, z: 6.2 },
    spawnYaw: Math.PI,
    hasWater: true,
    sheepCount: 2,
    hasDuck: false,
  },

  citadel: {
    slot: 3,
    id: 'citadel',
    name: 'Amber Citadel',
    shortLabel: 'Citadel',
    subtitle: 'Autumn Gorge Fortress',
    imageUrl: '/assets/aistudio/images_092d9ac1.webp',
    timeOfDay: 'golden',
    timeLabel: 'Golden Hour',
    weather: 'snow',
    weatherLabel: 'Drift Flurries',
    accentColor: '#f2a964',
    portalGlowColor: '#ffc278',
    secondaryGlowColor: '#ffe3ad',
    grassA: '#6c6739',
    grassB: '#998249',
    pathColor: '#cfa97a',
    shoreColor: '#b7976f',
    waterColor: '#2c6882',
    treePalettes: [
      [0xc77e56, 0xeab486],
      [0xb56d49, 0xdca072],
      [0xa6894c, 0xd2b76e],
    ],
    bloomPalette: [0xd98a5f, 0xe8b566, 0xc77282, 0xf2dfbe],
    lighting: {
      skyTop: '#565282',
      skyHorizon: '#f2ae78',
      fog: '#dca276',
      fogDensity: 0.013,
      sunColor: '#ffc278',
      sunIntensity: 2.15,
      sunPos: [24, 9.5, 11],
      hemiSky: '#ebac88',
      hemiGround: '#543828',
      hemiIntensity: 0.56,
      exposure: 0.96,
      windowEmissive: 1.45,
      lanternScale: 1.5,
      cloudTint: '#f7cfb6',
      moonVisible: false,
    },
    spawnPos: { x: 0.0, z: 4.3 },
    spawnYaw: Math.PI,
    hasWater: true,
    sheepCount: 0,
    hasDuck: false,
  },

  sanctum: {
    slot: 4,
    id: 'sanctum',
    name: 'Mossy Sanctum',
    shortLabel: 'Sanctum',
    subtitle: 'Rainy Gothic Ruins',
    imageUrl: '/assets/aistudio/images_eb2ffa5e.webp',
    timeOfDay: 'overcast',
    timeLabel: 'Overcast',
    weather: 'rain',
    weatherLabel: 'Rain',
    accentColor: '#69c297',
    portalGlowColor: '#7be0ae',
    secondaryGlowColor: '#c9f5e0',
    grassA: '#3b6136',
    grassB: '#537b48',
    pathColor: '#918772',
    shoreColor: '#7c7665',
    waterColor: '#2d575c',
    treePalettes: [
      [0x3e6644, 0x628b62],
      [0x4d7352, 0x739972],
      [0x475e42, 0x6a8061],
    ],
    bloomPalette: [0x6e5dc7, 0x8d79de, 0xf2f0eb, 0x5c80b5],
    lighting: {
      skyTop: '#3e5361',
      skyHorizon: '#9eb2b8',
      fog: '#7f949b',
      fogDensity: 0.0175,
      sunColor: '#d0e2eb',
      sunIntensity: 1.15,
      sunPos: [10, 24, 14],
      hemiSky: '#98b4bd',
      hemiGround: '#2f3d33',
      hemiIntensity: 0.65,
      exposure: 0.94,
      windowEmissive: 0.85,
      lanternScale: 1.45,
      cloudTint: '#8da0a8',
      moonVisible: false,
    },
    spawnPos: { x: 0.0, z: 6.2 },
    spawnYaw: Math.PI,
    hasWater: false,
    sheepCount: 3,
    hasDuck: false,
  },

  cottage: {
    slot: 5,
    id: 'cottage',
    name: 'Lily Pond Cottage',
    shortLabel: 'Lily Cottage',
    subtitle: 'Quiet Waterside Home',
    imageUrl: '/assets/aistudio/image_25dd484d.png',
    timeOfDay: 'dusk',
    timeLabel: 'Soft Dusk',
    weather: 'mist',
    weatherLabel: 'Pond Mist',
    accentColor: '#67b8bf',
    portalGlowColor: '#7fdde0',
    secondaryGlowColor: '#d8f4f2',
    grassA: '#436939',
    grassB: '#64854a',
    pathColor: '#c7ae85',
    shoreColor: '#baa078',
    waterColor: '#2d6870',
    treePalettes: [
      [0x466d3e, 0x6b9050],
      [0x5c7542, 0x849c5b],
      [0x3c5d3a, 0x5c7f52],
    ],
    bloomPalette: [0xf4f0e8, 0x9b7cc9, 0xd8ebd8, 0xdfd0ec],
    lighting: {
      skyTop: '#3f5369',
      skyHorizon: '#d9bfa2',
      fog: '#a89f94',
      fogDensity: 0.0155,
      sunColor: '#ffdfb0',
      sunIntensity: 1.4,
      sunPos: [16, 12, 18],
      hemiSky: '#b8c4cf',
      hemiGround: '#3d4533',
      hemiIntensity: 0.56,
      exposure: 0.96,
      windowEmissive: 1.55,
      lanternScale: 1.8,
      cloudTint: '#ccbcb0',
      moonVisible: false,
    },
    spawnPos: { x: -4.2, z: 4.8 },
    spawnYaw: Math.PI + 0.35,
    hasWater: true,
    sheepCount: 0,
    hasDuck: true,
  },

  hamlet: {
    slot: 6,
    id: 'hamlet',
    name: 'Starlight Hamlet',
    shortLabel: 'Starlight',
    subtitle: 'Lanternlit Night Village',
    imageUrl: '/assets/aistudio/image_19f12a03.png',
    timeOfDay: 'night',
    timeLabel: 'Night',
    weather: 'fireflies',
    weatherLabel: 'Fireflies',
    accentColor: '#c298f5',
    portalGlowColor: '#d0a8ff',
    secondaryGlowColor: '#ffda8c',
    grassA: '#263b36',
    grassB: '#355046',
    pathColor: '#6f7480',
    shoreColor: '#505868',
    waterColor: '#1a2f4d',
    treePalettes: [
      [0x284044, 0x3b5962],
      [0x3a4760, 0x526582],
      [0x5c2f3b, 0x874552],
    ],
    bloomPalette: [0xd96b7c, 0xa882db, 0xe8bc76, 0xc2d4f0],
    lighting: {
      skyTop: '#0d1b3d',
      skyHorizon: '#2f578c',
      fog: '#1e3963',
      fogDensity: 0.0155,
      sunColor: '#82abed',
      sunIntensity: 0.56,
      sunPos: [-16, 20, -14],
      hemiSky: '#436ba6',
      hemiGround: '#111624',
      hemiIntensity: 0.38,
      exposure: 0.95,
      windowEmissive: 2.55,
      lanternScale: 2.8,
      cloudTint: '#38547d',
      moonVisible: true,
    },
    spawnPos: { x: 0.0, z: 6.2 },
    spawnYaw: Math.PI,
    hasWater: false,
    sheepCount: 0,
    hasDuck: false,
  },
};

export function getWorldOrFallback(id: string | undefined | null): WorldDefinition {
  if (id && id in WORLD_CATALOG) {
    return WORLD_CATALOG[id as WorldId];
  }
  return {
    ...WORLD_CATALOG.cloudspire,
    fallback: true,
    name: 'Cloudspire Sanctuary',
  };
}

export function getWorldBySlot(slot: number): WorldDefinition {
  const id = WORLD_ORDER[slot - 1];
  return getWorldOrFallback(id);
}

/**
 * Returns 6 glowing perimeter portal placements arranged in a harmonious wide ring
 * around each world's central landmark so every world connects directly to all 6 slots.
 * Placed at radius ~11.8–12.4 facing inward toward hub center (0, 0.5).
 */
export const PORTAL_RING_RADIUS = 12.6;
export const PORTAL_TRIGGER_RADIUS = 1.15;
export const PORTAL_INTERACT_RADIUS = 3.1;

export function getPortalPlacements(): PortalPlacement[] {
  // Semi-symmetric hexagonal ring: 2 back-flanking, 2 side-flanking, 2 front-flanking
  // Spaced so every ornate portal arch & floating 3D label separates cleanly from spawn
  const anglesDeg = [-129, -51, -159, -21, 136, 44];
  return WORLD_ORDER.map((targetWorldId, i) => {
    const rad = (anglesDeg[i] * Math.PI) / 180;
    const x = Math.cos(rad) * PORTAL_RING_RADIUS;
    const z = Math.sin(rad) * PORTAL_RING_RADIUS;
    const rotY = Math.atan2(-x, -z);
    return {
      slot: i + 1,
      targetWorldId,
      x: Math.round(x * 100) / 100,
      z: Math.round(z * 100) / 100,
      rotY,
    };
  });
}

export interface PortalProximity {
  portal: PortalPlacement;
  world: WorldDefinition;
  distance: number;
  inTriggerRing: boolean;
}

export function findNearestPortal(
  x: number,
  z: number,
  currentWorldId: WorldId,
  portals: PortalPlacement[] = getPortalPlacements(),
): PortalProximity | null {
  let best: PortalProximity | null = null;
  for (const portal of portals) {
    const d = Math.hypot(portal.x - x, portal.z - z);
    if (d <= PORTAL_INTERACT_RADIUS && (!best || d < best.distance)) {
      const world = getWorldOrFallback(portal.targetWorldId);
      // Skip auto-triggering on current world's portal unless player presses E/clicks
      best = {
        portal,
        world,
        distance: d,
        inTriggerRing: d <= PORTAL_TRIGGER_RADIUS && portal.targetWorldId !== currentWorldId,
      };
    }
  }
  return best;
}
