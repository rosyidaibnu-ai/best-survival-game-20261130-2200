// Emberwild — the HUD: health and hunger bars, the day counter with a
// day/night dial, the score, the inventory strip and the context line. It is
// drawn in the same warm, hand-painted palette as the world so the whole
// screen reads as one game, even when the screenshot is shrunk.
import { CONFIG } from './config.js';
import { clamp } from './random.js';

const INK = '#2b1d12';
const PARCH = 'rgba(245, 230, 200, 0.92)';
const PARCH_EDGE = '#8a6b45';

function bar(ctx, x, y, w, h, frac, fill, label, icon) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 14, 8, 0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, Math.max(0, (w - 4) * clamp(frac, 0, 1)), h - 4, (h - 4) / 2);
  ctx.fill();
  ctx.strokeStyle = PARCH_EDGE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.stroke();
  ctx.fillStyle = '#fff8e8';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(icon, x + 10, y + h / 2 + 0.5);
  ctx.fillStyle = INK;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(label, x + 30, y + h / 2 + 0.5);
  ctx.restore();
}

function dial(ctx, cx, cy, r, timeOfDay, day) {
  // A small sun/moon dial: the marker travels the arc from dawn to dawn.
  ctx.save();
  ctx.fillStyle = 'rgba(20, 14, 8, 0.55)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PARCH_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  const a = Math.PI + timeOfDay * Math.PI * 2;
  const mx = cx + Math.cos(a) * (r - 8);
  const my = cy + Math.sin(a) * (r - 8);
  const isDay = timeOfDay < CONFIG.dayFraction;
  ctx.fillStyle = isDay ? '#ffd94d' : '#e8ecff';
  ctx.beginPath();
  ctx.arc(mx, my, 7, 0, Math.PI * 2);
  ctx.fill();
  if (!isDay) {
    ctx.fillStyle = 'rgba(20, 14, 8, 0.55)';
    ctx.beginPath();
    ctx.arc(mx - 3, my - 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff8e8';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Day ${day}`, cx, cy + r + 16);
  ctx.restore();
}

export function drawHud(ctx, game) {
  const p = game.player;
  const W = CONFIG.view.width;
  ctx.save();
  ctx.textAlign = 'left';
  // Health + hunger, top left.
  bar(ctx, 18, 16, 210, 22, p.health / CONFIG.player.maxHealth, '#d94f3d', `${Math.ceil(p.health)}`, '♥');
  bar(ctx, 18, 44, 210, 22, p.hunger / CONFIG.player.maxHunger, '#e8963c', `${Math.ceil(p.hunger)}`, '◉');
  // Day dial, top centre.
  dial(ctx, W / 2, 34, 24, game.timeOfDay, game.day);
  // Score, top right.
  ctx.fillStyle = 'rgba(20, 14, 8, 0.55)';
  ctx.beginPath();
  ctx.roundRect(W - 218, 16, 200, 50, 10);
  ctx.fill();
  ctx.strokeStyle = PARCH_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff8e8';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Wolves repelled: ${game.wolvesRepelled}`, W - 204, 33);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(game.isNight ? 'Night — stay by the fire' : 'Day — gather and build', W - 204, 54);

  // Inventory strip, bottom centre.
  const items = [
    ['🪵', 'wood', 'Wood'],
    ['🪨', 'stone', 'Stone'],
    ['🌿', 'fiber', 'Fibre'],
    ['🫐', 'berry', 'Berries'],
    ['🍲', 'meal', 'Meals'],
    ['🔥', 'torch', 'Torches'],
  ];
  const slot = 62;
  const totalW = items.length * slot + 10;
  const x0 = (W - totalW) / 2;
  const y0 = CONFIG.view.height - 66;
  ctx.fillStyle = 'rgba(20, 14, 8, 0.55)';
  ctx.beginPath();
  ctx.roundRect(x0, y0, totalW, 54, 10);
  ctx.fill();
  ctx.strokeStyle = PARCH_EDGE;
  ctx.stroke();
  items.forEach(([icon, key, name], i) => {
    const x = x0 + 5 + i * slot;
    ctx.fillStyle = 'rgba(245, 230, 200, 0.16)';
    ctx.beginPath();
    ctx.roundRect(x, y0 + 5, 54, 44, 8);
    ctx.fill();
    ctx.font = '20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(icon, x + 27, y0 + 22);
    ctx.fillStyle = '#fff8e8';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(String(p.inv[key] || 0), x + 27, y0 + 41);
    ctx.fillStyle = 'rgba(255, 248, 232, 0.75)';
    ctx.font = '9px system-ui, sans-serif';
    ctx.fillText(name, x + 27, y0 + 52);
  });

  // Crafting hints, bottom right.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(20, 14, 8, 0.55)';
  ctx.beginPath();
  ctx.roundRect(W - 268, CONFIG.view.height - 132, 250, 58, 10);
  ctx.fill();
  ctx.fillStyle = '#fff8e8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('1 Campfire (5🪵 3🪨)   2 Torch (2🪵 1🌿)', W - 30, CONFIG.view.height - 112);
  ctx.fillText('3 Fence (4🪵)   4 Meal (3🫐 by fire)', W - 30, CONFIG.view.height - 94);
  ctx.fillText('Q eat berry · F eat meal · M mute · P pause', W - 30, CONFIG.view.height - 76);

  // Context prompt, above the inventory.
  if (game.contextLine) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px system-ui, sans-serif';
    const tw = ctx.measureText(game.contextLine).width;
    ctx.fillStyle = PARCH;
    ctx.beginPath();
    ctx.roundRect(W / 2 - tw / 2 - 12, CONFIG.view.height - 108, tw + 24, 28, 14);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillText(game.contextLine, W / 2, CONFIG.view.height - 93);
  }

  // Toast message, centre.
  if (game.toastText && game.toastT > 0) {
    ctx.textAlign = 'center';
    ctx.globalAlpha = clamp(game.toastT, 0, 1);
    ctx.font = 'bold 16px system-ui, sans-serif';
    const tw = ctx.measureText(game.toastText).width;
    ctx.fillStyle = PARCH;
    ctx.beginPath();
    ctx.roundRect(W / 2 - tw / 2 - 14, 84, tw + 28, 30, 15);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillText(game.toastText, W / 2, 100);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
