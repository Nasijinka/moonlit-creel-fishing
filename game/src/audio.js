// All sound is synthesised with WebAudio — no audio files, no network.
// Gentle water lapping, a plip for the cast, a bright blip for the bite,
// reel clicks under tension, and a little two-note chime for a catch.

let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startWaterLoop();
  } catch { ctx = null; }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, filterFreq, gain = 0.12, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

function startWaterLoop() {
  // Slow filtered-noise swell, like water against the dock posts.
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const g = ctx.createGain();
  g.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
}

export const sounds = {
  cast: () => { noiseBurst(0.28, 1400, 0.07); tone(520, 0.22, 'sine', 0.05, 240, 0.16); },
  plip: () => tone(680, 0.14, 'sine', 0.12, 300),
  nibble: () => tone(880, 0.08, 'sine', 0.05, 660),
  bite: () => { tone(1175, 0.16, 'triangle', 0.2); tone(1568, 0.22, 'triangle', 0.18, null, 0.09); noiseBurst(0.18, 900, 0.12); },
  hook: () => { noiseBurst(0.2, 700, 0.16); tone(392, 0.18, 'triangle', 0.14, 587); },
  reelClick: () => noiseBurst(0.03, 2600, 0.045),
  splash: () => noiseBurst(0.32, 800, 0.14),
  caught: (rare) => {
    tone(659, 0.22, 'triangle', 0.16);
    tone(880, 0.3, 'triangle', 0.16, null, 0.13);
    if (rare) { tone(1175, 0.4, 'triangle', 0.18, null, 0.28); tone(1568, 0.55, 'sine', 0.14, null, 0.44); }
  },
  snapped: () => { tone(1400, 0.1, 'square', 0.08, 220); noiseBurst(0.15, 1800, 0.1); },
  coin: () => { tone(1319, 0.12, 'square', 0.06); tone(1760, 0.2, 'square', 0.06, null, 0.07); },
  ui: () => tone(740, 0.07, 'sine', 0.07),
};
