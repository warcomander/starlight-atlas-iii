// STARLIGHT ATLAS III — solar flares.
// One file, one job: the flare clock. Every ~45 seconds a flare warns
// for 3 seconds, then burns for 6 inside a 330-unit radius around a
// random system star: the ship takes 2 hull/s, drones take 6 hull/s.
// Flares are the arena trick — lure pirates inside and watch them burn.
'use strict';

import { FLARE, SYSTEMS } from './config.js';
import { noteLog } from './util.js';

/** Advance the flare timer and apply burn damage for this step. */
export function advanceFlare(world, dt) {
  world.flare.timer -= dt;
  if (world.flare.state === 'idle' && world.flare.timer <= 0) {
    const sys = SYSTEMS[Math.floor(world.rng() * SYSTEMS.length)];
    world.flare.state = 'warn';
    world.flare.timer = FLARE.warnSeconds;
    world.flare.x = sys.x;
    world.flare.y = sys.y;
    world.flare.system = sys.name;
    noteLog(world, `☀ SOLAR FLARE warning — ${sys.name}`);
  } else if (world.flare.state === 'warn' && world.flare.timer <= 0) {
    world.flare.state = 'burn';
    world.flare.timer = FLARE.burnSeconds;
    noteLog(world, `☀ SOLAR FLARE burning ${world.flare.system}`);
  } else if (world.flare.state === 'burn') {
    if (world.flare.timer <= 0) {
      world.flare.state = 'idle';
      world.flare.timer = FLARE.interval;
      return;
    }
    const ship = world.ship;
    const dx = ship.x - world.flare.x;
    const dy = ship.y - world.flare.y;
    if (dx * dx + dy * dy < FLARE.radius * FLARE.radius && world.mode === 'ship') {
      ship.hull -= FLARE.shipDamage * dt;
    }
    for (const d of world.drones) {
      if (d.hull <= 0) continue;
      const ddx = d.x - world.flare.x;
      const ddy = d.y - world.flare.y;
      if (ddx * ddx + ddy * ddy < FLARE.radius * FLARE.radius) {
        d.hull -= FLARE.flareDamage * dt;
        if (d.hull <= 0) {
          world.stats.dronesDestroyed += 1;
          noteLog(world, `☄ Pirate drone burned in the flare`);
        }
      }
    }
  }
}
