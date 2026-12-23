// Amy & the Frog Party: title, wardrobe, map, finale.
import { $, scene, newScene, el, spr, btn, txt, talk, bubble, burst, confetti, pokable, pt, rnd, pick, HU, U, save, store } from './core.js';
import { preload, unlock, play, song, duck, toggle } from './sound.js';
import { GAMES, WEARS } from './games.js';

const SKINS = [['glitters', 'Glitters', 'The Taylor outfit. Fringe, boots, everything.'], ['princess', 'Princess', 'Classic. Pink. Extremely crowned.'], ['stripes', 'Stripes', 'The good shirt.'], ['berry', 'Berry', 'Berry approves of this one.'], ['snow', 'Snow', 'Ho ho hop.']];
const amyS = (p = 'idle') => `amy-${save.skin}-${p}`;
let gift = {};
const filled = (v) => v && !/NEEDS TO BE/i.test(v);
const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const quit = () => { const b = el('', 12, null, null, '✕', scene.el, 'button'); b.className = 'rnd'; b.style.left = 'calc(var(--u)*12)'; b.style.top = 'calc(var(--u)*12 + env(safe-area-inset-top))'; b.setAttribute('aria-label', 'Back to the pond'); b.onclick = () => { play('tap'); map(); }; };
function amySprite(x, y, w, cls = 'bob') { const a = spr(amyS(), x, y, w, cls); return a.tap(() => { a.base = amyS(); a.face(amyS('happy'), 800).anim('jump'); play('giggle'); burst(x, y - w, save.skin === 'glitters' ? 'star' : 'heart', 8); }); }

// ---------------------------------------------------------------- title
function title() {
  const s = newScene('day', 52); song('party');
  spr('t-cloud', 70, 90, 110, 'float'); spr('t-cloud', 330, 130, 84, 'float');
  const l = el('', null, 92, null, '<div style="font-size:calc(var(--u)*70)">Amy</div><div style="font-size:calc(var(--u)*29);color:#a07be0;margin:.12em 0">&amp; the</div><div style="font-size:calc(var(--u)*56)">Frog Party</div>'); l.className = 'logo pop';
  const y = HU * .62; const put = (id, x, yy, w) => { spr('t-pad', x, yy + w * .16, w * 1.3); pokable(spr(`f-${id}-n`, x, yy, w, 'bob'), id); };
  put('shroomie', 80, y - 26, 86); put('toast', 312, y - 22, 88); put('buzz', 52, y + 96, 80); put('berry', 336, y + 100, 90);
  spr('t-lily', 195, y + 82, 200); amySprite(195, y + 60, 128);
  btn('Play!', HU - 96, () => (save.seen ? map() : wardrobe(true)), 'beat').style.zIndex = 9;
  const c = el('', 0, HU - 26, 390, 'credits', s.el, 'button'); c.className = 'el'; c.style.cssText += 'font-size:calc(var(--u)*13);opacity:.75;text-align:center'; c.onclick = credits;
}
function credits() {
  const v = el('veil', null, null, null), c = el('card', null, 150, null, '<h2>Credits</h2><p style="font-size:calc(var(--u)*15)">Made for Amy by Ethan, with some help.<br>Idea by Mags.<br><br>Music: “Daily Beetle”, “Fluffing a Duck” and “Somewhere Sunny” by Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0<br>creativecommons.org/licenses/by/4.0<br>(shortened and looped)<br><br>Sounds: CC0 recordings from OpenGameArt.org</p>'); v.onclick = c.onclick = () => { v.remove(); c.remove(); };
}

// ---------------------------------------------------------------- wardrobe
function wardrobe(first) {
  const s = newScene('lilac'); let i = Math.max(0, SKINS.findIndex((k) => k[0] === save.skin)); const y = HU * .64;
  txt(first ? 'Party tonight!<br>What are you wearing?' : 'Wardrobe', 66, first ? 28 : 34, '#8d6bd0'); spr('t-pad', 195, y + 30, 290); const a = amySprite(195, y, 214); const nm = txt('', y + 44, 36, '#e0609a'), ds = txt('', y + 86, 17);
  const show = () => { const k = SKINS[i]; save.skin = k[0]; store(); a.base = null; a.set(amyS()).anim('jump'); nm.textContent = k[1]; ds.textContent = k[2]; burst(195, y - 150, k[0] === 'glitters' ? 'star' : 'heart', 20, { v: 1.3 }); play(k[0] === 'glitters' ? 'ting' : 'paper'); };
  const arrow = (t, x, d) => { const b = el('', x, y - 150, null, t, s.el, 'button'); b.className = 'rnd'; b.style.fontSize = 'calc(var(--u)*30)'; b.setAttribute('aria-label', d < 0 ? 'Previous outfit' : 'Next outfit'); b.onclick = () => { i = (i + d + SKINS.length) % SKINS.length; show(); }; }; arrow('‹', 14, -1); arrow('›', 332, 1);
  s.every(420, () => save.skin === 'glitters' && burst(195 + rnd(-60, 60), y - rnd(20, 230), 'star', 1, { v: .2, c: pick(['#fff', '#cfe0ff', '#ffe9a8']) }));
  btn(first ? 'Wear this!' : 'Done', HU - 78, () => (first ? intro() : map())); show();
}

// ---------------------------------------------------------------- intro
async function intro() {
  newScene('day', 50); const y = HU * .72; spr('t-pad', 110, y + 22, 190); spr('t-lily', 300, y + 40, 150); const t = spr('f-toast-n', 110, y, 150, 'bob'); const a = amySprite(300, y + 20, 108); a.set(amyS('idle'));
  await talk(t, [['f-toast-h', 'Amy! You made it to the Frog Party!'], ['f-toast-n', 'I am Sir Toast. I’m in charge, because of the toast.'], ['f-toast-o', 'Big news. One frog in this pond is secretly a <span style="color:#e0609a">prince</span>.'], ['f-toast-s', 'We tried kissing everybody to find him. It was a long afternoon.'], ['f-toast-n', 'So! Win our six party games and we’ll tell you everything we know.']]);
  save.seen = true; store(); map();
}

// ---------------------------------------------------------------- the pond (map)
const ORDER = ['tower', 'bath', 'flies', 'choir', 'dress', 'kiss'];
function map(justWon) {
  const s = newScene('day', 13); song('party'); const n = ORDER.filter((k) => save.done[k]).length; const h = el('', null, null, null, `Clues ${n} / 6`, s.el, 'button'); h.className = 'hud'; h.onclick = clues;
  const top = 178, gap = (HU - 330) / 2.25;
  ORDER.forEach((k, i) => { const g = GAMES[k], x = i % 2 ? 292 : 98, y = top + Math.floor(i / 2) * gap + (i % 2 ? 26 : 0) + 20; spr('t-pad', x, y + 16, 150); const f = spr(`f-${g.host}-${save.done[k] ? 'h' : 'n'}`, x, y, 104, 'bob'); f.el.style.animationDelay = i * .2 + 's'; const l = el('', x, y + 16, null, (save.done[k] ? '★ ' : '') + g.name); l.className = 'lab' + (save.done[k] ? ' done' : ''); f.tap(() => { f.anim('jump'); play('ribbit'); setTimeout(() => s.alive && start(k), 330); }); if (justWon === k) { burst(x, y - 60, 'star', 20); } });
  const a = amySprite(n === 6 ? 168 : 195, HU - 22, 88); a.z(6);
  const w = el('', 14, HU - 62, null, 'Outfits', s.el, 'button'); w.className = 'btn sm lil'; w.style.cssText += 'left:calc(var(--u)*14);transform:none'; w.onclick = () => { play('tap'); wardrobe(); };
  spot(s, 372, HU - 150);
  if (n === 6) { const b = btn(save.ended ? 'The prince again!' : 'Find the prince!', HU - 62, finale, 'sm beat'); b.style.cssText += 'left:auto;right:calc(var(--u)*12);transform:none;animation:none'; if (justWon && !save.ended) setTimeout(() => s.alive && bubble("I know who it is!", 168, HU - 150, 3500), 700); }
}
/** Ethan-frog spying from behind the reeds. */
function spot(s, x, y) { const f = spr('f-tie-n', x + 44, y, 74); spr('t-reed', x + 6, y + 14, 66); let out = false; const peek = async () => { if (out) return; out = true; await f.move(x - 14, y, 500); await s.wait(1700); await f.move(x + 44, y, 400, 'ease-in'); out = false; }; s.every(6500, peek); setTimeout(() => s.alive && peek(), 1800); f.tap(() => { f.face('f-tie-o', 900).anim('shake'); play('oops'); bubble(pick(['You saw nothing.', 'I’m a reed.', 'Not a prince! Bye!', '*adjusts tie*']), x - 20, y - 78, 1500); }); }
function clues() { play('paper'); const got = ORDER.filter((k) => save.done[k]).map((k) => `<p style="margin:.5em 0">${GAMES[k].clue}</p>`).join('') || '<p>None yet. Go and win something!</p>'; const v = el('veil', null, null, null), c = el('card pop', null, 130, null, `<h2>About the prince</h2>${got}`); v.onclick = c.onclick = () => { v.remove(); c.remove(); }; }

async function start(k) {
  const g = GAMES[k], s = newScene(g.bg, g.water); song('silly', .24); quit(); const c = el('card pop', null, HU * .3, null, `<h2>${g.name}</h2><p>${g.how}</p><div style="height:calc(var(--u)*76)"></div>`); const f = spr(`f-${g.host}-h`, 195, HU * .3 + 6, 128, 'bob').z(31); btn('Go!', null, async () => { c.remove(); f.el.remove(); const line = await g.run(); if (s.alive) won(k, line); }, '', c).style.bottom = 'calc(var(--u)*18)';
}
function won(k, line) {
  const g = GAMES[k], first = !save.done[k]; save.done[k] = 1; store(); play('bell'); confetti(3); el('veil', null, null, null);
  const c = el('card pop', null, HU * .34, null, `<h2>${pick(['Brilliant!', 'Ribbiting!', 'Toad-ally won!', 'Un-frog-ettable!'])}</h2><p>${line}</p>${first ? `<p style="background:#fff0bf;border-radius:calc(var(--u)*16);padding:calc(var(--u)*10);margin-top:calc(var(--u)*12)"><span style="font-size:.78em;color:#b48a3a">CLUE ABOUT THE PRINCE</span><br>${g.clue}</p>` : ''}<div style="height:calc(var(--u)*78)"></div>`);
  const a = spr(amyS('happy'), 195, HU * .34 + 10, 104, 'bob').z(31); a.anim('jump'); btn('Back to the pond', null, () => map(k), 'sm', c).style.bottom = 'calc(var(--u)*20)';
}

// ---------------------------------------------------------------- finale
async function finale() {
  const s = newScene('night', 56); song('sunny', .34); quit(); const y = HU * .72; [[46, 150], [120, 96], [270, 100], [344, 158], [195, 60]].forEach(([x, yy], i) => { const l = spr('t-lantern', x, yy + 40, 40, 'float'); l.el.firstChild.style.animationDelay = -i * .7 + 's'; });
  spr('t-lily', 278, y + 24, 170); spr('t-pad', 96, y + 24, 160); const f = spr('f-tie-o', 278, y, 124, 'bob'), a = spr(amyS(), 96, y, 116, 'bob');
  await s.wait(700); await talk(f, [['f-tie-o', 'Oh! You found me.'], ['f-tie-n', 'I’m just a normal frog. In a normal tie.'], ['f-tie-s', '…']], { voice: 'croak3' }); f.set('f-tie-k');
  const b = btn('Hold to kiss', HU - 92, () => {}, 'beat'), bar = el('bar', 95, HU - 128, 200, '<i></i>').firstChild; let k = 0, hold = false, done = false;
  const dn = (e) => { e.preventDefault(); hold = true; }; b.onclick = null; b.addEventListener('pointerdown', dn); s.on(window, 'pointerup', () => { hold = false; }); s.on(window, 'pointercancel', () => { hold = false; }); s.on(window, 'keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') hold = true; }); s.on(window, 'keyup', () => { hold = false; }); b.oncontextmenu = (e) => e.preventDefault();
  await new Promise((ok) => s.loop((dt) => { k = Math.max(0, Math.min(1, k + (hold ? dt / 2 : -dt / 1.2))); bar.style.width = k * 100 + '%'; a.set(k > .1 ? amyS('kiss') : amyS()); a.pos(96 + k * 104, y); if (hold && Math.random() < .25) burst(190 + rnd(-40, 60), y - rnd(60, 140), 'heart', 1); if (k >= 1 && !done) { done = true; ok(); return false; } }));
  b.remove(); bar.parentNode.remove(); duck(2600); play('mwah'); burst(240, y - 80, 'heart', 40, { v: 1.8 }); f.anim('squish'); await s.wait(900); play('oops'); f.set('f-tie-o').anim('shake'); await s.wait(600); f.anim('shake'); a.move(96, y, 500); a.set(amyS()); await s.wait(700);
  const fl = el('flash', null, null, null); fl.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 1 }, { opacity: 0 }], { duration: 1500, fill: 'forwards' }); play('bell'); burst(278, y - 70, 'star', 60, { v: 2 }); await s.wait(620); f.el.remove(); const p = spr('ethan-idle', 278, y, 138, 'bob'); a.set(amyS('happy')); await s.wait(800); play('yay'); confetti(3); p.anim('jump'); await s.wait(1300);
  const L = gift.ethanLines || []; await talk(p, L.map((t, i) => [i % 2 ? 'ethan-idle' : 'ethan-happy', esc(t)]), { voice: 'hello' });
  // ---- the present: Sir Toast ate it
  p.set('ethan-idle'); await p.move(330, y, 500); a.move(58, y, 500); a.set(amyS()); const t = spr('f-toast-s', 195, HU + 260, 170).z(8); await t.move(195, HU - 74, 700); t.el.classList.add('bob'); spr('t-pad', 195, HU - 48, 230).z(7);
  await talk(t, [['f-toast-o', 'About the present.'], ['f-toast-s', 'It was very shiny. I thought it was a crisp.'], ['f-toast-o', 'I’ve eaten it.']], { y: y - 172 });
  const tip = txt('Tickle his belly!', y - 245, 30, '#fff'), bb = el('bar', 75, y - 204, 240, '<i></i>').firstChild; t.set('f-toast-n'); let q = 0, lx = null, ly = 0, snd = 0;
  await new Promise((ok) => { const z = el('', null, null, null); z.style.cssText = 'inset:35% -50vw 0;z-index:12;touch-action:none;cursor:grab'; const add = (d) => { if (q >= 1) return; q += d; bb.style.width = Math.min(q, 1) * 100 + '%'; t.el.style.transform = `scale(${1 + q * .34},${1 + q * .2}) rotate(${Math.sin(q * 60) * 3}deg)`; t.set(q > .66 ? 'f-toast-o' : q > .08 ? 'f-toast-h' : 'f-toast-n'); const now = performance.now(); if (now - snd > 420) { snd = now; play(q > .5 ? 'gurgle' : 'giggle', { rate: 1.3 - q * .5 }); burst(lx ?? 195, ly || HU - 110, q > .5 ? 'bub' : 'heart', 3); } if (q > .5) tip.textContent = q > .82 ? 'Uh oh…' : 'Keep going!'; if (q >= 1) { z.remove(); ok(); } };
    z.onpointerdown = (e) => { [lx, ly] = pt(e); add(.02); }; z.onpointermove = (e) => { if (lx == null || (e.pointerType === 'mouse' && !e.buttons)) return; const [x, yy] = pt(e); add(Math.min(Math.hypot(x - lx, yy - ly), 40) / 1900); lx = x; ly = yy; }; });
  tip.remove(); bb.parentNode.remove(); song(''); t.set('f-toast-s').anim('shake'); play('gurgle', { rate: .7 }); await s.wait(900); play('burp', { rate: .82 }); t.set('f-toast-h'); t.el.style.transition = 'transform .25s'; t.el.style.transform = 'scale(1.1,.86)'; const sh = el('', null, HU * .3, null, 'BUUURP!'); sh.className = 'shout'; s.el.classList.add('quake'); burst(195, HU - 150, 'bub', 40, { up: 1, v: 2.4 }); if (navigator.vibrate) navigator.vibrate([200, 60, 300]);
  await s.wait(1200); s.el.classList.remove('quake'); t.el.style.transform = ''; song('party'); save.ended = true; store(); ticket();
}
function ticket() {
  confetti(8); play('ting'); const g = gift, row = (n, v) => (filled(v) ? `<div><dt>${n}</dt><dd>${esc(v)}</dd></div>` : ''); el('veil', null, null, null);
  const ok = filled(g.title), t = el('', null, HU * .12, null, `<div class="top">FOR AMY<b>${ok ? esc(g.title) : 'Ticket goes here'}</b>${filled(g.subtitle) ? esc(g.subtitle) : ''}</div><div class="bot"><dl>${ok ? row('Date', g.date) + row('Time', g.time) + row('Where', g.venue) + row('Seats', g.seats) : '<div><dt>Date</dt><dd>soon</dd></div><div><dt>Where</dt><dd>somewhere good</dd></div>'}</dl>${filled(g.note) ? `<em>${esc(g.note)}</em>` : ''}</div>`); t.className = 'tick';
  setTimeout(() => { if (!scene.el.contains(t)) return; bubble('You’re welcome. *hic*', 195, HU - 215, 4000).style.zIndex = 33; }, 1700);
  const more = filled(g.letter) ? btn('One more thing…', HU - 132, () => { more.remove(); play('paper'); t.remove(); const c = el('card pop', null, HU * .1, null, `<div class="letter">${esc(g.letter)}</div>`); c.style.background = '#fffaf0'; }, 'lil') : null; if (more) more.style.zIndex = 34;
  const b = btn('Back to the party', HU - 66, () => map(), 'sm wht'); b.style.zIndex = 34;
}

// ---------------------------------------------------------------- boot
(async () => {
  const names = await (await fetch('img/index.json')).json(); let n = 0; const total = names.length + 36, step = () => { $('#load i').style.width = Math.min(100, ++n / total * 100) + '%'; };
  const keep = (window.__imgs = []); const imgs = Promise.all(names.map((k) => new Promise((r) => { const i = new Image(); i.onload = i.onerror = () => { step(); r(); }; i.src = `img/${k}.webp`; keep.push(i); })));
  const g = fetch('gift.json', { cache: 'no-cache' }).then((r) => r.json()).catch(() => ({})); await Promise.all([imgs, preload(step), document.fonts.ready]); gift = await g;
  addEventListener('pointerdown', unlock, true); addEventListener('touchend', unlock, true); addEventListener('keydown', unlock, true);
  $('#snd').onclick = () => $('#snd').classList.toggle('off', toggle()); document.addEventListener('gesturestart', (e) => e.preventDefault()); document.addEventListener('contextmenu', (e) => e.preventDefault());
  const go = { '#map': map, '#finale': finale, '#ticket': () => { newScene('night', 56); ticket(); }, '#outfits': () => wardrobe() }[location.hash]; const gm = location.hash.slice(1); go ? go() : GAMES[gm] ? start(gm) : title();
  $('#load').style.opacity = 0; setTimeout(() => $('#load').remove(), 400);
})();
