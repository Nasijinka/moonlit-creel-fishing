// Casting and bite-reading. Hold to charge (the power bar sweeps back and
// forth, so timing picks the depth zone), release to cast. Then watch the
// float: small dips are nibbles — striking early scares the fish — and the
// real bite drags the float under with a ring and an exclamation mark.

import { bobberYAt, castLandingX, zoneForPower } from './layout.js';
import { pickBitingSpecies } from './species.js';
import { biteWindowSeconds, castReach } from './shop.js';
import { advanceClock, say, timePhase } from './state.js';

export function beginCharge(state) {
  state.mode = 'charging';
  state.castPower = 0;
  state.castDirection = 1;
}

export function updateCharge(state, dt) {
  state.castPower += state.castDirection * dt * 0.85;
  if (state.castPower >= 1) { state.castPower = 1; state.castDirection = -1; }
  if (state.castPower <= 0) { state.castPower = 0; state.castDirection = 1; }
}

export function releaseCast(state, spotName) {
  const power = state.castPower;
  const zone = zoneForPower(power);
  const x = castLandingX(power, castReach(state));
  state.bobber = { x, y: bobberYAt(x, state.time), zone, landedAt: state.time };
  state.mode = 'waiting';
  state.approaching = pickBitingSpecies(state.rng, state.spotIndex, zone, timePhase(state), state.gear.bait);
  // Better bait also means a shorter wait; rarer fish circle longer.
  const patience = 2.2 + state.rng() * 3.4 + state.approaching.rarity * 0.55 - state.gear.bait * 0.35;
  state.waitTimer = Math.max(1.4, patience);
  state.nibbleTimer = 0.9 + state.rng() * 1.2;
  state.nibbling = 0;
  advanceClock(state, 6);
  spawnRipple(state, x, state.bobber.y, 26);
  spawnSplash(state, x, state.bobber.y, 10);
  const zoneNames = ['near water', 'mid water', 'the far deep'];
  say(state, `Cast into ${zoneNames[zone]} at ${spotName}. Watch the float…`, 2.6);
  return zone;
}

export function updateWaiting(state, dt) {
  if (!state.bobber) return;
  state.bobber.y = bobberYAt(state.bobber.x, state.time) + (state.nibbling > 0 ? Math.sin(state.time * 26) * 4 + 5 : 0);
  state.waitTimer -= dt;
  state.nibbleTimer -= dt;
  if (state.nibbleTimer <= 0 && state.waitTimer > 0.7) {
    // A teasing nibble: the float dips and rings spread, but striking now
    // pulls the bait away from the fish.
    state.nibbling = 0.45;
    state.nibbleTimer = 1.1 + state.rng() * 1.6;
    spawnRipple(state, state.bobber.x, state.bobber.y, 15);
  }
  if (state.nibbling > 0) state.nibbling -= dt;
  if (state.waitTimer <= 0) startBite(state);
}

export function startBite(state) {
  state.mode = 'bite';
  state.biteWindow = biteWindowSeconds(state);
  state.biteTotal = state.biteWindow;
  if (state.bobber) {
    state.bobber.y += 16; // dragged under
    spawnRipple(state, state.bobber.x, state.bobber.y, 34);
    spawnSplash(state, state.bobber.x, state.bobber.y, 14);
  }
}

// Returns 'hooked' | 'too-early' | 'missed' | null for the strike input.
export function strike(state) {
  if (state.mode === 'bite') return 'hooked';
  if (state.mode === 'waiting') {
    state.mode = 'aim';
    state.bobber = null;
    state.approaching = null;
    say(state, 'Too early — that was only a nibble. The fish bolted!', 3);
    return 'too-early';
  }
  return null;
}

export function updateBite(state, dt) {
  state.biteWindow -= dt;
  if (state.bobber) state.bobber.y = bobberYAt(state.bobber.x, state.time) + 16 + Math.sin(state.time * 30) * 3;
  if (state.biteWindow <= 0) {
    state.mode = 'aim';
    state.bobber = null;
    state.approaching = null;
    say(state, 'It spat the hook. Strike the moment the float goes under!', 3.2);
    return 'missed';
  }
  return null;
}

export function spawnRipple(state, x, y, maxRadius) {
  state.ripples.push({ x, y, radius: 4, maxRadius, born: state.time });
}

export function spawnSplash(state, x, y, count, power = 1) {
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (state.rng() - 0.5) * 1.5;
    const speed = (60 + state.rng() * 130) * power;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      born: state.time, life: 0.55 + state.rng() * 0.4,
      size: 1.6 + state.rng() * 2.6,
    });
  }
}

export function updateEffects(state, dt) {
  state.ripples = state.ripples.filter((r) => {
    r.radius += dt * 42;
    return r.radius < r.maxRadius;
  });
  state.particles = state.particles.filter((p) => {
    p.vy += 520 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    return state.time - p.born < p.life;
  });
}
