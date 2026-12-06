// STARLIGHT ATLAS III — laser weapons.
// One file, one job: firing bolts and moving them. A bolt is a short
// line of light with a fixed lifetime; it hurts the first drone or
// asteroid it touches. Damage and cooldown come from config, upgraded
// by the Laser Mk.II. Bolts never touch the ship.
'use strict';

import { LASER } from './config.js';
import { dist2, noteLog } from './util.js';

/** Fire one bolt from the ship nose, if the cooldown has elapsed. */
export function fireBolt(world) {
  const ship = world.ship;
  if (world.fireTimer > 0) return false;
  const dmg = ship.upgrades.has('laser') ? LASER.mk2Damage : LASER.damage;
  const cd = ship.upgrades.has('laser') ? LASER.mk2Cooldown : LASER.cooldown;
  world.fireTimer = cd;
  const nx = Math.cos(ship.angle);
  const ny = Math.sin(ship.angle);
  world.bolts.push({
    x: ship.x + nx * 26, y: ship.y + ny * 26,
    vx: nx * LASER.boltSpeed + ship.vx * 0.5,
    vy: ny * LASER.boltSpeed + ship.vy * 0.5,
    life: LASER.range / LASER.boltSpeed, damage: dmg,
  });
  world.stats.shotsFired += 1;
  return true;
}

/** Move bolts, expire them, resolve hits against drones and asteroids. */
export function stepBolts(world, dt) {
  if (world.fireTimer > 0) world.fireTimer -= dt;
  for (let i = world.bolts.length - 1; i >= 0; i--) {
    const b = world.bolts[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    let dead = b.life <= 0;
    if (!dead) {
      for (const d of world.drones) {
        if (d.hull <= 0) continue;
        // Generous hit radius: a bolt is a line of light, not a needle —
        // near misses should still connect, or dogfights drag on while
        // a moving drone sidesteps every aimed shot.
        if (dist2(b.x, b.y, d.x, d.y) < 40 * 40) {
          d.hull -= b.damage;
          world.particles.push({ kind: 'spark', x: b.x, y: b.y, vx: 0, vy: 0, life: 0.3, max: 0.3 });
          if (d.hull <= 0) {
            world.stats.dronesDestroyed += 1;
            world.ship.credits += 25;
            noteLog(world, '☄ Pirate drone destroyed (+25 cr)');
          }
          dead = true;
          break;
        }
      }
    }
    if (!dead) {
      for (const a of world.asteroids) {
        if (a.mined) continue;
        const rr = (a.r + 6) * (a.r + 6);
        if (dist2(b.x, b.y, a.x, a.y) < rr) {
          a.mined = true;
          world.ship.ore = Math.min(world.ship.oreCap, world.ship.ore + a.ore);
          world.particles.push({ kind: 'burst', x: a.x, y: a.y, vx: 0, vy: 0, life: 0.5, max: 0.5 });
          dead = true;
          break;
        }
      }
    }
    if (dead) world.bolts.splice(i, 1);
  }
}
