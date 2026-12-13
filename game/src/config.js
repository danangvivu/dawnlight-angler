// Dawnlight Angler — the counted content: 6 spots, 14 species, 5 baits,
// 3 rods, 3 lines, 6 named order-givers, 1 golden koi. Every number the
// HUD, shop and logbook show comes from these tables.

export const VIEW = { w: 1280, h: 720, surfaceY: 300, dockX: 210 };

export const PHASES = [
  { id: 'dawn',      label: 'Dawn',      from: 5.5,  sky: ['#2e3a67', '#e8907c', '#f7c873'], water: ['#2b5d7d', '#123a52'], sun: 0.12 },
  { id: 'morning',   label: 'Morning',   from: 8,    sky: ['#7ec8e3', '#bfe8f2', '#fdf3d8'], water: ['#2e86ab', '#14506e'], sun: 0.38 },
  { id: 'noon',      label: 'Midday',    from: 11.5, sky: ['#4fb3e8', '#a5ddf5', '#eaf9ff'], water: ['#2196b8', '#0d5a7a'], sun: 0.62 },
  { id: 'afternoon', label: 'Afternoon', from: 15,   sky: ['#6fb7dd', '#cfe8d8', '#fdeec9'], water: ['#2a7fa5', '#124e6b'], sun: 0.8 },
  { id: 'dusk',      label: 'Dusk',      from: 18,   sky: ['#3b2f63', '#c65d7b', '#f2a65a'], water: ['#274b73', '#10293f'], sun: 0.95 },
  { id: 'night',     label: 'Night',     from: 19.8, sky: ['#0b1026', '#1b2a4a', '#33507a'], water: ['#16324f', '#081a2c'], sun: 1.1 },
];

export function phaseAt(hour) {
  let cur = PHASES[0];
  for (const p of PHASES) if (hour >= p.from) cur = p;
  return cur;
}

// depth: metres of water under the surface; current pushes the bobber;
// species: [speciesId, weight] tables the spot actually holds.
export const SPOTS = [
  { id: 'willow', name: 'Willow Dock', depth: 4.2, current: 0.10, unlock: 0,
    blurb: 'Home water. Perch under the roots, roach in the sun.',
    species: [['roach', 30], ['perch', 26], ['sunfish', 18], ['gudgeon', 14], ['pike', 5], ['koi', 1]] },
  { id: 'reeds', name: 'Reed Shallows', depth: 2.4, current: 0.04, unlock: 0,
    blurb: 'Warm and weedy. Tench nose the mud at first light.',
    species: [['sunfish', 28], ['roach', 22], ['tench', 18], ['gudgeon', 16], ['crucian', 12], ['koi', 1]] },
  { id: 'bridge', name: 'Stone Bridge', depth: 5.6, current: 0.30, unlock: 60,
    blurb: 'The current runs hard under the arch. Chub love it.',
    species: [['chub', 30], ['roach', 18], ['perch', 16], ['barbel', 14], ['trout', 10], ['pike', 6]] },
  { id: 'hollow', name: 'Deep Hollow', depth: 9.5, current: 0.06, unlock: 140,
    blurb: 'Cold, dark, deep. Bream shoals and one old catfish.',
    species: [['bream', 30], ['perch', 16], ['barbel', 14], ['catfish', 10], ['pike', 10], ['koi', 2]] },
  { id: 'falls', name: 'Misty Falls', depth: 3.8, current: 0.42, unlock: 240,
    blurb: 'White water and silver trout that leap for flies.',
    species: [['trout', 34], ['chub', 22], ['grayling', 20], ['roach', 12], ['pike', 5]] },
  { id: 'lantern', name: 'Lantern Pier', depth: 6.4, current: 0.14, unlock: 360,
    blurb: 'The pier lamps draw eels after dark. Bring a lantern.',
    species: [['eel', 28], ['bream', 20], ['catfish', 16], ['perch', 14], ['tench', 10], ['koi', 3]] },
];

// kg: [min, max] landed weight; fight: stamina seconds and surge strength;
// value: coins per kg; hours: [from, to] when it feeds; depthPref 0..1 of
// the water column; shape drives fishart.js; stars: rarity shown on catch.
export const SPECIES = {
  roach:    { name: 'Roach',        kg: [0.08, 0.6],  fight: 3.5, surge: 0.5, value: 14, hours: [6, 20],   depthPref: 0.35, stars: 1, shape: 'slim',  body: '#b8c9c2', belly: '#eef3ec', fin: '#c96f4a', stripe: '#7d9b8f' },
  gudgeon:  { name: 'Gudgeon',      kg: [0.03, 0.18], fight: 2.2, surge: 0.35, value: 18, hours: [7, 19],  depthPref: 0.85, stars: 1, shape: 'slim',  body: '#a89a72', belly: '#e8dfc4', fin: '#8a7a4e', stripe: '#6e5f3a' },
  sunfish:  { name: 'Sunfish',      kg: [0.06, 0.45], fight: 3.0, surge: 0.55, value: 20, hours: [8, 19],  depthPref: 0.3,  stars: 1, shape: 'round', body: '#e8a13c', belly: '#f7d774', fin: '#3e7cb1', stripe: '#b96a1e' },
  perch:    { name: 'Perch',        kg: [0.15, 1.6],  fight: 5.0, surge: 0.8, value: 26, hours: [5.5, 20], depthPref: 0.55, stars: 2, shape: 'deep',  body: '#7a9b4e', belly: '#e6e3b8', fin: '#d95f33', stripe: '#3f5a2a' },
  crucian:  { name: 'Crucian Carp', kg: [0.2, 1.1],   fight: 4.6, surge: 0.65, value: 24, hours: [6, 20.5], depthPref: 0.7,  stars: 2, shape: 'deep',  body: '#c9a24b', belly: '#f0dc9e', fin: '#a67c2e', stripe: '#96742a' },
  tench:    { name: 'Tench',        kg: [0.3, 2.4],   fight: 6.5, surge: 0.9, value: 34, hours: [5.5, 10], depthPref: 0.88, stars: 2, shape: 'deep',  body: '#5d7a3a', belly: '#c9c98a', fin: '#42582a', stripe: '#42582a' },
  chub:     { name: 'Chub',         kg: [0.4, 2.8],   fight: 6.0, surge: 1.0, value: 32, hours: [7, 20.5], depthPref: 0.4,  stars: 2, shape: 'slim',  body: '#8fa3a8', belly: '#e8ece7', fin: '#5d7378', stripe: '#63787e' },
  grayling: { name: 'Grayling',     kg: [0.25, 1.4],  fight: 5.6, surge: 0.95, value: 44, hours: [8, 18],  depthPref: 0.45, stars: 3, shape: 'slim',  body: '#9db4c6', belly: '#eef2f4', fin: '#7a5fa8', stripe: '#5d7d96' },
  trout:    { name: 'Brown Trout',  kg: [0.3, 3.2],   fight: 7.5, surge: 1.25, value: 52, hours: [6, 20],  depthPref: 0.4,  stars: 3, shape: 'slim',  body: '#a97c50', belly: '#f0dcb0', fin: '#7d5a36', stripe: '#5d4023' },
  bream:    { name: 'Bream',        kg: [0.5, 4.5],   fight: 7.0, surge: 0.85, value: 30, hours: [9, 20.5], depthPref: 0.8,  stars: 2, shape: 'round', body: '#b3a06b', belly: '#e9dfba', fin: '#8a7a4e', stripe: '#8a7a4e' },
  barbel:   { name: 'Barbel',       kg: [0.6, 5.0],   fight: 8.5, surge: 1.3, value: 46, hours: [15, 20.5], depthPref: 0.9,  stars: 3, shape: 'slim',  body: '#b08d57', belly: '#efdfba', fin: '#c96f4a', stripe: '#7d5f36' },
  eel:      { name: 'River Eel',    kg: [0.4, 2.6],   fight: 8.0, surge: 1.1, value: 58, hours: [18.5, 20.5], depthPref: 0.92, stars: 3, shape: 'eel', body: '#4e5d4a', belly: '#b9c2a4', fin: '#39463a', stripe: '#39463a' },
  pike:     { name: 'Pike',         kg: [1.2, 9.0],   fight: 11,  surge: 1.7, value: 64, hours: [6, 20],   depthPref: 0.5,  stars: 4, shape: 'pike',  body: '#6d8a4f', belly: '#e3e6c2', fin: '#8a6d3b', stripe: '#e8ecc8' },
  catfish:  { name: 'Wels Catfish', kg: [3.0, 18.0],  fight: 15,  surge: 2.1, value: 72, hours: [17, 20.5], depthPref: 0.9,  stars: 4, shape: 'cat',   body: '#5a5f6e', belly: '#cfd2d8', fin: '#41454f', stripe: '#41454f' },
  koi:      { name: 'Golden Koi',   kg: [0.8, 2.2],   fight: 9.0, surge: 1.4, value: 260, hours: [5.5, 8.5], depthPref: 0.45, stars: 5, shape: 'deep', body: '#f2b33d', belly: '#ffe9a8', fin: '#e07b2a', stripe: '#fff3c4' },
};

export const BAITS = [
  { id: 'worm',    name: 'Garden Worms', price: 0,   lure: 1.0,  loves: ['perch', 'roach', 'tench', 'eel'], note: 'Honest bait. Everything nibbles.' },
  { id: 'corn',    name: 'Sweetcorn',    price: 25,  lure: 1.15, loves: ['crucian', 'bream', 'chub', 'roach'], note: 'Bright grains the carp family cannot leave.' },
  { id: 'fly',     name: 'Dawn Fly',     price: 45,  lure: 1.2,  loves: ['trout', 'grayling', 'chub'], note: 'A hand-tied fly for rising fish.' },
  { id: 'boilie',  name: 'Plum Boilies', price: 80,  lure: 1.3,  loves: ['barbel', 'catfish', 'bream', 'koi'], note: 'Big-fish bait. Slow, selective, worth it.' },
  { id: 'spinner', name: 'Brass Spinner',price: 120, lure: 1.35, loves: ['pike', 'perch', 'trout'], note: 'Flash and thump. Predators charge it.' },
];

export const RODS = [
  { id: 'hazel', name: 'Hazel Stick',   price: 0,   range: 0.72, tensionCap: 1.0,  reel: 1.0,  note: 'Cut from the hedge. Casts short, bends honest.' },
  { id: 'cane',  name: 'Split Cane',    price: 90,  range: 0.9,  tensionCap: 1.25, reel: 1.2,  note: 'Your grandfather\'s rod. Reaches the far shelf.' },
  { id: 'carbon',name: 'Carbon Pro',    price: 260, range: 1.08, tensionCap: 1.55, reel: 1.45, note: 'Feather-light, casts to the far bank, forgives surges.' },
];

export const LINES = [
  { id: 'twine', name: 'Hemp Twine',  price: 0,   strength: 1.0,  note: 'Snaps if you bully a big fish.' },
  { id: 'mono',  name: 'Mono 8lb',    price: 40,  strength: 1.35, note: 'Stretch that saves you in the red.' },
  { id: 'braid', name: 'Braid 20lb',  price: 130, strength: 1.8,  note: 'Nearly unbreakable. The rod complains first.' },
];

export const EXTRAS = [
  { id: 'lantern', name: 'Storm Lantern', price: 70, note: 'Night bites at Lantern Pier come twice as fast.' },
  { id: 'charm',   name: 'Lucky Charm',   price: 150, note: 'Rare fish (3 stars and up) bite 60% more often.' },
  { id: 'creel',   name: 'Wicker Creel',  price: 60, note: 'Fish stay fresh: +25% on every sale.' },
];

export const ORDER_GIVERS = [
  { name: 'Marta the baker', want: ['perch', 'roach'], count: 2, bonus: 45, line: 'Two for the Friday pie, dear.' },
  { name: 'Old Tomas',       want: ['tench', 'crucian'], count: 1, bonus: 55, line: 'One fat tench and I will mend your net.' },
  { name: 'Ines at the inn', want: ['trout', 'grayling'], count: 2, bonus: 90, line: 'Guests pay well for river trout.' },
  { name: 'Brother Ansel',   want: ['bream', 'chub'], count: 3, bonus: 80, line: 'The abbey table feeds twelve on Fridays.' },
  { name: 'Captain Ruy',     want: ['pike', 'catfish'], count: 1, bonus: 160, line: 'Bring me a monster and the harbour drinks free.' },
  { name: 'Little Petra',    want: ['sunfish', 'gudgeon'], count: 3, bonus: 40, line: 'Small ones! For my jar. Please?' },
];

export const DAY = { startHour: 5.5, endHour: 20.5, realSeconds: 420 };
