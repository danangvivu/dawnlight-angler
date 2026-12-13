// Synthesized sound: water, birdsong, the cast, the bite, the reel and
// the catch. No audio files, everything is WebAudio oscillators + noise.

let ctx = null;
let muted = false;
let ambientTimer = 0;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}

export function toggleMute() { muted = !muted; return muted; }
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain = 0.1, freq = 900, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  castCharge() { noiseBurst(0.18, 0.04, 1600); },
  castRelease() { noiseBurst(0.35, 0.07, 2400); tone(700, 0.3, 'sine', 0.03, 1400); },
  plop() { tone(420, 0.16, 'sine', 0.14, 110); noiseBurst(0.12, 0.08, 700); },
  nibble() { tone(880, 0.07, 'triangle', 0.05); },
  bite() { tone(1320, 0.12, 'square', 0.06); tone(1760, 0.18, 'square', 0.06, null, 0.09); noiseBurst(0.2, 0.1, 900); },
  hook() { tone(300, 0.15, 'triangle', 0.14, 700); noiseBurst(0.25, 0.12, 800); },
  reelClick() { noiseBurst(0.03, 0.05, 3200); },
  surge() { tone(180, 0.35, 'sawtooth', 0.05, 90); noiseBurst(0.3, 0.09, 600); },
  snap() { tone(1400, 0.08, 'square', 0.1, 300); noiseBurst(0.15, 0.1, 2000); },
  escape() { tone(500, 0.4, 'sine', 0.08, 160); noiseBurst(0.3, 0.07, 700); },
  splashBig() { noiseBurst(0.45, 0.16, 650); tone(240, 0.3, 'sine', 0.1, 80); },
  catchJingle(stars) {
    const base = 523 + stars * 60;
    [0, 4, 7, 12].forEach((semi, i) => tone(base * Math.pow(2, semi / 12), 0.28, 'triangle', 0.11, null, i * 0.09));
  },
  coin() { tone(1568, 0.09, 'square', 0.05); tone(2093, 0.22, 'square', 0.05, null, 0.07); },
  buy() { sfx.coin(); tone(1047, 0.2, 'triangle', 0.08, null, 0.05); },
  denied() { tone(220, 0.16, 'square', 0.06); tone(185, 0.2, 'square', 0.06, null, 0.12); },
  orderDone() { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, null, i * 0.1)); },
};

// Gentle birdsong by day, crickets at night, called from the main loop.
export function ambientTick(dt, phaseId, rng) {
  if (!ctx || muted) return;
  ambientTimer -= dt;
  if (ambientTimer > 0) return;
  ambientTimer = 1.6 + rng() * 3.4;
  if (phaseId === 'night' || phaseId === 'dusk') {
    for (let i = 0; i < 4; i++) tone(4200 + rng() * 600, 0.05, 'sine', 0.015, null, i * 0.09);
  } else {
    const f = 2100 + rng() * 1400;
    tone(f, 0.12, 'sine', 0.028, f * 1.25);
    tone(f * 1.1, 0.1, 'sine', 0.022, f * 0.9, 0.16);
  }
  if (rng() < 0.4) noiseBurst(0.5, 0.018, 500);
}
