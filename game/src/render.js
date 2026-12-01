// Emberwild — everything the player sees: the valley floor, the pond, trees,
// rocks, bushes and fibre, the warden, the gloomwolves, campfires, fences,
// rain, fireflies and embers, then the day/night light over it all. All art
// is drawn in code; there are no image files.
import { CONFIG } from './config.js';
import { clamp } from './random.js';

function ground(ctx, cam, world, time) {
  const { width, height } = CONFIG.world;
  const g = ctx.createLinearGradient(0, cam.y, 0, cam.y + CONFIG.view.height);
  g.addColorStop(0, '#5d7d3c');
  g.addColorStop(1, '#4c6b31');
  ctx.fillStyle = g;
  ctx.fillRect(cam.x, cam.y, CONFIG.view.width, CONFIG.view.height);
  // Mottled grass patches.
  ctx.save();
  ctx.globalAlpha = 0.16;
  for (const tuft of world.grass) {
    if (tuft.x < cam.x - 20 || tuft.x > cam.x + CONFIG.view.width + 20) continue;
    if (tuft.y < cam.y - 20 || tuft.y > cam.y + CONFIG.view.height + 20) continue;
    ctx.fillStyle = (tuft.ph % 2 < 1) ? '#6d8a45' : '#42592a';
    ctx.beginPath();
    ctx.ellipse(tuft.x, tuft.y, 26 * tuft.s, 14 * tuft.s, tuft.ph, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // The pond, with a slow shimmer.
  const p = world.pond;
  ctx.save();
  ctx.fillStyle = '#3f6d8f';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx, p.ry, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7fb2cf';
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx - 14, p.ry - 10, -0.15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.35 + 0.1 * Math.sin(time * 0.8);
  ctx.strokeStyle = '#cfe8f5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(p.x + 20, p.y - 8, p.rx * 0.45, p.ry * 0.4, -0.15, 0.3, 1.8);
  ctx.stroke();
  ctx.restore();
  void width;
  void height;
}

function tree(ctx, t, time) {
  const sway = Math.sin(time * 0.9 + t.sway) * 2.5;
  const s = t.size;
  ctx.save();
  ctx.translate(t.x, t.y);
  ctx.fillStyle = '#5a3d24';
  ctx.fillRect(-4 * s, -8 * s, 8 * s, 16 * s);
  const greens = ['#2f5d2a', '#356b2e', '#2a5230'];
  ctx.fillStyle = greens[t.hue];
  ctx.beginPath();
  ctx.arc(sway, -26 * s, 22 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = greens[(t.hue + 1) % 3];
  ctx.beginPath();
  ctx.arc(-10 * s + sway, -14 * s, 15 * s, 0, Math.PI * 2);
  ctx.arc(11 * s + sway, -16 * s, 14 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  ctx.arc(-6 * s + sway, -32 * s, 9 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function rock(ctx, r) {
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(r.rot);
  ctx.fillStyle = '#8d8d94';
  ctx.beginPath();
  ctx.moveTo(-18 * r.size, 8 * r.size);
  ctx.lineTo(-10 * r.size, -12 * r.size);
  ctx.lineTo(8 * r.size, -14 * r.size);
  ctx.lineTo(18 * r.size, 4 * r.size);
  ctx.lineTo(10 * r.size, 12 * r.size);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a9a9b0';
  ctx.beginPath();
  ctx.moveTo(-10 * r.size, -12 * r.size);
  ctx.lineTo(8 * r.size, -14 * r.size);
  ctx.lineTo(2 * r.size, -2 * r.size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function bush(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.fillStyle = '#2e5b26';
  ctx.beginPath();
  ctx.arc(0, 0, 20 * b.size, 0, Math.PI * 2);
  ctx.arc(-12 * b.size, 4, 13 * b.size, 0, Math.PI * 2);
  ctx.arc(12 * b.size, 4, 13 * b.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d94f3d';
  for (let i = 0; i < b.berries; i += 1) {
    const a = (i / b.berries) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 11 * b.size, Math.sin(a) * 8 * b.size - 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function fibreTuft(ctx, f, time) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.strokeStyle = '#c9b458';
  ctx.lineWidth = 2.5;
  for (let i = -2; i <= 2; i += 1) {
    const bend = Math.sin(time * 1.4 + f.x * 0.05 + i) * 3 + f.lean * 8;
    ctx.beginPath();
    ctx.moveTo(i * 5 * f.size, 0);
    ctx.quadraticCurveTo(i * 6 * f.size + bend, -12 * f.size, i * 7 * f.size + bend * 1.6, -20 * f.size);
    ctx.stroke();
  }
  ctx.restore();
}

function campfire(ctx, f, time, raining) {
  const flick = 1 + Math.sin(time * 9 + f.flame) * 0.12 + Math.sin(time * 23 + f.flame * 2) * 0.07;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.fillStyle = '#7a7a82';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 20, Math.sin(a) * 13, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(-16, -2, 32, 5);
  ctx.fillRect(-14, 2, 28, 4);
  const h = 30 * flick * (raining ? 0.85 : 1);
  const grad = ctx.createLinearGradient(0, -h, 0, 4);
  grad.addColorStop(0, '#ffe27a');
  grad.addColorStop(0.55, '#ff9a3c');
  grad.addColorStop(1, '#d94f3d');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-11, 2);
  ctx.quadraticCurveTo(-13, -h * 0.55, 0, -h);
  ctx.quadraticCurveTo(13, -h * 0.55, 11, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.moveTo(-5, 0);
  ctx.quadraticCurveTo(-6, -h * 0.4, 0, -h * 0.62);
  ctx.quadraticCurveTo(6, -h * 0.4, 5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function fence(ctx, f) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.angle);
  ctx.fillStyle = '#6b4a26';
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 14 - 4, -14);
    ctx.lineTo(i * 14 + 4, -14);
    ctx.lineTo(i * 14, -26);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(i * 14 - 4, -14, 8, 20);
  }
  ctx.fillStyle = '#54371c';
  ctx.fillRect(-22, -8, 44, 4);
  ctx.restore();
}

function warden(ctx, p, time) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(1.28, 1.28);
  if (p.invuln > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  const bob = p.moving ? Math.sin(time * 11) * 2 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.rotate(p.angle + Math.PI / 2);
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.moveTo(0, -20 + bob * 0.3);
  ctx.lineTo(13, 10);
  ctx.lineTo(-13, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8f5a2b';
  ctx.beginPath();
  ctx.arc(0, -13 + bob * 0.3, 9, 0, Math.PI * 2);
  ctx.fill();
  // Face and hood point.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(0, -11 + bob * 0.3, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.moveTo(-7, -14 + bob * 0.3);
  ctx.lineTo(0, -24 + bob * 0.3);
  ctx.lineTo(7, -14 + bob * 0.3);
  ctx.closePath();
  ctx.fill();
  // Torch in hand, when lit.
  if (p.torchLit) {
    ctx.rotate(-p.angle - Math.PI / 2);
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(14, -2, 12, 3);
    ctx.fillStyle = '#ffb13c';
    ctx.beginPath();
    ctx.arc(28, 0, 5 + Math.sin(time * 12) * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function wolf(ctx, w, time) {
  if (w.dead && w.fade <= 0) return;
  ctx.save();
  ctx.globalAlpha = w.dead ? Math.max(0, w.fade) : 1;
  ctx.translate(w.x, w.y);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 10, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(w.angle);
  const run = w.state === 'lunge' ? 0 : Math.sin(w.stride) * 3;
  ctx.fillStyle = w.flash > 0 ? '#e8e8e8' : '#6f6f78';
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head, ears, snout.
  ctx.beginPath();
  ctx.arc(20, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, -8);
  ctx.lineTo(17, -17);
  ctx.lineTo(21, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#55555e';
  ctx.beginPath();
  ctx.ellipse(29, 0, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#55555e';
  ctx.lineWidth = 4;
  for (const lx of [-12, -4, 6, 13]) {
    ctx.beginPath();
    ctx.moveTo(lx, 6);
    ctx.lineTo(lx + run * 0.4, 13);
    ctx.stroke();
  }
  // Tail.
  ctx.beginPath();
  ctx.moveTo(-20, -2);
  ctx.quadraticCurveTo(-30, -8 + run, -33, 2);
  ctx.lineWidth = 5;
  ctx.stroke();
  // Ember eyes.
  ctx.fillStyle = '#ff5a1e';
  ctx.beginPath();
  ctx.arc(22, -4, 2.2, 0, Math.PI * 2);
  ctx.arc(22, 4, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function weather(ctx, game, time) {
  if (!game.raining) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(180, 200, 230, 0.5)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 90; i += 1) {
    const x = ((i * 173 + time * 340) % (CONFIG.view.width + 40)) - 20;
    const y = ((i * 97 + time * 520) % (CONFIG.view.height + 40)) - 20;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 16);
    ctx.stroke();
  }
  ctx.restore();
}

function particles(ctx, game, dt) {
  // Embers above fires, fireflies at night.
  for (const f of game.fires) {
    for (let i = 0; i < 3; i += 1) {
      if (Math.random() < dt * 14) {
        game.embers.push({
          x: f.x + (Math.random() - 0.5) * 18, y: f.y - 8,
          vx: (Math.random() - 0.5) * 12, vy: -28 - Math.random() * 22,
          life: 0.9 + Math.random() * 0.6, t: 0, kind: 'ember',
        });
      }
    }
  }
  if (game.isNight) {
    for (let i = 0; i < 2; i += 1) {
      if (Math.random() < dt * 6) {
        game.embers.push({
          x: game.player.x + (Math.random() - 0.5) * 700,
          y: game.player.y + (Math.random() - 0.5) * 420,
          vx: (Math.random() - 0.5) * 10, vy: (Math.random() - 0.5) * 8,
          life: 2.5, t: 0, kind: 'fly',
        });
      }
    }
  }
  for (let i = game.embers.length - 1; i >= 0; i -= 1) {
    const e = game.embers[i];
    e.t += dt;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.t >= e.life) { game.embers.splice(i, 1); continue; }
    const a = 1 - e.t / e.life;
    ctx.fillStyle = e.kind === 'ember'
      ? `rgba(255, 170, 60, ${a})`
      : `rgba(190, 255, 140, ${a * 0.8})`;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.kind === 'ember' ? 2.2 : 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // One-frame event pops: chop chips, pickup sparkles, hit stars.
  for (let i = game.events.length - 1; i >= 0; i -= 1) {
    const ev = game.events[i];
    ev.t = (ev.t || 0) + dt;
    if (ev.t > 0.45) { game.events.splice(i, 1); continue; }
    const a = 1 - ev.t / 0.45;
    ctx.save();
    ctx.globalAlpha = a;
    if (ev.type === 'chop') {
      ctx.fillStyle = '#8a5a2b';
      for (let k = 0; k < 5; k += 1) {
        const ang = (k / 5) * Math.PI * 2 + ev.t * 4;
        ctx.beginPath();
        ctx.arc(ev.x + Math.cos(ang) * ev.t * 46, ev.y + Math.sin(ang) * ev.t * 46, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (ev.type === 'pickup' || ev.type === 'eat') {
      ctx.fillStyle = ev.type === 'pickup' ? '#ffe27a' : '#9fe870';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ev.type === 'pickup' ? '✦' : '+', ev.x, ev.y - ev.t * 30);
    } else if (ev.type === 'hit') {
      ctx.strokeStyle = '#ffe27a';
      ctx.lineWidth = 2.5;
      for (let k = 0; k < 6; k += 1) {
        const ang = (k / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(ev.x + Math.cos(ang) * 6, ev.y + Math.sin(ang) * 6);
        ctx.lineTo(ev.x + Math.cos(ang) * (12 + ev.t * 30), ev.y + Math.sin(ang) * (12 + ev.t * 30));
        ctx.stroke();
      }
    } else if (ev.type === 'build' || ev.type === 'hurt') {
      ctx.strokeStyle = ev.type === 'build' ? '#ffe27a' : '#ff5a3c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ev.x, ev.y, 10 + ev.t * 60, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function render(ctx, game, cam, dt) {
  const time = game.time;
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  ground(ctx, cam, game.world, time);
  // Draw order: pond is in the ground; then nodes, fences, fires, wolves, player.
  for (const t of game.world.trees) {
    if (t.x < cam.x - 60 || t.x > cam.x + CONFIG.view.width + 60) continue;
    if (t.y < cam.y - 80 || t.y > cam.y + CONFIG.view.height + 60) continue;
    tree(ctx, t, time);
  }
  for (const r of game.world.rocks) rock(ctx, r);
  for (const b of game.world.bushes) bush(ctx, b);
  for (const f of game.world.fibers) fibreTuft(ctx, f, time);
  for (const f of game.fences) fence(ctx, f);
  for (const f of game.fires) campfire(ctx, f, time, game.raining);
  // Wolves sorted by y so nearer ones draw over farther ones.
  const wolves = [...game.wolves].sort((a, b) => a.y - b.y);
  for (const w of wolves) wolf(ctx, w, time);
  warden(ctx, game.player, time);
  particles(ctx, game, dt);
  ctx.restore();

  // Day/night light: a dark wash whose depth follows the time of day,
  // with warm pools of light cut back in around every fire and the torch.
  const night = game.isNight ? 1 : clamp((game.timeOfDay - 0.5) / 0.12, 0, 1) * 0.9;
  const dawnGlow = clamp(1 - Math.abs(game.timeOfDay - 0.02) / 0.08, 0, 1);
  if (night > 0.02 || dawnGlow > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(10, 16, 48, ${0.52 * night})`;
    ctx.fillRect(0, 0, CONFIG.view.width, CONFIG.view.height);
    if (dawnGlow > 0) {
      const g = ctx.createLinearGradient(0, 0, CONFIG.view.width, 0);
      g.addColorStop(0, `rgba(255, 170, 90, ${0.10 * dawnGlow})`);
      g.addColorStop(1, 'rgba(255, 170, 90, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, CONFIG.view.width, CONFIG.view.height);
    }
    // Punch light back in with 'destination-out' on an offscreen-free trick:
    // draw radial gradients with 'lighter' after the wash.
    ctx.globalCompositeOperation = 'lighter';
    const lights = [];
    for (const f of game.fires) {
      lights.push([f.x - cam.x, f.y - cam.y, CONFIG.fire.lightRadius * (game.raining ? CONFIG.fire.rainShrink : 1)]);
    }
    if (game.player.torchLit) lights.push([game.player.x - cam.x, game.player.y - cam.y, CONFIG.fire.torchRadius]);
    for (const [lx, ly, lr] of lights) {
      const g = ctx.createRadialGradient(lx, ly, 8, lx, ly, lr);
      g.addColorStop(0, 'rgba(255, 190, 90, 0.5)');
      g.addColorStop(0.6, 'rgba(255, 150, 60, 0.18)');
      g.addColorStop(1, 'rgba(255, 150, 60, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // Rain streaks on top of everything, under the HUD (screen coordinates).
  weather(ctx, game, time);
}
