// Deterministic screenshot scenes (?shot=cover|reel|log|shop&seed=N).
// Each scene is built from the real game state and rendered by the real
// renderer — no mock-ups — with the animation clock frozen so the same
// seed always produces the same frame.

import { bobberYAt } from './layout.js';
import { startFight } from './reel.js';
import { settleDay } from './shop.js';
import { speciesById } from './species.js';
import { recordCatch, say } from './state.js';

function stockCreel(state) {
  const catches = [
    { speciesId: 'sunscale', weightKg: 0.52, value: 12, trophy: false },
    { speciesId: 'reedling', weightKg: 0.31, value: 8, trophy: false },
    { speciesId: 'dusk-trout', weightKg: 1.24, value: 34, trophy: false },
    { speciesId: 'bridgebream', weightKg: 0.96, value: 17, trophy: false },
    { speciesId: 'emberkoi', weightKg: 1.68, value: 132, trophy: true },
    { speciesId: 'nightcarp', weightKg: 3.1, value: 44, trophy: false },
  ];
  for (const c of catches) recordCatch(state, c);
}

export function applyShotScene(state, shot) {
  state.frozen = true;
  state.time = 12.4;
  state.coins = 148;
  state.gear = { rod: 1, line: 1, bait: 1, float: 2 };

  if (shot === 'cover') {
    // The complete fishing picture: line in moonlit water, a prized fish
    // circling the glowing float, creel already holding tonight's catch.
    state.spotIndex = 3;
    state.minutes = 20 * 60 + 5;
    stockCreel(state);
    state.mode = 'waiting';
    state.bobber = { x: 968, y: bobberYAt(968, state.time), zone: 2, landedAt: state.time };
    state.approaching = speciesById('emberkoi');
    state.nibbling = 0.3;
    state.ripples = [
      { x: 968, y: state.bobber.y, radius: 20, maxRadius: 60, born: state.time },
      { x: 968, y: state.bobber.y, radius: 38, maxRadius: 80, born: state.time },
    ];
    say(state, 'Something big is circling the float…', 99);
  } else if (shot === 'reel') {
    // Mid-fight: a leaping dusk trout, bent rod, tension in the green.
    state.spotIndex = 2;
    state.minutes = 19 * 60 + 42;
    stockCreel(state);
    state.bobber = { x: 880, y: bobberYAt(880, state.time), zone: 1, landedAt: state.time };
    startFight(state, speciesById('dusk-trout'));
    state.fight.distance = 0.52;
    state.fight.tension = 0.78;
    state.fight.stamina = 0.62;
    state.fight.mood = 'leap';
    state.fight.holding = true;
    state.fight.fishX = 812;
    state.fight.fishY = bobberYAt(812, state.time) - 86;
    state.fight.leapHeight = 0.9;
    say(state, 'Hooked a Dusk Trout! Hold to reel, release when it surges.', 99);
  } else if (shot === 'log') {
    state.spotIndex = 0;
    state.minutes = 21 * 60 + 18;
    stockCreel(state);
    state.mode = 'log';
    say(state, '', 0);
  } else if (shot === 'shop') {
    // Day-end settlement inside the shop view: the evening's total value.
    state.spotIndex = 1;
    state.minutes = 23 * 60 + 30;
    stockCreel(state);
    state.settlement = settleDay(state);
    state.mode = 'shop';
    say(state, '', 0); // the settlement line lives inside the shop panel
  }
  return state;
}
