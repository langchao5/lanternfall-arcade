// LANTERNFALL — boot and main loop: wire canvas, input, world and
// renderer together, run a fixed-step update, draw every frame.
import { WIDTH, HEIGHT } from './config.js';
import { Input } from './input.js';
import { World } from './world.js';
import { drawSky, drawHud, drawTitle, drawGameOver, drawPaused } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = WIDTH;
canvas.height = HEIGHT;

const input = new Input(canvas);
const world = new World();

// Screenshot scenes: ?shot=title | play | gameover (&seed=N for placement).
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed')) || 20261201;
  world.applyShot(shot, seed);
}

let last = performance.now();
let accumulator = 0;
const STEP = 1 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.1) dt = 0.1; // tab was hidden: do not fast-forward the game
  accumulator += dt;
  while (accumulator >= STEP) {
    world.update(STEP, input);
    accumulator -= STEP;
  }
  input.endFrame();

  // Draw.
  ctx.save();
  const shake = world.particles.shakeOffset();
  ctx.translate(shake.x, shake.y);
  drawSky(ctx, world.time);
  if (world.state !== 'title') {
    // Beams.
    for (const b of world.beams) {
      const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.length);
      grad.addColorStop(0, 'rgba(255, 233, 163, 0.95)');
      grad.addColorStop(1, 'rgba(255, 158, 44, 0.15)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = b.width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x, b.y + b.length);
      ctx.stroke();
    }
    for (const m of world.meteors) m.draw(ctx);
    for (const s of world.sparks) s.draw(ctx);
    world.player.draw(ctx, world.time);
    world.particles.draw(ctx);
  }
  ctx.restore();

  drawHud(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world, world.time);
  if (world.state === 'gameover') drawGameOver(ctx, world);
  if (world.state === 'paused') drawPaused(ctx);
}

requestAnimationFrame(frame);
