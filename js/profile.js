// Levels, XP, stats, unlocks + syncing with the Pi (with an offline fallback in localStorage).
export let PROG = null;
let STATIC = false; // true when hosted as a plain website with no Pi API: everything stays on the device

export async function loadProgression() {
  PROG = await (await fetch('progression.json', { cache: 'no-cache' })).json();
  return PROG;
}
export function xpForNext(level) {
  const x = PROG.xp;
  return Math.round(x.base + x.step * Math.pow(level - 1, x.exp));
}
export function levelFromXp(xp) {
  let l = 1, rem = xp;
  while (rem >= xpForNext(l) && l < 99) { rem -= xpForNext(l); l++; }
  return { level: l, into: rem, need: xpForNext(l) };
}
export function titleFor(level) {
  let t = PROG.titles[0][1];
  for (const [l, name] of PROG.titles) if (level >= l) t = name;
  return t;
}
export function isUnlocked(u, level, storyDone) { return u.story ? !!storyDone : level >= u.level; }
export function unlockedKeys(level, storyDone) {
  return PROG.unlocks.filter((u) => isUnlocked(u, level, storyDone)).map((u) => `${u.type}:${u.id}`);
}
export function runXp(run) {
  const k = PROG.xpPerRun;
  return Math.floor(run.score / k.scoreDiv) + run.kisses * k.kiss + run.golden * k.golden + (run.dragonflies || 0) * k.dragonfly;
}

const DEFAULT_STATS = { runs: 0, bestScore: 0, totalScore: 0, kisses: 0, golden: 0, dragonflies: 0, furthest: 0, bestCombo: 0, splashes: 0, playSeconds: 0, storyDone: false, storyKisses: 0 };
const DEFAULT_EQUIP = { outfit: 'blush', tiara: 'classic', trail: 'hearts' };

async function api(path, body) {
  if (STATIC && path.startsWith('api/')) throw new Error('static site');
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), 6000);
  try {
    const r = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal } : { signal: ctl.signal, cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(to); }
}
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2));

export class Profile {
  constructor(name) {
    this.name = name;
    this.online = false;
    const cached = JSON.parse(localStorage.getItem(this.key) || 'null');
    this.data = cached || { name, xp: 0, stats: { ...DEFAULT_STATS }, equipped: { ...DEFAULT_EQUIP } };
    this.data.stats = { ...DEFAULT_STATS, ...this.data.stats };
    this.data.equipped = { ...DEFAULT_EQUIP, ...this.data.equipped };
  }
  get key() { return 'fp.profile.' + this.name.toLowerCase(); }
  save() { localStorage.setItem(this.key, JSON.stringify(this.data)); }
  get lv() { return levelFromXp(this.data.xp); }
  get level() { return this.lv.level; }
  get title() { return titleFor(this.level); }
  get equipped() { return this.data.equipped; }
  get stats() { return this.data.stats; }
  owns(type, id) { return unlockedKeys(this.level, this.stats.storyDone).includes(`${type}:${id}`); }

  adopt(server) {
    this.data = { name: server.name, xp: server.xp, stats: { ...DEFAULT_STATS, ...server.stats }, equipped: { ...DEFAULT_EQUIP, ...server.equipped } };
    this.save();
  }
  async load() {
    await this.flush();
    try {
      this.adopt(await api('api/profile?name=' + encodeURIComponent(this.name)));
      this.online = true;
    } catch (e) { this.online = false; }
    return this;
  }
  queue() { return JSON.parse(localStorage.getItem('fp.queue') || '[]'); }
  async flush() {
    const q = this.queue();
    if (!q.length) return;
    const left = [];
    for (const item of q) {
      try { await api(item.path, item.body); } catch (e) { left.push(item); }
    }
    localStorage.setItem('fp.queue', JSON.stringify(left));
  }
  enqueue(path, body) {
    if (STATIC) return;
    const q = this.queue(); q.push({ path, body });
    localStorage.setItem('fp.queue', JSON.stringify(q));
  }

  applyLocal(run) {
    const s = this.data.stats;
    s.runs++; s.bestScore = Math.max(s.bestScore, run.score); s.totalScore += run.score; s.kisses += run.kisses; s.golden += run.golden;
    s.dragonflies += run.dragonflies || 0; s.furthest = Math.max(s.furthest, run.distance); s.bestCombo = Math.max(s.bestCombo, run.bestCombo);
    s.splashes += run.splashes || 0; s.playSeconds += Math.round(run.duration || 0);
    this.data.xp += runXp(run);
    this.save();
    const board = JSON.parse(localStorage.getItem('fp.localBoard') || '[]');
    board.push({ name: this.name, score: run.score, level: this.level, at: new Date().toISOString(), kisses: run.kisses });
    board.sort((a, b) => b.score - a.score);
    localStorage.setItem('fp.localBoard', JSON.stringify(board.slice(0, 10)));
  }

  // returns {xpGained, before:{level,..}, after:{level,..}, newUnlocks:[], bestBefore, rank}
  async submitRun(run) {
    run.clientId = uid();
    run.name = this.name;
    run.mode = 'endless';
    const before = this.lv, unlockedBefore = unlockedKeys(before.level, this.stats.storyDone), bestBefore = this.stats.bestScore;
    let rank = null;
    try {
      const res = await api('api/run', run);
      this.adopt(res.profile);
      rank = res.rank;
      this.online = true;
    } catch (e) {
      this.applyLocal(run);
      this.enqueue('api/run', run);
      this.online = false;
    }
    const after = this.lv;
    const newUnlocks = unlockedKeys(after.level, this.stats.storyDone).filter((k) => !unlockedBefore.includes(k));
    return { xpGained: runXp(run), before, after, newUnlocks, bestBefore, rank };
  }
  async storyComplete(kisses) {
    const first = !this.stats.storyDone;
    this.stats.storyDone = true;
    this.stats.storyKisses = Math.max(this.stats.storyKisses, kisses);
    this.stats.kisses += kisses;
    this.save();
    const body = { name: this.name, kisses };
    try { this.adopt(await api('api/story', body)); } catch (e) { this.enqueue('api/story', body); }
    return first;
  }
  async equip(type, id) {
    if (!this.owns(type, id)) return false;
    this.data.equipped[type] = id;
    this.save();
    const body = { name: this.name, equipped: this.data.equipped };
    try { await api('api/equip', body); } catch (e) { this.enqueue('api/equip', body); }
    return true;
  }
}

export async function fetchLeaderboard() {
  try { return { online: true, rows: await api('api/leaderboard') }; }
  catch (e) { return { online: false, rows: JSON.parse(localStorage.getItem('fp.localBoard') || '[]') }; }
}
export async function fetchGift() {
  try { return await api('api/gift'); } catch (e) { STATIC = e.message === 'HTTP 404'; }
  try { return await api('gift.json'); } catch (e) { return {}; }
}
