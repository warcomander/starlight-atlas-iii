// STARLIGHT ATLAS III — particles.
// One file, one job: short-lived visual effects (sparks, bursts, smoke,
// engine flame puffs). Particles are purely cosmetic: they use the
// separate fxRng stream, so they can never change a replay, and the sim
// never reads them back.
'use strict';

import { randFloat } from './rng.js';

/** Spawn `n` particles of `kind` at (x, y) with random velocities. */
export function burst(world, kind, x, y, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = world.fxRng() * Math.PI * 2;
    const v = randFloat(world.fxRng, speed * 0.3, speed);
    world.particles.push({
      kind, x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: randFloat(world.fxRng, 0.3, 0.8), max: 0.8,
    });
  }
}

/** Move particles and drop the expired ones. */
export function stepParticles(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.1, dt);
    p.vy *= Math.pow(0.1, dt);
    p.life -= dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  if (world.particles.length > 400) world.particles.splice(0, world.particles.length - 400);
}
