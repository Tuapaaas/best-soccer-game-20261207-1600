// render.js — everything the eye sees: the striped pitch with its marked
// areas, the two goals, the players in readable kits, the ball, the
// scoreboard and clock, and the title, goal and full-time screens.
// All drawing is canvas 2D; nothing is loaded from the network.

import { CANVAS_W, CANVAS_H, PITCH, GOAL_DEPTH, GOAL_HALF, HOME, AWAY } from './config.js';
import { drawCrowd } from './crowd.js';

function pitchY() { return PITCH.y; }

export function drawPitch(ctx) {
  // Grass: alternating mow stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2b8a3e';
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle with spot.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes and penalty spots, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 150), PITCH.y + PITCH.h / 2 - 165, 150, 330);
    ctx.strokeRect(Math.min(x0, x0 + dir * 62), PITCH.y + PITCH.h / 2 - 92, 62, 184);
    ctx.beginPath();
    ctx.arc(x0 + dir * 108, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    ctx.beginPath();
    ctx.arc(x0, side === 0 ? PITCH.y : PITCH.y + PITCH.h, 18, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawGoals(ctx) {
  const cy = PITCH.y + PITCH.h / 2;
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? -1 : 1;
    // Net: white mesh lines inside a shallow box behind the line.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(x0, x0 + dir * GOAL_DEPTH), cy - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.strokeRect(Math.min(x0, x0 + dir * GOAL_DEPTH), cy - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x0 + dir * (GOAL_DEPTH * i / 5), cy - GOAL_HALF);
      ctx.lineTo(x0 + dir * (GOAL_DEPTH * i / 5), cy + GOAL_HALF);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.min(x0, x0 + dir * GOAL_DEPTH), cy - GOAL_HALF + (GOAL_HALF * 2 * i / 6));
      ctx.lineTo(Math.max(x0, x0 + dir * GOAL_DEPTH), cy - GOAL_HALF + (GOAL_HALF * 2 * i / 6));
      ctx.stroke();
    }
  }
}

function drawPlayer(ctx, p, isControlled, time) {
  const team = p.team;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + p.r * 0.8, p.r * 0.9, p.r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled player: a bright ring and a bouncing arrow above.
  if (isControlled) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 6, 0, Math.PI * 2);
    ctx.stroke();
    const bob = Math.sin(time * 0.12) * 3;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - p.r - 16 + bob);
    ctx.lineTo(p.x - 7, p.y - p.r - 26 + bob);
    ctx.lineTo(p.x + 7, p.y - p.r - 26 + bob);
    ctx.closePath();
    ctx.fill();
  }
  // Body: kit circle with trim ring and a number.
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.stroke();
  // Face direction: a small nose tick, so the run direction reads.
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + p.facing.x * p.r, p.y + p.facing.y * p.r);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.id), p.x, p.y + 0.5);
  // Stamina bar under the controlled player only.
  if (isControlled) {
    const w = 40;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(p.x - w / 2, p.y + p.r + 7, w, 5);
    ctx.fillStyle = p.stamina < 25 ? '#ef4444' : '#a3e635';
    ctx.fillRect(p.x - w / 2, p.y + p.r + 7, w * (p.stamina / 100), 5);
  }
}

export function drawBall(ctx, ball) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + ball.r * 0.85, ball.r * 0.9, ball.r * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  // Classic black-and-white ball: white base, black pentagon patches
  // that rotate as the ball rolls, so speed reads at a glance.
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 3.2, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = ball.spin + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 6, ball.y + Math.sin(a) * 6, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The scoreboard: both team names, the score, the clock and the phase.
export function drawScoreboard(ctx, match) {
  const cx = CANVAS_W / 2;
  const w = 640, h = 52, y = 14;
  ctx.fillStyle = 'rgba(20,20,20,0.88)';
  roundRect(ctx, cx - w / 2, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2;
  roundRect(ctx, cx - w / 2, y, w, h, 10);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = HOME.kit;
  ctx.font = 'bold 20px Arial';
  ctx.textAlign = 'right';
  ctx.fillText(HOME.name.toUpperCase(), cx - 92, y + h / 2);
  ctx.fillStyle = AWAY.kit;
  ctx.textAlign = 'left';
  ctx.fillText(AWAY.name.toUpperCase(), cx + 92, y + h / 2);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(`${match.score.home}  -  ${match.score.away}`, cx, y + h / 2 + 1);
  // Clock, right of the board.
  const clock = formatClock(match.clock);
  ctx.fillStyle = 'rgba(20,20,20,0.88)';
  roundRect(ctx, cx + w / 2 + 12, y, 108, h, 10);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 26px Arial';
  ctx.fillText(clock, cx + w / 2 + 66, y + h / 2 + 1);
  // Phase label under the clock.
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 13px Arial';
  ctx.fillText(match.phaseLabel, cx + w / 2 + 66, y + h + 14);
  // Controls hint, left of the board.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '13px Arial';
  ctx.textAlign = 'right';
  ctx.fillText('WASD move · Space pass · Click shoot', cx - w / 2 - 12, y + h / 2);
}

export function formatClock(secondsLeft) {
  const s = Math.max(0, Math.ceil(secondsLeft));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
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

function banner(ctx, title, sub, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = color;
  ctx.font = 'bold 84px Arial Black, Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, CANVAS_W / 2, CANVAS_H / 2 - 40);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px Arial';
  ctx.fillText(sub, CANVAS_W / 2, CANVAS_H / 2 + 40);
}

export function drawTitleScreen(ctx, time) {
  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawPitch(ctx);
  drawGoals(ctx);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 72px Arial Black, Arial';
  ctx.fillText('FOXES vs GULLS', CANVAS_W / 2, 220);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px Arial';
  ctx.fillText('A three-minute street soccer derby', CANVAS_W / 2, 290);
  ctx.font = '20px Arial';
  ctx.fillStyle = '#fef3c7';
  const lines = [
    'Move: WASD or arrow keys      Sprint: hold Shift (watch stamina)',
    'Pass: Space (to the best lane)      Shoot: click toward the goal',
    'First to 3 goals wins — or most goals when the clock hits 0:00.',
    'You are the Ember Foxes, in orange. The Harbor Gulls defend in teal.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, CANVAS_W / 2, 360 + i * 34));
  if (Math.sin(time * 0.06) > -0.2) {
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 26px Arial';
    ctx.fillText('Press ENTER or click to kick off', CANVAS_W / 2, 540);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '15px Arial';
  ctx.fillText('Original game — Ember Foxes vs Harbor Gulls. No ads, no network, just football.', CANVAS_W / 2, 640);
}

export function drawGoalBanner(ctx, scorerName, scoreHome, scoreAway) {
  banner(ctx, 'GOAL!', `${scorerName} scores — ${HOME.short} ${scoreHome} : ${scoreAway} ${AWAY.short}`, '#fde047');
}

export function drawFullTime(ctx, match) {
  const winner = match.score.home > match.score.away ? HOME.name
    : match.score.away > match.score.home ? AWAY.name : null;
  const title = winner ? `${winner.toUpperCase()} WIN!` : 'DRAW!';
  const sub = `Full time: ${HOME.short} ${match.score.home} : ${match.score.away} ${AWAY.short} — press R to play again`;
  banner(ctx, title, sub, '#a3e635');
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 48px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED — press P to resume', CANVAS_W / 2, CANVAS_H / 2);
}

export function drawWorld(ctx, state, time) {
  drawPitch(ctx);
  drawCrowd(ctx, state.crowd, time);
  drawGoals(ctx);
  for (const p of state.players) {
    drawPlayer(ctx, p, p === state.controlled, time);
  }
  drawBall(ctx, state.ball);
  drawScoreboard(ctx, state);
}
