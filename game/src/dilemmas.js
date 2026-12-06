// STARLIGHT ATLAS III — dilemmas: twelve choice events.
// One file, one job: the dilemma table and its triggers. Each dilemma
// fires once, the first time the ship enters its system, and pauses the
// game until the player picks choice 1 or 2. Every choice has a fixed,
// stated cost and reward — no hidden randomness, no trap option. The
// autopilot always takes the `safe` choice. Effects are plain world
// edits, so a dilemma is fully testable in the headless sim.
'use strict';

import { noteLog } from './util.js';

export const DILEMMAS = [
  {
    id: 'distress', system: 'solmar', title: 'Distress Beacon',
    text: 'A lifepod drifts near Solmar, its beacon fading. Towing it costs fuel, but its crew may pay.',
    choices: [
      { label: 'Tow the lifepod (−20 fuel, +60 cr)', apply: (w) => { w.ship.fuel = Math.max(0, w.ship.fuel - 20); w.ship.credits += 60; w.stats.dilemmasSolved += 1; noteLog(w, '◆ Saved a lifepod crew (+60 cr)'); } },
      { label: 'Leave it drifting (nothing)', apply: (w) => { w.stats.dilemmasSolved += 1; noteLog(w, '◆ Left a lifepod drifting'); } },
    ],
    safe: 0,
  },
  {
    id: 'nomads', system: 'kethra', title: 'Sandstorm Nomads',
    text: 'Nomads offer 80 cr for 20 ore to feed their stills. Their gratitude travels fast.',
    choices: [
      { label: 'Trade 20 ore for 80 cr', apply: (w) => { w.ship.ore = Math.max(0, w.ship.ore - 20); w.ship.credits += 80; w.stats.dilemmasSolved += 1; noteLog(w, '◆ Traded ore with Kethra nomads (+80 cr)'); } },
      { label: 'Keep the ore', apply: (w) => { w.stats.dilemmasSolved += 1; noteLog(w, '◆ Declined the nomads'); } },
    ],
    safe: 1,
  },
  {
    id: 'capsule', system: 'illyra', title: 'Frozen Capsule',
    text: 'A survey capsule is frozen into the ice of Glace. Thawing it costs 30 cr of power cells.',
    choices: [
      { label: 'Thaw it (−30 cr, +1 discovery)', apply: (w) => { w.ship.credits = Math.max(0, w.ship.credits - 30); w.stats.discoveries += 1; w.stats.dilemmasSolved += 1; noteLog(w, '◆ Thawed a frozen surveyor (+1 discovery)'); } },
      { label: 'Leave it frozen', apply: (w) => { w.stats.dilemmasSolved += 1; noteLog(w, '◆ Left the capsule frozen'); } },
    ],
    safe: 1,
  },
  {
    id: 'miners', system: 'nerys', title: 'Gas Miners Strike',
    text: 'Nerys gas miners will share their rich claim if you pay 40 cr toward their union fund.',
    choices: [
      { label: 'Pay 40 cr, gain 30 ore', apply: (w) => { w.ship.credits = Math.max(0, w.ship.credits - 40); w.ship.ore += 30; w.stats.dilemmasSolved += 1; noteLog(w, '◆ Backed the miners (+30 ore)'); } },
      { label: 'Refuse the deal', apply: (w) => { w.stats.dilemmasSolved += 1; noteLog(w, '◆ Walked away from the miners'); } },
    ],
    safe: 1,
  },
  {
    id: 'cult', system: 'talon', title: 'Volcano Cult',
    text: 'Cinder cultists bless your hull in exchange for a 30 cr offering to the mountain.',
    choices: [
      { label: 'Offer 30 cr, hull +25', apply: (w) => { w.ship.credits = Math.max(0, w.ship.credits - 30); w.ship.hull = Math.min(100, w.ship.hull + 25); w.stats.dilemmasSolved += 1; noteLog(w, '◆ Blessed by the Cinder cult (+25 hull)'); } },
      { label: 'Refuse the blessing', apply: (w) => { w.stats.dilemmasSolved += 1; noteLog(w, '◆ Refused the cult'); } },
    ],
    safe: 1,
  },
  {
    id: 'signal', system: 'ostro', title: 'Ocean Signal',
    text: 'Something under Pelagia pings your scanner in prime numbers. A probe dive costs 15 fuel.',
    choices: [
      { label: 'Dive the probe (−15 fuel, +50 cr, +1 discovery)', apply: (w) => { w.ship.fuel = Math.max(0, w.ship.fuel - 15); w.ship.credits += 50; w.stats.discoveries += 1; w.stats.dilemmasSolved += 1; noteLog(w, '◆ Answered the ocean signal (+50 cr)'); } },
      { label: 'Ignore the signal', apply: (w) => { w.stats.dilemmasSolved += 1; noteLog(w, '◆ Ignored the ocean signal'); } },
    ],
    safe: 1,
  },
  {
    id: 'ghost', system: 'veyra', title: 'Meridian Ghost',
    text: 'A ghost signal near the Meridian wreck whispers coordinates. Listening strains the hull (−10).',
    choices: [
      { label: 'Listen (−10 hull, +1 discovery)', apply: (w) => { w.ship.hull = Math.max(1, w.ship.hull - 10); w.stats.discoveries += 1; w.stats.dilemmasSolved += 1; noteLog(w, '◆ Heard the Meridian ghost (+1 discovery)'); } },
      { label: 'Cut the link', apply: (w) => { w.stats.dilemmasSolved += 1; noteLog(w, '◆ Cut the ghost link'); } },
    ],
    safe: 1,
  },
  {
    id: 'hauler-ai', system: 'voss', title: 'Hauler AI',
    text: 'The Voss Hauler derelict still runs an AI that begs to be freed. Freeing it costs 25 cr.',
    choices: [
      { label: 'Free the AI (−25 cr, +70 cr salvage share)', apply: (w) => { w.ship.credits = Math.max(0, w.ship.credits - 25) + 70; w.stats.dilemmasSolved += 1; noteLog(w, '◆ Freed the Hauler AI (+45 cr net)'); } },
      { label: 'Wipe the AI (+30 cr parts)', apply: (w) => { w.ship.credits += 30; w.stats.dilemmasSolved += 1; noteLog(w, '◆ Wiped the Hauler AI (+30 cr)'); } },
    ],
    safe: 0,
  },
  {
    id: 'whisper', system: 'nyx', title: 'Shadow Whisper',
    text: 'The Nyx anomaly whispers an offer: 100 cr now, for 15 hull. It sounds almost reasonable.',
    choices: [
      { label: 'Take the offer (−15 hull, +100 cr)', apply: (w) => { w.ship.hull = Math.max(1, w.ship.hull - 15); w.ship.credits += 100; w.stats.dilemmasSolved += 1; noteLog(w, '◆ Took the shadow bargain (+100 cr)'); } },
      { label: 'Resist the whisper', apply: (w) => { w.stats.dilemmasSolved += 1; noteLog(w, '◆ Resisted the Nyx whisper'); } },
    ],
    safe: 1,
  },
  {
    id: 'keepers', system: 'halcyon', title: 'Seed Keepers',
    text: 'Halcyon keepers will pay 30 cr for a soil sample — and tell you where the Seed artifact rests.',
    choices: [
      { label: 'Sell the sample (+30 cr, +1 discovery)', apply: (w) => { w.ship.credits += 30; w.stats.discoveries += 1; w.stats.dilemmasSolved += 1; noteLog(w, '◆ Sold a sample to the keepers (+30 cr)'); } },
      { label: 'Keep the sample', apply: (w) => { w.stats.dilemmasSolved += 1; noteLog(w, '◆ Kept the sample'); } },
    ],
    safe: 0,
  },
  {
    id: 'forge', system: 'pyrrhos', title: 'Lava Forge',
    text: 'A lava forge offers to quench your hull plating: 20 fuel for a 90 cr forged alloy plate.',
    choices: [
      { label: 'Quench the plate (−20 fuel, +90 cr)', apply: (w) => { w.ship.fuel = Math.max(0, w.ship.fuel - 20); w.ship.credits += 90; w.stats.dilemmasSolved += 1; noteLog(w, '◆ Forged a lava plate (+90 cr)'); } },
      { label: 'Bypass the forge', apply: (w) => { w.stats.dilemmasSolved += 1; noteLog(w, '◆ Bypassed the lava forge'); } },
    ],
    safe: 1,
  },
  {
    id: 'choir', system: 'aurelia', title: 'Crystal Choir',
    text: 'The Prisma crystals hum a chord. Harmonizing with it reveals a discovery; shattering one yields ore.',
    choices: [
      { label: 'Harmonize (+1 discovery, +60 cr)', apply: (w) => { w.stats.discoveries += 1; w.ship.credits += 60; w.stats.dilemmasSolved += 1; noteLog(w, '◆ Harmonized with the choir (+60 cr)'); } },
      { label: 'Shatter a crystal (+40 ore)', apply: (w) => { w.ship.ore += 40; w.stats.dilemmasSolved += 1; noteLog(w, '◆ Shattered a choir crystal (+40 ore)'); } },
    ],
    safe: 0,
  },
];

/** Find the dilemma bound to a system, if its trigger has not fired yet. */
export function dilemmaForSystem(world, systemId) {
  if (world.dilemmasDone.has(systemId)) return null;
  return DILEMMAS.find((d) => d.system === systemId) || null;
}

/** Open a dilemma: mark it fired and freeze the sim behind the modal. */
export function openDilemma(world, def) {
  world.dilemmasDone.add(def.system);
  world.activeDilemma = def;
}

/** Resolve the open dilemma with choice index `i` (0 or 1). */
export function resolveDilemma(world, i) {
  const def = world.activeDilemma;
  if (!def) return;
  const choice = def.choices[Math.max(0, Math.min(1, i))];
  choice.apply(world);
  world.activeDilemma = null;
}
