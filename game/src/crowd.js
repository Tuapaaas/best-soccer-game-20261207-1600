// crowd.js — the stands: rows of tiny supporters around the pitch who
// bounce and wave when their side scores, and settle back down after.
// Pure canvas dots, drawn from a seeded layout so every load looks alike.

import { PITCH, CROWD_ROWS, CROWD_DOT } from './config.js';

function mulberry(seed) {
  let a = seed;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTE = ['#fef3c7', '#fca5a5', '#93c5fd', '#a3e635', '#fcd34d', '#f9a8d4', '#ffffff'];

export function createCrowd() {
  const rnd = mulberry(20261207);
  const dots = [];
  const gap = 26;
  // Top and bottom stands, above and below the pitch.
  for (let row = 0; row < CROWD_ROWS; row++) {
    const yTop = PITCH.y - 26 - row * 16;
    const yBot = PITCH.y + PITCH.h + 26 + row * 16;
    for (let x = PITCH.x - 10; x <= PITCH.x + PITCH.w + 10; x += gap) {
      const home = x < PITCH.x + PITCH.w / 2;
      dots.push({ x: x + rnd() * 8, y: yTop, baseY: yTop, home, color: PALETTE[Math.floor(rnd() * PALETTE.length)], phase: rnd() * Math.PI * 2, energy: 0 });
      dots.push({ x: x + rnd() * 8, y: yBot, baseY: yBot, home, color: PALETTE[Math.floor(rnd() * PALETTE.length)], phase: rnd() * Math.PI * 2, energy: 0 });
    }
  }
  return { dots, excitement: 0, exciteSide: 'home' };
}

// A goal sets the crowd off: the scoring side's half jumps hardest.
export function exciteCrowd(crowd, side) {
  crowd.excitement = 1;
  crowd.exciteSide = side;
}

export function updateCrowd(crowd, dt) {
  crowd.excitement = Math.max(0, crowd.excitement - 0.006 * dt);
  for (const d of crowd.dots) {
    const mine = d.home === (crowd.exciteSide === 'home');
    const target = crowd.excitement * (mine ? 1 : 0.45);
    d.energy += (target - d.energy) * 0.08 * dt;
  }
}

export function drawCrowd(ctx, crowd, time) {
  for (const d of crowd.dots) {
    const bounce = Math.abs(Math.sin(time * 0.09 + d.phase)) * 7 * d.energy;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.baseY - bounce, CROWD_DOT, 0, Math.PI * 2);
    ctx.fill();
  }
  // A wave of arms on a goal: little flags above the bouncing dots.
  if (crowd.excitement > 0.4) {
    ctx.fillStyle = crowd.exciteSide === 'home' ? '#ea580c' : '#0d9488';
    ctx.font = 'bold 15px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('GOAL! GOAL! GOAL!', PITCH.x + PITCH.w / 2, PITCH.y - 66);
  }
}
