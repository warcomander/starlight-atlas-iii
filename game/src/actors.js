// STARLIGHT ATLAS III — moving actors.
// One file, one job: draw everything that moves — the ship, pirate
// drones, laser bolts, particles — plus the rover's side-view surface
// scene. The ship is a vector dart with a thrust flame; drones are
// red wedges; bolts are bright lines; particles are fading sparks.
'use strict';

import { SHIP } from './config.js';
import { toScreen, onScreen } from './bodies.js';
import { terrainHeight } from './sector.js';

/** The player's ship: a dart with cockpit, wings and a thrust flame. */
export function drawShip(g, cam, world) {
  const s = world.ship;
  if (world.mode !== 'ship') return;
  const [sx, sy] = toScreen(cam, s.x, s.y);
  g.save();
  g.translate(sx, sy);
  g.rotate(s.angle + Math.PI / 2);
  const z = cam.zoom;
  // Thrust flame (drawn first, behind the hull). Flicker from the
  // world clock, never an unseeded source — the render stays deterministic.
  if (world.lastThrust) {
    const fl = (14 + 6 * Math.abs(Math.sin(world.time * 37))) * z;
    const grad = g.createLinearGradient(0, 10 * z, 0, 10 * z + fl);
    grad.addColorStop(0, '#ffe08a');
    grad.addColorStop(0.5, '#ff7a3c');
    grad.addColorStop(1, 'rgba(255,90,30,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(-4 * z, 10 * z);
    g.lineTo(0, 10 * z + fl);
    g.lineTo(4 * z, 10 * z);
    g.closePath();
    g.fill();
  }
  // Hull.
  g.fillStyle = '#e8eefc';
  g.beginPath();
  g.moveTo(0, -18 * z);
  g.lineTo(11 * z, 12 * z);
  g.lineTo(4 * z, 8 * z);
  g.lineTo(-4 * z, 8 * z);
  g.lineTo(-11 * z, 12 * z);
  g.closePath();
  g.fill();
  g.strokeStyle = '#7fa3d8';
  g.lineWidth = 1.5;
  g.stroke();
  // Cockpit + shield shimmer.
  g.fillStyle = '#7fe3ff';
  g.beginPath();
  g.arc(0, -6 * z, 3.5 * z, 0, Math.PI * 2);
  g.fill();
  if (s.upgrades.has('shield')) {
    g.strokeStyle = 'rgba(127,227,255,0.5)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(0, 0, 22 * z, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();
  // Scan ring + scan progress arc.
  if (world.scanTarget && world.scanProgress > 0) {
    const [tx, ty] = toScreen(cam, world.scanTarget.x, world.scanTarget.y);
    g.strokeStyle = '#7fe3ff';
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(tx, ty, 26 * cam.zoom, -Math.PI / 2, -Math.PI / 2 + world.scanProgress * Math.PI * 2);
    g.stroke();
  }
  // Scan range circle (faint, only while scanning).
  if (world.scanTarget) {
    g.strokeStyle = 'rgba(127,227,255,0.25)';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(sx, sy, SHIP.scanRange * cam.zoom, 0, Math.PI * 2);
    g.stroke();
  }
}

export function drawDrones(g, cam, world) {
  for (const d of world.drones) {
    if (d.hull <= 0 || !onScreen(cam, d.x, d.y, 100)) continue;
    const [sx, sy] = toScreen(cam, d.x, d.y);
    g.save();
    g.translate(sx, sy);
    g.rotate(d.angle + Math.PI / 2);
    const z = cam.zoom;
    g.fillStyle = '#ff5d5d';
    g.beginPath();
    g.moveTo(0, -13 * z);
    g.lineTo(10 * z, 10 * z);
    g.lineTo(0, 5 * z);
    g.lineTo(-10 * z, 10 * z);
    g.closePath();
    g.fill();
    g.fillStyle = '#1a0505';
    g.beginPath();
    g.arc(0, -2 * z, 3 * z, 0, Math.PI * 2);
    g.fill();
    g.restore();
    // Hull bar.
    const w = 26 * z;
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillRect(sx - w / 2, sy - 20 * z, w, 4);
    g.fillStyle = d.hull > 15 ? '#ff8a5d' : '#ff2a2a';
    g.fillRect(sx - w / 2, sy - 20 * z, w * (d.hull / 30), 4);
  }
}

export function drawBolts(g, cam, world) {
  g.strokeStyle = '#ffe08a';
  g.lineWidth = 3;
  g.lineCap = 'round';
  for (const b of world.bolts) {
    const [sx, sy] = toScreen(cam, b.x, b.y);
    const [ex, ey] = toScreen(cam, b.x - b.vx * 0.02, b.y - b.vy * 0.02);
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(ex, ey);
    g.stroke();
  }
  g.lineCap = 'butt';
}

export function drawParticles(g, cam, world) {
  for (const p of world.particles) {
    const [sx, sy] = toScreen(cam, p.x, p.y);
    const a = Math.max(0, p.life / p.max);
    g.globalAlpha = a;
    g.fillStyle = p.kind === 'flame' ? '#ff9a3c' : p.kind === 'spark' ? '#ffe08a' : '#ff5d5d';
    g.beginPath();
    g.arc(sx, sy, (p.kind === 'burst' ? 5 : 2.5) * cam.zoom * a + 0.5, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
}

/** Rover side view: terrain strip, craters, samples, the rover itself. */
export function drawRoverScene(g, cam, world) {
  const r = world.rover;
  if (!r) return;
  const terrain = r.planet.terrain;
  const { w, h } = cam;
  const scale = w / 900;
  const x0 = r.x - 450;
  // Sky gradient in the planet's colour.
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#1a1030');
  sky.addColorStop(0.6, '#3a1a4a');
  sky.addColorStop(1, '#0a0618');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  // Stars.
  g.fillStyle = '#dfe6ff';
  for (let i = 0; i < 60; i++) {
    const x = (i * 173) % w;
    const y = (i * 97) % (h * 0.4);
    g.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(i * 1.7 + world.time));
    g.fillRect(x, y, 2, 2);
  }
  g.globalAlpha = 1;
  // A sister planet hangs in the sky — the reason this world is worth
  // charting. (Static position: the shot and the live game share it.)
  const px = w * 0.8;
  const py = h * 0.2;
  const pr = 74;
  const pgrad = g.createRadialGradient(px - pr * 0.3, py - pr * 0.3, pr * 0.1, px, py, pr);
  pgrad.addColorStop(0, '#e8c8ff');
  pgrad.addColorStop(0.6, '#8a5fbf');
  pgrad.addColorStop(1, '#3a2060');
  g.fillStyle = pgrad;
  g.beginPath();
  g.arc(px, py, pr, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(232,200,255,0.55)';
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(px, py, pr * 1.5, pr * 0.32, -0.35, 0, Math.PI * 2);
  g.stroke();
  // Distant ridge, darker, for depth behind the driving ground.
  g.fillStyle = '#241428';
  g.beginPath();
  g.moveTo(0, h * 0.72);
  for (let sx = 0; sx <= w; sx += 16) {
    const wx = x0 + sx / scale * 0.6 + 300;
    const gy = terrainHeight(terrain, wx);
    g.lineTo(sx, h * 0.72 - (gy - terrainHeight(terrain, r.x)) * scale * 0.5 - 60);
  }
  g.lineTo(w, h * 0.72);
  g.closePath();
  g.fill();
  // Ground: sample the terrain across the screen, centred on the rover.
  g.fillStyle = '#4a3548';
  g.beginPath();
  g.moveTo(0, h);
  for (let sx = 0; sx <= w; sx += 8) {
    const wx = x0 + sx / scale;
    const gy = terrainHeight(terrain, wx);
    const sy = h * 0.72 - (gy - terrainHeight(terrain, r.x)) * scale * 0.9;
    g.lineTo(sx, sy);
  }
  g.lineTo(w, h);
  g.closePath();
  g.fill();
  // Craters.
  g.fillStyle = '#2e1f2e';
  for (const cr of terrain.craters) {
    const cx = (cr.x - x0) * scale;
    if (cx < -60 || cx > w + 60) continue;
    const cy = h * 0.72 - (terrainHeight(terrain, cr.x) - terrainHeight(terrain, r.x)) * scale * 0.9;
    g.beginPath();
    g.ellipse(cx, cy, cr.w * scale * 0.5, 10 * scale, 0, 0, Math.PI * 2);
    g.fill();
  }
  // Samples: glowing crystals.
  for (const s of terrain.samples) {
    if (s.taken) continue;
    const cx = (s.x - x0) * scale;
    if (cx < -20 || cx > w + 20) continue;
    const cy = h * 0.72 - (terrainHeight(terrain, s.x) - terrainHeight(terrain, r.x)) * scale * 0.9;
    const pulse = 1 + 0.25 * Math.sin(world.time * 4 + s.x);
    g.fillStyle = '#7fe3ff';
    g.shadowColor = '#7fe3ff';
    g.shadowBlur = 14 * pulse;
    g.beginPath();
    g.arc(cx, cy - 14, 7 * pulse, 0, Math.PI * 2);
    g.fill();
    g.shadowBlur = 0;
  }
  // The rover, drawn large: a chunky six-wheeler with a sample arm.
  const rx = w / 2;
  const ry = h * 0.72;
  const S = 1.7; // rover scale — the vehicle is the subject of this shot
  g.save();
  g.translate(rx, ry);
  g.scale(S, S);
  g.fillStyle = '#c8d4f2';
  g.fillRect(-22, -16, 44, 14);
  g.fillStyle = '#7fe3ff';
  g.fillRect(6, -24, 12, 8);
  // Sample arm reaching for the crystal.
  g.strokeStyle = '#c8d4f2';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(18, -12);
  g.lineTo(30, -22);
  g.stroke();
  g.fillStyle = '#1a1a2e';
  g.beginPath();
  g.arc(-12, 0, 7, 0, Math.PI * 2);
  g.arc(12, 0, 7, 0, Math.PI * 2);
  g.fill();
  g.restore();
  // Crystal formations on the ridge (Prisma is a crystal world).
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 197 + 80) % (w + 120)) - 60;
    const ch = 26 + ((i * 53) % 40);
    const cy = h * 0.72 - (terrainHeight(terrain, x0 + cx / scale) - terrainHeight(terrain, r.x)) * scale * 0.9;
    g.fillStyle = i % 2 ? 'rgba(127,227,255,0.5)' : 'rgba(184,246,255,0.4)';
    g.beginPath();
    g.moveTo(cx - 9, cy);
    g.lineTo(cx, cy - ch);
    g.lineTo(cx + 9, cy);
    g.closePath();
    g.fill();
  }
  // Drifting dust motes.
  g.fillStyle = '#d8c8ff';
  for (let i = 0; i < 40; i++) {
    const dx = ((i * 211 + world.time * 12) % (w + 40)) - 20;
    const dy = ((i * 131) % (h * 0.55)) + h * 0.12;
    g.globalAlpha = 0.25 + 0.3 * Math.abs(Math.sin(i + world.time));
    g.fillRect(dx, dy, 2.5, 2.5);
  }
  g.globalAlpha = 1;
  // Rover HUD line.
  g.fillStyle = '#dfe6ff';
  g.font = '600 15px system-ui, sans-serif';
  g.textAlign = 'left';
  g.fillText(`🛻 ${r.planet.name} — samples ${r.samples}/3   rover hull ${Math.round(r.hull)}`, 16, 28);
  g.fillStyle = '#8fa3c8';
  g.font = '13px system-ui, sans-serif';
  g.fillText('A/D drive   W / Space jump   E lift off', 16, 50);
}
