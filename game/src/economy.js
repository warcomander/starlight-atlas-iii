// STARLIGHT ATLAS III — station economy.
// One file, one job: everything that happens at a station — selling ore,
// refuelling, buying upgrades, undocking. Prices come from config; the
// station's ore multiplier is what makes route choice matter. Pure world
// edits, no DOM, no randomness.
'use strict';

import { ECONOMY } from './config.js';
import { noteLog } from './util.js';

/** Sell all carried ore at `station`'s multiplier. Returns credits earned. */
export function sellOre(world, station) {
  const ship = world.ship;
  if (ship.ore <= 0) return 0;
  const earned = Math.floor(ship.ore * station.mult);
  ship.credits += earned;
  ship.ore = 0;
  world.stats.oreSold += earned;
  noteLog(world, `◈ Sold ore at ${station.name} (+${earned} cr, ${station.mult}x)`);
  return earned;
}

/** Buy fuel in 25-unit chunks while the ship can pay. Returns units bought. */
export function refuelShip(world) {
  const ship = world.ship;
  const max = ship.upgrades.has('tank') ? 200 : 140;
  let bought = 0;
  while (ship.fuel < max && ship.credits >= ECONOMY.refuelPrice) {
    ship.credits -= ECONOMY.refuelPrice;
    ship.fuel = Math.min(max, ship.fuel + ECONOMY.refuelAmount);
    bought += ECONOMY.refuelAmount;
  }
  if (bought > 0) noteLog(world, `⛽ Refuelled +${bought} fuel`);
  return bought;
}

/** Buy upgrade `up` (from the UPGRADES table) if affordable and not owned. */
export function buyUpgrade(world, up) {
  const ship = world.ship;
  if (ship.upgrades.has(up.id)) return false;
  if (ship.credits < up.price) return false;
  ship.credits -= up.price;
  ship.upgrades.add(up.id);
  if (up.id === 'tank') ship.fuelMax = 200;
  noteLog(world, `⬆ Bought ${up.name} (−${up.price} cr)`);
  return true;
}

/** Leave the dock: clear the docked flag. */
export function leaveDock(world) {
  world.docked = null;
}
