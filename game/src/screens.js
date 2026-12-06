// STARLIGHT ATLAS III — full screens.
// One file, one job: the title screen, the win screen, the lose screen
// and the pause overlay. Each is a flat canvas panel over a dimmed
// world — no DOM, so screenshots capture them exactly as the player
// sees them.
'use strict';

import { MEDALS } from './medals.js';

function dim(g) {
  g.fillStyle = 'rgba(2,4,14,0.78)';
  g.fillRect(0, 0, 1280, 720);
}

function title(g, text, sub, y) {
  g.fillStyle = '#ffd76a';
  g.font = '700 44px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText(text, 640, y);
  g.fillStyle = '#dfe6ff';
  g.font = '18px system-ui, sans-serif';
  g.fillText(sub, 640, y + 34);
  g.textAlign = 'left';
}

/** Title: the game's name, the mission, the controls. */
export function drawTitle(g, world) {
  dim(g);
  title(g, 'STARLIGHT ATLAS III', 'Chart the Hollow Reach — 12 systems, 18 planets, 5 artifacts', 190);
  g.fillStyle = '#c8d4f2';
  g.font = '16px system-ui, sans-serif';
  g.textAlign = 'center';
  const lines = [
    'Scan every planet, find the 5 lost artifacts, and locate the Meridian wreck.',
    'Mine ore, sell at stations, buy upgrades, ride slingshots — and mind the pirates.',
    'Land the rover on garden worlds to collect core samples worth 40 cr each.',
  ];
  lines.forEach((l, i) => g.fillText(l, 640, 270 + i * 26));
  g.fillStyle = '#8fa3c8';
  g.font = '14px system-ui, sans-serif';
  const keys = [
    'W thrust    A/D turn    S brake    Shift boost    SPACE scan',
    'E dock / mine / salvage    F fire laser    L land rover    1–8 buy upgrades',
    'P pause    M mute    R restart    Shift+A autopilot demo',
  ];
  keys.forEach((l, i) => g.fillText(l, 640, 380 + i * 24));
  g.fillStyle = '#ffd76a';
  g.font = '700 20px system-ui, sans-serif';
  const blink = 0.6 + 0.4 * Math.sin(world.time * 3);
  g.globalAlpha = blink;
  g.fillText('Press W or SPACE to launch', 640, 500);
  g.globalAlpha = 1;
  g.textAlign = 'left';
}

/** Win: SECTOR CHARTED with the full run stats. */
export function drawWin(g, world) {
  dim(g);
  const s = world.winStats || {};
  title(g, '★ SECTOR CHARTED ★', 'The Hollow Reach is mapped — the Meridian is found', 150);
  const rows = [
    ['Systems mapped', `${s.systems ?? 0} / 12`],
    ['Planets charted', `${s.planets ?? 0} / 18`],
    ['Artifacts scanned', `${s.artifacts ?? 0} / 5`],
    ['Drones destroyed', `${s.drones ?? 0}`],
    ['Rover samples', `${s.samples ?? 0}`],
    ['Medals', `${s.medals ?? 0} / 12`],
    ['Dilemmas solved', `${s.dilemmas ?? 0} / 12`],
    ['Slingshots ridden', `${s.slingshots ?? 0}`],
    ['Time', `${Math.floor((s.time ?? 0) / 60)}:${String((s.time ?? 0) % 60).padStart(2, '0')}`],
    ['Hull left', `${s.hull ?? 0}`],
    ['Credits held', `${s.credits ?? 0}`],
  ];
  g.font = '16px system-ui, sans-serif';
  let y = 240;
  for (const [k, v] of rows) {
    g.fillStyle = '#8fa3c8';
    g.textAlign = 'right';
    g.fillText(k, 600, y);
    g.fillStyle = '#dfe6ff';
    g.textAlign = 'left';
    g.fillText(v, 660, y);
    y += 26;
  }
  g.fillStyle = '#ffd76a';
  g.font = '700 26px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText(`SCORE  ${s.score ?? 0}`, 640, y + 20);
  g.fillStyle = '#8fa3c8';
  g.font = '14px system-ui, sans-serif';
  g.fillText('Press R to chart it again', 640, y + 56);
  g.textAlign = 'left';
}

/** Lose: the reason, plus what was charted before the end. */
export function drawLose(g, world) {
  dim(g);
  title(g, 'RUN LOST', world.loseReason || 'The Hollow Reach keeps its secrets', 220);
  g.fillStyle = '#c8d4f2';
  g.font = '16px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText(
    `Charted ${world.stats.planetsScanned}/18 planets, ${world.stats.artifactsScanned}/5 artifacts, ${world.medals.size}/12 medals`,
    640, 300,
  );
  g.fillStyle = '#8fa3c8';
  g.font = '14px system-ui, sans-serif';
  g.fillText('Press R to try again — the Reach is patient', 640, 340);
  g.textAlign = 'left';
}

/** Pause overlay. */
export function drawPause(g) {
  dim(g);
  g.fillStyle = '#dfe6ff';
  g.font = '700 36px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('PAUSED', 640, 350);
  g.fillStyle = '#8fa3c8';
  g.font = '15px system-ui, sans-serif';
  g.fillText('Press P to resume', 640, 388);
  g.textAlign = 'left';
}

/** Medal toast: the newest medal, bottom-centre, briefly. */
export function drawMedalToast(g, world) {
  if (world.medals.size === 0) return;
  const last = [...world.medals].pop();
  const m = MEDALS.find((x) => x.id === last);
  if (!m) return;
  g.font = '600 14px system-ui, sans-serif';
  const text = `🏅 ${m.name} — ${m.desc}`;
  const w = g.measureText(text).width + 28;
  g.fillStyle = 'rgba(6,10,28,0.88)';
  g.fillRect((1280 - w) / 2, 720 - 52, w, 30);
  g.strokeStyle = 'rgba(255,215,106,0.6)';
  g.strokeRect((1280 - w) / 2 + 0.5, 720 - 51.5, w, 30);
  g.fillStyle = '#ffd76a';
  g.textAlign = 'center';
  g.fillText(text, 640, 720 - 32);
  g.textAlign = 'left';
}
