// players.js — the footballers: running, sprinting on stamina, trapping
// the ball, passing to a teammate and shooting at goal.
// A player is one body on the pitch; ai.js and the human input decide
// where each one wants to go, and this file moves them there.

import { PLAYER, PITCH } from './config.js';
import { kickBall } from './ball.js';

let nextId = 1;

export function createPlayer(team, spot, isKeeper) {
  const dir = team.side === 'home' ? 1 : -1;
  return {
    id: nextId++,
    team,
    role: spot.role,
    isKeeper: !!isKeeper,
    x: PITCH.x + spot.x * PITCH.w,
    y: PITCH.y + spot.y * PITCH.h,
    vx: 0,
    vy: 0,
    r: PLAYER.radius,
    facing: { x: dir, y: 0 },
    stamina: PLAYER.staminaMax,
    kickCooldown: 0,
    hasBall: false,
    homeX: PITCH.x + spot.x * PITCH.w,
    homeY: PITCH.y + spot.y * PITCH.h,
  };
}

export function resetPlayer(p) {
  p.x = p.homeX;
  p.y = p.homeY;
  p.vx = 0;
  p.vy = 0;
  p.stamina = PLAYER.staminaMax;
  p.kickCooldown = 0;
  p.hasBall = false;
  p.facing = { x: p.team.side === 'home' ? 1 : -1, y: 0 };
}

export function playerSpeed(p) {
  return Math.hypot(p.vx, p.vy);
}

// Steer a player toward a direction. Sprinting is faster but drains
// stamina; a tired player cannot sprint and runs a little slower.
export function movePlayer(p, dir, wantSprint, dt) {
  const tired = p.stamina < PLAYER.tiredBelow;
  const sprinting = wantSprint && !tired && (dir.x !== 0 || dir.y !== 0);
  if (sprinting) p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrain * dt);
  else p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt);

  const top = sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  const speed = tired ? top * 0.85 : top;
  p.vx += dir.x * PLAYER.accel * dt;
  p.vy += dir.y * PLAYER.accel * dt;
  p.vx *= PLAYER.drag;
  p.vy *= PLAYER.drag;
  const s = playerSpeed(p);
  if (s > speed) { p.vx = (p.vx / s) * speed; p.vy = (p.vy / s) * speed; }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (dir.x !== 0 || dir.y !== 0) {
    const l = Math.hypot(dir.x, dir.y);
    p.facing = { x: dir.x / l, y: dir.y / l };
  }
  // Stay on the pitch; keepers stay near their own goal line.
  p.x = Math.max(PITCH.x + p.r, Math.min(PITCH.x + PITCH.w - p.r, p.x));
  p.y = Math.max(PITCH.y + p.r, Math.min(PITCH.y + PITCH.h - p.r, p.y));
  if (p.kickCooldown > 0) p.kickCooldown -= dt;
}

export function distanceToBall(p, ball) {
  return Math.hypot(ball.x - p.x, ball.y - p.y);
}

// A loose ball close enough and slow enough is trapped and dribbled.
export function tryTrapBall(p, ball) {
  if (ball.owner) return false;
  if (p.kickCooldown > 0) return false;
  if (distanceToBall(p, ball) > PLAYER.controlRadius) return false;
  ball.owner = p;
  ball.lastTouch = p.team.side;
  p.hasBall = true;
  return true;
}

export function releaseBall(p, ball) {
  if (ball.owner === p) ball.owner = null;
  p.hasBall = false;
}

// Pass to the teammate best placed in the aim direction: ahead of the
// passer, not too close, and with a clear lane toward goal.
export function passBall(passer, teammates, ball, aimX, aimY) {
  if (!passer.hasBall) return false;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === passer) continue;
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30 || dist > 520) continue;
    const aimLen = Math.hypot(aimX, aimY) || 1;
    const align = (dx * aimX + dy * aimY) / (dist * aimLen);
    const forward = passer.team.side === 'home' ? dx : -dx;
    const score = align * 2 + forward / 300 - dist / 600;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  if (!best) return false;
  releaseBall(passer, ball);
  kickBall(ball, best.x - passer.x, best.y - passer.y, 7.2);
  ball.lastTouch = passer.team.side;
  passer.kickCooldown = PLAYER.kickCooldownFrames;
  return true;
}

// Shoot at the opposing goal. Aim high or low inside the posts, and the
// shot rises: it travels faster and further than a pass.
export function shootBall(shooter, ball, aimY) {
  if (!shooter.hasBall) return false;
  const goalX = shooter.team.side === 'home'
    ? PITCH.x + PITCH.w + 30
    : PITCH.x - 30;
  const cy = PITCH.y + PITCH.h / 2;
  const targetY = cy + Math.max(-52, Math.min(52, aimY));
  releaseBall(shooter, ball);
  kickBall(ball, goalX - shooter.x, targetY - shooter.y, 13.5);
  ball.lastTouch = shooter.team.side;
  shooter.kickCooldown = PLAYER.kickCooldownFrames;
  return true;
}
