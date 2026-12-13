// Dawnlight Angler — the day itself: cast, wait, read the bite, fight
// the fish, sell the creel, fill the orders, and see what the day was
// worth. Rendering lives in render.js; this file only moves the world.

import { VIEW, SPOTS, SPECIES, BAITS, RODS, LINES, EXTRAS, ORDER_GIVERS, DAY, phaseAt, seasonOf, DERBY_RIVALS, DERBY_PRIZES } from './config.js';
import { makeRng, clamp, lerp, randRange, pickWeighted } from './rng.js';
import { sfx } from './audio.js';

export function createGame(seed = 20261213) {
  const rng = makeRng(seed);
  const g = {
    rng, t: 0, mode: 'title', overlay: 'none', paused: false,
    day: 1, hour: DAY.startHour, coins: 30, totalEarned: 0,
    spotIndex: 0, unlockedSpots: new Set([0, 1]),
    rod: 0, line: 0, bait: 0,
    owned: { rods: new Set([0]), lines: new Set([0]), baits: new Set([0]), extras: new Set() },
    depthSet: 0.55, // fraction of the water column the hook hangs at
    creel: [], log: {}, orders: [], dayCatch: [],
    castPower: 0, castDir: 1, aimY: 0.5,
    bobber: null, hook: null, biteTimer: 0, biteWindow: 0, nibbleAt: 0,
    fight: null, lastCatch: null, message: '', messageT: 0,
    ambientFish: [], ripples: [], particles: [], floaters: [],
    stats: { casts: 0, bites: 0, hooked: 0, landed: 0, snapped: 0, escaped: 0 },
    shopIndex: 0, wind: 0, dayWorth: null, newSpecies: false,
    weather: 'clear', weatherT: 70, jigT: 0,
  };
  rollOrders(g);
  rollDerby(g);
  stockAmbient(g);
  return g;
}

export const spot = (g) => SPOTS[g.spotIndex];
export const rod = (g) => RODS[g.rod];
export const lineGear = (g) => LINES[g.line];
export const bait = (g) => BAITS[g.bait];
export const phase = (g) => phaseAt(g.hour);
export const waterBottom = (g) => VIEW.h - 46;
export const depthToY = (g, frac) => VIEW.surfaceY + frac * (waterBottom(g) - VIEW.surfaceY);

// Village derby: six named rivals post a total-weight target each dawn;
// your day's catch weight is ranked against them at dusk for coin prizes.
function rollDerby(g) {
  g.derby = DERBY_RIVALS.map((name) => ({ name, kg: Math.round((5 + g.rng() * 14) * 10) / 10 }));
}
export const season = (g) => seasonOf(g.day);
export const derbyKg = (g) => g.dayCatch.reduce((s, e) => s + e.kg, 0);
export function derbyStanding(g) {
  const mine = derbyKg(g);
  const board = [...g.derby, { name: 'You', kg: Math.round(mine * 10) / 10 }].sort((a, b) => b.kg - a.kg);
  return { board, rank: board.findIndex((r) => r.name === 'You') + 1, mine };
}

function rollOrders(g) {
  const pool = [...ORDER_GIVERS];
  g.orders = [];
  for (let i = 0; i < 3; i++) {
    const giver = pool.splice(Math.floor(g.rng() * pool.length), 1)[0];
    g.orders.push({ ...giver, got: 0, done: false });
  }
}

function stockAmbient(g) {
  g.ambientFish = [];
  const table = spot(g).species;
  for (let i = 0; i < 9; i++) {
    const id = pickWeighted(g.rng, table);
    g.ambientFish.push({
      id, x: randRange(g.rng, 380, 1220),
      y: depthToY(g, clamp(SPECIES[id].depthPref + randRange(g.rng, -0.18, 0.18), 0.08, 0.95)),
      dir: g.rng() < 0.5 ? -1 : 1, speed: randRange(g.rng, 14, 42),
      len: randRange(g.rng, 46, 96), phase: g.rng() * 7, curious: 0,
    });
  }
}

export function say(g, text, seconds = 3.2) { g.message = text; g.messageT = seconds; }

function addRipple(g, x, y, big = false) {
  g.ripples.push({ x, y, r: big ? 8 : 4, max: big ? 90 : 46, a: 0.85 });
}

function splash(g, x, y, n = 16, power = 1) {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y, vx: randRange(g.rng, -70, 70) * power, vy: randRange(g.rng, -230, -60) * power,
      life: randRange(g.rng, 0.35, 0.8), r: randRange(g.rng, 1.5, 3.6),
    });
  }
  addRipple(g, x, y, power > 1);
}

function floater(g, x, y, text, color = '#ffe9a8') {
  g.floaters.push({ x, y, text, color, life: 1.8 });
}

// ---------- choosing where and how to fish ----------

export function travelTo(g, index) {
  if (index === g.spotIndex || g.mode === 'fight') return;
  const target = SPOTS[index];
  if (!g.unlockedSpots.has(index)) {
    if (g.coins >= target.unlock) {
      g.coins -= target.unlock;
      g.unlockedSpots.add(index);
      say(g, `${target.name} unlocked for ${target.unlock} coins. ${target.blurb}`, 4.5);
      sfx.buy();
    } else {
      say(g, `${target.name} needs ${target.unlock} coins to reach (boat hire). You have ${g.coins}.`);
      sfx.denied();
      return;
    }
  }
  g.spotIndex = index;
  g.hour = Math.min(DAY.endHour, g.hour + 0.25);
  g.bobber = null; g.hook = null; g.mode = 'idle';
  stockAmbient(g);
  say(g, `${target.name} — ${target.blurb}`, 4);
}

export function cycleBait(g, dirn) {
  const owned = [...g.owned.baits].sort((a, b) => a - b);
  const at = owned.indexOf(g.bait);
  g.bait = owned[(at + dirn + owned.length) % owned.length];
  say(g, `Bait: ${bait(g).name}. ${bait(g).note}`, 2.6);
}

// ---------- the cast ----------

export function startCharge(g) {
  if (g.mode !== 'idle') return;
  g.mode = 'charging'; g.castPower = 0; g.castDir = 1;
}

export function releaseCast(g) {
  if (g.mode !== 'charging') return;
  const power = 0.25 + g.castPower * 0.75;
  const range = rod(g).range;
  const targetX = VIEW.dockX + 130 + power * 760 * range + g.wind * 40;
  g.bobber = {
    x: VIEW.dockX + 64, y: VIEW.surfaceY - 150,
    vx: (targetX - (VIEW.dockX + 64)) / 0.95,
    vy: -330 - power * 130, flying: true, dip: 0,
  };
  g.mode = 'castFly';
  g.stats.casts++;
  sfx.castRelease();
}

function landBobber(g) {
  const b = g.bobber;
  b.flying = false; b.y = VIEW.surfaceY;
  g.mode = 'waiting';
  splash(g, b.x, VIEW.surfaceY, 14, 0.9);
  sfx.plop();
  scheduleBite(g);
  say(g, 'Bobber down. Watch it — nibbles lie, the big dip does not.', 3);
}

// How long until something finds the bait: spot, hour, bait, depth and
// gear all matter, so spots and times are real choices.
function scheduleBite(g) {
  const sp = spot(g);
  const table = sp.species.map(([id, w]) => {
    const s = SPECIES[id];
    let weight = w;
    const feeding = g.hour >= s.hours[0] && g.hour <= s.hours[1];
    if (!feeding) weight *= 0.06;
    if (bait(g).loves.includes(id)) weight *= 2.4;
    if (season(g).favours.includes(id)) weight *= 2.2; // the season's fish feed boldly
    if (s.stars >= 3 && g.owned.extras.has('charm')) weight *= 1.6;
    const depthGap = Math.abs(s.depthPref - g.depthSet);
    weight *= clamp(1.25 - depthGap * 1.7, 0.12, 1.25);
    return [id, weight];
  });
  g.hook = { id: pickWeighted(g.rng, table), spooked: false };
  const s = SPECIES[g.hook.id];
  let wait = randRange(g.rng, 1.5, 4.8) / bait(g).lure;
  if (g.stats.casts <= 1) wait *= 0.55; // first cast of the day bites fast
  if (phase(g).id === 'night' && g.spotIndex === 5 && g.owned.extras.has('lantern')) wait *= 0.5;
  if (g.hour < s.hours[0] || g.hour > s.hours[1]) wait *= 2.2;
  if (g.weather === 'rain') wait *= 0.72;
  if (g.weather === 'overcast') wait *= 0.88;
  g.biteTimer = wait;
  g.nibbleAt = wait * randRange(g.rng, 0.35, 0.7);
}

function startBite(g) {
  g.mode = 'bite';
  g.biteWindow = clamp(0.85 - SPECIES[g.hook.id].stars * 0.07, 0.45, 0.85);
  g.stats.bites++;
  splash(g, g.bobber.x, VIEW.surfaceY, 30, 1.45); addRipple(g, g.bobber.x, VIEW.surfaceY, true);
  sfx.bite();
}

// Jigging the bait: predators charge a moving lure, shy fish drift off.
export function jig(g) {
  if (g.mode !== 'waiting' || !g.hook) return;
  g.jigT = 0.5;
  const predator = ['pike', 'perch', 'trout', 'chub', 'grayling', 'zander', 'rainbow'].includes(g.hook.id);
  if (predator) { g.biteTimer = Math.max(0.25, g.biteTimer - 1.4); say(g, 'You jig the bait — something with teeth turns toward it…', 2); }
  else { g.biteTimer += 0.9; say(g, 'The jigging spooks the shy ones. Patience.', 2); }
  addRipple(g, g.bobber.x, VIEW.surfaceY);
  sfx.nibble();
}

// Pressing at the wrong moment: too early spooks, in the window hooks.
export function strike(g) {
  if (g.mode === 'waiting') {
    splash(g, g.bobber.x, VIEW.surfaceY, 10, 0.8);
    say(g, 'Too soon — you pulled the bait from its nose. Cast again.');
    g.bobber = null; g.mode = 'idle'; sfx.escape();
    return;
  }
  if (g.mode !== 'bite') return;
  const id = g.hook.id;
  const s = SPECIES[id];
  const kg = randRange(g.rng, s.kg[0], s.kg[1]) * (0.85 + g.day * 0.05);
  g.fight = {
    id, kg, x: g.bobber.x, y: depthToY(g, g.depthSet),
    dist: clamp((g.bobber.x - VIEW.dockX) / 780, 0.25, 1),
    stamina: s.fight * (0.7 + kg / s.kg[1] * 0.6),
    staminaMax: s.fight * (0.7 + kg / s.kg[1] * 0.6),
    tension: 0.35, slackT: 0, redT: 0, surgeT: randRange(g.rng, 1.2, 2.4),
    surging: 0, surgeDir: 1, reelClickT: 0, thrash: 0,
  };
  g.mode = 'fight';
  g.stats.hooked++;
  splash(g, g.bobber.x, VIEW.surfaceY, 26, 1.3);
  sfx.hook();
  say(g, `Hooked! Hold to reel, ease off when it surges — watch the tension.`, 3.4);
}

function endFight(g, outcome) {
  const f = g.fight;
  g.fight = null; g.bobber = null; g.mode = 'idle';
  if (outcome === 'snapped') {
    g.stats.snapped++; sfx.snap();
    say(g, 'The line snapped! Ease off in the red, or buy stronger line (B).', 4);
  } else if (outcome === 'escaped') {
    g.stats.escaped++; sfx.escape();
    say(g, 'Slack line — it shook the hook free. Keep some tension on.', 4);
  } else if (outcome === 'landed') {
    landFish(g, f);
  }
}

function landFish(g, f) {
  const s = SPECIES[f.id];
  const fresh = g.owned.extras.has('creel') ? 1.25 : 1;
  const seasonBonus = season(g).favours.includes(f.id) ? 1.3 : 1;
  const value = Math.max(2, Math.round(f.kg * s.value * fresh * seasonBonus));
  const cm = Math.round(14 + Math.cbrt(f.kg) * 26 + g.rng() * 4);
  const bossNames = { pike: 'Old Mossback', catfish: 'The Widow', barbel: 'Copperbeard', trout: 'Silver Ghost', eel: 'Mother of Eels', zander: 'The Millrace Knife', sterlet: 'Old Armour', mirror: 'The Heron\'s Regret' };
  const boss = bossNames[f.id] && f.kg > s.kg[1] * 0.82 ? bossNames[f.id] : null;
  const entry = { id: f.id, kg: f.kg, cm, value: boss ? Math.round(value * 1.6) : value, hour: g.hour, spot: spot(g).name, boss };
  g.creel.push(entry);
  g.dayCatch.push(entry);
  g.stats.landed++;
  g.newSpecies = !g.log[f.id];
  const prev = g.log[f.id];
  g.log[f.id] = {
    count: (prev?.count || 0) + 1,
    bestKg: Math.max(prev?.bestKg || 0, f.kg),
  };
  g.lastCatch = entry;
  g.overlay = 'catch';
  splash(g, VIEW.dockX + 90, VIEW.surfaceY, 42, 1.7);
  floater(g, VIEW.dockX + 110, VIEW.surfaceY - 90, `${s.name} ${f.kg.toFixed(2)} kg!`, '#a8f0b0');
  sfx.splashBig(); sfx.catchJingle(s.stars);
  for (const order of g.orders) {
    if (!order.done && order.want.includes(f.id)) {
      order.got++;
      if (order.got >= order.count) {
        order.done = true;
        g.coins += order.bonus; g.totalEarned += order.bonus;
        floater(g, 640, 150, `Order done: ${order.name} +${order.bonus} coins`, '#a8f0b0');
        sfx.orderDone();
      }
    }
  }
}

// ---------- shop ----------

export function shopItems(g) {
  const items = [];
  RODS.forEach((r, i) => items.push({ kind: 'rod', index: i, name: r.name, price: r.price, note: r.note, owned: g.owned.rods.has(i), equipped: g.rod === i }));
  LINES.forEach((r, i) => items.push({ kind: 'line', index: i, name: r.name, price: r.price, note: r.note, owned: g.owned.lines.has(i), equipped: g.line === i }));
  BAITS.forEach((r, i) => items.push({ kind: 'bait', index: i, name: r.name, price: r.price, note: r.note, owned: g.owned.baits.has(i), equipped: g.bait === i }));
  EXTRAS.forEach((r) => items.push({ kind: 'extra', index: r.id, name: r.name, price: r.price, note: r.note, owned: g.owned.extras.has(r.id), equipped: g.owned.extras.has(r.id) }));
  SPOTS.forEach((r, i) => { if (r.unlock > 0) items.push({ kind: 'spot', index: i, name: `Boat to ${r.name}`, price: r.unlock, note: r.blurb, owned: g.unlockedSpots.has(i), equipped: g.spotIndex === i }); });
  return items;
}

export function buyShopItem(g, item) {
  if (item.owned) {
    if (item.kind === 'rod') g.rod = item.index;
    if (item.kind === 'line') g.line = item.index;
    if (item.kind === 'bait') g.bait = item.index;
    if (item.kind === 'spot') { g.overlay = 'none'; travelTo(g, item.index); }
    say(g, `${item.name} equipped.`, 2);
    return;
  }
  if (g.coins < item.price) { say(g, `Not enough coins — ${item.name} is ${item.price}, you have ${g.coins}.`); sfx.denied(); return; }
  g.coins -= item.price;
  if (item.kind === 'rod') { g.owned.rods.add(item.index); g.rod = item.index; }
  if (item.kind === 'line') { g.owned.lines.add(item.index); g.line = item.index; }
  if (item.kind === 'bait') { g.owned.baits.add(item.index); g.bait = item.index; }
  if (item.kind === 'extra') g.owned.extras.add(item.index);
  if (item.kind === 'spot') g.unlockedSpots.add(item.index);
  say(g, `Bought ${item.name} for ${item.price} coins.`, 3);
  sfx.buy();
}

// ---------- selling and the end of the day ----------

export function sellCreel(g) {
  if (!g.creel.length) { say(g, 'Creel is empty — catch something first.'); return 0; }
  const total = g.creel.reduce((sum, e) => sum + e.value, 0);
  g.coins += total; g.totalEarned += total;
  floater(g, 640, 190, `Sold ${g.creel.length} fish for ${total} coins`, '#ffe9a8');
  g.creel = [];
  sfx.coin();
  return total;
}

function endDay(g) {
  const creelValue = g.creel.reduce((sum, e) => sum + e.value, 0);
  const ordersDone = g.orders.filter((o) => o.done);
  const derby = derbyStanding(g);
  const derbyPrize = DERBY_PRIZES[derby.rank - 1] || 0;
  g.coins += derbyPrize; g.totalEarned += derbyPrize;
  g.dayWorth = {
    day: g.day, caught: g.dayCatch.length, season: season(g).name,
    derbyRank: derby.rank, derbyKg: Math.round(derby.mine * 10) / 10, derbyPrize,
    derbyLeader: derby.board[0].name,
    best: g.dayCatch.reduce((best, e) => (!best || e.kg > best.kg ? e : best), null),
    creelValue, ordersBonus: ordersDone.reduce((s, o) => s + o.bonus, 0),
    ordersDone: ordersDone.length, coins: g.coins + creelValue,
  };
  g.coins += creelValue; g.totalEarned += creelValue; g.creel = [];
  g.overlay = 'dayEnd'; g.mode = 'idle'; g.bobber = null; g.fight = null;
}

export function nextDay(g) {
  g.day++; g.hour = DAY.startHour; g.dayCatch = []; g.dayWorth = null;
  g.overlay = 'none'; g.mode = 'idle';
  rollOrders(g); rollDerby(g); stockAmbient(g);
  say(g, `Day ${g.day} — ${season(g).name} at ${spot(g).name}: ${season(g).note}. The derby board is wiped clean.`, 4.5);
}

// ---------- per-frame update ----------

export function update(g, dt, input) {
  g.t += dt;
  if (g.messageT > 0) g.messageT -= dt;
  for (const r of g.ripples) { r.r += dt * 55; r.a = Math.max(0, 0.85 * (1 - r.r / r.max)); }
  g.ripples = g.ripples.filter((r) => r.r < r.max);
  for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; p.life -= dt; }
  g.particles = g.particles.filter((p) => p.life > 0 && p.y < VIEW.surfaceY + 30);
  for (const f of g.floaters) { f.y -= dt * 26; f.life -= dt; }
  g.floaters = g.floaters.filter((f) => f.life > 0);

  // ambient fish drift; one or two get curious about a waiting bobber
  for (const f of g.ambientFish) {
    f.x += f.dir * f.speed * dt;
    if (f.x < 330) f.dir = 1;
    if (f.x > 1240) f.dir = -1;
    if (g.mode === 'waiting' && g.bobber && Math.abs(f.x - g.bobber.x) < 190) {
      f.dir = f.x < g.bobber.x ? 1 : -1;
      f.x += f.dir * 26 * dt;
      f.y = lerp(f.y, depthToY(g, g.depthSet), dt * 0.7);
    }
  }
  if (g.mode === 'title' || g.paused || g.overlay !== 'none') return;

  // the clock: one day in about seven minutes, faster while you wait
  const rate = (DAY.endHour - DAY.startHour) / DAY.realSeconds;
  g.hour += dt * rate * (g.mode === 'waiting' ? 1.35 : 1);
  g.wind = Math.sin(g.t * 0.05 + g.day) * 0.6;
  g.weatherT -= dt;
  if (g.weatherT <= 0) {
    g.weatherT = randRange(g.rng, 55, 110);
    const roll = g.rng();
    g.weather = roll < 0.45 ? 'clear' : roll < 0.68 ? 'overcast' : roll < 0.88 ? 'rain' : 'breeze';
    say(g, { clear: 'The sky clears. Fish rise to the surface.',
             overcast: 'Cloud cover — fish feed all day under grey light.',
             rain: 'Rain dimples the water. Fish bite boldly in the rain.',
             breeze: 'A breeze ruffles the surface and pushes your bobber.' }[g.weather], 3.4);
  }
  if (g.weather === 'rain' && g.rng() < dt * 22) addRipple(g, randRange(g.rng, 320, 1250), VIEW.surfaceY);
  if (g.hour >= DAY.endHour) { endDay(g); return; }

  if (g.mode === 'charging') {
    g.castPower += g.castDir * dt * 0.85;
    if (g.castPower >= 1) { g.castPower = 1; g.castDir = -1; }
    if (g.castPower <= 0) { g.castPower = 0; g.castDir = 1; }
  }

  if (g.mode === 'castFly' && g.bobber) {
    const b = g.bobber;
    b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 640 * dt;
    if (b.y >= VIEW.surfaceY && b.vy > 0) landBobber(g);
  }

  if (g.mode === 'waiting' && g.bobber) {
    const b = g.bobber;
    b.x += spot(g).current * 26 * dt + g.wind * 4 * dt;
    b.x = clamp(b.x, 320, 1252);
    b.dip = Math.max(0, b.dip - dt * 3);
    g.biteTimer -= dt;
    if (g.nibbleAt > 0 && g.biteTimer <= g.nibbleAt) {
      g.nibbleAt = -1; b.dip = 0.45;
      addRipple(g, b.x, VIEW.surfaceY);
      sfx.nibble();
      say(g, 'A nibble… not yet. Wait for the bobber to go under.', 2.2);
    }
    if (g.biteTimer <= 0) startBite(g);
  }

  if (g.mode === 'bite') {
    g.bobber.dip = 1;
    g.biteWindow -= dt;
    if (g.biteWindow <= 0) {
      say(g, 'It spat the bait and drifted off. Cast again — maybe change depth (Q/E).', 3.4);
      g.bobber = null; g.mode = 'idle'; sfx.escape();
    }
  }

  if (g.mode === 'fight' && g.fight) updateFight(g, dt, input);
}

function updateFight(g, dt, input) {
  const f = g.fight;
  const s = SPECIES[f.id];
  const reeling = input.hold;
  const cap = rod(g).tensionCap * lineGear(g).strength;

  // surges: telegraphed by the fish flashing and an arrow, then a run
  f.surgeT -= dt;
  if (f.surging > 0) f.surging -= dt;
  if (f.surgeT <= 0 && f.stamina > 0) {
    f.surging = randRange(g.rng, 0.7, 1.3);
    f.surgeDir = g.rng() < 0.75 ? 1 : -1;
    f.surgeT = randRange(g.rng, 1.6, 3.2) * clamp(f.stamina / f.staminaMax + 0.35, 0.4, 1.2);
    sfx.surge();
    splash(g, f.x, VIEW.surfaceY, 12, 1);
  }
  const surgePull = f.surging > 0 ? s.surge * 0.44 * f.surgeDir : s.surge * 0.06;

  if (reeling) {
    f.tension += dt * (0.68 + surgePull * 1.7) / cap;
    f.dist -= dt * 0.085 * rod(g).reel * clamp(1.15 - f.tension * 0.5, 0.25, 1);
    f.stamina -= dt * (0.75 + f.tension * 0.8);
    f.reelClickT -= dt;
    if (f.reelClickT <= 0) { f.reelClickT = 0.09; sfx.reelClick(); }
  } else {
    f.tension -= dt * 0.85;
    f.dist += dt * (0.02 + Math.max(0, surgePull) * 0.14);
    f.stamina -= dt * 0.18;
  }
  f.tension = clamp(f.tension, 0, 1.25);
  f.dist = clamp(f.dist, 0, 1.05);
  f.thrash = f.surging > 0 ? 1 : Math.max(0, f.thrash - dt * 2);

  // the fish tires: surges weaken, then it can be led to the dock
  if (f.stamina <= 0) {
    f.dist -= dt * (reeling ? 0.16 : 0.03);
    f.tension = Math.min(f.tension, 0.72);
  }

  if (f.tension > 0.92) { f.redT += dt; if (f.redT > 0.55) return endFight(g, 'snapped'); }
  else f.redT = Math.max(0, f.redT - dt * 2);
  if (f.tension < 0.07 && f.stamina > 0) { f.slackT += dt; if (f.slackT > 1.6) return endFight(g, 'escaped'); }
  else f.slackT = Math.max(0, f.slackT - dt * 2);

  f.x = VIEW.dockX + 90 + f.dist * 760;
  f.y = lerp(f.y, depthToY(g, clamp(0.25 + f.dist * 0.55, 0.2, 0.92)), dt * 1.6);
  if (g.rng() < dt * 6) addRipple(g, f.x, VIEW.surfaceY);
  if (f.surging > 0 && g.rng() < dt * 26) splash(g, f.x, VIEW.surfaceY, 5, 1.25);
  else if (f.thrash > 0 && g.rng() < dt * 10) splash(g, f.x, VIEW.surfaceY, 3, 0.8);
  if (f.dist <= 0.045) endFight(g, 'landed');
}

export function creelValue(g) { return g.creel.reduce((sum, e) => sum + e.value, 0); }
export function speciesSeen(g) { return Object.keys(g.log).length; }
