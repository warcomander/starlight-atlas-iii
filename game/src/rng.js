// STARLIGHT ATLAS III — seeded random numbers.
// One file, one job: deterministic randomness for the whole game. Two
// independent streams exist by design: gameplay randomness (world.rng)
// and visual-effect randomness (world.fxRng), so particles can never
// change a replay. No clock, no unseeded source anywhere in this file.
'use strict';

/** Mulberry32: small, fast, deterministic PRNG from a 32-bit seed. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] inclusive from `rng`. */
export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Float in [min, max) from `rng`. */
export function randFloat(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pick one element of `arr` using `rng`. */
export function randPick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}
