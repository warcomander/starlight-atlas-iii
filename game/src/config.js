// STARLIGHT ATLAS III — tuning constants and content tables.
// One file, one job: every number and name the game uses, in one place,
// so balancing never means hunting through logic files. All content is
// data here: systems, planets, stations, upgrades, artifacts, dilemmas,
// medals. Nothing in this file touches the DOM, the clock or the network.
'use strict';

// World and camera
export const WORLD_W = 4200;
export const WORLD_H = 2600;
export const LIVE_ZOOM = 0.8;
export const SHOT_ZOOM = 1.15;

// Ship
export const SHIP = {
  hullMax: 100,
  fuelMax: 140,
  thrust: 300,        // acceleration units/s^2
  turnRate: 3.4,      // rad/s
  maxSpeed: 360,
  boostMult: 1.6,
  brake: 320,
  thrustFuel: 0.7,    // fuel/s while thrusting
  boostFuel: 2.0,     // fuel/s while boosting
  radius: 16,
  scanRange: 190,
  mineRange: 150,
  dockRange: 170,
  landRange: 190,
};

// Scanning / mining / salvage
export const SCAN = { seconds: 2.0, fastSeconds: 1.2, nyxMult: 0.5 };
export const MINE = { seconds: 2.0, oreMin: 15, oreMax: 30 };
export const SALVAGE = { seconds: 3.0, crMin: 40, crMax: 60 };

// Rover
export const ROVER = {
  hullMax: 100,
  speed: 170,         // max horizontal speed
  accel: 420,
  jumpVel: 380,
  gravity: 900,
  sampleValue: 40,
  craterDamage: 10,
  samplesPerPlanet: 3,
};

// Laser combat
export const LASER = {
  cooldown: 0.32,
  range: 430,
  damage: 16,
  boltSpeed: 720,
  mk2Damage: 24,
  mk2Cooldown: 0.22,
};

// Pirate drones
export const DRONE = {
  hull: 30,
  chaseRange: 180,
  shootRange: 300,
  shootDamage: 1,
  shootInterval: 2.5,
  hitChance: 0.4,
  ramDamage: 2,
  ramCooldown: 2.0,
  asteroidDamage: 25,
  flareDamage: 6,     // per second inside a flare
};

// Solar flare
export const FLARE = {
  interval: 45,       // seconds between flares
  warnSeconds: 3,
  burnSeconds: 6,
  radius: 330,
  shipDamage: 2,      // hull/s inside a flare
};

// Economy
export const ECONOMY = {
  startCredits: 50,
  refuelPrice: 10,    // credits per 25 fuel
  refuelAmount: 25,
  rescuePrice: 50,
  rescueFuel: 60,
  oreCap: 120,        // Cargo Bay doubles it
};

// Slingshot
export const SLINGSHOT = { radius: 90, boost: 200, navBonus: 1.5, minSpeed: 220 };

// Systems: hand-placed in three clusters so every frame stays dense.
export const SYSTEMS = [
  { id: 'solmar', name: 'Solmar', x: 700, y: 600, color: '#ffd76a', star: 'Solmar Star' },
  { id: 'kethra', name: 'Kethra', x: 1150, y: 950, color: '#ff9a4d', star: 'Kethra Star' },
  { id: 'illyra', name: 'Illyra', x: 650, y: 1300, color: '#7fe3ff', star: 'Illyra Star' },
  { id: 'nerys', name: 'Nerys', x: 1900, y: 700, color: '#c78bff', star: 'Nerys Star' },
  { id: 'talon', name: 'Talon', x: 2400, y: 1100, color: '#ff5d5d', star: 'Talon Star' },
  { id: 'ostro', name: 'Ostro', x: 1700, y: 1550, color: '#4dd8c8', star: 'Ostro Star' },
  { id: 'veyra', name: 'Veyra Prime', x: 2350, y: 1750, color: '#f2f2ff', star: 'Veyra Star' },
  { id: 'voss', name: 'Voss', x: 3100, y: 650, color: '#ffc94d', star: 'Voss Star' },
  { id: 'nyx', name: 'Nyx', x: 3600, y: 1050, color: '#ff5df2', star: 'Nyx Star' },
  { id: 'halcyon', name: 'Halcyon', x: 3050, y: 1600, color: '#7dff8a', star: 'Halcyon Star' },
  { id: 'pyrrhos', name: 'Pyrrhos', x: 3650, y: 1780, color: '#ff7a3c', star: 'Pyrrhos Star' },
  { id: 'aurelia', name: 'Aurelia', x: 3350, y: 2220, color: '#b8f6ff', star: 'Aurelia Star' },
];

// Planets: kind drives surface rendering + rover eligibility.
export const PLANETS = [
  { id: 'verdant', name: 'Verdant', system: 'solmar', kind: 'garden', x: 880, y: 520, r: 62, rover: true },
  { id: 'tide', name: 'Tide', system: 'solmar', kind: 'ocean', x: 560, y: 760, r: 44, rover: false },
  { id: 'ember', name: 'Ember', system: 'kethra', kind: 'desert', x: 1300, y: 830, r: 58, rover: true },
  { id: 'glace', name: 'Glace', system: 'illyra', kind: 'ice', x: 800, y: 1420, r: 56, rover: false },
  { id: 'frost', name: 'Frost', system: 'illyra', kind: 'ice', x: 520, y: 1180, r: 36, rover: false },
  { id: 'nerys', name: 'Nerys', system: 'nerys', kind: 'gas', x: 2080, y: 620, r: 70, rover: false },
  { id: 'halo', name: 'Halo', system: 'nerys', kind: 'moon', x: 1760, y: 830, r: 34, rover: false },
  { id: 'cinder', name: 'Cinder', system: 'talon', kind: 'volcanic', x: 2560, y: 1000, r: 60, rover: true },
  { id: 'ash', name: 'Ash', system: 'talon', kind: 'rock', x: 2240, y: 1260, r: 38, rover: false },
  { id: 'pelagia', name: 'Pelagia', system: 'ostro', kind: 'ocean', x: 1860, y: 1480, r: 60, rover: false },
  { id: 'kess', name: 'Kess', system: 'veyra', kind: 'rock', x: 2500, y: 1680, r: 52, rover: false },
  { id: 'ferrum', name: 'Ferrum', system: 'voss', kind: 'metal', x: 3260, y: 560, r: 58, rover: false },
  { id: 'umbra', name: 'Umbra', system: 'nyx', kind: 'shadow', x: 3760, y: 960, r: 56, rover: false },
  { id: 'eden', name: 'Eden', system: 'halcyon', kind: 'garden', x: 3220, y: 1500, r: 62, rover: true },
  { id: 'sprout', name: 'Sprout', system: 'halcyon', kind: 'garden', x: 2900, y: 1760, r: 38, rover: false },
  { id: 'magma', name: 'Magma', system: 'pyrrhos', kind: 'lava', x: 3800, y: 1680, r: 58, rover: true },
  { id: 'prisma', name: 'Prisma', system: 'aurelia', kind: 'crystal', x: 3500, y: 2120, r: 60, rover: true },
  { id: 'shardmoon', name: 'Shard', system: 'aurelia', kind: 'crystal', x: 3180, y: 2340, r: 36, rover: false },
];

// Stations: ore sell multiplier per station.
export const STATIONS = [
  { id: 'solmar-gate', name: 'Solmar Gate', system: 'solmar', x: 700, y: 820, mult: 1.0 },
  { id: 'illyra-ice', name: 'Illyra Iceworks', system: 'illyra', x: 850, y: 1180, mult: 1.25 },
  { id: 'nerys-depot', name: 'Nerys Depot', system: 'nerys', x: 1900, y: 900, mult: 0.9 },
  { id: 'voss-foundry', name: 'Voss Foundry', system: 'voss', x: 3260, y: 820, mult: 1.4 },
  { id: 'halcyon-market', name: 'Halcyon Market', system: 'halcyon', x: 3220, y: 1760, mult: 1.1 },
  { id: 'aurelia-exchange', name: 'Aurelia Exchange', system: 'aurelia', x: 3500, y: 2380, mult: 1.5 },
];

// Artifacts to scan.
export const ARTIFACTS = [
  { id: 'ostro-mono', name: 'Ostro Monolith', system: 'ostro', x: 1560, y: 1680 },
  { id: 'veyra-mono', name: 'Veyra Monolith', system: 'veyra', x: 2180, y: 1880 },
  { id: 'nyx-shard', name: 'Nyx Shard', system: 'nyx', x: 3440, y: 1180 },
  { id: 'halcyon-seed', name: 'Halcyon Seed', system: 'halcyon', x: 2900, y: 1480 },
  { id: 'aurelia-crystal', name: 'Aurelia Crystal', system: 'aurelia', x: 3180, y: 2100 },
];

// Derelict ships to salvage (one salvage each).
export const DERELICTS = [
  { id: 'voss-hauler', name: 'Voss Hauler', system: 'voss', x: 2960, y: 780 },
  { id: 'nyx-runner', name: 'Nyx Runner', system: 'nyx', x: 3760, y: 1220 },
  { id: 'pyrrhos-freighter', name: 'Pyrrhos Freighter', system: 'pyrrhos', x: 3500, y: 1900 },
];

// Upgrades sold at any station.
export const UPGRADES = [
  { id: 'scanner', name: 'Scanner Mk.II', price: 80, desc: 'Scan 1.5s instead of 2.5s' },
  { id: 'tank', name: 'Tank XL', price: 100, desc: 'Fuel capacity 100 → 150' },
  { id: 'shield', name: 'Aegis Shield', price: 120, desc: 'Drone hits deal half damage' },
  { id: 'laser', name: 'Laser Mk.II', price: 110, desc: 'Damage 14 → 24, faster fire' },
  { id: 'engine', name: 'Engine Mk.II', price: 90, desc: 'Thrust +35%, top speed +20%' },
  { id: 'drill', name: 'Rover Drill', price: 95, desc: 'Rover samples worth double' },
  { id: 'nav', name: 'Slingshot Nav', price: 70, desc: 'Slingshot boost +50%' },
  { id: 'cargo', name: 'Cargo Bay', price: 85, desc: 'Ore capacity 120 → 240' },
];

// Pirate drones: home system + offset from its star.
export const DRONE_SPOTS = [
  { system: 'talon', dx: 150, dy: -80 },
  { system: 'talon', dx: -140, dy: 120 },
  { system: 'talon', dx: 60, dy: 160 },
  { system: 'nyx', dx: 130, dy: 90 },
  { system: 'nyx', dx: -120, dy: -110 },
  { system: 'nerys', dx: 160, dy: 60 },
  { system: 'pyrrhos', dx: 140, dy: -100 },
  { system: 'pyrrhos', dx: -150, dy: 80 },
  { system: 'aurelia', dx: 150, dy: 90 },
  { system: 'aurelia', dx: -140, dy: -90 },
];

// Asteroid belts: ring around a system star (outer ring, clear core).
export const BELTS = [
  { system: 'kethra', count: 16, rMin: 300, rMax: 460 },
  { system: 'talon', count: 12, rMin: 300, rMax: 440 },
  { system: 'pyrrhos', count: 14, rMin: 300, rMax: 450 },
];

// The Meridian wreck: revealed by scanning all 5 artifacts.
export const MERIDIAN = { name: 'Meridian', system: 'veyra', x: 2150, y: 1560 };

// Win scoring.
export const SCORE = { perSystem: 1000, perPlanet: 400, perCredit: 5, perHull: 10, perDrone: 150, perSample: 200, perMedal: 300 };
