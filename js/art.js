// All the art, drawn in code: Amy, the frogs, Ethan, geese, dragonflies, the pond.
export const TAU = Math.PI * 2;

export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function ell(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU);
}

// ---------------------------------------------------------------- frogs
const FROG_COLOURS = [
  { body: '#5fbf4a', dark: '#3e8c32', belly: '#eaf6bd' },
  { body: '#94d653', dark: '#5f9f2c', belly: '#f5fbd0' },
  { body: '#2fb39b', dark: '#1c7d6b', belly: '#d2f5e9' },
  { body: '#3f8de2', dark: '#2560aa', belly: '#d3e6ff' },
  { body: '#f3c534', dark: '#c4921a', belly: '#fff4c6' },
  { body: '#f08c3e', dark: '#bd5e1d', belly: '#ffe1c6' },
  { body: '#e4574f', dark: '#a8322e', belly: '#ffd8d0' },
  { body: '#9d72d8', dark: '#6b45a6', belly: '#ecdfff' },
  { body: '#f38db5', dark: '#c75b87', belly: '#ffe5f0' },
  { body: '#a07d52', dark: '#6d5233', belly: '#eedcbb' },
  { body: '#6c923b', dark: '#46652a', belly: '#e0eab7' },
  { body: '#7fd6d0', dark: '#3f9c96', belly: '#e6fbf8' },
];
const GOLD = { body: '#f6d04d', dark: '#c4951b', belly: '#fff7d2' };
const SHAPES = {
  round: { w: 1.0, h: 0.9, s: 1.0 },
  tall: { w: 0.78, h: 1.12, s: 1.0 },
  wide: { w: 1.28, h: 0.74, s: 1.0 },
  tiny: { w: 0.95, h: 0.88, s: 0.68 },
  chunky: { w: 1.18, h: 1.02, s: 1.12 },
  pear: { w: 1.05, h: 1.0, s: 1.0 },
  bean: { w: 1.1, h: 0.82, s: 0.9 },
};

export function makeFrog(seed, opts = {}) {
  const r = rng(seed * 7919 + 13);
  const shape = opts.shape || pick(r, Object.keys(SHAPES));
  const col = opts.golden ? GOLD : opts.colour || pick(r, FROG_COLOURS);
  const extremes = r();
  let eyeSize = 0.7 + r() * 0.6;
  if (extremes < 0.15) eyeSize = 1.5 + r() * 0.35; // googly
  else if (extremes < 0.27) eyeSize = 0.5 + r() * 0.15; // beady
  const pattern = col === FROG_COLOURS[9] ? pick(r, ['warts', 'warts', 'speckle']) : pick(r, ['none', 'none', 'spots', 'stripes', 'speckle', 'patches']);
  return {
    seed,
    shape,
    sh: SHAPES[shape],
    col,
    golden: !!opts.golden,
    special: !!opts.special,
    eyeSize,
    eyeGap: 0.32 + r() * 0.2,
    pupil: pick(r, ['round', 'round', 'round', 'slit', 'tiny', 'big']),
    lid: pick(r, ['none', 'none', 'sleepy', 'lashes', 'none']),
    mouth: opts.special ? 'smug' : pick(r, ['smile', 'smug', 'o', 'grin', 'flat', 'tongue']),
    pattern,
    patternCol: pick(r, [col.dark, '#2b2b2b', '#fff3b0', '#1d3557', '#ffffff']),
    cheeks: r() < 0.5,
    acc: opts.special ? 'bowtie' : opts.golden ? 'sparkle' : pick(r, ['none', 'none', 'none', 'none', 'bow', 'flower', 'leaf', 'glasses', 'scarf', 'droplet']),
    accCol: pick(r, ['#ff6fa3', '#ffd166', '#7ad3ff', '#b388ff', '#ff8a5c', '#ffffff']),
    spotsR: Array.from({ length: 8 }, () => [r() * 2 - 1, r() * 2 - 1, 0.08 + r() * 0.12]),
    phase: r() * TAU,
    croak: (opts.special ? 0.9 : 1.6 - (SHAPES[shape].s - 0.6) * 1.1) * (0.9 + r() * 0.2),
  };
}

// cx, cy = centre of the tile. s = tile size. st = {kissed, blush, squash, look}
export function drawFrog(ctx, g, cx, cy, s, t, st = {}) {
  const u = s * 0.42 * g.sh.s;
  const bw = g.sh.w, bh = g.sh.h;
  const breathe = 1 + Math.sin(t * 2.2 + g.phase) * 0.035;
  const squash = st.squash || 0;
  ctx.save();
  // shadow
  ctx.fillStyle = 'rgba(0,30,20,0.22)';
  ell(ctx, cx, cy + u * 0.78, u * bw * 1.05, u * 0.24);
  ctx.fill();
  ctx.translate(cx, cy + u * 0.7);
  ctx.scale(1 + squash * 0.25, (1 - squash * 0.25) * breathe);
  ctx.translate(0, -u * 0.7);
  const { body, dark, belly } = g.col;
  // back legs
  ctx.fillStyle = dark;
  ell(ctx, -u * bw * 0.78, u * 0.45, u * 0.42, u * 0.3, -0.3); ctx.fill();
  ell(ctx, u * bw * 0.78, u * 0.45, u * 0.42, u * 0.3, 0.3); ctx.fill();
  // body
  const bodyPath = () => {
    ctx.beginPath();
    if (g.shape === 'pear') {
      ctx.moveTo(0, -u * bh * 0.85);
      ctx.bezierCurveTo(u * bw * 0.7, -u * bh * 0.85, u * bw * 1.05, u * 0.7, 0, u * 0.72);
      ctx.bezierCurveTo(-u * bw * 1.05, u * 0.7, -u * bw * 0.7, -u * bh * 0.85, 0, -u * bh * 0.85);
    } else {
      ctx.ellipse(0, u * 0.05, u * bw * 0.85, u * bh * 0.75, 0, 0, TAU);
    }
  };
  ctx.fillStyle = body;
  bodyPath();
  ctx.fill();
  // pattern
  ctx.save();
  bodyPath();
  ctx.clip();
  ctx.fillStyle = g.patternCol;
  ctx.strokeStyle = g.patternCol;
  if (g.pattern === 'spots' || g.pattern === 'warts' || g.pattern === 'patches') {
    for (const [px, py, pr] of g.spotsR) {
      const k = g.pattern === 'patches' ? 2.2 : g.pattern === 'warts' ? 0.7 : 1;
      ctx.globalAlpha = g.pattern === 'warts' ? 0.35 : 0.75;
      ell(ctx, px * u * bw * 0.75, py * u * bh * 0.6, pr * u * k, pr * u * k * 0.85);
      ctx.fill();
    }
  } else if (g.pattern === 'stripes') {
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = u * 0.12;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * u * 0.32, -u * 1.2);
      ctx.quadraticCurveTo(i * u * 0.32 + u * 0.15, 0, i * u * 0.32, u * 1.2);
      ctx.stroke();
    }
  } else if (g.pattern === 'speckle') {
    ctx.globalAlpha = 0.6;
    for (let i = 0; i < 8; i++) {
      const [px, py] = g.spotsR[i];
      ell(ctx, px * u * 0.9, py * u * 0.7, u * 0.05, u * 0.05); ctx.fill();
      ell(ctx, -py * u * 0.8, px * u * 0.6, u * 0.04, u * 0.04); ctx.fill();
    }
  }
  ctx.restore();
  // belly
  ctx.fillStyle = belly;
  ell(ctx, 0, u * 0.32, u * bw * 0.5, u * bh * 0.38);
  ctx.fill();
  // front feet
  ctx.fillStyle = dark;
  for (const sx of [-1, 1]) {
    ell(ctx, sx * u * bw * 0.38, u * 0.72, u * 0.2, u * 0.1); ctx.fill();
    for (let k = -1; k <= 1; k++) { ell(ctx, sx * u * bw * 0.38 + k * u * 0.1, u * 0.76, u * 0.05, u * 0.05); ctx.fill(); }
  }
  // eyes
  const er = u * 0.27 * g.eyeSize;
  const ey = -u * bh * 0.66 - er * 0.25;
  const ex = u * g.eyeGap * Math.max(1, g.eyeSize * 0.9) * bw;
  const blink = ((t + g.phase) % 4.2) < 0.13;
  const look = st.look || 0;
  for (const sx of [-1, 1]) {
    ctx.fillStyle = body;
    ell(ctx, sx * ex, ey, er * 1.18, er * 1.12); ctx.fill();
    if (blink || st.happy) {
      ctx.strokeStyle = '#1b2a1b';
      ctx.lineWidth = Math.max(1, u * 0.06);
      ctx.beginPath();
      if (st.happy) ctx.arc(sx * ex, ey + er * 0.2, er * 0.6, Math.PI * 1.1, Math.PI * 1.9);
      else { ctx.moveTo(sx * ex - er * 0.7, ey); ctx.lineTo(sx * ex + er * 0.7, ey); }
      ctx.stroke();
      continue;
    }
    ctx.fillStyle = '#fffef6';
    ell(ctx, sx * ex, ey, er, er); ctx.fill();
    ctx.fillStyle = '#16201a';
    const px = sx * ex + look * er * 0.3;
    if (g.pupil === 'slit') { ell(ctx, px, ey, er * 0.55, er * 0.22); ctx.fill(); }
    else if (g.pupil === 'tiny') { ell(ctx, px, ey + er * 0.1, er * 0.25, er * 0.25); ctx.fill(); }
    else if (g.pupil === 'big') { ell(ctx, px, ey + er * 0.08, er * 0.72, er * 0.72); ctx.fill(); }
    else { ell(ctx, px, ey + er * 0.08, er * 0.5, er * 0.5); ctx.fill(); }
    ctx.fillStyle = '#fff';
    ell(ctx, px - er * 0.22, ey - er * 0.25, er * 0.18, er * 0.18); ctx.fill();
    if (g.lid === 'sleepy') {
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(sx * ex, ey, er * 1.05, er * 1.05, 0, Math.PI, TAU);
      ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1, u * 0.04);
      ctx.beginPath(); ctx.moveTo(sx * ex - er, ey); ctx.lineTo(sx * ex + er, ey); ctx.stroke();
    } else if (g.lid === 'lashes') {
      ctx.strokeStyle = '#1b2a1b'; ctx.lineWidth = Math.max(1, u * 0.04);
      for (let k = 0; k < 3; k++) {
        const a = -Math.PI / 2 + (k - 1) * 0.5 + sx * 0.3;
        ctx.beginPath();
        ctx.moveTo(sx * ex + Math.cos(a) * er, ey + Math.sin(a) * er);
        ctx.lineTo(sx * ex + Math.cos(a) * er * 1.4, ey + Math.sin(a) * er * 1.4);
        ctx.stroke();
      }
    }
  }
  // glasses
  if (g.acc === 'glasses') {
    ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = Math.max(1, u * 0.07);
    for (const sx of [-1, 1]) { ell(ctx, sx * ex, ey, er * 1.15, er * 1.15); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-ex + er * 1.15, ey); ctx.lineTo(ex - er * 1.15, ey); ctx.stroke();
  }
  // mouth
  const my = -u * bh * 0.18;
  ctx.strokeStyle = '#1d2b1d';
  ctx.lineWidth = Math.max(1, u * 0.06);
  ctx.lineCap = 'round';
  const mw = u * bw * 0.42;
  ctx.beginPath();
  if (st.kissed && st.blush > 0.3) {
    ctx.fillStyle = '#e8577a';
    ell(ctx, 0, my, u * 0.1, u * 0.12); ctx.fill();
  } else if (g.mouth === 'o') { ell(ctx, 0, my, u * 0.1, u * 0.12); ctx.stroke(); }
  else if (g.mouth === 'flat') { ctx.moveTo(-mw * 0.7, my); ctx.lineTo(mw * 0.7, my); ctx.stroke(); }
  else if (g.mouth === 'smug') { ctx.moveTo(-mw, my); ctx.quadraticCurveTo(0, my + u * 0.12, mw, my - u * 0.1); ctx.stroke(); }
  else if (g.mouth === 'grin') {
    ctx.moveTo(-mw, my - u * 0.04); ctx.quadraticCurveTo(0, my + u * 0.3, mw, my - u * 0.04); ctx.closePath();
    ctx.fillStyle = '#3a1d22'; ctx.fill(); ctx.stroke();
  } else {
    ctx.moveTo(-mw, my - u * 0.05); ctx.quadraticCurveTo(0, my + u * 0.18, mw, my - u * 0.05); ctx.stroke();
    if (g.mouth === 'tongue') { ctx.fillStyle = '#ff7f9e'; ell(ctx, u * 0.12, my + u * 0.12, u * 0.08, u * 0.1); ctx.fill(); }
  }
  // cheeks / blush
  const blush = Math.max(g.cheeks ? 0.35 : 0, st.blush || 0);
  if (blush > 0) {
    ctx.fillStyle = `rgba(255,105,140,${0.55 * blush})`;
    for (const sx of [-1, 1]) { ell(ctx, sx * mw * 1.15, my - u * 0.04, u * 0.14, u * 0.08); ctx.fill(); }
  }
  // accessories
  drawFrogAcc(ctx, g, u, ex, ey, er, bw, bh, t);
  ctx.restore();
}

function drawFrogAcc(ctx, g, u, ex, ey, er, bw, bh, t) {
  const a = g.acc;
  if (a === 'bow') {
    ctx.fillStyle = g.accCol;
    const x = ex + er * 0.6, y = ey - er * 0.9;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - u * 0.25, y - u * 0.15); ctx.lineTo(x - u * 0.25, y + u * 0.15); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + u * 0.25, y - u * 0.15); ctx.lineTo(x + u * 0.25, y + u * 0.15); ctx.fill();
    ell(ctx, x, y, u * 0.07, u * 0.07); ctx.fill();
  } else if (a === 'flower') {
    const x = -ex - er * 0.4, y = ey - er * 1.0;
    ctx.fillStyle = g.accCol;
    for (let i = 0; i < 5; i++) { const an = (i / 5) * TAU; ell(ctx, x + Math.cos(an) * u * 0.11, y + Math.sin(an) * u * 0.11, u * 0.09, u * 0.09); ctx.fill(); }
    ctx.fillStyle = '#ffd84d'; ell(ctx, x, y, u * 0.07, u * 0.07); ctx.fill();
  } else if (a === 'leaf') {
    ctx.fillStyle = '#3f9b46';
    ctx.save(); ctx.translate(0, ey - er * 1.1); ctx.rotate(-0.4 + Math.sin(t * 1.5) * 0.1);
    ell(ctx, 0, -u * 0.12, u * 0.14, u * 0.28); ctx.fill();
    ctx.strokeStyle = '#2b6f30'; ctx.lineWidth = Math.max(1, u * 0.03);
    ctx.beginPath(); ctx.moveTo(0, u * 0.12); ctx.lineTo(0, -u * 0.38); ctx.stroke();
    ctx.restore();
  } else if (a === 'scarf') {
    ctx.fillStyle = g.accCol;
    ctx.beginPath(); ctx.ellipse(0, -u * bh * 0.02, u * bw * 0.62, u * 0.12, 0, 0, TAU); ctx.fill();
    ctx.fillRect(u * bw * 0.25, -u * bh * 0.02, u * 0.16, u * 0.42);
  } else if (a === 'droplet') {
    const y = ey - er * 1.6 - (t * 0.8 % 1) * u * 0.1;
    ctx.fillStyle = 'rgba(160,220,255,0.9)';
    ctx.beginPath(); ctx.moveTo(ex + er, y - u * 0.15); ctx.quadraticCurveTo(ex + er + u * 0.1, y, ex + er, y + u * 0.05); ctx.quadraticCurveTo(ex + er - u * 0.1, y, ex + er, y - u * 0.15); ctx.fill();
  } else if (a === 'bowtie') {
    const y = -u * bh * 0.02;
    ctx.fillStyle = '#8c1c3a';
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(-u * 0.32, y - u * 0.16); ctx.lineTo(-u * 0.32, y + u * 0.16); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(u * 0.32, y - u * 0.16); ctx.lineTo(u * 0.32, y + u * 0.16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a8264a'; ell(ctx, 0, y, u * 0.08, u * 0.09); ctx.fill();
  } else if (a === 'sparkle') {
    for (let i = 0; i < 3; i++) {
      const an = t * 1.5 + (i * TAU) / 3;
      drawSparkle(ctx, Math.cos(an) * u * 1.2, Math.sin(an) * u * 0.9 - u * 0.2, u * 0.18 * (0.6 + 0.4 * Math.sin(t * 5 + i)), '#fff6c0');
    }
  }
}

// ---------------------------------------------------------------- Amy
export const OUTFITS = {
  blush: { name: 'Blush gown', dress: '#f6a9bf', shade: '#e48aa4', trim: '#fff1f5' },
  lilac: { name: 'Lilac gown', dress: '#c6a8ef', shade: '#a888d8', trim: '#f6efff' },
  mint: { name: 'Mint gown', dress: '#9fe0c5', shade: '#79c4a6', trim: '#effff8' },
  casual: { name: 'Casual Amy', casual: true },
  night: { name: 'Night-sky gown', dress: '#2b3a73', shade: '#1e2a58', trim: '#ffe7a8', stars: true },
  gold: { name: 'Golden gown', dress: '#f3d77a', shade: '#d9b64e', trim: '#fff8dd' },
  christmas: { name: 'Christmas velvet', dress: '#b3203a', shade: '#8f1630', trim: '#ffffff' },
  rose: { name: 'Rose ballgown', dress: '#ff7aa2', shade: '#e2557f', trim: '#ffe3ec', layered: true },
};
export const TIARAS = {
  classic: { name: 'Classic tiara' },
  hearts: { name: 'Heart tiara' },
  pearls: { name: 'Pearl circlet' },
  crown: { name: 'Royal crown' },
  flowers: { name: 'Flower crown' },
};

const HAIR = '#f2d07e', HAIR_HI = '#fbe7b3', HAIR_SH = '#d6ae57', SKIN = '#fde2d2', SKIN_SH = '#f3c9b4';

// x, y = feet centre on screen; s = tile size; o = {outfit, tiara, hop(0..1), pucker, blink, wave}
export function drawAmy(ctx, x, y, s, t, o = {}) {
  const u = s / 100;
  const hop = o.hop || 0;
  const lift = Math.sin(Math.PI * hop) * s * 0.38;
  ctx.save();
  ctx.fillStyle = 'rgba(0,30,20,0.25)';
  ell(ctx, x, y, s * 0.3 * (1 - hop * 0.3), s * 0.08 * (1 - hop * 0.3)); ctx.fill();
  ctx.translate(x, y - lift);
  const sq = hop > 0 ? 1 + Math.sin(Math.PI * hop) * 0.06 : 1 + Math.sin(t * 2.4) * 0.012;
  ctx.scale(u / sq ** 0.5, u * sq);
  const out = OUTFITS[o.outfit] || OUTFITS.blush;
  const sway = Math.sin(t * 2) * 1.2;

  // long hair (behind)
  ctx.fillStyle = HAIR_SH;
  ctx.beginPath();
  ctx.moveTo(-26, -96);
  ctx.bezierCurveTo(-36, -70, -34, -48, -27 + sway, -34);
  ctx.quadraticCurveTo(0, -30, 27 + sway, -34);
  ctx.bezierCurveTo(34, -48, 36, -70, 26, -96);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = HAIR;
  ctx.beginPath();
  ctx.moveTo(-24, -98);
  ctx.bezierCurveTo(-33, -72, -31, -50, -24 + sway, -38);
  ctx.quadraticCurveTo(0, -35, 24 + sway, -38);
  ctx.bezierCurveTo(31, -50, 33, -72, 24, -98);
  ctx.closePath();
  ctx.fill();

  if (out.casual) {
    // jeans + trainers
    ctx.fillStyle = '#6f93c9';
    roundRect(ctx, -13, -30, 11, 27, 4); ctx.fill();
    roundRect(ctx, 2, -30, 11, 27, 4); ctx.fill();
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, -15, -5, 14, 6, 3); ctx.fill();
    roundRect(ctx, 1, -5, 14, 6, 3); ctx.fill();
    // white top
    ctx.fillStyle = '#fbfbf7';
    roundRect(ctx, -13, -62, 26, 34, 6); ctx.fill();
    // striped shirt (open)
    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sx * 6, -63); ctx.lineTo(sx * 17, -62); ctx.lineTo(sx * 19, -26); ctx.lineTo(sx * 8, -26); ctx.closePath();
      ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.clip();
      ctx.strokeStyle = '#ec6f83'; ctx.lineWidth = 1.6;
      for (let k = -20; k <= 22; k += 3.2) { ctx.beginPath(); ctx.moveTo(k, -70); ctx.lineTo(k + 2, -20); ctx.stroke(); }
      ctx.restore();
    }
  } else {
    // gown
    ctx.fillStyle = out.shade;
    ctx.beginPath();
    ctx.moveTo(-11, -50);
    ctx.quadraticCurveTo(-22, -26, -31, -4);
    for (let i = 0; i <= 6; i++) ctx.quadraticCurveTo(-31 + i * 10.3 - 5, 2, -31 + i * 10.3, -4);
    ctx.quadraticCurveTo(22, -26, 11, -50);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = out.dress;
    ctx.beginPath();
    ctx.moveTo(-10, -50);
    ctx.quadraticCurveTo(-19, -26, -26, -7);
    ctx.quadraticCurveTo(0, -1, 26, -7);
    ctx.quadraticCurveTo(19, -26, 10, -50);
    ctx.closePath();
    ctx.fill();
    if (out.layered) {
      ctx.fillStyle = out.trim; ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.moveTo(-14, -34); ctx.quadraticCurveTo(0, -28, 14, -34); ctx.quadraticCurveTo(0, -24, -14, -34); ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (out.stars) {
      ctx.fillStyle = '#ffe7a8';
      for (const [sx, sy] of [[-14, -16], [8, -22], [16, -10], [-4, -32], [-20, -8], [2, -10]]) drawSparkle(ctx, sx, sy, 2.4, '#ffe7a8');
    }
    // hem trim
    ctx.strokeStyle = out.trim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-28, -6); ctx.quadraticCurveTo(0, 0, 28, -6); ctx.stroke();
    // bodice
    ctx.fillStyle = out.dress;
    roundRect(ctx, -11, -64, 22, 17, 5); ctx.fill();
    ctx.fillStyle = out.trim;
    roundRect(ctx, -11, -51, 22, 3, 1.5); ctx.fill();
  }
  // arms + hands (red nails)
  const wave = o.wave ? Math.sin(t * 9) * 0.5 : 0;
  for (const sx of [-1, 1]) {
    ctx.save();
    ctx.translate(sx * 14, -60);
    ctx.rotate(sx * (0.25) + (sx === 1 ? -wave * 2 - (o.wave ? 2.2 : 0) : 0));
    ctx.fillStyle = out.casual ? '#ffffff' : SKIN;
    roundRect(ctx, -3.5, 0, 7, 18, 3.5); ctx.fill();
    if (out.casual) { ctx.strokeStyle = '#ec6f83'; ctx.lineWidth = 1.2; for (let k = 2; k < 16; k += 3) { ctx.beginPath(); ctx.moveTo(-3.5, k); ctx.lineTo(3.5, k + 1); ctx.stroke(); } }
    ctx.fillStyle = SKIN; ell(ctx, 0, 20, 4, 4); ctx.fill();
    ctx.fillStyle = '#c81d32';
    for (let k = -1; k <= 1; k++) { ell(ctx, k * 2, 23.2, 0.9, 1.2); ctx.fill(); }
    ctx.restore();
  }
  // neck + head
  ctx.fillStyle = SKIN_SH; roundRect(ctx, -4, -70, 8, 8, 3); ctx.fill();
  ctx.fillStyle = SKIN; ell(ctx, 0, -88, 21, 22); ctx.fill();
  // face
  const blink = o.blink || ((t % 3.7) < 0.12);
  for (const sx of [-1, 1]) {
    const exx = sx * 8.5, eyy = -86;
    if (blink || o.closed) {
      ctx.strokeStyle = '#5b3a2e'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(exx, eyy - 1, 4, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      continue;
    }
    ctx.fillStyle = '#ffffff'; ell(ctx, exx, eyy, 4.6, 5.3); ctx.fill();
    ctx.fillStyle = '#4f9ad8'; ell(ctx, exx, eyy + 0.6, 3.5, 3.9); ctx.fill();
    ctx.fillStyle = '#7fc0ef'; ell(ctx, exx, eyy + 2.1, 2.4, 1.6); ctx.fill();
    ctx.fillStyle = '#1e2c3a'; ell(ctx, exx, eyy + 0.6, 1.7, 1.9); ctx.fill();
    ctx.fillStyle = '#ffffff'; ell(ctx, exx - 1.3, eyy - 1.4, 1.2, 1.2); ctx.fill();
    ctx.strokeStyle = '#3a2a24'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(exx - 4.8, eyy - 2.8); ctx.quadraticCurveTo(exx, eyy - 6.6, exx + 4.8, eyy - 2.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(exx + 4.6 * sx, eyy - 3.6); ctx.lineTo(exx + 6.6 * sx, eyy - 5.6); ctx.stroke();
  }
  // brows
  ctx.strokeStyle = '#c99d5a'; ctx.lineWidth = 1.2;
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 5, -94.5); ctx.quadraticCurveTo(sx * 9, -96.5, sx * 12.5, -94.6); ctx.stroke(); }
  // nose + cheeks
  ctx.strokeStyle = SKIN_SH; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(0, -82); ctx.quadraticCurveTo(1.4, -79.5, -0.6, -78.8); ctx.stroke();
  ctx.fillStyle = 'rgba(255,128,150,0.35)';
  ell(ctx, -13, -79, 4.4, 2.6); ctx.fill(); ell(ctx, 13, -79, 4.4, 2.6); ctx.fill();
  // mouth
  if (o.pucker) {
    ctx.fillStyle = '#e8577a';
    ell(ctx, 0, -73.5, 2.6, 2.3); ctx.fill();
    ctx.fillStyle = '#ffb3c5'; ell(ctx, -0.6, -74.2, 0.9, 0.7); ctx.fill();
  } else {
    ctx.fillStyle = '#e98a95';
    ctx.beginPath(); ctx.moveTo(-4.6, -74.5); ctx.quadraticCurveTo(0, -70.6, 4.6, -74.5); ctx.quadraticCurveTo(0, -72.8, -4.6, -74.5); ctx.fill();
  }
  // fringe (side-swept) + front strands
  ctx.fillStyle = HAIR;
  ctx.beginPath();
  ctx.moveTo(-22, -84);
  ctx.bezierCurveTo(-24, -106, -6, -114, 6, -111);
  ctx.bezierCurveTo(20, -109, 25, -98, 22, -84);
  ctx.bezierCurveTo(18, -95, 12, -99, 4, -101);
  ctx.bezierCurveTo(-4, -96, -12, -95, -22, -84);
  ctx.fill();
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sx * 21, -92);
    ctx.bezierCurveTo(sx * 26, -78, sx * 24 + sway * 0.4, -62, sx * 19 + sway * 0.6, -50);
    ctx.lineTo(sx * 14 + sway * 0.6, -52);
    ctx.bezierCurveTo(sx * 17, -66, sx * 18, -80, sx * 16, -90);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = HAIR_HI; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-12, -103); ctx.quadraticCurveTo(0, -109, 12, -105); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-20, -80); ctx.quadraticCurveTo(-22, -68, -18, -56); ctx.stroke();
  ctx.strokeStyle = HAIR_SH; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(6, -106); ctx.quadraticCurveTo(14, -100, 18, -90); ctx.stroke();
  // tiara
  drawTiara(ctx, o.tiara || 'classic', t);
  ctx.restore();
}

function drawTiara(ctx, kind, t) {
  ctx.save();
  ctx.translate(0, -108);
  const shine = 0.5 + 0.5 * Math.sin(t * 3);
  if (kind === 'flowers') {
    const cols = ['#ff9fbd', '#ffffff', '#ffd36e', '#b9a2ff', '#ff9fbd'];
    for (let i = 0; i < 5; i++) {
      const x = -16 + i * 8, y = Math.abs(i - 2) * 1.8;
      ctx.fillStyle = cols[i];
      for (let p = 0; p < 5; p++) { const a = (p / 5) * TAU; ell(ctx, x + Math.cos(a) * 2.2, y + Math.sin(a) * 2.2, 2, 2); ctx.fill(); }
      ctx.fillStyle = '#f7c948'; ell(ctx, x, y, 1.4, 1.4); ctx.fill();
    }
  } else if (kind === 'pearls') {
    for (let i = 0; i < 9; i++) {
      const x = -16 + i * 4, y = Math.abs(i - 4) * 0.9 - (i === 4 ? 4 : 0);
      ctx.fillStyle = '#fffaf0'; ell(ctx, x, y, i === 4 ? 3 : 2.1, i === 4 ? 3 : 2.1); ctx.fill();
      ctx.fillStyle = 'rgba(200,180,220,0.6)'; ell(ctx, x + 0.6, y + 0.6, 0.8, 0.8); ctx.fill();
    }
  } else {
    ctx.fillStyle = '#f4c542';
    ctx.strokeStyle = '#c9961c'; ctx.lineWidth = 0.8;
    ctx.beginPath();
    if (kind === 'crown') {
      ctx.moveTo(-13, 4); ctx.lineTo(-14, -8); ctx.lineTo(-7, -2); ctx.lineTo(0, -12); ctx.lineTo(7, -2); ctx.lineTo(14, -8); ctx.lineTo(13, 4);
    } else {
      ctx.moveTo(-14, 3); ctx.quadraticCurveTo(-8, -1, -6, -4); ctx.lineTo(-3, -1); ctx.lineTo(0, -10); ctx.lineTo(3, -1); ctx.lineTo(6, -4); ctx.quadraticCurveTo(8, -1, 14, 3);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (kind === 'hearts') {
      drawHeart(ctx, 0, -6, 5.5, '#ff5c8a');
      drawHeart(ctx, -7, -1, 3, '#ff8fb0');
      drawHeart(ctx, 7, -1, 3, '#ff8fb0');
    } else {
      ctx.fillStyle = kind === 'crown' ? '#d8264b' : '#ff6f9c';
      ell(ctx, 0, kind === 'crown' ? -3 : -4, 2.2, 2.6); ctx.fill();
      ctx.fillStyle = '#7fd3ff'; ell(ctx, -6.5, 0, 1.3, 1.3); ctx.fill(); ell(ctx, 6.5, 0, 1.3, 1.3); ctx.fill();
    }
    drawSparkle(ctx, 3, -9, 2.5 * shine, '#ffffff');
  }
  ctx.restore();
}

// ---------------------------------------------------------------- Ethan (the prince)
export function drawEthan(ctx, x, y, s, t, o = {}) {
  const u = s / 100;
  const p = Object.assign({ hair: '#3a2a20', hairHi: '#6b4c36', eyes: '#4a2f1f', skin: '#f5d3bf', suit: '#1f2d4f', tie: '#8c1c3a' }, o.look || {});
  ctx.save();
  ctx.fillStyle = 'rgba(0,30,20,0.25)';
  ell(ctx, x, y, s * 0.3, s * 0.08); ctx.fill();
  ctx.translate(x, y);
  ctx.scale(u, u * (1 + Math.sin(t * 2.1) * 0.01));
  // legs + shoes
  ctx.fillStyle = p.suit;
  roundRect(ctx, -12, -42, 11, 40, 3); ctx.fill();
  roundRect(ctx, 1, -42, 11, 40, 3); ctx.fill();
  ctx.fillStyle = '#16161b';
  roundRect(ctx, -14, -5, 14, 6, 3); ctx.fill();
  roundRect(ctx, 0, -5, 14, 6, 3); ctx.fill();
  // jacket
  ctx.fillStyle = p.suit;
  roundRect(ctx, -17, -78, 34, 42, 7); ctx.fill();
  // shirt v + tie
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(-7, -78); ctx.lineTo(7, -78); ctx.lineTo(0, -58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = p.tie;
  ctx.beginPath(); ctx.moveTo(-2.5, -76); ctx.lineTo(2.5, -76); ctx.lineTo(3.5, -60); ctx.lineTo(0, -55); ctx.lineTo(-3.5, -60); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6d1530'; roundRect(ctx, -2.6, -78, 5.2, 4, 1); ctx.fill();
  // lapels
  ctx.fillStyle = '#18233f';
  ctx.beginPath(); ctx.moveTo(-7, -78); ctx.lineTo(-11, -70); ctx.lineTo(-1, -56); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(7, -78); ctx.lineTo(11, -70); ctx.lineTo(1, -56); ctx.closePath(); ctx.fill();
  // pocket square + buttons
  ctx.fillStyle = '#f6a9bf';
  ctx.beginPath(); ctx.moveTo(8, -66); ctx.lineTo(14, -66); ctx.lineTo(12, -70); ctx.lineTo(10, -68); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9a74e'; ell(ctx, 0, -50, 1.3, 1.3); ctx.fill(); ell(ctx, 0, -44, 1.3, 1.3); ctx.fill();
  // arms
  const holdGift = o.offer ? 1 : 0;
  for (const sx of [-1, 1]) {
    ctx.save();
    ctx.translate(sx * 16, -75);
    ctx.rotate(sx * 0.12 - (holdGift && sx === 1 ? 0.9 : 0) + (o.wave && sx === 1 ? -2.4 + Math.sin(t * 9) * 0.4 : 0));
    ctx.fillStyle = p.suit; roundRect(ctx, -4.5, 0, 9, 32, 4); ctx.fill();
    ctx.fillStyle = '#ffffff'; roundRect(ctx, -4, 29, 8, 3, 1); ctx.fill();
    ctx.fillStyle = p.skin; ell(ctx, 0, 35, 4.5, 4.5); ctx.fill();
    ctx.restore();
  }
  // head (fuller face, like Ethan's)
  ctx.fillStyle = p.skin; roundRect(ctx, -4.5, -86, 9, 9, 3); ctx.fill();
  ell(ctx, 0, -100, 21, 21.5); ctx.fill();
  ell(ctx, 0, -91, 17.5, 11); ctx.fill();
  // ears
  ell(ctx, -20.5, -99, 3.6, 5.2); ctx.fill(); ell(ctx, 20.5, -99, 3.6, 5.2); ctx.fill();
  ctx.fillStyle = 'rgba(200,120,100,0.25)'; ell(ctx, -20.5, -99, 1.8, 3); ctx.fill(); ell(ctx, 20.5, -99, 1.8, 3); ctx.fill();
  // eyes: warm brown, a little smiley squint
  const blink = (t % 4.3) < 0.12;
  for (const sx of [-1, 1]) {
    const ex = sx * 8, ey = -99;
    if (blink) { ctx.strokeStyle = '#3b2a22'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(ex - 3.5, ey); ctx.lineTo(ex + 3.5, ey); ctx.stroke(); continue; }
    ctx.fillStyle = '#ffffff'; ell(ctx, ex, ey, 3.9, 3.7); ctx.fill();
    ctx.fillStyle = p.eyes; ell(ctx, ex, ey + 0.3, 2.8, 3); ctx.fill();
    ctx.fillStyle = '#1b1310'; ell(ctx, ex, ey + 0.3, 1.4, 1.5); ctx.fill();
    ctx.fillStyle = '#ffffff'; ell(ctx, ex - 1, ey - 1, 0.95, 0.95); ctx.fill();
    // smile crease under the eye
    ctx.strokeStyle = 'rgba(150,90,70,0.35)'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(ex - 3, ey + 4.6); ctx.quadraticCurveTo(ex, ey + 5.8, ex + 3, ey + 4.6); ctx.stroke();
    ctx.strokeStyle = '#2c1c14'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(ex - 4, ey - 2.2); ctx.quadraticCurveTo(ex, ey - 4.6, ex + 4, ey - 2.2); ctx.stroke();
  }
  // strong dark brows
  ctx.fillStyle = p.hair;
  for (const sx of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sx * 3.5, -104.6); ctx.quadraticCurveTo(sx * 8, -107.6, sx * 13.2, -105.6);
    ctx.lineTo(sx * 13, -104.2); ctx.quadraticCurveTo(sx * 8, -105.8, sx * 3.6, -103.2); ctx.closePath(); ctx.fill();
  }
  // nose
  ctx.strokeStyle = 'rgba(170,110,90,0.55)'; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(0.5, -98); ctx.quadraticCurveTo(2.6, -93, 0, -92.2); ctx.stroke();
  ctx.fillStyle = 'rgba(240,140,140,0.25)'; ell(ctx, -12.5, -92, 3.8, 2.2); ctx.fill(); ell(ctx, 12.5, -92, 3.8, 2.2); ctx.fill();
  // warm open smile
  ctx.save();
  ctx.beginPath(); ctx.moveTo(-5.6, -88.6); ctx.quadraticCurveTo(0, -82.6, 5.6, -88.6); ctx.quadraticCurveTo(0, -87.4, -5.6, -88.6); ctx.closePath();
  ctx.fillStyle = '#8a3a33'; ctx.fill();
  ctx.clip();
  ctx.fillStyle = '#fffaf2'; ctx.fillRect(-6, -88.6, 12, 2.4);
  ctx.restore();
  ctx.strokeStyle = '#a5523f'; ctx.lineWidth = 0.9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-5.6, -88.6); ctx.quadraticCurveTo(0, -82.6, 5.6, -88.6); ctx.stroke();
  // hair: dark brown textured crop, fringe pushed forward, skin-faded sides
  for (const sx of [-1, 1]) {
    const g = ctx.createLinearGradient(0, -116, 0, -96);
    g.addColorStop(0, p.hair); g.addColorStop(0.55, 'rgba(58,42,32,0.55)'); g.addColorStop(1, 'rgba(58,42,32,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(sx * 14, -116); ctx.quadraticCurveTo(sx * 22.5, -112, sx * 21.5, -97);
    ctx.lineTo(sx * 18.5, -97); ctx.quadraticCurveTo(sx * 18, -108, sx * 12, -112); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = p.hair;
  ctx.beginPath();
  ctx.moveTo(-20, -110);
  ctx.bezierCurveTo(-23, -122, -14, -131, -2, -131);
  ctx.bezierCurveTo(4, -134, 12, -131, 15, -128);
  ctx.bezierCurveTo(22, -126, 23, -116, 20.5, -109);
  // jagged fringe falling forward
  const fr = [[17, -106.5], [14, -110], [11, -105.5], [8, -109.5], [4.5, -105], [1, -109.5], [-3, -104.8], [-6.5, -109], [-10, -105.8], [-13, -110], [-16.5, -107], [-18.5, -111]];
  for (const [fx, fy] of fr) ctx.lineTo(fx, fy);
  ctx.closePath(); ctx.fill();
  // flicky tufts on top
  ctx.beginPath(); ctx.moveTo(-8, -130); ctx.quadraticCurveTo(-6, -137, 0, -138); ctx.quadraticCurveTo(-3, -134, -1, -131); ctx.fill();
  ctx.beginPath(); ctx.moveTo(5, -132); ctx.quadraticCurveTo(10, -137, 15, -135); ctx.quadraticCurveTo(11, -133, 12, -130); ctx.fill();
  // texture strands
  ctx.strokeStyle = p.hairHi; ctx.lineWidth = 0.8; ctx.lineCap = 'round'; ctx.globalAlpha = 0.7;
  for (const [x1, y1, x2, y2, x3, y3] of [[-14, -124, -8, -126, -4, -116], [-4, -128, 2, -129, 4, -114], [6, -128, 13, -126, 12, -114], [-18, -118, -14, -120, -12, -111]]) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(x2, y2, x3, y3); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ---------------------------------------------------------------- bits and bobs
export function drawHeart(ctx, x, y, r, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.7, y - r * 1.2, x, y - r * 0.45);
  ctx.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.4, y - r * 0.1, x, y + r * 0.9);
  ctx.fill();
}
export function drawSparkle(ctx, x, y, r, col) {
  if (r <= 0) return;
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r, y);
  ctx.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r);
  ctx.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r, y);
  ctx.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r);
  ctx.fill();
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawPad(ctx, cx, cy, r, rot, o = {}) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  const sink = o.sink || 0; // 0 = up, 1 = fully under
  ctx.globalAlpha = 1 - sink * 0.75;
  const rr = r * (1 - sink * 0.25);
  ctx.fillStyle = 'rgba(10,60,70,0.25)';
  ctx.beginPath(); ctx.ellipse(r * 0.06, r * 0.1, rr, rr * 0.92, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = sink > 0.3 ? '#3f7f46' : '#4f9b3e';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, rr, 0.32, TAU - 0.05); ctx.closePath(); ctx.fill();
  ctx.fillStyle = sink > 0.3 ? '#4d9152' : '#69bd4f';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, rr * 0.86, 0.36, TAU - 0.09); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,110,40,0.55)'; ctx.lineWidth = Math.max(1, r * 0.04);
  for (let i = 0; i < 7; i++) {
    const a = 0.7 + i * 0.82;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * rr * 0.8, Math.sin(a) * rr * 0.8); ctx.stroke();
  }
  if (o.flower) {
    const fc = o.flower;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      ctx.fillStyle = i % 2 ? fc : '#ffffff';
      ctx.beginPath(); ctx.ellipse(-rr * 0.35 + Math.cos(a) * r * 0.12, -rr * 0.3 + Math.sin(a) * r * 0.12, r * 0.13, r * 0.07, a, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(-rr * 0.35, -rr * 0.3, r * 0.07, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

export function drawLog(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,50,60,0.3)';
  roundRect(ctx, x + h * 0.08, y + h * 0.14, w, h, h * 0.45); ctx.fill();
  ctx.fillStyle = '#8b5a33';
  roundRect(ctx, x, y, w, h, h * 0.45); ctx.fill();
  ctx.fillStyle = '#a46c3e';
  roundRect(ctx, x + h * 0.1, y + h * 0.1, w - h * 0.2, h * 0.35, h * 0.18); ctx.fill();
  ctx.strokeStyle = '#6e4426'; ctx.lineWidth = Math.max(1, h * 0.05);
  for (let k = 1; k < w / h; k += 0.9) {
    ctx.beginPath(); ctx.moveTo(x + k * h, y + h * 0.55); ctx.lineTo(x + k * h + h * 0.5, y + h * 0.6); ctx.stroke();
  }
  ctx.fillStyle = '#d7a46a';
  ell(ctx, x + w - h * 0.32, y + h * 0.5, h * 0.24, h * 0.42); ctx.fill();
  ctx.strokeStyle = '#a7743f';
  ell(ctx, x + w - h * 0.32, y + h * 0.5, h * 0.13, h * 0.24); ctx.stroke();
  ctx.restore();
}

export function drawGoose(ctx, cx, cy, s, t, dir) {
  const u = s / 100;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(dir * u, u);
  const w = Math.sin(t * 10);
  ctx.fillStyle = 'rgba(0,30,20,0.22)'; ell(ctx, 0, 30, 30, 7); ctx.fill();
  ctx.strokeStyle = '#f08a24'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, 16); ctx.lineTo(-6 + w * 5, 29); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, 16); ctx.lineTo(6 - w * 5, 29); ctx.stroke();
  ctx.fillStyle = '#fbfbf6'; ell(ctx, -2, 6, 26, 15, 0.1); ctx.fill();
  ctx.fillStyle = '#e6e6de'; ell(ctx, -8, 4, 15, 9, 0.2); ctx.fill();
  ctx.fillStyle = '#fbfbf6';
  ctx.beginPath(); ctx.moveTo(14, 2); ctx.quadraticCurveTo(24, -6, 20, -26); ctx.lineTo(28, -26); ctx.quadraticCurveTo(32, -6, 22, 8); ctx.fill();
  ell(ctx, 24, -30, 8, 7); ctx.fill();
  ctx.fillStyle = '#f08a24';
  ctx.beginPath(); ctx.moveTo(30, -32); ctx.lineTo(42, -28 + w); ctx.lineTo(30, -26); ctx.fill();
  ctx.fillStyle = '#1b1b1b'; ell(ctx, 26, -32, 1.8, 1.8); ctx.fill();
  ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(22, -36); ctx.lineTo(29, -35); ctx.stroke(); // grumpy brow
  ctx.restore();
}

export function drawDragonfly(ctx, cx, cy, s, t) {
  const u = s / 100;
  ctx.save();
  ctx.translate(cx + Math.sin(t * 1.7) * s * 0.06, cy + Math.cos(t * 2.3) * s * 0.06);
  ctx.scale(u, u);
  const f = Math.sin(t * 40) * 0.5;
  ctx.fillStyle = 'rgba(200,240,255,0.65)';
  for (const sx of [-1, 1]) {
    ell(ctx, sx * 13, -6, 14, 4.5, sx * (0.25 + f * 0.3)); ctx.fill();
    ell(ctx, sx * 12, 2, 12, 4, sx * (-0.2 - f * 0.3)); ctx.fill();
  }
  ctx.fillStyle = '#18a5b8';
  roundRect(ctx, -2.5, -10, 5, 34, 2.5); ctx.fill();
  ctx.fillStyle = '#3fd2e0'; ell(ctx, 0, -12, 5, 5); ctx.fill();
  ctx.fillStyle = '#0e3d4a'; ell(ctx, -2.5, -13, 2, 2); ctx.fill(); ell(ctx, 2.5, -13, 2, 2); ctx.fill();
  ctx.restore();
}

// grass bank row. seed decides flowers/tufts.
export function drawBank(ctx, x, y, w, h, seed, t, edgeTop, edgeBottom) {
  const r = rng(seed);
  ctx.fillStyle = '#86c95f';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#7bbd55';
  for (let i = 0; i < 6; i++) { ell(ctx, x + r() * w, y + r() * h, h * (0.4 + r() * 0.5), h * 0.25); ctx.fill(); }
  if (edgeTop) { ctx.fillStyle = '#c9b27a'; ctx.fillRect(x, y, w, h * 0.06); ctx.fillStyle = '#6fae4c'; ctx.fillRect(x, y + h * 0.06, w, h * 0.04); }
  if (edgeBottom) { ctx.fillStyle = '#6fae4c'; ctx.fillRect(x, y + h * 0.9, w, h * 0.04); ctx.fillStyle = '#c9b27a'; ctx.fillRect(x, y + h * 0.94, w, h * 0.06); }
  ctx.strokeStyle = '#5d9e3e'; ctx.lineWidth = Math.max(1, h * 0.025); ctx.lineCap = 'round';
  const n = Math.floor(w / h * 3);
  for (let i = 0; i < n; i++) {
    const gx = x + r() * w, gy = y + h * 0.2 + r() * h * 0.65;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - h * 0.04, gy - h * 0.1); ctx.moveTo(gx, gy); ctx.lineTo(gx + h * 0.05, gy - h * 0.12); ctx.stroke();
  }
  const fl = ['#ffffff', '#ffd6e5', '#fff2a8', '#d9c8ff', '#ff9fbd'];
  for (let i = 0; i < n / 2; i++) {
    const fx = x + r() * w, fy = y + h * 0.2 + r() * h * 0.6, c = fl[Math.floor(r() * fl.length)];
    ctx.fillStyle = c;
    for (let p = 0; p < 5; p++) { const a = (p / 5) * TAU; ell(ctx, fx + Math.cos(a) * h * 0.035, fy + Math.sin(a) * h * 0.035, h * 0.03, h * 0.03); ctx.fill(); }
    ctx.fillStyle = '#ffcf3f'; ell(ctx, fx, fy, h * 0.022, h * 0.022); ctx.fill();
  }
}

export function drawWater(ctx, x, y, w, h, t, seed) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#3aa6b4');
  g.addColorStop(1, '#2f93a6');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  const r = rng(seed);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = Math.max(1, h * 0.025);
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const sp = 0.1 + r() * 0.15;
    const rx = x + (((r() * w + t * sp * h * 3) % (w + h)) - h * 0.5);
    const ry = y + h * (0.2 + r() * 0.6);
    const len = h * (0.25 + r() * 0.35);
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.quadraticCurveTo(rx + len / 2, ry - h * 0.05, rx + len, ry); ctx.stroke();
  }
}
