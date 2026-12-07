// team.js — the two teams: players, stamina, formations, and the AI that
// drives everyone the human is not controlling right now.

import { PITCH } from './pitch.js';

export const TEAMS = {
  home: { name: 'Crimson Comets', short: 'COM', shirt: '#e03131', trim: '#fff5f5', shorts: '#862e2e' },
  away: { name: 'Azure Aces', short: 'AZU', shirt: '#1971c2', trim: '#e7f5ff', shorts: '#19456e' },
};

const BASE_SPEED = 215;
const SPRINT_SPEED = 305;

export class Player {
  constructor(team, role, homeX, homeY, number) {
    this.team = team;
    this.role = role; // 'GK' | 'DF' | 'MF' | 'FW'
    this.homeX = homeX; this.homeY = homeY;
    this.x = homeX; this.y = homeY;
    this.vx = 0; this.vy = 0;
    this.number = number;
    this.stamina = 100;
    this.sprinting = false;
    this.facing = team === 'home' ? 0 : Math.PI;
    this.kickCooldown = 0;
  }

  get speed() {
    // Tired legs are slow legs: below 25 stamina you lose a step.
    const tired = this.stamina < 25 ? 0.78 : 1;
    return (this.sprinting && this.stamina > 0 ? SPRINT_SPEED : BASE_SPEED) * tired;
  }

  // Steer toward (tx, ty) at this player's current speed.
  moveToward(tx, ty, dt, sprint) {
    const dx = tx - this.x, dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    this.sprinting = sprint && d > 6 && this.stamina > 0;
    if (d < 4) { this.vx *= 0.8; this.vy *= 0.8; return; }
    const sp = this.speed;
    this.vx = (dx / d) * sp;
    this.vy = (dy / d) * sp;
    this.facing = Math.atan2(dy, dx);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  idle(dt) {
    this.vx *= 0.85; this.vy *= 0.85;
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.sprinting = false;
  }

  tickStamina(dt) {
    if (this.sprinting) this.stamina = Math.max(0, this.stamina - 26 * dt);
    else this.stamina = Math.min(100, this.stamina + 13 * dt);
    if (this.kickCooldown > 0) this.kickCooldown -= dt;
  }

  clampToPitch() {
    const m = 14;
    this.x = Math.max(PITCH.x + m, Math.min(PITCH.x + PITCH.w - m, this.x));
    this.y = Math.max(PITCH.y + m, Math.min(PITCH.y + PITCH.h - m, this.y));
  }

  draw(ctx, controlled) {
    const t = TEAMS[this.team];
    // selection ring under the human-controlled player
    if (controlled) {
      ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(this.x, this.y, 20, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath(); ctx.moveTo(this.x, this.y - 30); ctx.lineTo(this.x - 6, this.y - 40); ctx.lineTo(this.x + 6, this.y - 40); ctx.closePath(); ctx.fill();
    }
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(this.x, this.y + 12, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
    // body: shirt circle with trim ring, head
    ctx.fillStyle = t.shirt;
    ctx.beginPath(); ctx.arc(this.x, this.y + 4, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = t.trim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(this.x, this.y + 4, 12, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath(); ctx.arc(this.x, this.y - 7, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#212529';
    ctx.beginPath(); ctx.arc(this.x, this.y - 9, 7, Math.PI, 0); ctx.fill();
    // shirt number
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(this.number), this.x, this.y + 4);
    // stamina bar when tired
    if (this.stamina < 55) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(this.x - 13, this.y + 18, 26, 4);
      ctx.fillStyle = this.stamina < 25 ? '#ff6b6b' : '#ffd43b';
      ctx.fillRect(this.x - 13, this.y + 18, 26 * (this.stamina / 100), 4);
    }
  }
}

// 5-a-side formation, given which way the team attacks (+1 = right).
function formation(team, attackDir) {
  const { x, y, w, h } = PITCH;
  const cy = y + h / 2;
  const f = attackDir;
  const gx = f > 0 ? x + 34 : x + w - 34;
  const at = (frac, fy) => ({ x: x + (f > 0 ? frac * w : (1 - frac) * w), y: y + fy * h });
  return [
    new Player(team, 'GK', gx, cy, 1),
    new Player(team, 'DF', at(0.24, 0.24).x, at(0.24, 0.24).y, 2),
    new Player(team, 'DF', at(0.24, 0.76).x, at(0.24, 0.76).y, 3),
    new Player(team, 'MF', at(0.45, 0.38).x, at(0.45, 0.38).y, 4),
    new Player(team, 'FW', at(0.62, 0.55).x, at(0.62, 0.55).y, 5),
  ];
}

export function makeTeams() {
  return {
    home: formation('home', 1),
    away: formation('away', -1),
  };
}

export function resetPositions(teams) {
  for (const side of ['home', 'away']) {
    for (const p of teams[side]) {
      p.x = p.homeX; p.y = p.homeY;
      p.vx = 0; p.vy = 0; p.stamina = 100; p.kickCooldown = 0;
    }
  }
}

function nearestTo(players, x, y) {
  let best = null, bd = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) { bd = d; best = p; }
  }
  return { player: best, dist: bd };
}

function goalX(team) {
  // the goal this team attacks
  return team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
}

// --- AI -------------------------------------------------------------------
// Runs every frame for every player the human is not driving.
// attackDir: +1 shoots right, -1 shoots left. hasBall: which team last touched it.
export function updateAI(teams, ball, dt, controlled) {
  const all = [...teams.home, ...teams.away];
  for (const p of all) {
    if (p === controlled) continue;
    const mates = teams[p.team];
    const foes = teams[p.team === 'home' ? 'away' : 'home'];
    const oppGoalX = goalX(p.team);
    const ownGoalX = goalX(p.team === 'home' ? 'away' : 'home');
    const cy = PITCH.y + PITCH.h / 2;
    const ballDist = Math.hypot(p.x - ball.x, p.y - ball.y);
    const { player: closestMate } = nearestTo(mates, ball.x, ball.y);
    const { player: closestFoe } = nearestTo(foes, ball.x, ball.y);

    if (p.role === 'GK') {
      // Stay on the line, shuffle with the ball, dive when it comes in hot.
      const gx = ownGoalX + (p.team === 'home' ? 22 : -22);
      const gy = cy + Math.max(-52, Math.min(52, (ball.y - cy) * 0.45));
      const ballComing = Math.abs(ball.vx) > 260 &&
        ((p.team === 'home' && ball.vx < 0) || (p.team === 'away' && ball.vx > 0)) &&
        Math.abs(ball.x - ownGoalX) < 260;
      if (ballComing && ballDist < 200) p.moveToward(ball.x, ball.y, dt, true);
      else p.moveToward(gx, gy, dt, false);
    } else if (closestMate === p && ballDist < 420) {
      // Closest to the ball: press it.
      p.moveToward(ball.x, ball.y, dt, ballDist > 90);
      // Shoot when close to goal with a lane, else keep dribbling toward it.
      if (ball.lastTouch === p.team && ballDist < 18 && p.kickCooldown <= 0) {
        const distGoal = Math.hypot(oppGoalX - ball.x, cy - ball.y);
        if (distGoal < 320) {
          const aimY = cy + (Math.random() * 70 - 35);
          ball.kick(oppGoalX - ball.x, aimY - ball.y, 620 + Math.random() * 160, 0.35 + Math.random() * 0.4, p.team);
          p.kickCooldown = 0.9;
        }
      }
    } else if (ball.lastTouch === p.team && closestFoe !== p) {
      // Our team has it: spread out to offer a passing lane.
      const spreadX = p.homeX + (ball.x - (PITCH.x + PITCH.w / 2)) * 0.35;
      const spreadY = p.homeY + (ball.y - cy) * 0.25;
      p.moveToward(spreadX, spreadY, dt, false);
    } else {
      // Defending: drop between the ball and our goal, mark the space.
      const tx = p.homeX + (ball.x - (PITCH.x + PITCH.w / 2)) * 0.45;
      const ty = p.homeY + (ball.y - cy) * 0.45;
      p.moveToward(tx, ty, dt, false);
    }
    p.tickStamina(dt);
    p.clampToPitch();
  }
}

// The outfield player of `team` nearest the ball — the one the human drives.
export function controlledPlayer(teams, team, ball) {
  const outfield = teams[team].filter((p) => p.role !== 'GK');
  return nearestTo(outfield, ball.x, ball.y).player;
}
