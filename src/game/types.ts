export type WorldId =
  | 'cloudspire'
  | 'rampart'
  | 'citadel'
  | 'sanctum'
  | 'cottage'
  | 'hamlet';

export type WorldTimeOfDay = 'day' | 'dawn' | 'golden' | 'overcast' | 'dusk' | 'night';

export type WeatherType = 'clear' | 'rain' | 'snow' | 'mist' | 'fireflies';

export interface Vec2 {
  x: number;
  z: number;
}

export interface CylinderCollider {
  x: number;
  z: number;
  radius: number;
}

export interface GladeZone {
  id: string;
  name: string;
  x: number;
  z: number;
  radius: number;
}

export interface PortalPlacement {
  slot: number; // 1..6
  targetWorldId: WorldId;
  x: number;
  z: number;
  rotY: number; // Faces inward toward hub center
}

export interface WorldLightingConfig {
  skyTop: string;
  skyHorizon: string;
  fog: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  exposure: number;
  windowEmissive: number;
  lanternScale: number;
  cloudTint: string;
  moonVisible: boolean;
}

export interface WorldDefinition {
  slot: number;
  id: WorldId;
  name: string;
  shortLabel: string;
  subtitle: string;
  imageUrl: string;
  timeOfDay: WorldTimeOfDay;
  timeLabel: string;
  weather: WeatherType;
  weatherLabel: string;
  accentColor: string;
  portalGlowColor: string;
  secondaryGlowColor: string;
  grassA: string;
  grassB: string;
  pathColor: string;
  shoreColor: string;
  waterColor: string;
  treePalettes: Array<[number, number]>;
  bloomPalette: number[];
  lighting: WorldLightingConfig;
  spawnPos: Vec2;
  spawnYaw: number;
  hasWater: boolean;
  sheepCount: number;
  hasDuck: boolean;
  fallback?: boolean;
}

export interface ExplorerHudState {
  currentWorldId: WorldId;
  currentSlot: number;
  worldName: string;
  timeLabel: string;
  weatherLabel: string;
  weather: WeatherType;
  timeOfDay: WorldTimeOfDay;
  accentColor: string;
  locationName: string;
  headingDeg: number;
  cardinal: string;
  muted: boolean;
  promptLabel: string | null;
  noticeText: string;
  transitionAlpha: number; // 0..1 smooth warp overlay
  transitionLabel: string | null;
  transitionAccent: string;
  worlds: Array<{
    slot: number;
    id: WorldId;
    name: string;
    accentColor: string;
    timeLabel: string;
    weatherLabel: string;
    imageUrl: string;
  }>;
}
