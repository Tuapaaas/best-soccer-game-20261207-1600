// config.js — every number that tunes Ember Foxes vs Harbor Gulls.
// One place for pitch size, team colours, match length and physics knobs,
// so the rest of the game reads settings instead of scattering literals.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// The pitch rectangle, inside the canvas. The crowd stands sit outside it.
export const PITCH = { x: 64, y: 92, w: 1152, h: 640 };
export const GOAL_DEPTH = 26;
export const GOAL_HALF = 62; // half the goal mouth height

// A full match lasts three minutes of play. First to three goals ends it early.
export const MATCH_SECONDS = 180;
export const WIN_GOALS = 3;

export const HOME = {
  name: 'Ember Foxes',
  short: 'FOX',
  kit: '#ea580c', // burnt orange shirts
  trim: '#451a03', // dark brown trim
  socks: '#fef3c7',
};

export const AWAY = {
  name: 'Harbor Gulls',
  short: 'GUL',
  kit: '#0d9488', // harbour teal shirts
  trim: '#134e4a',
  socks: '#f0fdfa',
};

export const BALL = {
  radius: 9,
  friction: 0.985, // velocity kept per frame at 60fps
  maxSpeed: 15,
  kickPower: 8.5,
  passPower: 7.2,
  shootPower: 13.5,
};

export const PLAYER = {
  radius: 15,
  walkSpeed: 2.6,
  sprintSpeed: 4.1,
  accel: 0.35,
  drag: 0.86,
  staminaMax: 100,
  sprintDrain: 0.55, // per frame while sprinting
  staminaRegen: 0.28, // per frame while not sprinting
  tiredBelow: 25, // under this, sprint does nothing
  controlRadius: 26, // how close the ball must be to trap it
  kickCooldownFrames: 14,
};

// Starting spots, in pitch fractions (0..1 across, 0..1 down), home attacks right.
export const FORMATION = [
  { x: 0.06, y: 0.5, role: 'keeper' },
  { x: 0.28, y: 0.22, role: 'defender' },
  { x: 0.28, y: 0.78, role: 'defender' },
  { x: 0.52, y: 0.38, role: 'midfield' },
  { x: 0.52, y: 0.62, role: 'forward' },
];

export const CROWD_ROWS = 3;
export const CROWD_DOT = 5;
