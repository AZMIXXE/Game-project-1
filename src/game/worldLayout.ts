import type { CylinderCollider, Vec2, WorldId } from './types';
import { getPortalPlacements } from './worldCatalog';

export const GLADE_RADIUS = 26.5;
export const WATER_LEVEL = 0.08;

// Single source of truth for bridge geometry & walkable/collision bounds
export const RAMPART_BRIDGE_CENTER_Z = -0.6;
export const RAMPART_BRIDGE_HALF_LEN = 4.6;
export const RAMPART_BRIDGE_HALF_WIDTH = 1.5;

export const CITADEL_BRIDGE_CENTER_Z = 4.3;
export const CITADEL_BRIDGE_HALF_LEN = 4.1;
export const CITADEL_BRIDGE_HALF_WIDTH = 1.42;

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Exact top surface Y of Arched Rampart's north-south stone bridge (world space). */
export function rampartBridgeDeckY(worldZ: number): number {
  const localZ = worldZ - RAMPART_BRIDGE_CENTER_Z;
  const norm = clamp(localZ / RAMPART_BRIDGE_HALF_LEN, -1, 1);
  return 0.15 + 0.92 + Math.max(0, 1 - norm * norm) * 0.92;
}

/** Exact top surface Y of Amber Citadel's east-west gorge bridge (world space). */
export function citadelBridgeDeckY(worldX: number): number {
  const norm = clamp(worldX / CITADEL_BRIDGE_HALF_LEN, -1, 1);
  return 0.98 + Math.max(0, 1 - norm * norm) * 0.68;
}

/**
 * Signed distance to each world's unique water body (negative = submerged).
 * Worlds without water return a large positive value.
 */
export function pondFieldForWorld(worldId: WorldId, x: number, z: number): number {
  if (worldId === 'rampart') {
    const d1 = Math.hypot((x - 0.0) / 5.4, (z - 0.1) / 2.8) - 1.0;
    const d2 = Math.hypot((x + 4.4) / 3.8, (z - 1.2) / 2.1) - 1.0;
    return Math.min(d1, d2);
  }
  if (worldId === 'citadel') {
    const curve = Math.sin(z * 0.22) * 0.55;
    return Math.abs(x - curve) / 2.85 - 1.0;
  }
  if (worldId === 'cottage') {
    const southPond = Math.hypot((x - 2.8) / 5.2, (z - 1.6) / 4.4) - 1.0;
    const shoreCove = Math.hypot((x + 0.5) / 2.8, (z - 4.2) / 2.5) - 1.0;
    return Math.min(southPond, shoreCove);
  }
  return 2.5;
}

export function pondField(x: number, z: number): number {
  return pondFieldForWorld('cottage', x, z);
}

const PORTALS_CACHE = getPortalPlacements();

export function distanceToHubPath(x: number, z: number): number {
  const ringD = Math.abs(Math.hypot(x, z - 2.0) - 4.6);
  let minD = ringD;
  const ax = 0.0;
  const az = 2.0;
  for (const p of PORTALS_CACHE) {
    const abx = p.x - ax;
    const abz = p.z - az;
    const lenSq = abx * abx + abz * abz;
    const t = lenSq > 0 ? clamp(((x - ax) * abx + (z - az) * abz) / lenSq, 0, 1) : 0;
    const px = ax + abx * t;
    const pz = az + abz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < minD) minD = d;
  }
  return minD;
}

export function distanceToPath(x: number, z: number): number {
  return distanceToHubPath(x, z);
}

/**
 * Per-world terrain heightfield with gentle organic micro-relief and
 * guaranteed flat dry terraces under all 6 perimeter portals.
 */
export function groundHeightForWorld(worldId: WorldId, x: number, z: number): number {
  const r = Math.hypot(x, z);
  // Layered gentle rolling relief (stronger away from central plaza)
  const reliefScale = clamp((r - 3.5) / 6.0, 0.35, 1.0);
  let h =
    0.72 +
    (Math.sin(x * 0.16 + 0.4) * Math.cos(z * 0.16 - 0.3) * 0.48 +
      Math.sin((x - z) * 0.24) * 0.22 +
      Math.cos(x * 0.42 + z * 0.36) * 0.1) *
      reliefScale;

  if (worldId === 'cloudspire') {
    const keepD = Math.hypot(x, z + 3.8);
    const keepT = clamp(1 - keepD / 8.5, 0, 1);
    h += keepT * keepT * (3 - 2 * keepT) * 1.45;
  } else if (worldId === 'rampart') {
    const bankD = Math.hypot(x, z + 6.4);
    const bankT = clamp(1 - bankD / 6.2, 0, 1);
    h += bankT * bankT * (3 - 2 * bankT) * 0.45;
  } else if (worldId === 'citadel') {
    const streamX = Math.sin(z * 0.22) * 0.55;
    const distStream = Math.abs(x - streamX);
    if (distStream > 2.2 && distStream < 9.5 && z < 4.5) {
      const cliffT = clamp((distStream - 2.2) / 3.2, 0, 1) * clamp((4.5 - z) / 6.0, 0, 1);
      h += cliffT * cliffT * 1.65;
    }
  } else if (worldId === 'sanctum') {
    const ruinD = Math.hypot(x, z + 3.2);
    const ruinT = clamp(1 - ruinD / 7.4, 0, 1);
    h += ruinT * ruinT * (3 - 2 * ruinT) * 1.0;
  } else if (worldId === 'cottage') {
    const cotD = Math.hypot(x + 2.6, z + 3.8);
    const cotT = clamp(1 - cotD / 6.8, 0, 1);
    h += cotT * cotT * (3 - 2 * cotT) * 0.95;
  } else if (worldId === 'hamlet') {
    const plazaT = clamp(1 - Math.hypot(x, z - 0.5) / 10.5, 0, 1);
    h = h * (1 - plazaT * 0.72) + 0.76 * (plazaT * 0.72);
  }

  // Smoothly blend bridge approaches to avoid any abrupt step
  if (worldId === 'rampart') {
    for (const endZ of [
      RAMPART_BRIDGE_CENTER_Z + RAMPART_BRIDGE_HALF_LEN + 0.5,
      RAMPART_BRIDGE_CENTER_Z - RAMPART_BRIDGE_HALF_LEN - 0.5,
    ]) {
      const ad = Math.hypot(x, z - endZ);
      if (ad < 3.1) {
        const at = clamp(1 - ad / 3.1, 0, 1);
        const s = at * at * (3 - 2 * at);
        h = h * (1 - s) + 1.02 * s;
      }
    }
  } else if (worldId === 'citadel') {
    for (const endX of [CITADEL_BRIDGE_HALF_LEN + 0.6, -CITADEL_BRIDGE_HALF_LEN - 0.6]) {
      const ad = Math.hypot(x - endX, z - CITADEL_BRIDGE_CENTER_Z);
      if (ad < 2.6) {
        const at = clamp(1 - ad / 2.6, 0, 1);
        h = h * (1 - at * at) + 0.92 * (at * at);
      }
    }
  }

  // Carve water basin strictly inside water worlds, clear of outer portal ring
  const pf = pondFieldForWorld(worldId, x, z);
  if (pf < 0.42) {
    const ringFade = clamp((PORTAL_SAFE_DIST - r) / 2.2, 0, 1);
    const t = clamp(1 - (pf + 0.15) / 0.57, 0, 1);
    const carve = t * t * (3 - 2 * t) * ringFade;
    h = h * (1 - carve) + -0.92 * carve;
  }

  // Guarantee flat dry landing pads under every perimeter portal
  for (const p of PORTALS_CACHE) {
    const pd = Math.hypot(x - p.x, z - p.z);
    if (pd < 3.9) {
      const pt = clamp(1 - pd / 3.9, 0, 1);
      const smooth = pt * pt * (3 - 2 * pt);
      h = h * (1 - smooth) + 0.85 * smooth;
    }
  }

  // Outer hillside rim framing the miniature diorama
  if (r > GLADE_RADIUS * 0.7) {
    const edgeT = clamp((r - GLADE_RADIUS * 0.7) / (GLADE_RADIUS * 0.36), 0, 1);
    h += edgeT * edgeT * 3.1;
  }

  return h;
}

const PORTAL_SAFE_DIST = 9.8;

export function groundHeightAt(x: number, z: number): number {
  return groundHeightForWorld('cloudspire', x, z);
}

/**
 * Exact walkable surface height including aligned bridge decks and sloped approach ramps.
 */
export function walkableHeightForWorld(worldId: WorldId, x: number, z: number): number {
  const terrainY = groundHeightForWorld(worldId, x, z);

  if (worldId === 'rampart') {
    const localZ = z - RAMPART_BRIDGE_CENTER_Z;
    if (Math.abs(x) <= RAMPART_BRIDGE_HALF_WIDTH + 0.4 && Math.abs(localZ) <= RAMPART_BRIDGE_HALF_LEN + 1.2) {
      if (Math.abs(localZ) <= RAMPART_BRIDGE_HALF_LEN) {
        return Math.max(terrainY, rampartBridgeDeckY(z));
      }
      // Smooth sloped stone ramp connecting deck ends to bank terrain
      const rampT = 1 - (Math.abs(localZ) - RAMPART_BRIDGE_HALF_LEN) / 1.2;
      const edgeY = rampartBridgeDeckY(
        RAMPART_BRIDGE_CENTER_Z + Math.sign(localZ) * RAMPART_BRIDGE_HALF_LEN,
      );
      return Math.max(terrainY, terrainY * (1 - rampT) + edgeY * rampT);
    }
  }

  if (worldId === 'citadel') {
    const localZ = z - CITADEL_BRIDGE_CENTER_Z;
    if (Math.abs(localZ) <= CITADEL_BRIDGE_HALF_WIDTH + 0.4 && Math.abs(x) <= CITADEL_BRIDGE_HALF_LEN + 1.2) {
      if (Math.abs(x) <= CITADEL_BRIDGE_HALF_LEN) {
        return Math.max(terrainY, citadelBridgeDeckY(x));
      }
      // Smooth sloped stone steps connecting east/west deck ends to banks
      const rampT = 1 - (Math.abs(x) - CITADEL_BRIDGE_HALF_LEN) / 1.2;
      const edgeY = citadelBridgeDeckY(Math.sign(x) * CITADEL_BRIDGE_HALF_LEN);
      return Math.max(terrainY, terrainY * (1 - rampT) + edgeY * rampT);
    }
  }

  return terrainY;
}

export function walkableHeightAt(x: number, z: number): number {
  return walkableHeightForWorld('cloudspire', x, z);
}

export function isOnWorldBridge(worldId: WorldId, x: number, z: number): boolean {
  if (worldId === 'rampart') {
    return (
      Math.abs(x) <= RAMPART_BRIDGE_HALF_WIDTH + 0.35 &&
      Math.abs(z - RAMPART_BRIDGE_CENTER_Z) <= RAMPART_BRIDGE_HALF_LEN + 0.9
    );
  }
  if (worldId === 'citadel') {
    return (
      Math.abs(z - CITADEL_BRIDGE_CENTER_Z) <= CITADEL_BRIDGE_HALF_WIDTH + 0.35 &&
      Math.abs(x) <= CITADEL_BRIDGE_HALF_LEN + 0.9
    );
  }
  return false;
}

export function getLocationLabelForWorld(worldId: WorldId, x: number, z: number): string {
  for (const p of PORTALS_CACHE) {
    if (Math.hypot(x - p.x, z - p.z) < 3.1) {
      return `Portal ${p.slot} Gate`;
    }
  }
  if (isOnWorldBridge(worldId, x, z)) {
    return worldId === 'citadel' ? 'Gorge Bridge' : 'Rampart Arch';
  }
  if (Math.hypot(x, z + 3.2) < 6.2) {
    if (worldId === 'cloudspire') return 'Bastion Terrace';
    if (worldId === 'rampart') return 'Curved Viaduct';
    if (worldId === 'citadel') return 'Twin Keep Court';
    if (worldId === 'sanctum') return 'Mossy Cloister';
    if (worldId === 'cottage') return 'Cottage Steps';
    if (worldId === 'hamlet') return 'Lantern Plaza';
  }
  return 'Portal Courtyard';
}

export function getCardinalDirection(headingDeg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const norm = ((headingDeg % 360) + 360) % 360;
  return dirs[Math.round(norm / 45) % 8];
}

export function resolveGladeCollision(
  worldId: WorldId,
  x: number,
  z: number,
  playerRadius: number,
  colliders: CylinderCollider[],
): Vec2 {
  let nx = x;
  let nz = z;

  for (let pass = 0; pass < 2; pass++) {
    for (const c of colliders) {
      const dx = nx - c.x;
      const dz = nz - c.z;
      const minDist = playerRadius + c.radius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDist * minDist) {
        const d = Math.sqrt(dSq);
        if (d > 0.0001) {
          nx += (dx / d) * (minDist - d);
          nz += (dz / d) * (minDist - d);
        } else {
          nx += minDist;
        }
      }
    }
  }

  // Enforce stone parapet guardrails when crossing elevated bridges so player never drops off sides
  if (worldId === 'rampart') {
    const localZ = nz - RAMPART_BRIDGE_CENTER_Z;
    if (Math.abs(localZ) <= RAMPART_BRIDGE_HALF_LEN - 0.1 && Math.abs(nx) <= RAMPART_BRIDGE_HALF_WIDTH + 0.5) {
      const maxLat = RAMPART_BRIDGE_HALF_WIDTH - playerRadius * 0.45;
      nx = clamp(nx, -maxLat, maxLat);
    }
  } else if (worldId === 'citadel') {
    const localZ = nz - CITADEL_BRIDGE_CENTER_Z;
    if (Math.abs(nx) <= CITADEL_BRIDGE_HALF_LEN - 0.1 && Math.abs(localZ) <= CITADEL_BRIDGE_HALF_WIDTH + 0.5) {
      const maxLat = CITADEL_BRIDGE_HALF_WIDTH - playerRadius * 0.45;
      nz = CITADEL_BRIDGE_CENTER_Z + clamp(localZ, -maxLat, maxLat);
    }
  }

  // Softly prevent walking into deep water unless on bridge
  if (!isOnWorldBridge(worldId, nx, nz) && pondFieldForWorld(worldId, nx, nz) < -0.18) {
    const eps = 0.25;
    let gx = pondFieldForWorld(worldId, nx + eps, nz) - pondFieldForWorld(worldId, nx - eps, nz);
    let gz = pondFieldForWorld(worldId, nx, nz + eps) - pondFieldForWorld(worldId, nx, nz - eps);
    let gl = Math.hypot(gx, gz);
    if (gl < 0.0001) {
      gx = 1;
      gz = 0;
      gl = 1;
    }
    nx += (gx / gl) * 0.24;
    nz += (gz / gl) * 0.24;
  }

  const maxR = 16.5;
  const r = Math.hypot(nx, nz);
  if (r > maxR) {
    const scale = maxR / r;
    nx *= scale;
    nz *= scale;
  }

  return { x: nx, z: nz };
}
