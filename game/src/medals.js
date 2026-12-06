// STARLIGHT ATLAS III — medals: twelve achievements.
// One file, one job: the medal table and its checks. A medal is awarded
// once, the first time its condition holds, and is logged. Checks are
// pure reads of world state, so they run safely every sim step.
'use strict';

import { noteLog } from './util.js';

export const MEDALS = [
  { id: 'first-scan', name: 'First Light', desc: 'Scan your first planet', check: (w) => w.stats.planetsScanned >= 1 },
  { id: 'first-kill', name: 'Pirate Hunter', desc: 'Destroy a pirate drone', check: (w) => w.stats.dronesDestroyed >= 1 },
  { id: 'first-salvage', name: 'Salvager', desc: 'Salvage a derelict', check: (w) => w.stats.salvages >= 1 },
  { id: 'first-landing', name: 'Touchdown', desc: 'Land the rover on a world', check: (w) => w.stats.landings >= 1 },
  { id: 'first-sample', name: 'Core Sample', desc: 'Collect a rover sample', check: (w) => w.stats.samples >= 1 },
  { id: 'rich', name: 'Tycoon', desc: 'Hold 1,000 credits at once', check: (w) => w.ship.credits >= 1000 },
  { id: 'slingshot-3', name: 'Gravity Surfer', desc: 'Ride 3 gravity slingshots', check: (w) => w.stats.slingshots >= 3 },
  { id: 'systems-5', name: 'Pathfinder', desc: 'Map 5 systems', check: (w) => w.stats.systemsMapped >= 5 },
  { id: 'systems-12', name: 'Grand Cartographer', desc: 'Map all 12 systems', check: (w) => w.stats.systemsMapped >= 12 },
  { id: 'artifacts-5', name: 'Relic Keeper', desc: 'Scan all 5 artifacts', check: (w) => w.stats.artifactsScanned >= 5 },
  { id: 'samples-10', name: 'Field Geologist', desc: 'Collect 10 rover samples', check: (w) => w.stats.samples >= 10 },
  { id: 'meridian', name: 'Meridian Found', desc: 'Locate the Meridian wreck', check: (w) => !!w.meridian.revealed },
];

/** Award every medal whose condition just became true. */
export function checkMedals(world) {
  for (const m of MEDALS) {
    if (!world.medals.has(m.id) && m.check(world)) {
      world.medals.add(m.id);
      noteLog(world, `🏅 Medal: ${m.name} — ${m.desc}`);
    }
  }
}
