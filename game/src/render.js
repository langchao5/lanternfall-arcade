// LANTERNFALL — everything drawn on screen: the night sky, the HUD and
// the title / pause / game-over panels. World logic lives in world.js;
// this module only turns a world state into pixels.
import { WIDTH, HEIGHT, HUD_HEIGHT, GROUND_Y, COLORS, SCORE, GAME_TITLE, GAME_SUBTITLE, LIVES_START } from './config.js';

// Twinkling parallax stars, laid out once from a fixed seed so the sky
// never changes shape between frames.
const SKY_STARS = [];
for (let i = 0; i < 110; i++) {
  const seed = (i + 1) * 2654435761 % 4294967296;
  const rnd = ((seed ^ (seed >>> 13)) >>> 0) / 4294967296;
  SKY_STARS.push({
    x: rnd * WIDTH,
    y: ((seed >>> 7) % 1000) / 1000 * (HEIGHT - 60),
    r: 0.6 + ((seed >>> 11) % 100) / 100 * 1.5,
    depth: 0.25 + ((seed >>> 17) % 100) / 100 * 0.75,
    phase: ((seed >>> 23) % 100) / 100 * Math.PI * 2,
  });
}

export function drawSky(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.55, COLORS.skyMid);
  g.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // A low moon with a soft glow, top right.
  const moonX = WIDTH - 130;
  const moonY = 92;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 90);
  moonGlow.addColorStop(0, 'rgba(240, 236, 255, 0.28)');
  moonGlow.addColorStop(1, 'rgba(240, 236, 255, 0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e9e6f7';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(180, 175, 210, 0.6)';
  ctx.beginPath();
  ctx.arc(moonX - 9, moonY - 5, 6, 0, Math.PI * 2);
  ctx.arc(moonX + 8, moonY + 9, 4, 0, Math.PI * 2);
  ctx.fill();

  // Twinkling stars, two parallax layers implied by depth.
  for (const s of SKY_STARS) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * (0.6 + s.depth) + s.phase));
    ctx.globalAlpha = tw * s.depth;
    ctx.fillStyle = COLORS.starWhite;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Distant rooftops along the ground line.
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);
  ctx.fillStyle = '#141a3d';
  for (let x = 0; x < WIDTH; x += 74) {
    const h = 14 + ((x * 37) % 26);
    ctx.fillRect(x + 8, GROUND_Y - h, 48, h);
    ctx.fillStyle = 'rgba(255, 200, 69, 0.5)';
    ctx.fillRect(x + 20, GROUND_Y - h + 6, 4, 5);
    ctx.fillRect(x + 36, GROUND_Y - h + 6, 4, 5);
    ctx.fillStyle = '#141a3d';
  }
  ctx.fillStyle = 'rgba(255, 200, 69, 0.35)';
  ctx.fillRect(0, GROUND_Y, WIDTH, 2);
}

// One small lantern icon, drawn with the same shapes as the player.
export function drawLanternIcon(ctx, x, y, r, lit) {
  ctx.save();
  ctx.translate(x, y);
  if (lit) {
    const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 2.2);
    halo.addColorStop(0, 'rgba(255, 200, 69, 0.5)');
    halo.addColorStop(1, 'rgba(255, 200, 69, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = lit ? COLORS.gold : '#3a3f5e';
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.95, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = lit ? '#7a4a08' : '#22263f';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = lit ? '#fff3c4' : '#2c3050';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawHud(ctx, world) {
  // Top bar.
  ctx.fillStyle = 'rgba(8, 10, 28, 0.55)';
  ctx.fillRect(0, 0, WIDTH, HUD_HEIGHT);
  ctx.fillStyle = 'rgba(255, 200, 69, 0.4)';
  ctx.fillRect(0, HUD_HEIGHT, WIDTH, 2);

  // Lives: lantern icons, top left.
  for (let i = 0; i < LIVES_START; i++) {
    drawLanternIcon(ctx, 34 + i * 34, 28, 12, i < world.lives);
  }
  // Lantern bursts left, small pips under the lives.
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText(`BURST x${world.player.bombs}`, 18, 52);

  // Score, top centre, big and padded.
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px "Courier New", monospace';
  ctx.fillStyle = COLORS.goldBright;
  ctx.fillText(String(world.score).padStart(6, '0'), WIDTH / 2, 34);
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('SCORE', WIDTH / 2, 50);

  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 26px "Courier New", monospace';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`WAVE ${String(world.wave).padStart(2, '0')}`, WIDTH - 18, 32);
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText(`HI-SCORE ${String(world.hiScore).padStart(6, '0')}`, WIDTH - 18, 50);

  // Combo meter under the score while a chain is alive.
  if (world.combo.multiplier > 1 || world.combo.timer > 0) {
    const frac = Math.max(0, world.combo.timer / SCORE.comboWindow);
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.fillStyle = world.combo.multiplier >= 4 ? COLORS.emberHot : COLORS.gold;
    ctx.fillText(`COMBO x${world.combo.multiplier}`, WIDTH / 2, HUD_HEIGHT + 22);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(WIDTH / 2 - 60, HUD_HEIGHT + 28, 120, 4);
    ctx.fillStyle = COLORS.gold;
    ctx.fillRect(WIDTH / 2 - 60, HUD_HEIGHT + 28, 120 * frac, 4);
  }

  // Wave banner across the middle.
  if (world.bannerText) {
    const a = Math.min(1, world.bannerTimer * 2);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px "Courier New", monospace';
    ctx.fillStyle = COLORS.goldBright;
    ctx.fillText(world.bannerText, WIDTH / 2, HEIGHT / 2 - 60);
    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.fillStyle = COLORS.text;
    ctx.fillText(world.bannerSub || '', WIDTH / 2, HEIGHT / 2 - 28);
    ctx.globalAlpha = 1;
  }

  // Red flash when the lantern is hit.
  if (world.flashTimer > 0) {
    ctx.fillStyle = `rgba(255, 40, 60, ${Math.min(0.35, world.flashTimer * 0.5)})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

export function drawTitle(ctx, world, time) {
  ctx.fillStyle = 'rgba(6, 8, 24, 0.55)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Big title with a warm glow.
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = COLORS.gold;
  ctx.shadowBlur = 26;
  ctx.font = 'bold 72px "Courier New", monospace';
  ctx.fillStyle = COLORS.goldBright;
  ctx.fillText(GAME_TITLE, WIDTH / 2, 218);
  ctx.restore();
  ctx.font = 'bold 17px "Courier New", monospace';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(GAME_SUBTITLE, WIDTH / 2, 252);

  // A hero lantern bobbing above the instructions.
  const bob = Math.sin(time * 1.6) * 8;
  drawLanternIcon(ctx, WIDTH / 2, 300 + bob, 30, true);

  ctx.font = '15px "Courier New", monospace';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('Fly the star-lantern. Shoot the falling dark stars.', WIDTH / 2, 372);
  ctx.fillText('Catch their sparks to build a combo — up to x8.', WIDTH / 2, 396);
  ctx.fillText('A star shattered close to you scores DOUBLE. Do not let them hit the ground.', WIDTH / 2, 420);

  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.fillStyle = COLORS.text;
  ctx.fillText('ARROWS / WASD — fly      SPACE / CLICK — fire      B — lantern burst', WIDTH / 2, 462);
  ctx.fillText('P — pause      M — mute      R — restart', WIDTH / 2, 486);

  const blink = Math.floor(time * 1.6) % 2 === 0;
  if (blink) {
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillStyle = COLORS.gold;
    ctx.fillText('PRESS ENTER OR CLICK TO BEGIN', WIDTH / 2, 540);
  }
  ctx.font = '13px "Courier New", monospace';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText(`HI-SCORE ${String(world.hiScore).padStart(6, '0')}`, WIDTH / 2, 576);
}

export function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(6, 8, 24, 0.62)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const pw = 520;
  const ph = 330;
  const px = (WIDTH - pw) / 2;
  const py = (HEIGHT - ph) / 2 - 10;
  panel(ctx, px, py, pw, ph);

  ctx.textAlign = 'center';
  ctx.font = 'bold 40px "Courier New", monospace';
  ctx.fillStyle = COLORS.danger;
  ctx.fillText('THE LIGHT GOES OUT', WIDTH / 2, py + 62);

  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('FINAL SCORE', WIDTH / 2, py + 108);
  ctx.font = 'bold 44px "Courier New", monospace';
  ctx.fillStyle = COLORS.goldBright;
  ctx.fillText(String(world.score).padStart(6, '0'), WIDTH / 2, py + 156);

  ctx.font = 'bold 16px "Courier New", monospace';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`BEST  ${String(world.hiScore).padStart(6, '0')}      WAVE REACHED  ${String(world.wave).padStart(2, '0')}`, WIDTH / 2, py + 196);
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText(`BEST COMBO  x${world.bestCombo}      STARS SHATTERED  ${world.kills}`, WIDTH / 2, py + 224);

  if (world.newBest) {
    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.fillStyle = COLORS.emberHot;
    ctx.fillText('★ NEW BEST SCORE ★', WIDTH / 2, py + 256);
  }

  ctx.font = 'bold 18px "Courier New", monospace';
  ctx.fillStyle = COLORS.gold;
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', WIDTH / 2, py + 296);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6, 8, 24, 0.6)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px "Courier New", monospace';
  ctx.fillStyle = COLORS.text;
  ctx.fillText('PAUSED', WIDTH / 2, HEIGHT / 2 - 10);
  ctx.font = 'bold 16px "Courier New", monospace';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('Press P to keep flying', WIDTH / 2, HEIGHT / 2 + 26);
}
