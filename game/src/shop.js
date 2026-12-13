// The tackle shop and the day-end settlement. Gear is not decoration:
// rod length moves the far zone into reach, line strength raises the
// tension ceiling, bait tempts rarer species, and a better float widens
// the bite window so the strike is easier to read.

import { creelValue, currentQuest, questProgress } from './state.js';

export const GEAR = [
  {
    id: 'rod', name: 'Rod', icon: '🎣',
    tiers: [
      { name: 'Bamboo pole', price: 0, blurb: 'Far water is a stretch.' },
      { name: 'Willow rod', price: 60, blurb: 'Casts 15% farther, softer landing.' },
      { name: 'Carbon rod', price: 160, blurb: 'Casts 30% farther, pinpoint zones.' },
      { name: 'Moonwood rod', price: 380, blurb: 'The whole river is in reach.' },
    ],
  },
  {
    id: 'line', name: 'Line', icon: '🧵',
    tiers: [
      { name: 'Twine', price: 0, blurb: 'Snaps if you bully a big fish.' },
      { name: 'Braided line', price: 55, blurb: 'Tension ceiling +35%.' },
      { name: 'Silk-core line', price: 150, blurb: 'Tension ceiling +75%.' },
      { name: 'Star-silk line', price: 340, blurb: 'Tension ceiling +130%.' },
    ],
  },
  {
    id: 'bait', name: 'Bait', icon: '🪱',
    tiers: [
      { name: 'Bread crust', price: 0, blurb: 'Commons love it. Rarities shrug.' },
      { name: 'Garden worms', price: 45, blurb: 'Rare fish take notice.' },
      { name: 'Glow grubs', price: 130, blurb: 'Night hunters home in.' },
      { name: 'Moon-moth lure', price: 300, blurb: 'Even legends turn to look.' },
    ],
  },
  {
    id: 'float', name: 'Float', icon: '🔴',
    tiers: [
      { name: 'Cork float', price: 0, blurb: 'Bites are quick; watch closely.' },
      { name: 'Painted float', price: 40, blurb: 'Bite window +40%, clearer dips.' },
      { name: 'Lantern float', price: 115, blurb: 'Bite window +85%, glows at night.' },
      { name: 'Firefly float', price: 260, blurb: 'Bite window +140%. Unmissable.' },
    ],
  },
];

export function gearTier(state, gearId) {
  const gear = GEAR.find((g) => g.id === gearId);
  return gear.tiers[state.gear[gearId]];
}

export function castReach(state) {
  return [0.82, 0.94, 1.06, 1.18][state.gear.rod];
}

export function tensionCeiling(state) {
  return [1.0, 1.35, 1.75, 2.3][state.gear.line];
}

export function biteWindowSeconds(state) {
  return 0.85 * [1, 1.4, 1.85, 2.4][state.gear.float];
}

// Sell every fish in the creel. Returns the coins gained (0 if empty).
export function sellCreel(state) {
  const gained = creelValue(state);
  if (gained > 0) {
    state.coins += gained;
    state.earnedTonight += gained;
    state.creel = [];
  }
  return gained;
}

// Buy the next tier of a gear line. Returns a message for the player.
export function buyNextTier(state, gearId) {
  const gear = GEAR.find((g) => g.id === gearId);
  const level = state.gear[gearId];
  if (level >= gear.tiers.length - 1) return `Your ${gear.name.toLowerCase()} is already the best in the shop.`;
  const next = gear.tiers[level + 1];
  if (state.coins < next.price) return `Not enough coins for the ${next.name} (${next.price}). Sell some fish first!`;
  state.coins -= next.price;
  state.gear[gearId] = level + 1;
  return `${next.name} bought for ${next.price} coins. ${next.blurb}`;
}

// Day-end settlement: sell the creel, pay the quest bonus if earned, and
// summarise the evening. Mutates state; returns the summary for display.
export function settleDay(state) {
  const fishSold = state.creel.length;
  const creelCoins = sellCreel(state);
  const quest = currentQuest(state);
  const questDone = questProgress(state) >= quest.target;
  let bonus = 0;
  if (questDone && !state.questPaid) {
    bonus = quest.bonus;
    state.coins += bonus;
    state.earnedTonight += bonus;
    state.questPaid = true;
  }
  return {
    day: state.day,
    caught: state.caughtTonight,
    fishSold,
    creelCoins,
    questText: quest.text,
    questDone,
    bonus,
    totalEarned: state.earnedTonight,
    best: state.bestTonight,
    coinsNow: state.coins,
  };
}
