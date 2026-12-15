// ============ Audio: WebAudio chiptune sequencer + SFX ============
'use strict';

const AUDIO = {
  ctx: null, master: null, musicGain: null, sfxGain: null,
  muted: false, track: null, timer: null,
  step: 0, nextTime: 0, bpm: 120,

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = 0.42;
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = 0.5;
      this.sfxGain.connect(this.master);
      if (this.track) { const t = this.track; this.track = null; this.setTrack(t); }
    } catch (e) { /* no audio */ }
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  },

  // ---------- instruments ----------
  tone(freq, t, dur, type = 'square', gain = 0.2, dest) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(dest || this.musicGain);
    o.start(t); o.stop(t + dur + 0.02);
  },
  noise(t, dur, gain = 0.15, hp = 6000, dest) {
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest || this.musicGain);
    src.start(t);
  },
  kick(t, gain = 0.5) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o.connect(g); g.connect(this.musicGain);
    o.start(t); o.stop(t + 0.2);
  },

  // ---------- tracks: step patterns (16 steps per bar) ----------
  // midi helper
  f(m) { return 440 * Math.pow(2, (m - 69) / 12); },

  TRACKS: {
    title: {
      bpm: 84,
      bar(step, t) {
        const s = step % 16;
        // gentle arpeggio Am: A3 C4 E4 A4 ...
        const arp = [57, 60, 64, 69, 64, 60];
        if (s % 2 === 0) AUDIO.tone(AUDIO.f(arp[(s / 2) % 6] + 12), t, 0.5, 'triangle', 0.10);
        if (s === 0) AUDIO.tone(AUDIO.f(45), t, 1.6, 'sine', 0.16);
        if (s === 8) AUDIO.tone(AUDIO.f(52), t, 1.2, 'sine', 0.12);
        if (s === 12 && Math.random() < 0.6) AUDIO.noise(t, 0.4, 0.02, 9000);
      },
    },
    level: {
      bpm: 128,
      bar(step, t) {
        const s = step % 16;
        const bassLine = [33, 33, 45, 33, 36, 33, 40, 33]; // A1 A2...
        if (s % 2 === 0) AUDIO.tone(AUDIO.f(bassLine[(s / 2) % 8]), t, 0.16, 'square', 0.13);
        if (s % 4 === 2) AUDIO.noise(t, 0.05, 0.05, 8000);            // hat
        if (s === 0 || s === 8) AUDIO.kick(t, 0.35);
        if (s === 4 || s === 12) AUDIO.noise(t, 0.09, 0.10, 2000);    // snare-ish
        // sparse lead pluck
        const lead = [69, -1, 72, -1, 76, -1, 72, 69, -1, 67, -1, 69, -1, -1, -1, -1];
        if (lead[s] > 0) AUDIO.tone(AUDIO.f(lead[s]), t, 0.2, 'triangle', 0.09);
      },
    },
    party: {
      bpm: 128,
      bar(step, t) {
        const s = step % 16;
        const bassLine = [33, 33, 45, 33, 36, 36, 48, 36, 31, 31, 43, 31, 36, 38, 40, 42];
        if (s % 2 === 0) AUDIO.tone(AUDIO.f(bassLine[s % 16]), t, 0.15, 'square', 0.14);
        if (s % 4 === 0) AUDIO.kick(t, 0.5);
        if (s % 4 === 2) AUDIO.noise(t, 0.05, 0.06, 8000);
        if (s === 4 || s === 12) AUDIO.noise(t, 0.1, 0.12, 1800);
        const lead = [69, 72, 76, 72, 69, 72, 76, 79, 67, 71, 74, 71, 69, 72, 76, 81];
        AUDIO.tone(AUDIO.f(lead[s]), t, 0.14, 'square', 0.055);
      },
    },
    boss: {
      bpm: 140,
      bar(step, t) {
        const s = step % 16;
        const bassLine = [29, 29, 41, 29, 32, 29, 36, 34]; // D minor-ish dark
        if (s % 2 === 0) AUDIO.tone(AUDIO.f(bassLine[(s / 2) % 8]), t, 0.14, 'sawtooth', 0.10);
        if (s % 4 === 0) AUDIO.kick(t, 0.55);
        if (s % 8 === 4) AUDIO.noise(t, 0.12, 0.13, 1500);
        if (s % 2 === 1) AUDIO.noise(t, 0.03, 0.03, 9000);
        const lead = [65, -1, 68, -1, 72, -1, 71, 68, 65, -1, 64, -1, 68, -1, 70, 68];
        if (lead[s] > 0) AUDIO.tone(AUDIO.f(lead[s]), t, 0.3, 'triangle', 0.08);
      },
    },
  },

  setTrack(name) {
    if (this.track === name) return;
    this.track = name;
    if (!this.ctx) return;                 // will start on unlock
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (!name || !this.TRACKS[name]) return;
    this.step = 0;
    this.bpm = this.TRACKS[name].bpm;
    this.nextTime = this.ctx.currentTime + 0.05;
    const stepDur = () => 60 / this.bpm / 4;
    this.timer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      while (this.nextTime < this.ctx.currentTime + 0.12) {
        this.TRACKS[name].bar(this.step, this.nextTime);
        this.step++;
        this.nextTime += stepDur();
      }
    }, 30);
  },

  // ---------- SFX ----------
  sfx(fn) { if (!this.ctx || this.muted) return; fn(this.ctx.currentTime, this.sfxGain); },
  jump()   { this.sfx((t, d) => { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(600, t + 0.12); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); o.connect(g); g.connect(d); o.start(t); o.stop(t + 0.2); }); },
  collect(n = 0) { this.sfx((t, d) => { AUDIO.tone(AUDIO.f(81 + (n % 3) * 2), t, 0.09, 'square', 0.10, d); AUDIO.tone(AUDIO.f(88 + (n % 3) * 2), t + 0.07, 0.14, 'square', 0.10, d); }); },
  shoot()  { this.sfx((t, d) => { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(400, t + 0.1); g.gain.setValueAtTime(0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); o.connect(g); g.connect(d); o.start(t); o.stop(t + 0.15); }); },
  hurt()   { this.sfx((t, d) => { AUDIO.noise(t, 0.2, 0.2, 400, d); const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.25); g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g); g.connect(d); o.start(t); o.stop(t + 0.35); }); },
  slam()   { this.sfx((t, d) => { AUDIO.kick(t, 0.8); AUDIO.noise(t, 0.3, 0.2, 200, d); }); },
  beat(perfect) { this.sfx((t, d) => { if (perfect) { AUDIO.tone(AUDIO.f(84), t, 0.1, 'square', 0.12, d); AUDIO.tone(AUDIO.f(91), t + 0.06, 0.16, 'square', 0.12, d); } else AUDIO.tone(AUDIO.f(76), t, 0.1, 'square', 0.08, d); }); },
  select() { this.sfx((t, d) => { AUDIO.tone(AUDIO.f(72), t, 0.08, 'square', 0.1, d); AUDIO.tone(AUDIO.f(79), t + 0.06, 0.12, 'square', 0.1, d); }); },
  fanfare(){ this.sfx((t, d) => { [69, 72, 76, 81].forEach((m, i) => AUDIO.tone(AUDIO.f(m), t + i * 0.12, 0.3, 'square', 0.11, d)); }); },
};