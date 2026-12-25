import assert from 'node:assert/strict';
import test from 'node:test';
import { getPortalPlacements, WORLD_CATALOG, WORLD_ORDER } from './worldCatalog';
import {
  CITADEL_BRIDGE_CENTER_Z,
  CITADEL_BRIDGE_HALF_LEN,
  CITADEL_BRIDGE_HALF_WIDTH,
  RAMPART_BRIDGE_CENTER_Z,
  RAMPART_BRIDGE_HALF_LEN,
  RAMPART_BRIDGE_HALF_WIDTH,
  WATER_LEVEL,
  citadelBridgeDeckY,
  getCardinalDirection,
  groundHeightForWorld,
  pondFieldForWorld,
  rampartBridgeDeckY,
  resolveGladeCollision,
  walkableHeightForWorld,
} from './worldLayout';

test('every world spawn position and every perimeter portal pad are flat and dry', () => {
  const portals = getPortalPlacements();
  for (const worldId of WORLD_ORDER) {
    const sp = WORLD_CATALOG[worldId].spawnPos;
    const spawnY = walkableHeightForWorld(worldId, sp.x, sp.z);
    assert.ok(spawnY > WATER_LEVEL + 0.35, `${worldId} spawn (${sp.x},${sp.z}) is too low: ${spawnY}`);
    for (const p of portals) {
      const h = groundHeightForWorld(worldId, p.x, p.z);
      assert.ok(h > WATER_LEVEL + 0.55, `${worldId} portal ${p.slot} is too low: ${h}`);
      assert.ok(Math.abs(h - 0.85) < 0.12, `${worldId} portal ${p.slot} should be flat pad (~0.85), got ${h}`);
    }
  }
});

test('bridge decks align cleanly along entire spans and guardrails prevent side falls', () => {
  // Rampart north-south bridge span
  for (let z = RAMPART_BRIDGE_CENTER_Z - RAMPART_BRIDGE_HALF_LEN; z <= RAMPART_BRIDGE_CENTER_Z + RAMPART_BRIDGE_HALF_LEN; z += 0.5) {
    const wy = walkableHeightForWorld('rampart', 0, z);
    assert.ok(Math.abs(wy - rampartBridgeDeckY(z)) < 0.05, `rampart deck mismatch at z=${z}`);
    assert.ok(wy > WATER_LEVEL + 0.9, `rampart bridge too close to water at z=${z}`);
  }
  const rEdge = resolveGladeCollision('rampart', 1.9, RAMPART_BRIDGE_CENTER_Z, 0.44, []);
  assert.ok(Math.abs(rEdge.x) <= RAMPART_BRIDGE_HALF_WIDTH, 'rampart guardrail should keep explorer on span');

  // Citadel east-west bridge span
  for (let x = -CITADEL_BRIDGE_HALF_LEN; x <= CITADEL_BRIDGE_HALF_LEN; x += 0.5) {
    const wy = walkableHeightForWorld('citadel', x, CITADEL_BRIDGE_CENTER_Z);
    assert.ok(Math.abs(wy - citadelBridgeDeckY(x)) < 0.05, `citadel deck mismatch at x=${x}`);
    assert.ok(wy > WATER_LEVEL + 0.85, `citadel bridge too close to water at x=${x}`);
  }
  const cEdge = resolveGladeCollision('citadel', 0, CITADEL_BRIDGE_CENTER_Z + 1.8, 0.44, []);
  assert.ok(Math.abs(cEdge.z - CITADEL_BRIDGE_CENTER_Z) <= CITADEL_BRIDGE_HALF_WIDTH, 'citadel guardrail should keep explorer on span');

  assert.ok(pondFieldForWorld('cottage', 2.8, 1.6) < -0.5);
  assert.ok(pondFieldForWorld('cloudspire', 2.8, 1.6) > 1.0);
});

test('soft collision resolves obstacles and outer glade boundary', () => {
  const obs = resolveGladeCollision('cloudspire', 0.1, 0.1, 0.45, [{ x: 0, z: 0, radius: 1.5 }]);
  assert.ok(Math.hypot(obs.x, obs.z) >= 1.9);

  const rim = resolveGladeCollision('hamlet', 25, 0, 0.45, []);
  assert.ok(Math.hypot(rim.x, rim.z) <= 16.51);

  assert.equal(getCardinalDirection(0), 'N');
  assert.equal(getCardinalDirection(90), 'E');
  assert.equal(getCardinalDirection(180), 'S');
  assert.equal(getCardinalDirection(270), 'W');
});
