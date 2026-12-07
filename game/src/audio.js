// audio.js — all sound is synthesized with WebAudio: no audio files, no
// network. Whistles, boot thumps, a goal jingle, and crowd noise made from
// filtered noise so the stands can roar when the ball crosses the line.

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.cheerGain = null;
  }

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  // Short filtered-noise burst = a boot hitting the ball.
  kick(power = 0.5) {
    const ctx = this.ensure(); if (!ctx || this.muted) return;
    const dur = 0.09;
    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 900;
    const g = ctx.createGain(); g.gain.value = 0.25 + power * 0.45;
    src.connect(filt); filt.connect(g); g.connect(ctx.destination);
    src.start();
  }

  // A pea-whistle: two quick blasts, or one long one for full time.
  whistle(long = false) {
    const ctx = this.ensure(); if (!ctx || this.muted) return;
    const blast = (t0, dur) => {
      const o = ctx.createOscillator(); o.type = 'square';
      o.frequency.setValueAtTime(2350, t0);
      o.frequency.setValueAtTime(2150, t0 + dur / 2);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02);
      g.gain.setValueAtTime(0.12, t0 + dur - 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(t0); o.stop(t0 + dur + 0.05);
    };
    const now = ctx.currentTime;
    if (long) { blast(now, 0.5); blast(now + 0.6, 0.5); blast(now + 1.2, 0.9); }
    else { blast(now, 0.28); blast(now + 0.38, 0.28); }
  }

  // Little rising arpeggio when a goal goes in.
  goalJingle() {
    const ctx = this.ensure(); if (!ctx || this.muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const t0 = ctx.currentTime + i * 0.09;
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
      o.connect(g); g.connect(ctx.destination);
      o.start(t0); o.stop(t0 + 0.4);
    });
  }

  click() {
    const ctx = this.ensure(); if (!ctx || this.muted) return;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 660;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.12, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.1);
  }

  // Crowd roar: looped noise through a bandpass, swells then fades.
  cheer() {
    const ctx = this.ensure(); if (!ctx || this.muted) return;
    const dur = 2.6;
    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = 'bandpass'; filt.frequency.value = 700; filt.Q.value = 0.6;
    const g = ctx.createGain();
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.32, now + 0.25);
    g.gain.setValueAtTime(0.32, now + 1.4);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filt); filt.connect(g); g.connect(ctx.destination);
    src.start(now); src.stop(now + dur);
  }
}
