// STARLIGHT ATLAS III — celestial bodies.
// One file, one job: draw everything that does not move on its own —
// stars, planets, stations, artifacts, derelicts, the Meridian wreck and
// asteroid belts. Colours come from the planet kind, so a garden world
// reads green, a lava world red, an ice world pale blue, at a glance.
// Everything is canvas-vector art: no image assets, no network.
'use strict';

import { SYSTEMS } from './config.js';

const KIND_COLORS = {
  garden: ['#3fae5a', '#7ddc8f', '#1d5c2e'],
  ocean: ['#2a7fd8', '#7cc4ff', '#123f6e'],
  desert: ['#d8a24a', '#f2d492', '#8a5f1d'],
  ice: ['#bfe6f5', '#ffffff', '#6fa8c8'],
  gas: ['#c78bff', '#e3c8ff', '#6a3fae'],
  moon: ['#b8bcc8', '#e8eaf2', '#6e7280'],
  volcanic: ['#e05a2a', '#ffb25e', '#7a1e08'],
  rock: ['#9a8a7a', '#c8b8a8', '#5c4f42'],
  metal: ['#8fa3b8', '#cfdce8', '#4a5a6a'],
  shadow: ['#5a4a8a', '#9a8ad8', '#241a4a'],
  lava: ['#ff5a1e', '#ffc25e', '#8a1400'],
  crystal: ['#7fe3ff', '#d8f6ff', '#2a7f9a'],
};

function planetColors(kind) {
  return KIND_COLORS[kind] || KIND_COLORS.rock;
}

/** World → screen transform helpers (shared by bodies + actors). */
export function toScreen(cam, x, y) {
  return [(x - cam.x) * cam.zoom + cam.w / 2, (y - cam.y) * cam.zoom + cam.h / 2];
}
export function onScreen(cam, x, y, margin) {
  const [sx, sy] = toScreen(cam, x, y);
  return sx > -margin && sx < cam.w + margin && sy > -margin && sy < cam.h + margin;
}

function drawStar(g, cam, sys, world) {
  const [sx, sy] = toScreen(cam, sys.x, sys.y);
  const r = 26 * cam.zoom;
  const flare = world.flare.state !== 'idle' && world.flare.system === sys.name;
  const pulse = 1 + 0.08 * Math.sin(world.time * 2 + sys.x);
  const grad = g.createRadialGradient(sx, sy, 0, sx, sy, r * 3.2);
  grad.addColorStop(0, sys.color);
  grad.addColorStop(0.25, sys.color + '88');
  grad.addColorStop(1, sys.color + '00');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(sx, sy, r * 3.2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fff8e0';
  g.beginPath();
  g.arc(sx, sy, r * 0.55 * pulse, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = sys.color;
  g.beginPath();
  g.arc(sx, sy, r * pulse, 0, Math.PI * 2);
  g.fill();
  // Flare burn ring.
  if (flare) {
    g.strokeStyle = world.flare.state === 'warn' ? '#ffd76a' : '#ff5a1e';
    g.lineWidth = 2.5;
    g.globalAlpha = 0.7 + 0.3 * Math.sin(world.time * 9);
    g.beginPath();
    g.arc(sx, sy, 330 * cam.zoom, 0, Math.PI * 2);
    g.stroke();
    g.globalAlpha = 1;
  }
  // System name.
  g.fillStyle = '#dfe6ff';
  g.font = `600 ${Math.max(11, 13 * cam.zoom)}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.fillText(sys.name.toUpperCase(), sx, sy + r * 2.1);
}

function drawPlanet(g, cam, p, world) {
  if (!onScreen(cam, p.x, p.y, 300)) return;
  const [sx, sy] = toScreen(cam, p.x, p.y);
  const r = p.r * cam.zoom;
  const [c0, c1, c2] = planetColors(p.kind);
  const grad = g.createRadialGradient(sx - r * 0.35, sy - r * 0.35, r * 0.1, sx, sy, r);
  grad.addColorStop(0, c1);
  grad.addColorStop(0.6, c0);
  grad.addColorStop(1, c2);
  g.fillStyle = grad;
  g.beginPath();
  g.arc(sx, sy, r, 0, Math.PI * 2);
  g.fill();
  // Kind markers: gas bands, ice caps, lava cracks, crystal facets.
  g.save();
  g.beginPath();
  g.arc(sx, sy, r, 0, Math.PI * 2);
  g.clip();
  if (p.kind === 'gas') {
    g.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = -2; i <= 2; i++) g.fillRect(sx - r, sy + i * r * 0.32 - r * 0.07, r * 2, r * 0.14);
  } else if (p.kind === 'lava' || p.kind === 'volcanic') {
    g.strokeStyle = '#ffdd55';
    g.lineWidth = Math.max(1, 1.6 * cam.zoom);
    g.beginPath();
    g.moveTo(sx - r * 0.7, sy - r * 0.2);
    g.lineTo(sx - r * 0.1, sy + r * 0.3);
    g.lineTo(sx + r * 0.5, sy - r * 0.1);
    g.stroke();
  } else if (p.kind === 'ice') {
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.beginPath();
    g.ellipse(sx, sy - r * 0.72, r * 0.8, r * 0.3, 0, 0, Math.PI * 2);
    g.fill();
  } else if (p.kind === 'crystal') {
    g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.lineWidth = Math.max(1, 1.4 * cam.zoom);
    g.beginPath();
    g.moveTo(sx - r * 0.4, sy + r * 0.5);
    g.lineTo(sx, sy - r * 0.6);
    g.lineTo(sx + r * 0.4, sy + r * 0.5);
    g.stroke();
  }
  // Night side.
  g.fillStyle = 'rgba(2,2,12,0.28)';
  g.beginPath();
  g.arc(sx + r * 0.25, sy + r * 0.2, r * 0.95, 0, Math.PI * 2);
  g.fill();
  g.restore();
  // Scan ring: gold when charted, dashed white when not.
  if (p.scanned) {
    g.strokeStyle = '#ffd76a';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(sx, sy, r + 7, 0, Math.PI * 2);
    g.stroke();
  } else {
    g.strokeStyle = 'rgba(223,230,255,0.45)';
    g.setLineDash([5, 5]);
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(sx, sy, r + 7, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
  }
  // Rover marker + name.
  g.fillStyle = '#dfe6ff';
  g.font = `${Math.max(10, 12 * cam.zoom)}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.fillText(p.name + (p.rover ? '  ◈' : ''), sx, sy + r + 18);
  if (p.scanned) {
    g.fillStyle = '#ffd76a';
    g.fillText('✓', sx, sy - r - 8);
  }
}

function drawStation(g, cam, s) {
  if (!onScreen(cam, s.x, s.y, 200)) return;
  const [sx, sy] = toScreen(cam, s.x, s.y);
  g.save();
  g.translate(sx, sy);
  g.rotate(0.3);
  g.fillStyle = '#c8d4f2';
  g.fillRect(-16 * cam.zoom, -4 * cam.zoom, 32 * cam.zoom, 8 * cam.zoom);
  g.fillRect(-4 * cam.zoom, -16 * cam.zoom, 8 * cam.zoom, 32 * cam.zoom);
  g.fillStyle = '#ffd76a';
  g.beginPath();
  g.arc(0, 0, 6 * cam.zoom, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.fillStyle = '#dfe6ff';
  g.font = `${Math.max(10, 12 * cam.zoom)}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.fillText(s.name, sx, sy + 30 * cam.zoom);
  g.fillStyle = '#8fa3c8';
  g.fillText('STATION', sx, sy + 44 * cam.zoom);
}

function drawArtifact(g, cam, a, world) {
  if (a.scanned || !onScreen(cam, a.x, a.y, 200)) return;
  const [sx, sy] = toScreen(cam, a.x, a.y);
  const pulse = 1 + 0.25 * Math.sin(world.time * 3 + a.x);
  g.save();
  g.translate(sx, sy);
  g.rotate(Math.PI / 4);
  g.fillStyle = '#b8f6ff';
  g.shadowColor = '#7fe3ff';
  g.shadowBlur = 18 * pulse;
  const s = 10 * cam.zoom * pulse;
  g.fillRect(-s / 2, -s / 2, s, s);
  g.restore();
  g.fillStyle = '#b8f6ff';
  g.font = `600 ${Math.max(10, 12 * cam.zoom)}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.fillText('◆ ' + a.name, sx, sy + 26 * cam.zoom);
}

function drawDerelict(g, cam, d) {
  if (d.salvaged || !onScreen(cam, d.x, d.y, 150)) return;
  const [sx, sy] = toScreen(cam, d.x, d.y);
  g.save();
  g.translate(sx, sy);
  g.rotate(-0.5);
  g.strokeStyle = '#9a8a7a';
  g.lineWidth = 2;
  g.strokeRect(-14 * cam.zoom, -5 * cam.zoom, 28 * cam.zoom, 10 * cam.zoom);
  g.fillStyle = '#ff9a4d';
  g.beginPath();
  g.arc(14 * cam.zoom, 0, 3 * cam.zoom, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.fillStyle = '#c8b8a8';
  g.font = `${Math.max(10, 11 * cam.zoom)}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.fillText(d.name, sx, sy + 22 * cam.zoom);
}

function drawMeridian(g, cam, world) {
  const m = world.meridian;
  if (!m.revealed || m.scanned || !onScreen(cam, m.x, m.y, 200)) return;
  const [sx, sy] = toScreen(cam, m.x, m.y);
  const pulse = 1 + 0.3 * Math.sin(world.time * 4);
  g.save();
  g.translate(sx, sy);
  g.strokeStyle = '#ffd76a';
  g.lineWidth = 2.5;
  g.shadowColor = '#ffd76a';
  g.shadowBlur = 22 * pulse;
  g.beginPath();
  g.arc(0, 0, 18 * cam.zoom * pulse, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#ffd76a';
  g.beginPath();
  g.arc(0, 0, 5 * cam.zoom, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.fillStyle = '#ffd76a';
  g.font = `700 ${Math.max(11, 13 * cam.zoom)}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.fillText('★ MERIDIAN', sx, sy + 34 * cam.zoom);
}

function drawAsteroids(g, cam, world) {
  for (const a of world.asteroids) {
    if (a.mined) continue;
    if (!onScreen(cam, a.x, a.y, 80)) continue;
    const [sx, sy] = toScreen(cam, a.x, a.y);
    const r = a.r * cam.zoom;
    g.fillStyle = '#6e6258';
    g.beginPath();
    g.arc(sx, sy, r, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#8a7a6a';
    g.beginPath();
    g.arc(sx - r * 0.3, sy - r * 0.3, r * 0.45, 0, Math.PI * 2);
    g.fill();
  }
}

/** Draw all static bodies for the current camera. */
export function drawBodies(g, cam, world) {
  for (const sys of SYSTEMS) drawStar(g, cam, sys, world);
  drawAsteroids(g, cam, world);
  for (const p of world.planets) drawPlanet(g, cam, p, world);
  for (const s of world.stations) drawStation(g, cam, s);
  for (const a of world.artifacts) drawArtifact(g, cam, a, world);
  for (const d of world.derelicts) drawDerelict(g, cam, d);
  drawMeridian(g, cam, world);
}
