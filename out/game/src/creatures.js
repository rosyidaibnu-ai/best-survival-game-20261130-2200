// Emberwild — gloomwolves. Grey-furred pack hunters with ember eyes, original
// to this game. They come out of the dark at night, circle campfire light
// instead of walking through it, and lunge when they get close. A torch or a
// campfire makes them hesitate; a dead wolf leaves fibre behind.
import { CONFIG } from './config.js';
import { clamp, dist, angleTo } from './random.js';

export function makeWolf(x, y, day) {
  return {
    x, y, hp: CONFIG.wolf.health, day,
    angle: 0, state: 'stalk', stateT: 0,
    attackCd: 0, flash: 0, dead: false, fade: 1,
    bob: Math.random() * 6.28, stride: 0,
  };
}

export function spawnNightWolves(game, rng) {
  const { width, height } = CONFIG.world;
  const count = Math.min(
    CONFIG.wolf.spawnPerNight + Math.floor(game.day / 2),
    CONFIG.wolf.maxAlive,
  );
  const px = game.player.x;
  const py = game.player.y;
  for (let i = 0; i < count; i += 1) {
    // Spawn at the edge of the world, away from the player.
    let x; let y; let tries = 0;
    do {
      const side = Math.floor(rng() * 4);
      if (side === 0) { x = rng() * width; y = 60; }
      else if (side === 1) { x = rng() * width; y = height - 60; }
      else if (side === 2) { x = 60; y = rng() * height; }
      else { x = width - 60; y = rng() * height; }
      tries += 1;
    } while (dist(x, y, px, py) < 500 && tries < 12);
    game.wolves.push(makeWolf(x, y, game.day));
  }
}

function fireAt(game, x, y) {
  // How much firelight covers this point: 1 inside a campfire's glow.
  let cover = 0;
  for (const f of game.fires) {
    const d = dist(x, y, f.x, f.y);
    const r = CONFIG.fire.lightRadius * (game.raining ? CONFIG.fire.rainShrink : 1);
    cover = Math.max(cover, clamp(1 - d / r, 0, 1));
  }
  if (game.player.torchLit) {
    const d = dist(x, y, game.player.x, game.player.y);
    cover = Math.max(cover, clamp(1 - d / CONFIG.fire.torchRadius, 0, 1) * 0.7);
  }
  return cover;
}

export function updateWolves(game, dt) {
  const p = game.player;
  for (const w of game.wolves) {
    if (w.dead) { w.fade -= dt * 1.4; continue; }
    w.attackCd -= dt;
    w.flash -= dt;
    w.bob += dt * 6;
    const d = dist(w.x, w.y, p.x, p.y);
    const light = fireAt(game, w.x, w.y);
    const speed = (game.isNight ? CONFIG.wolf.speedNight : CONFIG.wolf.speed) * (light > 0.55 ? 0.45 : 1);
    w.stateT -= dt;
    if (w.state === 'stalk' && d < CONFIG.wolf.attackRange + 14 && w.attackCd <= 0) {
      w.state = 'lunge';
      w.stateT = 0.32;
    } else if (w.state === 'lunge' && w.stateT <= 0) {
      w.state = 'recover';
      w.stateT = 0.7;
    } else if (w.state === 'recover' && w.stateT <= 0) {
      w.state = 'stalk';
    }
    if (w.state === 'lunge') {
      // Lunge straight at the player.
      const a = angleTo(w.x, w.y, p.x, p.y);
      w.x += Math.cos(a) * speed * 2.4 * dt;
      w.y += Math.sin(a) * speed * 2.4 * dt;
      w.angle = a;
      if (d < CONFIG.wolf.attackRange && w.attackCd <= 0 && p.invuln <= 0) {
        p.health -= CONFIG.wolf.damage;
        p.invuln = CONFIG.player.invulnerableSec;
        p.hurtFlash = 0.35;
        const ka = angleTo(p.x, p.y, w.x, w.y);
        p.x += Math.cos(ka) * -26;
        p.y += Math.sin(ka) * -26;
        w.attackCd = CONFIG.wolf.attackCooldownSec;
        game.events.push({ type: 'hurt', x: p.x, y: p.y });
        game.audio.growl();
      }
    } else if (w.state === 'stalk') {
      if (d > CONFIG.wolf.sightRange) {
        // Out of sight: drift, sniffing around.
        w.x += Math.cos(w.bob * 0.7) * speed * 0.25 * dt;
        w.y += Math.sin(w.bob * 0.7) * speed * 0.25 * dt;
      } else if (light > 0.55) {
        // Firelight: circle the edge of the glow instead of entering it.
        const a = angleTo(p.x, p.y, w.x, w.y);
        const orbit = a + 0.9 * dt;
        const r = CONFIG.fire.lightRadius * 0.95;
        w.x = p.x + Math.cos(orbit) * r;
        w.y = p.y + Math.sin(orbit) * r;
        w.angle = angleTo(w.x, w.y, p.x, p.y);
      } else {
        const a = angleTo(w.x, w.y, p.x, p.y);
        w.x += Math.cos(a) * speed * dt;
        w.y += Math.sin(a) * speed * dt;
        w.angle = a;
      }
      w.stride += dt * speed * 0.06;
    }
    // Keep wolves inside the world.
    w.x = clamp(w.x, 30, CONFIG.world.width - 30);
    w.y = clamp(w.y, 30, CONFIG.world.height - 30);
  }
  game.wolves = game.wolves.filter((w) => !w.dead || w.fade > 0);
}
