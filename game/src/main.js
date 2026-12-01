// Emberwild — the loop: one requestAnimationFrame, a fixed clock, a camera
// that follows the warden, and three screens (title, playing, game over).
// With ?shot=<name>&seed=1 in the URL it stages a screenshot scene instead
// of the title screen and raises window.__shotReady when the frame is set.
import { CONFIG } from './config.js';
import { clamp, mulberry32 } from './random.js';
import { makeWorld, nearestNode } from './world.js';
import { makeInput } from './input.js';
import { makePlayer, updatePlayer } from './player.js';
import { updateWolves, spawnNightWolves } from './creatures.js';
import { render } from './render.js';
import { drawHud } from './hud.js';
import { makeAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.view.width;
canvas.height = CONFIG.view.height;
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '20261130') || 20261130;

const input = makeInput(canvas);
const audio = makeAudio();

function newGame() {
  const game = {
    world: makeWorld(seed),
    player: makePlayer(CONFIG.world.width / 2, CONFIG.world.height / 2),
    wolves: [], fires: [], fences: [], embers: [], events: [],
    day: 1, timeOfDay: 0.22, time: 0, isNight: false,
    raining: false, rainT: 0, rainLeft: 0,
    wolvesRepelled: 0, toastText: '', toastT: 0,
    contextLine: '', audio,
    nightSpawned: false,
    cam: { x: 0, y: 0 },
    toast(msg) { this.toastText = msg; this.toastT = 3; },
  };
  return game;
}

let game = newGame();
let screen = 'title'; // title | playing | over
let paused = false;
let shotReady = false;
let overReason = '';
const rng = mulberry32(seed + 99);

function updateClock(g, dt) {
  g.time += dt;
  g.timeOfDay += dt / CONFIG.dayLengthSec;
  if (g.timeOfDay >= 1) {
    g.timeOfDay -= 1;
    g.day += 1;
    g.nightSpawned = false;
    g.toast(`Day ${g.day} — the valley wakes`);
    g.audio.dawn();
  }
  const wasNight = g.isNight;
  g.isNight = g.timeOfDay >= CONFIG.dayFraction;
  if (g.isNight && !wasNight) {
    g.toast('Night falls — the gloomwolves are coming');
  }
  if (g.isNight && !g.nightSpawned) {
    g.nightSpawned = true;
    spawnNightWolves(g, rng);
  }
}

function updateRain(g, dt) {
  if (g.raining) {
    g.rainLeft -= dt;
    if (g.rainLeft <= 0) g.raining = false;
  } else {
    g.rainT += dt;
    if (g.rainT > 1 / CONFIG.rain.chancePerSec && rng() < 0.5) {
      g.raining = true;
      g.rainT = 0;
      g.rainLeft = CONFIG.rain.minDurationSec + rng() * (CONFIG.rain.maxDurationSec - CONFIG.rain.minDurationSec);
    } else if (g.rainT > 1 / CONFIG.rain.chancePerSec) {
      g.rainT = 0;
    }
  }
}

function updateContext(g) {
  const p = g.player;
  const node = nearestNode(g.world, p.x, p.y, CONFIG.player.attackRange + 30);
  if (node) {
    const verbs = { tree: 'Chop the pine', rock: 'Mine the stone', bush: 'Pick the berries', fiber: 'Pull the fibre' };
    g.contextLine = `E / click — ${verbs[node.kind]} (${node.hits} hit${node.hits > 1 ? 's' : ''} left)`;
    return;
  }
  const nearWolf = g.wolves.find((w) => !w.dead && Math.hypot(w.x - p.x, w.y - p.y) < 130);
  if (nearWolf) {
    g.contextLine = 'A gloomwolf! Click to strike — firelight holds them back';
    return;
  }
  if (g.fires.length === 0 && (p.inv.wood >= 5 && p.inv.stone >= 3)) {
    g.contextLine = 'Press 1 to build a campfire before dark';
    return;
  }
  g.contextLine = '';
}

function updateGame(g, dt, inp) {
  updateClock(g, dt);
  updateRain(g, dt);
  updatePlayer(g, dt, inp, g.cam);
  updateWolves(g, dt);
  updateContext(g);
  if (g.toastT > 0) g.toastT -= dt;
  const nearFire = g.fires.some((f) => Math.hypot(f.x - g.player.x, f.y - g.player.y) < CONFIG.fire.lightRadius);
  g.audio.crackle(dt, nearFire);
  // Camera follows the warden, clamped to the world.
  g.cam.x = clamp(g.player.x - CONFIG.view.width / 2, 0, CONFIG.world.width - CONFIG.view.width);
  g.cam.y = clamp(g.player.y - CONFIG.view.height / 2, 0, CONFIG.world.height - CONFIG.view.height);
  if (g.player.health <= 0) {
    screen = 'over';
    overReason = `The valley keeps your fire — you survived ${g.day - 1} night${g.day - 1 === 1 ? '' : 's'} and repelled ${g.wolvesRepelled} gloomwolves.`;
  }
}

function drawTitle() {
  ctx.save();
  ctx.fillStyle = '#1d2b16';
  ctx.fillRect(0, 0, CONFIG.view.width, CONFIG.view.height);
  // A painted backdrop: layered hills and a big low sun.
  const g = ctx.createLinearGradient(0, 0, 0, CONFIG.view.height);
  g.addColorStop(0, '#f7c873');
  g.addColorStop(0.55, '#e08a4e');
  g.addColorStop(1, '#3d5a2e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CONFIG.view.width, CONFIG.view.height);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(1020, 190, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e4a24';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.quadraticCurveTo(320, 380, 640, 500);
  ctx.quadraticCurveTo(960, 610, 1280, 470);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#243d1d';
  ctx.beginPath();
  ctx.moveTo(0, 600);
  ctx.quadraticCurveTo(400, 500, 800, 590);
  ctx.quadraticCurveTo(1080, 650, 1280, 580);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  // Pine silhouettes.
  ctx.fillStyle = '#1d3315';
  for (let i = 0; i < 14; i += 1) {
    const x = 40 + i * 92 + (i % 3) * 22;
    const h = 90 + (i % 4) * 26;
    ctx.beginPath();
    ctx.moveTo(x, 720 - h);
    ctx.lineTo(x + 26, 720 - h - 46);
    ctx.lineTo(x + 52, 720 - h);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + 22, 720 - h + 4, 8, h);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d0';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('EMBERWILD', CONFIG.view.width / 2, 190);
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Gather by day. Build before dark. Survive the night.', CONFIG.view.width / 2, 240);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#fff8e8';
  ctx.fillText('WASD move · Shift sprint · Click / Space gather & strike · E interact', CONFIG.view.width / 2, 330);
  ctx.fillText('1 campfire · 2 torch · 3 fence · 4 cook a meal · Q eat berry · F eat meal', CONFIG.view.width / 2, 358);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('Click or press Enter to begin', CONFIG.view.width / 2, 430);
  ctx.restore();
}

function drawGameOver() {
  ctx.save();
  ctx.fillStyle = 'rgba(12, 10, 16, 0.72)';
  ctx.fillRect(0, 0, CONFIG.view.width, CONFIG.view.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d0';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('The fire goes out', CONFIG.view.width / 2, 280);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(overReason, CONFIG.view.width / 2, 330);
  ctx.fillStyle = '#fff8e8';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R to try again', CONFIG.view.width / 2, 400);
  ctx.restore();
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;

  if (shotName) {
    if (!shotReady) {
      // Stage the scene once, then hold the frame for the screenshot.
      game = stageShot(shotName, updateGame);
      game.cam.x = clamp(game.player.x - CONFIG.view.width / 2, 0, CONFIG.world.width - CONFIG.view.width);
      game.cam.y = clamp(game.player.y - CONFIG.view.height / 2, 0, CONFIG.world.height - CONFIG.view.height);
      shotReady = true;
      window.__shotReady = true;
    }
    render(ctx, game, game.cam, 0);
    drawHud(ctx, game);
    return;
  }

  if (screen === 'title') {
    drawTitle();
    if (input.consumeClick() || input.consume('Enter')) {
      screen = 'playing';
      statusEl.textContent = 'Emberwild: gather wood, stone, fibre and berries; build a campfire before night.';
      audio.ensure();
    }
    return;
  }
  if (screen === 'over') {
    render(ctx, game, game.cam, dt);
    drawHud(ctx, game);
    drawGameOver();
    if (input.consume('KeyR')) {
      game = newGame();
      screen = 'playing';
    }
    return;
  }
  // Playing.
  if (input.consume('KeyP') || input.consume('Escape')) paused = !paused;
  if (!paused) updateGame(game, dt, input);
  render(ctx, game, game.cam, dt);
  drawHud(ctx, game);
  if (paused) {
    ctx.save();
    ctx.fillStyle = 'rgba(12, 10, 16, 0.55)';
    ctx.fillRect(0, 0, CONFIG.view.width, CONFIG.view.height);
    ctx.fillStyle = '#fff3d0';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused', CONFIG.view.width / 2, CONFIG.view.height / 2);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('P to resume', CONFIG.view.width / 2, CONFIG.view.height / 2 + 36);
    ctx.restore();
  }
  if (game.player.health > 0) {
    statusEl.textContent = `Day ${game.day} — health ${Math.ceil(game.player.health)}, hunger ${Math.ceil(game.player.hunger)}`;
  }
}

requestAnimationFrame(frame);
