// Emberwild — the warden: walking, gathering, crafting and eating. Every
// resource in the game comes from these actions, and every craft spends what
// gathering earned, so the day-night rhythm is a real choice: gather now or
// build before dark.
import { CONFIG } from './config.js';
import { clamp, dist, angleTo } from './random.js';
import { nearestNode, removeSpent } from './world.js';

export function makePlayer(x, y) {
  return {
    x, y, angle: -Math.PI / 2, moving: false, sprinting: false,
    health: CONFIG.player.maxHealth, hunger: CONFIG.player.maxHunger,
    inv: { wood: 0, stone: 0, fiber: 0, berry: 0, meal: 0, torch: 0 },
    torchLit: false, torchFuel: 0,
    attackCd: 0, invuln: 0, hurtFlash: 0, swing: 0, swingAngle: 0,
    stepT: 0, gatherT: 0,
  };
}

export const CRAFTS = [
  { key: '1', id: 'campfire', name: 'Campfire', cost: CONFIG.craft.campfire, need: 'open ground' },
  { key: '2', id: 'torch', name: 'Torch', cost: CONFIG.craft.torch, need: null },
  { key: '3', id: 'fence', name: 'Stake fence', cost: CONFIG.craft.fence, need: 'open ground' },
  { key: '4', id: 'meal', name: 'Cooked meal', cost: CONFIG.craft.meal, need: 'near a campfire' },
];

export function canAfford(inv, cost) {
  return Object.entries(cost).every(([k, v]) => (inv[k] || 0) >= v);
}

export function spend(inv, cost) {
  for (const [k, v] of Object.entries(cost)) inv[k] -= v;
}

export function nearestFire(game, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const f of game.fires) {
    const d = dist(x, y, f.x, f.y);
    if (d < bestD) { bestD = d; best = f; }
  }
  return best;
}

export function tryCraft(game, craft) {
  const p = game.player;
  if (!canAfford(p.inv, craft.cost)) {
    game.toast(`Need ${Object.entries(craft.cost).map(([k, v]) => `${v} ${k}`).join(', ')} for ${craft.name}`);
    game.audio.deny();
    return false;
  }
  if (craft.id === 'meal' && !nearestFire(game, p.x, p.y, 210)) {
    game.toast('Cook a meal beside a campfire');
    game.audio.deny();
    return false;
  }
  if (craft.id === 'campfire' || craft.id === 'fence') {
    const ax = p.x + Math.cos(p.angle) * 56;
    const ay = p.y + Math.sin(p.angle) * 56;
    if (craft.id === 'campfire') {
      game.fires.push({ x: ax, y: ay, lit: true, flame: Math.random() * 6, fuel: 9999 });
      game.events.push({ type: 'build', x: ax, y: ay });
      game.toast('Campfire built — its light holds the wolves back');
    } else {
      game.fences.push({ x: ax, y: ay, angle: p.angle, hp: 3 });
      game.events.push({ type: 'build', x: ax, y: ay });
      game.toast('Stake fence raised');
    }
  } else if (craft.id === 'torch') {
    p.inv.torch += 1;
    p.torchLit = true;
    p.torchFuel = 120;
    game.toast('Torch lit — carry the light with you');
  } else if (craft.id === 'meal') {
    p.inv.meal += 1;
    game.toast('Cooked meal ready (+42 hunger)');
  }
  spend(p.inv, craft.cost);
  game.audio.craft();
  return true;
}

export function eatBerry(game) {
  const p = game.player;
  if ((p.inv.berry || 0) <= 0) { game.toast('No berries — gather from a red bush'); return; }
  p.inv.berry -= 1;
  p.hunger = clamp(p.hunger + CONFIG.food.berryHunger, 0, CONFIG.player.maxHunger);
  game.events.push({ type: 'eat', x: p.x, y: p.y - 20 });
  game.audio.eat();
}

export function eatMeal(game) {
  const p = game.player;
  if ((p.inv.meal || 0) <= 0) { game.toast('No cooked meal — cook berries by a campfire'); return; }
  p.inv.meal -= 1;
  p.hunger = clamp(p.hunger + CONFIG.food.mealHunger, 0, CONFIG.player.maxHunger);
  p.health = clamp(p.health + CONFIG.food.mealHealth, 0, CONFIG.player.maxHealth);
  game.events.push({ type: 'eat', x: p.x, y: p.y - 20 });
  game.audio.eat();
}

// Strike toward the cursor: gather a node, or hit a wolf.
export function strike(game) {
  const p = game.player;
  if (p.attackCd > 0) return;
  p.attackCd = CONFIG.player.attackCooldownSec;
  p.swing = 0.22;
  const wx = p.x + Math.cos(p.angle) * 10;
  const wy = p.y + Math.sin(p.angle) * 10;
  const node = nearestNode(game.world, wx, wy, CONFIG.player.attackRange + 26);
  if (node) {
    node.hits -= 1;
    game.events.push({ type: 'chop', x: node.x, y: node.y });
    game.audio.chop();
    if (node.hits <= 0) {
      const got = CONFIG.gather[node.kind];
      for (const [k, v] of Object.entries(got)) p.inv[k] = (p.inv[k] || 0) + v;
      game.toast(`+${Object.entries(got).map(([k, v]) => `${v} ${k}`).join(', ')}`);
      game.events.push({ type: 'pickup', x: node.x, y: node.y });
      game.audio.pickup();
      removeSpent(game.world);
    }
    return;
  }
  // No node: swing at wolves in reach.
  let hitAny = false;
  for (const w of game.wolves) {
    if (w.dead) continue;
    if (dist(wx, wy, w.x, w.y) < CONFIG.player.attackRange + w.radius) {
      w.hp -= CONFIG.player.attackDamage;
      w.flash = 0.18;
      const ka = angleTo(p.x, p.y, w.x, w.y);
      w.x += Math.cos(ka) * 22;
      w.y += Math.sin(ka) * 22;
      hitAny = true;
      game.events.push({ type: 'hit', x: w.x, y: w.y });
      if (w.hp <= 0) {
        w.dead = true;
        p.inv.fiber = (p.inv.fiber || 0) + 2;
        game.wolvesRepelled += 1;
        game.toast('Gloomwolf driven off! +2 fiber');
        game.audio.wolfDown();
      }
    }
  }
  game.audio.swing();
  if (hitAny) game.audio.hit();
}

export function updatePlayer(game, dt, input, cam) {
  const p = game.player;
  p.attackCd -= dt;
  p.invuln -= dt;
  p.hurtFlash -= dt;
  p.swing -= dt;
  p.gatherT -= dt;

  // Aim at the mouse cursor (world coordinates).
  const wx = cam.x + input.mouseX;
  const wy = cam.y + input.mouseY;
  p.angle = angleTo(p.x, p.y, wx, wy);

  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my);
  p.moving = len > 0;
  if (len > 0) {
    mx /= len;
    my /= len;
    p.sprinting = input.sprint && p.hunger > 5;
    const speed = p.sprinting ? CONFIG.player.sprintSpeed : CONFIG.player.walkSpeed;
    const nx = p.x + mx * speed * dt;
    const ny = p.y + my * speed * dt;
    // Fences and the pond block movement; trees and rocks are soft.
    const blockedByFence = game.fences.some((f) => dist(nx, ny, f.x, f.y) < 26);
    const inPond = (() => {
      const dx = (nx - game.world.pond.x) / game.world.pond.rx;
      const dy = (ny - game.world.pond.y) / game.world.pond.ry;
      return dx * dx + dy * dy < 0.9;
    })();
    if (!blockedByFence && !inPond) {
      p.x = clamp(nx, 24, CONFIG.world.width - 24);
      p.y = clamp(ny, 24, CONFIG.world.height - 24);
    }
    p.stepT -= dt;
    if (p.stepT <= 0) { p.stepT = 0.34; game.audio.step(p.sprinting); }
  }

  // Hunger drains with the day; starving eats health.
  const drain = (game.isNight ? CONFIG.player.hungerPerSecNight : CONFIG.player.hungerPerSecDay)
    + (p.sprinting ? CONFIG.player.hungerPerSecSprint : 0);
  p.hunger = clamp(p.hunger - drain * dt, 0, CONFIG.player.maxHunger);
  if (p.hunger <= 0) p.health -= CONFIG.player.starveDps * dt;

  // Torch burns down.
  if (p.torchLit) {
    p.torchFuel -= dt;
    if (p.torchFuel <= 0) { p.torchLit = false; game.toast('Your torch burned out'); }
  }

  // Craft keys, eating, interacting.
  for (const c of CRAFTS) {
    if (input.consume('Digit' + c.key)) tryCraft(game, c);
  }
  if (input.consume('KeyQ')) eatBerry(game);
  if (input.consume('KeyF')) eatMeal(game);
  if (input.consume('KeyE') || input.attack || input.consumeClick()) strike(game);
  if (input.consume('KeyM')) game.audio.toggleMute();

  // Standing in a campfire's light slowly warms the warden back up.
  if (nearestFire(game, p.x, p.y, CONFIG.fire.lightRadius * 0.7)) {
    p.health = clamp(p.health + 0.9 * dt, 0, CONFIG.player.maxHealth);
  }
}
