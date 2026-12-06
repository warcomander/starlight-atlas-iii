// STARLIGHT ATLAS III — gravity slingshot.
// One file, one job: the free boost a ship earns by skimming a star.
// When the ship passes within range of a star it has not slung around
// recently, its velocity is pushed away from the star and the event is
// logged. One cooldown per star, so a ship cannot farm the same star
// by circling it.
'use strict';

import { SYSTEMS, SLINGSHOT } from './config.js';
import { dist, noteLog } from './util.js';

/** Apply slingshot boosts for this step, if any star is in range. */
export function stepSlingshot(world) {
  const ship = world.ship;
  const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
  // Only a fast pass counts: a slow ship creeping up to a planet to scan
  // it must never be flung off course by its own star.
  if (speed < SLINGSHOT.minSpeed) return;
  for (const sys of SYSTEMS) {
    const d = dist(ship.x, ship.y, sys.x, sys.y);
    if (d > SLINGSHOT.radius || d < 1) continue;
    const coolUntil = world.slingCooldowns[sys.id] || 0;
    if (world.time < coolUntil) continue;
    // Boost along the direction of travel, not radially away — a real
    // slingshot keeps the ship's course and adds speed to it.
    const nx = ship.vx / speed;
    const ny = ship.vy / speed;
    let boost = SLINGSHOT.boost;
    if (ship.upgrades.has('nav')) boost *= SLINGSHOT.navBonus;
    ship.vx += nx * boost;
    ship.vy += ny * boost;
    world.slingCooldowns[sys.id] = world.time + 20;
    world.slingTimer = 3; // brief burst above normal top speed
    world.stats.slingshots += 1;
    world.stats.discoveries += 1;
    noteLog(world, `↗ Slingshot around ${sys.name} (+${Math.round(boost)} thrust)`);
  }
}
