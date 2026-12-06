// STARLIGHT ATLAS III — autopilot.
// One file, one job: fly the game to a win without a human. The pilot
// is a small state machine: resolve dilemmas safely, flee when hurt,
// dock to refuel and sell, mine when poor, land the rover when it is
// cheap, otherwise scan the nearest uncharted body. It flies by turning
// toward a target, thrusting when aligned, braking when close, and
// steering around asteroids. Deterministic: same world, same controls.
'use strict';

import { SHIP, UPGRADES, ECONOMY } from './config.js';
import { dist, angleDiff, clamp } from './util.js';

function getPilot(world) {
  if (!world.pilot) world.pilot = { roverSince: 0 };
  return world.pilot;
}

function speedOf(ship) {
  return Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
}

/** Fly toward (tx, ty): turn, thrust when aligned, brake when close. */
function flyTo(world, tx, ty, arrive) {
  const ship = world.ship;
  const c = { thrust: false, left: false, right: false, brake: false, boost: false };
  const d = dist(ship.x, ship.y, tx, ty);
  const want = Math.atan2(ty - ship.y, tx - ship.x);
  const diff = angleDiff(ship.angle, want);

  // Asteroid avoidance: only rocks actually AHEAD of the flight path
  // matter — a rock behind the ship must not hijack the steering, and
  // inside a belt the nearest rock ahead is the one to dodge, not the
  // first rock in array order. Dodge PERPENDICULAR, around the rock:
  // aiming straight away from it sends the ship backwards, often into
  // a map wall, where it pins itself forever.
  let avoid = null;
  let avoidD = Infinity;
  const hx = Math.cos(want);
  const hy = Math.sin(want);
  for (const a of world.asteroids) {
    if (a.mined) continue;
    const ad = dist(ship.x, ship.y, a.x, a.y);
    if (ad >= 350 || ad >= avoidD) continue;
    const ahead = ((a.x - ship.x) * hx + (a.y - ship.y) * hy) / ad;
    if (ahead > 0.3) { avoid = a; avoidD = ad; }
  }
  let aim = want;
  if (avoid) {
    const cross = hx * (avoid.y - ship.y) - hy * (avoid.x - ship.x);
    const side = cross > 0 ? -1 : 1;
    aim = want + side * (Math.PI / 2);
    const adiff = angleDiff(ship.angle, aim);
    if (adiff > 0.12) c.right = true;
    else if (adiff < -0.12) c.left = true;
    c.thrust = true;
    if (Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy) > 180) c.brake = true;
    return c;
  }

  if (diff > 0.12) c.right = true;
  else if (diff < -0.12) c.left = true;
  if (Math.abs(diff) < 0.6) c.thrust = true;
  if (d > 1500 && Math.abs(diff) < 0.3 && ship.fuel > 80) c.boost = true;
  // Brake by stopping distance, not by a fixed radius — a ship arriving
  // at 300 u/s needs ~180 units to stop, or it overshoots every target.
  const sp = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
  const stopDist = (sp * sp) / (2 * 320) + 40;
  if (d < stopDist && sp > 60) { c.brake = true; c.thrust = false; }
  if (d < arrive && sp > 110) c.brake = true;
  if (d < arrive * 0.5 && sp > 60) { c.brake = true; c.thrust = false; }
  return c;
}

function nearestUnscannedBody(world) {
  const ship = world.ship;
  // The Meridian ends the run the moment it is scanned — once it is
  // revealed, nothing else matters: fly straight to it.
  if (world.meridian.revealed && !world.meridian.scanned) return world.meridian;
  let best = null;
  let bestD = Infinity;
  const consider = (ref) => {
    const d = dist(ship.x, ship.y, ref.x, ref.y);
    if (d < bestD) { bestD = d; best = ref; }
  };
  for (const p of world.planets) if (!p.scanned) consider(p);
  for (const a of world.artifacts) if (!a.scanned) consider(a);
  if (world.meridian.revealed && !world.meridian.scanned) consider(world.meridian);
  return best;
}

function nearestUnscannedPlanet(world) {
  const ship = world.ship;
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    if (p.scanned) continue;
    const d = dist(ship.x, ship.y, p.x, p.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function nearestUnscannedArtifact(world) {
  const ship = world.ship;
  let best = null;
  let bestD = Infinity;
  for (const a of world.artifacts) {
    if (a.scanned) continue;
    const d = dist(ship.x, ship.y, a.x, a.y);
    if (d < bestD) { bestD = d; best = a; }
  }
  return best;
}

function nearestMineableRock(world) {
  const ship = world.ship;
  let best = null;
  let bestD = Infinity;
  for (const a of world.asteroids) {
    if (a.mined) continue;
    const d = dist(ship.x, ship.y, a.x, a.y);
    if (d < bestD) { bestD = d; best = a; }
  }
  return best;
}

function nearestStationTo(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const s of world.stations) {
    const d = dist(x, y, s.x, s.y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

function nearestRoverOpportunity(world) {
  const ship = world.ship;
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    if (!p.rover || p.roverDone) continue;
    const d = dist(ship.x, ship.y, p.x, p.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return { planet: best, dist: bestD };
}

/** Rover driving: chase the nearest untaken sample, jump craters. */
function roverControls(world) {
  const r = world.rover;
  const c = { left: false, right: false, jump: false, land: false };
  if (!r) return c;
  const pilot = getPilot(world);
  const terrain = r.planet.terrain;
  let target = null;
  let bestD = Infinity;
  for (const s of terrain.samples) {
    if (s.taken) continue;
    const d = Math.abs(s.x - r.x);
    if (d < bestD) { bestD = d; target = s; }
  }
  const done = !target || r.samples >= 3 || r.hull < 40 || world.time - pilot.roverSince > 60;
  if (done) {
    c.land = true; // take off
    return c;
  }
  if (target.x > r.x + 16) c.right = true;
  else if (target.x < r.x - 16) c.left = true;
  // Jump craters ahead.
  if (r.grounded) {
    const dir = target.x > r.x ? 1 : -1;
    for (const cr of terrain.craters) {
      const ahead = (cr.x - r.x) * dir;
      if (ahead > 20 && ahead < 130) { c.jump = true; break; }
    }
  }
  return c;
}

/** The autopilot: one control object per step. */
export function autopilotControls(world) {
  const ship = world.ship;
  const pilot = getPilot(world);
  const base = {
    thrust: false, left: false, right: false, brake: false, boost: false,
    scan: false, interact: false, fire: false, land: false, jump: false,
    sell: false, refuel: false, buy: -1, undock: false, dilemma: null,
  };

  // 1. Dilemma open: take the safe choice.
  if (world.activeDilemma) {
    base.dilemma = world.activeDilemma.safe;
    return base;
  }

  // 2. Rover mode: drive the rover.
  if (world.mode === 'rover') return { ...base, ...roverControls(world) };

  // 3. Docked: sell, refuel, buy the cheapest affordable upgrade, leave.
  // Never spend the last 20 credits on an upgrade (fuel money), and never
  // sit docked forever when the tank cannot be filled: undock on 40+
  // fuel if the wallet is empty.
  if (world.docked) {
    if (ship.ore > 0) base.sell = true;
    if (ship.fuel < ship.fuelMax) base.refuel = true;
    let cheapest = -1;
    let cheapestPrice = Infinity;
    UPGRADES.forEach((up, i) => {
      if (!ship.upgrades.has(up.id) && ship.credits >= up.price + 60 && ship.fuel >= 80 && up.price < cheapestPrice) {
        cheapest = i;
        cheapestPrice = up.price;
      }
    });
    base.buy = cheapest;
    const canFill = ship.fuel >= ship.fuelMax * 0.95;
    // Broke? Leave with whatever fuel there is — a docked ship with no
    // money and no ore earns nothing, and 30+ fuel reaches a mining rock.
    const broke = ship.credits < ECONOMY.refuelPrice;
    if (ship.ore === 0 && (canFill || broke)) {
      base.undock = true;
      pilot.graceUntil = world.time + 10; // do not flee straight back in
    }
    return base;
  }

  // Scan target, resolved once here and reused by the scan-fly step
  // below. Stick with one target until it is scanned (or 20 s pass):
  // re-picking the nearest every step makes the ship ping-pong between
  // two bodies on opposite sides of a star and never scan either.
  let target = null;
  const stuck = world.pilot.scanTargetId;
  // A revealed Meridian cancels any sticky target: the run ends there.
  if (world.meridian.revealed && !world.meridian.scanned) {
    target = world.meridian;
    world.pilot.scanTargetId = target.id;
    world.pilot.scanSince = world.time;
  } else if (stuck) {
    target = world.planets.find((p) => p.id === stuck && !p.scanned)
      || world.artifacts.find((a) => a.id === stuck && !a.scanned)
      || (world.meridian.id === stuck && world.meridian.revealed && !world.meridian.scanned ? world.meridian : null)
      || null;
    if (target && world.time - (world.pilot.scanSince || 0) > 20) target = null;
  }
  if (!target) {
    target = nearestUnscannedBody(world);
    if (target) {
      world.pilot.scanTargetId = target.id;
      world.pilot.scanSince = world.time;
    } else {
      world.pilot.scanTargetId = null;
    }
  }
  // Scan FIRST when in range — a drone fight must not preempt a scan
  // that is already lined up: 2 s of scanning beats 10 s of dogfight.
  if (target && dist(ship.x, ship.y, target.x, target.y) < 190) {
    base.scan = true;
    base.brake = true;
    return base;
  }

  // 4. Combat: a drone inside laser range gets faced and shot until it
  // dies — tanking drone fire while scanning is how hulls evaporate.
  // Flee instead when the hull is weak: run to the nearest station.
  let threat = null;
  let threatD = Infinity;
  for (const d of world.drones) {
    if (d.hull <= 0) continue;
    const dd = dist(ship.x, ship.y, d.x, d.y);
    if (dd < threatD) { threatD = dd; threat = d; }
  }
  const station = nearestStationTo(world, ship.x, ship.y);
  const stationD = dist(ship.x, ship.y, station.x, station.y);
  // Flee: a close drone and a weak hull means break away for a few
  // seconds — flying to a station the drones are already camping just
  // re-docks the ship forever. Retreating clears the fight.
  if (threat && threatD < 150 && ship.hull < 55 && world.time > (pilot.graceUntil || 0)) {
    pilot.fleeUntil = world.time + 3;
  }
  if (threat && pilot.fleeUntil && world.time < pilot.fleeUntil) {
    const away = Math.atan2(ship.y - threat.y, ship.x - threat.x);
    const c = flyTo(world, ship.x + Math.cos(away) * 400, ship.y + Math.sin(away) * 400, 50);
    return { ...base, ...c };
  }
  if (pilot.fleeUntil && world.time >= pilot.fleeUntil) pilot.fleeUntil = 0;
  if (threat && threatD < 220 && ship.hull > 25) {
    const want = Math.atan2(threat.y - ship.y, threat.x - ship.x);
    const diff = angleDiff(ship.angle, want);
    if (diff > 0.12) base.right = true;
    else if (diff < -0.12) base.left = true;
    if (Math.abs(diff) < 0.5) base.fire = true;
    if (threatD > 300) base.thrust = true;
    else if (threatD < 180) base.brake = true;
    return base;
  }

  // 5. Fire at a drone ahead in range.
  if (threat && threatD < 430) {
    const want = Math.atan2(threat.y - ship.y, threat.x - ship.x);
    if (Math.abs(angleDiff(ship.angle, want)) < 0.5) base.fire = true;
  }

  // 6. Dock when fuel is low or the hold is full — but only when docking
  // can actually help (money to buy fuel, or ore to sell). A broke ship
  // with an empty hold gains nothing from a station; it must mine first.
  const dockingHelps = ship.credits >= ECONOMY.refuelPrice || ship.ore > 0;
  if ((ship.fuel < 50 || ship.ore >= 80) && dockingHelps) {
    if (stationD < SHIP.dockRange && speedOf(ship) < 90) {
      base.interact = true;
      return base;
    }
    const c = flyTo(world, station.x, station.y, 120);
    return { ...base, ...c };
  }

  // 7. Mine only when truly poor (starting credits already cover the
  // first scans — mining first is how the run loses its morning).
  if (ship.credits < 25 && ship.fuel > 15) {
    const rock = nearestMineableRock(world);
    if (rock) {
      const rd = dist(ship.x, ship.y, rock.x, rock.y);
      if (rd < SHIP.mineRange) {
        base.interact = true;
        return base;
      }
      const c = flyTo(world, rock.x, rock.y, 100);
      return { ...base, ...c };
    }
  }

  // 8. Rover opportunity: only once the atlas is well underway, cheap,
  // early, and safe — samples fund upgrades, but scanning pays first.
  // Two landings (6 samples) is enough; a third costs a whole system.
  if (world.stats.samples < 6 && world.time < 180 && world.stats.systemsMapped >= 4) {
    const op = nearestRoverOpportunity(world);
    if (op.planet && op.dist < 900 && (!threat || threatD > 220)) {
      if (op.dist < SHIP.landRange && speedOf(ship) < 120) {
        pilot.roverSince = world.time;
        base.land = true;
        return base;
      }
      const c = flyTo(world, op.planet.x, op.planet.y, 130);
      return { ...base, ...c };
    }
  }

  // 9. Scan-fly: head for the target resolved above (scan-in-range is
  // already handled before combat, so this is pure travel).
  let tx = 0;
  let ty = 0;
  if (target) { tx = target.x; ty = target.y; }
  else {
    // Nothing left to scan: drift to the nearest station and wait.
    const c = flyTo(world, station.x, station.y, 120);
    return { ...base, ...c };
  }
  // For planets, hold off at a standoff point outside the collision
  // circle: flying at the planet's center presses the ship against it
  // and it slides around the rim forever, never slow enough to scan.
  let ax = tx;
  let ay = ty;
  if (target.r) {
    const dx = ship.x - tx;
    const dy = ship.y - ty;
    const dl = Math.sqrt(dx * dx + dy * dy) || 1;
    ax = tx + (dx / dl) * (target.r + 90);
    ay = ty + (dy / dl) * (target.r + 90);
  }
  const c = flyTo(world, ax, ay, target.r ? 40 : 100);
  return { ...base, ...c };
}
