// STARLIGHT ATLAS III — headless wintest.
// Plays the game with the built-in autopilot on four seeds and proves it
// can be won. A seed fails when the autopilot loses, or when 480 s pass
// without a win. 480 s (8 minutes) is the gate: ATLAS III charts 12
// systems and 18 planets where ATLAS II charted 9 systems in 360 s, so
// the budget scales with the content. Usage: node tools-wintest.mjs [seed ...]  (default: all four)
import { createWorld, stepWorld, autopilotControls, DT } from './game/src/sim.js';

const SEEDS = process.argv.length > 2
  ? process.argv.slice(2).map(Number)
  : [20261204, 7, 12345, 99];
const MAX_SECONDS = 480;

let failures = 0;
for (const seed of SEEDS) {
  const world = createWorld(seed);
  let steps = 0;
  const maxSteps = MAX_SECONDS * 60;
  while (world.phase === 'play' && steps < maxSteps) {
    stepWorld(world, autopilotControls(world), DT);
    steps += 1;
  }
  const secs = (steps / 60).toFixed(1);
  const ship = world.ship;
  if (world.phase === 'win') {
    const s = world.winStats;
    console.log(`seed ${seed}: WIN ${secs}s planets ${s.planets}/18 systems ${s.systems}/12 artifacts ${s.artifacts}/5 samples ${s.samples} medals ${s.medals}/12 credits ${s.credits} hull ${s.hull} score ${s.score}`);
  } else {
    failures += 1;
    console.log(`seed ${seed}: FAIL after ${secs}s phase=${world.phase} reason="${world.loseReason}" planets ${world.stats.planetsScanned}/18 systems ${world.stats.systemsMapped}/12 artifacts ${world.stats.artifactsScanned}/5 fuel ${ship.fuel.toFixed(0)} hull ${ship.hull.toFixed(0)} credits ${Math.floor(ship.credits)} ore ${ship.ore} samples ${world.stats.samples} log-tail: ${world.log.slice(-3).join(' | ')}`);
  }
}
console.log(`wintest: ${SEEDS.length - failures}/${SEEDS.length} seeds won`);
process.exit(failures === 0 ? 0 : 1);
