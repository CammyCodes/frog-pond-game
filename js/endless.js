// Endless mode: procedurally generated pond, scores, combos, hearts, golden frogs, geese.
import { Pond, COLS, frogEnt, driftRow } from './pond.js';
import { makeFrog, rng } from './art.js';
import { audio } from './audio.js';

export class Endless {
  constructor({ look, ui, onGameOver }) {
    this.ui = ui;
    this.onGameOver = onGameOver;
    this.rand = rng((Date.now() & 0xffffff) ^ 0x5bd1e995);
    this.rows = new Map();
    this.genTo = -1;
    this.section = { type: 'bank', left: 3 };
    this.dir = 1;
    this.prevStatic = null;
    this.frogSeed = Math.floor(this.rand() * 1e6);
    this.score = 0; this.hearts = 3; this.kisses = 0; this.golden = 0; this.dragonflies = 0;
    this.combo = 0; this.bestCombo = 0; this.maxRow = 0; this.splashes = 0; this.time = 0;
    this.creep = -3; this.over = false; this.paused = false;
    const deco = { type: 'bank' };
    this.pond = new Pond({
      getRow: (r) => (r < 0 ? deco : this.row(r)),
      look,
      hooks: {
        leaveAfterKiss: true,
        onKiss: (f, x, r) => this.kiss(f, x, r),
        onPickup: (kind, x, r) => { this.dragonflies++; this.add(50, x, r, '#bff3ff'); },
        onSplash: () => { this.splashes++; this.loseHeart(); },
        onBonk: () => this.loseHeart(),
        onLand: (r) => {
          if (r > this.maxRow) { this.add(10 * (r - this.maxRow)); this.maxRow = r; }
        },
        respawnAt: (safe) => {
          if (this.hearts <= 0) return null;
          if (safe.row >= this.pond.cam + 1.5) return safe;
          for (let r = Math.ceil(this.pond.cam + 1.5); r < this.pond.cam + 14; r++) if (this.row(r).type === 'bank') return { x: 4, row: r };
          return safe;
        },
        camTarget: (t) => Math.max(t, this.creep),
      },
    });
    this.pond.camOffset = 3.5;
    this.hud();
  }

  get d() { return Math.min(1.6, this.maxRow / 140); }

  row(r) {
    while (this.genTo < r) { this.genTo++; this.rows.set(this.genTo, this.gen(this.genTo)); }
    return this.rows.get(r);
  }

  frog(opts = {}) {
    const golden = this.rand() < 0.035;
    return frogEnt(makeFrog(this.frogSeed++, { golden, ...opts }));
  }

  gen(r) {
    const R = this.rand, d = Math.min(1.6, r / 140);
    const s = this.section;
    if (s.left <= 0) {
      if (s.type === 'water') { s.type = 'bank'; s.left = d > 0.2 && R() < 0.45 ? 2 : 1; }
      else { s.type = 'water'; s.left = 2 + Math.floor(R() * (2 + d * 2.5)); }
    }
    s.left--;
    if (s.type === 'bank') {
      this.prevStatic = null;
      const row = { type: 'bank', frogs: new Map(), pickups: new Map(), path: r === 0 };
      if (r > 2 && R() < 0.35) row.frogs.set(Math.floor(R() * COLS), this.frog());
      if (r > 2 && R() < 0.08) { const c = Math.floor(R() * COLS); if (!row.frogs.has(c)) row.pickups.set(c, 'dragonfly'); }
      if (r > 6 && d > 0.12 && R() < 0.3 + d * 0.35) {
        const n = d > 0.6 && R() < 0.5 ? 2 : 1, sp = (0.9 + R() * 0.8) * (1 + d * 0.5) * (R() < 0.5 ? -1 : 1);
        row.geese = Array.from({ length: n }, (_, i) => ({ x: (i * (COLS + 3)) / n + R() * 2, speed: sp }));
        row.frogs.clear();
      }
      return row;
    }
    // water row
    const w = [['pads', 0.32], ['dpad', 0.28], ['log', 0.3], ['sink', d > 0.12 ? 0.18 : 0]];
    let pick = R() * w.reduce((a, [, x]) => a + x, 0), type = 'pads';
    for (const [k, x] of w) { if ((pick -= x) < 0) { type = k; break; } }
    if (type === 'pads' || type === 'sink') {
      const n = Math.max(2, Math.min(7, Math.round(6 - d * 3 + R() * 2 - (type === 'sink' ? 1 : 0))));
      const cols = new Set();
      while (cols.size < n) cols.add(Math.floor(R() * COLS));
      if (this.prevStatic && ![...cols].some((c) => this.prevStatic.has(c))) cols.add([...this.prevStatic][Math.floor(R() * this.prevStatic.size)]);
      this.prevStatic = cols;
      const period = Math.max(2.2, 3.6 - d * 1.0);
      const padsMap = new Map();
      [...cols].forEach((c, i) => padsMap.set(c, {
        rot: R() * 6, flower: R() < 0.15 ? '#ff9fbd' : null,
        frog: R() < 0.22 ? this.frog() : null,
        pickup: R() < 0.05 ? 'dragonfly' : null,
        phase: R() * period, period,
      }));
      for (const pd of padsMap.values()) if (pd.frog) pd.pickup = null;
      return { type, pads: padsMap };
    }
    this.prevStatic = null;
    this.dir *= -1;
    const speed = Math.min(2.4, (0.6 + R() * 0.5) * (1 + d * 0.75)) * this.dir;
    const items = [];
    let x = -3 + R() * 2;
    while (x < COLS + 2) {
      const len = type === 'log' ? 2 + Math.floor(R() * (d > 0.6 ? 2 : 3)) : R() < 0.25 ? 2 : 1;
      const gap = (type === 'log' ? 2 : 1) + Math.floor(R() * 2 + d * 1.4);
      const it = { x, len, rot: R() * 6, flower: R() < 0.2 ? '#ffd1e0' : null, frog: null, frogOff: Math.floor(R() * len), pickup: null, pickOff: 0 };
      if (R() < 0.22) it.frog = this.frog();
      else if (R() < 0.05) { it.pickup = 'dragonfly'; it.pickOff = Math.floor(R() * len); }
      items.push(it);
      x += len + gap;
    }
    return driftRow(type === 'log' ? 'log' : 'pad', speed, items);
  }

  kiss(f, x, r) {
    this.kisses++;
    this.combo++;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const mult = 1 + 0.5 * Math.min(this.combo - 1, 8);
    let pts = Math.round(25 * mult);
    if (f.g.golden) { pts += 250; this.golden++; this.pond.say('✨ Golden frog! ✨', x, r, 1.6); }
    this.add(pts, x, r, f.g.golden ? '#ffe066' : '#ffd1e0');
    if (this.combo > 1) { audio.combo(this.combo); this.ui.combo(mult); }
  }

  add(n, x, r, col) {
    this.score += n;
    if (x !== undefined) this.pond.floatText('+' + n, x, r, col || '#fff');
    this.hud();
  }

  loseHeart() {
    if (this.over) return;
    this.hearts--;
    this.combo = 0;
    audio.heartLost();
    this.hud();
    if (this.hearts <= 0) {
      this.over = true;
      setTimeout(() => { audio.gameOver(); this.onGameOver(this.result()); }, 1100);
    }
  }

  result() {
    return { score: this.score, kisses: this.kisses, golden: this.golden, dragonflies: this.dragonflies, distance: this.maxRow, bestCombo: this.bestCombo, splashes: this.splashes, duration: Math.round(this.time) };
  }

  hud() { if (this.ui) this.ui.hud({ score: this.score, hearts: this.hearts, rows: this.maxRow }); }

  update(dt) {
    if (this.paused) return;
    if (!this.over) this.time += dt;
    const p = this.pond;
    if (this.maxRow >= 3 && !this.over) this.creep += Math.min(0.75, 0.2 + this.d * 0.38) * dt;
    this.creep = Math.max(this.creep, p.player.row - 9);
    p.update(dt);
    if (!this.over && p.player.alive && !p.player.hop && p.player.row + 0.6 < p.cam) {
      this.pond.ripple(p.player.x, p.player.row);
      p.splash();
    }
  }
  render(ctx, W, H) { this.pond.render(ctx, W, H); }
}
