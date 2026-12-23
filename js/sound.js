// Real recordings only, no synth. Any sound named in voices/voices.json (Ethan's own recordings) replaces the stock one.
const STOCK = {
  tap: ['pop1', 'pop2'], pop: ['pop1', 'pop2', 'pop3'], ribbit: ['ribbit1', 'ribbit2', 'ribbit3'], croak1: ['ribbit1'], croak2: ['ribbit2'], croak3: ['croak1'], croak4: ['croak2'],
  mwah: ['mwah'], burp: ['burp'], gurgle: ['gurgle1', 'gurgle2'], yum: ['eat1', 'eat2'], giggle: ['giggle'], yay: ['giggle'], oops: ['oops'], boing: ['boing1', 'boing2'],
  splash: ['splash1', 'splash2'], scrub: ['scrub1', 'scrub2', 'scrub3'], shower: ['shower'], ting: ['ting1', 'ting2'], bell: ['bell'], paper: ['paper1', 'paper2'], buzz: ['buzz'], slurp: ['slurp'], snore: ['snore'],
};
const VOL = { tap: .45, boing: .5, splash: .6, ting: .4, bell: .5, burp: 1, buzz: .35, scrub: .5, shower: .5, mwah: .9, gurgle: .7 };
let ctx, master, music, mGain, cur = '', muted = false, voices = {}; const buf = {}, raw = {};
export async function preload(step) {
  try { voices = await (await fetch('voices/voices.json', { cache: 'no-cache' })).json(); } catch { voices = {}; }
  const files = new Set(); for (const k in STOCK) (voices[k] ? voices[k].map((v) => 'voices/' + v) : STOCK[k].map((v) => `sfx/${v}.mp3`)).forEach((f) => files.add(f));
  await Promise.all([...files].map(async (f) => { try { raw[f] = await (await fetch(f)).arrayBuffer(); } catch { /* skip it */ } step(); }));
}
const load = async (f) => { if (buf[f]) return buf[f]; const d = raw[f] || await (await fetch(f)).arrayBuffer(); delete raw[f]; return (buf[f] = await new Promise((ok, no) => ctx.decodeAudioData(d, ok, no))); };
/** Call from a tap. */
export function unlock() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older iOS */ }
  ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.connect(ctx.destination); master.gain.value = muted ? 0 : 1; ctx.resume();
  Object.keys(raw).forEach((f) => load(f).catch(() => {})); if (cur) { const c = cur; cur = ''; song(c); }
}
export function play(name, o = {}) {
  if (!ctx || muted) return; const mine = voices[name]; const l = mine ? mine.map((v) => 'voices/' + v) : (STOCK[name] || []).map((v) => `sfx/${v}.mp3`); if (!l.length) return;
  load(l[Math.floor(Math.random() * l.length)]).then((b) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = mine ? 1 + ((o.rate || 1) - 1) * .5 : o.rate || 1; g.gain.value = (VOL[name] ?? .75) * (o.vol || 1); s.connect(g).connect(master); s.start(); }).catch(() => {});
}
export async function song(name, vol = .3) {
  if (cur === name) return; cur = name; if (!ctx) return; const t = ctx.currentTime;
  if (music) { const m = music, g = mGain; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .9); m.stop(t + 1); music = null; }
  if (!name) return;
  try { const b = await load(`music/${name}.mp3`); if (cur !== name) return; music = ctx.createBufferSource(); mGain = ctx.createGain(); music.buffer = b; music.loop = true; mGain.gain.setValueAtTime(0, ctx.currentTime); mGain.gain.linearRampToValueAtTime(vol, ctx.currentTime + 1.2); music.connect(mGain).connect(master); music.start(); } catch { cur = ''; }
}
export function duck(ms = 1500) { if (!mGain || !music) return; const t = ctx.currentTime; mGain.gain.cancelScheduledValues(t); mGain.gain.setTargetAtTime(.04, t, .08); mGain.gain.setTargetAtTime(.3, t + ms / 1000, .5); }
export function toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : 1; return muted; }
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
