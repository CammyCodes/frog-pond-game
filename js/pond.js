// Shared hop-across-the-pond engine used by Story and Endless.
import { audio } from './audio.js';
import { rng, drawAmy, drawFrog, drawPad, drawLog, drawBank, drawWater, drawGoose, drawDragonfly, drawHeart, drawSparkle, roundRect, clamp, TAU } from './art.js';

export const COLS = 9;
const HOP = 0.15;
const LOOP_PAD = 3;

export class Pond {
  constructor(opts) {
    this.getRowFn = opts.getRow; // (r) => row
    this.minRow = 0;
    this.t = 0;
    this.player = { x: 4, row: 0, hop: null, alive: true, invuln: 0, dead: 0, pucker: 0, queued: null };
    this.lastSafe = { x: 4, row: 0 };
    this.cam = -3;
    this.camOffset = 3;
    this.particles = [];
    this.bubbles = [];
    this.look = opts.look || {};
    this.hooks = opts.hooks || {};
    this.frozen = false;
    this.shake = 0;
  }
  row(r) { return this.getRowFn(r); }

  // ------------------------------------------------ input
  hop(dx, dr) {
    const p = this.player;
    if (this.frozen || !p.alive) return;
    if (p.hop) { if (p.hop.t > HOP * 0.45) p.queued = [dx, dr]; return; }
    const r1 = p.row + dr;
    if (r1 < this.minRow) return;
    if (this.hooks.canEnter && !this.hooks.canEnter(r1)) return;
    const target = this.row(r1);
    if (!target) return;
    let x1 = target.type === 'drift' ? p.x + dx : Math.round(p.x) + dx;
    if (x1 < -0.01 || x1 > COLS - 0.99) {
      if (target.type !== 'drift' || dx !== 0) return;
    }
    x1 = clamp(x1, 0, COLS - 1);
    p.hop = { t: 0, x0: p.x, r0: p.row, x1, r1, dx };
    if (dx) p.facing = dx;
    audio.hop();
    this.trail(p.x, p.row);
  }

  // ------------------------------------------------ simulation
  update(dt) {
    this.t += dt;
    const p = this.player;
    // move platforms + geese for visible rows
    for (let r = Math.floor(this.cam) - 2; r < this.cam + 26; r++) {
      const row = this.row(r);
      if (!row) continue;
      if (row.type === 'drift') {
        const L = COLS + LOOP_PAD * 2;
        for (const it of row.items) {
          it.x += row.speed * dt;
          if (it.x > COLS + LOOP_PAD) it.x -= L;
          if (it.x + it.len < -LOOP_PAD) it.x += L;
        }
      } else if (row.geese) {
        for (const gz of row.geese) {
          gz.x += gz.speed * dt;
          if (gz.x > COLS + 1.5) gz.x -= COLS + 3;
          if (gz.x < -1.5) gz.x += COLS + 3;
        }
      }
    }
    if (p.pucker > 0) p.pucker -= dt;
    if (p.invuln > 0) p.invuln -= dt;

    if (!p.alive) {
      p.dead += dt;
      if (p.dead > 0.8) this.respawn();
    } else if (p.hop) {
      const h = p.hop;
      h.t += dt;
      const k = Math.min(1, h.t / HOP);
      p.x = h.x0 + (h.x1 - h.x0) * k;
      if (k >= 1) {
        p.hop = null;
        p.row = h.r1;
        p.x = h.x1;
        this.land();
        if (p.queued && p.alive && !this.frozen) { const [qx, qr] = p.queued; p.queued = null; this.hop(qx, qr); }
        else p.queued = null;
      }
    } else {
      const row = this.row(p.row);
      if (row.type === 'drift') {
        p.x += row.speed * dt;
        if (p.x < -0.45 || p.x > COLS - 0.55) this.splash();
      } else if (row.type === 'sink') {
        const pad = row.pads.get(Math.round(p.x));
        if (pad && sinkState(pad, this.t) >= 1) this.splash();
      }
      if (p.alive && row.geese) this.checkGeese(row);
    }
    // camera
    let target = p.row - this.camOffset;
    if (this.hooks.camTarget) target = this.hooks.camTarget(target);
    this.cam += (target - this.cam) * Math.min(1, dt * 5);
    // frogs leaving
    // particles
    for (const q of this.particles) {
      q.life -= dt;
      q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g || 0) * dt;
      if (q.spin) q.rot += q.spin * dt;
    }
    this.particles = this.particles.filter((q) => q.life > 0);
    for (const b of this.bubbles) b.life -= dt;
    this.bubbles = this.bubbles.filter((b) => b.life > 0);
    if (this.shake > 0) this.shake -= dt;
  }

  checkGeese(row) {
    const p = this.player;
    if (p.invuln > 0) return;
    for (const gz of row.geese) {
      if (Math.abs(gz.x - p.x) < 0.62) {
        audio.honk(); audio.bonk();
        this.shake = 0.3;
        this.burst(p.x, p.row, 'star', 8);
        p.invuln = 1.6;
        if (this.hooks.onBonk) this.hooks.onBonk();
        return;
      }
    }
  }

  land() {
    const p = this.player, row = this.row(p.row);
    audio.land();
    if (row.type === 'bank') {
      p.x = clamp(Math.round(p.x), 0, COLS - 1);
      this.lastSafe = { x: p.x, row: p.row };
      this.meet(row.frogs, row, Math.round(p.x));
      this.collect(row.pickups, Math.round(p.x), p.row);
      if (row.geese) this.checkGeese(row);
    } else if (row.type === 'pads' || row.type === 'sink') {
      const c = Math.round(p.x);
      const pad = row.pads.get(c);
      if (!pad || (row.type === 'sink' && sinkState(pad, this.t) >= 0.85)) return this.splash();
      p.x = c;
      if (row.type === 'pads') this.lastSafe = { x: c, row: p.row };
      if (pad.frog) this.kiss(pad.frog, c, p.row, () => { pad.frog = null; });
      if (pad.pickup) { this.pick(pad.pickup, c, p.row); pad.pickup = null; }
    } else if (row.type === 'drift') {
      const cx = p.x + 0.5;
      const it = row.items.find((i) => cx >= i.x - 0.08 && cx <= i.x + i.len + 0.08);
      if (!it) return this.splash();
      if (it.frog && !it.frog.gone) {
        const fx = it.x + it.frogOff + 0.5;
        if (Math.abs(cx - fx) < 0.75) this.kiss(it.frog, fx - 0.5, p.row, () => { it.frog = null; });
      }
      if (it.pickup && Math.abs(cx - (it.x + it.pickOff + 0.5)) < 0.75) { this.pick(it.pickup, p.x, p.row); it.pickup = null; }
    }
    if (this.hooks.onLand) this.hooks.onLand(p.row, row);
  }

  meet(map, row, c) {
    if (!map) return;
    const f = map.get(c);
    if (f) this.kiss(f, c, this.player.row, () => map.delete(c));
  }
  collect(map, c, r) {
    if (!map) return;
    const k = map.get(c);
    if (k) { map.delete(c); this.pick(k, c, r); }
  }
  pick(kind, x, r) {
    audio.pickup();
    this.burst(x, r, 'spark', 10);
    if (this.hooks.onPickup) this.hooks.onPickup(kind, x, r);
  }

  kiss(frog, x, r, remove) {
    if (frog.kissed || frog.gone) return;
    const p = this.player;
    p.pucker = 0.7;
    frog.kissed = true;
    frog.kissT = this.t;
    frog.remove = remove;
    if (frog.g.special) { if (this.hooks.onSpecial) this.hooks.onSpecial(frog, x, r); return; }
    audio.kiss();
    audio.ribbit(frog.g.croak);
    this.burst(x, r, this.look.trail === 'petals' ? 'petal' : 'heart', frog.g.golden ? 18 : 10);
    if (frog.g.golden) { audio.golden(); this.burst(x, r, 'spark', 16); }
    if (this.hooks.onKiss) this.hooks.onKiss(frog, x, r);
    if (this.hooks.leaveAfterKiss) frog.leaveAt = this.t + 0.9;
  }

  splash() {
    const p = this.player;
    if (!p.alive) return;
    if (p.invuln > 0 && this.hooks.softSplash) { /* still splash */ }
    p.alive = false; p.dead = 0; p.hop = null; p.queued = null;
    audio.splash();
    this.ripple(p.x, p.row);
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI;
      this.particles.push({ kind: 'drop', x: p.x + 0.5, y: p.row + 0.5, vx: Math.cos(a) * 2.5, vy: Math.sin(a) * 3 + 1.5, g: -9, life: 0.7, size: 0.06 + Math.random() * 0.05 });
    }
    if (this.hooks.onSplash) this.hooks.onSplash();
  }

  respawn() {
    const p = this.player;
    const at = this.hooks.respawnAt ? this.hooks.respawnAt(this.lastSafe) : this.lastSafe;
    if (!at) return;
    p.x = at.x; p.row = at.row; p.alive = true; p.invuln = 1.2; p.hop = null;
    this.burst(p.x, p.row, 'spark', 8);
  }

  // ------------------------------------------------ effects (world units: x in cols, y in rows, up = +)
  burst(x, r, kind, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, sp = 0.8 + Math.random() * 1.8;
      this.particles.push({ kind, x: x + 0.5, y: r + 0.9, vx: Math.cos(a) * sp * 0.7, vy: Math.abs(Math.sin(a)) * sp + 0.6, g: kind === 'heart' ? -0.6 : -1.5,
        life: 1 + Math.random() * 0.6, max: 1.6, size: 0.12 + Math.random() * 0.12, rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 6,
        col: ['#ff5c8a', '#ff8fb0', '#ffb3c8', '#e8577a'][i % 4] });
    }
  }
  ripple(x, r) { this.particles.push({ kind: 'ring', x: x + 0.5, y: r + 0.5, vx: 0, vy: 0, life: 0.9, max: 0.9 }); }
  trail(x, r) {
    const kind = { sparkles: 'spark', petals: 'petal', bubbles: 'bubble', stars: 'star' }[this.look.trail] || 'heart';
    for (let i = 0; i < 3; i++) {
      this.particles.push({ kind, x: x + 0.3 + Math.random() * 0.4, y: r + 0.3 + Math.random() * 0.4, vx: (Math.random() - 0.5) * 0.5, vy: 0.4 + Math.random() * 0.4, g: 0,
        life: 0.6 + Math.random() * 0.3, max: 0.9, size: 0.07 + Math.random() * 0.05, rot: Math.random() * TAU, spin: 2, col: '#ff8fb0' });
    }
  }
  say(text, x, r, life = 2.2) { this.bubbles.push({ text, x: x + 0.5, y: r + 1.35, life, max: life }); }
  floatText(text, x, r, col = '#fff') {
    this.particles.push({ kind: 'text', text, x: x + 0.5, y: r + 1, vx: 0, vy: 0.9, g: 0, life: 1.1, max: 1.1, col });
  }

  // ------------------------------------------------ drawing
  render(ctx, W, H, extra = {}) {
    const T = Math.min(W / COLS, H / 11.5) * (this.zoom || 1);
    const x0 = W / 2 - (this.focusX ?? COLS / 2) * T;
    const sh = this.shake > 0 ? (Math.random() - 0.5) * T * 0.12 : 0;
    const V = { T, x0: x0 + sh, H, W, cam: this.cam };
    this.V = V;
    const top = Math.ceil(this.cam + H / T) + 1, bot = Math.floor(this.cam) - 1;
    const sy = (r) => H - (r - this.cam + 1) * T; // top edge of row r
    const sx = (c) => V.x0 + c * T;

    // backgrounds
    for (let r = top; r >= bot; r--) {
      const row = this.row(r);
      const y = sy(r);
      if (!row) { ctx.fillStyle = '#86c95f'; ctx.fillRect(0, y, W, T + 1); continue; }
      if (row.type === 'bank') {
        const above = this.row(r + 1), below = this.row(r - 1);
        drawBank(ctx, 0, y, W, T + 1, r * 977 + 3, this.t, above && above.type !== 'bank', below && below.type !== 'bank');
        if (row.path) { ctx.fillStyle = 'rgba(214,190,140,0.55)'; roundRect(ctx, sx(3.2), y + T * 0.08, T * 2.6, T * 0.84, T * 0.3); ctx.fill(); }
      } else drawWater(ctx, 0, y, W, T + 1, this.t, r * 31 + 7);
    }
    // platforms
    for (let r = top; r >= bot; r--) {
      const row = this.row(r);
      if (!row) continue;
      const y = sy(r);
      if (row.type === 'pads' || row.type === 'sink') {
        for (const [c, pad] of row.pads) {
          const s = row.type === 'sink' ? sinkState(pad, this.t) : 0;
          const wob = row.type === 'sink' && s > 0 && s < 1 ? Math.sin(this.t * 30) * 0.05 : 0;
          drawPad(ctx, sx(c) + T / 2, y + T / 2 + Math.sin(this.t * 1.6 + c) * T * 0.02, T * 0.46, pad.rot + wob, { flower: pad.flower, sink: s });
        }
      } else if (row.type === 'drift') {
        for (const it of row.items) {
          if (row.kind === 'log') drawLog(ctx, sx(it.x) + T * 0.04, y + T * 0.16, it.len * T - T * 0.08, T * 0.68);
          else for (let k = 0; k < it.len; k++) drawPad(ctx, sx(it.x + k) + T / 2, y + T / 2, T * 0.46, it.rot + k, { flower: k === 0 ? it.flower : null });
        }
      }
      if (row.sign) this.drawSign(ctx, sx(row.signCol ?? 7.6), y + T * 0.15, T, row.sign);
    }
    // entities, top rows first so lower ones overlap
    const p = this.player;
    const pr = p.hop ? Math.max(p.hop.r0, p.hop.r1) : p.row;
    for (let r = top; r >= bot; r--) {
      const row = this.row(r);
      if (!row) continue;
      const y = sy(r);
      const frogAt = (f, fx) => this.drawFrogEnt(ctx, f, sx(fx) + T / 2, y + T * 0.5, T);
      if (row.type === 'pads' || row.type === 'sink') for (const [c, pad] of row.pads) {
        if (pad.frog) frogAt(pad.frog, c);
        if (pad.pickup) drawDragonfly(ctx, sx(c) + T / 2, y + T * 0.3, T * 0.8, this.t + c);
      }
      if (row.type === 'drift') for (const it of row.items) {
        if (it.frog) frogAt(it.frog, it.x + it.frogOff);
        if (it.pickup) drawDragonfly(ctx, sx(it.x + it.pickOff) + T / 2, y + T * 0.3, T * 0.8, this.t);
      }
      if (row.type === 'bank') {
        if (row.frogs) for (const [c, f] of row.frogs) frogAt(f, c);
        if (row.pickups) for (const [c] of row.pickups) drawDragonfly(ctx, sx(c) + T / 2, y + T * 0.3, T * 0.8, this.t + c);
        if (row.geese) for (const gz of row.geese) drawGoose(ctx, sx(gz.x) + T / 2, y + T * 0.45, T * 0.9, this.t + gz.x, Math.sign(gz.speed));
      }
      if (extra.drawAt) extra.drawAt(ctx, r, y, V);
      if (r === pr && (p.alive || p.dead < 0.05) && !extra.hidePlayer) this.drawPlayer(ctx, V, sy);
    }
    // particles
    for (const q of this.particles) {
      const px = sx(q.x - 0.5) + T / 2, py = sy(q.y - 1);
      const a = clamp(q.life / (q.max || 1), 0, 1);
      ctx.globalAlpha = q.kind === 'drop' ? 0.85 : a;
      if (q.kind === 'heart') drawHeart(ctx, px, py, q.size * T, q.col);
      else if (q.kind === 'spark') drawSparkle(ctx, px, py, q.size * T * 1.2, '#fff6c8');
      else if (q.kind === 'star') drawSparkle(ctx, px, py, q.size * T * 1.2, '#ffe066');
      else if (q.kind === 'petal') { ctx.save(); ctx.translate(px, py); ctx.rotate(q.rot); ctx.fillStyle = '#ffb6cc'; ctx.beginPath(); ctx.ellipse(0, 0, q.size * T, q.size * T * 0.5, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      else if (q.kind === 'bubble') { ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px, py, q.size * T, 0, TAU); ctx.stroke(); }
      else if (q.kind === 'drop') { ctx.fillStyle = '#d9f6ff'; ctx.beginPath(); ctx.arc(px, py, q.size * T, 0, TAU); ctx.fill(); }
      else if (q.kind === 'ring') {
        const k = 1 - a;
        ctx.strokeStyle = `rgba(230,250,255,${a})`; ctx.lineWidth = 2;
        for (const m of [1, 0.6]) { ctx.beginPath(); ctx.ellipse(px, py, T * (0.2 + k * 0.8) * m, T * (0.1 + k * 0.4) * m, 0, 0, TAU); ctx.stroke(); }
      } else if (q.kind === 'text') {
        ctx.font = `800 ${Math.round(T * 0.42)}px ui-rounded, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(60,20,40,0.6)'; ctx.strokeText(q.text, px, py);
        ctx.fillStyle = q.col; ctx.fillText(q.text, px, py);
      }
      ctx.globalAlpha = 1;
    }
    // garden edges on wide screens (also hide the wrap-around)
    if (V.x0 > 4) this.drawSides(ctx, V, sy, top, bot);
    // speech bubbles
    for (const b of this.bubbles) this.drawBubble(ctx, sx(b.x - 0.5) + T / 2, sy(b.y - 1), T, b);
  }

  drawSides(ctx, V, sy, top, bot) {
    const { T, W, H } = V, w = V.x0;
    const leaves = ['#2d6a4c', '#367a55', '#448d5f', '#285f45', '#3f8458'];
    for (const side of [0, 1]) {
      const x0 = side ? W - w : 0;
      ctx.save();
      ctx.beginPath(); ctx.rect(x0, 0, w, H); ctx.clip();
      const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
      g.addColorStop(side ? 1 : 0, '#1d4536'); g.addColorStop(side ? 0 : 1, '#2b5f47');
      ctx.fillStyle = g; ctx.fillRect(x0, 0, w, H);
      for (let r = top; r >= bot; r--) {
        const R = rng(r * 131 + side * 977 + 5), y = sy(r);
        const n = Math.ceil(w / (T * 0.45));
        for (let k = 0; k < n; k++) {
          const lx = x0 + R() * w, ly = y + R() * T, sz = T * (0.22 + R() * 0.32), an = R() * Math.PI * 2;
          ctx.fillStyle = leaves[Math.floor(R() * leaves.length)];
          ctx.beginPath(); ctx.ellipse(lx, ly, sz, sz * 0.42, an, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(20,60,40,0.35)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(lx - Math.cos(an) * sz * 0.8, ly - Math.sin(an) * sz * 0.8); ctx.lineTo(lx + Math.cos(an) * sz * 0.8, ly + Math.sin(an) * sz * 0.8); ctx.stroke();
        }
        if (R() < 0.55) {
          const fx = x0 + R() * w, fy = y + R() * T, c = ['#ffd6e5', '#ffffff', '#ff9fbd', '#fff2a8', '#d9c8ff'][Math.floor(R() * 5)], fr = T * 0.07;
          ctx.fillStyle = c;
          for (let q = 0; q < 5; q++) { const a = (q / 5) * Math.PI * 2; ctx.beginPath(); ctx.arc(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr, fr * 0.85, 0, Math.PI * 2); ctx.fill(); }
          ctx.fillStyle = '#ffcf3f'; ctx.beginPath(); ctx.arc(fx, fy, fr * 0.6, 0, Math.PI * 2); ctx.fill();
        }
        if (R() < 0.3) {
          const cx = x0 + R() * w, cy = y + R() * T;
          ctx.strokeStyle = '#4f7d3a'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(cx, cy + T * 0.4); ctx.lineTo(cx + T * 0.05, cy - T * 0.3); ctx.stroke();
          ctx.fillStyle = '#7a4e2c'; ctx.beginPath(); ctx.ellipse(cx + T * 0.04, cy - T * 0.18, T * 0.05, T * 0.15, 0.08, 0, Math.PI * 2); ctx.fill();
        }
      }
      // fireflies
      for (let k = 0; k < Math.ceil(w / 60); k++) {
        const R = rng(k * 17 + side * 3);
        const fx = x0 + ((R() * w + Math.sin(this.t * (0.3 + R() * 0.4) + k) * 30) % w + w) % w, fy = ((R() * H - this.t * 8 * (0.5 + R())) % H + H) % H;
        const a = 0.35 + 0.35 * Math.sin(this.t * (1.5 + R() * 2) + k * 2);
        const gg = ctx.createRadialGradient(fx, fy, 0, fx, fy, 9);
        gg.addColorStop(0, `rgba(255,244,170,${a})`); gg.addColorStop(1, 'rgba(255,244,170,0)');
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(fx, fy, 9, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      // soft shadow onto the pond + a fine gold edge
      const ex = side ? W - w : w, dir = side ? -1 : 1;
      const sg = ctx.createLinearGradient(ex, 0, ex + dir * 22, 0);
      sg.addColorStop(0, 'rgba(10,35,25,0.32)'); sg.addColorStop(1, 'rgba(10,35,25,0)');
      ctx.fillStyle = sg; ctx.fillRect(side ? ex - 22 : ex, 0, 22, H);
      ctx.fillStyle = 'rgba(243,220,149,0.55)'; ctx.fillRect(ex - 1, 0, 2, H);
    }
  }

  drawPlayer(ctx, V, sy) {
    const p = this.player, T = V.T;
    let x = V.x0 + p.x * T + T / 2, y, hopK = 0;
    if (p.hop) {
      hopK = Math.min(1, p.hop.t / HOP);
      y = sy(p.hop.r0) + (sy(p.hop.r1) - sy(p.hop.r0)) * hopK + T * 0.82;
    } else y = sy(p.row) + T * 0.82;
    if (p.invuln > 0 && Math.floor(p.invuln * 12) % 2 === 0 && p.alive && !this.hooks.noBlink) return;
    drawAmy(ctx, x, y, T * 1.15, this.t, { outfit: this.look.outfit, tiara: this.look.tiara, hop: hopK, pucker: p.pucker > 0 });
  }

  drawFrogEnt(ctx, f, x, y, T) {
    if (f.gone) return;
    let dy = 0, alpha = 1;
    if (f.leaveAt && this.t > f.leaveAt) {
      const k = (this.t - f.leaveAt) / 0.6;
      if (k >= 1) { f.gone = true; if (f.remove) f.remove(); return; }
      dy = -Math.sin(k * Math.PI) * T * 0.6; x += k * T * 0.8 * (f.dir || 1); alpha = 1 - k * 0.6;
      if (k > 0.9 && !f.splashed) { f.splashed = true; this.particles.push({ kind: 'ring', x: (x - this.V.x0) / T, y: this.cam + (this.V.H - y) / T - 0.5, vx: 0, vy: 0, life: 0.6, max: 0.6 }); }
    }
    const since = f.kissed ? this.t - f.kissT : 99;
    const hopPhase = (this.t * 0.7 + f.g.phase) % 3;
    const squash = since < 0.4 ? Math.sin(since * 25) * 0.4 * (1 - since / 0.4) : hopPhase < 0.25 ? Math.sin(hopPhase / 0.25 * Math.PI) * 0.5 : 0;
    ctx.globalAlpha = alpha;
    const look = clamp(this.player.x - (x - this.V.x0) / T + 0.5, -1, 1);
    drawFrog(ctx, f.g, x, y + dy, T, this.t, { kissed: f.kissed, blush: f.kissed ? Math.max(0.5, 1 - since * 0.3) : 0, squash, happy: f.kissed && since < 1.5, look });
    ctx.globalAlpha = 1;
    if (f.kissed && since < 2.5 && Math.floor(this.t * 3) !== f.lastHeart) {
      f.lastHeart = Math.floor(this.t * 3);
      this.particles.push({ kind: 'heart', x: (x - this.V.x0) / T + (Math.random() - 0.5) * 0.4, y: this.cam + (this.V.H - y) / T + 0.2, vx: 0, vy: 0.8, g: 0, life: 0.9, max: 0.9, size: 0.1, col: '#ff7aa2' });
    }
  }

  drawSign(ctx, x, y, T, text) {
    ctx.save();
    ctx.fillStyle = '#7a5230'; ctx.fillRect(x + T * 0.42, y + T * 0.3, T * 0.1, T * 0.6);
    ctx.font = `700 ${Math.round(T * 0.22)}px ui-rounded, system-ui, sans-serif`;
    const lines = text.split('\n');
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + T * 0.3;
    ctx.fillStyle = '#f6e7c8'; ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 2;
    roundRect(ctx, x + T * 0.47 - w / 2, y, w, T * (0.12 + 0.26 * lines.length), T * 0.08); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5b3a1e'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    lines.forEach((l, i) => ctx.fillText(l, x + T * 0.47, y + T * 0.08 + i * T * 0.26));
    ctx.restore();
  }

  drawBubble(ctx, x, y, T, b) {
    const a = clamp(Math.min(b.life * 3, (b.max - b.life) * 8), 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `700 ${Math.round(T * 0.3)}px ui-rounded, system-ui, sans-serif`;
    const w = Math.min(this.V.W * 0.8, ctx.measureText(b.text).width + T * 0.5), h = T * 0.56;
    const bx = clamp(x - w / 2, 6, this.V.W - w - 6), by = y - h;
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(90,40,60,0.25)'; ctx.lineWidth = 2;
    roundRect(ctx, bx, by, w, h, h / 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - T * 0.1, by + h - 1); ctx.lineTo(x, by + h + T * 0.15); ctx.lineTo(x + T * 0.1, by + h - 1); ctx.fill();
    ctx.fillStyle = '#5a2a40'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.text, bx + w / 2, by + h / 2 + 1, w - T * 0.3);
    ctx.restore();
  }
}

// 0 = up, 0..1 = warning wobble, >=1 = under water
export function sinkState(pad, t) {
  const ph = ((t + pad.phase) % pad.period) / pad.period;
  if (ph < 0.58) return 0;
  if (ph < 0.75) return (ph - 0.58) / 0.17 * 0.8;
  if (ph < 0.95) return 1;
  return 1 - (ph - 0.95) / 0.05;
}

// helpers for building rows
export function frogEnt(g) { return { g, kissed: false, dir: Math.random() < 0.5 ? -1 : 1 }; }
export function driftRow(kind, speed, items) { return { type: 'drift', kind, speed, items }; }
