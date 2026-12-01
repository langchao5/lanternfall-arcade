// LANTERNFALL — the falling dark stars: their kinds, spawning and behaviour.
//   normal  — a dark star falling straight down.
//   drifter — from wave 3, slides sideways while it falls.
//   mother  — from wave 5, big and slow; shatters into three small stars.
//   small   — a shard of a mother star, fast and light.
import { WIDTH, HEIGHT, GROUND_Y, COLORS, waveSpeed, waveHasDrifters, waveHasMothers } from './config.js';

let nextId = 1;

export class Meteor {
  constructor(kind, x, y, speed, drift) {
    this.id = nextId++;
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.speed = speed;
    this.drift = drift || 0; // px/s sideways
    this.vx = this.drift;
    this.vy = speed;
    this.spin = (Math.random() - 0.5) * 2.4;
    this.angle = Math.random() * Math.PI * 2;
    this.wobblePhase = Math.random() * Math.PI * 2;
    this.radius = kind === 'mother' ? 34 : kind === 'small' ? 11 : 20;
    this.hp = kind === 'mother' ? 3 : 1;
    this.alive = true;
    this.scoreValue = kind === 'mother' ? 30 : kind === 'small' ? 5 : 10;
  }

  update(dt) {
    this.angle += this.spin * dt;
    if (this.kind === 'drifter') {
      // Sway side to side while falling, so the player must lead the shot.
      this.vx = this.drift + Math.sin(this.y * 0.012 + this.wobblePhase) * 70;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.x < this.radius) {
      this.x = this.radius;
      this.vx = Math.abs(this.vx);
      this.drift = Math.abs(this.drift);
    }
    if (this.x > WIDTH - this.radius) {
      this.x = WIDTH - this.radius;
      this.vx = -Math.abs(this.vx);
      this.drift = -Math.abs(this.drift);
    }
  }

  // Past the ground line: a miss the player pays for.
  get hitGround() {
    return this.y - this.radius > GROUND_Y;
  }

  // Split a mother star into three small shards flying apart.
  shatter() {
    if (this.kind !== 'mother') return [];
    const shards = [];
    for (const spread of [-90, 0, 90]) {
      const s = new Meteor('small', this.x, this.y, this.speed * 0.85, spread);
      s.vy = this.speed * 0.7;
      shards.push(s);
    }
    return shards;
  }

  draw(ctx) {
    const { x, y, radius: r } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.angle);

    // Cold violet body with a jagged star silhouette.
    const body = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 1.1);
    if (this.kind === 'mother') {
      body.addColorStop(0, '#8a4d9e');
      body.addColorStop(0.6, COLORS.motherStar);
      body.addColorStop(1, '#2c1440');
    } else {
      body.addColorStop(0, '#6a5aa8');
      body.addColorStop(0.6, COLORS.darkStar);
      body.addColorStop(1, '#171233');
    }
    ctx.fillStyle = body;
    ctx.beginPath();
    const spikes = this.kind === 'mother' ? 7 : 5;
    for (let i = 0; i < spikes * 2; i++) {
      const rad = i % 2 === 0 ? r : r * 0.55;
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = COLORS.darkStarEdge;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.8;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Dark core with a faint violet glint.
    ctx.fillStyle = '#120e28';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(190, 160, 255, 0.75)';
    ctx.beginPath();
    ctx.arc(-r * 0.14, -r * 0.16, r * 0.09, 0, Math.PI * 2);
    ctx.fill();

    // Mother stars show their three hit points as cracks.
    if (this.kind === 'mother') {
      ctx.strokeStyle = 'rgba(255, 120, 200, 0.7)';
      ctx.lineWidth = 2;
      for (let i = 0; i < this.hp; i++) {
        const a = (i / 3) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3);
        ctx.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

// Decide what kind of star to spawn for this wave.
export function pickMeteorKind(wave, rng) {
  if (waveHasMothers(wave) && rng() < 0.12) return 'mother';
  if (waveHasDrifters(wave) && rng() < 0.3) return 'drifter';
  return 'normal';
}

export function spawnMeteor(wave, rng) {
  const kind = pickMeteorKind(wave, rng);
  const x = 40 + rng() * (WIDTH - 80);
  const speed = waveSpeed(wave) * (0.85 + rng() * 0.35);
  const drift = kind === 'drifter' ? (rng() < 0.5 ? -1 : 1) * (40 + rng() * 60) : 0;
  return new Meteor(kind, x, -30, speed, drift);
}
