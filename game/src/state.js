// Game state for Moonlit Creel: one evening of fishing, 17:30 to 23:30.
// Deterministic seeded RNG so screenshot scenes render identically.

import { DAY_START_MINUTES, timePhaseAt } from './spots.js';
import { speciesById } from './species.js';

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const QUESTS = [
  { id: 'earn', text: 'Earn 120 coins from tonight\'s catch', target: 120, bonus: 40, metric: (s) => s.earnedTonight },
  { id: 'rare', text: 'Land a rare-or-better fish (3★+)', target: 1, bonus: 50, metric: (s) => s.rareTonight },
  { id: 'creel', text: 'Fill the creel with 8 fish', target: 8, bonus: 35, metric: (s) => s.caughtTonight },
  { id: 'heavy', text: 'Land a fish over 2.5 kg', target: 1, bonus: 60, metric: (s) => s.heavyTonight },
];

export function createState(seed = 1) {
  return {
    rng: makeRng(seed),
    seed,
    mode: 'aim',            // aim | charging | casting | waiting | bite | reeling | caught | log | shop | dayend
    overlayReturn: 'aim',   // where log/shop return to
    spotIndex: 3,           // start on the moonlit water for the cover view
    minutes: DAY_START_MINUTES + 95, // 19:05, sun just gone
    day: 1,
    coins: 25,
    creel: [],              // tonight's unsold fish: {speciesId, weightKg, value, trophy}
    journal: [],            // every catch ever, newest first
    gear: { rod: 0, line: 0, bait: 0, float: 0 },
    questIndex: 0,
    earnedTonight: 0,
    caughtTonight: 0,
    rareTonight: 0,
    heavyTonight: 0,
    bestTonight: null,
    questPaid: false,
    castPower: 0,           // 0..1 while charging
    castDirection: 1,
    bobber: null,           // {x, y, zone, splashAt}
    approaching: null,      // species nosing at the bait while waiting
    waitTimer: 0,
    nibbleTimer: 0,
    biteWindow: 0,
    fight: null,            // see reel.js
    lastCatch: null,
    message: '',
    messageUntil: 0,
    particles: [],
    ripples: [],
    time: 0,                // animation clock, seconds
    frozen: false,          // screenshot scenes freeze the clock
  };
}

export function timePhase(state) {
  return timePhaseAt(state.minutes);
}

export function creelValue(state) {
  return state.creel.reduce((sum, f) => sum + f.value, 0);
}

export function currentQuest(state) {
  return QUESTS[state.questIndex % QUESTS.length];
}

export function questProgress(state) {
  const q = currentQuest(state);
  return Math.min(q.metric(state), q.target);
}

export function say(state, text, seconds = 3.2) {
  state.message = text;
  state.messageUntil = state.time + seconds;
}

export function recordCatch(state, caught) {
  state.creel.push(caught);
  state.journal.unshift({ ...caught, day: state.day });
  state.caughtTonight += 1;
  const species = speciesById(caught.speciesId);
  if (species.rarity >= 3) state.rareTonight += 1;
  if (caught.weightKg >= 2.5) state.heavyTonight += 1;
  if (!state.bestTonight || caught.value > state.bestTonight.value) state.bestTonight = caught;
}

// Advance the evening clock; every cast and fight eats a little of the night.
export function advanceClock(state, minutes) {
  state.minutes += minutes;
}

export function startNextDay(state) {
  state.day += 1;
  state.minutes = DAY_START_MINUTES;
  state.creel = [];
  state.earnedTonight = 0;
  state.caughtTonight = 0;
  state.rareTonight = 0;
  state.heavyTonight = 0;
  state.bestTonight = null;
  state.questPaid = false;
  state.questIndex = (state.questIndex + 1) % QUESTS.length;
  state.mode = 'aim';
  state.bobber = null;
  state.fight = null;
}
