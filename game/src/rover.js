// STARLIGHT ATLAS III — surface rover.
// One file, one job: the landing → driving → takeoff loop. The rover is
// a side-view vehicle on a seeded terrain strip: drive with A/D, jump
// with W/Space, collect the planet's core samples, avoid hard landings.
// Samples pay credits on pickup (double with the Rover Drill). The rover
// has its own hull; losing it costs ship hull and ends the landing.
// Everything here is deterministic: terrain comes from the sector seed,
// physics run on the same fixed step as the ship.
'use strict';

import { ROVER } from './config.js';
import { terrainHeight } from './sector.js';
import { clamp, noteLog } from './util.js';

/** Begin a landing on `planet` (ship must be near it and it must be a rover world). */
export function landRover(world, planet) {
  world.mode = 'rover';
  world.rover = {
    planet,
    x: 200, y: 0, vx: 0, vy: 0, grounded: true,
    hull: ROVER.hullMax, samples: 0, damageTimer: 0,
  };
  world.rover.y = terrainHeight(planet.terrain, 200);
  world.stats.landings += 1;
  noteLog(world, `🛬 Landed rover on ${planet.name}`);
}

/** Lift off: the rover folds away, the ship resumes above the planet. */
export function takeoffRover(world) {
  const planet = world.rover.planet;
  world.ship.x = planet.x;
  world.ship.y = planet.y - planet.r - 90;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.ship.angle = -Math.PI / 2;
  world.mode = 'ship';
  world.rover = null;
  noteLog(world, `🚀 Lifted off from ${planet.name}`);
}

/** One fixed step of rover physics. `c` is the control object. */
export function stepRover(world, c, dt) {
  const r = world.rover;
  if (!r) return;
  const terrain = r.planet.terrain;
  if (r.damageTimer > 0) r.damageTimer -= dt;

  // Horizontal drive.
  if (c.left) r.vx -= ROVER.accel * dt;
  if (c.right) r.vx += ROVER.accel * dt;
  if (!c.left && !c.right && r.grounded) r.vx *= Math.pow(0.02, dt);
  r.vx = clamp(r.vx, -ROVER.speed, ROVER.speed);

  // Jump only from the ground.
  if (c.jump && r.grounded) {
    r.vy = -ROVER.jumpVel;
    r.grounded = false;
  }
  r.vy += ROVER.gravity * dt;
  r.x += r.vx * dt;
  r.y += r.vy * dt;
  r.x = clamp(r.x, 30, terrain.width - 30);

  // Ground contact.
  const ground = terrainHeight(terrain, r.x);
  if (r.y >= ground) {
    if (!r.grounded && r.vy > 520 && r.damageTimer <= 0) {
      r.hull -= ROVER.craterDamage;
      r.damageTimer = 1;
      noteLog(world, `⚠ Hard landing — rover hull ${Math.max(0, Math.round(r.hull))}`);
      if (r.hull <= 0) {
        world.ship.hull = Math.max(1, world.ship.hull - 20);
        noteLog(world, `💥 Rover lost on ${r.planet.name} — ship hull −20`);
        takeoffRover(world);
        return;
      }
    }
    r.y = ground;
    r.vy = 0;
    r.grounded = true;
  } else {
    r.grounded = false;
  }

  // Sample pickup.
  for (const s of terrain.samples) {
    if (!s.taken && Math.abs(r.x - s.x) < 34 && r.grounded) {
      s.taken = true;
      r.samples += 1;
      world.stats.samples += 1;
      r.planet.samples = (r.planet.samples || 0) + 1;
      let value = ROVER.sampleValue;
      if (world.ship.upgrades.has('drill')) value *= 2;
      world.ship.credits += value;
      noteLog(world, `◆ Core sample ${r.samples}/${ROVER.samplesPerPlanet} on ${r.planet.name} (+${value} cr)`);
      if (r.samples >= ROVER.samplesPerPlanet) {
        r.planet.roverDone = true;
        noteLog(world, `✓ ${r.planet.name} fully sampled`);
      }
    }
  }
}
