// STARLIGHT ATLAS III — frame renderer.
// One file, one job: own the camera and compose one frame — background,
// bodies, actors, HUD, screens — in the right order. The camera follows
// the ship (or the rover's planet in surface view), clamped to the world
// bounds, and lerps so the view glides instead of snapping.
'use strict';

import { WORLD_W, WORLD_H, LIVE_ZOOM } from './config.js';
import { drawBackground } from './bg.js';
import { drawBodies } from './bodies.js';
import { drawShip, drawDrones, drawBolts, drawParticles, drawRoverScene } from './actors.js';
import { drawHUD } from './hud.js';
import { drawTitle, drawWin, drawLose, drawPause, drawMedalToast } from './screens.js';

/** Make a camera for a 1280×720 canvas. */
export function makeCamera() {
  return { x: WORLD_W / 2, y: WORLD_H / 2, zoom: LIVE_ZOOM, w: 1280, h: 720 };
}

/** Follow the ship (or the rover planet) with a soft lerp. */
export function updateCamera(cam, world, dt) {
  let tx;
  let ty;
  if (world.mode === 'rover' && world.rover) {
    tx = world.rover.planet.x;
    ty = world.rover.planet.y;
  } else {
    tx = world.ship.x;
    ty = world.ship.y;
  }
  const k = 1 - Math.pow(0.001, dt);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  const vw = cam.w / cam.zoom / 2;
  const vh = cam.h / cam.zoom / 2;
  cam.x = Math.max(vw, Math.min(WORLD_W - vw, cam.x));
  cam.y = Math.max(vh, Math.min(WORLD_H - vh, cam.y));
}

/**
 * Render one frame. `screen` is 'title' | 'play' | 'win' | 'lose' | 'pause'.
 * The world is stashed on the camera for the minimap viewport box.
 */
export function renderFrame(g, cam, world, screen) {
  world._cam = cam;
  if (world.mode === 'rover' && screen === 'play') {
    drawRoverScene(g, cam, world);
    drawMedalToast(g, world);
    if (screen === 'pause') drawPause(g);
    return;
  }
  drawBackground(g, cam, world);
  drawBodies(g, cam, world);
  drawDrones(g, cam, world);
  drawBolts(g, cam, world);
  drawShip(g, cam, world);
  drawParticles(g, cam, world);
  if (screen === 'play') {
    drawHUD(g, world);
    drawMedalToast(g, world);
  } else if (screen === 'title') {
    drawTitle(g, world);
  } else if (screen === 'win') {
    drawHUD(g, world);
    drawWin(g, world);
  } else if (screen === 'lose') {
    drawHUD(g, world);
    drawLose(g, world);
  } else if (screen === 'pause') {
    drawHUD(g, world);
    drawPause(g);
  }
}
