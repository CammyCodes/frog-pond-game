// The present: peel the four tear strips, the wrapping comes away, lift the lid, tickets rise out.
import { audio } from './audio.js';
import { rng, roundRect, drawHeart, drawSparkle, clamp, easeOut, easeInOut, TAU } from './art.js';

const PAPER = '#f2c3cc', PAPER_DK = '#e3a9b5', GOLD = '#c9a24a', GOLD_HI = '#f3dc95', IVORY = '#fbf6ee', IVORY_DK = '#efe5d5';
const SERIF = '"Bodoni 72", "Didot", "Playfair Display", "Times New Roman", Georgia, serif';
const SCRIPT = '"Snell Roundhand", "Apple Chancery", "Brush Script MT", "Segoe Script", cursive';

export class GiftScene {
  constructor(opts) {
    this.gift = opts.gift || {};
    this.onReveal = opts.onReveal;
    this.t = 0;
    this.phase = 'peel'; // peel → lift → lid → open → done
    this.phaseT = 0;
    this.active = 0;
    this.strips = [0, 1, 2, 3].map((i) => ({ i, p: 0, done: false, flap: -1, fly: -1, flyV: null }));
    this.drag = null;
    this.confetti = [];
    this.bokeh = Array.from({ length: 18 }, (_, i) => { const r = rng(i + 77); return { x: r(), y: r(), s: 0.03 + r() * 0.08, sp: 0.2 + r() * 0.5, ph: r() * TAU, c: r() < 0.5 ? '255,214,150' : '255,170,190' }; });
    const r = rng(2025);
    // jagged torn edges, per strip, per side (normalised offsets)
    this.jag = this.strips.map(() => [0, 1].map(() => Array.from({ length: 90 }, () => r())));
    this.layoutKey = '';
  }

  layout(W, H) {
    const key = W + 'x' + H;
    if (key === this.layoutKey) return;
    this.layoutKey = key;
    const S = Math.round(Math.min(W * 0.8, H * 0.46, 460));
    this.S = S;
    this.bx = Math.round((W - S) / 2);
    this.by = Math.round(H * 0.47 - S / 2);
    this.b = S * 0.16;
    this.w = S * 0.08;
    const { b, w } = this;
    // strips: start A, end B (box-local), band half-width, panel rect, outward normal
    this.geo = [
      { A: [0, b + w / 2], B: [S, b + w / 2], panel: [0, 0, S, b], n: [0, -1] },
      { A: [S - b - w / 2, b + w], B: [S - b - w / 2, S - b - w], panel: [S - b, b + w, b, S - 2 * b - 2 * w], n: [1, 0] },
      { A: [S, S - b - w / 2], B: [0, S - b - w / 2], panel: [0, S - b, S, b], n: [0, 1] },
      { A: [b + w / 2, S - b - w], B: [b + w / 2, b + w], panel: [0, b + w, b, S - 2 * b - 2 * w], n: [-1, 0] },
    ].map((g) => {
      const dx = g.B[0] - g.A[0], dy = g.B[1] - g.A[1], len = Math.hypot(dx, dy);
      return { ...g, len, d: [dx / len, dy / len], pp: [-dy / len, dx / len] };
    });
    this.center = [b + w, b + w, S - 2 * b - 2 * w, S - 2 * b - 2 * w];
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.paperImg = this.makePaper(S);
    this.lidImg = this.makeLid(S);
  }

  canvas(S) {
    const c = document.createElement('canvas');
    c.width = c.height = Math.ceil(S * this.dpr);
    const x = c.getContext('2d');
    x.scale(this.dpr, this.dpr);
    return [c, x];
  }

  makePaper(S) {
    const [c, x] = this.canvas(S);
    const g = x.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, '#f6cdd5'); g.addColorStop(0.5, PAPER); g.addColorStop(1, '#eeb8c3');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    // fine paper grain
    const r = rng(9);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.07})`; x.fillRect(r() * S, r() * S, 1, 1 + r() * 2); }
    // gold foil pattern: tiny hearts + dots on a diagonal grid
    const step = S / 9;
    for (let gy = -1; gy < 11; gy++) for (let gx = -1; gx < 11; gx++) {
      const px = gx * step + (gy % 2 ? step / 2 : 0), py = gy * step;
      const fg = x.createLinearGradient(px - 6, py - 6, px + 6, py + 6);
      fg.addColorStop(0, GOLD_HI); fg.addColorStop(0.5, GOLD); fg.addColorStop(1, '#e8cf86');
      if ((gx + gy) % 3 === 0) drawHeart(x, px, py, step * 0.11, fg);
      else { x.fillStyle = fg; x.beginPath(); x.arc(px, py, step * 0.045, 0, TAU); x.fill(); }
    }
    return c;
  }

  makeLid(S) {
    const [c, x] = this.canvas(S);
    const g = x.createRadialGradient(S * 0.4, S * 0.35, S * 0.1, S / 2, S / 2, S * 0.8);
    g.addColorStop(0, '#fffdf8'); g.addColorStop(1, IVORY_DK);
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    const r = rng(4);
    for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(160,130,90,${r() * 0.05})`; x.fillRect(r() * S, r() * S, 1, 1); }
    // gold foil hairlines
    const gg = x.createLinearGradient(0, 0, S, S);
    gg.addColorStop(0, GOLD); gg.addColorStop(0.45, GOLD_HI); gg.addColorStop(1, GOLD);
    x.strokeStyle = gg; x.lineWidth = 1.5;
    x.strokeRect(S * 0.06, S * 0.06, S * 0.88, S * 0.88);
    x.lineWidth = 0.8; x.strokeRect(S * 0.08, S * 0.08, S * 0.84, S * 0.84);
    // monogram
    x.fillStyle = gg; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `${Math.round(S * 0.3)}px ${SCRIPT}`;
    x.fillText('A', S / 2, S * 0.46);
    x.font = `${Math.round(S * 0.045)}px ${SERIF}`;
    x.fillText('M E R R Y   C H R I S T M A S', S / 2, S * 0.7);
    drawHeart(x, S / 2, S * 0.78, S * 0.018, gg);
    return c;
  }

  // ------------------------------------------------ input (canvas CSS px)
  local(px, py) { return [px - this.bx, py - this.by]; }
  front(i) {
    const g = this.geo[i], s = this.strips[i];
    return [g.A[0] + g.d[0] * g.len * s.p, g.A[1] + g.d[1] * g.len * s.p];
  }
  down(px, py) {
    audio.unlock();
    if (this.phase === 'lid') { this.openLid(); return; }
    if (this.phase !== 'peel' || this.active > 3) return;
    const [x, y] = this.local(px, py);
    const g = this.geo[this.active], s = this.strips[this.active];
    const [fx, fy] = this.front(this.active);
    const tabX = fx - g.d[0] * this.S * 0.06, tabY = fy - g.d[1] * this.S * 0.06;
    const near = Math.min(Math.hypot(x - fx, y - fy), Math.hypot(x - tabX, y - tabY));
    // also allow grabbing anywhere on the not-yet-torn strip just ahead of the front
    const q = ((x - g.A[0]) * g.d[0] + (y - g.A[1]) * g.d[1]) / g.len;
    const off = Math.abs((x - g.A[0]) * g.pp[0] + (y - g.A[1]) * g.pp[1]);
    if (near < Math.max(48, this.S * 0.13) || (off < this.w * 1.6 && q > s.p - 0.08 && q < s.p + 0.2)) {
      this.drag = { x: px, y: py, lastT: performance.now() };
      audio.ripStart();
    }
  }
  move(px, py) {
    if (!this.drag) return;
    const i = this.active, g = this.geo[i], s = this.strips[i];
    const [x, y] = this.local(px, py);
    const q = ((x - g.A[0]) * g.d[0] + (y - g.A[1]) * g.d[1]) / g.len;
    const now = performance.now();
    const dt = Math.max(0.008, (now - this.drag.lastT) / 1000);
    const np = clamp(Math.max(s.p, Math.min(q, s.p + 0.35)), 0, 1);
    const dpx = (np - s.p) * g.len;
    s.p = np;
    audio.ripMove(dpx / dt, dt);
    this.drag = { x: px, y: py, lastT: now };
    if (s.p >= 0.985) this.finishStrip();
  }
  up() {
    if (this.drag) { audio.ripStop(); this.drag = null; }
  }

  finishStrip() {
    const s = this.strips[this.active];
    s.p = 1; s.done = true; s.fly = 0;
    const g = this.geo[this.active];
    s.flyV = [g.d[0] * 900 + g.n[0] * 300, g.d[1] * 900 + g.n[1] * 300 - 200];
    s.flyFrom = this.drag ? [this.drag.x, this.drag.y] : [this.bx + g.B[0], this.by + g.B[1]];
    s.flap = 0;
    audio.ripStop();
    audio.ripSnap();
    this.drag = null;
    this.burstAt(this.bx + g.B[0], this.by + g.B[1], 10, ['#fffaf3', PAPER, GOLD_HI]);
    this.active++;
    if (this.active > 3) setTimeout(() => this.startLift(), 750);
  }
  startLift() { this.phase = 'lift'; this.phaseT = 0; audio.whoosh(); audio.chime(['C6', 'G6'], 0.1, 0.12); }
  openLid() {
    this.phase = 'open'; this.phaseT = 0;
    audio.whoosh();
    setTimeout(() => { audio.reveal(); audio.confetti(); this.confettiBurst(); }, 650);
  }

  burstAt(x, y, n, cols) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * TAU, sp = 120 + Math.random() * 260;
      this.confetti.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 12, w: 4 + Math.random() * 6, h: 2 + Math.random() * 4, c: cols[k % cols.length], life: 1.2 + Math.random() });
    }
  }
  confettiBurst() {
    const cx = this.bx + this.S / 2, cy = this.by + this.S * 0.3;
    const cols = [GOLD_HI, GOLD, '#f6a9bf', '#ffffff', '#9fd8c0', '#f2c3cc'];
    for (let k = 0; k < 160; k++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, sp = 380 + Math.random() * 620;
      this.confetti.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 14, w: 5 + Math.random() * 8, h: 3 + Math.random() * 5, c: cols[k % cols.length], life: 3 + Math.random() * 2.5, heart: k % 9 === 0 });
    }
  }

  // ------------------------------------------------ update
  update(dt) {
    this.t += dt;
    this.phaseT += dt;
    for (const s of this.strips) {
      if (s.flap >= 0 && s.flap < 1) s.flap = Math.min(1, s.flap + dt / 0.85);
      if (s.fly >= 0 && s.fly < 1) s.fly = Math.min(1, s.fly + dt / 0.7);
    }
    for (const c of this.confetti) {
      c.vy += 900 * dt * (c.heart ? 0.25 : 0.4); c.vx *= 1 - dt * 1.5; c.vy *= 1 - dt * 1.2;
      c.x += c.vx * dt + Math.sin(this.t * 4 + c.rot) * 20 * dt; c.y += c.vy * dt; c.rot += c.vr * dt; c.life -= dt;
    }
    this.confetti = this.confetti.filter((c) => c.life > 0);
    if (this.phase === 'lift' && this.phaseT > 1.0) { this.phase = 'lid'; this.phaseT = 0; }
    if (this.phase === 'open' && this.phaseT > 1.9) { this.phase = 'done'; this.phaseT = 0; if (this.onReveal) this.onReveal(); }
    if (this.phase === 'done' && Math.random() < dt * 3) {
      const W = this.layoutKey.split('x')[0] * 1;
      this.confetti.push({ x: Math.random() * W, y: -10, vx: 0, vy: 60, rot: Math.random() * TAU, vr: 3, w: 6, h: 4, c: [GOLD_HI, '#f6a9bf', '#fff'][Math.floor(Math.random() * 3)], life: 6, heart: Math.random() < 0.3 });
    }
  }

  // ------------------------------------------------ render
  render(ctx, W, H) {
    this.layout(W, H);
    const { S, bx, by, t } = this;
    // background
    const bg = ctx.createRadialGradient(W / 2, H * 0.45, 10, W / 2, H * 0.45, Math.max(W, H) * 0.8);
    bg.addColorStop(0, '#fff6f1'); bg.addColorStop(0.55, '#f7dfe2'); bg.addColorStop(1, '#e9c3cb');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    for (const k of this.bokeh) {
      const x = k.x * W + Math.sin(t * k.sp + k.ph) * 20, y = ((k.y * H - t * 12 * k.sp) % H + H) % H, r = k.s * Math.min(W, H);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${k.c},0.32)`); g.addColorStop(1, `rgba(${k.c},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
    // heading
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#7a3b52';
    ctx.font = `${Math.round(Math.min(W * 0.1, 44))}px ${SCRIPT}`;
    const head = this.phase === 'open' || this.phase === 'done' ? '' : 'For you, Amy';
    ctx.fillText(head, W / 2, by - S * 0.2);
    ctx.font = `600 ${Math.round(Math.min(W * 0.035, 15))}px ui-rounded, system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(122,59,82,0.75)';
    const hint = this.phase === 'peel' ? (this.active === 0 && this.strips[0].p === 0 ? 'Grab the gold tab and pull it along the strip' : `Peel the next strip  ·  ${this.active} of 4`)
      : this.phase === 'lid' ? 'Tap the box to lift the lid' : '';
    ctx.fillText(hint, W / 2, by + S * 1.24);

    // shadow
    const sh = ctx.createRadialGradient(bx + S / 2, by + S * 1.08, 0, bx + S / 2, by + S * 1.08, S * 0.7);
    sh.addColorStop(0, 'rgba(110,50,70,0.32)'); sh.addColorStop(1, 'rgba(110,50,70,0)');
    ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(bx + S / 2, by + S * 1.08, S * 0.7, S * 0.12, 0, 0, TAU); ctx.fill();

    if (this.phase === 'open' || this.phase === 'done') return this.renderOpen(ctx, W, H);

    ctx.save();
    ctx.translate(bx, by);
    // box depth (front face)
    const depth = S * 0.09;
    ctx.fillStyle = this.strips[2].done ? IVORY_DK : PAPER_DK;
    roundRect(ctx, 0, S - 4, S, depth + 4, 6); ctx.fill();
    if (this.strips[2].done) { ctx.strokeStyle = GOLD; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(S * 0.06, S + depth * 0.5); ctx.lineTo(S * 0.94, S + depth * 0.5); ctx.stroke(); }
    // lid
    ctx.drawImage(this.lidImg, 0, 0, S, S);
    // remaining wrapping
    this.drawWrapping(ctx);
    ctx.restore();
    // flying strips + flaps (drawn in screen space)
    this.strips.forEach((s, i) => { if (s.flap >= 0 && s.flap < 1) this.drawFlap(ctx, i, s.flap); });
    this.strips.forEach((s, i) => { if (s.fly >= 0 && s.fly < 1) this.drawFlyingStrip(ctx, i, s); });
    if (this.phase === 'peel' && this.active <= 3) this.drawActive(ctx);
    if (this.phase === 'lid') {
      const a = 0.4 + 0.4 * Math.sin(t * 4);
      ctx.strokeStyle = `rgba(201,162,74,${a})`; ctx.lineWidth = 3;
      roundRect(ctx, bx - 6, by - 6, S + 12, S + 12, 10); ctx.stroke();
    }
    // progress dots
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = this.strips[i].done ? GOLD : 'rgba(122,59,82,0.25)';
      ctx.beginPath(); ctx.arc(W / 2 + (i - 1.5) * 16, by + S * 1.32, 4, 0, TAU); ctx.fill();
    }
    this.drawConfetti(ctx);
  }

  piecePaths(ctx) {
    // everything still covered by paper: panels not yet flapped, untorn strip parts, centre
    const { S, b, w } = this;
    this.strips.forEach((s, i) => {
      if (s.flap < 0) { const [x, y, ww, hh] = this.geo[i].panel; ctx.rect(x, y, ww, hh); }
    });
    if (!this.strips[0].done) { const p = this.strips[0].p; ctx.rect(p * S, b, S - p * S, w); }
    if (!this.strips[1].done) { const p = this.strips[1].p, L = S - 2 * b - 2 * w; ctx.rect(S - b - w, b + w + p * L, w, L - p * L); }
    if (!this.strips[2].done) { const p = this.strips[2].p; ctx.rect(0, S - b - w, S - p * S, w); }
    if (!this.strips[3].done) { const p = this.strips[3].p, L = S - 2 * b - 2 * w; ctx.rect(b, b + w, w, L - p * L); }
  }

  drawWrapping(ctx) {
    const { S, b, w, t } = this;
    const lift = this.phase === 'lift' ? easeInOut(Math.min(1, this.phaseT / 0.9)) : this.phase === 'peel' ? 0 : 1;
    // the pieces around the edge
    ctx.save();
    ctx.beginPath();
    this.piecePaths(ctx);
    ctx.clip();
    ctx.drawImage(this.paperImg, 0, 0, S, S);
    this.drawRibbon(ctx, false);
    // tear strips: perforation + print
    this.strips.forEach((s, i) => { if (!s.done) this.drawStripPrint(ctx, i); });
    ctx.restore();
    // torn openings with paper-fibre edges
    this.strips.forEach((s, i) => { if (s.p > 0 && !s.done) this.drawTear(ctx, i); });
    // centre piece (paper + ribbon + bow + tag), lifts off at the end
    if (lift < 1) {
      const [cx, cy, cw, chh] = this.center;
      ctx.save();
      ctx.globalAlpha = 1 - lift;
      ctx.translate(S / 2, S / 2 - lift * S * 0.5);
      ctx.scale(1 + lift * 0.12, 1 + lift * 0.12);
      ctx.rotate(lift * 0.12);
      ctx.translate(-S / 2, -S / 2);
      ctx.save();
      ctx.beginPath(); ctx.rect(cx, cy, cw, chh); ctx.clip();
      ctx.drawImage(this.paperImg, 0, 0, S, S);
      this.drawRibbon(ctx, true);
      ctx.restore();
      ctx.shadowColor = 'rgba(120,60,70,0.18)'; ctx.shadowBlur = 6;
      ctx.strokeStyle = 'rgba(160,90,100,0.2)'; ctx.lineWidth = 1; ctx.strokeRect(cx, cy, cw, chh);
      ctx.shadowColor = 'rgba(0,0,0,0)';
      this.drawBow(ctx, S / 2, S / 2, S, t);
      this.drawTag(ctx, S, t);
      ctx.restore();
    }
  }

  drawRibbon(ctx) {
    const { S } = this;
    const rw = S * 0.11;
    const g1 = ctx.createLinearGradient(S / 2 - rw / 2, 0, S / 2 + rw / 2, 0);
    g1.addColorStop(0, '#e9dcc6'); g1.addColorStop(0.3, '#fffaf0'); g1.addColorStop(0.55, '#f3e8d6'); g1.addColorStop(1, '#e4d4ba');
    ctx.fillStyle = g1; ctx.fillRect(S / 2 - rw / 2, 0, rw, S);
    const g2 = ctx.createLinearGradient(0, S / 2 - rw / 2, 0, S / 2 + rw / 2);
    g2.addColorStop(0, '#e9dcc6'); g2.addColorStop(0.3, '#fffaf0'); g2.addColorStop(0.55, '#f3e8d6'); g2.addColorStop(1, '#e4d4ba');
    ctx.fillStyle = g2; ctx.fillRect(0, S / 2 - rw / 2, S, rw);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1;
    for (const o of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(S / 2 + o * (rw / 2 - 2), 0); ctx.lineTo(S / 2 + o * (rw / 2 - 2), S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, S / 2 + o * (rw / 2 - 2)); ctx.lineTo(S, S / 2 + o * (rw / 2 - 2)); ctx.stroke();
    }
  }

  drawBow(ctx, x, y, S, t) {
    const k = S / 300;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    const sat = (a, b) => { const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, '#e6d6bc'); g.addColorStop(0.45, '#fffbf3'); g.addColorStop(1, '#dccaa9'); return g; };
    ctx.shadowColor = 'rgba(120,70,60,0.25)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    // tails
    for (const sx of [-1, 1]) {
      ctx.fillStyle = sat([0, 0], [sx * 40, 60]);
      ctx.beginPath(); ctx.moveTo(sx * 4, 4); ctx.quadraticCurveTo(sx * 18, 30, sx * 30, 62); ctx.lineTo(sx * 22, 56); ctx.lineTo(sx * 16, 66); ctx.quadraticCurveTo(sx * 8, 34, -sx * 4, 6); ctx.closePath(); ctx.fill();
    }
    // loops
    for (const sx of [-1, 1]) {
      ctx.fillStyle = sat([0, -20], [sx * 60, 20]);
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.bezierCurveTo(sx * 20, -44, sx * 66, -38, sx * 58, -6);
      ctx.bezierCurveTo(sx * 54, 14, sx * 22, 14, 0, 0); ctx.fill();
      ctx.shadowColor = 'rgba(0,0,0,0)';
      ctx.strokeStyle = 'rgba(201,162,74,0.7)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(sx * 8, -6); ctx.bezierCurveTo(sx * 22, -30, sx * 50, -28, sx * 50, -8); ctx.stroke();
      ctx.shadowColor = 'rgba(120,70,60,0.25)';
    }
    ctx.fillStyle = sat([-10, -10], [10, 10]);
    roundRect(ctx, -11, -11, 22, 20, 7); ctx.fill();
    ctx.shadowColor = 'rgba(0,0,0,0)';
    drawSparkle(ctx, -30, -22, 5 * (0.5 + 0.5 * Math.sin(t * 2.5)), '#ffffff');
    ctx.restore();
  }

  drawTag(ctx, S, t) {
    const x = S * 0.62, y = S * 0.6;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.14 + Math.sin(t * 1.3) * 0.03);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-S * 0.08, -S * 0.08); ctx.quadraticCurveTo(-S * 0.04, -S * 0.02, 0, 0); ctx.stroke();
    ctx.shadowColor = 'rgba(90,50,40,0.25)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
    const tw = S * 0.27, th = S * 0.13;
    ctx.fillStyle = '#fffaf2';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(th * 0.35, -th / 2); ctx.lineTo(tw, -th / 2); ctx.lineTo(tw, th / 2); ctx.lineTo(th * 0.35, th / 2); ctx.closePath(); ctx.fill();
    ctx.shadowColor = 'rgba(0,0,0,0)';
    ctx.strokeStyle = GOLD; ctx.stroke();
    ctx.fillStyle = IVORY_DK; ctx.beginPath(); ctx.arc(th * 0.3, 0, 2.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7a3b52'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `${Math.round(S * 0.055)}px ${SCRIPT}`;
    ctx.fillText('For Amy', tw * 0.62, -th * 0.08);
    drawHeart(ctx, tw * 0.62, th * 0.28, S * 0.012, '#d9567d');
    ctx.restore();
  }

  drawStripPrint(ctx, i) {
    const g = this.geo[i], s = this.strips[i], { w } = this;
    ctx.save();
    ctx.translate(g.A[0], g.A[1]);
    ctx.rotate(Math.atan2(g.d[1], g.d[0]));
    const from = s.p * g.len;
    // slightly lighter band
    ctx.fillStyle = 'rgba(255,240,244,0.35)';
    ctx.fillRect(from, -w / 2, g.len - from, w);
    // perforations
    ctx.strokeStyle = 'rgba(140,70,90,0.45)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
    for (const o of [-1, 1]) { ctx.beginPath(); ctx.moveTo(from, o * w / 2); ctx.lineTo(g.len, o * w / 2); ctx.stroke(); }
    ctx.setLineDash([]);
    // print
    ctx.fillStyle = 'rgba(160,110,60,0.75)';
    ctx.font = `600 ${Math.max(7, Math.round(w * 0.36))}px ui-rounded, system-ui, sans-serif`;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const flipText = g.d[0] < -0.5;
    for (let x = w * 0.8; x < g.len; x += w * 3.2) {
      if (x <= from) continue;
      if (flipText) { ctx.save(); ctx.translate(x, 1); ctx.rotate(Math.PI); ctx.textAlign = 'right'; ctx.fillText('pull ♡', 0, 0); ctx.restore(); }
      else ctx.fillText('pull ♡', x, 1);
    }
    ctx.restore();
  }

  // torn opening: jagged fibre edges along the strip from start to the tear front
  drawTear(ctx, i) {
    const g = this.geo[i], s = this.strips[i], { w } = this;
    const L = s.p * g.len;
    const steps = Math.max(2, Math.ceil(L / 5));
    const J = this.jag[i];
    const pt = (u, side, extra) => {
      const jj = J[side][Math.floor(u / 5) % 90];
      const o = (w / 2 + (jj * 0.22 + extra) * w) * (side ? 1 : -1);
      return [g.A[0] + g.d[0] * u + g.pp[0] * o, g.A[1] + g.d[1] * u + g.pp[1] * o];
    };
    ctx.save();
    ctx.beginPath();
    for (let k = 0; k <= steps; k++) { const [x, y] = pt((k / steps) * L, 0, 0); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    // jagged tear front
    const fr = [g.A[0] + g.d[0] * L, g.A[1] + g.d[1] * L];
    for (let k = 0; k <= 4; k++) { const o = (-0.5 + k / 4) * w, j = (J[0][(k * 7 + 3) % 90] - 0.5) * w * 0.35; ctx.lineTo(fr[0] + g.pp[0] * o + g.d[0] * j, fr[1] + g.pp[1] * o + g.d[1] * j); }
    for (let k = steps; k >= 0; k--) { const [x, y] = pt((k / steps) * L, 1, 0); ctx.lineTo(x, y); }
    ctx.closePath();
    ctx.save(); ctx.clip(); ctx.drawImage(this.lidImg, 0, 0, this.S, this.S);
    // soft inner shadow under the paper lip
    ctx.strokeStyle = 'rgba(120,70,60,0.25)'; ctx.lineWidth = 5; ctx.stroke();
    ctx.restore();
    // white torn paper core along both edges (only where the neighbouring paper still exists)
    ctx.strokeStyle = '#fffaf4'; ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
    for (const side of [0, 1]) {
      const outer = (side === 0) === (g.pp[0] * g.n[0] + g.pp[1] * g.n[1] < 0);
      if (outer && s.flap >= 0) continue;
      ctx.beginPath();
      for (let k = 0; k <= steps; k++) { const [x, y] = pt((k / steps) * L, side, 0); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
      // fibre whiskers
      ctx.save(); ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(255,250,244,0.9)';
      for (let k = 0; k < steps; k += 2) {
        const [x, y] = pt((k / steps) * L, side, 0), jj = J[side][(k * 3) % 90];
        const dir = side ? -1 : 1;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + g.pp[0] * dir * 3 * jj + g.d[0] * 2, y + g.pp[1] * dir * 3 * jj + g.d[1] * 2); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // the pull tab / lifted strip in the hand
  drawActive(ctx) {
    const i = this.active, g = this.geo[i], s = this.strips[i], { bx, by, w, t } = this;
    const [fx, fy] = this.front(i);
    const F = [bx + fx, by + fy];
    const ang = Math.atan2(g.d[1], g.d[0]);
    let tip;
    if (this.drag) tip = [this.drag.x, this.drag.y];
    else {
      const len = s.p > 0 ? Math.min(this.S * 0.12, s.p * g.len) : 0;
      tip = [F[0] - g.d[0] * len * 0.4 + g.n[0] * len * 0.3, F[1] - g.d[1] * len * 0.4 + g.n[1] * len * 0.3];
    }
    // lifted strip: a curling band from the tear front to the finger
    if (s.p > 0) {
      const back = Math.min(s.p * g.len, this.S * 0.5);
      const ctrl = [(F[0] + tip[0]) / 2 + g.n[0] * w * 1.2 - g.d[0] * back * 0.2, (F[1] + tip[1]) / 2 + g.n[1] * w * 1.2 - g.d[1] * back * 0.2];
      ctx.save();
      ctx.shadowColor = 'rgba(110,50,60,0.3)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
      ctx.lineCap = 'butt';
      ctx.strokeStyle = '#fbf3ee'; ctx.lineWidth = w * 0.95;
      ctx.beginPath(); ctx.moveTo(F[0], F[1]); ctx.quadraticCurveTo(ctrl[0], ctrl[1], tip[0], tip[1]); ctx.stroke();
      ctx.shadowColor = 'rgba(0,0,0,0)';
      ctx.strokeStyle = 'rgba(230,200,205,0.9)'; ctx.lineWidth = w * 0.5;
      ctx.beginPath(); ctx.moveTo(F[0], F[1]); ctx.quadraticCurveTo(ctrl[0], ctrl[1], tip[0], tip[1]); ctx.stroke();
      ctx.restore();
    }
    // tab
    const pulse = this.drag ? 1 : 1 + Math.sin(t * 5) * 0.08;
    const tx = s.p > 0 ? tip[0] : F[0] - g.d[0] * w * 0.9, ty = s.p > 0 ? tip[1] : F[1] - g.d[1] * w * 0.9;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(ang);
    ctx.scale(pulse, pulse);
    ctx.shadowColor = 'rgba(110,60,30,0.35)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    const gg = ctx.createLinearGradient(-w, -w, w, w);
    gg.addColorStop(0, GOLD_HI); gg.addColorStop(0.5, GOLD); gg.addColorStop(1, '#e9cf7f');
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.moveTo(w * 0.6, -w * 0.5); ctx.lineTo(-w * 0.5, -w * 0.62); ctx.quadraticCurveTo(-w * 1.25, 0, -w * 0.5, w * 0.62); ctx.lineTo(w * 0.6, w * 0.5); ctx.closePath(); ctx.fill();
    ctx.shadowColor = 'rgba(0,0,0,0)';
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath(); ctx.moveTo(w * 0.32, 0); ctx.lineTo(-w * 0.05, -w * 0.25); ctx.lineTo(-w * 0.05, w * 0.25); ctx.closePath(); ctx.fill();
    ctx.restore();
    // guide arrow on first pull
    if (!this.drag && s.p < 0.05) {
      const k = (t * 0.8) % 1;
      ctx.save();
      ctx.globalAlpha = Math.sin(k * Math.PI) * 0.8;
      const hx = F[0] + g.d[0] * this.S * (0.08 + k * 0.4), hy = F[1] + g.d[1] * this.S * (0.08 + k * 0.4);
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(122,59,82,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(hx, hy, 11, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  drawFlyingStrip(ctx, i, s) {
    const g = this.geo[i], k = s.fly;
    const x = s.flyFrom[0] + s.flyV[0] * k * 0.7, y = s.flyFrom[1] + s.flyV[1] * k * 0.7 + 600 * k * k;
    ctx.save();
    ctx.globalAlpha = 1 - k;
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(g.d[1], g.d[0]) + k * 4);
    ctx.strokeStyle = '#fbf3ee'; ctx.lineWidth = this.w * 0.9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-this.S * 0.25, 0); ctx.bezierCurveTo(-this.S * 0.1, -30, this.S * 0.05, 30, this.S * 0.2, 0); ctx.stroke();
    ctx.restore();
  }

  // the outer panel peels back (flips over on its outer edge) and drops away
  drawFlap(ctx, i, k) {
    const g = this.geo[i], [px, py, pw, ph] = g.panel, { bx, by, S } = this;
    const e = easeOut(k);
    const flip = Math.cos(e * Math.PI * 0.95);
    // hinge on the outer edge
    const hx = g.n[0] > 0 ? px + pw : g.n[0] < 0 ? px : px + pw / 2;
    const hy = g.n[1] > 0 ? py + ph : g.n[1] < 0 ? py : py + ph / 2;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - k) * 2);
    ctx.translate(bx + hx + g.n[0] * e * S * 0.25, by + hy + g.n[1] * e * S * 0.25 + e * e * S * 0.35);
    ctx.rotate((g.n[0] || 1) * e * 0.35);
    if (g.n[1] !== 0) ctx.scale(1, flip); else ctx.scale(flip, 1);
    ctx.translate(-(bx + hx), -(by + hy));
    ctx.shadowColor = 'rgba(100,40,60,0.3)'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.rect(bx + px, by + py, pw, ph);
    if (flip > 0) {
      ctx.fillStyle = PAPER; ctx.fill(); ctx.shadowColor = 'rgba(0,0,0,0)';
      ctx.save(); ctx.clip(); ctx.drawImage(this.paperImg, bx, by, S, S);
      ctx.translate(bx, by); this.drawRibbon(ctx); ctx.restore();
    } else {
      ctx.fillStyle = '#fbf1ee'; ctx.fill(); ctx.shadowColor = 'rgba(0,0,0,0)';
      ctx.fillStyle = 'rgba(200,150,160,0.12)'; ctx.fill();
    }
    ctx.restore();
  }

  renderOpen(ctx, W, H) {
    const { S, bx, by, t } = this;
    const k = this.phase === 'done' ? 1 : Math.min(1, this.phaseT / 1.9);
    // light rays
    const ray = clamp((k - 0.25) / 0.4, 0, 1);
    if (ray > 0) {
      ctx.save();
      ctx.translate(bx + S / 2, by + S / 2);
      ctx.rotate(t * 0.15);
      ctx.globalAlpha = ray * 0.5;
      for (let i = 0; i < 14; i++) {
        ctx.rotate(TAU / 14);
        const g = ctx.createLinearGradient(0, 0, 0, -S * 1.4);
        g.addColorStop(0, 'rgba(255,236,180,0.9)'); g.addColorStop(1, 'rgba(255,236,180,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-S * 0.09, -S * 1.4); ctx.lineTo(S * 0.09, -S * 1.4); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    ctx.save();
    ctx.translate(bx, by);
    // box walls + inside
    const depth = S * 0.09;
    ctx.fillStyle = IVORY_DK; roundRect(ctx, 0, S - 4, S, depth + 4, 6); ctx.fill();
    ctx.fillStyle = IVORY; ctx.fillRect(0, 0, S, S);
    const m = S * 0.05;
    const ig = ctx.createLinearGradient(0, m, 0, S - m);
    ig.addColorStop(0, '#d9c7ae'); ig.addColorStop(1, '#efe3d0');
    ctx.fillStyle = ig; ctx.fillRect(m, m, S - 2 * m, S - 2 * m);
    // tissue paper: soft folded sheets fanning out from the centre
    ctx.save();
    ctx.beginPath(); ctx.rect(m, m, S - 2 * m, S - 2 * m); ctx.clip();
    ctx.fillStyle = '#f9e1e6'; ctx.fillRect(m, m, S - 2 * m, S - 2 * m);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.2, a1 = a - 0.38, a2 = a + 0.38, R = S * 0.85;
      ctx.fillStyle = i % 2 ? '#fff6f8' : '#f7d6de';
      ctx.beginPath();
      ctx.moveTo(S / 2, S / 2);
      ctx.lineTo(S / 2 + Math.cos(a1) * R, S / 2 + Math.sin(a1) * R);
      ctx.quadraticCurveTo(S / 2 + Math.cos(a) * R * 1.15, S / 2 + Math.sin(a) * R * 1.15, S / 2 + Math.cos(a2) * R, S / 2 + Math.sin(a2) * R);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(210,150,165,0.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(S / 2, S / 2); ctx.lineTo(S / 2 + Math.cos(a) * R, S / 2 + Math.sin(a) * R); ctx.stroke();
    }
    ctx.restore();
    // inner glow
    const gl = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * 0.6);
    gl.addColorStop(0, `rgba(255,236,180,${0.7 * ray})`); gl.addColorStop(1, 'rgba(255,236,180,0)');
    ctx.fillStyle = gl; ctx.fillRect(0, 0, S, S);
    // lid lifting away
    const lk = easeInOut(clamp(k / 0.45, 0, 1));
    if (lk < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - lk;
      ctx.translate(S / 2, S / 2 - lk * S * 0.9);
      ctx.scale(1 + lk * 0.25, 1 + lk * 0.25);
      ctx.rotate(-lk * 0.15);
      ctx.shadowColor = 'rgba(100,50,40,0.35)'; ctx.shadowBlur = 20 * lk; ctx.shadowOffsetY = 12 * lk;
      ctx.drawImage(this.lidImg, -S / 2, -S / 2, S, S);
      ctx.restore();
    }
    ctx.restore();
    // ticket rising
    const tk = easeOut(clamp((k - 0.35) / 0.6, 0, 1));
    if (tk > 0) this.drawTicket(ctx, bx + S / 2, by + S / 2 - tk * S * 0.35, S * (0.55 + tk * 0.35), tk, t);
    this.drawConfetti(ctx);
  }

  drawTicket(ctx, x, y, w, a, t) {
    const h = w * 0.42;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 1.2) * 0.02 - 0.04);
    ctx.shadowColor = 'rgba(110,60,40,0.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
    const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#f6ead2');
    ctx.fillStyle = g;
    roundRect(ctx, -w / 2, -h / 2, w, h, 10); ctx.fill();
    ctx.shadowColor = 'rgba(0,0,0,0)';
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.2;
    roundRect(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 7); ctx.stroke();
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(w * 0.22, -h / 2 + 8); ctx.lineTo(w * 0.22, h / 2 - 8); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#7a3b52'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `${Math.round(h * 0.13)}px ${SERIF}`;
    ctx.fillText('A D M I T   T W O', -w * 0.14, -h * 0.18);
    ctx.font = `${Math.round(h * 0.26)}px ${SCRIPT}`;
    ctx.fillText(this.gift.teaser || 'a night out', -w * 0.14, h * 0.12, w * 0.62);
    ctx.save(); ctx.translate(w * 0.36, 0); ctx.rotate(-Math.PI / 2);
    ctx.font = `${Math.round(h * 0.11)}px ${SERIF}`; ctx.fillText('N° 0001', 0, 0); ctx.restore();
    ctx.restore();
  }

  drawConfetti(ctx) {
    for (const c of this.confetti) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, c.life);
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      if (c.heart) drawHeart(ctx, 0, 0, c.w * 0.8, c.c);
      else { ctx.fillStyle = c.c; ctx.scale(1, Math.cos(c.rot * 2)); ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); }
      ctx.restore();
    }
  }
}
