// pitch.js — the pitch itself: dimensions, lines, goals, and drawing.
// Everything is drawn with canvas paths; no images, no assets.

export const PITCH = {
  x: 96, y: 116, w: 1088, h: 500,
  goalHalf: 62,        // half-height of the goal mouth
  goalDepth: 26,       // how far the net sticks out past the line
};

export function pitchCenter() {
  return { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };
}

// The two goal mouths, as { x (goal line), y0, y1, dir }.
// dir = +1 means the goal faces right (attackers shoot rightward into it).
export function goals() {
  const cy = PITCH.y + PITCH.h / 2;
  return [
    { x: PITCH.x, y0: cy - PITCH.goalHalf, y1: cy + PITCH.goalHalf, dir: -1, name: 'left' },
    { x: PITCH.x + PITCH.w, y0: cy - PITCH.goalHalf, y1: cy + PITCH.goalHalf, dir: 1, name: 'right' },
  ];
}

function stripe(ctx) {
  const stripes = 10;
  const sw = PITCH.w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2b8f3e';
    ctx.fillRect(PITCH.x + i * sw, PITCH.y, sw + 1, PITCH.h);
  }
}

function lines(ctx) {
  const { x, y, w, h } = PITCH;
  const cx = x + w / 2, cy = y + h / 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // halfway line + centre circle + spot
  ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 74, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
  // penalty areas, six-yard boxes, penalty spots and arcs, both ends
  for (const s of [-1, 1]) {
    const gx = s < 0 ? x : x + w;
    const dir = s;
    ctx.strokeRect(s < 0 ? x : x + w - 150, cy - 150, 150, 300);
    ctx.strokeRect(s < 0 ? x : x + w - 62, cy - 92, 62, 184);
    ctx.beginPath(); ctx.arc(gx + dir * 108, cy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.arc(gx + dir * 108, cy, 62, s < 0 ? -Math.PI / 3 : Math.PI * 2 / 3, s < 0 ? Math.PI / 3 : Math.PI * 4 / 3);
    ctx.stroke();
    // corner arcs
    for (const cy2 of [y, y + h]) {
      ctx.beginPath();
      ctx.arc(s < 0 ? x : x + w, cy2, 16, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function net(ctx, g) {
  const { goalDepth } = PITCH;
  const x0 = g.x, x1 = g.x + g.dir * goalDepth;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(Math.min(x0, x1), g.y0, goalDepth, g.y1 - g.y0);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1;
  for (let gy = g.y0; gy <= g.y1; gy += 12) {
    ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x1, gy); ctx.stroke();
  }
  for (let gx = 0; gx <= goalDepth; gx += 12) {
    ctx.beginPath(); ctx.moveTo(x0 + g.dir * gx, g.y0); ctx.lineTo(x0 + g.dir * gx, g.y1); ctx.stroke();
  }
  // posts and crossbar
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(g.x, g.y0); ctx.lineTo(g.x, g.y1); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(g.x, g.y0, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(g.x, g.y1, 5, 0, Math.PI * 2); ctx.fill();
}

export function drawPitch(ctx) {
  stripe(ctx);
  lines(ctx);
  for (const g of goals()) net(ctx, g);
}

// Is (x, y) inside the playing area (including the goal mouths)?
export function inBounds(x, y) {
  const { x: px, y: py, w, h } = PITCH;
  return x >= px && x <= px + w && y >= py && y <= py + h;
}

// Is the point inside either goal mouth's opening?
export function inGoalMouth(x, y) {
  for (const g of goals()) {
    if (Math.abs(x - g.x) < 4 && y >= g.y0 && y <= g.y1) return g;
  }
  return null;
}
