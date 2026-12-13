// Dawnlight Angler — boot, the frame loop, and routing keys to the day:
// cast and strike, depth and bait, spots, shop, logbook, selling.

import { createGame, update, startCharge, releaseCast, strike, travelTo,
         cycleBait, sellCreel, jig, nextDay, shopItems, buyShopItem, say } from './game.js';
import { drawScene } from './render.js';
import { createInput, consumeFrame } from './input.js';
import { initAudio, toggleMute, ambientTick } from './audio.js';
import { stageShot } from './shots.js';
import { clamp } from './rng.js';
import { phase } from './game.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const g = createGame(Number(params.get('seed')) || 20261213);
const input = createInput(canvas);
if (params.get('shot')) stageShot(g, params.get('shot'));

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  handleKeys();
  update(g, dt, input);
  ambientTick(dt, phase(g).id, g.rng);
  drawScene(ctx, g);
  consumeFrame(input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function handleKeys() {
  const keys = input.keys;
  if (input.pressed) initAudio();

  if (g.mode === 'title') {
    if (input.pressed) { g.mode = 'idle'; say(g, 'Dawn at Willow Dock. Hold SPACE to charge your first cast.', 4); }
    return;
  }
  if (keys.has('KeyM')) say(g, toggleMute() ? 'Sound off.' : 'Sound on.', 1.6);
  if (keys.has('KeyP') && g.overlay === 'none') g.paused = !g.paused;
  if (g.paused) return;

  if (g.overlay === 'catch' || g.overlay === 'dayEnd') {
    if (input.pressed) {
      if (g.overlay === 'dayEnd') nextDay(g);
      else g.overlay = 'none';
    }
    if (keys.has('KeyS') && g.overlay === 'catch') { sellCreel(g); g.overlay = 'none'; }
    if (keys.has('KeyB') && g.overlay === 'catch') g.overlay = 'shop';
    return;
  }
  if (g.overlay === 'shop') { handleShopKeys(keys); return; }
  if (g.overlay === 'log') {
    if (keys.has('KeyL') || keys.has('Escape')) g.overlay = 'none';
    return;
  }
  if (g.overlay === 'help') {
    if (keys.has('KeyH') || keys.has('Escape')) g.overlay = 'none';
    return;
  }

  if (keys.has('KeyB')) { g.overlay = 'shop'; return; }
  if (keys.has('KeyL')) { g.overlay = 'log'; return; }
  if (keys.has('KeyH')) { g.overlay = 'help'; return; }
  if (keys.has('KeyS')) sellCreel(g);
  if (keys.has('Tab')) cycleBait(g, 1);
  if (keys.has('KeyF')) jig(g);
  if (keys.has('KeyQ')) { g.depthSet = clamp(g.depthSet - 0.12, 0.08, 0.97); say(g, `Hook depth ${(g.depthSet * 100) | 0}% of the water.`, 1.8); }
  if (keys.has('KeyE')) { g.depthSet = clamp(g.depthSet + 0.12, 0.08, 0.97); say(g, `Hook depth ${(g.depthSet * 100) | 0}% of the water.`, 1.8); }
  for (let i = 0; i < 8; i++) if (keys.has(`Digit${i + 1}`)) travelTo(g, i);
  if (input.clicked && input.clickY > 676) {
    const index = Math.floor((input.clickX - 10) / 157);
    if (index >= 0 && index < 8) travelTo(g, index);
  }

  if (input.pressed) {
    if (g.mode === 'idle') startCharge(g);
    else if (g.mode === 'waiting' || g.mode === 'bite') strike(g);
  }
  if (input.released && g.mode === 'charging') releaseCast(g);
}

function handleShopKeys(keys) {
  const items = shopItems(g);
  if (keys.has('KeyB') || keys.has('Escape')) { g.overlay = 'none'; return; }
  if (keys.has('KeyS')) sellCreel(g);
  if (keys.has('ArrowDown')) g.shopIndex = Math.min(items.length - 1, g.shopIndex + 1);
  if (keys.has('ArrowUp')) g.shopIndex = Math.max(0, g.shopIndex - 1);
  if (keys.has('ArrowRight')) g.shopIndex = Math.min(items.length - 1, g.shopIndex + Math.ceil(items.length / 2));
  if (keys.has('ArrowLeft')) g.shopIndex = Math.max(0, g.shopIndex - Math.ceil(items.length / 2));
  if (keys.has('Enter')) buyShopItem(g, items[g.shopIndex]);
  if (input.clicked) {
    const rows = Math.ceil(items.length / 2);
    const col = input.clickX > 640 ? 1 : 0;
    const row = Math.floor((input.clickY - 122) / 46);
    const index = col * rows + row;
    if (index >= 0 && index < items.length && row >= 0 && row < rows) {
      if (index === g.shopIndex) buyShopItem(g, items[index]);
      else g.shopIndex = index;
    }
  }
}
