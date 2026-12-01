// Emberwild — staged screenshots. Each shot builds a fresh world from the
// fixed seed, then plays the real game forward with a scripted hand: the
// same gather, craft and wolf functions the player uses, the same clock.
// Nothing is hand-drawn for the camera; the frame is whatever the game
// really looks like at that moment.
import { CONFIG } from './config.js';
import { mulberry32 } from './random.js';
import { makeWorld } from './world.js';
import { makePlayer, tryCraft, CRAFTS } from './player.js';
import { makeWolf } from './creatures.js';

function freshGame(seed) {
  return {
    world: makeWorld(seed),
    player: makePlayer(CONFIG.world.width / 2, CONFIG.world.height / 2),
    wolves: [], fires: [], fences: [], embers: [], events: [],
    day: 1, timeOfDay: 0.3, time: 0, isNight: false,
    raining: false, rainT: 0,
    wolvesRepelled: 0, toastText: '', toastT: 0,
    contextLine: '', nightSpawned: false, cam: { x: 0, y: 0 },
    audio: { crackle() {}, growl() {}, deny() {}, chop() {}, pickup() {}, craft() {}, eat() {}, step() {}, swing() {}, hit() {}, wolfDown() {}, dawn() {}, toggleMute() { return false; } },
    toast(msg) { this.toastText = msg; this.toastT = 3; },
  };
}

function setClock(game, timeOfDay) {
  game.timeOfDay = timeOfDay;
  game.isNight = timeOfDay >= CONFIG.dayFraction;
}

// Run the real update functions forward a fixed number of ticks with a
// synthetic input, so wolves walk, fires flicker and the clock moves.
export function settle(game, update, ticks) {
  const dt = CONFIG.shots.fixedDt;
  const idle = {
    up: false, down: false, left: false, right: false, sprint: false,
    attack: false, interact: false, mouseX: 640, mouseY: 360, mouseDown: false,
    pressed: new Set(), consume() { return false; }, consumeClick() { return false; },
  };
  for (let i = 0; i < ticks; i += 1) update(game, dt, idle);
}

// Put the warden beside a tree and hand them an axe swing in progress.
function byATree(game) {
  const tree = game.world.trees.find((t) => {
    const dx = t.x - game.world.pond.x;
    const dy = t.y - game.world.pond.y;
    return dx * dx + dy * dy < 340 * 340 && t.y > game.world.pond.y;
  }) || game.world.trees[0];
  game.player.x = tree.x - 46;
  game.player.y = tree.y + 30;
  game.player.angle = Math.atan2(tree.y - game.player.y, tree.x - game.player.x);
  game.player.swing = 0.2;
  game.player.inv.wood = 6;
  game.player.inv.berry = 4;
  game.player.inv.stone = 2;
  game.contextLine = 'E — Chop the pine (3 hits left)';
  return tree;
}

function buildCamp(game, withFence) {
  const p = game.player;
  p.inv.wood = 20;
  p.inv.stone = 6;
  p.inv.fiber = 5;
  p.inv.berry = 7;
  p.inv.meal = 1;
  // Build through the real craft path: aim, then craft, exactly as a player
  // would. The campfire lands 56 px ahead of the warden.
  p.angle = Math.atan2(40, 90);
  tryCraft(game, CRAFTS[0]);
  const fire = game.fires[game.fires.length - 1];
  if (withFence) {
    p.angle = Math.PI / 2;
    tryCraft(game, CRAFTS[2]);
    p.x += 54;
    tryCraft(game, CRAFTS[2]);
    p.x += 54;
    tryCraft(game, CRAFTS[2]);
    p.x -= 108;
  }
  return fire;
}

function wolvesAtFireEdge(game, fire, n) {
  const rng = mulberry32(CONFIG.shots.seed + 7);
  for (let i = 0; i < n; i += 1) {
    const a = 2.2 + i * 1.1 + rng() * 0.3;
    const r = CONFIG.fire.lightRadius * 0.98;
    const w = makeWolf(fire.x + Math.cos(a) * r, fire.y + Math.sin(a) * r, game.day);
    w.angle = Math.atan2(game.player.y - w.y, game.player.x - w.x);
    w.state = 'stalk';
    w.attackCd = 6; // circle the fire for the camera; do not lunge mid-shot
    game.wolves.push(w);
  }
}

export const SHOTS = {
  // Cover: a bright morning by the pond, chopping a pine, HUD complete.
  day(game, update) {
    setClock(game, 0.3);
    byATree(game);
    game.player.inv.wood = 6;
    settle(game, update, CONFIG.shots.settleTicks);
  },
  // Night: the campfire burning, two gloomwolves at the edge of its light.
  night(game, update) {
    setClock(game, 0.78);
    game.player.x = CONFIG.world.width / 2;
    game.player.y = CONFIG.world.height / 2;
    const fire = buildCamp(game, false);
    game.player.torchLit = true;
    game.player.torchFuel = 90;
    game.player.inv.torch = 1;
    game.player.health = 82;
    game.player.hunger = 64;
    wolvesAtFireEdge(game, fire, 2);
    game.contextLine = '';
    settle(game, update, CONFIG.shots.settleTicks);
  },
  // Built: daylight, campfire and a stake fence standing, a wolf retreating.
  built(game, update) {
    setClock(game, 0.35);
    game.player.x = CONFIG.world.width / 2;
    game.player.y = CONFIG.world.height / 2;
    const fire = buildCamp(game, true);
    game.player.inv.wood = 9;
    game.player.inv.stone = 5;
    game.player.inv.fiber = 4;
    game.player.inv.berry = 6;
    game.player.inv.meal = 2;
    const w = makeWolf(fire.x + 420, fire.y - 160, game.day);
    w.angle = Math.atan2(game.player.y - w.y, game.player.x - w.x);
    game.wolves.push(w);
    game.wolvesRepelled = 2;
    game.contextLine = 'E — Gather stone';
    settle(game, update, CONFIG.shots.settleTicks);
  },
  // Dawn: light rain at first light, day two, the fire still burning.
  dawn(game, update) {
    setClock(game, 0.04);
    game.day = 2;
    game.raining = true;
    game.player.x = CONFIG.world.width / 2;
    game.player.y = CONFIG.world.height / 2;
    buildCamp(game, true);
    game.player.health = 88;
    game.player.hunger = 71;
    game.player.inv.wood = 7;
    game.player.inv.stone = 4;
    game.player.inv.fiber = 3;
    game.player.inv.berry = 5;
    game.player.inv.meal = 1;
    game.wolvesRepelled = 3;
    settle(game, update, CONFIG.shots.settleTicks);
  },
};

export function stageShot(name, update) {
  const game = freshGame(CONFIG.shots.seed);
  const shot = SHOTS[name];
  if (!shot) throw new Error(`unknown shot: ${name}`);
  shot(game, update);
  return game;
}
