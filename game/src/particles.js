// LANTERNFALL — particles, floating score popups and screen shake.
// All the juice lives here: shatter bursts, pickup glints, the lantern
// breaking apart, and the camera kick that sells every impact.
import { COLORS } from './config.js';

export class Particles {
  constructor() {
    this.list = [];
    this.popups = [];
    this.shakeTime = 0;
    this.shakePower = 0;
  }

  // A radial burst of coloured sparks.
  burst(x, y, color, count, speed, life) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.65);
      this.list.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 30,
        life: life * (0.6 + Math.random() * 0.4),
        maxLife: life,
        size: 2 + Math.random() * 4,
        color,
        gravity: 260,
        drag: 0.92,
      });
    }
  }

  shatter(x, y, kind) {
    const color = kind === 'mother' ? '#c86fd8' : COLORS.darkStarEdge;
    this.burst(x, y, color, kind === 'mother' ? 26 : 16, 240, 0.7);
    this.burst(x, y, COLORS.gold, 8, 160, 0.5);
  }

  pickup(x, y) {
    this.burst(x, y, COLORS.spark, 10, 130, 0.45);
  }

  lanternBreak(x, y) {
    this.burst(x, y, COLORS.gold, 30, 300, 0.9);
    this.burst(x, y, COLORS.ember, 18, 220, 0.8);
    this.burst(x, y, '#fff3c4', 10, 160, 0.6);
  }

  groundHit(x, y) {
    this.burst(x, y, '#7a6fb0', 12, 170, 0.5);
  }

  // A floating "+25" / "x8 COMBO" label that rises and fades.
  popup(x, y, text, color, big) {
    this.popups.push({ x, y, text, color: color || COLORS.text, life: 1.1, maxLife: 1.1, big: !!big });
  }

  shake(power, time) {
    this.shakePower = Math.max(this.shakePower, power);
    this.shakeTime = Math.max(this.shakeTime, time);
  }

  update(dt) {
    for (const p of this.list) {
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
    for (const p of this.popups) p.life -= dt;
    this.popups = this.popups.filter((p) => p.life > 0);
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      if (this.shakeTime <= 0) this.shakePower = 0;
    }
  }

  // Current camera offset; call before drawing the world, reset after.
  shakeOffset() {
    if (this.shakeTime <= 0) return { x: 0, y: 0 };
    const k = this.shakePower * (this.shakeTime / 0.3);
    return {
      x: (Math.random() - 0.5) * 2 * k,
      y: (Math.random() - 0.5) * 2 * k,
    };
  }

  draw(ctx) {
    for (const p of this.list) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const p of this.popups) {
      const a = Math.max(0, p.life / p.maxLife);
      const rise = (1 - a) * 34;
      ctx.globalAlpha = a;
      ctx.font = p.big ? 'bold 26px "Courier New", monospace' : 'bold 18px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y - rise);
    }
    ctx.globalAlpha = 1;
  }
}
