// Drawing fish that look like their species: body depth and length, tail
// and fin shapes, snout, whiskers, stripes and spots all come from the
// species table. The tail beats with a sine so fish swim, not slide.

function bodyPath(ctx, len, depth, snout) {
  const noseX = len / 2;
  const tailX = -len / 2;
  const noseDip = snout === 'long' ? depth * 0.12 : snout === 'flat' ? depth * 0.3 : depth * 0.22;
  ctx.beginPath();
  ctx.moveTo(noseX, 0);
  ctx.quadraticCurveTo(len * 0.28, -depth - noseDip * 0.2, -len * 0.08, -depth * 0.92);
  ctx.quadraticCurveTo(tailX + len * 0.1, -depth * 0.55, tailX, -depth * 0.18);
  ctx.lineTo(tailX, depth * 0.18);
  ctx.quadraticCurveTo(tailX + len * 0.1, depth * 0.55, -len * 0.08, depth * 0.92);
  ctx.quadraticCurveTo(len * 0.28, depth + noseDip * 0.2, noseX, 0);
  ctx.closePath();
}

function tailPath(ctx, species, len, depth, beat) {
  const tailX = -len / 2;
  const sway = beat * depth * 0.5;
  const kind = species.body.tail;
  ctx.beginPath();
  ctx.moveTo(tailX + 2, -depth * 0.16);
  if (kind === 'fork') {
    ctx.quadraticCurveTo(tailX - len * 0.2, -depth * 0.85 + sway, tailX - len * 0.3, -depth * 1.05 + sway);
    ctx.quadraticCurveTo(tailX - len * 0.16, sway * 0.6, tailX - len * 0.3, depth * 1.05 + sway);
    ctx.quadraticCurveTo(tailX - len * 0.2, depth * 0.85 + sway, tailX + 2, depth * 0.16);
  } else if (kind === 'flowing') {
    ctx.bezierCurveTo(tailX - len * 0.34, -depth * 1.25 + sway, tailX - len * 0.42, depth * 0.4 + sway, tailX - len * 0.2, depth * 1.3 + sway);
    ctx.quadraticCurveTo(tailX - len * 0.08, depth * 0.5, tailX + 2, depth * 0.16);
  } else if (kind === 'shark') {
    ctx.quadraticCurveTo(tailX - len * 0.16, -depth * 1.1 + sway, tailX - len * 0.3, -depth * 1.35 + sway);
    ctx.quadraticCurveTo(tailX - len * 0.12, -depth * 0.2 + sway, tailX - len * 0.2, depth * 0.55 + sway);
    ctx.quadraticCurveTo(tailX - len * 0.08, depth * 0.4, tailX + 2, depth * 0.16);
  } else if (kind === 'pointed') {
    ctx.quadraticCurveTo(tailX - len * 0.34, sway, tailX + 2, depth * 0.16);
  } else { // round paddle tail (catfish, carp)
    ctx.quadraticCurveTo(tailX - len * 0.26, -depth * 0.95 + sway, tailX - len * 0.3, sway);
    ctx.quadraticCurveTo(tailX - len * 0.26, depth * 0.95 + sway, tailX + 2, depth * 0.16);
  }
  ctx.closePath();
}

function dorsalFin(ctx, species, len, depth) {
  const kind = species.body.fin;
  ctx.beginPath();
  if (kind === 'spiky') {
    const spikes = 6;
    for (let i = 0; i <= spikes; i++) {
      const x = len * 0.22 - (i / spikes) * len * 0.5;
      const y = -depth * (0.88 - Math.abs(i / spikes - 0.4) * 0.35);
      const tipY = y - depth * (i % 2 === 0 ? 0.62 : 0.3);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      ctx.lineTo(x - len * 0.035, tipY);
    }
    ctx.lineTo(-len * 0.3, -depth * 0.6);
  } else if (kind === 'flowing') {
    ctx.moveTo(len * 0.2, -depth * 0.85);
    ctx.bezierCurveTo(0, -depth * 1.75, -len * 0.3, -depth * 1.5, -len * 0.36, -depth * 0.55);
    ctx.quadraticCurveTo(-len * 0.05, -depth * 0.95, len * 0.2, -depth * 0.85);
  } else {
    ctx.moveTo(len * 0.18, -depth * 0.88);
    ctx.quadraticCurveTo(-len * 0.02, -depth * 1.45, -len * 0.3, -depth * 0.62);
    ctx.quadraticCurveTo(-len * 0.02, -depth * 0.8, len * 0.18, -depth * 0.88);
  }
  ctx.closePath();
}

// Draw one fish centred at (x, y). size = body length in px. facing = 1
// (head right) or -1. Options: silhouette (dark shape under water), alpha,
// rotation, beatPhase override for deterministic scenes.
export function drawFish(ctx, species, x, y, size, facing = 1, time = 0, opts = {}) {
  const len = size * species.body.len;
  const depth = (size * species.body.depth) / 2;
  const beat = Math.sin(time * 7 + (opts.phase || 0));
  const c = species.colors;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(opts.rotation || 0);
  ctx.scale(facing, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

  const bodyFill = opts.silhouette ? 'rgba(10,26,38,0.85)' : null;
  const finFill = opts.silhouette ? 'rgba(10,26,38,0.7)' : c.fin;

  // Tail and dorsal fin behind the body.
  ctx.fillStyle = finFill;
  tailPath(ctx, species, len, depth, beat);
  ctx.fill();
  dorsalFin(ctx, species, len, depth);
  ctx.fill();

  // Body with a back-to-belly gradient.
  bodyPath(ctx, len, depth, species.body.snout);
  if (bodyFill) {
    ctx.fillStyle = bodyFill;
  } else {
    const grad = ctx.createLinearGradient(0, -depth, 0, depth);
    grad.addColorStop(0, c.back);
    grad.addColorStop(0.55, c.stripe);
    grad.addColorStop(1, c.belly);
    ctx.fillStyle = grad;
  }
  ctx.fill();

  if (!opts.silhouette) {
    // Markings clipped to the body: perch bars, koi patches, sturgeon stars.
    ctx.save();
    bodyPath(ctx, len, depth, species.body.snout);
    ctx.clip();
    ctx.fillStyle = c.stripe;
    ctx.globalAlpha *= 0.55;
    if (species.id === 'emberkoi') {
      for (const [px, py, r] of [[0.24, -0.3, 0.5], [-0.05, 0.25, 0.42], [-0.3, -0.35, 0.34]]) {
        ctx.beginPath();
        ctx.ellipse(len * px, depth * py, depth * r * 1.5, depth * r, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.id === 'starsturgeon' || species.id === 'dusk-trout' || species.id === 'archpike') {
      for (let i = 0; i < 16; i++) {
        const px = -0.42 + (i % 6) * 0.16;
        const py = -0.55 + Math.floor(i / 6) * 0.5 + ((i * 37) % 10) / 40;
        ctx.beginPath();
        ctx.arc(len * px, depth * py, depth * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const px = len * (0.16 - i * 0.17);
        ctx.beginPath();
        ctx.ellipse(px, 0, len * 0.035, depth * 0.95, 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Gill curve, pectoral fin, eye, mouth.
    ctx.strokeStyle = 'rgba(20,30,34,0.35)';
    ctx.lineWidth = Math.max(1.2, depth * 0.06);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, depth * 0.78, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = c.fin;
    ctx.beginPath();
    ctx.ellipse(len * 0.14, depth * 0.42, len * 0.13, depth * 0.3, 0.7 + beat * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10181d';
    ctx.beginPath();
    ctx.arc(len * 0.36, -depth * 0.28, Math.max(2, depth * 0.14), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(len * 0.36 + depth * 0.05, -depth * 0.34, Math.max(0.8, depth * 0.05), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,34,0.5)';
    ctx.beginPath();
    ctx.arc(len * 0.47, depth * 0.08, depth * 0.2, 0.4, 2.2);
    ctx.stroke();
    if (species.body.whiskers) {
      ctx.strokeStyle = c.stripe;
      ctx.lineWidth = Math.max(1.2, depth * 0.07);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.46, depth * 0.12);
        ctx.quadraticCurveTo(len * 0.62, depth * (0.3 + 0.22 * s), len * 0.58, depth * (0.75 + 0.35 * s));
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

// A soft shadow-fish under the surface, used while a fish circles the bait.
export function drawFishShadow(ctx, species, x, y, size, facing, time) {
  drawFish(ctx, species, x, y, size, facing, time, { silhouette: true, alpha: 0.5 });
}
