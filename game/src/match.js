// match.js — the match itself: title, kickoff, play, goal celebration,
// full time, and restart. It owns the clock, the score, who the human
// controls, and the handover from a goal back to kickoff.

import { MATCH_SECONDS, WIN_GOALS, FORMATION, HOME, AWAY } from './config.js';
import { createBall, resetBall, updateBall } from './ball.js';
import { createPlayer, resetPlayer, movePlayer, tryTrapBall, passBall, shootBall, distanceToBall } from './players.js';
import { updateAiPlayer } from './ai.js';
import { exciteCrowd, updateCrowd } from './crowd.js';

export function createMatch() {
  const ball = createBall();
  const players = [];
  for (const side of ['home', 'away']) {
    const team = side === 'home' ? { ...HOME, side } : { ...AWAY, side };
    FORMATION.forEach((spot, i) => {
      const p = createPlayer(team, spot, spot.role === 'keeper');
      // Away mirrors the formation so both teams face each other.
      if (side === 'away') {
        p.x = 2 * (1280 / 2) - p.x;
        p.homeX = p.x;
        p.facing = { x: -1, y: 0 };
      }
      players.push(p);
    });
  }
  return {
    phase: 'title', // title | play | goal | fulltime | paused
    prevPhase: 'play',
    clock: MATCH_SECONDS,
    score: { home: 0, away: 0 },
    phaseLabel: 'KICK OFF',
    goalTimer: 0,
    lastScorer: null,
    ball,
    players,
    crowd: null, // wired by main.js (crowd.js)
    controlled: players[3], // a home midfielder to start
  };
}

export function homePlayers(state) {
  return state.players.filter((p) => p.team.side === 'home');
}

export function awayPlayers(state) {
  return state.players.filter((p) => p.team.side === 'away');
}

// The human always controls the home player nearest the ball.
export function pickControlled(state) {
  const home = homePlayers(state);
  let best = home[0], bestD = Infinity;
  for (const p of home) {
    const d = distanceToBall(p, state.ball);
    if (d < bestD) { bestD = d; best = p; }
  }
  state.controlled = best;
}

export function resetKickoff(state, concedingSide) {
  for (const p of state.players) resetPlayer(p);
  resetBall(state.ball, concedingSide === 'home' ? 'away' : 'home');
  // The team that conceded kicks off: put their forward on the ball.
  const kickoffTeam = concedingSide === 'home' ? 'away' : 'home';
  const forward = state.players.find((p) => p.team.side === kickoffTeam && p.role === 'forward');
  if (forward) {
    forward.x = 640;
    forward.y = 412;
    state.ball.x = 640;
    state.ball.y = 412;
  }
  pickControlled(state);
}

export function startMatch(state) {
  state.score = { home: 0, away: 0 };
  state.clock = MATCH_SECONDS;
  state.phaseLabel = '1ST HALF';
  state.goalTimer = 0;
  state.lastScorer = null;
  resetKickoff(state, 'away');
  state.phase = 'play';
}

export function endMatch(state) {
  state.phase = 'fulltime';
  state.phaseLabel = 'FULL TIME';
}

// A goal: score it, roar the crowd, celebrate, then kick off again
// unless the match is won.
export function onGoal(state, side, sound) {
  state.score[side]++;
  const scorer = side === 'home' ? HOME.name : AWAY.name;
  state.lastScorer = scorer;
  state.phase = 'goal';
  state.goalTimer = 150; // frames of celebration
  state.phaseLabel = 'GOAL!';
  exciteCrowd(state.crowd, side);
  if (sound) sound.goal();
  if (state.score[side] >= WIN_GOALS) {
    state.goalTimer = 170;
  }
}

function resumeAfterGoal(state) {
  if (state.score.home >= WIN_GOALS || state.score.away >= WIN_GOALS) {
    endMatch(state);
    return;
  }
  const conceded = state.lastScorer === HOME.name ? 'home' : 'away';
  resetKickoff(state, conceded);
  state.phaseLabel = state.clock < MATCH_SECONDS / 2 ? '2ND HALF' : '1ST HALF';
  state.phase = 'play';
}

// One frame of the match. Input is the human's keyboard/mouse state.
export function updateMatch(state, input, sound, dt) {
  updateCrowd(state.crowd, dt);

  if (state.phase === 'title') return;
  if (state.phase === 'fulltime') return;

  if (state.phase === 'goal') {
    state.goalTimer -= dt;
    // Let the ball drift and the crowd bounce during the celebration.
    updateBall(state.ball);
    if (state.goalTimer <= 0) resumeAfterGoal(state);
    return;
  }

  // Play: the clock runs down; at zero the match ends.
  state.clock -= dt / 60;
  if (state.clock <= 0) {
    state.clock = 0;
    endMatch(state);
    if (sound) sound.whistle(true);
    return;
  }

  const ball = state.ball;
  const controlled = state.controlled;

  // Human input: move, sprint, pass, shoot on click.
  const mv = input.moveVector();
  movePlayer(controlled, mv, input.isDown('sprint'), dt);

  if (input.consume('pass') && controlled.hasBall) {
    const gx = controlled.team.side === 'home' ? 1 : -1;
    if (passBall(controlled, homePlayers(state), ball, gx, controlled.facing.y)) {
      if (sound) sound.pass();
    }
  }
  const click = input.consumeClick();
  if (click && controlled.hasBall) {
    const aimY = click.y - (412);
    if (shootBall(controlled, ball, aimY)) {
      if (sound) sound.kick();
      state.phaseLabel = 'SHOT!';
    }
  }

  // AI runs every other player; the human's teammates support.
  for (const p of state.players) {
    if (p === controlled) continue;
    const mates = p.team.side === 'home' ? homePlayers(state) : awayPlayers(state);
    const foes = p.team.side === 'home' ? awayPlayers(state) : homePlayers(state);
    updateAiPlayer(p, mates, foes, ball, dt);
  }

  // Trap loose balls, then roll the ball and check for a goal.
  for (const p of state.players) {
    if (!ball.owner) tryTrapBall(p, ball);
    else break;
  }
  const prevVx = ball.vx;
  const goal = updateBall(ball);
  if (goal) {
    onGoal(state, goal, sound);
    return;
  }
  if (ball.owner === null && Math.abs(prevVx) > 6 && Math.abs(ball.vx) < 0.5) {
    if (sound) sound.bounce();
  }

  // Control follows the ball: switch to the nearest home player.
  if (!controlled.hasBall) pickControlled(state);

  // Phase label follows the clock.
  if (state.phaseLabel === 'SHOT!' && ball.owner) state.phaseLabel = '1ST HALF';
}
