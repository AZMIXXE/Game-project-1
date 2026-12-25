import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PORTAL_RING_RADIUS,
  PORTAL_TRIGGER_RADIUS,
  WORLD_CATALOG,
  WORLD_ORDER,
  findNearestPortal,
  getPortalPlacements,
  getWorldBySlot,
  getWorldOrFallback,
} from './worldCatalog';

test('all 6 destination worlds are distinct with valid moods and uploaded image paths', () => {
  assert.equal(WORLD_ORDER.length, 6);
  const imageUrls = new Set<string>();
  const names = new Set<string>();
  const times = new Set<string>();
  const weathers = new Set<string>();

  for (let i = 0; i < WORLD_ORDER.length; i++) {
    const w = WORLD_CATALOG[WORLD_ORDER[i]];
    assert.equal(w.slot, i + 1);
    assert.ok(w.imageUrl.startsWith('/assets/aistudio/'));
    imageUrls.add(w.imageUrl);
    names.add(w.name);
    times.add(w.timeOfDay);
    weathers.add(w.weather);
  }

  assert.equal(imageUrls.size, 6, 'each slot must reference a distinct uploaded scene');
  assert.equal(names.size, 6, 'each slot must have a distinct name');
  assert.ok(times.size >= 5, 'worlds should cover varied times of day');
  assert.ok(weathers.size >= 4, 'worlds should cover varied weather modes');
});

test('every world exposes 6 well-spaced perimeter portals covering slots 1-6', () => {
  const portals = getPortalPlacements();
  assert.equal(portals.length, 6);

  const slots = new Set(portals.map((p) => p.slot));
  assert.deepEqual([...slots].sort(), [1, 2, 3, 4, 5, 6]);

  for (let i = 0; i < portals.length; i++) {
    const r = Math.hypot(portals[i].x, portals[i].z);
    assert.ok(Math.abs(r - PORTAL_RING_RADIUS) < 0.25);
    for (let j = i + 1; j < portals.length; j++) {
      const sep = Math.hypot(portals[i].x - portals[j].x, portals[i].z - portals[j].z);
      assert.ok(sep >= 5.5, `portals ${i + 1} and ${j + 1} too close: ${sep}`);
    }
  }
});

test('portal proximity trigger ignores current world auto-warp and fallback resolves unknown ids', () => {
  const portals = getPortalPlacements();
  const p2 = portals[1];
  const proxFromOther = findNearestPortal(p2.x + 0.4, p2.z, 'cloudspire', portals);
  assert.ok(proxFromOther);
  assert.equal(proxFromOther.world.id, p2.targetWorldId);
  assert.equal(proxFromOther.inTriggerRing, true);
  assert.ok(PORTAL_TRIGGER_RADIUS > 1.0);

  const proxSameWorld = findNearestPortal(p2.x + 0.2, p2.z, p2.targetWorldId, portals);
  assert.ok(proxSameWorld);
  assert.equal(proxSameWorld.inTriggerRing, false);

  const fallback = getWorldOrFallback('missing-world');
  assert.equal(fallback.fallback, true);
  assert.equal(fallback.slot, 1);

  assert.equal(getWorldBySlot(6).id, 'hamlet');
});
