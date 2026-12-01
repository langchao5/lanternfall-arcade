// LANTERNFALL — the flying star-lantern the player steers.
// It drifts across the lower half of the sky, fires light beams upward,
// and can spend one lantern burst per wave to clear the screen.
import { WIDTH, HEIGHT, PLAYER_MIN_Y, GROUND_Y, PLAYER, COLORS } from './config.js';

export class Player {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = WIDTH / 2;
    this.y = HEIGHT - 110;
    this.vx = 0;
    this.vy = 0;
    this.radius = PLAYER.radius;
    this.fireCooldown = 0;
    this.bombs = PLAYER.bombPerWave;
    this.invulnerable = 0;
    this.alive = true;
    this.thrust = 0; // 0..1, how hard the lantern is pushing (for the flame)
  }

  update(dt, input) {
    if (!this.alive) return;
    const move = input.moveVector();
    const pointer = input.pointer();

    // Keyboard steers with velocity; the pointer pulls the lantern toward it.
    let ax = move.x * PLAYER.speed;
    let ay = move.y * PLAYER.speed;
    if (pointer && (move.x === 0 && move.y === 0)) {
      const dx = pointer.x - this.x;
      const dy = pointer.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const speed = Math.min(PLAYER.speed * 1.15, dist * 10);
        ax = (dx / dist) * speed;
        ay = (dy / dist) * speed;
      }
    }
    this.vx = ax;
    this.vy = ay;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.x = Math.max(this.radius + 4, Math.min(WIDTH - this.radius - 4, this.x));
    this.y = Math.max(PLAYER_MIN_Y, Math.min(GROUND_Y - this.radius - 2, this.y));
    this.thrust = Math.min(1, Math.hypot(this.vx, this.vy) / PLAYER.speed);

    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.invulnerable > 0) this.invulnerable -= dt;
  }

  // True when the beam is ready to fire this frame.
  readyToFire() {
    return this.alive && this.fireCooldown <= 0;
  }

  // Fire one beam straight up from the lantern's crown.
  fire() {
    this.fireCooldown = PLAYER.fireInterval;
    return {
      x: this.x,
      y: this.y - this.radius - 4,
      vy: -PLAYER.beamSpeed,
      length: PLAYER.beamLength,
      width: PLAYER.beamWidth,
      alive: true,
    };
  }

  // Spend a lantern burst. Returns false when none is left.
  burst() {
    if (this.bombs <= 0 || !this.alive) return false;
    this.bombs -= 1;
    return true;
  }

  hit() {
    this.invulnerable = PLAYER.invulnerableAfterHit;
  }

  // Draw the lantern: a warm paper lantern with ribs, a glowing core,
  // a small flame underneath and a soft halo. No image assets anywhere.
  draw(ctx, time) {
    if (!this.alive) return;
    if (this.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) return; // blink while safe

    const { x, y, radius: r } = this;
    const flicker = 0.92 + 0.08 * Math.sin(time * 9 + x * 0.05);

    // Halo.
    const halo = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 3.4);
    halo.addColorStop(0, 'rgba(255, 200, 69, 0.34)');
    halo.addColorStop(0.55, 'rgba(255, 170, 60, 0.10)');
    halo.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.4, 0, Math.PI * 2);
    ctx.fill();

    // Flame under the lantern, stretched by thrust.
    const flameH = (10 + this.thrust * 14) * flicker;
    ctx.save();
    ctx.translate(x, y + r + 2);
    const flame = ctx.createLinearGradient(0, 0, 0, flameH);
    flame.addColorStop(0, '#ffe9a3');
    flame.addColorStop(0.5, '#ff9d2f');
    flame.addColorStop(1, 'rgba(255, 80, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(7, flameH * 0.45, 0, flameH);
    ctx.quadraticCurveTo(-7, flameH * 0.45, 0, 0);
    ctx.fill();
    ctx.restore();

    // Lantern body: rounded paper shell.
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 1.12);
    const body = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.15, 0, 0, r * 1.15);
    body.addColorStop(0, '#fff3c4');
    body.addColorStop(0.45, COLORS.gold);
    body.addColorStop(1, '#c47f12');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.95, r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ribs.
    ctx.strokeStyle = 'rgba(120, 70, 0, 0.45)';
    ctx.lineWidth = 1.5;
    for (const off of [-0.55, -0.28, 0, 0.28, 0.55]) {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.95 * Math.abs(Math.cos(off * 1.4)), r * 0.92, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
    // Top and bottom caps.
    ctx.fillStyle = '#7a4a08';
    ctx.fillRect(-r * 0.34, -r * 1.08, r * 0.68, r * 0.22);
    ctx.fillRect(-r * 0.28, r * 0.88, r * 0.56, r * 0.18);
    // Glowing core star on the shell.
    ctx.fillStyle = '#fff8dd';
    drawStar(ctx, 0, 0, 5, r * 0.34, r * 0.15);
    ctx.restore();
  }
}

// A five-pointed star path, used by the lantern core and elsewhere.
export function drawStar(ctx, cx, cy, points, outerR, innerR) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? outerR : innerR;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}
