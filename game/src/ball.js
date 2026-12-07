// ball.js — the ball: physics, dribbling, kicks, and drawing.
// A shot can rise: the ball has a height z, so a hard strike lifts it and
// its shadow stays on the grass while the ball itself climbs.

import { PITCH, goals, inGoalMouth } from './pitch.js';

export class Ball {
  constructor() {
    this.reset();
  }

  reset() {
    const cx = PITCH.x + PITCH.w / 2, cy = PITCH.y + PITCH.h / 2;
    this.x = cx; this.y = cy;
    this.vx = 0; this.vy = 0;
    this.z = 0; this.vz = 0;
    this.lastTouch = null; // 'home' | 'away'
    this.spin = 0;
  }

  // A kick: direction (dx, dy) unit-ish, power in px/s, lift 0..1 for height.
  kick(dx, dy, power, lift, team) {
    const len = Math.hypot(dx, dy) || 1;
    this.vx = (dx / len) * power;
    this.vy = (dy / len) * power;
    this.vz = lift * 260;
    if (this.z === 0 && lift > 0.05) this.z = 1;
    this.lastTouch = team;
  }

  // Nudge the ball along with a dribbling player so it stays at their feet.
  dribble(px, py, pvx, pvy, dt) {
    const dx = this.x - px, dy = this.y - py;
    const d = Math.hypot(dx, dy);
    const target = 15;
    if (d > target) {
      const pull = Math.min(1, dt * 14);
      this.x += (px + (dx / (d || 1)) * target - this.x) * pull;
      this.y += (py + (dy / (d || 1)) * target - this.y) * pull;
    }
    this.vx = this.vx * 0.6 + pvx * 0.4;
    this.vy = this.vy * 0.6 + pvy * 0.4;
  }

  // Returns 'home' | 'away' when a goal is scored, else null.
  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // friction on the grass; less while airborne
    const f = this.z > 2 ? 0.12 : 0.9;
    const damp = Math.max(0, 1 - f * dt);
    this.vx *= damp; this.vy *= damp;
    if (Math.hypot(this.vx, this.vy) < 4) { this.vx = 0; this.vy = 0; }
    // height: gravity pulls the ball back down
    if (this.z > 0 || this.vz !== 0) {
      this.z += this.vz * dt;
      this.vz -= 620 * dt;
      if (this.z <= 0) { this.z = 0; this.vz = 0; }
    }
    this.spin += Math.hypot(this.vx, this.vy) * dt * 0.02;

    // Goal? The ball crossed a goal line inside the mouth.
    const g = inGoalMouth(this.x, this.y);
    if (g) {
      // left goal belongs to the away defence: a ball in it was scored by home
      return g.name === 'left' ? 'away' : 'home';
    }
    // Walls: bounce everywhere except the goal mouths.
    const { x, y, w, h } = PITCH;
    if (this.x < x && !(this.y > goals()[0].y0 && this.y < goals()[0].y1)) {
      this.x = x; this.vx = Math.abs(this.vx) * 0.55;
    }
    if (this.x > x + w && !(this.y > goals()[1].y0 && this.y < goals()[1].y1)) {
      this.x = x + w; this.vx = -Math.abs(this.vx) * 0.55;
    }
    if (this.y < y) { this.y = y; this.vy = Math.abs(this.vy) * 0.55; }
    if (this.y > y + h) { this.y = y + h; this.vy = -Math.abs(this.vy) * 0.55; }
    // Inside the net: stop it dead so it does not fly through the stands.
    for (const gg of goals()) {
      const nx = gg.x + gg.dir * PITCH.goalDepth;
      if (gg.dir < 0 ? this.x < gg.x - 2 : this.x > gg.x + 2) {
        if (this.y >= gg.y0 && this.y <= gg.y1) {
          if ((gg.dir < 0 && this.x < nx) || (gg.dir > 0 && this.x > nx)) {
            this.x = nx; this.vx = 0; this.vy *= 0.3;
          }
        }
      }
    }
    return null;
  }

  draw(ctx) {
    // shadow on the grass, then the ball above it by its height
    const r = 9 + Math.min(4, this.z * 0.02);
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath(); ctx.ellipse(this.x, this.y + 3, r * 0.9, r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    const by = this.y - this.z * 0.55;
    ctx.fillStyle = '#f8f9fa';
    ctx.beginPath(); ctx.arc(this.x, by, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#212529'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(this.x, by, r, 0, Math.PI * 2); ctx.stroke();
    // pentagon patches, rotating with the roll
    ctx.fillStyle = '#212529';
    ctx.beginPath(); ctx.arc(this.x, by, 3.2, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = this.spin + (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(this.x + Math.cos(a) * r * 0.62, by + Math.sin(a) * r * 0.62, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
