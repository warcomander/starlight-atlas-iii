// STARLIGHT ATLAS III — entry point.
// One file, one job: boot the game, run the fixed-step loop, own the
// screen state (title / play / win / lose / pause) and expose the
// screenshot mode the dossier tool drives (?shot=cover|rover|station|win).
// The loop steps the sim at a fixed 1/60 s and renders every animation
// frame; the sim never sees the wall clock, so replays are exact.
'use strict';

import { createWorld, stepWorld, autopilotControls, DT } from './sim.js';
import { makeCamera, updateCamera, renderFrame } from './render.js';
import { attachInput, readControls, isPaused, setPaused, isMuted, isAuto, setAuto, takeRestart, takeDilemmaPick } from './input.js';
import { ensureAudio, setMuted, setThrust, sfxLaser, sfxScan, sfxCharted, sfxDock, sfxBuy, sfxExplosion, sfxPickup, sfxClick, sfxWarn, sfxWin } from './audio.js';
import { buildShot } from './shots.js';
import { SHOT_ZOOM } from './config.js';

const SEED = 20261204;
const canvas = document.getElementById('game');
const g = canvas.getContext('2d');

let world = createWorld(SEED);
let cam = makeCamera();
let screen = 'title'; // title | play | win | lose | pause
let acc = 0;
let last = 0;
let prevPlanets = 0;
let prevArtifacts = 0;
let prevDrones = 0;
let prevMedals = 0;
let prevDocked = null;
let prevPhase = 'play';

attachInput(window);

function reset() {
  world = createWorld(SEED);
  cam = makeCamera();
  cam.x = world.ship.x;
  cam.y = world.ship.y;
  screen = 'title';
  prevPlanets = 0;
  prevArtifacts = 0;
  prevDrones = 0;
  prevMedals = 0;
  prevDocked = null;
  prevPhase = 'play';
}

/** Sound effects for the events that just happened in the world. */
function playEvents(c) {
  if (c.fire) sfxLaser();
  if (c.thrust) setThrust(1);
  else setThrust(0);
  if (world.stats.planetsScanned > prevPlanets || world.stats.artifactsScanned > prevArtifacts) {
    sfxCharted();
    prevPlanets = world.stats.planetsScanned;
    prevArtifacts = world.stats.artifactsScanned;
  }
  if (world.stats.dronesDestroyed > prevDrones) {
    sfxExplosion();
    prevDrones = world.stats.dronesDestroyed;
  }
  if (world.medals.size > prevMedals) {
    sfxPickup();
    prevMedals = world.medals.size;
  }
  if (world.docked && !prevDocked) sfxDock();
  prevDocked = world.docked;
  if (world.phase === 'win' && prevPhase !== 'win') sfxWin();
  prevPhase = world.phase;
}

function step() {
  if (takeRestart()) { reset(); return; }
  setMuted(isMuted());
  if (screen === 'title') {
    if (readControls().thrust || readControls().scan) {
      ensureAudio();
      sfxClick();
      screen = 'play';
    }
    return;
  }
  if (isPaused()) {
    if (screen === 'play') screen = 'pause';
    else if (screen === 'pause') screen = 'play';
    setPaused(false);
    return;
  }
  if (screen === 'pause') return;
  if (screen === 'win' || screen === 'lose') return;

  // Play: controls come from the keyboard, or the autopilot in demo mode.
  let c;
  if (isAuto()) {
    c = autopilotControls(world);
  } else {
    c = readControls();
    const pick = takeDilemmaPick();
    if (pick !== null && world.activeDilemma) c.dilemma = pick;
    // Docked buying via number keys is already in readControls (c.buy).
  }
  if (world.activeDilemma && c.dilemma === null && !isAuto()) {
    // A dilemma freezes the world until the player picks — step nothing.
    return;
  }
  world.lastThrust = c.thrust;
  const before = world.phase;
  stepWorld(world, c, DT);
  playEvents(c);
  updateCamera(cam, world, DT);
  if (world.phase === 'win' && before === 'play') screen = 'win';
  if (world.phase === 'lose' && before === 'play') screen = 'lose';
}

function frame(t) {
  requestAnimationFrame(frame);
  if (!last) last = t;
  const elapsed = Math.min(0.1, (t - last) / 1000);
  last = t;
  if (screen !== 'title') {
    acc += elapsed;
    let n = 0;
    while (acc >= DT && n < 5) {
      step();
      acc -= DT;
      n += 1;
    }
    if (n === 5) acc = 0;
  } else {
    // Title screen: idle-drift the camera over Solmar for a living backdrop.
    world.time += DT;
    cam.x = world.ship.x + Math.sin(world.time * 0.05) * 120;
    cam.y = world.ship.y + Math.cos(world.time * 0.04) * 80;
  }
  renderFrame(g, cam, world, screen === 'pause' ? 'pause' : screen);
}

// ---- screenshot mode: ?shot=cover|rover|station|win renders one frame
// of a late-game state and flags readiness for the capture tool.
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
if (shotName) {
  const shot = buildShot(shotName);
  if (shot) {
    world = shot.world;
    cam = makeCamera();
    cam.x = shot.focus.x;
    cam.y = shot.focus.y;
    cam.zoom = SHOT_ZOOM;
    screen = shotName === 'win' ? 'win' : 'play';
    renderFrame(g, cam, world, screen);
    document.title = 'SHOT-READY';
    window.__atlasShotReady = true;
  } else {
    document.title = 'SHOT-UNKNOWN';
  }
} else {
  cam.x = world.ship.x;
  cam.y = world.ship.y;
  requestAnimationFrame(frame);
}

// Demo autopilot toggle for the title screen (Shift+A in input.js).
window.__atlas = {
  get world() { return world; },
  get screen() { return screen; },
  toggleAuto() { setAuto(!isAuto()); return isAuto(); },
};
