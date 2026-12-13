// The fight. Holding reels the fish in but winds tension up; letting go
// gives line and tension falls, but a slack line lets the hook slip.
// Fish telegraph their mood — calm (reel!), surging (let go!), diving
// (heavy, steady pressure) and leaping (ease off or it shakes free) —
// so landing a big one is about reading the fish, not mashing the button.

import { spawnRipple, spawnSplash } from './cast.js';
import { bobberYAt } from './layout.js';
import { rollCatch } from './species.js';
import { tensionCeiling } from './shop.js';
import { advanceClock, recordCatch, say } from './state.js';

const MOODS = {
  calm: { label: 'Calm — reel it in!', color: '#8fd0a0' },
  surge: { label: 'It surges — LET GO!', color: '#f28b6c' },
  dive: { label: 'It dives deep — steady pressure…', color: '#7ab8e8' },
  leap: { label: 'It leaps — ease off!', color: '#f2c14e' },
};

export function moodInfo(mood) {
  return MOODS[mood];
}

export function startFight(state, species) {
  const startX = state.bobber ? state.bobber.x : 900;
  state.fight = {
    species,
    distance: Math.max(0.35, (startX - 430) / 780), // 1 = far, 0 = at the dock
    tension: 0.45,
    stamina: 0.55 + species.strength * 0.75,
    mood: 'calm',
    moodTimer: 1.6,
    fishX: startX,
    fishY: bobberYAt(startX, state.time) + 26,
    leapHeight: 0,
    overTensionTime: 0,
    slackTime: 0,
    holding: false,
  };
  state.mode = 'reeling';
  say(state, `Hooked a ${species.name}! Hold to reel, release when it surges.`, 3.4);
}

function nextMood(state, fight) {
  const s = fight.species;
  const roll = state.rng();
  // Fight style shapes the mood deck; tired fish mostly stay calm.
  const tired = fight.stamina < 0.3;
  if (tired && roll < 0.72) return 'calm';
  if (s.fight === 'dasher') return roll < 0.42 ? 'surge' : roll < 0.62 ? 'calm' : roll < 0.82 ? 'dive' : 'leap';
  if (s.fight === 'diver') return roll < 0.45 ? 'dive' : roll < 0.68 ? 'calm' : roll < 0.88 ? 'surge' : 'leap';
  if (s.fight === 'leaper') return roll < 0.4 ? 'leap' : roll < 0.66 ? 'calm' : roll < 0.86 ? 'surge' : 'dive';
  return roll < 0.52 ? 'calm' : roll < 0.72 ? 'surge' : roll < 0.9 ? 'dive' : 'leap';
}

// Advance the fight one tick. Returns 'caught' | 'snapped' | 'slipped' | null.
export function updateFight(state, dt, holding) {
  const f = state.fight;
  if (!f) return null;
  f.holding = holding;
  const strength = f.species.strength;
  const ceiling = tensionCeiling(state);

  f.moodTimer -= dt;
  if (f.moodTimer <= 0) {
    f.mood = nextMood(state, f);
    f.moodTimer = 1.1 + state.rng() * 1.5;
    if (f.mood === 'leap') {
      f.leapHeight = 1;
      spawnSplash(state, f.fishX, bobberYAt(f.fishX, state.time), 18, 1.3);
    }
    if (f.mood === 'surge') spawnRipple(state, f.fishX, bobberYAt(f.fishX, state.time), 40);
  }

  // Tension: reeling winds it up (faster against a strong, surging fish),
  // giving line lets it fall. The rod and line you own set the ceiling.
  const moodPull = { calm: 0.55, surge: 1.9, dive: 1.25, leap: 1.05 }[f.mood];
  if (holding) {
    f.tension += dt * (0.34 + strength * 0.5) * moodPull;
    const gain = f.mood === 'calm' ? 0.16 : f.mood === 'dive' ? 0.055 : 0.02;
    f.distance -= dt * gain * (1.25 - strength * 0.55);
    f.stamina -= dt * (f.mood === 'calm' ? 0.16 : 0.07);
  } else {
    f.tension -= dt * 0.58;
    if (f.mood === 'surge') f.distance += dt * 0.11 * (0.6 + strength);
    if (f.mood === 'dive') f.distance += dt * 0.035;
    f.stamina -= dt * 0.02;
  }
  f.tension = Math.max(0, Math.min(ceiling * 1.25, f.tension));
  f.distance = Math.max(0, Math.min(1.12, f.distance));
  f.stamina = Math.max(0, f.stamina);
  if (f.leapHeight > 0) f.leapHeight = Math.max(0, f.leapHeight - dt * 1.5);

  // Failure states need a sustained mistake, not one bad frame.
  if (f.tension > ceiling) f.overTensionTime += dt; else f.overTensionTime = Math.max(0, f.overTensionTime - dt * 2);
  if (f.tension < 0.05 && f.mood !== 'calm') f.slackTime += dt; else f.slackTime = Math.max(0, f.slackTime - dt * 2);
  if (f.overTensionTime > 0.55) return endFight(state, 'snapped');
  if (f.slackTime > 2.4) return endFight(state, 'slipped');
  if (f.distance <= 0.02 || (f.stamina <= 0 && f.distance < 0.3)) return endFight(state, 'caught');

  // Fish screen position follows distance; it thrashes near the surface.
  f.fishX = 430 + f.distance * 780;
  const surfaceY = bobberYAt(f.fishX, state.time);
  const depthByMood = { calm: 20, surge: 12, dive: 74, leap: -6 }[f.mood];
  const targetY = surfaceY + depthByMood - f.leapHeight * 92;
  f.fishY += (targetY - f.fishY) * Math.min(1, dt * 6);
  if (state.rng() < dt * 2.2) spawnRipple(state, f.fishX, surfaceY, 24);
  return null;
}

function endFight(state, outcome) {
  const f = state.fight;
  advanceClock(state, 9);
  if (outcome === 'caught') {
    const caught = rollCatch(state.rng, f.species);
    recordCatch(state, caught);
    state.lastCatch = caught;
    state.mode = 'caught';
    spawnSplash(state, 430, bobberYAt(430, state.time), 22, 1.2);
  } else if (outcome === 'snapped') {
    state.mode = 'aim';
    say(state, `SNAP! The line broke — a ${f.species.name} got away. Release during surges, or buy stronger line.`, 4.2);
  } else {
    state.mode = 'aim';
    say(state, `The hook slipped — the ${f.species.name} shook free on a slack line. Keep gentle tension.`, 4.2);
  }
  state.fight = null;
  state.bobber = null;
  state.approaching = null;
  return outcome;
}
