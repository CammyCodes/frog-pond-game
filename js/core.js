// Engine: units, sprites, scenes, particles, save data.
import { play } from './sound.js';
export const $ = (s) => document.querySelector(s);
export const stage = $('#stage'), bg = $('#bg'), fx = $('#fx');
export let U = 1, HU = 700; // px per unit; stage height in units (width is always 390)
export const rnd = (a, b) => a + Math.random() * (b - a);
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function size() {
  const w = innerWidth, h = innerHeight;
  U = Math.min(w / 390, h / 640); HU = h / U;
  document.documentElement.style.setProperty('--u', U + 'px');
  const d = Math.min(devicePixelRatio || 1, 2);
  fx.width = w * d; fx.height = h * d; fx.getContext('2d').setTransform(d, 0, 0, d, 0, 0);
}
size();
// Resizing (rotate, toolbar, desktop window) keeps the scene: everything is laid out in units.
addEventListener('resize', size);

// ---- save (this device only)
const KEY = 'frog-party';
export const save = { skin: 'glitters', done: {}, best: {}, seen: false, ended: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* private mode */ }
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* fine */ } };

// ---- scenes
export let scene = null;
export function newScene(back = 'day', water = null) {
  if (scene) { scene.alive = false; scene.cleanup.forEach((f) => f()); const o = scene.el; o.classList.add('out'); o.style.pointerEvents = 'none'; setTimeout(() => o.remove(), 240); }
  bg.className = back; setWater(water, back);
  const el = document.createElement('div'); el.className = 'scene'; stage.append(el);
  const s = { el, alive: true, cleanup: [] };
  s.wait = (ms) => new Promise((r) => setTimeout(() => s.alive && r(), ms));
  s.loop = (f) => { let last = performance.now(), t = 0; const go = (n) => { if (!s.alive) return; const dt = Math.min((n - last) / 1000, .05); last = n; t += dt; if (f(dt, t) !== false) requestAnimationFrame(go); }; requestAnimationFrame(go); };
  s.every = (ms, f) => { const i = setInterval(() => s.alive && f(), ms); s.cleanup.push(() => clearInterval(i)); return () => clearInterval(i); };
  s.on = (t, e, f) => { t.addEventListener(e, f); s.cleanup.push(() => t.removeEventListener(e, f)); };
  scene = s; return s;
}
function setWater(from, back) {
  bg.innerHTML = '';
  if (from == null) return;
  const cols = back === 'night' ? ['#8f83dc', '#7a6fcc', '#665bb8'] : ['#a9e3f0', '#8fd6e8', '#74c9e0'];
  cols.forEach((c, i) => {
    let p = 'M0,26'; for (let x = 0; x < 2400; x += 80) p += `q20,-22 40,0t40,0`;
    const d = document.createElement('div'); d.className = 'wave'; d.style.top = (from + i * (100 - from) / 3) + '%';
    d.innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMinYMin slice"><path d="${p}V2000H0Z" fill="${c}"/></svg>`; bg.append(d);
  });
}

// ---- elements, all in units
export function el(cls, x, y, w, html = '', parent = scene.el, tag = 'div') {
  const e = document.createElement(tag); e.className = 'el ' + cls; e.innerHTML = html;
  if (x != null) e.style.left = `calc(var(--u)*${x})`; if (y != null) e.style.top = `calc(var(--u)*${y})`; if (w != null) e.style.width = `calc(var(--u)*${w})`;
  parent.append(e); return e;
}
export function btn(text, y, f, cls = '', parent = scene.el) {
  const b = el('', null, y, null, text, parent, 'button'); b.className = 'btn ' + cls;
  b.onclick = (e) => { e.stopPropagation(); play('tap'); f(e); }; return b;
}
export const txt = (html, y, fs, col = '', parent = scene.el) => { const e = el('', 0, y, 390, html, parent); e.className = 't'; e.style.fontSize = `calc(var(--u)*${fs})`; if (col) e.style.color = col; return e; };

const RATIO = { f: 128 / 108, w: 128 / 108, amy: 172 / 112, ethan: 172 / 112, 't-pad': 60 / 120, 't-lily': 64 / 120, 't-tub': 116 / 244, 't-cloud': 74 / 128, 't-reed': 152 / 82, 't-lantern': 1.5, 't-sponge': 58 / 76, 't-shower': 68 / 86, 't-fly': 52 / 56 };
const ratio = (n) => RATIO[n] ?? RATIO[n.split('-')[0]] ?? 1;
/** Sprite with its feet (bottom centre) at x,y. */
export function spr(name, x, y, w, cls = '', parent = scene.el) {
  const e = document.createElement('div'); e.className = 'spr ' + cls; e.innerHTML = `<div><img alt="" draggable="false"></div>`; parent.append(e);
  const img = e.querySelector('img'), s = { el: e, img, x, y, w, name: '' };
  s.set = (n) => { if (n !== s.name) { s.name = n; img.src = `img/${n}.webp`; } return s; };
  s.pos = (nx, ny) => { s.x = nx; s.y = ny; const h = w * ratio(s.name); e.style.left = `calc(var(--u)*${(nx - w / 2).toFixed(2)})`; e.style.top = `calc(var(--u)*${(ny - h * .92).toFixed(2)})`; return s; };
  s.anim = (c) => { e.classList.remove('squish', 'jump', 'shake'); void e.offsetWidth; e.classList.add(c); clearTimeout(s._a); s._a = setTimeout(() => e.classList.remove(c), 620); return s; };
  s.z = (z) => { e.style.zIndex = z; return s; };
  s.tap = (f) => { e.classList.add('tap'); e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); f(ev); }); return s; };
  s.face = (n, ms = 700) => { const old = s.base || s.name; s.base = old; s.set(n); clearTimeout(s._f); s._f = setTimeout(() => s.set(s.base), ms); return s; };
  s.move = (nx, ny, ms, ease = 'ease-out', arc = 0) => new Promise((r) => { const x0 = s.x, y0 = s.y, t0 = performance.now(), sc = scene; const E = ease === 'linear' ? (k) => k : ease === 'ease-in' ? (k) => k * k : (k) => 1 - (1 - k) ** 2.4; const go = (n) => { if (!sc.alive) return; const k = Math.min(1, (n - t0) / ms), q = E(k); s.pos(x0 + (nx - x0) * q, y0 + (ny - y0) * q - arc * 4 * k * (1 - k)); k < 1 ? requestAnimationFrame(go) : r(); }; requestAnimationFrame(go); });
  s.set(name).pos(x, y); e.style.width = `calc(var(--u)*${w})`; return s;
}
/** Pointer position in stage units. */
export const pt = (e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) / U, (e.clientY - r.top) / U]; };
/** A frog that reacts when poked. */
export const LINES = {
  berry: ['I am a fruit.', 'Do not eat me.', 'Berry pleased to meet you'], toast: ['Warm.', 'Butter me up', 'I am the toast host.'],
  boba: ['*slurp*', 'Shake me. Actually don’t.', 'Mostly tapioca'], shroomie: ['I pay no rent', 'This hat is my house', 'Fun guy!'],
  ribbs: ['Howdy.', 'This pond ain’t big enough', 'Yeehaw, quietly'], snoozle: ['five more minutes', 'zzz… what… zzz', 'I am awake. (lie)'],
  buzz: ['I am not a bee.', 'bzz. I mean ribbit.', 'No further questions'], croak: ['Peasant.', 'Moisturise me.', 'My other pond is a lake'],
  sprout: ['I grew 1mm!', 'Water me pls', 'Leaf me alone. Joking!'], santa: ['Ho ho hop', 'Wrong job, right hat', 'You’re on the nice list'],
};
export function bubble(text, x, y, ms = 1500, parent = scene.el) {
  const b = el('', null, null, null, text, parent); b.className = 'bub mini'; const sc = scene;
  requestAnimationFrame(() => { const w = b.offsetWidth / U, l = clamp(x - w / 2, 6, 384 - w); b.style.left = `calc(var(--u)*${l})`; b.style.top = `calc(var(--u)*${y - b.offsetHeight / U - 12})`; b.style.setProperty('--tx', `${clamp((x - l) / w * 100, 14, 86)}%`); });
  if (ms) setTimeout(() => sc.alive && b.remove(), ms); return b;
}
export function pokable(s, id) {
  let last; return s.tap(() => { s.anim(pick(['squish', 'jump'])); play('ribbit', { rate: rnd(.8, 1.35) }); s.face(`f-${id}-${pick(['h', 'o'])}`, 900); burst(s.x, s.y - s.w * .8, 'heart', 3); last?.remove(); last = bubble(pick(LINES[id]), s.x, s.y - s.w * 1.02); });
}

// ---- particles
const P = []; const g = fx.getContext('2d'); let running = false;
const COL = ['#ff7fa8', '#ffc93c', '#a98bea', '#8fdc83', '#74c9e0', '#ffb26b'];
export function burst(x, y, kind = 'heart', n = 8, o = {}) {
  const r = stage.getBoundingClientRect(), X = r.left + x * U, Y = r.top + y * U;
  for (let i = 0; i < n; i++) { const a = o.up ? rnd(-2.6, -.5) : rnd(0, 6.28), v = rnd(60, 230) * (o.v || 1) * U; P.push({ x: X, y: Y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (kind === 'drop' ? 60 : 90) * U, k: kind, s: rnd(5, 11) * (o.s || 1) * U, r: rnd(0, 6), vr: rnd(-6, 6), t: 0, l: rnd(.6, 1.1) * (o.l || 1), c: o.c || pick(COL) }); }
  if (P.length > 420) P.splice(0, P.length - 420);
  if (!running) { running = true; let last = performance.now(); const f = (now) => { const dt = Math.min((now - last) / 1000, .05); last = now; g.clearRect(0, 0, innerWidth, innerHeight); for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t > p.l) { P.splice(i, 1); continue; } const gr = p.k === 'heart' ? -40 : p.k === 'bub' ? -120 : p.k === 'star' ? 90 : 330; p.vy += gr * U * dt; p.vx *= 1 - 1.4 * dt; p.vy *= 1 - 1.1 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; draw(p); } if (P.length) requestAnimationFrame(f); else { running = false; g.clearRect(0, 0, innerWidth, innerHeight); } }; requestAnimationFrame(f); }
}
function draw(p) {
  const s = p.s; g.save(); g.translate(p.x, p.y); g.globalAlpha = Math.min(1, (p.l - p.t) * 4); g.fillStyle = p.c;
  if (p.k === 'heart') { g.rotate(Math.sin(p.r) * .3); g.beginPath(); g.moveTo(0, s); g.bezierCurveTo(-s * 1.7, -s * .2, -s, -s * 1.3, 0, -s * .55); g.bezierCurveTo(s, -s * 1.3, s * 1.7, -s * .2, 0, s); g.fillStyle = p.c === COL[3] || p.c === COL[4] ? '#ff9fc0' : p.c; g.lineWidth = s * .5; g.strokeStyle = '#fff'; g.stroke(); g.fill(); }
  else if (p.k === 'star') { g.rotate(p.r); g.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? s * .35 : s * 1.25; g.lineTo(Math.cos(i * .785) * q, Math.sin(i * .785) * q); } g.closePath(); g.fill(); }
  else if (p.k === 'bub') { g.beginPath(); g.arc(0, 0, s, 0, 7); g.fillStyle = '#ffffffaa'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#bfe6f3'; g.stroke(); }
  else if (p.k === 'drop') { g.beginPath(); g.arc(0, 0, s * .6, 0, 7); g.fillStyle = '#d8f4fc'; g.fill(); }
  else { g.rotate(p.r); g.scale(1, Math.cos(p.r * 2)); g.fillRect(-s * .8, -s * .45, s * 1.6, s * .9); }
  g.restore();
}
export async function confetti(times = 5) { const s = scene; for (let i = 0; i < times && s.alive; i++) { burst(rnd(30, 360), rnd(20, HU * .4), 'conf', 34, { v: 1.5, l: 2.2 }); await new Promise((r) => setTimeout(r, 260)); } }

/** Dialogue: tap to continue. lines = [[sprite, text], ...] */
export async function talk(sp, lines, o = {}) {
  const s = scene, y = o.y ?? sp.y - sp.w * ratio(sp.name) * .95; const v = el('', null, null, null); v.style.cssText = 'inset:-100vh -100vw;z-index:19;cursor:pointer';
  for (const line of lines) {
    const [face, text] = Array.isArray(line) ? line : [null, line];
    if (face) sp.set(face); sp.anim(pick(['squish', 'jump'])); play(o.voice || 'ribbit', { rate: rnd(.85, 1.15) });
    const b = el('', 28, 0, 334, `${text}<small>tap</small>`); b.className = 'bub pop'; b.style.pointerEvents = 'none'; b.style.top = `calc(var(--u)*${y - b.offsetHeight / U})`; b.style.setProperty('--tx', `${clamp((sp.x - 28) / 334 * 100, 12, 88)}%`);
    await s.wait(260); await new Promise((r) => { const go = () => { v.onpointerdown = null; removeEventListener('keydown', key); r(); }; const key = (e) => (e.key === ' ' || e.key === 'Enter') && go(); v.onpointerdown = go; s.on(window, 'keydown', key); });
    b.remove();
  }
  v.remove();
}
