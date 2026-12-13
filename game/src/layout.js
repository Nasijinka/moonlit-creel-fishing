// Shared stage geometry: a 1280x720 logical canvas, dock on the left,
// open water to the right. Everything renders in these coordinates and the
// canvas is scaled to fit the window, so screenshots are always 1280x720.

export const STAGE = { width: 1280, height: 720 };
export const HORIZON_Y = 318;          // where sky meets water
export const DOCK = { x: 0, y: 470, width: 330, plankY: 478 };
export const ANGLER = { x: 238, feetY: 478 };
export const ROD_TIP = { x: 432, y: 236 };   // at rest; bends under tension
export const CAST_MIN_X = 470;         // nearest landing spot
export const CAST_MAX_X = 1215;        // farthest landing spot at full reach

// Landing x for a cast power 0..1 given rod reach. Zone boundaries split
// the reachable water into near / mid / far thirds.
export function castLandingX(power, reach) {
  const span = (CAST_MAX_X - CAST_MIN_X) * Math.min(1, reach);
  return CAST_MIN_X + span * Math.max(0, Math.min(1, power));
}

export function zoneForPower(power) {
  if (power < 0.38) return 0;
  if (power < 0.72) return 1;
  return 2;
}

export function bobberYAt(x, time) {
  // Floats sit a little lower on screen the nearer they land.
  const depth = (x - CAST_MIN_X) / (CAST_MAX_X - CAST_MIN_X);
  return 520 - depth * 118 + Math.sin(time * 1.7 + x * 0.01) * 3;
}
