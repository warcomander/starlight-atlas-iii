// STARLIGHT ATLAS III — world simulation.
// One file, one job: own the world object and drive one fixed step of
// it. The rules live in the focused modules around it (sector, flares,
// drones, weapons, economy, missions, rover, dilemmas, slingshot); this
// file only assembles a fresh world and runs the step in the right order:
// dilemma, flare, slingshot, docking, flight, collisions, scanning,
// mining, salvage, landing, weapons, drones, rescue, win/lose.
// DOM-free and fully deterministic: same seed + same controls + fixed
// 1/60 s steps always replay the same run, so the headless wintest
// proves the game is winnable. Two RNG streams: `rng` for gameplay and
// `fxRng` for particles, so visual effects can never disturb a replay.
'use strict';

import {
  WORLD_W, WORLD_H, SHIP, SCAN, MINE, SALVAGE, ECONOMY, UPGRADES,
  SYSTEMS,
} from './config.js';
import { makeRng } from './rng.js';
import { buildSector, nearestStation, scanSeconds, systemsMappedCount } from './sector.js';
import { advanceFlare } from './flares.js';
import { stepDrones } from './drones.js';
import { fireBolt, stepBolts } from './weapons.js';
import { stepParticles } from './particles.js';
import { sellOre, refuelShip, buyUpgrade, leaveDock } from './economy.js';
import {
  showBanner, endRun, completeRun, notePlanetCharted, noteArtifactCharted,
} from './missions.js';
import { stepRover, landRover, takeoffRover } from './rover.js';
import { dilemmaForSystem, openDilemma, resolveDilemma } from './dilemmas.js';
import { checkMedals } from './medals.js';
import { stepSlingshot } from './slingshot.js';
import { autopilotControls } from './pilot.js';
import { dist, clamp, noteLog, angleDiff } from './util.js';

export { autopilotControls };
export const DT = 1 / 60;

// ---------------------------------------------------------------- creation

/** A fresh world for `seed`. Planets are hand-placed; only asteroids vary. */
export function createWorld(seed) {
  const sector = buildSector(seed);
  const solmar = SYSTEMS[0];
  return {
    seed,
    rng: sector.rng,
    fxRng: makeRng((seed ^ 0x9e3779b9) >>> 0),
    time: 0,
    phase: 'play', // play | win | lose
    loseReason: '',
    winStats: null,
    mode: 'ship', // ship | rover
    rover: null,
    docked: null,
    banner: null,
    activeDilemma: null,
    dilemmasDone: new Set(),
    medals: new Set(),
    slingCooldowns: {},
    fireTimer: 0,
    collideTimer: 0,
    scanTarget: null,
    scanProgress: 0,
    mineTarget: null,
    mineProgress: 0,
    salvageTarget: null,
    salvageProgress: 0,
    flare: { state: 'idle', timer: 30, x: 0, y: 0, system: '' },
    bolts: [],
    particles: [],
    log: ['◆ Welcome to the Hollow Reach — chart 12 systems, find the Meridian.'],
    stats: {
      planetsScanned: 0, systemsMapped: 0, artifactsScanned: 0,
      dronesDestroyed: 0, salvages: 0, landings: 0, samples: 0,
      dilemmasSolved: 0, discoveries: 0, slingshots: 0,
      shotsFired: 0, oreSold: 0,
    },
    meridian: { id: 'meridian', name: 'Meridian', x: 2150, y: 1560, revealed: false, scanned: false, system: 'veyra' },
    ship: {
      x: solmar.x - 230, y: solmar.y + 130, vx: 0, vy: 0, angle: -Math.PI / 2,
      hull: SHIP.hullMax, fuel: SHIP.fuelMax, fuelMax: SHIP.fuelMax,
      credits: ECONOMY.startCredits, ore: 0, oreCap: ECONOMY.oreCap,
      upgrades: new Set(), inNyx: false,
    },
    planets: sector.planets,
    stations: sector.stations,
    artifacts: sector.artifacts,
    derelicts: sector.derelicts,
    drones: sector.drones,
    asteroids: sector.asteroids,
    shotZoom: 0.8,
  };
}

// ---------------------------------------------------------------- helpers

function nearestScannable(world) {
  const ship = world.ship;
  let best = null;
  let bestD = Infinity;
  const consider = (x, y, kind, ref) => {
    const d = dist(ship.x, ship.y, x, y);
    if (d < SHIP.scanRange && d < bestD) { bestD = d; best = { kind, ref, x, y }; }
  };
  for (const p of world.planets) if (!p.scanned) consider(p.x, p.y, 'planet', p);
  for (const a of world.artifacts) if (!a.scanned) consider(a.x, a.y, 'artifact', a);
  if (world.meridian.revealed && !world.meridian.scanned) {
    consider(world.meridian.x, world.meridian.y, 'meridian', world.meridian);
  }
  return best;
}

function nearestMineable(world) {
  const ship = world.ship;
  let best = null;
  let bestD = Infinity;
  for (const a of world.asteroids) {
    if (a.mined) continue;
    const d = dist(ship.x, ship.y, a.x, a.y);
    if (d < SHIP.mineRange && d < bestD) { bestD = d; best = a; }
  }
  return best;
}

function nearestSalvageable(world) {
  const ship = world.ship;
  let best = null;
  let bestD = Infinity;
  for (const d of world.derelicts) {
    if (d.salvaged) continue;
    const dd = dist(ship.x, ship.y, d.x, d.y);
    if (dd < SHIP.mineRange && dd < bestD) { bestD = dd; best = d; }
  }
  return best;
}

function nearestRoverPlanet(world) {
  const ship = world.ship;
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    if (!p.rover || p.roverDone) continue;
    const d = dist(ship.x, ship.y, p.x, p.y);
    if (d < SHIP.landRange && d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// ---------------------------------------------------------------- step

/** One fixed step of the whole world. `c` is the control object. */
export function stepWorld(world, c, dt) {
  if (world.phase !== 'play') return;
  world.time += dt;
  if (world.collideTimer > 0) world.collideTimer -= dt;

  // A dilemma freezes everything until the player picks.
  if (world.activeDilemma) {
    if (c.dilemma !== null && c.dilemma !== undefined) resolveDilemma(world, c.dilemma);
    return;
  }

  // Rover mode has its own step.
  if (world.mode === 'rover') {
    stepRover(world, c, dt);
    if (c.land) takeoffRover(world);
    stepParticles(world, dt);
    checkMedals(world);
    if (world.ship.hull <= 0) endRun(world, 'Hull destroyed');
    return;
  }

  advanceFlare(world, dt);
  stepSlingshot(world);
  const ship = world.ship;

  // Nyx anomaly: scanning is twice as fast inside it.
  const nyx = SYSTEMS.find((s) => s.id === 'nyx');
  ship.inNyx = dist(ship.x, ship.y, nyx.x, nyx.y) < 500;

  // Dilemma trigger: first entry into a system with an unfired dilemma.
  for (const sys of SYSTEMS) {
    if (dist(ship.x, ship.y, sys.x, sys.y) < 400) {
      const def = dilemmaForSystem(world, sys.id);
      if (def) {
        openDilemma(world, def);
        showBanner(world, `❖ ${def.title} — press 1 or 2`, 6);
        return;
      }
    }
  }

  // Docked: station business only, no flight.
  if (world.docked) {
    if (c.sell) sellOre(world, world.docked);
    if (c.refuel) refuelShip(world);
    if (typeof c.buy === 'number' && c.buy >= 0 && c.buy < UPGRADES.length) {
      buyUpgrade(world, UPGRADES[c.buy]);
    }
    if (c.undock) leaveDock(world);
    stepParticles(world, dt);
    checkMedals(world);
    return;
  }

  // ---- flight
  const engineBoost = ship.upgrades.has('engine') ? 1.35 : 1;
  let maxSpeed = SHIP.maxSpeed * (ship.upgrades.has('engine') ? 1.2 : 1);
  if (world.slingTimer > 0) {
    maxSpeed *= 1.4;
    world.slingTimer -= dt;
  }
  if (c.left) ship.angle -= SHIP.turnRate * dt;
  if (c.right) ship.angle += SHIP.turnRate * dt;
  if (c.thrust && ship.fuel > 0) {
    const mult = c.boost ? SHIP.boostMult : 1;
    ship.vx += Math.cos(ship.angle) * SHIP.thrust * engineBoost * mult * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrust * engineBoost * mult * dt;
    ship.fuel -= (c.boost ? SHIP.boostFuel : SHIP.thrustFuel) * dt;
    if (ship.fuel < 0) ship.fuel = 0;
    if (world.fxRng() < 0.6) {
      world.particles.push({
        kind: 'flame', x: ship.x - Math.cos(ship.angle) * 20, y: ship.y - Math.sin(ship.angle) * 20,
        vx: -Math.cos(ship.angle) * 60 + (world.fxRng() - 0.5) * 40,
        vy: -Math.sin(ship.angle) * 60 + (world.fxRng() - 0.5) * 40,
        life: 0.3, max: 0.3,
      });
    }
  }
  if (c.brake) {
    const sp = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
    if (sp > 0) {
      const dec = Math.min(sp, SHIP.brake * dt);
      ship.vx -= (ship.vx / sp) * dec;
      ship.vy -= (ship.vy / sp) * dec;
    }
  }
  const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
  if (speed > maxSpeed) {
    ship.vx = (ship.vx / speed) * maxSpeed;
    ship.vy = (ship.vy / speed) * maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = clamp(ship.x, 20, WORLD_W - 20);
  ship.y = clamp(ship.y, 20, WORLD_H - 20);

  // ---- collisions with asteroids (10 hull) and planets (slide out)
  for (const a of world.asteroids) {
    if (a.mined) continue;
    const d = dist(ship.x, ship.y, a.x, a.y);
    if (d < a.r + SHIP.radius) {
      if (world.collideTimer <= 0) {
        ship.hull -= 4;
        world.collideTimer = 1.5;
        noteLog(world, '⚠ Asteroid impact (−4 hull)');
      }
      const nx = (ship.x - a.x) / (d || 1);
      const ny = (ship.y - a.y) / (d || 1);
      ship.x = a.x + nx * (a.r + SHIP.radius + 2);
      ship.y = a.y + ny * (a.r + SHIP.radius + 2);
      ship.vx = nx * 80;
      ship.vy = ny * 80;
    }
  }
  for (const p of world.planets) {
    const d = dist(ship.x, ship.y, p.x, p.y);
    if (d < p.r + SHIP.radius) {
      const nx = (ship.x - p.x) / (d || 1);
      const ny = (ship.y - p.y) / (d || 1);
      ship.x = p.x + nx * (p.r + SHIP.radius + 1);
      ship.y = p.y + ny * (p.r + SHIP.radius + 1);
    }
  }

  // ---- dock / scan / mine / salvage / land (one interact key, by context)
  const near = nearestStation(world, ship.x, ship.y);
  if (c.interact && near.dist < SHIP.dockRange) {
    world.docked = near.station;
    ship.hull = SHIP.hullMax;
    showBanner(world, `Docked — ${near.station.name} (hull repaired)`, 3);
    noteLog(world, `⚓ Docked at ${near.station.name}`);
  } else if (c.interact) {
    const salv = nearestSalvageable(world);
    if (salv) {
      if (world.salvageTarget !== salv) { world.salvageTarget = salv; world.salvageProgress = 0; }
      world.salvageProgress += dt;
      if (world.salvageProgress >= SALVAGE.seconds) {
        salv.salvaged = true;
        const gain = Math.floor(SALVAGE.crMin + world.rng() * (SALVAGE.crMax - SALVAGE.crMin));
        ship.credits += gain;
        world.stats.salvages += 1;
        world.salvageTarget = null;
        noteLog(world, `⚙ Salvaged ${salv.name} (+${gain} cr)`);
      }
    } else {
      const rock = nearestMineable(world);
      if (rock) {
        if (world.mineTarget !== rock) { world.mineTarget = rock; world.mineProgress = 0; }
        world.mineProgress += dt;
        if (world.mineProgress >= MINE.seconds) {
          rock.mined = true;
          const gain = Math.floor(MINE.oreMin + world.rng() * (MINE.oreMax - MINE.oreMin));
          ship.ore = Math.min(ship.oreCap, ship.ore + gain);
          world.mineTarget = null;
          noteLog(world, `⛏ Mined ${gain} ore`);
        }
      } else {
        world.mineTarget = null;
        world.mineProgress = 0;
        world.salvageTarget = null;
        world.salvageProgress = 0;
      }
    }
  } else {
    world.mineTarget = null;
    world.mineProgress = 0;
    world.salvageTarget = null;
    world.salvageProgress = 0;
  }

  // ---- scanning (hold Space near an unscanned body)
  if (c.scan) {
    const target = nearestScannable(world);
    if (target) {
      if (world.scanTarget !== target.ref) { world.scanTarget = target.ref; world.scanProgress = 0; }
      world.scanProgress += dt / scanSeconds(world);
      if (world.scanProgress >= 1) {
        world.scanProgress = 0;
        world.scanTarget = null;
        if (target.kind === 'planet') {
          target.ref.scanned = true;
          notePlanetCharted(world, target.ref);
        } else if (target.kind === 'artifact') {
          target.ref.scanned = true;
          noteArtifactCharted(world, target.ref);
        } else {
          world.meridian.scanned = true;
          completeRun(world);
          return;
        }
      }
    } else {
      world.scanTarget = null;
      world.scanProgress = 0;
    }
  } else {
    world.scanTarget = null;
    world.scanProgress = 0;
  }

  // ---- landing
  if (c.land) {
    const planet = nearestRoverPlanet(world);
    if (planet) landRover(world, planet);
  }

  // ---- weapons + drones
  if (c.fire) fireBolt(world);
  stepBolts(world, dt);
  stepDrones(world, dt);
  stepParticles(world, dt);
  checkMedals(world);

  // ---- fuel / hull end states
  if (ship.hull <= 0) {
    ship.hull = 0;
    endRun(world, 'Hull destroyed');
    return;
  }
  if (ship.fuel <= 0 && !world.docked) {
    // Out of fuel the ship drifts forever (no drag in space), so the
    // rescue cannot wait for the ship to stop: after 5 s adrift, a tow
    // arrives if the ship can pay, otherwise the run is lost.
    world.strandedTimer = (world.strandedTimer || 0) + dt;
    if (world.strandedTimer > 5) {
      if (ship.credits >= ECONOMY.rescuePrice) {
        ship.credits -= ECONOMY.rescuePrice;
        ship.fuel = ECONOMY.rescueFuel;
        world.strandedTimer = 0;
        noteLog(world, `🛟 Rescue tow (−${ECONOMY.rescuePrice} cr, +${ECONOMY.rescueFuel} fuel)`);
      } else {
        endRun(world, 'Stranded without fuel');
        return;
      }
    }
  } else {
    world.strandedTimer = 0;
  }
  // Keep systems-mapped stat fresh for medals.
  world.stats.systemsMapped = systemsMappedCount(world);
}
