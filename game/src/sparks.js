// LANTERNFALL — sparks: the embers a shattered dark star drops.
// Catch one to bank points and stretch the combo window; let it fall
// and the combo chain is safe, but the points are lost. Sparks drift
// toward the lantern when it comes close (magnet), so daring low
// catches are rewarded rather than punished.
import { WIDTH, GROUND_Y, PLAYER, COLORS } from './config.js';

export class Spark {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 40;
    this.vy = 40 + Math.random() * 30;
    this.radius = 9;
    this.alive = true;
    this.age = 0;
    this.pulse = Math.random() * Math.PI * 2;
  }

  update(dt, player) {
    this.age += dt;
    this.pulse += dt * 8;
    // Magnet: inside the lantern's glow the spark is pulled in.
    if (player && player.alive) {
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < PLAYER.magnetRadius && dist > 1) {
        const pull = 520 * (1 - dist / PLAYER.magnetRadius);
        this.vx += (dx / dist) * pull * dt;
        this.vy += (dy / dist) * pull * dt;
      }
    }
    // Gentle air drag so a pulled spark does not orbit forever.
    this.vx *= 1 - 0.6 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y > GROUND_Y + 4) this.alive = false;
    if (this.x < 6) this.x = 6;
    if (this.x > WIDTH - 6) this.x = WIDTH - 6;
  }

  draw(ctx) {
    const flicker = 0.75 + 0.25 * Math.sin(this.pulse);
    const glow = ctx.createRadialGradient(this.x, this.y, 1, this.x, this.y, 26);
    glow.addColorStop(0, `rgba(255, 217, 77, ${0.55 * flicker})`);
    glow.addColorStop(1, 'rgba(255, 217, 77, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.spark;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8dd';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Combo tracker: each kill stretches the window; kills in a row raise
// the multiplier one step per COMBO_STEP_KILLS, up to COMBO_MAX.
export class Combo {
  constructor() {
    this.reset();
  }

  reset() {
    this.count = 0;       // kills in the current chain
    this.multiplier = 1;
    this.timer = 0;       // seconds left in the window
    this.best = 0;        // best chain this run
  }

  registerKill(windowSeconds, stepKills, maxMultiplier) {
    this.count += 1;
    this.best = Math.max(this.best, this.count);
    this.timer = windowSeconds;
    this.multiplier = Math.min(maxMultiplier, 1 + Math.floor(this.count / stepKills));
    return this.multiplier;
  }

  // A caught spark buys a little more time on the chain.
  stretch(seconds) {
    this.timer += seconds;
  }

  update(dt) {
    if (this.timer > 0) {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.count = 0;
        this.multiplier = 1;
        this.timer = 0;
      }
    }
  }
}
