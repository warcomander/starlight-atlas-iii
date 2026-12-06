// STARLIGHT ATLAS III — procedural sound.
// One file, one job: every sound the game makes, synthesized with
// WebAudio oscillators — no audio files, no network. A tiny synth per
// effect: laser zap, scan blip, dock chime, explosion, pickup, UI click,
// and a low thrust hum that follows the engine. Silent until the first
// user gesture creates the AudioContext (browsers require it).
'use strict';

let ctx = null;
let master = null;
let humOsc = null;
let humGain = null;
let mutedFlag = false;

/** Create the context on first user gesture; safe to call repeatedly. */
export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
    humOsc = ctx.createOscillator();
    humOsc.type = 'sawtooth';
    humOsc.frequency.value = 42;
    humGain = ctx.createGain();
    humGain.gain.value = 0;
    humOsc.connect(humGain);
    humGain.connect(master);
    humOsc.start();
  } catch (_) {
    ctx = null;
  }
}

export function setMuted(m) {
  mutedFlag = m;
  if (master) master.gain.value = m ? 0 : 0.35;
}

function blip(freq0, freq1, dur, type, vol) {
  if (!ctx || mutedFlag) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, freq1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur);
}

/** Thrust hum follows `on` (0..1). */
export function setThrust(on) {
  if (!ctx || !humGain) return;
  humGain.gain.setTargetAtTime(mutedFlag ? 0 : on * 0.08, ctx.currentTime, 0.05);
  humOsc.frequency.setTargetAtTime(42 + on * 30, ctx.currentTime, 0.05);
}

export function sfxLaser() { blip(880, 220, 0.12, 'square', 0.12); }
export function sfxScan() { blip(660, 990, 0.18, 'sine', 0.15); }
export function sfxCharted() { blip(523, 784, 0.3, 'triangle', 0.2); blip(784, 1046, 0.3, 'triangle', 0.15); }
export function sfxDock() { blip(392, 523, 0.25, 'triangle', 0.18); }
export function sfxBuy() { blip(1046, 1318, 0.15, 'sine', 0.15); }
export function sfxExplosion() { blip(160, 40, 0.4, 'sawtooth', 0.25); }
export function sfxPickup() { blip(990, 1320, 0.12, 'sine', 0.15); }
export function sfxClick() { blip(700, 700, 0.06, 'square', 0.08); }
export function sfxWarn() { blip(220, 220, 0.2, 'square', 0.12); }
export function sfxWin() {
  [523, 659, 784, 1046].forEach((f, i) => {
    setTimeout(() => blip(f, f, 0.35, 'triangle', 0.2), i * 140);
  });
}
