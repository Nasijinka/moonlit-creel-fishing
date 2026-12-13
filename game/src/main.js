// Moonlit Creel — main loop and input. One evening of fishing from dusk to
// deep night: pick a spot, charge a cast, read the float, fight the fish
// on tension, fill the creel, sell at the tackle shop, beat the quest.
// Keyboard and mouse both play; everything is drawn and sounded in code.

import { ensureAudio, sounds, toggleMute } from './audio.js';
import { beginCharge, releaseCast, strike, updateBite, updateCharge, updateEffects, updateWaiting } from './cast.js';
import { CLOSE_BUTTON, SELL_BUTTON, SHOP_ROW, SPOT_TAB, TOP_BUTTONS, drawCaughtCard, drawDayEndPanel, drawHelpPanel, drawHud, drawLogPanel, drawShopPanel } from './hud.js';
import { STAGE } from './layout.js';
import { startFight, updateFight } from './reel.js';
import { drawWorld } from './render-water.js';
import { applyShotScene } from './shots.js';
import { buyNextTier, sellCreel, settleDay } from './shop.js';
import { SPOTS, DAY_END_MINUTES } from './spots.js';
import { createState, say, startNextDay } from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261213);
const state = createState(seed);
state.muted = false;
state.showHelp = false;
state.settlement = null;
if (params.get('shot')) applyShotScene(state, params.get('shot'));
else say(state, 'Welcome to Moonlit Creel. Hold SPACE to cast into the moonlight!', 5);

let holding = false;       // space / mouse held (charge, then reel)
let reelClickTimer = 0;

function openOverlay(mode) {
  if (['waiting', 'bite', 'reeling', 'charging'].includes(state.mode)) {
    say(state, 'Finish this cast first!', 2.2);
    return;
  }
  state.overlayReturn = state.mode === 'dayend' ? 'dayend' : 'aim';
  state.mode = mode;
  sounds.ui();
}

function closeOverlay() {
  state.mode = state.overlayReturn || 'aim';
  sounds.ui();
}

function endDayIfLate() {
  if (state.minutes >= DAY_END_MINUTES && ['aim', 'caught'].includes(state.mode)) {
    state.settlement = settleDay(state);
    state.mode = 'dayend';
    sounds.coin();
    return true;
  }
  return false;
}

function pressAction() {
  ensureAudio();
  if (state.showHelp) { state.showHelp = false; return; }
  switch (state.mode) {
    case 'aim':
      beginCharge(state);
      break;
    case 'waiting': {
      const result = strike(state);
      if (result === 'too-early') sounds.splash();
      break;
    }
    case 'bite': {
      const species = state.approaching;
      strike(state);
      sounds.hook();
      startFight(state, species);
      break;
    }
    case 'caught':
      state.mode = 'aim';
      if (!endDayIfLate()) say(state, 'Cast again — the night is young-ish.', 2.4);
      break;
    case 'dayend':
      startNextDay(state);
      say(state, `Day ${state.day}. A fresh evening, a new quest. Tight lines!`, 4);
      break;
    default:
      break;
  }
}

function releaseAction() {
  if (state.mode === 'charging') {
    releaseCast(state, SPOTS[state.spotIndex].name);
    sounds.cast();
    setTimeout(() => sounds.plip(), 260);
  }
}

function changeSpot(index) {
  if (['waiting', 'bite', 'reeling', 'charging'].includes(state.mode)) {
    say(state, 'Reel in before moving spot!', 2.2);
    return;
  }
  state.spotIndex = index;
  if (state.mode === 'log' || state.mode === 'shop') state.mode = 'aim';
  say(state, `${SPOTS[index].name} — ${SPOTS[index].hint}`, 4.2);
  sounds.ui();
}

function doSell() {
  const gained = sellCreel(state);
  if (gained > 0) {
    say(state, `Sold the creel for ${gained} coins.`, 3);
    sounds.coin();
  } else say(state, 'The creel is empty — nothing to sell.', 2.6);
}

function doBuy(gearId) {
  say(state, buyNextTier(state, gearId), 3.6);
  sounds.coin();
}

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  ensureAudio();
  if (key === ' ' || key === 'enter') {
    event.preventDefault();
    holding = true;
    pressAction();
  } else if (key >= '1' && key <= '4') changeSpot(Number(key) - 1);
  else if (key === 'l') state.mode === 'log' ? closeOverlay() : openOverlay('log');
  else if (key === 'b') state.mode === 'shop' ? closeOverlay() : openOverlay('shop');
  else if (key === 'h') state.showHelp = !state.showHelp;
  else if (key === 'm') { state.muted = toggleMute(); say(state, state.muted ? 'Sound off.' : 'Sound on.', 1.6); }
  else if (key === 'escape') { state.showHelp = false; if (state.mode === 'log' || state.mode === 'shop') closeOverlay(); }
  else if (state.mode === 'shop' && key === 's') doSell();
  else if (state.mode === 'shop' && key === 'q') doBuy('rod');
  else if (state.mode === 'shop' && key === 'w') doBuy('line');
  else if (state.mode === 'shop' && key === 'e') doBuy('bait');
  else if (state.mode === 'shop' && key === 'r') doBuy('float');
});

window.addEventListener('keyup', (event) => {
  if (event.key === ' ' || event.key === 'Enter') {
    holding = false;
    releaseAction();
  }
});

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * STAGE.width,
    y: ((event.clientY - rect.top) / rect.height) * STAGE.height,
  };
}
const inside = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

canvas.addEventListener('pointerdown', (event) => {
  ensureAudio();
  const p = canvasPoint(event);
  for (const b of TOP_BUTTONS) {
    if (!inside(p, b)) continue;
    if (b.id === 'log') state.mode === 'log' ? closeOverlay() : openOverlay('log');
    else if (b.id === 'shop') state.mode === 'shop' ? closeOverlay() : openOverlay('shop');
    else if (b.id === 'help') state.showHelp = !state.showHelp;
    else if (b.id === 'sound') { state.muted = toggleMute(); }
    return;
  }
  for (let i = 0; i < SPOTS.length; i++) {
    const tab = { x: SPOT_TAB.x + i * (SPOT_TAB.w + SPOT_TAB.gap), y: SPOT_TAB.y, w: SPOT_TAB.w, h: SPOT_TAB.h };
    if (inside(p, tab)) { changeSpot(i); return; }
  }
  if (state.mode === 'shop') {
    const gearIds = ['rod', 'line', 'bait', 'float'];
    for (let i = 0; i < 4; i++) {
      const row = { x: SHOP_ROW.x, y: SHOP_ROW.y + i * (SHOP_ROW.h + SHOP_ROW.gap), w: SHOP_ROW.w, h: SHOP_ROW.h };
      if (inside(p, row)) { doBuy(gearIds[i]); return; }
    }
    if (inside(p, SELL_BUTTON)) { doSell(); return; }
    if (inside(p, CLOSE_BUTTON)) { closeOverlay(); return; }
    return;
  }
  if (state.mode === 'log') { closeOverlay(); return; }
  holding = true;
  pressAction();
});

window.addEventListener('pointerup', () => {
  if (holding) {
    holding = false;
    releaseAction();
  }
});

function update(dt) {
  if (state.frozen) return;
  state.time += dt;
  updateEffects(state, dt);
  switch (state.mode) {
    case 'charging':
      updateCharge(state, dt);
      break;
    case 'waiting': {
      const before = state.nibbling;
      updateWaiting(state, dt);
      if (before <= 0 && state.nibbling > 0) sounds.nibble();
      if (state.mode === 'bite') sounds.bite();
      break;
    }
    case 'bite':
      if (updateBite(state, dt) === 'missed') sounds.splash();
      break;
    case 'reeling': {
      const outcome = updateFight(state, dt, holding);
      if (holding) {
        reelClickTimer -= dt;
        if (reelClickTimer <= 0) { sounds.reelClick(); reelClickTimer = 0.09; }
      }
      if (outcome === 'caught') {
        sounds.splash();
        sounds.caught(state.lastCatch && state.lastCatch.value >= 60);
      } else if (outcome === 'snapped') sounds.snapped();
      else if (outcome === 'slipped') sounds.splash();
      break;
    }
    default:
      break;
  }
}

function render() {
  drawWorld(ctx, state);
  drawHud(ctx, state);
  if (state.mode === 'caught') drawCaughtCard(ctx, state);
  if (state.mode === 'log') drawLogPanel(ctx, state);
  if (state.mode === 'shop') drawShopPanel(ctx, state);
  if (state.mode === 'dayend') drawDayEndPanel(ctx, state);
  if (state.showHelp) drawHelpPanel(ctx);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
