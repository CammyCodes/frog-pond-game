// Original music + sound effects, synthesised live with Web Audio. No audio files.
const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
function midi(n) {
  const m = /^([A-G][b#]?)(\d)$/.exec(n);
  return 12 * (parseInt(m[2], 10) + 1) + NOTE[m[1]];
}
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const chord = (s) => s.split(' ').map(midi);

// ---- original compositions (melody as [note, length in eighths]; "-" = rest)
const TRACKS = {
  pond: {
    bpm: 108, lead: 'marimba', hats: true,
    bars: [
      ['F3 A3 C4', [['A4', 2], ['C5', 1], ['A4', 1], ['F4', 2], ['G4', 1], ['A4', 1]]],
      ['D3 F3 A3', [['D5', 2], ['C5', 1], ['A4', 1], ['F4', 3], ['-', 1]]],
      ['Bb2 D3 F3', [['G4', 1], ['A4', 1], ['Bb4', 2], ['D5', 2], ['C5', 1], ['Bb4', 1]]],
      ['C3 E3 G3', [['A4', 2], ['G4', 2], ['E4', 2], ['G4', 2]]],
      ['F3 A3 C4', [['A4', 1], ['A4', 1], ['C5', 2], ['F5', 2], ['E5', 1], ['D5', 1]]],
      ['G2 Bb2 D3', [['D5', 2], ['Bb4', 2], ['G4', 2], ['A4', 1], ['Bb4', 1]]],
      ['C3 E3 G3', [['C5', 2], ['E5', 1], ['D5', 1], ['C5', 2], ['Bb4', 1], ['G4', 1]]],
      ['F3 A3 C4', [['F4', 4], ['-', 2], ['C5', 1], ['E5', 1]]],
    ],
  },
  endless: {
    bpm: 126, lead: 'marimba', hats: true, drive: true,
    bars: [
      ['C3 E3 G3', [['E5', 1], ['G5', 1], ['E5', 1], ['C5', 1], ['D5', 2], ['E5', 2]]],
      ['A2 C3 E3', [['C5', 1], ['E5', 1], ['C5', 1], ['A4', 1], ['B4', 2], ['C5', 2]]],
      ['F2 A2 C3', [['A4', 1], ['C5', 1], ['F5', 2], ['E5', 1], ['D5', 1], ['C5', 2]]],
      ['G2 B2 D3', [['B4', 1], ['D5', 1], ['G5', 2], ['F5', 1], ['E5', 1], ['D5', 2]]],
      ['C3 E3 G3', [['E5', 1], ['G5', 1], ['C6', 2], ['B5', 1], ['G5', 1], ['E5', 2]]],
      ['E2 G2 B2', [['G5', 1], ['E5', 1], ['B4', 2], ['E5', 1], ['G5', 1], ['B5', 2]]],
      ['F2 A2 C3', [['A5', 2], ['G5', 1], ['F5', 1], ['E5', 1], ['D5', 1], ['C5', 1], ['A4', 1]]],
      ['G2 B2 D3', [['B4', 2], ['D5', 1], ['G5', 1], ['G5', 2], ['-', 2]]],
    ],
  },
  romance: {
    bpm: 72, lead: 'musicbox', pad: true,
    bars: [
      ['F3 A3 C4 E4', [['C5', 2], ['A4', 1], ['C5', 1], ['F5', 4]]],
      ['A2 C3 E3 G3', [['E5', 2], ['C5', 2], ['A4', 4]]],
      ['Bb2 D3 F3 A3', [['D5', 2], ['C5', 1], ['Bb4', 1], ['A4', 2], ['G4', 2]]],
      ['C3 F3 G3', [['G4', 2], ['A4', 1], ['Bb4', 1], ['C5', 4]]],
      ['D3 F3 A3 C4', [['F5', 2], ['E5', 1], ['D5', 1], ['A4', 4]]],
      ['Bb2 D3 F3 A3', [['Bb4', 2], ['D5', 2], ['F5', 4]]],
      ['G2 Bb2 D3 F3', [['E5', 2], ['D5', 1], ['C5', 1], ['Bb4', 2], ['A4', 2]]],
      ['C3 E3 G3 Bb3', [['G4', 4], ['C5', 2], ['-', 2]]],
    ],
  },
};

class GameAudio {
  constructor() {
    this.ctx = null;
    this.musicOn = localStorage.getItem('fp.music') !== '0';
    this.sfxOn = localStorage.getItem('fp.sfx') !== '0';
    this.track = null;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
  }
  unlock() {
    if (!this.ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older Safari */ }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const c = (this.ctx = new AC());
      this.comp = c.createDynamicsCompressor();
      this.comp.threshold.value = -14; this.comp.ratio.value = 3;
      this.comp.connect(c.destination);
      this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(this.comp);
      this.music = c.createGain(); this.music.gain.value = this.musicOn ? 0.42 : 0; this.music.connect(this.master);
      this.sfx = c.createGain(); this.sfx.gain.value = this.sfxOn ? 0.9 : 0; this.sfx.connect(this.master);
      // a soft room reverb for the music
      this.verb = c.createConvolver(); this.verb.buffer = this.impulse(1.8);
      const vg = c.createGain(); vg.gain.value = 0.28; this.verb.connect(vg); vg.connect(this.music);
      const len = c.sampleRate * 2;
      this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.ctx.suspend(); else this.ctx.resume();
      });
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
  }
  impulse(sec) {
    const c = this.ctx, n = Math.floor(c.sampleRate * sec);
    const b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    }
    return b;
  }
  get now() { return this.ctx ? this.ctx.currentTime : 0; }
  setMusic(on) {
    this.musicOn = on; localStorage.setItem('fp.music', on ? '1' : '0');
    if (this.ctx) this.music.gain.setTargetAtTime(on ? 0.42 : 0, this.now, 0.1);
  }
  setSfx(on) {
    this.sfxOn = on; localStorage.setItem('fp.sfx', on ? '1' : '0');
    if (this.ctx) this.sfx.gain.setTargetAtTime(on ? 0.9 : 0, this.now, 0.05);
  }

  // ------------------------------------------------ music
  playMusic(name) {
    if (!this.ctx) return;
    if (this.track && this.track.name === name) return;
    const tr = TRACKS[name];
    this.track = { name, ...tr, events: this.compile(tr) };
    this.step = 0;
    this.nextTime = this.now + 0.15;
    if (!this.timer) this.timer = setInterval(() => this.tick(), 40);
  }
  stopMusic() {
    this.track = null;
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
  }
  compile(tr) {
    const ev = [];
    tr.bars.forEach(([ch, mel], b) => {
      const base = b * 8;
      const notes = chord(ch);
      ev.push({ at: base, type: 'chord', notes, len: 8 });
      let s = 0;
      for (const [n, l] of mel) { if (n !== '-') ev.push({ at: base + s, type: 'lead', m: midi(n), len: l }); s += l; }
    });
    return { list: ev, total: tr.bars.length * 8 };
  }
  tick() {
    if (!this.track || !this.ctx) return;
    const tr = this.track, e8 = 60 / tr.bpm / 2;
    while (this.nextTime < this.now + 0.25) {
      const st = this.step % tr.events.total, t = this.nextTime;
      for (const e of tr.events.list) {
        if (e.at !== st) continue;
        if (e.type === 'lead') (tr.lead === 'musicbox' ? this.musicbox : this.marimba).call(this, t, hz(e.m), e.len * e8, 0.5);
        else {
          const root = e.notes[0];
          if (tr.pad) this.pad(t, e.notes.map(hz), e.len * e8);
          if (tr.lead === 'musicbox') {
            e.notes.forEach((n, i) => this.musicbox(t + i * e8 * 0.5 + e8 * 2, hz(n + 12), e8 * 4, 0.13));
          }
        }
      }
      // bass + offbeat chords + hats for the bouncy tracks
      const bar = Math.floor(st / 8), inBar = st % 8;
      const ch = chord(tr.bars[bar][0]);
      if (tr.lead === 'marimba') {
        if (inBar === 0) this.bass(t, hz(ch[0] - 12), e8 * 1.8);
        if (inBar === 4) this.bass(t, hz(ch[0] - 5), e8 * 1.8);
        if (tr.drive && (inBar === 3 || inBar === 7)) this.bass(t, hz(ch[0] - 12), e8 * 0.8, 0.5);
        if (inBar % 2 === 1) ch.forEach((n) => this.marimba(t, hz(n + 12), e8, 0.09, true));
        if (tr.hats) this.hat(t, inBar % 2 ? 0.05 : 0.025);
      } else if (inBar === 0) this.bass(t, hz(ch[0] - 12), e8 * 7, 0.45, 'sine');
      this.nextTime += e8;
      this.step++;
    }
  }
  marimba(t, f, dur, vel, quiet) {
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), g2 = c.createGain();
    o.type = 'sine'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 4;
    const d = Math.min(0.9, dur + 0.25);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * 0.6, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    g2.gain.setValueAtTime(vel * 0.16, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    o.connect(g); o2.connect(g2); g.connect(this.music); g2.connect(this.music);
    if (!quiet) g.connect(this.verb);
    o.start(t); o2.start(t); o.stop(t + d + 0.05); o2.stop(t + 0.1);
  }
  musicbox(t, f, dur, vel) {
    const c = this.ctx, g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * 0.5, t + 0.003); g.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
    g.connect(this.music); g.connect(this.verb);
    [[1, 1], [3, 0.18], [5.04, 0.06]].forEach(([k, a]) => {
      const o = c.createOscillator(), og = c.createGain();
      o.type = 'sine'; o.frequency.value = f * k; og.gain.value = a;
      o.connect(og); og.connect(g); o.start(t); o.stop(t + 1.7);
    });
  }
  bass(t, f, dur, vel = 0.55, type = 'triangle') {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * 0.5, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.music); o.start(t); o.stop(t + dur + 0.05);
  }
  pad(t, fs, dur) {
    const c = this.ctx, lp = c.createBiquadFilter(), g = c.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 900;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.5); g.gain.setValueAtTime(0.05, t + dur - 0.3); g.gain.linearRampToValueAtTime(0, t + dur + 0.4);
    lp.connect(g); g.connect(this.music);
    fs.forEach((f) => [-6, 6].forEach((det) => {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
      o.connect(lp); o.start(t); o.stop(t + dur + 0.5);
    }));
  }
  hat(t, vel) {
    const c = this.ctx, s = c.createBufferSource(), hp = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; hp.type = 'highpass'; hp.frequency.value = 7500;
    g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    s.connect(hp); hp.connect(g); g.connect(this.music); s.start(t, Math.random()); s.stop(t + 0.05);
  }

  // ------------------------------------------------ sfx helpers
  tone(type, f0, f1, dur, vol, delay = 0, out) {
    if (!this.ctx) return;
    const c = this.ctx, t = this.now + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(out || this.sfx); o.start(t); o.stop(t + dur + 0.02);
  }
  noise(dur, ftype, f0, f1, vol, delay = 0, q = 1) {
    if (!this.ctx) return;
    const c = this.ctx, t = this.now + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; f.type = ftype; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.02);
  }
  chime(notes, gap, vol = 0.25, delay = 0) {
    notes.forEach((n, i) => {
      this.tone('sine', hz(midi(n)), hz(midi(n)) * 0.999, 0.7, vol, delay + i * gap);
      this.tone('sine', hz(midi(n)) * 3, hz(midi(n)) * 3, 0.25, vol * 0.15, delay + i * gap);
    });
  }

  // ------------------------------------------------ game sounds
  hop() { this.tone('sine', 380 + Math.random() * 40, 760, 0.09, 0.22); this.noise(0.03, 'highpass', 3000, 3000, 0.05); }
  land() { this.tone('sine', 220, 110, 0.07, 0.12); }
  kiss() {
    // "mwah": a little lip pop + breathy vowel + sparkle
    this.tone('sine', 1100, 320, 0.06, 0.32);
    this.noise(0.22, 'bandpass', 900, 1600, 0.16, 0.04, 3);
    this.tone('triangle', 520, 700, 0.18, 0.06, 0.05);
    this.chime(['A5', 'C6', 'E6'], 0.06, 0.12, 0.12);
  }
  ribbit(pitch = 1) {
    if (!this.ctx) return;
    [0, 0.17].forEach((d, i) => {
      const c = this.ctx, t = this.now + 0.25 + d;
      const o = c.createOscillator(), am = c.createOscillator(), amg = c.createGain(), bp = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(150 * pitch * (i ? 0.92 : 1), t); o.frequency.linearRampToValueAtTime(115 * pitch, t + 0.12);
      am.frequency.value = 34; amg.gain.value = 0.5;
      bp.type = 'bandpass'; bp.frequency.value = 850 * pitch; bp.Q.value = 2.5;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      const vca = c.createGain(); vca.gain.value = 0.5;
      am.connect(amg); amg.connect(vca.gain);
      o.connect(bp); bp.connect(vca); vca.connect(g); g.connect(this.sfx);
      o.start(t); am.start(t); o.stop(t + 0.15); am.stop(t + 0.15);
    });
  }
  splash() {
    this.noise(0.5, 'lowpass', 4000, 300, 0.4);
    this.tone('sine', 420, 70, 0.3, 0.25, 0.02);
    this.noise(0.25, 'bandpass', 1800, 900, 0.12, 0.12, 2);
  }
  honk() { this.tone('square', 320, 260, 0.16, 0.1); this.tone('square', 300, 240, 0.16, 0.1, 0.17); }
  bonk() { this.tone('sine', 300, 90, 0.2, 0.3); this.noise(0.08, 'lowpass', 1200, 300, 0.2); }
  pickup() { this.chime(['E6', 'B6'], 0.07, 0.18); }
  golden() { this.chime(['C6', 'E6', 'G6', 'C7', 'E7'], 0.05, 0.16); }
  combo(n) { this.tone('triangle', 600 + n * 80, 900 + n * 100, 0.12, 0.12); }
  levelUp() { this.chime(['C5', 'E5', 'G5', 'C6', 'G5', 'C6', 'E6'], 0.09, 0.2); }
  click() { this.tone('sine', 900, 700, 0.04, 0.1); }
  heartLost() { this.tone('triangle', 500, 200, 0.35, 0.18); }
  gameOver() { this.chime(['G5', 'E5', 'C5', 'G4'], 0.16, 0.2); }
  magic() {
    for (let i = 0; i < 14; i++) this.tone('sine', hz(midi('C5') + [0, 4, 7, 11, 14, 16, 19][i % 7] + 12 * Math.floor(i / 7)), 2000, 0.35, 0.08, i * 0.06);
    this.noise(1.6, 'highpass', 4000, 9000, 0.12, 0.1);
  }
  poof() { this.noise(0.6, 'bandpass', 600, 3000, 0.35, 0, 0.7); this.tone('sine', 200, 900, 0.4, 0.15); }
  whoosh() { this.noise(0.5, 'bandpass', 400, 2400, 0.2, 0, 1.2); }
  confetti() { for (let i = 0; i < 10; i++) this.noise(0.05, 'bandpass', 2000 + Math.random() * 3000, 1500, 0.15, i * 0.035 + Math.random() * 0.02, 4); }
  reveal() { this.chime(['F5', 'A5', 'C6', 'E6', 'F6'], 0.12, 0.22); }

  // ------------------------------------------------ the tear strip (granular paper rip that follows the finger)
  ripStart() {
    if (!this.ctx) return;
    const c = this.ctx;
    this.ripSrc = c.createBufferSource(); this.ripSrc.buffer = this.noiseBuf; this.ripSrc.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 0.7;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
    this.ripHi = c.createGain(); this.ripHi.gain.value = 0;
    this.ripLo = c.createGain(); this.ripLo.gain.value = 0;
    this.ripSrc.connect(bp); bp.connect(this.ripHi); this.ripHi.connect(this.sfx);
    this.ripSrc.connect(lp); lp.connect(this.ripLo); this.ripLo.connect(this.sfx);
    this.ripBp = bp;
    this.ripSrc.start();
    this.grainDebt = 0;
  }
  // speed in px/s, dt in s
  ripMove(speed, dt) {
    if (!this.ctx || !this.ripSrc) return;
    const k = Math.min(1, speed / 1400), t = this.now;
    this.ripHi.gain.setTargetAtTime(0.05 + k * 0.32, t, 0.015);
    this.ripLo.gain.setTargetAtTime(k * 0.35, t, 0.02);
    this.ripBp.frequency.setTargetAtTime(1800 + k * 2600, t, 0.03);
    // crackle grains: the fibres snapping
    this.grainDebt += speed * dt / 7;
    let n = 0;
    while (this.grainDebt > 1 && n < 14) {
      this.grainDebt -= 1; n++;
      this.grain(t + Math.random() * dt, 0.25 + k * 0.55);
    }
    if (n && navigator.vibrate && Math.random() < 0.3) navigator.vibrate(4);
  }
  grain(t, vol) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; f.type = 'bandpass'; f.frequency.value = 1200 + Math.random() * 4800; f.Q.value = 1.5 + Math.random() * 3;
    const d = 0.004 + Math.random() * 0.012;
    g.gain.setValueAtTime(vol * (0.4 + Math.random() * 0.6), t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t, Math.random() * 1.8); s.stop(t + d + 0.01);
  }
  ripStop() {
    if (!this.ripSrc) return;
    const t = this.now;
    this.ripHi.gain.setTargetAtTime(0, t, 0.03); this.ripLo.gain.setTargetAtTime(0, t, 0.03);
    const s = this.ripSrc; this.ripSrc = null;
    setTimeout(() => { try { s.stop(); } catch (e) { /* already stopped */ } }, 300);
  }
  ripSnap() {
    // the strip coming free: crisp tearing burst + papery flap
    for (let i = 0; i < 18; i++) this.grain(this.now + i * 0.006, 0.8);
    this.noise(0.18, 'bandpass', 3500, 1200, 0.3, 0.02, 1.2);
    this.noise(0.35, 'lowpass', 900, 200, 0.25, 0.08);
    if (navigator.vibrate) navigator.vibrate([12, 30, 8]);
  }
}

export const audio = new GameAudio();
