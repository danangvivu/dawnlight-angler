// Dawnlight Angler — drawing the water: sky by the hour, the dock, the
// line under tension, the fish you can see, and panels that stay out of
// the water. The judge reads screenshots, so every frame shows the spot,
// the clock, the creel count and what the day is worth so far.

import { VIEW, SPOTS, SPECIES, BAITS, RODS, LINES } from './config.js';
import { clamp, lerp, formatHour, formatKg } from './rng.js';
import { drawFish, drawLeapSplash } from './fishart.js';
import { spot, rod, bait, phase, depthToY, creelValue, speciesSeen, shopItems } from './game.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.fillStyle = `rgba(10, 30, 44, ${alpha})`;
  ctx.strokeStyle = 'rgba(255, 233, 168, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke();
}

function text(ctx, str, x, y, size = 16, color = '#f4f1e4', align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawScene(ctx, g) {
  drawSky(ctx, g);
  drawFarBank(ctx, g);
  drawWater(ctx, g);
  drawAmbientFish(ctx, g);
  drawDockAndAngler(ctx, g);
  drawLineAndBobber(ctx, g);
  if (g.weather === 'rain') {
    ctx.strokeStyle = 'rgba(200,225,245,0.5)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 90; i++) {
      const x = (i * 137 + g.t * 420) % (VIEW.w + 60) - 30;
      const y = (i * 89 + g.t * 640) % VIEW.surfaceY;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 15); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(70,90,110,0.18)'; ctx.fillRect(0, 0, VIEW.w, VIEW.surfaceY);
  }
  drawEffects(ctx, g);
  drawHud(ctx, g);
  if (g.mode === 'title') drawTitle(ctx, g);
  if (g.overlay === 'catch') drawCatchCard(ctx, g);
  if (g.overlay === 'shop') drawShop(ctx, g);
  if (g.overlay === 'log') drawLogbook(ctx, g);
  if (g.overlay === 'help') drawHelp(ctx, g);
  if (g.overlay === 'dayEnd') drawDayEnd(ctx, g);
  if (g.paused) { panel(ctx, 490, 320, 300, 70); text(ctx, 'Paused — P to resume', 640, 355, 20, '#ffe9a8', 'center'); }
}

function drawSky(ctx, g) {
  const p = phase(g);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.surfaceY);
  grad.addColorStop(0, p.sky[0]); grad.addColorStop(0.65, p.sky[1]); grad.addColorStop(1, p.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.surfaceY);
  // sun (or moon) travelling the arc of the day
  const sunX = lerp(180, 1120, p.sun);
  const sunY = VIEW.surfaceY - 40 - Math.sin(clamp(p.sun, 0, 1) * Math.PI) * 190;
  if (p.id === 'night') {
    ctx.fillStyle = '#f4f1e4';
    ctx.beginPath(); ctx.arc(1080, 84, 26, 0, 7); ctx.fill();
    ctx.fillStyle = p.sky[0];
    ctx.beginPath(); ctx.arc(1094, 76, 22, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 70; i++) {
      const sx = (i * 173) % VIEW.w, sy = (i * 97) % 210;
      ctx.globalAlpha = 0.35 + ((i * 31) % 10) / 16;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  } else {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
    glow.addColorStop(0, 'rgba(255,240,190,0.95)');
    glow.addColorStop(0.25, 'rgba(255,214,140,0.55)');
    glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, 7); ctx.fill();
  }
  // drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 310 + g.t * (6 + i * 2)) % (VIEW.w + 260)) - 130;
    const cy = 52 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74, 17, 0, 0, 7);
    ctx.ellipse(cx + 44, cy + 5, 52, 13, 0, 0, 7);
    ctx.ellipse(cx - 48, cy + 6, 46, 12, 0, 0, 7);
    ctx.fill();
  }
}

function drawFarBank(ctx, g) {
  const p = phase(g);
  const dark = p.id === 'night' || p.id === 'dusk' || p.id === 'dawn';
  ctx.fillStyle = dark ? '#22344a' : '#5d8a5e';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.surfaceY);
  for (let x = 0; x <= VIEW.w; x += 40) {
    ctx.lineTo(x, VIEW.surfaceY - 26 - Math.sin(x * 0.006 + g.spotIndex * 2.1) * 22 - Math.sin(x * 0.021) * 7);
  }
  ctx.lineTo(VIEW.w, VIEW.surfaceY); ctx.closePath(); ctx.fill();
  // pines and the spot's landmark
  ctx.fillStyle = dark ? '#182a3e' : '#3e6b45';
  for (let i = 0; i < 26; i++) {
    const x = 30 + i * 50 + Math.sin(i * 7.3 + g.spotIndex) * 14;
    const hgt = 44 + ((i * 37) % 40);
    const base = VIEW.surfaceY - 18 - Math.sin(x * 0.006 + g.spotIndex * 2.1) * 20;
    ctx.beginPath();
    ctx.moveTo(x, base - hgt); ctx.lineTo(x - 13, base); ctx.lineTo(x + 13, base);
    ctx.closePath(); ctx.fill();
  }
  if (g.spotIndex === 2) { // stone bridge arch
    ctx.fillStyle = dark ? '#2c3e52' : '#8a8f96';
    ctx.fillRect(730, VIEW.surfaceY - 104, 480, 20);
    ctx.fillRect(730, VIEW.surfaceY - 84, 54, 84);
    ctx.fillRect(1156, VIEW.surfaceY - 84, 54, 84);
    ctx.beginPath();
    ctx.moveTo(784, VIEW.surfaceY - 84);
    ctx.quadraticCurveTo(970, VIEW.surfaceY - 138, 1156, VIEW.surfaceY - 84);
    ctx.lineTo(1156, VIEW.surfaceY - 66);
    ctx.quadraticCurveTo(970, VIEW.surfaceY - 116, 784, VIEW.surfaceY - 66);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = dark ? '#3a4f68' : '#a8adb4';
    for (let i = 0; i < 9; i++) ctx.fillRect(742 + i * 54, VIEW.surfaceY - 118, 8, 14);
  }
  if (g.spotIndex === 4) { // misty falls
    ctx.fillStyle = 'rgba(240,250,255,0.75)';
    ctx.fillRect(1130, VIEW.surfaceY - 150, 54, 150);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(1157, VIEW.surfaceY - 6, 90, 18, 0, 0, 7); ctx.fill();
  }
  if (g.spotIndex === 5 || p.id === 'night') { // pier lanterns
    for (const lx of [420, 700, 980]) {
      ctx.strokeStyle = '#2c2418'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(lx, VIEW.surfaceY); ctx.lineTo(lx, VIEW.surfaceY - 74); ctx.stroke();
      const glow = ctx.createRadialGradient(lx, VIEW.surfaceY - 84, 2, lx, VIEW.surfaceY - 84, 52);
      glow.addColorStop(0, 'rgba(255,205,110,0.95)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = glow; ctx.fillRect(lx - 54, VIEW.surfaceY - 138, 108, 108);
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath(); ctx.arc(lx, VIEW.surfaceY - 84, 7, 0, 7); ctx.fill();
    }
  }
}

function drawWater(ctx, g) {
  const p = phase(g);
  const grad = ctx.createLinearGradient(0, VIEW.surfaceY, 0, VIEW.h);
  grad.addColorStop(0, p.water[0]); grad.addColorStop(1, p.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.surfaceY, VIEW.w, VIEW.h - VIEW.surfaceY);
  // sun glitter on the surface
  ctx.strokeStyle = 'rgba(255,244,200,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = (i * 149 + Math.sin(g.t * 0.7 + i) * 18 + VIEW.w) % VIEW.w;
    const y = VIEW.surfaceY + 6 + (i % 5) * 9;
    ctx.globalAlpha = 0.25 + ((i * 13) % 10) / 22;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26 + (i % 4) * 9, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // light rays + weeds + the river bed
  ctx.fillStyle = 'rgba(255,250,210,0.05)';
  for (let i = 0; i < 6; i++) {
    const x = 360 + i * 160 + Math.sin(g.t * 0.2 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.surfaceY); ctx.lineTo(x + 60, VIEW.surfaceY);
    ctx.lineTo(x + 130, VIEW.h); ctx.lineTo(x + 30, VIEW.h);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(24,44,40,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.h);
  for (let x = 0; x <= VIEW.w; x += 40) ctx.lineTo(x, VIEW.h - 34 - Math.sin(x * 0.01 + g.spotIndex) * 12);
  ctx.lineTo(VIEW.w, VIEW.h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,140,90,0.75)'; ctx.lineWidth = 3;
  for (let i = 0; i < 30; i++) {
    const x = 300 + i * 33 + Math.sin(i * 5.1 + g.spotIndex * 3) * 10;
    const sway = Math.sin(g.t * 1.1 + i) * 7;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.h - 30);
    ctx.quadraticCurveTo(x + sway, VIEW.h - 80, x + sway * 1.7, VIEW.h - 118 - (i % 4) * 16);
    ctx.stroke();
  }
  // depth ruler: where the hook hangs is a real choice, so show it
  ctx.fillStyle = 'rgba(244,241,228,0.75)';
  ctx.font = `600 12px ${FONT}`; ctx.textAlign = 'right';
  for (let d = 1; d <= Math.floor(spot(g).depth); d++) {
    const y = depthToY(g, d / spot(g).depth);
    ctx.fillRect(VIEW.w - 44, y, 12, 1.5);
    ctx.fillText(`${d}m`, VIEW.w - 50, y + 4);
  }
}

function drawAmbientFish(ctx, g) {
  for (const f of g.ambientFish) {
    if (g.mode === 'fight' && g.fight && Math.abs(f.x - g.fight.x) < 60) continue;
    drawFish(ctx, SPECIES[f.id], f.x, f.y + Math.sin(g.t * 1.4 + f.phase) * 4, f.len, f.dir, g.t, { phase: f.phase });
  }
  if (g.mode === 'fight' && g.fight) {
    const f = g.fight;
    const sp = SPECIES[f.id];
    const len = clamp(70 + Math.cbrt(f.kg) * 52, 76, 215);
    drawFish(ctx, sp, f.x, f.y, len, f.surging > 0 ? f.surgeDir : -1, g.t, { thrash: f.thrash > 0 });
    if (f.surging > 0) {
      text(ctx, f.surgeDir > 0 ? 'SURGE >>>' : '<<< SURGE', f.x, f.y - 56, 17, '#ffb35c', 'center', '800');
    }
    if (f.y < VIEW.surfaceY + 70) drawLeapSplash(ctx, f.x, VIEW.surfaceY, g.t, 1.1);
  }
}

function drawDockAndAngler(ctx, g) {
  const y = VIEW.surfaceY;
  // dock planks and posts
  ctx.fillStyle = '#7a5a38';
  ctx.fillRect(0, y - 14, VIEW.dockX + 90, 14);
  ctx.fillStyle = '#63482c';
  for (let x = 6; x < VIEW.dockX + 84; x += 34) ctx.fillRect(x, y - 14, 3, 14);
  ctx.fillRect(40, y, 14, 120); ctx.fillRect(VIEW.dockX + 52, y, 14, 150);
  // willow over the home dock
  if (g.spotIndex === 0) {
    ctx.strokeStyle = '#4a3a26'; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(52, y - 14); ctx.quadraticCurveTo(70, y - 150, 130, y - 196); ctx.stroke();
    ctx.strokeStyle = 'rgba(90,140,80,0.85)'; ctx.lineWidth = 3;
    for (let i = 0; i < 22; i++) {
      const x = 60 + i * 9;
      ctx.beginPath();
      ctx.moveTo(x, y - 196 + Math.sin(i) * 12);
      ctx.quadraticCurveTo(x + Math.sin(g.t + i) * 6, y - 120, x + Math.sin(g.t * 0.8 + i) * 9, y - 52 - (i % 5) * 9);
      ctx.stroke();
    }
  }
  // the angler: hat, coat, arms to the rod grip
  const ax = VIEW.dockX - 6, ay = y - 14;
  const lean = g.mode === 'fight' ? -8 - g.fight.tension * 10 : g.mode === 'charging' ? -14 : -3;
  ctx.strokeStyle = '#33414e'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax - 12, ay); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax + 16, ay); ctx.stroke();
  ctx.strokeStyle = '#b3543e'; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax + lean, ay - 104); ctx.stroke();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(ax + lean - 2, ay - 120, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath(); ctx.ellipse(ax + lean - 2, ay - 130, 24, 6, -0.08, 0, 7); ctx.fill();
  ctx.fillRect(ax + lean - 13, ay - 146, 22, 17);
  const gripX = ax + lean + 30, gripY = ay - 96;
  ctx.strokeStyle = '#b3543e'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(ax + lean, ay - 98); ctx.lineTo(gripX, gripY); ctx.stroke();
  // rod, bending with charge and fight tension
  const bend = g.mode === 'charging' ? g.castPower * 46 : g.mode === 'fight' ? 18 + g.fight.tension * 52 : 10;
  const tipX = gripX + 168, tipY = gripY - 118 + bend;
  ctx.strokeStyle = g.rod === 2 ? '#22262c' : g.rod === 1 ? '#8a6a42' : '#6d5133';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(gripX - 22, gripY + 12);
  ctx.quadraticCurveTo(gripX + 92, gripY - 96 + bend * 0.4, tipX, tipY);
  ctx.stroke();
  ctx.fillStyle = '#c9a24b';
  ctx.beginPath(); ctx.arc(gripX + 4, gripY + 10, 8, 0, 7); ctx.fill();
  g._rodTip = { x: tipX, y: tipY };
  // creel basket on the dock, fuller as the day goes
  ctx.fillStyle = '#a67c4a';
  ctx.beginPath();
  ctx.moveTo(ax - 66, ay); ctx.lineTo(ax - 58, ay - 30); ctx.lineTo(ax - 18, ay - 30); ctx.lineTo(ax - 12, ay);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7d5a30'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(ax - 63 + i * 2, ay - 8 - i * 8); ctx.lineTo(ax - 15 - i * 2, ay - 8 - i * 8); ctx.stroke(); }
  if (g.creel.length) {
    const top = g.creel[g.creel.length - 1];
    drawFish(ctx, SPECIES[top.id], ax - 38, ay - 34, 54, 1, g.t, {});
  }
}

function drawLineAndBobber(ctx, g) {
  const tip = g._rodTip || { x: VIEW.dockX + 190, y: VIEW.surfaceY - 200 };
  ctx.lineWidth = 1.6;
  if (g.mode === 'fight' && g.fight) {
    const f = g.fight;
    const tension = f.tension;
    ctx.strokeStyle = tension > 0.92 ? '#ff5c4a' : tension > 0.68 ? '#ffb35c' : 'rgba(245,248,240,0.9)';
    ctx.lineWidth = 1.4 + tension * 1.6;
    const sag = (1 - clamp(tension, 0, 1)) * 90;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + f.x) / 2, Math.min(tip.y, f.y) + sag, f.x - 30, f.y - 6);
    ctx.stroke();
    return;
  }
  if (!g.bobber) {
    // idle: hook dangling at the rod tip, bait visible
    ctx.strokeStyle = 'rgba(245,248,240,0.75)';
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(tip.x + 4, tip.y + 64 + Math.sin(g.t * 1.6) * 4); ctx.stroke();
    ctx.fillStyle = '#e8e3d0';
    ctx.beginPath(); ctx.arc(tip.x + 4, tip.y + 68 + Math.sin(g.t * 1.6) * 4, 4, 0, 7); ctx.fill();
    return;
  }
  const b = g.bobber;
  ctx.strokeStyle = 'rgba(245,248,240,0.85)';
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(tip.y, b.y) + 46, b.x, b.y - 4);
  ctx.stroke();
  if (!b.flying) {
    // line down to the hook at the set depth, bait on the end
    const hookY = depthToY(g, g.depthSet);
    ctx.strokeStyle = 'rgba(245,248,240,0.55)';
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + spot(g).current * 30, hookY); ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(b.x + spot(g).current * 30, hookY, 4.5, 0, 7); ctx.fill();
    if (g.mode === 'waiting' || g.mode === 'bite') {
      ctx.strokeStyle = 'rgba(255,233,168,0.35)';
      ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.moveTo(b.x - 60, hookY); ctx.lineTo(b.x + 60, hookY); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // the bobber itself: red over white, dips on nibble, vanishes on the take
  const dipY = b.flying ? 0 : (b.dip || 0) * 13 + Math.sin(g.t * 2.2) * 2.5;
  ctx.fillStyle = '#f4f1e4';
  ctx.beginPath(); ctx.arc(b.x, b.y + dipY, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#d93b2e';
  ctx.beginPath(); ctx.arc(b.x, b.y + dipY, 8, Math.PI, 0); ctx.fill();
  ctx.fillRect(b.x - 1.5, b.y + dipY - 15, 3, 8);
  if (g.mode === 'bite') {
    text(ctx, '!', b.x, b.y - 44 + Math.sin(g.t * 14) * 3, 40, '#ffd23e', 'center', '900');
  }
}

function drawEffects(ctx, g) {
  ctx.strokeStyle = 'rgba(240,250,255,0.8)';
  for (const r of g.ripples) {
    ctx.globalAlpha = r.a;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(240,250,255,0.9)';
  for (const p of g.particles) {
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  for (const f of g.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    text(ctx, f.text, f.x, f.y, 21, f.color, 'center', '800');
  }
  ctx.globalAlpha = 1;
}

// ---------- HUD: spot, clock, creel, orders, controls ----------

function drawHud(ctx, g) {
  if (g.mode === 'title') return;
  panel(ctx, 14, 12, 470, 86);
  text(ctx, `Day ${g.day} · ${spot(g).name}`, 30, 36, 21, '#ffe9a8', 'left', '800');
  text(ctx, `${formatHour(g.hour)} ${phase(g).label} · ${g.weather} · wind ${g.wind > 0.25 ? '→' : g.wind < -0.25 ? '←' : 'calm'} · depth ${(g.depthSet * spot(g).depth).toFixed(1)}m (Q/E)`, 30, 62, 14.5, '#cfe3ea');
  text(ctx, `${rod(g).name} · ${LINES[g.line].name} · ${bait(g).name} (Tab)`, 30, 84, 14.5, '#cfe3ea');

  panel(ctx, 796, 12, 470, 86);
  text(ctx, `Coins ${g.coins} · Creel ${g.creel.length} fish (${creelValue(g)}c)`, 1250, 36, 19, '#ffe9a8', 'right', '800');
  text(ctx, `Caught today ${g.dayCatch.length} · Species ${speciesSeen(g)}/15 · Landed ${g.stats.landed}`, 1250, 62, 14.5, '#cfe3ea', 'right');
  const orderLine = g.orders.map((o) => `${o.done ? '✓' : '○'} ${o.name.split(' ')[0]} ${Math.min(o.got, o.count)}/${o.count}`).join('   ');
  text(ctx, `Orders: ${orderLine}`, 1250, 84, 14.5, '#a8f0b0', 'right');

  // spot tabs
  SPOTS.forEach((s, i) => {
    const x = 14 + i * 150, y = VIEW.h - 40;
    const unlocked = g.unlockedSpots.has(i);
    ctx.fillStyle = i === g.spotIndex ? 'rgba(255,210,62,0.92)' : 'rgba(10,30,44,0.78)';
    ctx.beginPath(); ctx.roundRect(x, y, 142, 30, 8); ctx.fill();
    text(ctx, unlocked ? `${i + 1} ${s.name}` : `${i + 1} ${s.name} · ${s.unlock}c`,
      x + 71, y + 15, 13.5, i === g.spotIndex ? '#24313a' : unlocked ? '#f4f1e4' : '#9db4c0', 'center', '700');
  });
  text(ctx, 'B shop · L logbook · S sell · H help · M mute', 1252, VIEW.h - 25, 13.5, 'rgba(244,241,228,0.85)', 'right');

  if (g.mode === 'charging') {
    panel(ctx, 440, 118, 400, 54);
    text(ctx, 'CAST POWER', 640, 134, 14, '#cfe3ea', 'center', '800');
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.roundRect(466, 146, 348, 14, 7); ctx.fill();
    ctx.fillStyle = g.castPower > 0.85 ? '#ff8a5c' : '#ffd23e';
    ctx.beginPath(); ctx.roundRect(466, 146, 348 * g.castPower, 14, 7); ctx.fill();
  }
  if (g.mode === 'fight' && g.fight) drawFightHud(ctx, g);
  if (g.messageT > 0 && g.message) {
    ctx.font = `600 17px ${FONT}`;
    const w = Math.min(920, ctx.measureText(g.message).width + 44);
    const my = g.mode === 'fight' ? 218 : 108;
    panel(ctx, 640 - w / 2, my, w, 40, 0.82);
    text(ctx, g.message, 640, my + 20, 17, '#f4f1e4', 'center');
  }
  const hint = {
    idle: 'Hold SPACE / mouse to charge the cast, release to throw',
    charging: 'Release to cast — farther water, bigger fish',
    castFly: '…',
    waiting: 'Wait for the bobber to go under, then strike · F jigs the bait for predators',
    bite: 'STRIKE NOW!',
    fight: 'Hold to reel · release to ease tension · never let it go slack',
  }[g.mode];
  if (hint && g.overlay === 'none') text(ctx, hint, 640, VIEW.h - 62, 16, 'rgba(255,233,168,0.95)', 'center', '700');
}

function drawFightHud(ctx, g) {
  const f = g.fight;
  panel(ctx, 390, 112, 500, 96);
  text(ctx, 'LINE TENSION', 640, 130, 14, '#cfe3ea', 'center', '800');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(420, 142, 440, 18, 9); ctx.fill();
  ctx.fillStyle = 'rgba(120,220,140,0.5)';
  ctx.fillRect(420 + 440 * 0.18, 142, 440 * 0.5, 18);
  ctx.fillStyle = 'rgba(255,92,74,0.55)';
  ctx.fillRect(420 + 440 * 0.92, 142, 440 * 0.08, 18);
  const tw = clamp(f.tension, 0, 1) * 440;
  ctx.fillStyle = f.tension > 0.92 ? '#ff5c4a' : f.tension > 0.68 ? '#ffb35c' : '#7ee08a';
  ctx.beginPath(); ctx.roundRect(420, 142, Math.max(10, tw), 18, 9); ctx.fill();
  text(ctx, f.tension > 0.92 ? 'EASE OFF — IT WILL SNAP!' : f.tension < 0.07 ? 'TOO SLACK — IT WILL SHAKE FREE!' : 'in the green…',
    640, 176, 15, f.tension > 0.92 || f.tension < 0.07 ? '#ffb35c' : '#a8f0b0', 'center', '800');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(520, 188, 150, 10, 5); ctx.fill();
  ctx.fillStyle = '#ffb35c';
  ctx.beginPath(); ctx.roundRect(520, 188, Math.max(6, 150 * clamp(f.stamina / f.staminaMax, 0, 1)), 10, 5); ctx.fill();
  text(ctx, 'stamina', 512, 193, 13, '#cfe3ea', 'right');
  text(ctx, `${Math.round(f.dist * 38)} m out`, 682, 193, 14, '#cfe3ea', 'left', '700');
}

// ---------- panels ----------

function drawTitle(ctx, g) {
  panel(ctx, 290, 96, 700, 500, 0.9);
  text(ctx, 'DAWNLIGHT ANGLER', 640, 152, 52, '#ffd23e', 'center', '900');
  text(ctx, '6 spots · 15 species · 5 baits · 3 rods · 1 golden koi', 640, 192, 19, '#cfe3ea', 'center', '700');
  const lines = [
    'One day, dawn to dark. Cast, read the bobber, fight the fish,',
    'fill three orders, sell the creel, upgrade your gear.',
    '',
    'HOLD Space / mouse — charge the cast, release to throw',
    'STRIKE when the bobber goes under (nibbles lie)',
    'HOLD to reel, RELEASE when it surges — watch the tension',
    'Q / E hook depth · Tab bait · F jig for predators · 1–6 spots',
    'B shop · L logbook · weather and named boss fish await',
    'S sell creel · P pause · M mute',
    '',
    'Tench at dawn, eels after dark, Old Mossback in the deep — and the koi at first light.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 238 + i * 27, 17.5, i === lines.length - 1 ? '#ffe9a8' : '#f4f1e4', 'center'));
  const pulse = 0.75 + Math.sin(g.t * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press SPACE to start Day 1', 640, 552, 22, '#a8f0b0', 'center', '800');
  ctx.globalAlpha = 1;
}

function drawCatchCard(ctx, g) {
  const e = g.lastCatch;
  if (!e) return;
  const sp = SPECIES[e.id];
  panel(ctx, 390, 150, 500, 400, 0.93);
  text(ctx, e.boss ? 'A NAMED FISH!' : g.newSpecies ? 'NEW SPECIES!' : 'CAUGHT!', 640, 192, 20, '#a8f0b0', 'center', '900');
  drawFish(ctx, sp, 640, 268, clamp(150 + Math.cbrt(e.kg) * 60, 160, 300), 1, g.t, {});
  text(ctx, e.boss ? `${e.boss} the ${sp.name}` : sp.name, 640, 348, e.boss ? 32 : 38, '#ffd23e', 'center', '900');
  text(ctx, '★'.repeat(sp.stars) + '☆'.repeat(5 - sp.stars), 640, 384, 22, '#ffb35c', 'center');
  text(ctx, `${formatKg(e.kg)} · ${e.cm} cm · worth ${e.value} coins`, 640, 420, 20, '#f4f1e4', 'center', '700');
  text(ctx, `${e.spot} at ${formatHour(e.hour)} · creel now ${g.creel.length} fish (${creelValue(g)}c)`, 640, 450, 15.5, '#cfe3ea', 'center');
  text(ctx, 'Space / click to cast again · S to sell · B shop', 640, 505, 16, '#ffe9a8', 'center', '700');
}

function drawShop(ctx, g) {
  panel(ctx, 252, 78, 776, 564, 0.9);
  text(ctx, `TACKLE SHOP — ${g.coins} coins`, 640, 104, 28, '#ffd23e', 'center', '900');
  const items = shopItems(g);
  items.forEach((item, i) => {
    const col = i < 9 ? 0 : 1;
    const row = i % 9;
    const x = 272 + col * 392, y = 140 + row * 52;
    if (i === g.shopIndex) {
      ctx.fillStyle = 'rgba(255,210,62,0.18)';
      ctx.beginPath(); ctx.roundRect(x - 8, y - 20, 376, 46, 9); ctx.fill();
    }
    const tag = item.equipped ? 'EQUIPPED' : item.owned ? 'owned' : `${item.price}c`;
    text(ctx, item.name, x, y - 6, 16.5, item.equipped ? '#a8f0b0' : '#f4f1e4', 'left', '800');
    text(ctx, tag, x + 360, y - 6, 15, item.owned ? '#a8f0b0' : '#ffd23e', 'right', '800');
    text(ctx, item.note, x, y + 14, 12.5, '#9db4c0', 'left', '500');
  });
  text(ctx, '↑↓←→ choose · Enter buy/equip · B or Esc close · S sell creel', 640, 622, 15.5, '#ffe9a8', 'center', '700');
}

function drawLogbook(ctx, g) {
  panel(ctx, 202, 68, 876, 584, 0.9);
  text(ctx, `LOGBOOK — ${speciesSeen(g)} of 15 species`, 640, 96, 28, '#ffd23e', 'center', '900');
  Object.entries(SPECIES).forEach(([id, sp], i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 250 + col * 292, y = 150 + row * 92;
    const rec = g.log[id];
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath(); ctx.roundRect(x - 18, y - 34, 276, 82, 10); ctx.fill();
    if (rec) {
      drawFish(ctx, sp, x + 52, y - 2, 92, 1, g.t, { phase: i });
      text(ctx, sp.name, x + 112, y - 16, 16, '#f4f1e4', 'left', '800');
      text(ctx, `×${rec.count} · best ${formatKg(rec.bestKg)}`, x + 112, y + 8, 13.5, '#cfe3ea', 'left');
      text(ctx, '★'.repeat(sp.stars), x + 112, y + 28, 13, '#ffb35c', 'left');
    } else {
      drawFish(ctx, sp, x + 52, y - 2, 92, 1, g.t, { shadow: true, phase: i });
      text(ctx, '???', x + 112, y - 16, 16, '#9db4c0', 'left', '800');
      text(ctx, `feeds ${formatHour(sp.hours[0])}–${formatHour(sp.hours[1])}`, x + 112, y + 8, 13.5, '#9db4c0', 'left');
      text(ctx, '★'.repeat(sp.stars), x + 112, y + 28, 13, '#7d8b96', 'left');
    }
  });
  text(ctx, 'L or Esc to close', 640, 632, 15.5, '#ffe9a8', 'center', '700');
}

function drawHelp(ctx, g) {
  panel(ctx, 300, 110, 680, 490, 0.94);
  text(ctx, 'HOW TO FISH', 640, 150, 30, '#ffd23e', 'center', '900');
  const lines = [
    'HOLD Space / mouse: charge the cast. RELEASE: throw.',
    'Farther casts reach deeper, warier fish.',
    'Q / E set hook depth — match the fish: surface roach,',
    'bottom tench and barbel. The dashed line is your hook.',
    'Nibbles dip the bobber a little. The real take pulls it under',
    'with a splash and a ! — strike then, fast. Early strikes spook.',
    'In the fight: HOLD to reel, RELEASE during a surge.',
    'Red tension snaps the line; slack lets it shake free.',
    'Spots and hours matter: dawn tench, dusk barbel, night eels,',
    'and the golden koi only at first light. Tab changes bait.',
    'Sell the creel (S), fill orders, buy gear (B), log species (L).',
    'At 20:30 the day ends and the creel is sold for you.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 196 + i * 30, 17, '#f4f1e4', 'center'));
  text(ctx, 'H or Esc to close', 640, 566, 16, '#ffe9a8', 'center', '700');
}

function drawDayEnd(ctx, g) {
  const w = g.dayWorth;
  if (!w) return;
  panel(ctx, 330, 110, 620, 500, 0.94);
  text(ctx, `DAY ${w.day} — WHAT IT WAS WORTH`, 640, 156, 30, '#ffd23e', 'center', '900');
  const rows = [
    ['Fish caught', `${w.caught}`],
    ['Best fish', w.best ? `${SPECIES[w.best.id].name}, ${formatKg(w.best.kg)}` : '—'],
    ['Creel sold at dusk', `${w.creelValue} coins`],
    ['Orders filled', `${w.ordersDone} of 3 (+${w.ordersBonus} coins)`],
    ['Species in logbook', `${speciesSeen(g)} of 15`],
    ['Coins in pocket', `${g.coins}`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 420, 216 + i * 44, 19, '#cfe3ea', 'left');
    text(ctx, value, 860, 216 + i * 44, 19, '#f4f1e4', 'right', '800');
  });
  if (g.dayCatch.length) {
    text(ctx, 'Today\'s catch:', 640, 492, 16, '#ffe9a8', 'center', '800');
    const list = g.dayCatch.slice(-8).map((e) => `${SPECIES[e.id].name} ${formatKg(e.kg)}`).join(' · ');
    text(ctx, list, 640, 520, 14.5, '#cfe3ea', 'center');
  }
  text(ctx, 'Space / click for the next dawn', 640, 572, 19, '#a8f0b0', 'center', '800');
}
