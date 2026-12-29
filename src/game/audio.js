// Procedural Web Audio API sound effects and light upbeat rhythm loop

class RunnerAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicEnabled = true;
    this.master = null;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.bgmRunning = false;
    this.bgmTempoMs = 175;
  }

  setMuted(value) {
    this.muted = Boolean(value);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.03);
    }
    if (this.muted) {
      this.stopMusic();
    }
  }

  setMusicEnabled(value) {
    this.musicEnabled = Boolean(value);
    if (!this.musicEnabled) {
      this.stopMusic();
    }
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.42;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _tone({ type = 'sine', freq = 440, freqEnd = null, duration = 0.14, gain = 0.25, delay = 0 }) {
    if (this.muted || !this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), t0 + duration);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  _noise(duration = 0.12, gain = 0.14, cutoff = 1200) {
    if (this.muted || !this.ctx || !this.master) return;
    const sampleRate = this.ctx.sampleRate;
    const frameCount = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frameCount);
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff;
    filter.Q.value = 0.9;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
    source.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    source.start();
  }

  playLane() {
    this._tone({ type: 'triangle', freq: 310, freqEnd: 460, duration: 0.07, gain: 0.16 });
  }

  playJump() {
    this._tone({ type: 'sine', freq: 270, freqEnd: 620, duration: 0.16, gain: 0.24 });
    this._tone({ type: 'triangle', freq: 420, freqEnd: 760, duration: 0.11, gain: 0.12, delay: 0.02 });
  }

  playSlide() {
    this._noise(0.18, 0.18, 860);
    this._tone({ type: 'triangle', freq: 280, freqEnd: 130, duration: 0.14, gain: 0.12 });
  }

  playCoin(combo = 1) {
    const pitch = Math.min(1.45, 1 + (combo - 1) * 0.04);
    this._tone({ type: 'sine', freq: 880 * pitch, duration: 0.08, gain: 0.2 });
    this._tone({ type: 'sine', freq: 1318 * pitch, duration: 0.14, gain: 0.2, delay: 0.055 });
  }

  playHeart() {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, idx) => {
      this._tone({ type: 'sine', freq: n, duration: 0.2, gain: 0.18, delay: idx * 0.05 });
    });
  }

  playFood() {
    this._tone({ type: 'triangle', freq: 523.25, freqEnd: 659.25, duration: 0.1, gain: 0.2 });
    this._tone({ type: 'sine', freq: 783.99, freqEnd: 987.77, duration: 0.14, gain: 0.18, delay: 0.08 });
  }

  playMystery() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this._tone({ type: 'triangle', freq: n, duration: 0.18, gain: 0.2, delay: idx * 0.045 });
    });
  }

  playSecret() {
    const notes = [587.33, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((n, idx) => {
      this._tone({ type: 'sine', freq: n, duration: 0.24, gain: 0.22, delay: idx * 0.055 });
    });
  }

  playSpecialSurprise() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    chord.forEach((n, idx) => {
      this._tone({ type: 'triangle', freq: n, duration: 0.35, gain: 0.22, delay: idx * 0.06 });
    });
  }

  playSelectCat() {
    this._tone({ type: 'sine', freq: 523.25, freqEnd: 783.99, duration: 0.11, gain: 0.18 });
  }

  playUnlock() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._tone({ type: 'sine', freq: n, duration: 0.22, gain: 0.22, delay: idx * 0.06 });
    });
  }

  playLoveBurst() {
    this._tone({ type: 'sine', freq: 659.25, duration: 0.16, gain: 0.18 });
    this._tone({ type: 'sine', freq: 880, duration: 0.2, gain: 0.18, delay: 0.06 });
    this._tone({ type: 'sine', freq: 1046.5, duration: 0.28, gain: 0.16, delay: 0.12 });
  }

  playMilestone() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._tone({ type: 'triangle', freq: n, duration: 0.22, gain: 0.2, delay: idx * 0.07 });
    });
  }

  playStumble() {
    this._noise(0.16, 0.22, 420);
    this._tone({ type: 'sawtooth', freq: 185, freqEnd: 82, duration: 0.2, gain: 0.22 });
    this._tone({ type: 'square', freq: 120, freqEnd: 65, duration: 0.14, gain: 0.12, delay: 0.04 });
  }

  playCaught() {
    this.stopMusic();
    this._noise(0.24, 0.26, 360);
    this._tone({ type: 'sawtooth', freq: 330, freqEnd: 170, duration: 0.22, gain: 0.22 });
    this._tone({ type: 'sawtooth', freq: 245, freqEnd: 110, duration: 0.26, gain: 0.22, delay: 0.16 });
    this._tone({ type: 'triangle', freq: 165, freqEnd: 68, duration: 0.42, gain: 0.26, delay: 0.34 });
  }

  playStep() {
    this._noise(0.032, 0.045, 900);
  }

  setMusicSpeed(ratio) {
    this.bgmTempoMs = Math.max(122, Math.round(182 - (ratio - 1) * 44));
  }

  startMusic() {
    if (this.muted || !this.musicEnabled || this.bgmRunning) return;
    this.unlock();
    this.bgmRunning = true;
    const bassLine = [130.81, 0, 130.81, 164.81, 146.83, 0, 146.83, 196, 174.61, 0, 174.61, 196, 164.81, 0, 196, 146.83];
    const leadLine = [523.25, 0, 659.25, 0, 587.33, 523.25, 0, 392, 523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 0];

    const tick = () => {
      if (!this.bgmRunning || this.muted || !this.musicEnabled || !this.ctx) return;
      const i = this.bgmStep % bassLine.length;
      const bass = bassLine[i];
      const lead = leadLine[i];
      if (bass > 0) {
        this._tone({ type: 'triangle', freq: bass, duration: 0.12, gain: 0.09 });
      }
      if (lead > 0) {
        this._tone({ type: 'sine', freq: lead, duration: 0.09, gain: 0.048 });
      }
      if (i % 4 === 0) {
        this._tone({ type: 'sine', freq: 118, freqEnd: 46, duration: 0.09, gain: 0.11 });
      }
      if (i % 2 === 1) {
        this._noise(0.028, 0.022, 4200);
      }
      this.bgmStep += 1;
      this.bgmTimer = window.setTimeout(tick, this.bgmTempoMs);
    };

    tick();
  }

  stopMusic() {
    this.bgmRunning = false;
    if (this.bgmTimer !== null) {
      window.clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  dispose() {
    this.stopMusic();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.master = null;
    }
  }
}

export const runnerAudio = new RunnerAudio();
