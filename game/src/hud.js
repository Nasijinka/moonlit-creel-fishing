// HUD and panels. Big, high-contrast text that stays readable when a
// screenshot is shrunk: clock and phase, coins, creel count and value,
// tonight's quest, spot tabs, cast-power and tension bars, and the
// log / shop / catch-card / day-end panels. Panels sit over the sky and
// dock side where possible so the water stays visible.

import { STAGE } from './layout.js';
import { drawFish } from './render-fish.js';
import { moodInfo } from './reel.js';
import { GEAR, gearTier } from './shop.js';
import { SPOTS, TIME_PHASES, clockLabel } from './spots.js';
import { RARITY_COLORS, RARITY_NAMES, speciesById } from './species.js';
import { creelValue, currentQuest, questProgress, timePhase } from './state.js';

export const SPOT_TAB = { x: 14, y: 64, w: 178, h: 40, gap: 7 };
export const TOP_BUTTONS = [
  { id: 'log', label: '🧺 Creel [L]', x: 806, y: 9, w: 132, h: 38 },
  { id: 'shop', label: '🛒 Shop [B]', x: 946, y: 9, w: 128, h: 38 },
  { id: 'help', label: '? Help [H]', x: 1082, y: 9, w: 118, h: 38 },
  { id: 'sound', label: '🔊 [M]', x: 1208, y: 9, w: 58, h: 38 },
];
export const SHOP_ROW = { x: 300, y: 218, w: 680, h: 74, gap: 10 };
export const SELL_BUTTON = { x: 300, y: 560, w: 330, h: 52 };
export const CLOSE_BUTTON = { x: 650, y: 560, w: 330, h: 52 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,20,34,0.88)';
  ctx.strokeStyle = 'rgba(246,238,210,0.35)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#f2ecd8', weight = 600, align = 'left') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, state) {
  // Top bar: title, clock, coins, creel, quest.
  ctx.fillStyle = 'rgba(8,16,28,0.82)';
  ctx.fillRect(0, 0, STAGE.width, 56);
  text(ctx, '🌙 Moonlit Creel', 18, 38, 27, '#f6eed2', 800);
  const phase = TIME_PHASES[timePhase(state)].name;
  text(ctx, `Day ${state.day} · ${clockLabel(state.minutes)} ${phase}`, 278, 37, 20, '#cfe0ee', 700);
  text(ctx, `🪙 ${state.coins}`, 540, 37, 23, '#ffd94d', 800);
  text(ctx, `🧺 ${state.creel.length} fish · ${creelValue(state)}c`, 626, 37, 20, '#bfe3c8', 700);
  for (const b of TOP_BUTTONS) {
    ctx.fillStyle = 'rgba(46,64,92,0.9)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    text(ctx, b.id === 'sound' && state.muted ? '🔇 [M]' : b.label, b.x + b.w / 2, b.y + 27, 19, '#eef3f8', 700, 'center');
  }

  // Quest ribbon under the top bar, right side.
  const quest = currentQuest(state);
  const done = questProgress(state) >= quest.target;
  ctx.fillStyle = done ? 'rgba(38,84,52,0.88)' : 'rgba(10,20,34,0.72)';
  roundRect(ctx, 768, 64, 498, 40, 10);
  ctx.fill();
  text(ctx, `${done ? '✓' : '★'} ${quest.text}  ${questProgress(state)}/${quest.target}  (+${quest.bonus}c)`, 782, 90, 17, done ? '#c9f2d4' : '#f2ecd8', 700);

  // Spot tabs.
  SPOTS.forEach((spot, i) => {
    const x = SPOT_TAB.x + i * (SPOT_TAB.w + SPOT_TAB.gap);
    const active = i === state.spotIndex;
    ctx.fillStyle = active ? 'rgba(217,148,63,0.95)' : 'rgba(10,20,34,0.72)';
    roundRect(ctx, x, SPOT_TAB.y, SPOT_TAB.w, SPOT_TAB.h, 10);
    ctx.fill();
    text(ctx, `${spot.key} ${spot.name}`, x + SPOT_TAB.w / 2, SPOT_TAB.y + 26, 16, active ? '#241708' : '#dfe9f2', 800, 'center');
  });

  drawMessage(ctx, state);
  drawBottomHint(ctx, state);
  if (state.mode === 'charging') drawCastPower(ctx, state);
  if (state.mode === 'reeling' && state.fight) drawTensionBar(ctx, state);
  if (state.mode === 'bite') drawBitePrompt(ctx, state);
}

function drawMessage(ctx, state) {
  if (!state.message || state.time > state.messageUntil) return;
  ctx.font = '700 24px system-ui, sans-serif';
  const w = Math.min(980, ctx.measureText(state.message).width + 44);
  ctx.fillStyle = 'rgba(8,16,28,0.85)';
  roundRect(ctx, (STAGE.width - w) / 2, 118, w, 46, 12);
  ctx.fill();
  text(ctx, state.message, STAGE.width / 2, 149, 24, '#f6eed2', 700, 'center');
}

const HINTS = {
  aim: 'Hold SPACE / mouse to charge a cast — release to choose near, mid or far water · 1-4 change spot',
  charging: 'Release to cast! Near = small & quick · Far = deep & rare',
  waiting: 'Watch the float… small dips are nibbles. Strike only when it goes UNDER!',
  bite: 'STRIKE! Press SPACE or click NOW!',
  reeling: 'Hold to reel · release when it surges · keep tension in the green',
  caught: 'SPACE / click to keep fishing',
  log: 'L or ESC to close · B for the shop',
  shop: 'Click a row (or Q/W/E/R) to upgrade · S sells the creel · ESC closes',
  dayend: 'SPACE to start the next evening',
};

function drawBottomHint(ctx, state) {
  ctx.fillStyle = 'rgba(8,16,28,0.8)';
  ctx.fillRect(0, STAGE.height - 44, STAGE.width, 44);
  text(ctx, HINTS[state.mode] || '', STAGE.width / 2, STAGE.height - 15, 21, '#e8eef4', 700, 'center');
}

function drawCastPower(ctx, state) {
  const x = 440; const y = 618; const w = 560; const h = 30;
  panel(ctx, x - 16, y - 42, w + 32, 92);
  text(ctx, 'CAST POWER', x, y - 14, 19, '#cfe0ee', 800);
  const zones = [[0, 0.38, '#5a8c5e', 'NEAR'], [0.38, 0.72, '#c99a3f', 'MID'], [0.72, 1, '#7a5aa8', 'FAR']];
  for (const [a, b, color, label] of zones) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(x + a * w, y, (b - a) * w, h);
    ctx.globalAlpha = 1;
    text(ctx, label, x + ((a + b) / 2) * w, y + 22, 17, '#10181d', 900, 'center');
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + state.castPower * w - 3, y - 7, 6, h + 14);
  ctx.strokeStyle = 'rgba(246,238,210,0.6)';
  ctx.strokeRect(x, y, w, h);
}

function drawTensionBar(ctx, state) {
  const f = state.fight;
  const x = 400; const y = 588; const w = 640; const h = 30;
  panel(ctx, x - 16, y - 74, w + 32, 134);
  const mood = moodInfo(f.mood);
  text(ctx, `${f.species.name} — ${mood.label}`, x, y - 40, 26, mood.color, 900);
  text(ctx, 'fish stamina', x + w - 178, y + 52, 18, '#cfe0ee', 700, 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x + w - 168, y + 38, 168, 15, 7);
  ctx.fill();
  ctx.fillStyle = '#8fd0a0';
  roundRect(ctx, x + w - 168, y + 38, 168 * Math.min(1, f.stamina), 15, 7);
  ctx.fill();
  // Track: slack (blue) / safe (green) / danger (red), scaled by line ceiling.
  const ceiling = [1, 1.35, 1.75, 2.3][state.gear.line];
  const scale = (v) => x + Math.min(1, v / (ceiling * 1.18)) * w;
  ctx.fillStyle = '#3f6e9e'; ctx.fillRect(x, y, scale(0.14) - x, h);
  ctx.fillStyle = '#4d9e62'; ctx.fillRect(scale(0.14), y, scale(ceiling * 0.82) - scale(0.14), h);
  ctx.fillStyle = '#c94f3d'; ctx.fillRect(scale(ceiling * 0.82), y, x + w - scale(ceiling * 0.82), h);
  text(ctx, 'SLACK', x + 8, y + 22, 15, '#eaf4ff', 900);
  text(ctx, 'SAFE TENSION', (scale(0.14) + scale(ceiling * 0.82)) / 2, y + 22, 16, '#0e2415', 900, 'center');
  text(ctx, 'SNAP!', x + w - 8, y + 22, 15, '#ffe9e2', 900, 'right');
  const tx = scale(f.tension);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(tx, y - 10); ctx.lineTo(tx - 9, y - 24); ctx.lineTo(tx + 9, y - 24);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(tx - 2.5, y - 8, 5, h + 16);
  text(ctx, f.holding ? 'REELING…' : 'giving line', x, y + 52, 18, f.holding ? '#ffd94d' : '#9fc3e0', 800);
}

function drawBitePrompt(ctx, state) {
  const frac = Math.max(0, state.biteWindow / (state.biteTotal || 1));
  ctx.fillStyle = 'rgba(120,30,10,0.88)';
  roundRect(ctx, 490, 170, 300, 62, 14);
  ctx.fill();
  text(ctx, '🎣 BITE! STRIKE!', 640, 212, 34, '#ffe9a8', 900, 'center');
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(490, 236, 300 * frac, 8);
}

export function drawCaughtCard(ctx, state) {
  const caught = state.lastCatch;
  if (!caught) return;
  const species = speciesById(caught.speciesId);
  panel(ctx, 390, 150, 500, 400);
  text(ctx, caught.trophy ? '🏆 TROPHY CATCH!' : 'Caught!', 640, 202, 36, caught.trophy ? '#ffd94d' : '#f6eed2', 900, 'center');
  // Moonlit disc behind the fish so its colours pop.
  const disc = ctx.createRadialGradient(640, 300, 10, 640, 300, 150);
  disc.addColorStop(0, 'rgba(246,238,210,0.32)');
  disc.addColorStop(1, 'rgba(246,238,210,0)');
  ctx.fillStyle = disc;
  ctx.fillRect(470, 140, 340, 320);
  drawFish(ctx, species, 640, 300, 250, 1, state.time, { rotation: -0.08 });
  text(ctx, species.name, 640, 398, 40, RARITY_COLORS[species.rarity], 900, 'center');
  text(ctx, `${'★'.repeat(species.rarity)} ${RARITY_NAMES[species.rarity]} · ${caught.weightKg.toFixed(2)} kg · worth ${caught.value} coins`, 640, 436, 23, '#e8eef4', 700, 'center');
  wrapText(ctx, species.blurb, 640, 472, 430, 20, '#b9c9d8');
  text(ctx, `Creel: ${state.creel.length} fish · ${creelValue(state)} coins — SPACE to fish on`, 640, 528, 20, '#bfe3c8', 800, 'center');
}

function wrapText(ctx, str, cx, y, maxWidth, size, color) {
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  const words = str.split(' ');
  let line = '';
  let ly = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, cx, ly, size, color, 600, 'center');
      line = word; ly += size + 6;
    } else line = trial;
  }
  if (line) text(ctx, line, cx, ly, size, color, 600, 'center');
  return ly;
}

export function drawLogPanel(ctx, state) {
  panel(ctx, 250, 92, 780, 540);
  text(ctx, '🧺 Tonight\'s Creel & Journal', 640, 140, 34, '#f6eed2', 900, 'center');
  text(ctx, `${state.creel.length} fish in the creel · worth ${creelValue(state)} coins · ${state.caughtTonight} caught tonight`, 640, 176, 22, '#bfe3c8', 700, 'center');
  const rows = state.creel.slice(-8);
  if (rows.length === 0) {
    text(ctx, 'The creel is empty — cast a line into the moonlight!', 640, 300, 24, '#cfe0ee', 600, 'center');
  }
  rows.forEach((fish, i) => {
    const species = speciesById(fish.speciesId);
    const y = 222 + i * 44;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.09)';
    roundRect(ctx, 290, y - 30, 700, 40, 8);
    ctx.fill();
    drawFish(ctx, species, 352, y - 10, 74, 1, state.time, { phase: i });
    text(ctx, `${species.name}${fish.trophy ? ' 🏆' : ''}`, 404, y, 23, RARITY_COLORS[species.rarity], 800);
    text(ctx, `${'★'.repeat(species.rarity)}`, 640, y, 20, '#ffd94d', 700);
    text(ctx, `${fish.weightKg.toFixed(2)} kg`, 740, y, 22, '#e8eef4', 600);
    text(ctx, `${fish.value} coins`, 952, y, 22, '#ffd94d', 800, 'right');
  });
  const discovered = new Set(state.journal.map((j) => j.speciesId)).size;
  text(ctx, `Species discovered: ${discovered} / 12 · Best tonight: ${state.bestTonight ? `${speciesById(state.bestTonight.speciesId).name} (${state.bestTonight.value}c)` : '—'}`, 640, 596, 21, '#cfe0ee', 700, 'center');
}

export function drawShopPanel(ctx, state) {
  panel(ctx, 250, 92, 780, 540);
  text(ctx, '🛒 Tackle Shop', 640, 140, 34, '#f6eed2', 900, 'center');
  text(ctx, `🪙 ${state.coins} coins · creel worth ${creelValue(state)} coins (${state.creel.length} fish)`, 640, 172, 23, '#ffd94d', 800, 'center');
  if (state.settlement) {
    text(ctx, `🌙 Day ${state.settlement.day} settled: +${state.settlement.totalEarned} coins tonight${state.settlement.bonus ? ` (incl. ${state.settlement.bonus}c quest bonus)` : ''}`, 640, 200, 20, '#bfe3c8', 800, 'center');
  }
  const keys = ['Q', 'W', 'E', 'R'];
  GEAR.forEach((gear, i) => {
    const y = SHOP_ROW.y + i * (SHOP_ROW.h + SHOP_ROW.gap);
    const level = state.gear[gear.id];
    const current = gearTier(state, gear.id);
    const next = gear.tiers[level + 1];
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    roundRect(ctx, SHOP_ROW.x, y, SHOP_ROW.w, SHOP_ROW.h, 12);
    ctx.fill();
    text(ctx, `${gear.icon} ${gear.name}: ${current.name}`, SHOP_ROW.x + 22, y + 32, 25, '#f2ecd8', 800);
    text(ctx, '●'.repeat(level + 1) + '○'.repeat(gear.tiers.length - level - 1), SHOP_ROW.x + 470, y + 32, 20, '#ffd94d', 700);
    if (next) {
      const afford = state.coins >= next.price;
      text(ctx, `[${keys[i]}] ${next.name} — ${next.price}c · ${next.blurb}`, SHOP_ROW.x + 22, y + 62, 20, afford ? '#bfe3c8' : '#e8a49a', 700);
    } else {
      text(ctx, 'Best in the shop. Nothing left to upgrade.', SHOP_ROW.x + 22, y + 62, 20, '#9fc3e0', 700);
    }
  });
  ctx.fillStyle = state.creel.length ? 'rgba(46,110,66,0.95)' : 'rgba(60,70,84,0.9)';
  roundRect(ctx, SELL_BUTTON.x, SELL_BUTTON.y, SELL_BUTTON.w, SELL_BUTTON.h, 12);
  ctx.fill();
  text(ctx, `Sell creel [S]  +${creelValue(state)}c`, SELL_BUTTON.x + SELL_BUTTON.w / 2, SELL_BUTTON.y + 35, 23, '#eaffef', 900, 'center');
  ctx.fillStyle = 'rgba(46,64,92,0.95)';
  roundRect(ctx, CLOSE_BUTTON.x, CLOSE_BUTTON.y, CLOSE_BUTTON.w, CLOSE_BUTTON.h, 12);
  ctx.fill();
  text(ctx, 'Back to fishing [ESC]', CLOSE_BUTTON.x + CLOSE_BUTTON.w / 2, CLOSE_BUTTON.y + 35, 23, '#eef3f8', 800, 'center');
}

export function drawDayEndPanel(ctx, state) {
  const s = state.settlement;
  if (!s) return;
  panel(ctx, 310, 110, 660, 500);
  text(ctx, `🌙 Day ${s.day} — Lanterns Out`, 640, 168, 38, '#f6eed2', 900, 'center');
  if (s.best) {
    const species = speciesById(s.best.speciesId);
    drawFish(ctx, species, 640, 252, 210, 1, state.time, { rotation: -0.06 });
    text(ctx, `Best catch: ${species.name} · ${s.best.weightKg.toFixed(2)} kg · ${s.best.value}c`, 640, 330, 24, RARITY_COLORS[species.rarity], 800, 'center');
  } else {
    text(ctx, 'No fish tonight. The river keeps its secrets…', 640, 280, 24, '#cfe0ee', 600, 'center');
  }
  const lines = [
    `Fish caught tonight: ${s.caught}`,
    `Creel sold: ${s.fishSold} fish for ${s.creelCoins} coins`,
    `Quest "${s.questText}": ${s.questDone ? `done! +${s.bonus} coins` : 'not completed'}`,
    `Total earned tonight: ${s.totalEarned} coins`,
    `Coins in your pouch: ${s.coinsNow}`,
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 640, 386 + i * 40, 25, i === 3 ? '#ffd94d' : '#e8eef4', i === 3 ? 900 : 700, 'center');
  });
  text(ctx, 'Spend it at the shop [B], then SPACE for the next evening', 640, 588, 20, '#bfe3c8', 800, 'center');
}

export function drawHelpPanel(ctx) {
  panel(ctx, 270, 96, 740, 528);
  text(ctx, 'How to fish Moonlit Creel', 640, 148, 34, '#f6eed2', 900, 'center');
  const lines = [
    ['1 · Pick a spot', 'Keys 1-4 or click the tabs. Reeds, log, bridge and open water hold different fish.'],
    ['2 · Cast', 'Hold SPACE / mouse: the power bar sweeps. Release to land near, mid or far.'],
    ['3 · Read the float', 'Small dips are nibbles — striking scares the fish. Strike when it goes UNDER.'],
    ['4 · Fight', 'Hold to reel, release on surges and leaps. Green tension is safe; red snaps, slack slips.'],
    ['5 · Sell & upgrade', 'Shop [B]: sell the creel, buy rod / line / bait / float. Gear changes real odds.'],
    ['Evening', '17:30 → 23:30. Dusk, nightfall and deep night each wake different species.'],
    ['Quest', 'Finish tonight\'s quest (top right) for a bonus at day end.'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 196 + i * 58;
    text(ctx, head, 320, y, 23, '#ffd94d', 900);
    wrapTextLeft(ctx, body, 320, y + 28, 640, 20, '#e8eef4');
  });
}

function wrapTextLeft(ctx, str, x, y, maxWidth, size, color) {
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  const words = str.split(' ');
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) break;
    line = trial;
  }
  text(ctx, line, x, y, size, color, 600);
}
