// STARLIGHT ATLAS III — space background.
// One file, one job: the deep-space backdrop — a seeded starfield with
// parallax, plus soft nebula blobs in the twelve system colours. The
// stars are generated once from the world seed, so the backdrop is
// identical every run; only the camera moves.
'use strict';

import { WORLD_W, WORLD_H, SYSTEMS } from './config.js';
import { makeRng } from './rng.js';

let stars = null;
let nebulas = null;

function build(seed) {
  const rng = makeRng(seed ^ 0x51ab);
  stars = [];
  for (let i = 0; i < 520; i++) {
    stars.push({
      x: rng() * WORLD_W, y: rng() * WORLD_H,
      r: 0.6 + rng() * 1.7, tw: rng() * Math.PI * 2,
      c: rng() < 0.75 ? '#dfe6ff' : rng() < 0.5 ? '#ffd76a' : '#9fd8ff',
      layer: 0.25 + rng() * 0.55,
    });
  }
  nebulas = SYSTEMS.map((s) => ({
    x: s.x, y: s.y, r: 520 + rng() * 260, color: s.color, a: 0.05 + rng() * 0.04,
  }));
}

/** Draw the background for camera `cam` ({x, y, zoom, w, h}). */
export function drawBackground(g, cam, world) {
  if (!stars) build(world.seed);
  const { w, h } = cam;
  g.fillStyle = '#04040f';
  g.fillRect(0, 0, w, h);
  // Nebula wash, drawn in world space so it stays glued to its system.
  for (const n of nebulas) {
    const sx = (n.x - cam.x) * cam.zoom + w / 2;
    const sy = (n.y - cam.y) * cam.zoom + h / 2;
    const r = n.r * cam.zoom;
    if (sx < -r || sx > w + r || sy < -r || sy > h + r) continue;
    const grad = g.createRadialGradient(sx, sy, 0, sx, sy, r);
    grad.addColorStop(0, n.color + '22');
    grad.addColorStop(1, n.color + '00');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(sx, sy, r, 0, Math.PI * 2);
    g.fill();
  }
  // Parallax stars: each layer drifts at its own fraction of the camera.
  const t = world.time;
  for (const s of stars) {
    const px = (s.x - cam.x * s.layer) * cam.zoom + w / 2;
    const py = (s.y - cam.y * s.layer) * cam.zoom + h / 2;
    if (px < -4 || px > w + 4 || py < -4 || py > h + 4) continue;
    const a = 0.45 + 0.4 * Math.sin(t * 1.3 + s.tw);
    g.globalAlpha = Math.max(0.15, Math.min(1, a));
    g.fillStyle = s.c;
    g.beginPath();
    g.arc(px, py, s.r * cam.zoom, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
}
