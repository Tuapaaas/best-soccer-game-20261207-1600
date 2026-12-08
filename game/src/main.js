// main.js — boots Foxes vs Gulls: wires the canvas, the input, the
// sound and the match, runs the frame loop, and stages the game for
// screenshots (?shot=kickoff|play|goal|fulltime) so each photo shows
// the match at its best.

import { CANVAS_W, CANVAS_H, MATCH_SECONDS } from './config.js';
import { createInput } from './input.js';
import { createSound } from './sound.js';
import { createCrowd, exciteCrowd } from './crowd.js';
import { createMatch, startMatch, endMatch, updateMatch, resetKickoff } from './match.js';
import { drawWorld, drawTitleScreen, drawGoalBanner, drawFullTime, drawPaused } from './render.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const input = createInput(canvas);
const sound = createSound();
const state = createMatch();
state.crowd = createCrowd();

let time = 0;
let last = performance.now();

// Stage a photogenic moment for screenshots, from the ?shot= param.
// play: a live mid-match scene, Foxes 1-0 up, ball in midfield.
// goal: the Foxes have just scored, crowd roaring, banner up.
// fulltime: the final whistle, Foxes 3-2, full-time screen.
// kickoff (or none): the title screen.
function stageShot(shot) {
  if (!shot || shot === 'kickoff') return;
  startMatch(state);
  if (shot === 'play') {
    state.score = { home: 1, away: 0 };
    state.clock = 96.4;
    state.ball.x = 700;
    state.ball.y = 400;
    state.ball.vx = 3.2;
    state.ball.vy = 1.1;
    state.ball.owner = null;
    state.phaseLabel = '1ST HALF';
  } else if (shot === 'goal') {
    state.score = { home: 2, away: 1 };
    state.clock = 61.2;
    state.phase = 'goal';
    state.goalTimer = 100000; // staged celebration: holds through the screenshot
    state.lastScorer = 'Ember Foxes';
    state.phaseLabel = 'GOAL!';
    state.ball.x = 1215;
    state.ball.y = 412;
    state.ball.vx = 0;
    state.ball.vy = 0;
    exciteCrowd(state.crowd, 'home');
    state.crowd.excitement = 1;
  } else if (shot === 'fulltime') {
    state.score = { home: 3, away: 2 };
    state.clock = 0;
    endMatch(state);
  }
}

const params = new URLSearchParams(window.location.search);
stageShot(params.get('shot'));

function frame(now) {
  const dtMs = Math.min(50, now - last);
  last = now;
  const dt = dtMs / 16.667; // frames at 60fps, so physics stays stable
  time += dt;

  // Global keys: start from the title, pause mid-match, restart at full time.
  if (state.phase === 'title') {
    if (input.consume('start') || input.consumeClick()) {
      sound.unlock();
      sound.click();
      startMatch(state);
    }
  } else if (state.phase === 'fulltime') {
    if (input.consume('restart')) {
      sound.whistle(false);
      startMatch(state);
    }
  } else if (input.consume('pause')) {
    if (state.phase === 'play') { state.prevPhase = 'play'; state.phase = 'paused'; }
    else if (state.phase === 'paused') { state.phase = 'play'; }
  }

  if (state.phase === 'play' || state.phase === 'goal') {
    updateMatch(state, input, sound, dt);
  }

  // Draw.
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  if (state.phase === 'title') {
    drawTitleScreen(ctx, time);
  } else {
    drawWorld(ctx, state, time);
    if (state.phase === 'goal') {
      drawGoalBanner(ctx, state.lastScorer, state.score.home, state.score.away);
    } else if (state.phase === 'fulltime') {
      drawFullTime(ctx, state);
    } else if (state.phase === 'paused') {
      drawPaused(ctx);
    }
  }

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
