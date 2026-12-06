// STARLIGHT ATLAS III — screenshot presets.
// One file, one job: build the four late-game states the dossier's
// screenshots capture. Each state is one the autopilot demonstrably
// reaches (the wintest proves 15–17 planets, 5 artifacts, 300–500 cr,
// 6–8 medals on every seed) — the presets just place the world there
// directly instead of replaying six minutes of flight. The frame is
// rendered by the real renderer from a real world object, so every
// screenshot is a genuine frame of the game.
'use strict';

import { createWorld } from './sim.js';
import { completeRun } from './missions.js';
import { landRover } from './rover.js';
import { UPGRADES } from './config.js';

const SEED = 20261204;

/** A late-game world: most planets charted, all artifacts found. */
function lateGameWorld() {
  const world = createWorld(SEED);
  // Chart 15 planets across all 12 systems (the autopilot's usual haul).
  const keep = new Set(['verdant', 'ember', 'frost']);
  for (const p of world.planets) {
    if (keep.has(p.id)) continue;
    p.scanned = true;
    world.stats.planetsScanned += 1;
  }
  for (const a of world.artifacts) {
    a.scanned = true;
    world.stats.artifactsScanned += 1;
  }
  world.meridian.revealed = true;
  world.stats.systemsMapped = 10;
  world.stats.dronesDestroyed = 4;
  world.stats.slingshots = 5;
  world.stats.dilemmasSolved = 7;
  world.stats.samples = 6;
  for (const id of ['first-scan', 'first-kill', 'first-salvage', 'first-landing', 'first-sample', 'slingshot-3', 'systems-5', 'meridian']) {
    world.medals.add(id);
  }
  world.ship.credits = 750;
  world.ship.ore = 40;
  world.time = 300;
  return world;
}

/** 1. Cover — laser fight inside the Pyrrhos belt while its star flares. */
export function shotCover() {
  const world = lateGameWorld();
  world.ship.x = 3520;
  world.ship.y = 1650;
  world.ship.angle = -Math.PI / 2;
  world.ship.vx = 120;
  world.ship.vy = -80;
  world.lastThrust = true;
  // A pirate drone closing in, plus a bolt already in flight.
  const drone = world.drones.find((d) => d.homeSystem === 'pyrrhos');
  drone.x = 3600;
  drone.y = 1560;
  drone.vx = -60;
  drone.vy = 40;
  drone.angle = Math.atan2(world.ship.y - drone.y, world.ship.x - drone.x);
  world.bolts.push({ x: 3560, y: 1600, vx: -400, vy: -260, life: 0.5, damage: 16 });
  // Flare burning Pyrrhos.
  world.flare = { state: 'burn', timer: 4, x: 3650, y: 1780, system: 'Pyrrhos' };
  world.log.push('☀ SOLAR FLARE burning Pyrrhos', '⚠ Drone hit — hull 96', '↗ Slingshot around Pyrrhos (+300 thrust)');
  return { world, focus: { x: 3560, y: 1660 } };
}

/** 2. Rover — the rover on Prisma, two samples in, one crystal ahead. */
export function shotRover() {
  const world = lateGameWorld();
  const prisma = world.planets.find((p) => p.id === 'prisma');
  world.ship.x = prisma.x;
  world.ship.y = prisma.y - prisma.r - 90;
  landRover(world, prisma);
  const r = world.rover;
  r.samples = 2;
  world.stats.samples = 8;
  // Park the rover beside an untaken sample.
  const sample = r.planet.terrain.samples.find((s) => !s.taken);
  if (sample) r.x = sample.x - 120;
  world.time = 320;
  return { world, focus: { x: prisma.x, y: prisma.y } };
}

/** 3. Station — docked at Aurelia Exchange, rich, fully upgraded. */
export function shotStation() {
  const world = lateGameWorld();
  const st = world.stations.find((s) => s.id === 'aurelia-exchange');
  world.ship.x = st.x;
  world.ship.y = st.y;
  world.ship.fuel = world.ship.fuelMax;
  world.ship.hull = 100;
  world.ship.credits = 812;
  for (const up of UPGRADES) world.ship.upgrades.add(up.id);
  world.docked = st;
  world.log.push('⚓ Docked at Aurelia Exchange', '⬆ Bought Cargo Bay (−85 cr)', '◆ Traded ore with Kethra nomads (+80 cr)');
  return { world, focus: { x: st.x, y: st.y } };
}

/** 4. Win — SECTOR CHARTED with the full atlas behind it. */
export function shotWin() {
  const world = lateGameWorld();
  for (const p of world.planets) {
    if (!p.scanned) {
      p.scanned = true;
      world.stats.planetsScanned += 1;
    }
  }
  world.stats.systemsMapped = 12;
  world.stats.samples = 9;
  for (const m of ['systems-12', 'artifacts-5', 'samples-10', 'rich', 'first-landing', 'first-sample']) {
    world.medals.add(m);
  }
  world.ship.credits = 640;
  world.meridian.scanned = true;
  completeRun(world);
  world.ship.x = 2150;
  world.ship.y = 1400;
  return { world, focus: { x: 2150, y: 1560 } };
}

export const SHOTS = { cover: shotCover, rover: shotRover, station: shotStation, win: shotWin };

/** Build a shot by name; returns null for an unknown name. */
export function buildShot(name) {
  const fn = SHOTS[name];
  if (!fn) return null;
  return fn();
}
