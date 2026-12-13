// The twelve fish of Moonlit Creel. Every species has its own body plan
// (length, depth, fin and tail shape), colours, favourite water, favourite
// hour, depth zone, fight style and market value, so where and when you cast
// — and how far — genuinely changes what bites.
//
// fight: 'steady' pulls evenly, 'dasher' makes sudden runs, 'diver' sounds
// deep and heavy, 'leaper' jumps and shakes the hook loose if you hold on.
// zone: 0 = near bank, 1 = mid water, 2 = far / deep. time: 0 dusk, 1 nightfall, 2 deep night.

export const SPECIES = [
  { id: 'reedling', name: 'Reedling', latin: 'small reed perch', spots: [0], zone: 0, time: [0, 1], rarity: 1, baseValue: 6, weightKg: [0.1, 0.4], fight: 'steady', strength: 0.25,
    body: { len: 0.62, depth: 0.42, tail: 'fork', fin: 'spiky', snout: 'round' }, colors: { back: '#4d7c4f', belly: '#d9e6b8', stripe: '#2e5233', fin: '#e8b64c' }, blurb: 'A bold little perch that haunts the reed edge at dusk.' },
  { id: 'sunscale', name: 'Sunscale', latin: 'golden dace', spots: [0, 3], zone: 1, time: [0], rarity: 1, baseValue: 9, weightKg: [0.2, 0.7], fight: 'dasher', strength: 0.35,
    body: { len: 0.78, depth: 0.34, tail: 'fork', fin: 'soft', snout: 'pointed' }, colors: { back: '#c98a2e', belly: '#f7e3ae', stripe: '#a86a1d', fin: '#f2c14e' }, blurb: 'Catches the last light; gone once true dark falls.' },
  { id: 'mudwhisker', name: 'Mudwhisker', latin: 'bottom catfish', spots: [1], zone: 2, time: [1, 2], rarity: 2, baseValue: 22, weightKg: [0.8, 2.6], fight: 'diver', strength: 0.65,
    body: { len: 0.95, depth: 0.36, tail: 'round', fin: 'soft', snout: 'flat', whiskers: true }, colors: { back: '#4a4238', belly: '#b8a88e', stripe: '#332c24', fin: '#6b5d4a' }, blurb: 'Sleeps under the sunken log all day, feeds by smell at night.' },
  { id: 'logperch', name: 'Log Perch', latin: 'timber perch', spots: [1, 0], zone: 1, time: [0, 1], rarity: 1, baseValue: 11, weightKg: [0.3, 0.9], fight: 'steady', strength: 0.4,
    body: { len: 0.7, depth: 0.44, tail: 'fork', fin: 'spiky', snout: 'round' }, colors: { back: '#5d6e46', belly: '#e3e0b8', stripe: '#3c4a2c', fin: '#d97b3f' }, blurb: 'Ambushes fry from the shadow side of drowned timber.' },
  { id: 'bridgebream', name: 'Bridge Bream', latin: 'arch bream', spots: [2], zone: 1, time: [0, 1, 2], rarity: 1, baseValue: 13, weightKg: [0.4, 1.2], fight: 'steady', strength: 0.45,
    body: { len: 0.72, depth: 0.58, tail: 'fork', fin: 'soft', snout: 'round' }, colors: { back: '#5b7186', belly: '#dfe6ea', stripe: '#41566a', fin: '#8fa8ba' }, blurb: 'A deep-bodied school fish that mills under the stone arch.' },
  { id: 'archpike', name: 'Arch Pike', latin: 'bridge pike', spots: [2, 1], zone: 2, time: [0, 1], rarity: 3, baseValue: 38, weightKg: [1.2, 3.8], fight: 'dasher', strength: 0.8,
    body: { len: 1.25, depth: 0.26, tail: 'fork', fin: 'soft', snout: 'long' }, colors: { back: '#3f5a44', belly: '#cfd8b4', stripe: '#e8e4c8', fin: '#7a8c5a' }, blurb: 'Lies like a sunken branch under the bridge, then explodes.' },
  { id: 'moonminnow', name: 'Moon Minnow', latin: 'silver minnow', spots: [3, 0], zone: 0, time: [1, 2], rarity: 1, baseValue: 7, weightKg: [0.05, 0.2], fight: 'leaper', strength: 0.2,
    body: { len: 0.55, depth: 0.3, tail: 'fork', fin: 'soft', snout: 'pointed' }, colors: { back: '#8fa3b8', belly: '#f2f5f7', stripe: '#c8d6e2', fin: '#d7e5ef' }, blurb: 'Rises in silver clouds where the moonlight touches open water.' },
  { id: 'nightcarp', name: 'Night Carp', latin: 'deepwater carp', spots: [3, 1], zone: 2, time: [1, 2], rarity: 2, baseValue: 30, weightKg: [1.5, 4.5], fight: 'diver', strength: 0.75,
    body: { len: 1.05, depth: 0.46, tail: 'round', fin: 'soft', snout: 'round', whiskers: true }, colors: { back: '#6e5636', belly: '#e0c896', stripe: '#54401f', fin: '#a8824e' }, blurb: 'Slow, heavy, and worth the wait — if your line holds.' },
  { id: 'emberkoi', name: 'Ember Koi', latin: 'ember carp', spots: [0, 2], zone: 1, time: [0, 2], rarity: 4, baseValue: 85, weightKg: [0.9, 2.2], fight: 'leaper', strength: 0.7,
    body: { len: 0.95, depth: 0.4, tail: 'flowing', fin: 'flowing', snout: 'round', whiskers: true }, colors: { back: '#e8e2d4', belly: '#faf6ea', stripe: '#d9542b', fin: '#f2a65a' }, blurb: 'A escaped ornamental, glowing like a coal in dark water.' },
  { id: 'glass-eel', name: 'Glass Eel', latin: 'translucent eel', spots: [1, 2], zone: 2, time: [2], rarity: 3, baseValue: 46, weightKg: [0.4, 1.1], fight: 'dasher', strength: 0.6,
    body: { len: 1.35, depth: 0.16, tail: 'pointed', fin: 'soft', snout: 'pointed' }, colors: { back: '#7fb3a8', belly: '#e4f2ec', stripe: '#a8d4c8', fin: '#bfe0d4' }, blurb: 'Nearly invisible; only its shadow gives it away after midnight.' },
  { id: 'starsturgeon', name: 'Star Sturgeon', latin: 'spotted sturgeon', spots: [3], zone: 2, time: [2], rarity: 5, baseValue: 160, weightKg: [3.0, 7.5], fight: 'diver', strength: 1.0,
    body: { len: 1.4, depth: 0.3, tail: 'shark', fin: 'spiky', snout: 'long', whiskers: true }, colors: { back: '#3c4458', belly: '#c9cfda', stripe: '#e8ecf4', fin: '#5a657e' }, blurb: 'The old one. Spotted like the sky, strong as the current.' },
  { id: 'dusk-trout', name: 'Dusk Trout', latin: 'evening trout', spots: [2, 3], zone: 1, time: [0, 1], rarity: 2, baseValue: 26, weightKg: [0.5, 1.6], fight: 'leaper', strength: 0.6,
    body: { len: 0.92, depth: 0.34, tail: 'fork', fin: 'soft', snout: 'pointed' }, colors: { back: '#4f6e63', belly: '#f0e2c8', stripe: '#c96f4a', fin: '#7d9c8a' }, blurb: 'Rises to evening flies in the bridge current, jumps when hooked.' },
];

export const RARITY_NAMES = ['', 'common', 'uncommon', 'rare', 'prized', 'legendary'];
export const RARITY_COLORS = ['', '#b8c4c0', '#8fd0a0', '#7ab8e8', '#c99ae8', '#f2c14e'];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Pick which fish is nosing at the bait. Spot, depth zone, hour and bait
// quality all shift the odds; a mismatched cast mostly draws curious commons.
export function pickBitingSpecies(rng, spotIndex, zone, timePhase, baitLevel) {
  const weights = SPECIES.map((s) => {
    let w = Math.pow(0.33, s.rarity - 1) * 100;
    if (s.spots.includes(spotIndex)) w *= 4.5; else w *= 0.12;
    if (s.zone === zone) w *= 3; else if (Math.abs(s.zone - zone) === 1) w *= 1.1; else w *= 0.25;
    if (s.time.includes(timePhase)) w *= 2.8; else w *= 0.3;
    if (s.rarity >= 3) w *= 1 + baitLevel * 0.4; // better bait tempts rarer fish
    return w;
  });
  let total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

// A caught fish: size rolls within the species range, value follows size,
// and a rare "trophy" roll (top 8% of size) pays double and gets a star.
export function rollCatch(rng, species) {
  const [lo, hi] = species.weightKg;
  const t = Math.pow(rng(), 1.35); // most fish are modest, giants are earned
  const weightKg = lo + (hi - lo) * t;
  const trophy = t > 0.92;
  const value = Math.max(1, Math.round(species.baseValue * (0.55 + t * 1.15) * (trophy ? 2 : 1)));
  return { speciesId: species.id, weightKg: Math.round(weightKg * 100) / 100, value, trophy };
}
