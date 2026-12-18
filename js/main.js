import { audio } from './audio.js';
import { Story } from './story.js';
import { Endless } from './endless.js';
import { GiftScene } from './gift.js';
import { Profile, PROG, loadProgression, fetchLeaderboard, fetchGift, xpForNext, levelFromXp, titleFor, isUnlocked } from './profile.js';
import { drawAmy, OUTFITS, TIARAS } from './art.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');
let W = 0, H = 0;

function resize() {
  const dpr = Math.min(2.5, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  $('rotate').classList.toggle('hidden', !(W > H && H < 500));
}
window.addEventListener('resize', resize);
resize();

let profile = null, gift = {};
let scene = null; // { kind, obj }
let paused = false;
const desktop = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
if (desktop) document.getElementById('hint').textContent = 'Arrow keys or WASD to hop · Space hops forward · Esc pauses';
window.__fp = { get scene() { return scene; } }; // for automated playtests

// ------------------------------------------------ helpers
const SCREENS = ['s-title', 's-name', 's-intro', 's-pause', 's-over', 's-profile', 's-board', 's-ticket'];
function show(...ids) { for (const s of SCREENS) $(s).classList.toggle('hidden', !ids.includes(s)); }
function hud(on) { $('hud').classList.toggle('hidden', !on); if (!on) $('combo').classList.add('hidden'); }
const look = () => ({ ...profile.equipped });
let toastTimer;
function toast(text) {
  const t = $('toast');
  t.textContent = text; t.classList.add('hidden'); void t.offsetWidth; t.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), 3000);
}
function unlockName(key) {
  const [type, id] = key.split(':');
  if (type === 'outfit') return '👗 ' + OUTFITS[id].name;
  if (type === 'tiara') return '👑 ' + TIARAS[id].name;
  return '✨ ' + PROG.trails[id];
}
const fmt = (n) => n.toLocaleString('en-GB');

// ------------------------------------------------ UI bridge for scenes
let comboTimer;
const ui = {
  hud(o) {
    if (scene && scene.kind === 'story') {
      $('hud-mid').innerHTML = `💋 ${o.kisses || 0}<small>frogs kissed</small>`;
      $('hud-right').textContent = '';
    } else if (scene && scene.kind === 'endless') {
      $('hud-mid').innerHTML = `${fmt(o.score)}<small>best ${fmt(Math.max(profile.stats.bestScore, o.score))}</small>`;
      $('hud-right').textContent = '♥'.repeat(Math.max(0, o.hearts)) + '♡'.repeat(Math.max(0, 3 - o.hearts));
    }
  },
  toast,
  combo(mult) {
    const c = $('combo');
    c.textContent = `Kiss combo ×${mult % 1 ? mult.toFixed(1) : mult}`;
    c.classList.remove('hidden', 'bump'); void c.offsetWidth; c.classList.add('bump');
    clearTimeout(comboTimer); comboTimer = setTimeout(() => c.classList.add('hidden'), 1800);
  },
  dialogue(who, lines, done) { dialogue(who, lines, done); },
  openGift(kisses) { startGift(kisses); },
};

// ------------------------------------------------ dialogue (typewriter)
let dlg = null;
function dialogue(who, lines, done) {
  hud(false);
  $('dialogue').classList.remove('hidden');
  $('dlg-who').textContent = who;
  $('dlg-btn').classList.add('hidden');
  $('dlg-more').classList.remove('hidden');
  dlg = { lines, i: 0, shown: 0, done, timer: null };
  typeLine();
}
function typeLine() {
  const d = dlg, chars = Array.from(d.lines[d.i]);
  d.shown = 0;
  clearInterval(d.timer);
  d.timer = setInterval(() => {
    d.shown++;
    $('dlg-text').textContent = chars.slice(0, d.shown).join('');
    if (d.shown % 3 === 0) audio.tone('sine', 520 + Math.random() * 80, 480, 0.04, 0.04);
    if (d.shown >= chars.length) { clearInterval(d.timer); lineDone(); }
  }, 38);
}
function lineDone() {
  if (dlg.i === dlg.lines.length - 1) { $('dlg-more').classList.add('hidden'); $('dlg-btn').classList.remove('hidden'); }
}
function advance() {
  if (!dlg) return;
  const chars = Array.from(dlg.lines[dlg.i]);
  if (dlg.shown < chars.length) { dlg.shown = chars.length; clearInterval(dlg.timer); $('dlg-text').textContent = dlg.lines[dlg.i]; lineDone(); return; }
  if (dlg.i < dlg.lines.length - 1) { dlg.i++; audio.click(); typeLine(); }
}
$('dialogue').addEventListener('pointerdown', (e) => { if (e.target.id !== 'dlg-btn') advance(); });
$('dlg-btn').addEventListener('click', () => {
  const done = dlg.done; dlg = null;
  $('dialogue').classList.add('hidden');
  done();
});

// ------------------------------------------------ scenes
function titleScene() {
  paused = false;
  hud(false);
  $('dialogue').classList.add('hidden');
  const s = new Story({ look: look(), demo: true });
  scene = { kind: 'title', obj: s };
  $('who-name').textContent = profile.name;
  show('s-title');
  audio.playMusic('pond');
}

const INTRO = [
  'Once upon a time, in a kingdom of lily pads and fireflies, there lived <span class="em">Princess Amy</span>',
  'Word around the pond was that one of the frogs was really a <b>prince in disguise</b>…',
  'There was only one way to find out. <span class="em">Kiss them all 💋</span>',
];
let introIx = 0;
function startIntro() {
  introIx = 0;
  $('intro-text').innerHTML = INTRO[0];
  $('b-intro-next').textContent = 'Next';
  show('s-intro');
}
$('b-intro-next').addEventListener('click', () => {
  audio.click();
  introIx++;
  if (introIx >= INTRO.length) return startStory();
  $('intro-text').innerHTML = INTRO[introIx];
  if (introIx === INTRO.length - 1) $('b-intro-next').textContent = "Let's hop! 🐸";
});

function startStory() {
  paused = false;
  const s = new Story({ look: look(), gift, ui });
  scene = { kind: 'story', obj: s };
  show();
  hud(true);
  ui.hud({ kisses: 0 });
  const h = $('hint'); h.classList.add('hidden'); void h.offsetWidth; h.classList.remove('hidden');
  setTimeout(() => toast('Pond 1 · Lily Lane'), 300);
  audio.playMusic('pond');
}

function startEndless() {
  paused = false;
  const e = new Endless({ look: look(), ui, onGameOver: gameOver });
  scene = { kind: 'endless', obj: e };
  show();
  hud(true);
  e.hud();
  audio.track = null;
  audio.playMusic('endless');
  if (!profile.stats.runs) { const h = $('hint'); h.classList.add('hidden'); void h.offsetWidth; h.classList.remove('hidden'); }
}

let storyKisses = 0;
function startGift(kisses) {
  storyKisses = kisses;
  hud(false);
  show();
  const g = new GiftScene({ gift, onReveal: reveal });
  scene = { kind: 'gift', obj: g };
  audio.playMusic('romance');
}

async function reveal() {
  const g = gift;
  $('t-title').textContent = g.title || 'A night out';
  $('t-sub').textContent = g.subtitle || '';
  $('t-date').textContent = g.date || '';
  $('t-time').textContent = g.time || '';
  $('t-venue').textContent = g.venue || '';
  $('t-seats').textContent = g.seats || '';
  $('t-note').textContent = g.note || '';
  const link = $('t-link');
  if (g.link && g.link.url) { link.href = g.link.url; link.textContent = g.link.label || 'View the tickets'; link.classList.remove('hidden'); }
  else link.classList.add('hidden');
  show('s-ticket');
  const first = await profile.storyComplete(storyKisses);
  if (first) setTimeout(() => toast('Unlocked: Christmas velvet gown 🎄'), 2500);
}

// ------------------------------------------------ game over
async function gameOver(run) {
  hud(false);
  $('over-title').textContent = run.score > 600 ? 'What a run!' : run.kisses > 3 ? 'So many kisses!' : 'Splash!';
  $('over-score').textContent = fmt(run.score);
  $('over-stats').innerHTML = [
    ['Rows', run.distance], ['Kisses', run.kisses], ['Golden', run.golden], ['Combo', '×' + (1 + 0.5 * Math.max(0, Math.min(run.bestCombo - 1, 8)))],
  ].map(([k, v]) => `<div><b>${v}</b>${k}</div>`).join('');
  $('over-best').classList.add('hidden');
  $('over-levelup').classList.add('hidden');
  const bar = $('over-bar');
  const lvBefore = profile.lv;
  bar.style.transition = 'none';
  bar.style.width = (100 * lvBefore.into / lvBefore.need) + '%';
  $('over-level').textContent = `Level ${lvBefore.level}`;
  $('over-xp').textContent = '';
  show('s-over');
  const res = await profile.submitRun(run);
  $('over-xp').textContent = `+${res.xpGained} XP`;
  $('over-offline').classList.toggle('hidden', profile.online);
  if (run.score > res.bestBefore && run.score > 0) { $('over-best').classList.remove('hidden'); $('over-best').textContent = res.rank === 1 ? 'New best! Top of the leaderboard 👑' : 'New personal best! ✨'; }
  void bar.offsetWidth;
  bar.style.transition = '';
  const after = res.after;
  if (after.level > res.before.level) {
    bar.style.width = '100%';
    setTimeout(() => {
      bar.style.transition = 'none'; bar.style.width = '0%'; void bar.offsetWidth; bar.style.transition = '';
      bar.style.width = (100 * after.into / after.need) + '%';
      $('over-level').textContent = `Level ${after.level}`;
      const lu = $('over-levelup');
      lu.innerHTML = `Level up! You're now a <b>${titleFor(after.level)}</b>` + (res.newUnlocks.length ? `<br>Unlocked: ${res.newUnlocks.map(unlockName).join(', ')}` : '');
      lu.classList.remove('hidden');
      audio.levelUp();
    }, 1000);
  } else bar.style.width = (100 * after.into / after.need) + '%';
}

// ------------------------------------------------ profile / wardrobe
let profTab = 'outfit';
function drawAmyOn(cv, o) {
  const c = cv.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, cv.width, cv.height);
  const s = Math.min(cv.width * 0.8, cv.height * 0.72);
  drawAmy(c, cv.width / 2, cv.height * 0.97, s, 1, o);
}
function openProfile() {
  const lv = profile.lv;
  $('prof-level').textContent = `Level ${lv.level}`;
  $('prof-title').textContent = profile.title;
  $('prof-bar').style.width = (100 * lv.into / lv.need) + '%';
  $('prof-xp').textContent = `${fmt(lv.into)} / ${fmt(lv.need)} XP to level ${lv.level + 1}`;
  drawAmyOn($('prof-amy'), look());
  renderProfTab();
  show('s-profile');
}
function renderProfTab() {
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t.dataset.tab === profTab));
  const body = $('prof-body');
  if (profTab === 'stats') {
    const s = profile.stats;
    const mins = Math.round(s.playSeconds / 60);
    body.innerHTML = `<div class="stats">${[
      ['Best score', fmt(s.bestScore)], ['Frogs kissed', fmt(s.kisses)], ['Golden frogs', s.golden], ['Furthest', `${s.furthest} rows`],
      ['Runs', s.runs], ['Best combo', s.bestCombo], ['Dragonflies', s.dragonflies], ['Splashes', s.splashes],
      ['Total score', fmt(s.totalScore)], ['Time played', mins < 60 ? `${mins} min` : `${(mins / 60).toFixed(1)} h`],
      ['Story', s.storyDone ? 'Completed ♡' : 'Not yet'], ['Total XP', fmt(profile.data.xp)],
    ].map(([k, v]) => `<div><b>${v}</b>${k}</div>`).join('')}</div>`;
    return;
  }
  const items = PROG.unlocks.filter((u) => u.type === profTab);
  body.innerHTML = '<div class="grid"></div>';
  const grid = body.firstChild;
  for (const u of items) {
    const owned = isUnlocked(u, profile.level, profile.stats.storyDone);
    const on = profile.equipped[u.type] === u.id;
    const b = document.createElement('button');
    b.className = 'item' + (on ? ' on' : '') + (owned ? '' : ' locked');
    const name = u.type === 'outfit' ? OUTFITS[u.id].name : u.type === 'tiara' ? TIARAS[u.id].name : PROG.trails[u.id];
    if (u.type === 'trail') {
      b.innerHTML = `<div style="font-size:38px;height:80px;line-height:80px">${{ hearts: '💗', sparkles: '✨', petals: '🌸', bubbles: '🫧', stars: '⭐' }[u.id]}</div>${name}`;
    } else {
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 160;
      b.appendChild(cv); b.appendChild(document.createTextNode(name));
      drawAmyOn(cv, { ...look(), [u.type]: u.id });
    }
    if (!owned) { const l = document.createElement('span'); l.className = 'lock'; l.textContent = u.story ? 'Story' : `Lv ${u.level}`; b.appendChild(l); }
    b.addEventListener('click', async () => {
      if (!owned) { toast(u.story ? 'Finish Story mode to unlock 🎄' : `Reach level ${u.level} to unlock`); return; }
      audio.click();
      await profile.equip(u.type, u.id);
      openProfile();
      if (scene.kind === 'title') scene.obj.pond.look = look();
    });
    grid.appendChild(b);
  }
}
document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => { profTab = t.dataset.tab; audio.click(); renderProfTab(); }));

async function openBoard(back = 's-title') {
  boardBack = back;
  show('s-board');
  const ol = $('board');
  ol.innerHTML = '<li class="empty">Loading…</li>';
  const { online, rows } = await fetchLeaderboard();
  $('board-offline').classList.toggle('hidden', online);
  if (!rows.length) { ol.innerHTML = '<li class="empty">No scores yet. Play Endless to get on the board!</li>'; return; }
  ol.innerHTML = rows.map((r, i) => {
    const d = new Date(r.at);
    const when = isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    const me = r.name.toLowerCase() === profile.name.toLowerCase();
    return `<li class="${me ? 'me' : ''}"><span class="rk">${i === 0 ? '👑' : i + 1}</span><span class="nm">${esc(r.name)}<small>Lv ${r.level} · ${r.kisses} kisses · ${when}</small></span><span class="sc">${fmt(r.score)}</span></li>`;
  }).join('');
}
let boardBack = 's-title';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ------------------------------------------------ buttons
const on = (id, fn) => $(id).addEventListener('click', (e) => { e.preventDefault(); audio.unlock(); audio.click(); fn(); });
on('b-story', startIntro);
on('b-endless', startEndless);
on('b-profile', openProfile);
on('b-board', () => openBoard('s-title'));
on('b-rename', () => { $('name-input').value = ''; show('s-name'); });
on('b-name-ok', () => setName($('name-input').value));
document.querySelectorAll('[data-name]').forEach((b) => b.addEventListener('click', () => { audio.unlock(); setName(b.dataset.name); }));
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => { audio.click(); if (b.closest('#s-board') && boardBack === 's-over') show('s-over'); else titleScene(); }));
on('btn-pause', () => setPaused(true));
on('b-resume', () => setPaused(false));
on('b-restart', () => { setPaused(false); scene.kind === 'endless' ? startEndless() : startStory(); });
on('b-quit', () => { setPaused(false); titleScene(); });
on('b-again', startEndless);
on('b-over-menu', titleScene);
on('b-over-board', () => openBoard('s-over'));
on('b-replay', () => startGift(storyKisses));
on('b-t-endless', startEndless);
on('b-t-menu', titleScene);
function soundChips() {
  for (const id of ['b-music', 'b-music2']) $(id).classList.toggle('off', !audio.musicOn);
  for (const id of ['b-sfx', 'b-sfx2']) $(id).classList.toggle('off', !audio.sfxOn);
}
for (const id of ['b-music', 'b-music2']) on(id, () => { audio.setMusic(!audio.musicOn); soundChips(); });
for (const id of ['b-sfx', 'b-sfx2']) on(id, () => { audio.setSfx(!audio.sfxOn); soundChips(); });
soundChips();

function setPaused(p) {
  if (!scene || (scene.kind !== 'story' && scene.kind !== 'endless')) return;
  paused = p;
  show(...(p ? ['s-pause'] : []));
}

async function setName(n) {
  n = (n || '').trim().slice(0, 16);
  if (!n) return;
  localStorage.setItem('fp.name', n);
  profile = new Profile(n);
  await profile.load();
  titleScene();
}

// ------------------------------------------------ input
let touch = null;
const pondScene = () => scene && (scene.kind === 'story' || scene.kind === 'endless') && !paused;
const pond = () => scene.obj.pond;
canvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  if (dlg) { advance(); return; }
  if (scene && scene.kind === 'gift') { canvas.setPointerCapture(e.pointerId); scene.obj.down(e.clientX, e.clientY); return; }
  if (!pondScene()) return;
  touch = { x: e.clientX, y: e.clientY, fired: false };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (scene && scene.kind === 'gift') { scene.obj.move(e.clientX, e.clientY); return; }
  if (!touch || touch.fired || !pondScene()) return;
  const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
  if (Math.hypot(dx, dy) > 26) { touch.fired = true; swipe(dx, dy); }
});
const end = (e) => {
  if (scene && scene.kind === 'gift') { scene.obj.up(); return; }
  if (touch && !touch.fired && pondScene()) pond().hop(0, 1);
  touch = null;
};
canvas.addEventListener('pointerup', end);
canvas.addEventListener('pointercancel', () => { touch = null; if (scene && scene.kind === 'gift') scene.obj.up(); });
function swipe(dx, dy) {
  if (Math.abs(dx) > Math.abs(dy)) pond().hop(Math.sign(dx), 0);
  else pond().hop(0, dy < 0 ? 1 : -1);
}
window.addEventListener('keydown', (e) => {
  audio.unlock();
  if (dlg && (e.key === ' ' || e.key === 'Enter')) { advance(); e.preventDefault(); return; }
  if (e.key === 'Escape' || e.key === 'p') { if (scene && (scene.kind === 'story' || scene.kind === 'endless')) setPaused(!paused); return; }
  if (!pondScene()) return;
  const k = e.key.toLowerCase();
  const m = { arrowup: [0, 1], w: [0, 1], ' ': [0, 1], arrowdown: [0, -1], s: [0, -1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] }[k];
  if (m) { e.preventDefault(); if (!e.repeat) pond().hop(m[0], m[1]); }
});
['pointerdown', 'touchend', 'click'].forEach((ev) => document.addEventListener(ev, () => { audio.unlock(); if (scene && scene.kind === 'title' && !audio.track) audio.playMusic('pond'); }, { capture: true }));
document.addEventListener('gesturestart', (e) => e.preventDefault());

// ------------------------------------------------ loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  requestAnimationFrame(frame);
  if (!scene) return;
  try {
    if (!paused) scene.obj.update(dt);
    scene.obj.render(ctx, W, H);
  } catch (e) {
    if (!frame.warned) { frame.warned = true; console.error(e); }
  }
}

// ------------------------------------------------ boot
(async function boot() {
  await loadProgression();
  gift = await fetchGift();
  const name = localStorage.getItem('fp.name');
  profile = new Profile(name || 'Amy');
  await profile.load();
  titleScene();
  if (!name) show('s-name');
  // debug/test shortcuts: #gift jumps to the present, #ending to the last frog
  if (location.hash === '#gift') startGift(0);
  if (location.hash === '#ending') { startStory(); const p = scene.obj.pond; p.player.row = 19; p.player.x = 4; p.cam = 15; }
  requestAnimationFrame(frame);
})();
