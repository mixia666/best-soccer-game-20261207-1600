// crowd.js — the stands: dots of supporters around the pitch who bounce
// when the game gets exciting, plus the confetti that rains on a goal.

import { PITCH } from './pitch.js';

const SHIRT_COLORS = ['#e03131', '#1971c2', '#ffd43b', '#ffffff', '#ff922b', '#69b7ff', '#ffa8a8', '#2f9e44'];

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Crowd {
  constructor() {
    const rnd = mulberry32(20261207);
    this.fans = [];
    // stands on all four sides of the pitch
    const rows = [
      { x0: PITCH.x - 66, y0: PITCH.y - 62, x1: PITCH.x + PITCH.w + 66, y1: PITCH.y - 18, step: 17 },
      { x0: PITCH.x - 66, y0: PITCH.y + PITCH.h + 18, x1: PITCH.x + PITCH.w + 66, y1: PITCH.y + PITCH.h + 62, step: 17 },
      { x0: PITCH.x - 66, y0: PITCH.y + 20, x1: PITCH.x - 22, y1: PITCH.y + PITCH.h - 20, step: 17 },
      { x0: PITCH.x + PITCH.w + 22, y0: PITCH.y + 20, x1: PITCH.x + PITCH.w + 66, y1: PITCH.y + PITCH.h - 20, step: 17 },
    ];
    for (const r of rows) {
      for (let x = r.x0; x <= r.x1; x += r.step) {
        for (let y = r.y0; y <= r.y1; y += 15) {
          if (rnd() < 0.82) {
            this.fans.push({
              x: x + (rnd() * 6 - 3), y: y + (rnd() * 4 - 2),
              color: SHIRT_COLORS[Math.floor(rnd() * SHIRT_COLORS.length)],
              phase: rnd() * Math.PI * 2,
              speed: 6 + rnd() * 5,
            });
          }
        }
      }
    }
    this.excitement = 0; // 0 calm .. 1 roaring
    this.confetti = [];
  }

  celebrate() {
    this.excitement = 1;
    const rnd = Math.random;
    for (let i = 0; i < 260; i++) {
      this.confetti.push({
        x: 200 + rnd() * 880, y: -20 - rnd() * 140,
        vx: (rnd() - 0.5) * 60, vy: 90 + rnd() * 130,
        color: SHIRT_COLORS[Math.floor(rnd() * SHIRT_COLORS.length)],
        size: 4 + rnd() * 5, rot: rnd() * Math.PI, vr: (rnd() - 0.5) * 8,
      });
    }
  }

  update(dt) {
    this.excitement = Math.max(0, this.excitement - dt * 0.35);
    for (const c of this.confetti) {
      c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
    }
    this.confetti = this.confetti.filter((c) => c.y < 740);
  }

  draw(ctx, t) {
    for (const f of this.fans) {
      const bounce = this.excitement * Math.abs(Math.sin(t * f.speed + f.phase)) * 7;
      ctx.fillStyle = f.color;
      ctx.beginPath(); ctx.arc(f.x, f.y - bounce, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Confetti falls over the pitch, so it is drawn after the pitch and the
  // players, never under them.
  drawConfetti(ctx) {
    for (const c of this.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y); ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
      ctx.restore();
    }
  }
}
