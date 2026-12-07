// hud.js — everything drawn over the game: scoreboard, clock, banners,
// title screen, and the full-time screen.

import { TEAMS } from './team.js';

export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

export function drawScoreboard(ctx, score, clockSec, halfLabel) {
  const cx = 640;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, cx - 260, 14, 520, 64, 10); ctx.fill();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(TEAMS.home.short, cx - 190, 46);
  ctx.fillText(TEAMS.away.short, cx + 190, 46);
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`${score.home}  -  ${score.away}`, cx, 46);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd43b';
  ctx.fillText(formatClock(clockSec), cx, 20 + 52);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText(halfLabel, cx, 14 + 8);
  // team colour chips
  ctx.fillStyle = TEAMS.home.shirt; ctx.fillRect(cx - 246, 34, 22, 22);
  ctx.fillStyle = TEAMS.away.shirt; ctx.fillRect(cx + 224, 34, 22, 22);
}

export function drawStamina(ctx, player) {
  if (!player) return;
  const x = 96, y = 668;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 6, y - 6, 260, 34, 8); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`#${player.number}  STAMINA`, x, y + 5);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x + 108, y - 2, 120, 10);
  ctx.fillStyle = player.stamina < 25 ? '#ff6b6b' : player.stamina < 55 ? '#ffd43b' : '#69db7c';
  ctx.fillRect(x + 108, y - 2, 120 * (player.stamina / 100), 10);
}

export function drawBanner(ctx, text, sub) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 250, 1280, 130);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd43b';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText(text, 640, 300);
  if (sub) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(sub, 640, 352);
  }
}

export function drawTitle(ctx, t) {
  ctx.fillStyle = 'rgba(4,32,16,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd43b';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('GOLDEN BOOT DERBY', 640, 210);
  ctx.fillStyle = '#fff';
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillText('Crimson Comets  vs  Azure Aces', 640, 290);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('5-a-side · 2-minute match · first to outscore the Aces wins the derby', 640, 340);
  const pulse = 0.6 + 0.4 * Math.sin(t * 4);
  ctx.fillStyle = `rgba(255,212,59,${pulse})`;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO KICK OFF', 640, 430);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('WASD / Arrows move · Shift sprint · X pass · hold Space to shoot · click shoots at the mouse', 640, 500);
  ctx.fillText('You are the Comets (red), attacking the goal on the right.', 640, 530);
}

export function drawFullTime(ctx, score) {
  ctx.fillStyle = 'rgba(4,32,16,0.78)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd43b';
  ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.fillText('FULL TIME', 640, 220);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText(`${TEAMS.home.name}  ${score.home} – ${score.away}  ${TEAMS.away.name}`, 640, 320);
  const result = score.home > score.away
    ? 'The Comets take the derby!'
    : score.home < score.away
      ? 'The Aces steal the derby — demand a rematch.'
      : 'Honours even — a derby draw.';
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillStyle = '#ffd43b';
  ctx.fillText(result, 640, 400);
  const pulse = 0.6 + 0.4 * Math.sin(Date.now() / 300);
  ctx.fillStyle = `rgba(255,255,255,${pulse})`;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Press R or click to play again', 640, 480);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
