// STARLIGHT ATLAS III — keyboard input.
// One file, one job: turn key presses into the control object the sim
// steps with, plus the meta keys (pause, mute, restart, autopilot demo).
// No DOM writes here — main.js reads the state this module owns.
'use strict';

const KEYS = new Set();
let paused = false;
let muted = false;
let auto = false;
let restartWanted = false;
let dilemmaPick = null;

/** Attach listeners to `el` (the canvas' window). Safe to call once. */
export function attachInput(win) {
  win.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    KEYS.add(e.code);
    if (e.code === 'KeyP') paused = !paused;
    if (e.code === 'KeyM') muted = !muted;
    if (e.code === 'KeyR') restartWanted = true;
    if (e.code === 'KeyA' && e.shiftKey) auto = !auto;
    if (e.code === 'Digit1') dilemmaPick = 0;
    if (e.code === 'Digit2') dilemmaPick = 1;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
  });
  win.addEventListener('keyup', (e) => KEYS.delete(e.code));
  win.addEventListener('blur', () => KEYS.clear());
}

export function isPaused() { return paused; }
export function setPaused(v) { paused = v; }
export function isMuted() { return muted; }
export function isAuto() { return auto; }
export function setAuto(v) { auto = v; }
export function takeRestart() {
  const r = restartWanted;
  restartWanted = false;
  return r;
}
export function takeDilemmaPick() {
  const p = dilemmaPick;
  dilemmaPick = null;
  return p;
}

/** Build the sim control object from the current keys. */
export function readControls() {
  const c = {
    thrust: false, left: false, right: false, brake: false, boost: false,
    scan: false, interact: false, fire: false, land: false, jump: false,
    sell: false, refuel: false, buy: -1, undock: false, dilemma: null,
  };
  if (KEYS.has('KeyW') || KEYS.has('ArrowUp')) c.thrust = true;
  if (KEYS.has('KeyA') || KEYS.has('ArrowLeft')) c.left = true;
  if (KEYS.has('KeyD') || KEYS.has('ArrowRight')) c.right = true;
  if (KEYS.has('KeyS') || KEYS.has('ArrowDown')) c.brake = true;
  if (KEYS.has('ShiftLeft') || KEYS.has('ShiftRight')) c.boost = true;
  if (KEYS.has('Space')) c.scan = true;
  if (KEYS.has('KeyE')) c.interact = true;
  if (KEYS.has('KeyF')) c.fire = true;
  if (KEYS.has('KeyL')) c.land = true;
  if (KEYS.has('Space')) c.jump = true;
  // Docked business (only read while docked; harmless in flight): E sells
  // ore and refuels, Q undocks, number keys buy that upgrade.
  if (KEYS.has('KeyE')) { c.sell = true; c.refuel = true; }
  if (KEYS.has('KeyQ')) c.undock = true;
  for (let i = 0; i < 8; i++) {
    if (KEYS.has('Digit' + (i + 1))) { c.buy = i; break; }
  }
  return c;
}
