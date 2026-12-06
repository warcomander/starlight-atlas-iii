// STARLIGHT ATLAS III — sector construction and queries.
// One file, one job: turn the config tables + a seed into a fresh sector
// (planets, stations, artifacts, derelicts, drones, asteroid belts, rover
// terrain), plus the pure queries the sim and the pilot share. Asteroid
// positions and rover terrain are the only seeded parts; everything else
// is hand-placed from config, so the map reads the same every run.
'use strict';

import {
  SYSTEMS, PLANETS, STATIONS, ARTIFACTS, DERELICTS, DRONE_SPOTS, BELTS,
  MERIDIAN, SCAN, SHIP,
} from './config.js';
import { makeRng, randFloat, randInt } from './rng.js';
import { dist } from './util.js';

export function systemById(id) {
  return SYSTEMS.find((s) => s.id === id);
}

/** Build a fresh sector for `seed`. Returns the entity collections. */
export function buildSector(seed) {
  const rng = makeRng(seed);
  const planets = PLANETS.map((p) => ({
    ...p, scanned: false, samples: p.rover ? 0 : -1, roverDone: false,
    terrain: p.rover ? buildTerrain(seed, p.id) : null,
  }));
  const stations = STATIONS.map((s) => ({ ...s }));
  const artifacts = ARTIFACTS.map((a) => ({ ...a, scanned: false }));
  const derelicts = DERELICTS.map((d) => ({ ...d, salvaged: false }));
  const drones = DRONE_SPOTS.map((spot, i) => {
    const sys = systemById(spot.system);
    return {
      id: i, homeSystem: spot.system, homeX: sys.x + spot.dx, homeY: sys.y + spot.dy,
      x: sys.x + spot.dx, y: sys.y + spot.dy, vx: 0, vy: 0, angle: 0,
      hull: 30, state: 'patrol', shootTimer: 1.5, ramTimer: 0, wander: rng() * Math.PI * 2,
    };
  });
  const asteroids = [];
  for (const belt of BELTS) {
    const sys = systemById(belt.system);
    for (let i = 0; i < belt.count; i++) {
      const ang = rng() * Math.PI * 2;
      const r = randFloat(rng, belt.rMin, belt.rMax);
      asteroids.push({
        x: sys.x + Math.cos(ang) * r, y: sys.y + Math.sin(ang) * r,
        r: randFloat(rng, 12, 26), ore: randInt(rng, 15, 30),
        mined: false, spin: randFloat(rng, -0.4, 0.4), rot: rng() * Math.PI * 2,
      });
    }
  }
  return { rng, planets, stations, artifacts, derelicts, drones, asteroids };
}

/**
 * Rover terrain for one planet: a 2400-unit side view with rolling hills,
 * 3 sample sites and 2 crater hazards. Deterministic from seed + planet.
 */
export function buildTerrain(seed, planetId) {
  let h = 2166136261;
  for (let i = 0; i < planetId.length; i++) h = Math.imul(h ^ planetId.charCodeAt(i), 16777619);
  const rng = makeRng((seed ^ h) >>> 0);
  const width = 2400;
  const points = 121;
  const heights = [];
  let v = 0;
  for (let i = 0; i < points; i++) {
    v = v * 0.72 + (rng() - 0.5) * 90;
    heights.push(v);
  }
  // Smooth twice so the rover can actually drive it.
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 1; i < points - 1; i++) heights[i] = (heights[i - 1] + heights[i] * 2 + heights[i + 1]) / 4;
  }
  // Carve two craters (dips the rover must jump or drive around).
  const craters = [];
  for (let c = 0; c < 2; c++) {
    const cx = randFloat(rng, 500, 1900);
    const cw = randFloat(rng, 110, 170);
    const cd = randFloat(rng, 55, 85);
    craters.push({ x: cx, w: cw, d: cd });
    for (let i = 0; i < points; i++) {
      const px = (i / (points - 1)) * width;
      const d = Math.abs(px - cx);
      if (d < cw) heights[i] += cd * (1 - (d / cw) * (d / cw));
    }
  }
  const samples = [420, 1200, 1980].map((x) => ({ x, taken: false }));
  return { width, heights, craters, samples, groundY: 0 };
}

/** Height of the terrain at horizontal position `x` (0..width). */
export function terrainHeight(terrain, x) {
  const t = Math.max(0, Math.min(terrain.width - 0.01, x));
  const f = (t / terrain.width) * (terrain.heights.length - 1);
  const i = Math.floor(f);
  const frac = f - i;
  const a = terrain.heights[i];
  const b = terrain.heights[Math.min(terrain.heights.length - 1, i + 1)];
  return a + (b - a) * frac;
}

/** Nearest station to (x, y) and its distance. */
export function nearestStation(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const s of world.stations) {
    const d = dist(x, y, s.x, s.y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return { station: best, dist: bestD };
}

/** Scan time for the ship (upgrades + Nyx anomaly). */
export function scanSeconds(world) {
  let sec = world.ship.upgrades.has('scanner') ? SCAN.fastSeconds : SCAN.seconds;
  if (world.ship.inNyx) sec *= SCAN.nyxMult;
  return sec;
}

/** Scan radius for the ship. */
export function scanRange() {
  return SHIP.scanRange;
}

/** How many systems have every planet scanned. */
export function systemsMappedCount(world) {
  let n = 0;
  for (const s of SYSTEMS) {
    const ps = world.planets.filter((p) => p.system === s.id);
    if (ps.length > 0 && ps.every((p) => p.scanned)) n += 1;
  }
  return n;
}

/** True when every system is mapped. */
export function sectorComplete(world) {
  return systemsMappedCount(world) === SYSTEMS.length;
}

/** True when every artifact is scanned. */
export function artifactsComplete(world) {
  return world.artifacts.every((a) => a.scanned);
}
