// ai.js — the brains of the other nine players and of the human's
// teammates: who chases the ball, who holds shape, when to press,
// when to pass and when to shoot. No cheating: AI players run at the
// same speeds and stamina as the human's player.

import { PITCH } from './config.js';
import { movePlayer, distanceToBall, passBall, shootBall, playerSpeed } from './players.js';

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function dirTo(p, tx, ty) {
  const dx = tx - p.x, dy = ty - p.y;
  const l = Math.hypot(dx, dy) || 1;
  return { x: dx / l, y: dy / l };
}

// Where a player stands when their team has the ball: spread out,
// push up the pitch, offer a lane. When defending: fall back and mark.
export function supportSpot(p, ball) {
  const attacking = ball.lastTouch === p.team.side;
  const push = attacking ? 0.16 : -0.12;
  const fx = clamp((p.homeX - PITCH.x) / PITCH.w + push, 0.08, 0.92);
  const fy = clamp((p.homeY - PITCH.y) / PITCH.h, 0.1, 0.9);
  return {
    x: PITCH.x + fx * PITCH.w,
    y: PITCH.y + fy * PITCH.h,
  };
}

function nearestToBall(players, ball) {
  let best = null, bestD = Infinity;
  for (const p of players) {
    const d = distanceToBall(p, ball);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function goalXFor(team) {
  return team.side === 'home' ? PITCH.x + PITCH.w : PITCH.x;
}

function distToGoal(p) {
  return Math.abs(goalXFor(p.team) - p.x);
}

// One AI decision per frame for one player. Returns nothing; it moves
// the player and may pass or shoot when it has the ball.
export function updateAiPlayer(p, mates, foes, ball, dt) {
  if (p.isKeeper) { updateKeeper(p, ball, dt); return; }

  const chaser = nearestToBall(mates, ball);
  const ballLoose = !ball.owner;
  const weHaveIt = ball.owner && ball.owner.team === p.team;
  const theyHaveIt = ball.owner && ball.owner.team !== p.team;

  if (p.hasBall) {
    // With the ball: drive at goal, shoot in range, else pass forward
    // to a teammate when a defender closes in.
    const dGoal = distToGoal(p);
    if (dGoal < 260) {
      const cy = PITCH.y + PITCH.h / 2;
      shootBall(p, ball, clamp(ball.y - cy, -52, 52) * 0.6);
      return;
    }
    const presser = nearestToBall(foes, ball);
    if (presser && distanceToBall(presser, ball) < 60) {
      const gx = goalXFor(p.team);
      if (passBall(p, mates, ball, gx - p.x, 0)) return;
    }
    movePlayer(p, dirTo(p, goalXFor(p.team), p.y + (ball.y - p.y) * 0.2), playerSpeed(p) < 2, dt);
    return;
  }

  if (ballLoose && chaser === p) {
    // Closest to a loose ball: chase it down, sprinting if it is far.
    movePlayer(p, dirTo(p, ball.x, ball.y), distanceToBall(p, ball) > 160, dt);
    return;
  }

  if (theyHaveIt) {
    // Pressing: the nearest outfielder hunts the carrier, the rest
    // drop into a compact shape between ball and goal.
    if (chaser === p) {
      movePlayer(p, dirTo(p, ball.x, ball.y), distanceToBall(p, ball) > 120, dt);
      return;
    }
    const spot = supportSpot(p, ball);
    const gx = p.team.side === 'home' ? PITCH.x : PITCH.x + PITCH.w;
    const tx = spot.x * 0.6 + gx * 0.4;
    movePlayer(p, dirTo(p, tx, spot.y), false, dt);
    return;
  }

  if (weHaveIt) {
    // Our team has it: spread out and offer a passing lane.
    const spot = supportSpot(p, ball);
    movePlayer(p, dirTo(p, spot.x, spot.y), false, dt);
    return;
  }

  // Kickoff drift: walk back to shape.
  const spot = supportSpot(p, ball);
  movePlayer(p, dirTo(p, spot.x, spot.y), false, dt);
}

// The keeper shuffles along the goal line tracking the ball, and rushes
// out only when the ball comes close and slow.
function updateKeeper(p, ball, dt) {
  const gx = p.team.side === 'home' ? PITCH.x + 26 : PITCH.x + PITCH.w - 26;
  const cy = PITCH.y + PITCH.h / 2;
  const dBall = distanceToBall(p, ball);
  if (!ball.owner && dBall < 170) {
    movePlayer(p, dirTo(p, ball.x, ball.y), false, dt);
    return;
  }
  const ty = clamp(cy + (ball.y - cy) * 0.35, cy - 90, cy + 90);
  movePlayer(p, dirTo(p, gx, ty), false, dt);
}
