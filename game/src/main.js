// main.js — Golden Boot Derby: bootstrap, game loop, input, and the match
// state machine (title -> playing -> goal celebration -> full time).
// The human plays the Crimson Comets (red), attacking right, against the
// Azure Aces (blue). One match lasts 2 minutes of game clock.

import { PITCH, drawPitch, pitchCenter } from './pitch.js';
import { Ball } from './ball.js';
import { TEAMS, makeTeams, resetPositions, updateAI, controlledPlayer } from './team.js';
import { SoundFX } from './audio.js';
import { Crowd } from './crowd.js';
import { drawScoreboard, drawStamina, drawBanner, drawTitle, drawFullTime, formatClock } from './hud.js';

const MATCH_SECONDS = 120;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const teams = makeTeams();
const ball = new Ball();
const sfx = new SoundFX();
const crowd = new Crowd();

const state = {
  phase: 'title', // 'title' | 'playing' | 'goal' | 'fulltime'
  clock: 0,
  score: { home: 0, away: 0 },
  goalTimer: 0,
  goalScorer: null,
  shotCharge: 0,
  charging: false,
  mouse: { x: 640, y: 360 },
};

let controlled = controlledPlayer(teams, 'home', ball);

// --- input ---------------------------------------------------------------
const keys = new Set();
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
};

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  const mapped = KEYMAP[e.code];
  if (mapped) keys.add(mapped);
  if (e.code === 'Space') {
    if (state.phase === 'playing' && !state.charging) { state.charging = true; state.shotCharge = 0; }
  }
  if (e.code === 'KeyX') passBall();
  if (e.code === 'Enter') startMatch();
  if (e.code === 'KeyR' && state.phase === 'fulltime') restartMatch();
  if (e.code === 'KeyM') sfx.muted = !sfx.muted;
});

window.addEventListener('keyup', (e) => {
  const mapped = KEYMAP[e.code];
  if (mapped) keys.delete(mapped);
  if (e.code === 'Space' && state.charging) {
    state.charging = false;
    shootBall(state.shotCharge);
    state.shotCharge = 0;
  }
});

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * 1280,
    y: ((e.clientY - r.top) / r.height) * 720,
  };
}

canvas.addEventListener('mousemove', (e) => { state.mouse = canvasPos(e); });
canvas.addEventListener('mousedown', (e) => {
  sfx.ensure();
  const p = canvasPos(e);
  if (state.phase === 'title') { startMatch(); return; }
  if (state.phase === 'fulltime') { restartMatch(); return; }
  if (state.phase !== 'playing') return;
  // Click: shoot toward the mouse.
  const d = Math.hypot(p.x - ball.x, p.y - ball.y);
  if (d < 400) shootBall(0.55, p.x - ball.x, p.y - ball.y);
  else passBall();
});

// --- actions -------------------------------------------------------------
function nearBall(player, range = 26) {
  return Math.hypot(player.x - ball.x, player.y - ball.y) < range && ball.z < 30;
}

function passBall() {
  if (state.phase !== 'playing' || !controlled || !nearBall(controlled)) return;
  // Best team-mate: ahead of the ball, roughly in the direction we face.
  const mates = teams.home.filter((p) => p !== controlled);
  let best = null, bestScore = -Infinity;
  for (const m of mates) {
    const dx = m.x - ball.x, dy = m.y - ball.y;
    const d = Math.hypot(dx, dy);
    if (d < 30) continue;
    const align = (dx * Math.cos(controlled.facing) + dy * Math.sin(controlled.facing)) / d;
    const forward = m.x > ball.x ? 0.6 : 0; // reward moving the ball upfield
    const s = align * 1.4 + forward - d / 700;
    if (s > bestScore) { bestScore = s; best = m; }
  }
  if (!best) return;
  const lead = 0.25;
  ball.kick(
    best.x + best.vx * lead - ball.x,
    best.y + best.vy * lead - ball.y,
    470, 0.08, 'home',
  );
  controlled.kickCooldown = 0.5;
  sfx.kick(0.4);
}

function shootBall(charge, dx, dy) {
  if (state.phase !== 'playing' || !controlled || !nearBall(controlled)) return;
  const gx = PITCH.x + PITCH.w;
  const cy = PITCH.y + PITCH.h / 2;
  // Aim at the far goal, drifting toward the mouse when the player clicked.
  const aimX = dx !== undefined ? dx : gx - ball.x;
  const aimY = dy !== undefined ? dy : (cy + (Math.random() * 60 - 30)) - ball.y;
  const power = 520 + charge * 420;
  ball.kick(aimX, aimY, power, 0.25 + charge * 0.65, 'home');
  controlled.kickCooldown = 0.6;
  sfx.kick(0.5 + charge * 0.5);
}

function startMatch() {
  if (state.phase !== 'title') return;
  sfx.ensure(); sfx.click();
  state.phase = 'playing';
  sfx.whistle();
}

function restartMatch() {
  state.score = { home: 0, away: 0 };
  state.clock = 0;
  state.goalTimer = 0;
  state.goalScorer = null;
  ball.reset();
  resetPositions(teams);
  controlled = controlledPlayer(teams, 'home', ball);
  state.phase = 'playing';
  sfx.whistle();
}

function onGoal(scorer) {
  state.score[scorer] += 1;
  state.goalScorer = scorer;
  state.phase = 'goal';
  state.goalTimer = 2.8;
  crowd.celebrate();
  sfx.cheer();
  sfx.goalJingle();
}

function kickoffReset() {
  ball.reset();
  resetPositions(teams);
  controlled = controlledPlayer(teams, 'home', ball);
}

// --- update --------------------------------------------------------------
function update(dt) {
  crowd.update(dt);
  if (state.phase === 'playing') {
    state.clock += dt;
    if (state.charging) state.shotCharge = Math.min(1, state.shotCharge + dt * 1.4);

    // The human drives the outfield Comet nearest the ball.
    controlled = controlledPlayer(teams, 'home', ball);
    let mx = 0, my = 0;
    if (keys.has('left')) mx -= 1;
    if (keys.has('right')) mx += 1;
    if (keys.has('up')) my -= 1;
    if (keys.has('down')) my += 1;
    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      controlled.moveToward(
        controlled.x + (mx / len) * 60,
        controlled.y + (my / len) * 60,
        dt, keys.has('sprint'),
      );
    } else {
      controlled.idle(dt);
    }
    controlled.tickStamina(dt);
    controlled.clampToPitch();

    // Dribble: the ball sticks to whoever is on it.
    const carrier = [...teams.home, ...teams.away]
      .filter((p) => nearBall(p, 20))
      .sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y))[0];
    if (carrier && Math.hypot(ball.vx, ball.vy) < 320) {
      ball.dribble(carrier.x, carrier.y, carrier.vx, carrier.vy, dt);
      ball.lastTouch = carrier.team;
    }

    updateAI(teams, ball, dt, controlled);

    const scorer = ball.update(dt);
    if (scorer) onGoal(scorer);

    if (state.clock >= MATCH_SECONDS) {
      state.phase = 'fulltime';
      sfx.whistle(true);
    }
  } else if (state.phase === 'goal') {
    state.goalTimer -= dt;
    ball.update(dt);
    updateAI(teams, ball, dt, null);
    if (state.goalTimer <= 0) {
      kickoffReset();
      state.phase = 'playing';
      sfx.whistle();
    }
  }
}

// --- render --------------------------------------------------------------
function render(t) {
  ctx.clearRect(0, 0, 1280, 720);
  // stands background
  ctx.fillStyle = '#123524';
  ctx.fillRect(0, 0, 1280, 720);
  crowd.draw(ctx, t);
  drawPitch(ctx);
  for (const p of [...teams.away, ...teams.home]) p.draw(ctx, p === controlled && state.phase === 'playing');
  ball.draw(ctx);
  crowd.drawConfetti(ctx);

  drawScoreboard(ctx, state.score, state.clock, state.phase === 'fulltime' ? 'FULL TIME' : 'GOLDEN BOOT DERBY');
  if (state.phase === 'playing') drawStamina(ctx, controlled);
  if (state.phase === 'goal' && state.goalScorer) {
    drawBanner(ctx, 'GOAL!', `${TEAMS[state.goalScorer].name} score — ${state.score.home} : ${state.score.away}`);
  }
  if (state.charging && state.phase === 'playing') {
    // shot power meter over the controlled player
    const w = 60;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(controlled.x - w / 2, controlled.y - 52, w, 9);
    ctx.fillStyle = state.shotCharge > 0.7 ? '#ff6b6b' : '#ffd43b';
    ctx.fillRect(controlled.x - w / 2, controlled.y - 52, w * state.shotCharge, 9);
  }
  if (state.phase === 'title') drawTitle(ctx, t);
  if (state.phase === 'fulltime') drawFullTime(ctx, state.score);
}

// --- demo scenes for screenshots ------------------------------------------
// ?demo=kickoff|play|goal|end opens the game already in that moment, so a
// screenshot shows the real game mid-match. It is the same code path as
// playing; it only skips the title screen.
function applyDemo() {
  const demo = new URLSearchParams(location.search).get('demo');
  if (!demo) return;
  state.phase = 'playing';
  if (demo === 'play') {
    // a live passage: Comets pushing up the right wing, ball at a forward's feet
    ball.x = 900; ball.y = 300; ball.vx = 120; ball.vy = 40;
    teams.home[4].x = 880; teams.home[4].y = 310;
    teams.home[3].x = 760; teams.home[3].y = 430;
    teams.away[1].x = 950; teams.away[1].y = 330;
    teams.away[3].x = 1010; teams.away[3].y = 250;
    teams.away[0].x = 1150; teams.away[0].y = 330;
    state.clock = 47;
  } else if (demo === 'goal') {
    state.score = { home: 1, away: 1 };
    state.clock = 87;
    ball.x = PITCH.x + PITCH.w - 8; ball.y = pitchCenter().y - 10;
    onGoal('home'); // -> 2 : 1, banner + confetti + crowd roar
  } else if (demo === 'end') {
    state.score = { home: 3, away: 2 };
    state.clock = MATCH_SECONDS;
    state.phase = 'fulltime';
  } else if (demo === 'kickoff') {
    state.clock = 0;
  }
}

// --- loop ------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render(now / 1000);
  requestAnimationFrame(frame);
}

applyDemo();
requestAnimationFrame(frame);
