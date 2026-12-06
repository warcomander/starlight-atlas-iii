// STARLIGHT ATLAS III — missions, banners, win and lose.
// One file, one job: the run's narrative state — banners the HUD shows,
// the win condition (12 systems + 5 artifacts + Meridian scanned), the
// lose conditions (hull 0, or stranded with no fuel and no rescue), and
// the log notes for charting events. Pure world edits.
'use strict';

import { SCORE, SYSTEMS } from './config.js';
import { systemsMappedCount, artifactsComplete } from './sector.js';
import { noteLog } from './util.js';

/** Show a banner line for `seconds` (HUD reads world.banner). */
export function showBanner(world, text, seconds) {
  world.banner = { text, until: world.time + seconds };
}

/** Damage the ship; ends the run when hull reaches 0. */
export function hurtShip(world, dmg, cause) {
  if (world.phase !== 'play') return;
  world.ship.hull -= dmg;
  if (world.ship.hull <= 0) {
    world.ship.hull = 0;
    endRun(world, cause || 'Hull destroyed');
  }
}

/** End the run as a loss. */
export function endRun(world, reason) {
  if (world.phase !== 'play') return;
  world.phase = 'lose';
  world.loseReason = reason;
  noteLog(world, `✖ Run lost — ${reason}`);
}

/** End the run as a win and compute the final score. */
export function completeRun(world) {
  if (world.phase !== 'play') return;
  world.phase = 'win';
  const s = world.ship;
  const score =
    systemsMappedCount(world) * SCORE.perSystem +
    world.stats.planetsScanned * SCORE.perPlanet +
    Math.floor(s.credits) * SCORE.perCredit +
    Math.round(s.hull) * SCORE.perHull +
    world.stats.dronesDestroyed * SCORE.perDrone +
    world.stats.samples * SCORE.perSample +
    world.medals.size * SCORE.perMedal;
  world.winStats = {
    systems: systemsMappedCount(world),
    planets: world.stats.planetsScanned,
    artifacts: world.stats.artifactsScanned,
    credits: Math.floor(s.credits),
    hull: Math.round(s.hull),
    drones: world.stats.dronesDestroyed,
    samples: world.stats.samples,
    medals: world.medals.size,
    dilemmas: world.stats.dilemmasSolved,
    slingshots: world.stats.slingshots,
    time: Math.round(world.time),
    score,
  };
  noteLog(world, `★ SECTOR CHARTED — score ${score}`);
}

/** Log a planet scan and count it toward the atlas. */
export function notePlanetCharted(world, planet) {
  world.stats.planetsScanned += 1;
  world.stats.systemsMapped = systemsMappedCount(world);
  noteLog(world, `✓ Charted ${planet.name} (${world.stats.planetsScanned}/18)`);
  if (world.stats.systemsMapped >= SYSTEMS.length) {
    showBanner(world, `ATLAS COMPLETE — ${SYSTEMS.length}/${SYSTEMS.length} systems`, 4);
  }
}

/** Log an artifact scan. */
export function noteArtifactCharted(world, artifact) {
  world.stats.artifactsScanned += 1;
  noteLog(world, `◆ Found ${artifact.name} (${world.stats.artifactsScanned}/5)`);
  if (artifactsComplete(world)) {
    world.meridian.revealed = true;
    showBanner(world, '★ MERIDIAN LOCATED — scan the wreck to win', 5);
    noteLog(world, '★ Meridian located — Veyra Prime');
  }
}
