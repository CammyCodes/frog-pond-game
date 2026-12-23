// The six party games. Each returns a promise that resolves with a cheerful result line. None can be failed.
import { scene, el, spr, btn, txt, pt, rnd, pick, clamp, burst, bubble, HU, save } from './core.js';
import { play, duck } from './sound.js';
export const WEARS = { hat: ['strawberry', 'mushroom', 'crown', 'cowboy', 'toast', 'bow', 'santa', 'party'], face: ['hearts', 'cool', 'monocle', 'tash'], neck: ['tie', 'pearls', 'scarf', 'flowers'] };
const hud = (t) => { const h = el('', null, null, null, t); h.className = 'hud'; return h; };
const surface = () => { const s = el('', null, null, null); s.style.cssText = 'inset:0 -50vw;touch-action:none;z-index:12;cursor:pointer'; return s; };

export const GAMES = {
  tower: {
    name: 'Frog tower', host: 'croak', bg: 'pink', water: 78, how: 'Tap to drop the frog.<br>Build a tower of seven!', clue: 'He wears a tie. In a pond.',
    run: () => new Promise((done) => {
      const s = scene, ids = ['sprout', 'boba', 'ribbs', 'shroomie', 'buzz', 'berry', 'croak'], W = 92, STEP = clamp((HU - 330) / 7, 38, 50), base = HU - 74, h = hud('0 / 7');
      spr('t-lily', 195, base + 22, 210, 'float'); const tw = el('', 0, 0, 390); tw.style.height = '100%'; tw.style.transformOrigin = `50% ${base / HU * 100}%`;
      let n = 0, lastX = 195, busy = false, perfect = 0, cur, t = 0;
      const next = () => { cur = spr(`f-${ids[n]}-n`, 195, 150, W, 'bob').z(20); busy = false; t = rnd(0, 6); };
      next(); s.loop((dt, T) => { t += dt * (1.5 + n * .17); if (!busy && cur) cur.pos(195 + Math.sin(t) * 128, 158); tw.style.transform = `rotate(${Math.sin(T * 1.6) * n * .28}deg)`; });
      const drop = async () => {
        if (busy || n >= 7) return; busy = true; const c = cur, top = base - n * STEP, id = ids[n]; c.set(`f-${id}-o`); play('boing', { rate: 1.3 }); const x = c.x, d = Math.abs(x - lastX);
        if (d < 50) { await c.move(x, top, 330, 'ease-in'); if (!s.alive) return; tw.append(c.el); c.z(n); lastX = clamp(x, 120, 270); n++; h.textContent = `${n} / 7`; c.set(`f-${id}-h`).anim('squish'); play('ribbit', { rate: .8 + n * .09 }); if (d < 13) { perfect++; play('ting'); burst(x, top - 50, 'star', 10); bubble('perfect!', x, top - 90, 900); } else burst(x, top - 40, 'heart', 4); setTimeout(() => c.set(`f-${id}-n`), 900);
          if (n === 7) { cur = null; await s.wait(500); play('yay'); tw.querySelectorAll('img').forEach((i) => { i.src = i.src.replace(/-[nho]\.webp/, '-h.webp'); }); burst(195, 160, 'conf', 60, { v: 1.6, l: 2 }); await s.wait(1700); done(perfect > 2 ? `${perfect} perfect drops! Architect.` : 'Seven frogs tall. Totally safe.'); } else { await s.wait(250); next(); } }
        else { await c.move(x + Math.sign(x - lastX) * 16, HU - 30, 520, 'ease-in'); if (!s.alive) return; play('splash'); burst(c.x, HU - 60, 'drop', 18, { up: 1 }); bubble(pick(['I’m fine!', 'wheee', 'Again!', 'Did you see that?']), c.x, HU - 90, 1100); c.el.remove(); await s.wait(500); next(); }
      };
      surface().onpointerdown = drop; s.on(window, 'keydown', (e) => (e.key === ' ' || e.key === 'Enter') && drop());
    }),
  },
  bath: {
    name: 'Bubble bath', host: 'snoozle', bg: 'day', water: null, how: 'Snoozle fell asleep in a puddle.<br>Rub the mud off!', clue: 'He smells lovely. He made an effort.',
    run: () => new Promise((done) => {
      const s = scene, cy = HU * .62, f = spr('f-snoozle-s', 195, cy + 18, 236, 'bob'); spr('t-tub', 195, cy + 108, 340).z(6); const b = el('bar', 95, 74, 200, '<i></i>'), bar = b.firstChild, tip = txt('Scrub!', 104, 23, '#d9527d');
      const mud = [], foam = []; const spots = [[-62, -60], [-38, -98], [40, -100], [66, -58], [0, -66], [-20, -128], [24, -60], [-72, -30], [74, -28], [-34, -34], [36, -30], [2, -104]];
      spots.forEach(([x, y]) => { const w = rnd(26, 40), m = el('mud', 195 + x - w / 2, cy + y + 10 - w / 2, w); m.style.height = `calc(var(--u)*${w * .85})`; m.style.transform = `rotate(${rnd(0, 360)}deg)`; mud.push({ m, x: 195 + x, y: cy + y + 10, hp: 5 }); });
      const tool = spr('t-sponge', 300, cy + 150, 78).z(14); let stage = 0, down = false, lx = 0, ly = 0, snd = 0;
      const sf = surface(); sf.onpointerdown = (e) => { down = true; [lx, ly] = pt(e); tool.pos(lx, ly + 22); act(lx, ly, 20); }; sf.onpointermove = (e) => { const [x, y] = pt(e); if (e.pointerType === 'mouse' && !down) return tool.pos(x, y + 22); if (!down) return; tool.pos(x, y + 22); act(x, y, Math.hypot(x - lx, y - ly)); lx = x; ly = y; }; s.on(window, 'pointerup', () => { down = false; });
      async function act(x, y, d) {
        if (d < 3) return; const now = performance.now();
        if (stage === 0) {
          for (const m of mud) if (m.hp > 0 && Math.hypot(m.x - x, m.y - y) < 36) { m.hp--; m.m.style.opacity = m.hp / 5; if (now - snd > 130) { snd = now; play('scrub', { rate: rnd(.9, 1.3) }); burst(x, y, 'bub', 3); } if (m.hp === 0) { play('pop', { rate: 1.3 }); for (let i = 0; i < 2; i++) { const w = rnd(34, 54), fx = m.x + rnd(-14, 14), fy = m.y + rnd(-12, 12), o = el('foam', fx - w / 2, fy - w / 2, w); o.style.height = `calc(var(--u)*${w})`; foam.push({ o, x: fx, y: fy }); } } }
          const left = mud.filter((m) => m.hp > 0).length; bar.style.width = (12 - left) / 12 * 50 + '%';
          if (!left) { stage = 1; tip.textContent = 'Now rinse him!'; f.set('f-snoozle-o').anim('squish'); f.base = 'f-snoozle-s'; tool.set('t-shower'); play('ting'); }
        } else if (stage === 1) {
          burst(x, y + 14, 'drop', 2, { v: .5 }); if (now - snd > 330) { snd = now; play('shower', { rate: rnd(.95, 1.1) }); }
          for (let i = foam.length - 1; i >= 0; i--) { const o = foam[i]; if (Math.hypot(o.x - x, o.y - y - 22) < 38) { foam.splice(i, 1); o.o.remove(); burst(o.x, o.y, 'bub', 2); play('pop', { rate: rnd(1, 1.6), vol: .6 }); } }
          bar.style.width = 50 + (24 - foam.length) / 24 * 50 + '%';
          if (!foam.length) { stage = 2; tool.el.remove(); tip.textContent = 'Squeaky!'; play('bell'); f.base = null; f.set('f-snoozle-h').anim('jump'); burst(195, cy - 90, 'star', 30); await s.wait(900); play('yay'); bubble('I had the best dream. I was clean.', 195, cy - 230, 0); await s.wait(2300); done('Snoozle is awake! For now.'); }
        }
      }
    }),
  },
  flies: {
    name: 'Fly snap', host: 'sprout', bg: 'mint', water: 80, how: 'Sprout is starving.<br>Tap the flies!', clue: 'He has been hiding behind the reeds all day. Watching you win.',
    run: () => new Promise((done) => {
      const s = scene, fy = HU - 62, h = hud('0 / 15'); spr('t-pad', 195, fy + 26, 240); const f = spr('f-sprout-n', 195, fy, 172, 'bob').z(4), mx = 195, my = fy - 52;
      const svg = el('', 0, 0, 390); svg.style.cssText += 'height:100%;z-index:8;pointer-events:none'; svg.innerHTML = '<svg width="100%" height="100%" style="overflow:visible"><line stroke="#ff6f90" stroke-linecap="round"/><circle fill="#ff6f90" r="0"/></svg>'; const ln = svg.querySelector('line'), tip = svg.querySelector('circle');
      const list = []; let n = 0, busy = false, over = false; const add = () => { const L = Math.random() < .5; list.push({ s: spr('t-fly', L ? -30 : 420, rnd(120, fy - 210), 54).z(9), x: L ? -30 : 420, y: rnd(120, fy - 210), tx: rnd(40, 350), ty: rnd(110, fy - 190), t: rnd(0, 9) }); }; for (let i = 0; i < 5; i++) add();
      s.loop((dt, T) => { for (const a of list) if (!a.dead) { a.t += dt; const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy); if (d < 14) { a.tx = rnd(36, 354); a.ty = rnd(110, fy - 190); } else { const v = 72 + n * 4; a.x += dx / d * v * dt; a.y += dy / d * v * dt; } a.s.pos(a.x + Math.sin(a.t * 6) * 5, a.y + Math.cos(a.t * 8) * 6); } });
      const tongue = (x, y, k) => { const u = svg.offsetWidth / 390, X = mx + (x - mx) * k, Y = my + (y - my) * k; ln.setAttribute('x1', mx * u); ln.setAttribute('y1', my * u); ln.setAttribute('x2', X * u); ln.setAttribute('y2', Y * u); ln.setAttribute('stroke-width', k ? 11 * u : 0); tip.setAttribute('cx', X * u); tip.setAttribute('cy', Y * u); tip.setAttribute('r', k ? 11 * u : 0); return [X, Y]; };
      surface().onpointerdown = (e) => {
        if (busy || over) return; const [x, y] = pt(e); let a = null, bd = 66; for (const q of list) { const d = Math.hypot(q.x - x, q.y - 18 - y); if (!q.dead && d < bd) { bd = d; a = q; } }
        busy = true; f.set('f-sprout-o'); play('slurp', { rate: rnd(1, 1.4) }); const X = a ? a.x : x, Y = a ? a.y - 16 : Math.min(y, my - 20); if (a) a.dead = true; const t0 = performance.now();
        const go = async (now) => {
          if (!s.alive) return; const k = (now - t0) / 260; if (k < 1) { const q = k < .5 ? k * 2 : 2 - k * 2, [px, py] = tongue(X, Y, Math.max(q, .02)); if (a && k > .5) a.s.pos(px, py + 14); return requestAnimationFrame(go); }
          tongue(0, 0, 0); busy = false; if (!a) { f.set('f-sprout-n'); return; }
          a.s.el.remove(); list.splice(list.indexOf(a), 1); n++; h.textContent = `${n} / 15`; play('yum'); burst(mx, my - 10, 'heart', 3); f.set('f-sprout-h').anim('squish'); f.el.style.transform = `scale(${1 + n * .022},${1 + n * .008})`; setTimeout(() => !busy && f.set('f-sprout-n'), 350);
          if (n % 5 === 0 && n < 15) bubble(pick(['More pls', 'Delicious!', 'Crunchy']), 195, fy - 200, 1000);
          if (n >= 15) { over = true; list.forEach((q) => burst(q.x, q.y, 'star', 3)); await s.wait(500); f.set('f-sprout-o'); play('gurgle'); await s.wait(650); play('burp', { rate: 1.35 }); f.set('f-sprout-h').anim('squish'); bubble('*tiny burp*', 195, fy - 215, 0); await s.wait(1700); done('Fifteen flies. Zero regrets.'); } else add();
        }; requestAnimationFrame(go);
      };
    }),
  },
  choir: {
    name: 'Ribbit choir', host: 'shroomie', bg: 'lilac', water: 38, how: 'Listen to the frogs,<br>then tap them in the same order.', clue: 'He once lived on a Lemon Cloud.',
    run: () => new Promise((done) => {
      const s = scene, h = hud('Song 1 of 4'), ids = ['berry', 'boba', 'shroomie', 'croak'], my = HU * .5, fr = ids.map((id, i) => { const x = i % 2 ? 288 : 102, y = my + (i > 1 ? 178 : 0) + 20; spr('t-pad', x, y + 18, 150); return spr(`f-${id}-n`, x, y, 122, 'bob').z(5); }); const tip = txt('', HU * .5 - 215, 26, '#8d6bd0');
      let seq = [], at = 0, lock = true, round = 0; const sing = (i) => { fr[i].base = `f-${ids[i]}-n`; fr[i].face(`f-${ids[i]}-h`, 430).anim('jump'); play('croak' + (i + 1)); burst(fr[i].x, fr[i].y - 120, 'star', 5, { c: ['#ff6f9d', '#c98a4b', '#a98bea', '#ff9fc0'][i] }); };
      const show = async () => { lock = true; tip.textContent = 'Listen…'; await s.wait(700); for (const i of seq) { sing(i); await s.wait(620); } tip.textContent = 'Your turn!'; at = 0; lock = false; };
      const next = () => { round++; h.textContent = `Song ${round} of 4`; let a; seq = []; while (seq.length < round + 1) { const q = Math.floor(Math.random() * 4); if (q !== a) seq.push(a = q); } show(); };
      fr.forEach((q, i) => q.tap(async () => {
        if (lock) return; sing(i);
        if (seq[at] === i) { if (++at === seq.length) { lock = true; tip.textContent = pick(['Gorgeous!', 'Encore!', 'Goosebumps!']); await s.wait(500); play('ting'); burst(195, my, 'heart', 14); await s.wait(700); if (round === 4) { play('yay'); for (let k = 0; k < 8; k++) { sing(k % 4); await s.wait(170); } await s.wait(900); done('Christmas number one, probably.'); } else next(); } }
        else { lock = true; play('oops'); tip.textContent = 'Nearly! Listen again'; fr.forEach((z) => z.anim('shake')); await s.wait(900); show(); }
      })); next();
    }),
  },
  dress: {
    name: 'Frog makeover', host: 'boba', bg: 'lemon', water: null, how: 'This frog has nothing to wear.<br>Fix that.', clue: 'He scrubs up quite nicely.',
    run: () => new Promise((done) => {
      const s = scene, fy = HU * .47, f = spr('f-bare-n', 195, fy, 232, 'bob').z(2); spr('t-pad', 195, fy + 30, 270); f.tap(() => { f.face('f-bare-h').anim('squish'); play('ribbit'); }); const on = {}, layer = {}, inner = f.el.firstChild;
      for (const k of ['neck', 'face', 'hat']) { const i = document.createElement('img'); i.style.cssText = 'position:absolute;inset:0;display:none'; inner.append(i); layer[k] = i; }
      const tabs = el('', 0, fy + 44, 390); tabs.className = 'tray'; const tray = el('', 0, fy + 92, 390); tray.className = 'tray'; const NM = { hat: 'Hats', face: 'Faces', neck: 'Necks' }; let tab;
      const open = (k) => { tab = k; [...tabs.children].forEach((b) => { b.style.background = b.dataset.k === k ? '#ff7fa8' : '#fff'; b.style.color = b.dataset.k === k ? '#fff' : '#b8506e'; }); tray.innerHTML = ''; const Z = { hat: [84, -9, 0], face: [92, -13, -34], neck: [92, -13, -58] }[k]; WEARS[k].forEach((w) => { const b = document.createElement('button'); b.className = 'item' + (on[k] === w ? ' on' : ''); b.setAttribute('aria-label', w); b.innerHTML = `<img src="img/w-${k}-${w}.webp" style="width:calc(var(--u)*${Z[0]});left:calc(var(--u)*${Z[1]});top:calc(var(--u)*${Z[2]})">`; b.onclick = () => { on[k] = on[k] === w ? null : w; layer[k].style.display = on[k] ? 'block' : 'none'; if (on[k]) layer[k].src = `img/w-${k}-${w}.webp`; play('paper'); play('pop', { rate: rnd(1, 1.4) }); f.face('f-bare-h', 600).anim('squish'); burst(195, fy - 150, 'star', 7); open(k); go.style.display = Object.values(on).some(Boolean) ? '' : 'none'; }; tray.append(b); }); };
      for (const k in NM) { const b = document.createElement('button'); b.textContent = NM[k]; b.dataset.k = k; b.style.cssText = 'border-radius:99px;padding:calc(var(--u)*6) calc(var(--u)*18);font-size:calc(var(--u)*17)'; b.onclick = () => { play('tap'); open(k); }; tabs.append(b); }
      const go = btn('Ta-da!', Math.min(HU - 74, fy + 252), async () => {
        go.remove(); tabs.remove(); tray.remove(); f.set('f-bare-h'); f.base = 'f-bare-h'; play('yay'); const ids = ['ribbs', 'croak', 'toast']; ids.forEach((id, i) => spr(`f-${id}-o`, 80 + i * 115, HU + 130, 100).z(4).move(80 + i * 115, HU - 44, 500));
        for (let i = 0; i < 5; i++) { await s.wait(330); const fl = el('flash', null, null, null); fl.style.opacity = .55; setTimeout(() => fl.remove(), 60); play('pop', { rate: 1.6 }); f.anim(pick(['squish', 'jump'])); burst(rnd(90, 300), rnd(fy - 220, fy - 40), 'star', 8); }
        await s.wait(400); for (const [i, t] of [[0, '10'], [1, '10'], [2, '11']]) { bubble(t, 80 + i * 115, HU - 150, 0).style.fontSize = 'calc(var(--u)*30)'; play('ting', { rate: 1 + i * .15 }); await s.wait(520); }
        await s.wait(1300); done('31 out of 30. Toast can’t count.');
      }); go.style.display = 'none'; open('hat');
    }),
  },
  kiss: {
    name: 'Kiss catch', host: 'ribbs', bg: 'day', water: 12, how: 'Frogs keep popping up.<br>Kiss 20 of them!', clue: 'He is very jealous of game six.',
    run: () => new Promise((done) => {
      const s = scene, h = hud('0 / 20'), ids = ['berry', 'toast', 'boba', 'shroomie', 'ribbs', 'snoozle', 'buzz', 'croak', 'sprout', 'santa'], top = 178, gap = clamp((HU - 330) / 2.2, 104, 150), W = 104; const amy = spr(`amy-${save.skin}-idle`, 195, HU - 10, 92).z(9); let n = 0, over = false;
      const holes = Array.from({ length: 9 }, (_, i) => { const x = 72 + (i % 3) * 123, y = top + Math.floor(i / 3) * gap + 20; spr('t-pad', x, y + 14, 124); const c = el('clip', x - 62, y - 128, 124); c.style.height = 'calc(var(--u)*131)'; return { x, y, c, f: null }; });
      const up = () => { if (over) return; const o = holes.filter((q) => !q.f); if (o.length < 5) return; const q = pick(o), id = pick(ids), f = spr(`f-${id}-n`, 62, 262, W, '', q.c); q.f = f; play('pop', { rate: rnd(.8, 1.2), vol: .5 }); f.move(62, 126, 230); let hit = false; const stay = Math.max(1050, 1900 - n * 35);
        const down = setTimeout(async () => { if (hit || !s.alive) return; hit = true; await f.move(62, 262, 260, 'ease-in'); f.el.remove(); q.f = null; }, stay);
        q.c.style.cursor = 'pointer'; q.c.onpointerdown = async () => { if (hit || over) return; hit = true; clearTimeout(down); n++; h.textContent = `${n} / 20`; f.set(`f-${id}-k`).anim('squish'); play('mwah', { rate: rnd(.9, 1.25) }); burst(q.x, q.y - 60, 'heart', 9); amy.set(`amy-${save.skin}-kiss`).anim('squish'); clearTimeout(amy.t); amy.t = setTimeout(() => amy.set(`amy-${save.skin}-idle`), 380); if (n % 6 === 0) bubble(pick(['mwah!', 'oh my', '*faints*', 'I’ll never wash again']), q.x, q.y - 112, 900); if (n >= 20) { over = true; await s.wait(500); play('yay'); amy.set(`amy-${save.skin}-happy`).anim('jump'); bubble('20 kisses. No princes.', 195, HU - 160, 0); burst(195, HU - 200, 'heart', 30, { v: 1.5 }); await s.wait(1900); done('Still all frogs. Suspicious.'); return; } await s.wait(420); await f.move(62, 262, 240, 'ease-in'); f.el.remove(); q.f = null; }; };
      up(); s.every(560, up);
    }),
  },
};
