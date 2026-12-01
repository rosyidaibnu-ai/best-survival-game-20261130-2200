// Emberwild — the valley of Emberwood: one procedurally grown world from a
// fixed seed. Trees, rocks, berry bushes, fibre tufts, a pond and clearings
// are placed once; gathering only changes their hit points, never the map.
import { CONFIG } from './config.js';
import { mulberry32, range, rangeInt } from './random.js';

export function makeWorld(seed) {
  const rng = mulberry32(seed);
  const { width, height } = CONFIG.world;
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    fibers: [],
    grass: [],
    pond: { x: width * 0.68, y: height * 0.3, rx: 300, ry: 190 },
    clearings: [],
  };

  // A few open clearings so the camp has somewhere to stand.
  for (let i = 0; i < 7; i += 1) {
    world.clearings.push({
      x: range(rng, 300, width - 300),
      y: range(rng, 300, height - 300),
      r: range(rng, 130, 210),
    });
  }

  const inPond = (x, y) => {
    const dx = (x - world.pond.x) / world.pond.rx;
    const dy = (y - world.pond.y) / world.pond.ry;
    return dx * dx + dy * dy < 1.15;
  };
  const inClearing = (x, y) => world.clearings.some((c) => {
    const dx = x - c.x;
    const dy = y - c.y;
    return dx * dx + dy * dy < c.r * c.r;
  });
  const farFromSpawn = (x, y) => {
    const dx = x - width / 2;
    const dy = y - height / 2;
    return dx * dx + dy * dy > 130 * 130;
  };

  const scatter = (count, minGap, place) => {
    const placed = [];
    let guard = 0;
    while (placed.length < count && guard < count * 40) {
      guard += 1;
      const x = range(rng, 60, width - 60);
      const y = range(rng, 60, height - 60);
      if (inPond(x, y)) continue;
      if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < minGap)) continue;
      const node = place(x, y);
      placed.push(node);
    }
    return placed;
  };

  world.trees = scatter(96, 74, (x, y) => ({
    kind: 'tree', x, y, hits: CONFIG.player.gatherHits.tree,
    size: range(rng, 0.85, 1.3), sway: range(rng, 0, Math.PI * 2),
    hue: rangeInt(rng, 0, 2),
  }));
  world.rocks = scatter(42, 90, (x, y) => ({
    kind: 'rock', x, y, hits: CONFIG.player.gatherHits.rock,
    size: range(rng, 0.8, 1.35), rot: range(rng, 0, Math.PI * 2),
  }));
  world.bushes = scatter(34, 80, (x, y) => ({
    kind: 'bush', x, y, hits: CONFIG.player.gatherHits.bush,
    size: range(rng, 0.85, 1.2), berries: rangeInt(rng, 5, 9),
  }));
  world.fibers = scatter(40, 60, (x, y) => ({
    kind: 'fiber', x, y, hits: CONFIG.player.gatherHits.fiber,
    size: range(rng, 0.8, 1.25), lean: range(rng, -0.3, 0.3),
  }));
  // Decorative grass tufts, never gatherable, denser away from the pond.
  for (let i = 0; i < 420; i += 1) {
    const x = range(rng, 40, width - 40);
    const y = range(rng, 40, height - 40);
    if (inPond(x, y)) continue;
    world.grass.push({ x, y, s: range(rng, 0.6, 1.4), ph: range(rng, 0, 6.28) });
  }
  // Keep the spawn clearing walkable: thin the trees right around the start.
  world.trees = world.trees.filter((t) => farFromSpawn(t.x, t.y) || !inClearing(t.x, t.y));
  return world;
}

// The nearest gatherable node of any kind within reach of (x, y).
export function nearestNode(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const list of [world.trees, world.rocks, world.bushes, world.fibers]) {
    for (const n of list) {
      if (n.hits <= 0) continue;
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < bestD) { bestD = d; best = n; }
    }
  }
  return best;
}

export function removeSpent(world) {
  for (const list of [world.trees, world.rocks, world.bushes, world.fibers]) {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      if (list[i].hits <= 0) list.splice(i, 1);
    }
  }
}
