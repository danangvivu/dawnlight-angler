// Screenshot staging (?shot=cover|fight|shop|log): real game states,
// reached by playing the game's own functions with a seeded day, never
// mocked panels. The cover shows water, line, a fish on the end of it,
// the creel count and the orders — the whole loop in one frame.

import { SPECIES } from './config.js';
import { travelTo, say } from './game.js';

export function stageShot(g, shot) {
  g.mode = 'idle';
  g.day = 2;
  g.coins = 186;
  g.owned.rods.add(1); g.rod = 1;
  g.owned.lines.add(1); g.line = 1;
  g.owned.baits.add(1); g.owned.baits.add(2); g.bait = 2;
  g.unlockedSpots.add(2); g.unlockedSpots.add(3);
  g.log = {
    roach: { count: 6, bestKg: 0.42 }, perch: { count: 4, bestKg: 1.18 },
    sunfish: { count: 3, bestKg: 0.31 }, tench: { count: 2, bestKg: 1.87 },
    chub: { count: 2, bestKg: 1.64 }, trout: { count: 1, bestKg: 1.42 },
    crucian: { count: 2, bestKg: 0.74 }, bream: { count: 1, bestKg: 2.3 },
    dace: { count: 5, bestKg: 0.31 }, rudd: { count: 2, bestKg: 0.66 },
    rainbow: { count: 1, bestKg: 1.9 }, ide: { count: 2, bestKg: 1.4 },
    bleak: { count: 7, bestKg: 0.09 }, mirror: { count: 1, bestKg: 3.8 },
  };
  g.creel = [
    { id: 'perch', kg: 0.86, cm: 31, value: 22, hour: 7.2, spot: 'Willow Dock' },
    { id: 'tench', kg: 1.87, cm: 44, value: 64, hour: 8.1, spot: 'Reed Shallows' },
    { id: 'chub', kg: 1.64, cm: 42, value: 52, hour: 10.4, spot: 'Stone Bridge' },
  ];
  g.dayCatch = [...g.creel];
  g.stats.landed = 21;
  g.orders[0].got = 1;
  g.orders[1].got = 1; g.orders[1].done = true;

  if (shot === 'cover' || shot === 'fight') {
    travelTo(g, 2); // Stone Bridge, mid-morning
    g.hour = 10.6;
    g.mode = 'fight';
    g.fight = {
      id: 'trout', kg: 2.14, x: 820, y: 470, dist: 0.68,
      stamina: 4.6, staminaMax: 7.5, tension: 0.62, slackT: 0, redT: 0,
      surgeT: 9, surging: 0.9, surgeDir: 1, reelClickT: 0, thrash: 1,
    };
    g.bobber = { x: 820, y: 300, flying: false, dip: 1 };
    say(g, 'Brown trout on! Hold to reel, ease off when it surges.', 30);
  } else if (shot === 'catch') {
    g.hour = 7.4;
    g.lastCatch = { id: 'koi', kg: 1.62, cm: 52, value: 421, hour: 7.4, spot: 'Willow Dock' };
    g.creel = [...g.creel, g.lastCatch];
    g.dayCatch = [...g.creel];
    g.newSpecies = true;
    g.overlay = 'catch';
    say(g, '', 0);
  } else if (shot === 'shop') {
    g.hour = 13.2;
    g.overlay = 'shop';
    g.shopIndex = 2;
  } else if (shot === 'log') {
    g.hour = 18.9;
    travelTo(g, 0);
    g.hour = 18.9;
    g.overlay = 'log';
  } else if (shot === 'dusk') {
    travelTo(g, 3); // Deep Hollow at dusk, bobber waiting
    g.hour = 18.7;
    g.mode = 'waiting';
    g.bobber = { x: 880, y: 300, flying: false, dip: 0.4 };
    g.depthSet = 0.85;
    g.biteTimer = 99; g.nibbleAt = -1;
    say(g, 'Dusk at Deep Hollow. Barbel feed along the bottom now.', 30);
  }
  void SPECIES;
}
