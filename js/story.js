// Story mode: three short ponds, lots of frogs (none are princes), then the last frog... is Ethan.
import { Pond, COLS, frogEnt, driftRow } from './pond.js';
import { makeFrog, drawEthan, drawHeart, drawSparkle, roundRect, easeInOut, TAU } from './art.js';
import { audio } from './audio.js';

export const FINAL = 20;

const LINES = [
  'Ribbit? 😳', 'Sorry, just a frog!', 'Mwah right back!', 'Not a prince… but thank you', '*blushes in green*',
  "I'm Gary. Just Gary.", 'Keep hopping, Your Highness!', 'Wrong frog, sorry 💚', 'Ribbit (that means wow)',
  'The prince is further on 👀', "I'm telling my mum about this", '10/10 kiss. Still a frog.',
];

let seedN = 100;
const F = (opts) => frogEnt(makeFrog(seedN++ * 31 + 7, opts));
const pads = (cols, extra = {}) => ({ type: 'pads', pads: new Map(cols.map((c, i) => [c, { rot: c * 1.3 + i, flower: extra.flowers && extra.flowers.includes(c) ? '#ff9fbd' : null, frog: extra.frog === c ? F(extra.frogOpts) : null }])) });
const bank = (extra = {}) => ({ ...extra, type: 'bank', frogs: new Map(extra.frogs || []) });
function spaced(len, gap, frogAt = -1, flower) {
  const items = [];
  let k = 0;
  for (let x = -3; x < COLS + 3 - len + 1; x += len + gap, k++) items.push({ x, len, rot: k * 2.1, flower: flower && k % 2 ? '#ffd1e0' : null, frog: k === frogAt ? F() : null, frogOff: Math.floor(len / 2) });
  return items;
}

export function buildStory() {
  seedN = 100;
  const rows = [];
  rows[0] = bank({ path: true, sign: 'Pond 1\nLily Lane', signCol: 6.6 });
  rows[1] = pads([2, 3, 4, 5, 6], { frog: 4, flowers: [2] });
  rows[2] = pads([3, 4, 5]);
  rows[3] = pads([1, 2, 3, 4, 5], { frog: 2, flowers: [5] });
  rows[4] = pads([2, 4, 6]);
  rows[5] = pads([3, 4, 5, 6, 7], { frog: 6 });
  rows[6] = pads([4, 5, 6], { flowers: [4] });
  rows[7] = bank({ frogs: [[1, F({ shape: 'chunky' })]], sign: 'Pond 2\nDrifting Pads', signCol: 6.6, banner: 'Pond 2 · Drifting Pads' });
  rows[8] = driftRow('pad', 0.6, spaced(1, 2, -1, true));
  rows[9] = driftRow('log', -0.5, spaced(3, 2, 1));
  rows[10] = bank({});
  rows[11] = driftRow('pad', 0.7, spaced(1, 2, 2));
  rows[12] = driftRow('log', 0.5, spaced(3, 2));
  rows[13] = driftRow('pad', -0.65, spaced(1, 2, 3, true));
  rows[14] = bank({ sign: 'Pond 3\nThe Far Bank', signCol: 6.6, banner: 'Pond 3 · The Far Bank' });
  rows[15] = pads([1, 2, 4, 5, 7, 8], { frog: 5, frogOpts: { shape: 'tiny' } });
  rows[16] = driftRow('log', -0.45, spaced(4, 2));
  rows[17] = pads([2, 3, 4, 6, 7], { frog: 3, frogOpts: { shape: 'wide' } });
  rows[18] = driftRow('pad', 0.55, spaced(1, 2, 2));
  rows[19] = { ...pads([2, 3, 4, 5, 6], { flowers: [2, 6] }), banner: 'Wait… that frog looks different 👀' };
  rows[FINAL] = bank({ frogs: [[4, F({ special: true, colour: { body: '#5fbf4a', dark: '#3e8c32', belly: '#eaf6bd' }, shape: 'round' })]] });
  return rows;
}

export class Story {
  constructor({ look, gift, ui, demo }) {
    this.rows = buildStory();
    this.ui = ui;
    this.gift = gift || {};
    this.kisses = 0;
    this.lineIx = 0;
    this.cut = null;
    this.shownBanner = new Set();
    const deco = bank({});
    this.pond = new Pond({
      getRow: (r) => (r < 0 ? deco : r > FINAL ? deco : this.rows[r]),
      look,
      hooks: {
        canEnter: (r) => r <= FINAL,
        onKiss: (f, x, r) => {
          this.kisses++;
          this.pond.say(LINES[this.lineIx++ % LINES.length], x, r);
          if (this.ui) this.ui.hud({ kisses: this.kisses });
        },
        onSpecial: (f, x, r) => this.startCut(f),
        onLand: (r, row) => {
          if (row.banner && !this.shownBanner.has(r)) { this.shownBanner.add(r); if (this.ui) this.ui.toast(row.banner); }
        },
        onSplash: () => { if (this.ui && !this.splashed) { this.splashed = true; this.ui.toast("Splash! Don't worry, try again 💦"); } },
        camTarget: (t) => (this.cut ? FINAL + 0.6 - 0.45 * (this.pond.V ? this.pond.V.H / this.pond.V.T : 10) : Math.min(t, FINAL - 6)),
      },
    });
    this.pond.minRow = 0;
    if (demo) this.pond.frozen = true;
  }

  startCut(frog) {
    const p = this.pond;
    p.frozen = true;
    this.cut = { t: 0, frog, swapped: false, talked: false };
    audio.stopMusic();
    audio.magic();
  }

  update(dt) {
    this.pond.update(dt);
    const c = this.cut;
    if (!c) return;
    const p = this.pond, pl = p.player;
    c.t += dt;
    const z = easeInOut(Math.min(1, c.t / 1.8));
    p.zoom = 1 + 0.75 * z;
    p.focusX = 4.5 - 0.2 * z;
    // Amy steps aside so the frog has room
    if (c.t < 0.5) pl.x = 4 - 0.75 * (c.t / 0.5);
    pl.pucker = c.t < 1.3 ? 0.2 : 0;
    // hearts swirl round the frog
    if (c.t < 1.3) {
      const a = c.t * 9;
      for (let k = 0; k < 2; k++) {
        const an = a + k * Math.PI;
        p.particles.push({ kind: k ? 'heart' : 'spark', x: 4.5 + Math.cos(an) * 0.7, y: FINAL + 0.6 + Math.sin(an) * 0.4, vx: 0, vy: 0.6, g: 0, life: 0.7, max: 0.7, size: 0.13, col: '#ff5c8a' });
      }
    }
    if (c.t > 1.35 && !c.swapped) {
      c.swapped = true;
      c.frog.gone = true;
      audio.poof();
      for (let k = 0; k < 40; k++) {
        const an = Math.random() * TAU, sp = 1 + Math.random() * 2.5;
        p.particles.push({ kind: k % 3 ? 'spark' : 'heart', x: 4.7, y: FINAL + 0.9, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, g: -1, life: 1.4, max: 1.4, size: 0.13, col: '#ff8fb0' });
      }
    }
    if (c.t > 2.4 && !c.music) { c.music = true; audio.playMusic('romance'); }
    if (c.t > 2.8 && !c.talked) {
      c.talked = true;
      const lines = this.gift.ethanLines && this.gift.ethanLines.length ? this.gift.ethanLines : [
        'Hey you 😊', 'Turns out the prince was me all along.', 'Thanks for kissing every frog in the kingdom to find me.', "Now... I've got a present for you, Amy 🎁"];
      if (this.ui) this.ui.dialogue('Ethan', lines, () => this.ui.openGift(this.kisses));
    }
  }

  render(ctx, W, H) {
    const c = this.cut;
    this.pond.render(ctx, W, H, {
      drawAt: (cx, r, y, V) => {
        if (r === FINAL + 3) drawCastle(cx, V.x0 + 4.5 * V.T, y + V.T, V.T, this.pond.t);
        if (r !== FINAL || !c || !c.swapped) return;
        const k = Math.min(1, (c.t - 1.35) / 0.5);
        cx.save();
        cx.globalAlpha = k;
        drawEthan(cx, V.x0 + 4.85 * V.T, y + V.T * 0.82, V.T * 1.17, this.pond.t, { look: this.gift.prince, wave: c.t > 2 && c.t < 3.2 });
        cx.restore();
        if (c.t > 2) {
          const hy = y - V.T * 0.85 + Math.sin(this.pond.t * 3) * 4;
          drawHeart(cx, V.x0 + 4.35 * V.T, hy, V.T * 0.16, '#ff5c8a');
        }
      },
    });
    if (c) {
      // white flash at the moment of the swap
      const f = c.t < 1.35 ? Math.max(0, (c.t - 0.9) / 0.45) : Math.max(0, 1 - (c.t - 1.35) / 0.6);
      if (f > 0) { ctx.fillStyle = `rgba(255,250,240,${f})`; ctx.fillRect(0, 0, W, H); }
      if (c.t > 1.35) {
        for (let i = 0; i < 5; i++) drawSparkle(ctx, (W * (i + 0.5)) / 5 + Math.sin(this.pond.t + i) * 20, H * 0.18 + Math.cos(this.pond.t * 1.3 + i) * 14, 6 + 4 * Math.sin(this.pond.t * 3 + i), 'rgba(255,240,200,0.9)');
      }
    }
  }
}

// a little pastel castle on the hill behind the far bank
function drawCastle(ctx, cx, base, T, t) {
  ctx.save();
  ctx.translate(cx, base);
  const u = T / 40;
  ctx.scale(u, u);
  ctx.fillStyle = 'rgba(60,90,40,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 2, 90, 10, 0, 0, TAU); ctx.fill();
  const wall = '#fbeee6', shade = '#efd9cf', roof = '#f39bb6', roofDk = '#d9789a';
  // side towers
  for (const sx of [-1, 1]) {
    ctx.fillStyle = shade; ctx.fillRect(sx * 52 - 13, -78, 26, 78);
    ctx.fillStyle = wall; ctx.fillRect(sx * 52 - 13, -78, 22, 78);
    ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(sx * 52 - 17, -78); ctx.lineTo(sx * 52, -112); ctx.lineTo(sx * 52 + 17, -78); ctx.closePath(); ctx.fill();
    ctx.fillStyle = roofDk; ctx.beginPath(); ctx.moveTo(sx * 52, -112); ctx.lineTo(sx * 52 + 17, -78); ctx.lineTo(sx * 52 + 5, -78); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8fc1e3'; roundRect(ctx, sx * 52 - 4, -60, 8, 13, 4); ctx.fill();
    ctx.strokeStyle = '#b08a5a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(sx * 52, -112); ctx.lineTo(sx * 52, -126); ctx.stroke();
    ctx.fillStyle = '#ff6f9c'; ctx.beginPath(); ctx.moveTo(sx * 52, -126); ctx.lineTo(sx * 52 + 12 + Math.sin(t * 4 + sx) * 2, -122); ctx.lineTo(sx * 52, -118); ctx.fill();
  }
  // keep
  ctx.fillStyle = shade; ctx.fillRect(-40, -96, 80, 96);
  ctx.fillStyle = wall; ctx.fillRect(-40, -96, 74, 96);
  for (let i = 0; i < 5; i++) { ctx.fillStyle = wall; ctx.fillRect(-40 + i * 17, -106, 11, 12); }
  ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(-22, -106); ctx.lineTo(0, -150); ctx.lineTo(22, -106); ctx.closePath(); ctx.fill();
  ctx.fillStyle = roofDk; ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(22, -106); ctx.lineTo(8, -106); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4c542'; ctx.beginPath(); ctx.arc(0, -150, 4, 0, TAU); ctx.fill();
  // door + windows
  ctx.fillStyle = '#b07a52'; ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(-13, -26); ctx.arc(0, -26, 13, Math.PI, 0); ctx.lineTo(13, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8fc1e3';
  for (const wx of [-22, 22]) { roundRect(ctx, wx - 5, -70, 10, 16, 5); ctx.fill(); }
  drawHeart(ctx, 0, -80, 7, '#ff7aa2');
  ctx.restore();
}
