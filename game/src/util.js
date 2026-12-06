// STARLIGHT ATLAS III — small shared helpers.
// One file, one job: pure functions every module needs. Nothing here
// reads the clock, the network or the DOM.
'use strict';

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function dist(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

export function dist2(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return dx * dx + dy * dy;
}

/** Shortest signed angle from `from` to `to` (radians, -PI..PI). */
export function angleDiff(from, to) {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Format a credit amount with no decimals. */
export function fmtCredits(n) {
  return `${Math.floor(n)} cr`;
}

/** Append a line to the discovery log (newest last, capped at 40). */
export function noteLog(world, text) {
  world.log.push(text);
  if (world.log.length > 40) world.log.splice(0, world.log.length - 40);
}

/** Seconds → "M:SS" display. */
export function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}
