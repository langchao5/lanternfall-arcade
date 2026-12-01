// LANTERNFALL — the world: state machine, waves, scoring and collisions.
// States: title -> playing -> paused -> playing -> gameover -> title.
// Everything that changes the score or a life happens here, in one place.
import {
  WIDTH, HEIGHT, GROUND_Y, LIVES_START, SCORE, PLAYER,
  WAVE_TIME_LIMIT, WAVE_KILL_TARGET, WAVE_BANNER_TIME,
  waveSpawnInterval, mulberry32,
} from './config.js';
import { Player } from './player.js';
import { Meteor, spawnMeteor } from './meteors.js';
import { Spark, Combo } from './sparks.js';
import { Particles } from './particles.js';
import { AudioSys } from './audio.js';

export const HI_SCORE_KEY = 'lanternfall-hiscore';

export class World {
  constructor() {
    this.player = new Player();
    this.audio = new AudioSys();
    this.particles = new Particles();
    this.combo = new Combo();
    this.meteors = [];
    this.sparks = [];
    this.beams = [];
    this.state = 'title';
    this.score = 0;
    this.hiScore = this._loadHiScore();
    this.lives = LIVES_START;
    this.wave = 1;
    this.kills = 0;
    this.waveKills = 0;
    this.waveTime = 0;
    this.spawnTimer = 0.6;
    this.bannerText = '';
    this.bannerSub = '';
    this.bannerTimer = 0;
    this.flashTimer = 0;
    this.hitStop = 0;
    this.time = 0;
    this.bestCombo = 0;
    this.newBest = false;
    this.rng = Math.random;
    this.shotMode = null;
  }

  _loadHiScore() {
    try {
      const v = Number(window.localStorage.getItem(HI_SCORE_KEY));
      return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
    } catch {
      return 0;
    }
  }

  _saveHiScore() {
    try {
      window.localStorage.setItem(HI_SCORE_KEY, String(this.hiScore));
    } catch {
      // Storage unavailable (private mode): the score still shows this run.
    }
  }

  startGame() {
    this.score = 0;
    this.lives = LIVES_START;
    this.wave = 1;
    this.kills = 0;
    this.waveKills = 0;
    this.waveTime = 0;
    this.spawnTimer = 0.5;
    this.meteors = [];
    this.sparks = [];
    this.beams = [];
    this.combo.reset();
    this.bestCombo = 0;
    this.newBest = false;
    this.player.reset();
    this.player.bombs = PLAYER.bombPerWave;
    this.state = 'playing';
    this._waveBanner(`WAVE ${String(this.wave).padStart(2, '0')}`, 'the dark stars are falling');
    this.audio.horn();
    this.audio.startMusic();
  }

  _waveBanner(text, sub) {
    this.bannerText = text;
    this.bannerSub = sub;
    this.bannerTimer = WAVE_BANNER_TIME;
  }

  _nextWave() {
    this.wave += 1;
    this.waveKills = 0;
    this.waveTime = 0;
    this.player.bombs = PLAYER.bombPerWave;
    this._waveBanner(`WAVE ${String(this.wave).padStart(2, '0')}`, 'faster — and stranger — stars');
    this.audio.horn();
  }

  _addScore(points, x, y, label) {
    this.score += points;
    if (label) this.particles.popup(x, y, label, '#ffe9a3', points >= 50);
  }

  _destroyMeteor(m, awardPoints) {
    m.alive = false;
    this.particles.shatter(m.x, m.y, m.kind);
    this.audio.explode();
    const risk = Math.hypot(m.x - this.player.x, m.y - this.player.y) < SCORE.riskBreakDistance;
    const mult = this.combo.registerKill(SCORE.comboWindow, SCORE.comboStepKills, SCORE.comboMax);
    this.bestCombo = Math.max(this.bestCombo, this.combo.count);
    let points = m.scoreValue * mult;
    let label = `+${points}`;
    if (risk) {
      points *= 2;
      label = `RISK BREAK +${points}`;
      this.particles.popup(m.x, m.y - 24, 'RISK BREAK!', '#ff9d5c', true);
    }
    if (awardPoints) {
      this._addScore(points, m.x, m.y, label);
      this.kills += 1;
      this.waveKills += 1;
    }
    // A shattered star usually leaves a spark behind.
    if (m.kind !== 'small' && Math.random() < 0.7) {
      this.sparks.push(new Spark(m.x, m.y));
    }
    // A mother star breaks into three small shards.
    if (m.kind === 'mother') {
      for (const shard of m.shatter()) this.meteors.push(shard);
    }
    // A brief freeze-frame sells the hit.
    this.hitStop = 0.045;
    this.particles.shake(4, 0.18);
  }

  _hurtPlayer(cause) {
    if (this.player.invulnerable > 0) return;
    this.lives -= 1;
    this.player.hit();
    this.flashTimer = 0.6;
    this.particles.lanternBreak(this.player.x, this.player.y);
    this.particles.shake(10, 0.4);
    this.audio.hurt();
    this.combo.reset();
    const msg = cause === 'ground' ? 'a dark star struck the ground' : 'a dark star hit your lantern';
    this.particles.popup(this.player.x, this.player.y - 44, msg, '#ff6b7a', true);
    if (this.lives <= 0) this._gameOver();
  }

  _gameOver() {
    this.state = 'gameover';
    this.bannerText = ''; // a wave banner must not bleed through the panel
    this.bannerTimer = 0;
    this.player.alive = false; // the lantern goes dark; its break burst keeps animating behind the panel
    this.newBest = this.score > this.hiScore;
    if (this.newBest) {
      this.hiScore = this.score;
      this._saveHiScore();
    }
    this.audio.gameOver();
    this.audio.stopMusic();
  }

  _lanternBurst() {
    if (!this.player.burst()) return;
    this.audio.burst();
    this.particles.shake(12, 0.5);
    this.flashTimer = 0.35;
    let cleared = 0;
    for (const m of this.meteors) {
      if (!m.alive) continue;
      m.alive = false;
      this.particles.shatter(m.x, m.y, m.kind);
      cleared += 1;
      this.kills += 1;
      this.waveKills += 1;
    }
    if (cleared > 0) {
      this._addScore(cleared * SCORE.bombPerMeteor, this.player.x, this.player.y - 50, `BURST +${cleared * SCORE.bombPerMeteor}`);
    }
    this.particles.burst(this.player.x, this.player.y, '#ffe9a3', 40, 420, 0.7);
  }

  update(dt, input) {
    this.time += dt;

    if (this.state === 'title') {
      if (input.anyPressed('Enter', 'Space') || input.mouse.down || input.touch.down) {
        this.audio.ensure();
        this.startGame();
      }
      return;
    }

    if (this.state === 'gameover') {
      // Let the lantern-break burst finish animating behind the panel.
      this.particles.update(dt);
      if (input.anyPressed('KeyR', 'Enter', 'Space') || input.mouse.down || input.touch.down) {
        this.audio.ensure();
        this.startGame();
      }
      return;
    }

    if (this.state === 'paused') {
      if (input.pressed('KeyP') || input.pressed('Escape')) this.state = 'playing';
      return;
    }

    // ---- playing ----
    if (this.hitStop > 0) {
      this.hitStop -= dt;
      return;
    }

    if (input.pressed('KeyP') || input.pressed('Escape')) {
      this.state = 'paused';
      return;
    }
    if (input.pressed('KeyM')) this.audio.toggleMute();
    if (input.pressed('KeyR')) {
      this.startGame();
      return;
    }
    if (input.pressed('KeyB')) this._lanternBurst();

    this.player.update(dt, input);

    // Fire beams while the trigger is held.
    if (input.firing() && this.player.readyToFire()) {
      this.beams.push(this.player.fire());
      this.audio.shoot();
    }

    // Wave clock and spawning.
    this.waveTime += dt;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.meteors.push(spawnMeteor(this.wave, this.rng));
      this.spawnTimer = waveSpawnInterval(this.wave) * (0.8 + Math.random() * 0.4);
    }
    if (this.waveTime >= WAVE_TIME_LIMIT || this.waveKills >= WAVE_KILL_TARGET) {
      this._nextWave();
    }

    // Beams fly up and pierce dark stars.
    for (const b of this.beams) {
      b.y += b.vy * dt;
      if (b.y < -40) b.alive = false;
    }
    for (const b of this.beams) {
      if (!b.alive) continue;
      for (const m of this.meteors) {
        if (!m.alive) continue;
        const dx = Math.abs(m.x - b.x);
        const dy = Math.abs(m.y - b.y);
        if (dx < m.radius + b.width && dy < m.radius + b.length / 2) {
          b.alive = false;
          m.hp -= 1;
          if (m.hp <= 0) this._destroyMeteor(m, true);
          else this.particles.burst(b.x, b.y, '#8f7fd0', 5, 120, 0.3);
          break;
        }
      }
    }
    this.beams = this.beams.filter((b) => b.alive);

    // Meteors fall; one that reaches the ground costs a life.
    for (const m of this.meteors) {
      if (!m.alive) continue;
      m.update(dt);
      if (m.hitGround) {
        m.alive = false;
        this.particles.groundHit(m.x, GROUND_Y);
        this.particles.shake(7, 0.3);
        this._hurtPlayer('ground');
      }
      // A star that touches the lantern hurts it.
      if (this.player.alive && this.player.invulnerable <= 0) {
        const d = Math.hypot(m.x - this.player.x, m.y - this.player.y);
        if (d < m.radius + this.player.radius - 4) {
          m.alive = false;
          this.particles.shatter(m.x, m.y, m.kind);
          this._hurtPlayer('hit');
        }
      }
    }
    this.meteors = this.meteors.filter((m) => m.alive);

    // Sparks fall, get magnet-pulled, and pay out when caught.
    for (const s of this.sparks) {
      if (!s.alive) continue;
      s.update(dt, this.player);
      if (this.player.alive) {
        const d = Math.hypot(s.x - this.player.x, s.y - this.player.y);
        if (d < s.radius + this.player.radius) {
          s.alive = false;
          this.combo.stretch(0.5);
          this._addScore(SCORE.spark, s.x, s.y, `+${SCORE.spark}`);
          this.particles.pickup(s.x, s.y);
          this.audio.pickup(this.combo.count);
        }
      }
    }
    this.sparks = this.sparks.filter((s) => s.alive);

    this.combo.update(dt);
    this.particles.update(dt);
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    else this.bannerText = '';
    if (this.flashTimer > 0) this.flashTimer -= dt;
  }

  // ---- Screenshot scenes -------------------------------------------------
  // ?shot=title | play | gameover (and &seed=N) set up a good-looking,
  // deterministic scene on load. Normal play ignores this entirely.
  applyShot(name, seed) {
    this.shotMode = name;
    this.rng = mulberry32(seed || 20261201);
    const rng = this.rng;

    if (name === 'title') {
      this.state = 'title';
      return;
    }

    if (name === 'play') {
      this.startGame();
      this.wave = 3;
      this.score = 1240;
      this.waveKills = 18;
      this.waveTime = 22;
      this.combo.count = 12;
      this.combo.multiplier = 4;
      this.combo.timer = 2.1;
      this.bestCombo = 12;
      this.player.x = WIDTH * 0.46;
      this.player.y = HEIGHT - 130;
      this.player.bombs = 1;
      // A busy mid-wave sky: a dozen dark stars at staggered heights,
      // two drifting, one mother star, and a trail of sparks below one.
      const kinds = ['normal', 'normal', 'drifter', 'normal', 'mother', 'normal', 'drifter', 'normal', 'normal', 'normal', 'drifter', 'normal'];
      for (let i = 0; i < kinds.length; i++) {
        const kind = kinds[i];
        const m = new Meteor(kind, 60 + rng() * (WIDTH - 120), 90 + rng() * 300, 120 + rng() * 80, kind === 'drifter' ? (rng() < 0.5 ? -70 : 70) : 0);
        this.meteors.push(m);
      }
      for (let i = 0; i < 5; i++) {
        const s = new Spark(300 + i * 46 + rng() * 20, 300 + rng() * 90);
        this.sparks.push(s);
      }
      for (let i = 0; i < 4; i++) {
        this.beams.push({ x: this.player.x - 40 + i * 26, y: this.player.y - 70 - i * 46, vy: -640, length: 26, width: 5, alive: true });
      }
      this.bannerText = '';
      this.bannerTimer = 0;
      this.particles.burst(560, 210, '#8f7fd0', 14, 200, 0.7);
      return;
    }

    if (name === 'gameover') {
      this.startGame();
      this.score = 1870;
      this.wave = 4;
      this.kills = 63;
      this.bestCombo = 14;
      this.lives = 0;
      this._gameOver();
      return;
    }

    this.state = 'title';
  }
}
