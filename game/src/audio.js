// LANTERNFALL — every sound is synthesized live with WebAudio.
// No audio files, no network: oscillators and filtered noise, shaped
// by tiny envelopes. The music is a slow original arpeggio loop.
export class AudioSys {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    // A calm original loop in A minor: A2 C3 E3 A3 E3 C3, one note per beat.
    this.musicNotes = [110.0, 130.81, 164.81, 220.0, 164.81, 130.81];
    this.musicStepSeconds = 0.42;
  }

  // Browsers only allow audio after a user gesture; call from input handlers.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.12;
    this.musicGain.connect(this.master);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  _tone(freq, dur, type, vol, slideTo, delay) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  _noise(dur, vol, filterFreq, delay) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  shoot() {
    this._tone(880, 0.09, 'sine', 0.16, 1420);
  }

  explode() {
    this._noise(0.22, 0.5, 900);
    this._tone(180, 0.18, 'triangle', 0.3, 60);
  }

  pickup(step) {
    // Rising arpeggio: the higher the combo step, the higher the note.
    const base = 523.25 * Math.pow(2, Math.min(step, 8) / 12);
    this._tone(base, 0.12, 'sine', 0.22);
    this._tone(base * 1.5, 0.14, 'sine', 0.16, null, 0.05);
  }

  hurt() {
    this._tone(140, 0.5, 'sawtooth', 0.4, 45);
    this._noise(0.3, 0.35, 500);
  }

  horn() {
    // Wave-start fanfare: two open fifths.
    this._tone(220, 0.35, 'triangle', 0.28);
    this._tone(330, 0.35, 'triangle', 0.22, null, 0.02);
    this._tone(440, 0.5, 'triangle', 0.24, null, 0.18);
  }

  burst() {
    this._noise(0.5, 0.45, 2400);
    this._tone(660, 0.4, 'sine', 0.25, 1320);
  }

  gameOver() {
    // A slow descending line: A3 F3 D3 A2.
    const notes = [220.0, 174.61, 146.83, 110.0];
    notes.forEach((f, i) => this._tone(f, 0.42, 'triangle', 0.26, null, i * 0.3));
  }

  startMusic() {
    this.ensure();
    if (!this.ctx || this.musicTimer) return;
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.ctx) return;
      const freq = this.musicNotes[this.musicStep % this.musicNotes.length];
      this.musicStep += 1;
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(0.5, t0 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + this.musicStepSeconds * 1.4);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(t0);
      osc.stop(t0 + this.musicStepSeconds * 1.5);
    }, this.musicStepSeconds * 1000);
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
