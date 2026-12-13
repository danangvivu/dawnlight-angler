// Fish drawn from their species table: slim, deep, round, pike, catfish
// and eel silhouettes, each with its own colours, stripes and spots, so
// the fish on the line looks like the fish on the catch card.

const BODY_DEPTH = { slim: 0.30, deep: 0.46, round: 0.58, pike: 0.26, cat: 0.34, eel: 0.16 };

export function drawFish(ctx, sp, x, y, len, dir, t, opts = {}) {
  const depth = len * (BODY_DEPTH[sp.shape] || 0.34);
  const wiggle = Math.sin(t * (opts.thrash ? 16 : 6) + (opts.phase || 0)) * (opts.thrash ? 0.16 : 0.07);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(wiggle * 0.35);
  if (opts.shadow) ctx.globalAlpha = 0.35;

  const body = opts.shadow ? '#0a2e42' : sp.body;
  const belly = opts.shadow ? '#0a2e42' : sp.belly;
  const fin = opts.shadow ? '#0a2e42' : sp.fin;

  // tail
  ctx.fillStyle = fin;
  ctx.beginPath();
  const tailX = -len * 0.5;
  const tailSwing = Math.sin(t * (opts.thrash ? 16 : 6) + (opts.phase || 0)) * depth * 0.35;
  ctx.moveTo(tailX + len * 0.06, 0);
  ctx.lineTo(tailX - len * 0.16, -depth * 0.62 + tailSwing);
  ctx.lineTo(tailX - len * 0.10, tailSwing * 0.4);
  ctx.lineTo(tailX - len * 0.16, depth * 0.62 + tailSwing);
  ctx.closePath(); ctx.fill();

  // body
  const grad = ctx.createLinearGradient(0, -depth / 2, 0, depth / 2);
  grad.addColorStop(0, body); grad.addColorStop(0.62, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  const nose = sp.shape === 'pike' ? len * 0.58 : len * 0.5;
  ctx.moveTo(nose, 0);
  ctx.quadraticCurveTo(len * 0.18, -depth * 0.62, -len * 0.28, -depth * 0.34);
  ctx.quadraticCurveTo(-len * 0.5, -depth * 0.12, tailX + len * 0.04, 0);
  ctx.quadraticCurveTo(-len * 0.5, depth * 0.12, -len * 0.28, depth * 0.34);
  ctx.quadraticCurveTo(len * 0.18, depth * 0.62, nose, 0);
  ctx.fill();

  if (!opts.shadow) {
    // markings: perch bars, trout spots, pike flecks, plain for the rest
    ctx.save();
    ctx.clip();
    ctx.fillStyle = sp.stripe;
    if (sp.mark === 'rainbow') {
      ctx.globalAlpha = 0.75;
      const bands = ['#e07b9b', '#f2b33d', '#7ec8a8', '#5d8fc9'];
      bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-len * 0.45, -depth * 0.3 + i * depth * 0.17, len * 0.9, depth * 0.1); });
      ctx.fillStyle = sp.stripe;
    } else if (sp.mark === 'band') {
      ctx.globalAlpha = 0.8;
      ctx.fillRect(-len * 0.45, -depth * 0.1, len * 0.9, depth * 0.16);
    } else if (sp.mark === 'scales' || sp.mark === 'plates') {
      ctx.globalAlpha = sp.mark === 'plates' ? 0.85 : 0.4;
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(len * (0.3 - i * 0.14) + (r % 2) * len * 0.06, -depth * 0.28 + r * depth * 0.28, len * (sp.mark === 'plates' ? 0.045 : 0.05), 0.2, 2.9);
        ctx.strokeStyle = sp.stripe; ctx.lineWidth = Math.max(1.2, len * 0.014); ctx.stroke();
      }
    } else if (sp.mark === 'bars' || sp.name === 'Perch' || sp.name === 'Sunfish') {
      ctx.globalAlpha = 0.55;
      for (let i = 0; i < 5; i++) {
        const bx = len * (0.28 - i * 0.15);
        ctx.beginPath();
        ctx.moveTo(bx, -depth * 0.6); ctx.lineTo(bx - len * 0.05, depth * 0.6);
        ctx.lineTo(bx - len * 0.1, depth * 0.6); ctx.lineTo(bx - len * 0.04, -depth * 0.6);
        ctx.fill();
      }
    } else if (sp.mark === 'spots' || sp.name === 'Brown Trout' || sp.name === 'Pike' || sp.name === 'Grayling') {
      ctx.globalAlpha = 0.7;
      for (let i = 0; i < 26; i++) {
        const sx = Math.sin(i * 37.7) * len * 0.38;
        const sy = Math.cos(i * 53.3) * depth * 0.34;
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(1.4, len * 0.016), 0, 7); ctx.fill();
      }
    } else if (sp.name === 'Golden Koi') {
      ctx.globalAlpha = 0.85; ctx.fillStyle = '#fff7d6';
      for (let i = 0; i < 14; i++) {
        const sx = Math.sin(i * 41.3) * len * 0.4;
        const sy = Math.cos(i * 29.9) * depth * 0.3;
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(1.6, len * 0.02), 0, 7); ctx.fill();
      }
    }
    ctx.restore();

    // dorsal + pectoral fins
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(len * 0.12, -depth * 0.42);
    ctx.quadraticCurveTo(-len * 0.08, -depth * (sp.shape === 'round' ? 0.95 : 0.78), -len * 0.3, -depth * 0.3);
    ctx.quadraticCurveTo(-len * 0.08, -depth * 0.42, len * 0.12, -depth * 0.42);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(len * 0.22, depth * 0.18);
    ctx.quadraticCurveTo(len * 0.05, depth * 0.62, -len * 0.02, depth * 0.3);
    ctx.quadraticCurveTo(len * 0.12, depth * 0.22, len * 0.22, depth * 0.18);
    ctx.fill();

    // gill curve + eye + mouth
    ctx.strokeStyle = 'rgba(20,40,40,0.35)';
    ctx.lineWidth = Math.max(1, len * 0.012);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, depth * 0.42, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#10222b';
    ctx.beginPath(); ctx.arc(len * 0.36, -depth * 0.14, Math.max(1.6, len * 0.028), 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(len * 0.37, -depth * 0.18, Math.max(0.7, len * 0.01), 0, 7); ctx.fill();

    if (sp.shape === 'cat') {
      ctx.strokeStyle = 'rgba(30,34,44,0.8)';
      ctx.lineWidth = Math.max(1, len * 0.014);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.46, depth * 0.08 * s);
        ctx.quadraticCurveTo(len * 0.72, depth * 0.3 * s, len * 0.9, depth * 0.18 * s);
        ctx.stroke();
      }
    }
    if (sp.shape === 'eel') {
      ctx.strokeStyle = fin; ctx.lineWidth = Math.max(1.5, len * 0.03);
      ctx.beginPath();
      ctx.moveTo(len * 0.1, -depth * 0.4);
      ctx.quadraticCurveTo(-len * 0.3, -depth * 0.55, tailX, -depth * 0.1);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// A leaping fish arc for the falls and for landed catches.
export function drawLeapSplash(ctx, x, y, t, scale = 1) {
  ctx.save();
  ctx.strokeStyle = 'rgba(240,250,255,0.85)';
  for (let i = 0; i < 3; i++) {
    const r = (10 + ((t * 60 + i * 22) % 66)) * scale;
    ctx.globalAlpha = Math.max(0, 0.8 - r / (90 * scale));
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.28, 0, 0, 7); ctx.stroke();
  }
  ctx.restore();
}
