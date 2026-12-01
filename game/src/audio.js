// Ember Chain — synthesised sound effects.
// One file, one job: every sound is a Web Audio oscillator or noise burst.
// No audio files, no network; the context starts on the first user gesture.

export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this._noiseBuffer = null;
  }

  unlock() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
    }
    if (this.context.state === 'suspended') void this.context.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone({ frequency, endFrequency, duration, type, volume, delay = 0 }) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime + delay;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (endFrequency !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(this.context.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise({ duration, volume, lowpass, delay = 0 }) {
    if (!this.context || this.muted) return;
    if (!this._noiseBuffer) {
      const length = Math.floor(this.context.sampleRate * 0.5);
      this._noiseBuffer = this.context.createBuffer(1, length, this.context.sampleRate);
      const data = this._noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    }
    const now = this.context.currentTime + delay;
    const source = this.context.createBufferSource();
    source.buffer = this._noiseBuffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter).connect(gain).connect(this.context.destination);
    source.start(now);
    source.stop(now + duration + 0.02);
  }

  shoot() {
    this._tone({ frequency: 880, endFrequency: 440, duration: 0.07, type: 'square', volume: 0.05 });
  }

  pop() {
    this._noise({ duration: 0.16, volume: 0.22, lowpass: 2400 });
    this._tone({ frequency: 320, endFrequency: 90, duration: 0.14, type: 'triangle', volume: 0.16 });
  }

  chainStep(step) {
    const base = 520 + step * 70;
    this._tone({ frequency: base, endFrequency: base * 1.4, duration: 0.09, type: 'sine', volume: 0.14 });
  }

  graze() {
    this._tone({ frequency: 1560, duration: 0.05, type: 'sine', volume: 0.07 });
  }

  playerHit() {
    this._noise({ duration: 0.4, volume: 0.3, lowpass: 900 });
    this._tone({ frequency: 220, endFrequency: 40, duration: 0.4, type: 'sawtooth', volume: 0.2 });
  }

  waveClear() {
    [523, 659, 784, 1047].forEach((frequency, i) => {
      this._tone({ frequency, duration: 0.16, type: 'triangle', volume: 0.12, delay: i * 0.07 });
    });
  }

  gameOver() {
    [392, 330, 262, 196].forEach((frequency, i) => {
      this._tone({ frequency, duration: 0.24, type: 'triangle', volume: 0.12, delay: i * 0.12 });
    });
  }
}
