// STARLIGHT ATLAS III — heads-up display.
// One file, one job: everything drawn on top of the world — the atlas
// panel, fuel/hull bars, credits, discovery log, objective line, the
// minimap, the threat indicator, the dilemma modal, the docked station
// panel and the banner. Panels are opaque (0.88) so text never fights
// the starfield, and nothing overlaps: atlas left, log bottom-left,
// minimap bottom-right, objective top-centre.
'use strict';

import { SYSTEMS, UPGRADES, ECONOMY, WORLD_W, WORLD_H } from './config.js';
import { MEDALS } from './medals.js';

function panel(g, x, y, w, h) {
  g.fillStyle = 'rgba(6,10,28,0.88)';
  g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(127,163,200,0.45)';
  g.lineWidth = 1;
  g.strokeRect(x + 0.5, y + 0.5, w, h);
}

function bar(g, x, y, w, h, frac, color, bg) {
  g.fillStyle = bg || 'rgba(255,255,255,0.12)';
  g.fillRect(x, y, w, h);
  g.fillStyle = color;
  g.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
}

function drawAtlas(g, world) {
  const s = world.ship;
  const st = world.stats;
  panel(g, 12, 12, 228, 226);
  g.fillStyle = '#ffd76a';
  g.font = '700 14px system-ui, sans-serif';
  g.textAlign = 'left';
  g.fillText(`ATLAS  ${st.systemsMapped}/12`, 24, 34);
  g.fillStyle = '#dfe6ff';
  g.font = '12px system-ui, sans-serif';
  let y = 52;
  for (const sys of SYSTEMS) {
    const done = world.planets.filter((p) => p.system === sys.id && p.scanned).length;
    const total = world.planets.filter((p) => p.system === sys.id).length;
    const mapped = done === total && total > 0;
    g.fillStyle = mapped ? '#ffd76a' : '#dfe6ff';
    g.fillText(`${mapped ? '✓' : '·'} ${sys.name}`, 24, y);
    g.fillStyle = '#8fa3c8';
    g.textAlign = 'right';
    g.fillText(`${done}/${total}`, 228, y);
    g.textAlign = 'left';
    y += 11;
  }
  // Fuel / hull bars with numbers (below the system list, never over it).
  g.fillStyle = '#dfe6ff';
  g.font = '12px system-ui, sans-serif';
  g.fillText('FUEL', 24, 198);
  bar(g, 70, 188, 120, 10, s.fuel / s.fuelMax, s.fuel < 30 ? '#ff5d5d' : '#7ddc8f');
  g.fillStyle = '#dfe6ff';
  g.textAlign = 'right';
  g.fillText(`${Math.round(s.fuel)}`, 228, 198);
  g.textAlign = 'left';
  g.fillText('HULL', 24, 218);
  bar(g, 70, 208, 120, 10, s.hull / 100, s.hull < 30 ? '#ff5d5d' : '#7cc4ff');
  g.fillStyle = '#dfe6ff';
  g.textAlign = 'right';
  g.fillText(`${Math.round(s.hull)}`, 228, 218);
  g.textAlign = 'left';
}

function drawWallet(g, world) {
  const s = world.ship;
  panel(g, 12, 246, 228, 64);
  g.fillStyle = '#ffd76a';
  g.font = '700 16px system-ui, sans-serif';
  g.fillText(`◈ ${Math.floor(s.credits)} cr`, 24, 270);
  g.fillStyle = '#dfe6ff';
  g.font = '12px system-ui, sans-serif';
  g.fillText(`⛏ ${s.ore}/${s.oreCap} ore`, 24, 290);
  g.fillStyle = '#8fa3c8';
  g.fillText(`◆ ${world.stats.artifactsScanned}/5   🏅 ${world.medals.size}/12   ❖ ${world.stats.dilemmasSolved}/12   ◆ ${world.stats.samples} samples`, 24, 306);
}

function drawObjective(g, world) {
  const st = world.stats;
  let text;
  if (!world.meridian.revealed) {
    text = `Chart the Hollow Reach — ${st.planetsScanned}/18 planets, ${st.artifactsScanned}/5 artifacts`;
  } else if (!world.meridian.scanned) {
    text = `★ The Meridian is revealed — fly to Veyra Prime and scan the wreck!`;
  } else {
    text = '★ SECTOR CHARTED';
  }
  // Docked, the station panel owns the top-right: shift the objective
  // left and shorten it so it fits between the atlas and station panels.
  const cx = world.docked ? 540 : 640;
  if (world.docked && !world.meridian.scanned) {
    text = '★ Meridian revealed — fly to Veyra Prime!';
  }
  g.font = '600 14px system-ui, sans-serif';
  const w = g.measureText(text).width + 28;
  panel(g, cx - w / 2, 12, w, 30);
  g.fillStyle = world.meridian.revealed && !world.meridian.scanned ? '#ffd76a' : '#dfe6ff';
  g.textAlign = 'center';
  g.fillText(text, cx, 32);
  g.textAlign = 'left';
}

function drawLog(g, world) {
  const entries = world.log.slice(-6);
  panel(g, 12, 720 - 16 - entries.length * 18 - 12, 460, entries.length * 18 + 12);
  g.font = '12px system-ui, sans-serif';
  let y = 720 - 16 - (entries.length - 1) * 18;
  for (const e of entries) {
    g.fillStyle = '#c8d4f2';
    g.fillText(e.length > 72 ? e.slice(0, 72) + '…' : e, 24, y);
    y += 18;
  }
}

function drawMinimap(g, world) {
  const mw = 190;
  const mh = 118;
  const mx = 1280 - mw - 12;
  const my = 720 - mh - 12;
  panel(g, mx, my, mw, mh);
  const sx = (x) => mx + (x / WORLD_W) * mw;
  const sy = (y) => my + (y / WORLD_H) * mh;
  for (const sys of SYSTEMS) {
    g.fillStyle = sys.color;
    g.beginPath();
    g.arc(sx(sys.x), sy(sys.y), 2.5, 0, Math.PI * 2);
    g.fill();
  }
  for (const p of world.planets) {
    g.fillStyle = p.scanned ? '#ffd76a' : '#8fa3c8';
    g.beginPath();
    g.arc(sx(p.x), sy(p.y), p.scanned ? 2 : 1.5, 0, Math.PI * 2);
    g.fill();
  }
  for (const a of world.artifacts) {
    if (a.scanned) continue;
    g.fillStyle = '#b8f6ff';
    g.fillRect(sx(a.x) - 2, sy(a.y) - 2, 4, 4);
  }
  if (world.meridian.revealed && !world.meridian.scanned) {
    g.fillStyle = '#ffd76a';
    g.beginPath();
    g.arc(sx(world.meridian.x), sy(world.meridian.y), 3.5, 0, Math.PI * 2);
    g.fill();
  }
  // Viewport box + ship.
  const cam = world._cam;
  if (cam) {
    g.strokeStyle = 'rgba(223,230,255,0.5)';
    g.lineWidth = 1;
    const vw = (cam.w / cam.zoom / WORLD_W) * mw;
    const vh = (cam.h / cam.zoom / WORLD_H) * mh;
    g.strokeRect(sx(cam.x - cam.w / cam.zoom / 2) , sy(cam.y - cam.h / cam.zoom / 2), vw, vh);
  }
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(sx(world.ship.x), sy(world.ship.y), 3, 0, Math.PI * 2);
  g.fill();
  // Threat indicator: nearest live drone.
  let threat = null;
  let threatD = Infinity;
  for (const d of world.drones) {
    if (d.hull <= 0) continue;
    const dd = Math.hypot(d.x - world.ship.x, d.y - world.ship.y);
    if (dd < threatD) { threatD = dd; threat = d; }
  }
  if (threat && threatD < 400) {
    g.fillStyle = '#ff5d5d';
    g.font = '700 12px system-ui, sans-serif';
    g.textAlign = 'right';
    g.fillText(`⚠ PIRATE ${Math.round(threatD)}u`, mx + mw - 8, my - 8);
    g.textAlign = 'left';
  }
}

function drawBanner(g, world) {
  if (!world.banner) return;
  if (world.time > world.banner.until) { world.banner = null; return; }
  const b = world.banner;
  g.font = '700 18px system-ui, sans-serif';
  const w = g.measureText(b.text).width + 36;
  g.fillStyle = 'rgba(6,10,28,0.88)';
  g.fillRect((1280 - w) / 2, 56, w, 34);
  g.strokeStyle = 'rgba(255,215,106,0.6)';
  g.strokeRect((1280 - w) / 2 + 0.5, 56.5, w, 34);
  g.fillStyle = '#ffd76a';
  g.textAlign = 'center';
  g.fillText(b.text, 640, 79);
  g.textAlign = 'left';
}

function drawDilemma(g, world) {
  const d = world.activeDilemma;
  if (!d) return;
  // Dim the world, then the modal.
  g.fillStyle = 'rgba(2,4,14,0.72)';
  g.fillRect(0, 0, 1280, 720);
  const w = 620;
  const h = 280;
  const x = (1280 - w) / 2;
  const y = (720 - h) / 2;
  panel(g, x, y, w, h);
  g.fillStyle = '#ffd76a';
  g.font = '700 20px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('❖ ' + d.title, 640, y + 44);
  g.fillStyle = '#dfe6ff';
  g.font = '15px system-ui, sans-serif';
  wrapText(g, d.text, 640, y + 78, w - 80, 22);
  d.choices.forEach((ch, i) => {
    const cy = y + 150 + i * 44;
    g.fillStyle = 'rgba(127,163,200,0.18)';
    g.fillRect(x + 40, cy, w - 80, 34);
    g.strokeStyle = 'rgba(127,163,200,0.5)';
    g.strokeRect(x + 40.5, cy + 0.5, w - 80, 34);
    g.fillStyle = '#dfe6ff';
    g.font = '14px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillText(`[${i + 1}] ${ch.label}`, x + 56, cy + 22);
  });
  g.textAlign = 'center';
  g.fillStyle = '#8fa3c8';
  g.font = '12px system-ui, sans-serif';
  g.fillText('Press 1 or 2 — the game waits for you', 640, y + h - 14);
  g.textAlign = 'left';
}

function wrapText(g, text, cx, y, maxW, lh) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (g.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  for (const l of lines) {
    g.fillText(l, cx, y);
    y += lh;
  }
}

function drawDocked(g, world) {
  if (!world.docked) return;
  const st = world.docked;
  const s = world.ship;
  const w = 420;
  const h = 320;
  const x = 1280 - w - 12;
  const y = 12;
  panel(g, x, y, w, h);
  g.fillStyle = '#ffd76a';
  g.font = '700 16px system-ui, sans-serif';
  g.fillText(`⚓ ${st.name}`, x + 16, y + 30);
  g.fillStyle = '#8fa3c8';
  g.font = '12px system-ui, sans-serif';
  g.fillText(`Sell price ×${st.mult} — hull repaired on docking`, x + 16, y + 50);
  // Refuel / sell hints.
  g.fillStyle = '#dfe6ff';
  g.font = '13px system-ui, sans-serif';
  g.fillText(`Fuel ${Math.round(s.fuel)}/${s.fuelMax} — E: refuel 25 for ${ECONOMY.refuelPrice} cr`, x + 16, y + 80);
  g.fillText(`Ore ${s.ore} — E: sell all (${Math.floor(s.ore * st.mult)} cr)`, x + 16, y + 102);
  g.fillText('E: dock business   Q: undock', x + 16, y + 124);
  // Upgrades list.
  g.fillStyle = '#ffd76a';
  g.font = '700 13px system-ui, sans-serif';
  g.fillText('UPGRADES', x + 16, y + 154);
  let uy = 174;
  UPGRADES.forEach((up, i) => {
    const owned = s.upgrades.has(up.id);
    g.fillStyle = owned ? '#7ddc8f' : '#dfe6ff';
    g.font = '12px system-ui, sans-serif';
    g.fillText(`${owned ? '✓' : `${i + 1}.`} ${up.name} — ${owned ? 'owned' : up.price + ' cr'}`, x + 16, uy);
    uy += 17;
  });
  g.fillStyle = '#8fa3c8';
  g.font = '12px system-ui, sans-serif';
  g.fillText('Buy with number keys 1–8 while docked', x + 16, y + h - 14);
}

/** Draw the whole HUD for `world` on canvas context `g`. */
export function drawHUD(g, world) {
  if (world.mode === 'rover') return; // the rover scene draws its own HUD
  drawAtlas(g, world);
  drawWallet(g, world);
  drawObjective(g, world);
  drawLog(g, world);
  drawMinimap(g, world);
  drawBanner(g, world);
  drawDocked(g, world);
  drawDilemma(g, world);
}
