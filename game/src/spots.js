// Four fishing spots around one bend of the river. Each has its own
// scenery, depth profile and hint, and each favours different species
// (see species.js). Moving spot is free — reading the water is the skill.

export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', key: '1',
    hint: 'Warm shallows. Small fish at dusk, an ember koi if you are lucky.',
    scenery: 'reeds', depthLabel: ['reed edge', 'lily pads', 'the drop-off'],
  },
  {
    id: 'log', name: 'Sunken Log Deep', key: '2',
    hint: 'Deep and snaggy. Catfish and eels wake up after dark.',
    scenery: 'log', depthLabel: ['bank shadow', 'log shadow', 'the deep hole'],
  },
  {
    id: 'bridge', name: 'Stone Bridge', key: '3',
    hint: 'Current under the arch. Bream all evening, pike lying in wait.',
    scenery: 'bridge', depthLabel: ['near pier', 'under the arch', 'far current seam'],
  },
  {
    id: 'moon', name: 'Moonlit Open Water', key: '4',
    hint: 'Far casts into moonlight. Carp below, something older beneath them.',
    scenery: 'open', depthLabel: ['dock edge', 'moon path', 'the far deep'],
  },
];

export const TIME_PHASES = [
  { name: 'Dusk', fromMinutes: 17 * 60 + 30 },
  { name: 'Nightfall', fromMinutes: 19 * 60 + 30 },
  { name: 'Deep Night', fromMinutes: 21 * 60 + 30 },
];

export const DAY_START_MINUTES = 17 * 60 + 30; // 17:30, golden hour
export const DAY_END_MINUTES = 23 * 60 + 30;   // 23:30, lanterns out

export function timePhaseAt(minutes) {
  let phase = 0;
  TIME_PHASES.forEach((p, i) => { if (minutes >= p.fromMinutes) phase = i; });
  return phase;
}

export function clockLabel(minutes) {
  const h = Math.floor(minutes / 60) % 24;
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
