// The river at evening: sky that deepens from amber dusk to deep night as
// the clock runs, a moon with its reflection path, spot scenery (reeds,
// sunken log, stone bridge, open water), the dock and angler, rod bend and
// line tension made visible, float, ripples and splash particles.

import { ANGLER, CAST_MAX_X, CAST_MIN_X, DOCK, HORIZON_Y, ROD_TIP, STAGE, bobberYAt } from './layout.js';
import { drawFish, drawFishShadow } from './render-fish.js';
import { SPOTS } from './spots.js';

const SKY_KEYS = [
  { at: 1050, top: '#3a4a7a', mid: '#b0627a', low: '#f2a65a', waterTop: '#7a5a72', waterDeep: '#2c3a5e', hill: '#2e3a56' },
  { at: 1170, top: '#1d2748', mid: '#4a3f6e', low: '#c96f6a', waterTop: '#3c4470', waterDeep: '#16223e', hill: '#1c2742' },
  { at: 1290, top: '#0a1226', mid: '#16223e', low: '#2c3a5e', waterTop: '#1c2c4e', waterDeep: '#081426', hill: '#101a30' },
  { at: 1410, top: '#070f20', mid: '#101a30', low: '#1c2c4e', waterTop: '#14243e', waterDeep: '#050f1e', hill: '#0b1526' },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a); const cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * t)).join(',')})`;
}
function paletteAt(minutes) {
  let i = 0;
  while (i < SKY_KEYS.length - 2 && minutes > SKY_KEYS[i + 1].at) i++;
  const a = SKY_KEYS[i]; const b = SKY_KEYS[i + 1];
  const t = Math.max(0, Math.min(1, (minutes - a.at) / (b.at - a.at)));
  const out = {};
  for (const k of Object.keys(a)) if (k !== 'at') out[k] = mix(a[k], b[k], t);
  out.darkness = (i + t) / (SKY_KEYS.length - 1);
  return out;
}

// Deterministic pseudo-random from an integer, for stars and reeds.
function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function drawSky(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.55, pal.mid);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE.width, HORIZON_Y);

  // Stars fade in as darkness deepens.
  const starAlpha = Math.max(0, pal.darkness - 0.25) * 1.3;
  if (starAlpha > 0.02) {
    for (let i = 0; i < 130; i++) {
      const x = hash(i) * STAGE.width;
      const y = hash(i + 500) * (HORIZON_Y - 70);
      const tw = 0.6 + 0.4 * Math.sin(state.time * 2 + i);
      ctx.fillStyle = `rgba(240,244,255,${(starAlpha * tw * (1 - y / HORIZON_Y)).toFixed(3)})`;
      ctx.fillRect(x, y, hash(i + 900) > 0.85 ? 2.4 : 1.4, hash(i + 900) > 0.85 ? 2.4 : 1.4);
    }
  }

  // Moon, climbing as the night goes on, with a soft halo.
  const moonT = Math.max(0, Math.min(1, (state.minutes - 1050) / 360));
  const moonX = 880 + moonT * 190;
  const moonY = 235 - moonT * 140;
  const halo = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 130);
  halo.addColorStop(0, 'rgba(246,238,210,0.5)');
  halo.addColorStop(1, 'rgba(246,238,210,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(moonX - 140, moonY - 140, 280, 280);
  ctx.fillStyle = '#f6eed2';
  ctx.beginPath(); ctx.arc(moonX, moonY, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(210,198,168,0.55)';
  for (const [dx, dy, r] of [[-11, -7, 7], [9, 5, 9], [2, -16, 5], [-4, 14, 6]]) {
    ctx.beginPath(); ctx.arc(moonX + dx, moonY + dy, r, 0, Math.PI * 2); ctx.fill();
  }
  return { moonX, moonY };
}

function drawHills(ctx, pal) {
  ctx.fillStyle = pal.hill;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y);
  const peaks = [[0, 268], [150, 238], [330, 272], [520, 226], [700, 264], [900, 232], [1080, 270], [1280, 244], [1280, HORIZON_Y]];
  for (const [x, y] of peaks) ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();
  // Pine silhouettes along the far bank.
  ctx.fillStyle = 'rgba(8,16,26,0.85)';
  for (let i = 0; i < 46; i++) {
    const x = 20 + i * 28 + hash(i + 77) * 14;
    const h = 26 + hash(i + 31) * 30;
    const base = HORIZON_Y - 4 - Math.sin(i * 0.7) * 8;
    ctx.beginPath();
    ctx.moveTo(x, base - h);
    ctx.lineTo(x - h * 0.22, base);
    ctx.lineTo(x + h * 0.22, base);
    ctx.closePath(); ctx.fill();
  }
}

function drawWater(ctx, state, pal, moonX) {
  const grad = ctx.createLinearGradient(0, HORIZON_Y, 0, STAGE.height);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.35, pal.waterDeep);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON_Y, STAGE.width, STAGE.height - HORIZON_Y);

  // Moon reflection path: shimmering dashes under the moon.
  for (let row = 0; row < 26; row++) {
    const y = HORIZON_Y + 12 + row * 14.5;
    const spread = 26 + row * 5.2;
    const wob = Math.sin(state.time * 1.6 + row * 1.7) * (6 + row * 0.5);
    const w = spread * (0.5 + hash(row * 3 + Math.floor(state.time * 2)) * 0.7);
    ctx.fillStyle = `rgba(246,238,210,${Math.max(0.03, 0.34 - row * 0.011).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(moonX + wob, y, w, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Gentle horizontal wavelets across the whole surface.
  ctx.strokeStyle = 'rgba(190,214,235,0.13)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 42; i++) {
    const y = HORIZON_Y + 18 + hash(i + 210) * (STAGE.height - HORIZON_Y - 40);
    const x = hash(i + 330) * STAGE.width + Math.sin(state.time * 0.7 + i) * 14;
    const w = 26 + hash(i + 410) * 70;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 3, x + w, y);
    ctx.stroke();
  }
}

function drawReeds(ctx, state, baseX, count, tall) {
  for (let i = 0; i < count; i++) {
    const x = baseX + hash(i + baseX) * 210;
    const h = tall * (0.65 + hash(i + 55 + baseX) * 0.6);
    const sway = Math.sin(state.time * 1.1 + i * 0.8) * 7;
    const baseY = 560 + hash(i + 91 + baseX) * 120;
    ctx.strokeStyle = i % 3 ? 'rgba(46,84,58,0.9)' : 'rgba(74,110,66,0.9)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + sway * 0.4, baseY - h * 0.6, x + sway, baseY - h);
    ctx.stroke();
    if (i % 4 === 0) { // cattail head
      ctx.fillStyle = '#6e4a2e';
      ctx.beginPath();
      ctx.ellipse(x + sway, baseY - h + 14, 4.5, 15, sway * 0.01, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSpotScenery(ctx, state) {
  const spot = SPOTS[state.spotIndex];
  if (spot.scenery === 'reeds') {
    drawReeds(ctx, state, 980, 34, 240);
    drawReeds(ctx, state, 430, 12, 130);
    // Lily pads in mid water.
    for (let i = 0; i < 9; i++) {
      const x = 560 + hash(i + 640) * 560;
      const y = 470 + hash(i + 720) * 150;
      ctx.fillStyle = 'rgba(52,96,62,0.85)';
      ctx.beginPath();
      ctx.ellipse(x, y, 26 + hash(i) * 16, 8, 0, 0.4, Math.PI * 2 - 0.4);
      ctx.fill();
      if (i % 3 === 0) {
        ctx.fillStyle = '#e8a8c0';
        ctx.beginPath(); ctx.arc(x + 8, y - 5, 5, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (spot.scenery === 'log') {
    // The sunken log: a dark trunk breaking the surface, branches like antlers.
    ctx.save();
    ctx.translate(900, 452);
    ctx.rotate(-0.06);
    ctx.fillStyle = '#3a2e22';
    ctx.beginPath();
    ctx.ellipse(0, 0, 215, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4c3b2a';
    ctx.beginPath();
    ctx.ellipse(-8, -11, 200, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#33281c';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    for (const [x, len, ang] of [[-150, 95, -2.2], [-60, 70, -1.9], [70, 110, -1.15], [160, 78, -0.8]]) {
      ctx.beginPath();
      ctx.moveTo(x, -14);
      ctx.lineTo(x + Math.cos(ang) * len, -14 + Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.restore();
    drawReeds(ctx, state, 1080, 16, 170);
  } else if (spot.scenery === 'bridge') {
    // Stone bridge across the far water: deck, two piers and an open arch
    // so the river (and the fish under it) stays visible through the span.
    ctx.fillStyle = '#39445a';
    ctx.fillRect(612, 286, 76, 168);   // near pier
    ctx.fillRect(1092, 286, 188, 168); // far pier
    ctx.strokeStyle = '#424f68';
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.moveTo(676, 448);
    ctx.quadraticCurveTo(884, 258, 1100, 448);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(170,188,214,0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(676, 430);
    ctx.quadraticCurveTo(884, 244, 1100, 430);
    ctx.stroke();
    ctx.fillStyle = '#46536c';
    ctx.fillRect(600, 252, 680, 36);
    ctx.fillStyle = '#556580';
    ctx.fillRect(600, 240, 680, 14);
    ctx.fillStyle = '#46536c';
    for (let i = 0; i < 12; i++) ctx.fillRect(612 + i * 56, 222, 10, 20); // balusters
    ctx.fillRect(600, 216, 680, 8); // handrail
    // Lanterns on the bridge.
    for (const lx of [700, 940, 1180]) {
      const glow = ctx.createRadialGradient(lx, 208, 2, lx, 208, 46);
      glow.addColorStop(0, 'rgba(255,196,96,0.75)');
      glow.addColorStop(1, 'rgba(255,196,96,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 48, 160, 96, 96);
      ctx.fillStyle = '#ffcf7a';
      ctx.beginPath(); ctx.arc(lx, 208, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#222b3e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(lx, 222); ctx.lineTo(lx, 214); ctx.stroke();
    }
  } else {
    drawReeds(ctx, state, 1140, 12, 150);
  }
}

function drawDockAndAngler(ctx, state) {
  // Dock planks and posts.
  ctx.fillStyle = '#4a3826';
  ctx.fillRect(0, DOCK.plankY, DOCK.width, 16);
  ctx.fillStyle = '#5d4832';
  for (let x = 6; x < DOCK.width - 40; x += 46) ctx.fillRect(x, DOCK.plankY + 2, 40, 5);
  ctx.fillStyle = '#382a1c';
  for (const px of [36, 150, 292]) ctx.fillRect(px, DOCK.plankY + 14, 18, 150);
  // Creel basket and lantern on the dock.
  ctx.fillStyle = '#8a6a3e';
  ctx.beginPath();
  ctx.moveTo(96, DOCK.plankY); ctx.lineTo(104, DOCK.plankY - 34); ctx.lineTo(146, DOCK.plankY - 34); ctx.lineTo(154, DOCK.plankY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6e542f'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(100 + i * 2, DOCK.plankY - 8 - i * 9);
    ctx.lineTo(150 - i * 2, DOCK.plankY - 8 - i * 9);
    ctx.stroke();
  }
  const lanternGlow = ctx.createRadialGradient(66, DOCK.plankY - 26, 3, 66, DOCK.plankY - 26, 92);
  lanternGlow.addColorStop(0, 'rgba(255,196,96,0.55)');
  lanternGlow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = lanternGlow;
  ctx.fillRect(-30, DOCK.plankY - 120, 192, 192);
  ctx.fillStyle = '#ffcf7a';
  ctx.fillRect(58, DOCK.plankY - 40, 16, 26);
  ctx.strokeStyle = '#2c2116'; ctx.lineWidth = 2.6;
  ctx.strokeRect(58, DOCK.plankY - 40, 16, 26);
  ctx.beginPath(); ctx.arc(66, DOCK.plankY - 46, 7, Math.PI, 0); ctx.stroke();

  // The angler: a warm silhouette in hat and coat, leaning into the fight.
  const lean = state.fight ? Math.min(14, state.fight.tension * 10) : state.mode === 'charging' ? -8 : 0;
  const ax = ANGLER.x + lean;
  const feet = ANGLER.feetY;
  ctx.fillStyle = '#1d2738';
  // legs
  ctx.beginPath();
  ctx.moveTo(ax - 14, feet); ctx.lineTo(ax - 8, feet - 62); ctx.lineTo(ax + 4, feet - 62); ctx.lineTo(ax + 6, feet);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(ax + 10, feet); ctx.lineTo(ax + 14, feet - 60); ctx.lineTo(ax + 26, feet - 58); ctx.lineTo(ax + 30, feet);
  ctx.closePath(); ctx.fill();
  // coat body
  ctx.beginPath();
  ctx.moveTo(ax - 20, feet - 58);
  ctx.quadraticCurveTo(ax - 24, feet - 118, ax - 6, feet - 132);
  ctx.quadraticCurveTo(ax + 22, feet - 136, ax + 28, feet - 112);
  ctx.quadraticCurveTo(ax + 32, feet - 80, ax + 28, feet - 56);
  ctx.closePath(); ctx.fill();
  // scarf
  ctx.fillStyle = '#c96f4a';
  ctx.fillRect(ax - 4, feet - 138, 30, 10);
  ctx.fillRect(ax - 8, feet - 130, 10, 34 + Math.sin(state.time * 2) * 3);
  // head + wide hat
  ctx.fillStyle = '#e8b98e';
  ctx.beginPath(); ctx.arc(ax + 12, feet - 148, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5a34';
  ctx.beginPath(); ctx.ellipse(ax + 12, feet - 158, 30, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ax + 12, feet - 164, 16, 11, 0, Math.PI, 0); ctx.fill();
  // arm reaching to the rod grip
  ctx.strokeStyle = '#1d2738';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 20, feet - 118);
  ctx.quadraticCurveTo(ax + 48, feet - 104, ax + 66, feet - 92);
  ctx.stroke();
  return { x: ax + 66, y: feet - 92 };
}

// Rod with bend, plus the line to wherever it currently leads (float, fish,
// or hanging at rest). Returns the rod tip actually used.
function drawRodAndLine(ctx, state, hand) {
  const tension = state.fight ? state.fight.tension : state.mode === 'bite' ? 0.7 : 0.12;
  const bend = Math.min(64, tension * 46) + (state.mode === 'charging' ? -26 - state.castPower * 30 : 0);
  const tipX = ROD_TIP.x - bend * 0.55;
  const tipY = ROD_TIP.y + bend * 0.8;
  const midX = (hand.x + tipX) / 2 + 16;
  const midY = (hand.y + tipY) / 2 - 26 + bend * 0.35;
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hand.x - 22, hand.y + 16);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#c98f4e';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(hand.x, hand.y);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();

  let target = null;
  if (state.fight) target = { x: state.fight.fishX - 30, y: state.fight.fishY - 8 };
  else if (state.bobber) target = { x: state.bobber.x, y: state.bobber.y - 6 };
  else if (state.mode === 'charging' || state.mode === 'aim') target = { x: tipX + 26, y: tipY + 66 + Math.sin(state.time * 2.2) * 4 };
  if (target) {
    const sag = state.fight ? Math.max(0, 60 - tension * 70) : 46;
    ctx.strokeStyle = state.fight && tension > 0.92 ? 'rgba(255,150,120,0.95)' : 'rgba(235,242,248,0.8)';
    ctx.lineWidth = state.fight ? 2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo((tipX + target.x) / 2, (tipY + target.y) / 2 + sag, target.x, target.y);
    ctx.stroke();
  }
  return { tipX, tipY };
}

function drawFloat(ctx, state) {
  if (!state.bobber) return;
  const { x, y } = state.bobber;
  const sunk = state.mode === 'bite';
  // The approaching fish circles under the float — its shadow is the tell.
  if (state.approaching && (state.mode === 'waiting' || sunk)) {
    const circle = state.time * 0.9;
    const fx = x + Math.cos(circle) * (sunk ? 16 : 88);
    const fy = y + 46 + Math.sin(circle * 1.3) * 10;
    const facing = Math.cos(circle + 0.4) > Math.cos(circle) ? 1 : -1;
    // Tinted but recognisable under the surface, so players can read what
    // is circling before it bites.
    drawFish(ctx, state.approaching, fx, fy, 86 + state.approaching.rarity * 13, facing, state.time, { alpha: 0.52 });
  }
  // Float body: red top, white belly, glowing tip on better floats.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.45, 1.45);
  ctx.rotate(Math.sin(state.time * 2.4) * 0.14);
  ctx.fillStyle = '#f4f1e6';
  ctx.beginPath(); ctx.ellipse(0, 3, 8, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9542b';
  ctx.beginPath(); ctx.ellipse(0, -3, 8, 8, 0, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = '#2c2116'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -22); ctx.stroke();
  ctx.fillStyle = state.gear.float >= 2 ? '#ffe28a' : '#d9542b';
  ctx.beginPath(); ctx.arc(0, -24, 4.4, 0, Math.PI * 2); ctx.fill();
  if (state.gear.float >= 2) {
    const glow = ctx.createRadialGradient(0, -24, 2, 0, -24, 30);
    glow.addColorStop(0, 'rgba(255,226,138,0.65)');
    glow.addColorStop(1, 'rgba(255,226,138,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-32, -56, 64, 64);
  }
  ctx.restore();
  if (sunk) {
    // The bite shout: a bold exclamation and an expanding ring.
    ctx.fillStyle = '#ffd94d';
    ctx.strokeStyle = 'rgba(60,30,0,0.85)';
    ctx.lineWidth = 5;
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('!', x, y - 52);
    ctx.fillText('!', x, y - 52);
    const ringR = 22 + ((state.time * 90) % 46);
    ctx.strokeStyle = 'rgba(255,217,77,0.8)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, ringR, ringR * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawFightFish(ctx, state) {
  const f = state.fight;
  if (!f) return;
  const surfaceY = bobberYAt(f.fishX, state.time);
  const leaping = f.fishY < surfaceY - 14;
  const size = 118 + f.species.rarity * 22 + f.species.strength * 46;
  if (!leaping && f.mood === 'dive') {
    drawFishShadow(ctx, f.species, f.fishX, f.fishY, size, -1, state.time);
  } else {
    const rotation = leaping ? Math.sin(state.time * 9) * 0.5 - 0.25 : Math.sin(state.time * 6) * 0.14;
    drawFish(ctx, f.species, f.fishX, f.fishY, size, -1, state.time, { rotation });
  }
  // Wake and foam where the fish thrashes.
  ctx.strokeStyle = 'rgba(230,242,248,0.55)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    const r = 26 + i * 17 + Math.sin(state.time * 5 + i) * 4;
    ctx.beginPath();
    ctx.ellipse(f.fishX, surfaceY + 6, r, r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawZoneMarkers(ctx, state) {
  if (state.mode !== 'aim' && state.mode !== 'charging') return;
  const labels = ['NEAR', 'MID', 'FAR'];
  const bounds = [CAST_MIN_X, CAST_MIN_X + (CAST_MAX_X - CAST_MIN_X) * 0.38, CAST_MIN_X + (CAST_MAX_X - CAST_MIN_X) * 0.72, CAST_MAX_X];
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let z = 0; z < 3; z++) {
    const cx = (bounds[z] + bounds[z + 1]) / 2;
    const cy = bobberYAt(cx, 0) + 58;
    ctx.fillStyle = 'rgba(10,24,38,0.42)';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 5, 44, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(220,234,246,0.85)';
    ctx.fillText(labels[z], cx, cy);
  }
}

function drawEffects(ctx, state) {
  for (const r of state.ripples) {
    const a = 0.55 * (1 - r.radius / r.maxRadius);
    ctx.strokeStyle = `rgba(220,238,248,${a.toFixed(3)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y + 3, r.radius, r.radius * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(235,246,252,0.9)';
  for (const p of state.particles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fireflies drift over the water once it is properly dark.
  if (state.minutes > 1170) {
    for (let i = 0; i < 16; i++) {
      const x = 380 + hash(i + 1500) * 840 + Math.sin(state.time * 0.6 + i * 2.1) * 26;
      const y = 360 + hash(i + 1600) * 240 + Math.cos(state.time * 0.8 + i * 1.7) * 16;
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(state.time * 1.4 + i * 2.7));
      ctx.fillStyle = `rgba(255,232,150,${(glow * 0.85).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawWorld(ctx, state) {
  const pal = paletteAt(state.minutes);
  const { moonX } = drawSky(ctx, state, pal);
  drawHills(ctx, pal);
  drawWater(ctx, state, pal, moonX);
  drawSpotScenery(ctx, state);
  drawZoneMarkers(ctx, state);
  drawEffects(ctx, state);
  drawFloat(ctx, state);
  drawFightFish(ctx, state);
  const hand = drawDockAndAngler(ctx, state);
  drawRodAndLine(ctx, state, hand);
}
