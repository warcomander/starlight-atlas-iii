// STARLIGHT ATLAS III — pirate drones.
// One file, one job: drone behaviour. A drone patrols its home system,
// chases the ship inside 260 units, shoots inside 300 (50% hit chance,
// 3 damage every 2 s), and rams for 5 on contact. Drones die to lasers,
// asteroid impacts and flares. They never leave their home system far
// behind — a fleeing ship outruns them.
'use strict';

import { DRONE } from './config.js';
import { dist, angleDiff, noteLog } from './util.js';

/** One fixed step for every living drone. */
export function stepDrones(world, dt) {
  const ship = world.ship;
  for (const d of world.drones) {
    if (d.hull <= 0) continue;
    d.shootTimer -= dt;
    d.ramTimer -= dt;
    const dShip = dist(d.x, d.y, ship.x, ship.y);
    const home = dist(d.x, d.y, d.homeX, d.homeY);

    if (world.mode === 'ship' && dShip < DRONE.chaseRange && ship.hull > 0) {
      d.state = 'chase';
    } else if (home > 420) {
      d.state = 'return';
    } else if (d.state === 'chase' && dShip > DRONE.chaseRange * 1.6) {
      d.state = 'patrol';
    }

    if (d.state === 'chase') {
      const want = Math.atan2(ship.y - d.y, ship.x - d.x);
      d.angle += angleDiff(d.angle, want) * Math.min(1, 4 * dt);
      const speed = 145;
      d.vx = Math.cos(d.angle) * speed;
      d.vy = Math.sin(d.angle) * speed;
      if (dShip < DRONE.shootRange && d.shootTimer <= 0) {
        d.shootTimer = DRONE.shootInterval;
        if (world.rng() < DRONE.hitChance) {
          let dmg = DRONE.shootDamage;
          if (ship.upgrades.has('shield')) dmg *= 0.5;
          ship.hull -= dmg;
          noteLog(world, `⚠ Drone hit — hull ${Math.max(0, Math.round(ship.hull))}`);
        }
      }
      if (dShip < 34 && d.ramTimer <= 0) {
        d.ramTimer = DRONE.ramCooldown;
        let dmg = DRONE.ramDamage;
        if (ship.upgrades.has('shield')) dmg *= 0.5;
        ship.hull -= dmg;
        d.hull -= 8;
        // Knockback: the ram throws the drone clear, so it cannot sit
        // glued to the hull ramming every second.
        const nx = (d.x - ship.x) / (dShip || 1);
        const ny = (d.y - ship.y) / (dShip || 1);
        d.x = ship.x + nx * 70;
        d.y = ship.y + ny * 70;
        d.vx = nx * 220;
        d.vy = ny * 220;
        noteLog(world, `⚠ Drone rammed the ship (−${dmg} hull)`);
        if (d.hull <= 0) {
          world.stats.dronesDestroyed += 1;
          world.ship.credits += 25;
          noteLog(world, '☄ Pirate drone destroyed (+25 cr)');
        }
      }
    } else if (d.state === 'return') {
      const want = Math.atan2(d.homeY - d.y, d.homeX - d.x);
      d.angle += angleDiff(d.angle, want) * Math.min(1, 4 * dt);
      d.vx = Math.cos(d.angle) * 120;
      d.vy = Math.sin(d.angle) * 120;
      if (home < 60) d.state = 'patrol';
    } else {
      // Patrol: slow wander around home.
      d.wander += dt * 0.5;
      d.angle += angleDiff(d.angle, d.wander) * Math.min(1, 2 * dt);
      d.vx = Math.cos(d.angle) * 55;
      d.vy = Math.sin(d.angle) * 55;
    }

    d.x += d.vx * dt;
    d.y += d.vy * dt;

    // Asteroid impacts hurt drones.
    for (const a of world.asteroids) {
      if (a.mined) continue;
      if (dist(d.x, d.y, a.x, a.y) < a.r + 12) {
        d.hull -= DRONE.asteroidDamage;
        if (d.hull <= 0) {
          world.stats.dronesDestroyed += 1;
          noteLog(world, '☄ Pirate drone smashed into an asteroid');
        }
        break;
      }
    }
  }
}
