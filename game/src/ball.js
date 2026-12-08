// ball.js — the ball: its motion, friction, wall bounces and goal checks.
// The ball knows the pitch and the two goal mouths; match.js asks it
// whether a goal happened and resets it for kickoff.

import { BALL, PITCH, GOAL_DEPTH, GOAL_HALF } from './config.js';

export function createBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    vx: 0,
    vy: 0,
    r: BALL.radius,
    owner: null, // the player currently dribbling it, or null when loose
    lastTouch: null,
    spin: 0,
  };
}

export function resetBall(ball, kickoffSide) {
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.owner = null;
  ball.lastTouch = kickoffSide;
  ball.spin = 0;
}

export function kickBall(ball, dx, dy, power) {
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * power;
  ball.vy = (dy / len) * power;
  ball.owner = null;
}

// Loose-ball physics: roll, slow down, bounce off the pitch edges,
// and slip into a goal mouth when it crosses the line inside the posts.
export function updateBall(ball) {
  if (ball.owner) {
    // Dribbling: the ball rides just ahead of its owner's run.
    const o = ball.owner;
    ball.x = o.x + o.facing.x * (o.r + ball.r + 2);
    ball.y = o.y + o.facing.y * (o.r + ball.r + 2);
    ball.vx = o.vx;
    ball.vy = o.vy;
    return null;
  }
  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.vx *= BALL.friction;
  ball.vy *= BALL.friction;
  if (Math.abs(ball.vx) < 0.05) ball.vx = 0;
  if (Math.abs(ball.vy) < 0.05) ball.vy = 0;
  ball.spin += Math.hypot(ball.vx, ball.vy) * 0.02;

  const top = PITCH.y + ball.r;
  const bottom = PITCH.y + PITCH.h - ball.r;
  if (ball.y < top) { ball.y = top; ball.vy = Math.abs(ball.vy) * 0.7; }
  if (ball.y > bottom) { ball.y = bottom; ball.vy = -Math.abs(ball.vy) * 0.7; }

  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - cy) < GOAL_HALF - ball.r * 0.4;
  const leftLine = PITCH.x - GOAL_DEPTH;
  const rightLine = PITCH.x + PITCH.w + GOAL_DEPTH;

  if (ball.x < PITCH.x + ball.r && !inMouth) {
    ball.x = PITCH.x + ball.r;
    ball.vx = Math.abs(ball.vx) * 0.7;
  }
  if (ball.x > PITCH.x + PITCH.w - ball.r && !inMouth) {
    ball.x = PITCH.x + PITCH.w - ball.r;
    ball.vx = -Math.abs(ball.vx) * 0.7;
  }
  // A goal is the ball fully past the goal line, inside the posts.
  if (ball.x < leftLine) return 'away'; // into the home goal: away scores
  if (ball.x > rightLine) return 'home'; // into the away goal: home scores
  return null;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}
