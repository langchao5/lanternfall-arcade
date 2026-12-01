// LANTERNFALL — shared constants: playfield, palette, tuning and wave table.
// Every number here is a design decision of this game; nothing is borrowed.
export const GAME_TITLE = 'LANTERNFALL';
export const GAME_SUBTITLE = 'A STAR-LANTERN ARCADE';

// Playfield (internal canvas resolution; CSS scales it to the window).
export const WIDTH = 960;
export const HEIGHT = 640;
export const HUD_HEIGHT = 56;
export const GROUND_Y = HEIGHT - 26;
export const PLAYER_MIN_Y = 300;

// Palette: deep indigo night against warm lantern gold.
export const COLORS = {
  skyTop: '#0b1030',
  skyMid: '#131a4a',
  skyBottom: '#1c2456',
  ground: '#0a0d26',
  gold: '#ffc845',
  goldBright: '#ffe9a3',
  goldDim: '#b98a1e',
  ember: '#ff7a2f',
  emberHot: '#ff9d5c',
  starWhite: '#f4f6ff',
  darkStar: '#3a2f5e',
  darkStarEdge: '#8f7fd0',
  motherStar: '#5e2f6e',
  spark: '#ffd94d',
  danger: '#ff4d5e',
  dangerDim: '#a12736',
  text: '#f4ecd7',
  textDim: '#9aa3c7',
  panel: 'rgba(10, 13, 38, 0.82)',
  panelEdge: '#ffc845',
};

// Player tuning.
export const PLAYER = {
  speed: 340,          // px/s
  radius: 20,
  fireInterval: 0.16,  // seconds between beams
  beamSpeed: 640,
  beamLength: 26,
  beamWidth: 5,
  bombPerWave: 1,      // lantern bursts granted each wave
  invulnerableAfterHit: 2.0,
  magnetRadius: 130,
};

// Scoring.
export const SCORE = {
  meteor: 10,          // per meteor, times combo multiplier
  spark: 25,           // per spark caught
  bombPerMeteor: 5,    // per meteor cleared by a lantern burst
  riskBreakDistance: 90, // meteor destroyed closer than this to the player: x2
  comboWindow: 2.5,    // seconds without a kill before the combo resets
  comboStepKills: 4,   // kills needed to raise the multiplier one step
  comboMax: 8,
};

// Lives.
export const LIVES_START = 3;

// Wave tuning: wave n (1-based).
//   speed = 90 + 22n px/s, spawn interval = max(0.28, 0.9 - 0.06n) s
//   drifting (sideways) stars from wave 3, splitting mother stars from wave 5.
//   A wave ends after 45 s or 40 kills, then a 2 s banner before the next.
export function waveSpeed(n) {
  return 90 + 22 * n;
}
export function waveSpawnInterval(n) {
  return Math.max(0.28, 0.9 - 0.06 * n);
}
export function waveHasDrifters(n) {
  return n >= 3;
}
export function waveHasMothers(n) {
  return n >= 5;
}
export const WAVE_TIME_LIMIT = 45;
export const WAVE_KILL_TARGET = 40;
export const WAVE_BANNER_TIME = 2.0;

// Seeded RNG (mulberry32) so screenshot scenes are deterministic.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
