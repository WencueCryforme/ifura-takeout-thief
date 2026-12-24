/* 轻量音频引擎: 用 Web Audio 合成音效与低音量氛围垫底,不加载外部音频资源 */
import { DESIGN } from '../config/design.js';

const CHORDS = [
  { root: 55.0, notes: [220.0, 261.63, 329.63, 392.0], melody: [440.0, 523.25, 659.25, 783.99] },
  { root: 43.65, notes: [174.61, 220.0, 261.63, 329.63], melody: [349.23, 440.0, 523.25, 659.25] },
  { root: 65.41, notes: [196.0, 261.63, 329.63, 392.0], melody: [392.0, 523.25, 659.25, 783.99] },
  { root: 49.0, notes: [196.0, 246.94, 293.66, 392.0], melody: [392.0, 493.88, 587.33, 783.99] }
];

export class AudioEngine {
  constructor(enabled = DESIGN.SOUND_DEFAULT) {
    this.enabled = Boolean(enabled);
    this.ctx = null;
    this.master = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.noiseBuffer = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicRequested = false;
  }

  ensure() {
    if (!this.enabled) return null;
    if (this.ctx) return this.ctx;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    try {
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = DESIGN.MASTER_VOLUME;
      this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.5;
      this.musicBus.connect(this.master);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.92;
      this.sfxBus.connect(this.master);
      const length = Math.floor(this.ctx.sampleRate * 0.6);
      this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const channel = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        channel[i] = Math.random() * 2 - 1;
      }
    } catch {
      this.ctx = null;
      return null;
    }
    return this.ctx;
  }

  async unlock() {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') await ctx.resume();
    } catch {
      return;
    }
    this.startMusic();
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(
        this.enabled ? DESIGN.MASTER_VOLUME : 0,
        this.ctx.currentTime,
        0.04
      );
    }
    if (this.enabled) {
      this.unlock();
    } else {
      this.stopMusic();
    }
  }

  startMusic() {
    if (!this.enabled || !this.ctx) return;
    this.musicRequested = true;
    if (this.musicTimer) return;
    this.musicStep = 0;
    this.musicTimer = window.setInterval(() => this.musicTick(), 600);
    this.musicTick();
  }

  stopMusic() {
    this.musicRequested = false;
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  musicTick() {
    const ctx = this.ctx;
    if (!ctx || !this.enabled || ctx.state !== 'running') return;
    const step = this.musicStep;
    this.musicStep += 1;
    const bar = Math.floor(step / 8) % CHORDS.length;
    const now = ctx.currentTime + 0.05;
    if (step % 8 === 0) this.padChord(bar, now);
    if (step % 4 === 0) this.bassNote(bar, step % 8 === 4, now);
    if (step % 2 === 0) this.softHat(now);
    if (step % 2 === 0 && Math.random() < 0.38) this.pluckNote(bar, now + 0.08);
  }

  padChord(bar, time) {
    const ctx = this.ctx;
    for (const frequency of CHORDS[bar].notes) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = frequency;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 780;
      filter.Q.value = 0.4;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.024, time + 1.1);
      gain.gain.linearRampToValueAtTime(0.0001, time + 4.7);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicBus);
      osc.start(time);
      osc.stop(time + 4.9);
    }
  }

  bassNote(bar, alternate, time) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = CHORDS[bar].root * (alternate ? 1.5 : 1);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.055, time + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 2.1);
    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 2.2);
  }

  softHat(time) {
    if (!this.noiseBuffer) return;
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.013, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    source.start(time);
    source.stop(time + 0.08);
  }

  pluckNote(bar, time) {
    const ctx = this.ctx;
    const notes = CHORDS[bar].melody;
    const frequency = notes[Math.floor(Math.random() * notes.length)];
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = frequency;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.018, time + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.9);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 1.0);
  }

  tone(frequency, options = {}) {
    if (!this.enabled || !this.ctx) return;
    const {
      start = 0,
      duration = 0.14,
      type = 'sine',
      gain = 0.07,
      slideTo = null,
      attack = 0.008,
      filter = null,
      bus = 'sfx'
    } = options;
    const ctx = this.ctx;
    const begin = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, begin);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), begin + duration);
    }
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.0001, begin);
    gainNode.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), begin + attack);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, begin + duration);
    let tail = osc;
    if (filter) {
      const biquad = ctx.createBiquadFilter();
      biquad.type = filter.type || 'lowpass';
      biquad.frequency.value = filter.frequency || 1200;
      osc.connect(biquad);
      tail = biquad;
    }
    tail.connect(gainNode);
    gainNode.connect(bus === 'music' ? this.musicBus : this.sfxBus);
    osc.start(begin);
    osc.stop(begin + duration + 0.03);
  }

  noise(options = {}) {
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const {
      start = 0,
      duration = 0.08,
      gain = 0.04,
      filterType = 'highpass',
      frequency = 2400,
      q = 0.7
    } = options;
    const ctx = this.ctx;
    const begin = ctx.currentTime + start;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(gain, begin);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, begin + duration);
    source.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.sfxBus);
    source.start(begin);
    source.stop(begin + duration + 0.04);
  }

  play(name) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx || ctx.state !== 'running') return;
    try {
      switch (name) {
        case 'click':
          this.tone(620, { duration: 0.05, type: 'sine', gain: 0.045 });
          break;
        case 'select':
          this.tone(587.33, { duration: 0.07, type: 'triangle', gain: 0.055 });
          this.tone(880, { start: 0.055, duration: 0.1, type: 'triangle', gain: 0.05 });
          break;
        case 'start':
          this.tone(329.63, { duration: 0.1, type: 'triangle', gain: 0.06 });
          this.tone(440, { start: 0.08, duration: 0.1, type: 'triangle', gain: 0.06 });
          this.tone(659.25, { start: 0.16, duration: 0.18, type: 'triangle', gain: 0.065 });
          break;
        case 'hit':
          this.tone(523.25, { duration: 0.09, type: 'triangle', gain: 0.085 });
          this.tone(783.99, { start: 0.055, duration: 0.15, type: 'triangle', gain: 0.08 });
          this.noise({ duration: 0.035, gain: 0.022, frequency: 5200 });
          break;
        case 'crit': {
          const notes = [880, 1108.73, 1318.51, 1760];
          notes.forEach((frequency, index) => {
            this.tone(frequency, {
              start: index * 0.055,
              duration: index === notes.length - 1 ? 0.3 : 0.14,
              type: 'triangle',
              gain: 0.085
            });
          });
          this.tone(440, { duration: 0.2, type: 'sine', gain: 0.055 });
          this.noise({ duration: 0.16, gain: 0.03, frequency: 6500 });
          break;
        }
        case 'miss':
          this.tone(170, { duration: 0.24, type: 'sawtooth', gain: 0.045, slideTo: 68, filter: { type: 'lowpass', frequency: 620 } });
          this.noise({ duration: 0.15, gain: 0.035, filterType: 'lowpass', frequency: 360 });
          break;
        case 'caught':
          [392, 329.63, 261.63, 196].forEach((frequency, index) => {
            this.tone(frequency, { start: index * 0.11, duration: 0.16, type: 'square', gain: 0.032, filter: { type: 'lowpass', frequency: 950 } });
          });
          this.noise({ duration: 0.2, gain: 0.04, filterType: 'lowpass', frequency: 500 });
          break;
        case 'buy':
          [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
            this.tone(frequency, { start: index * 0.055, duration: 0.16, type: 'triangle', gain: 0.07 });
          });
          this.noise({ duration: 0.08, gain: 0.02, frequency: 7000 });
          break;
        case 'deny':
          this.tone(196, { duration: 0.11, type: 'square', gain: 0.03, filter: { type: 'lowpass', frequency: 700 } });
          this.tone(155.56, { start: 0.09, duration: 0.13, type: 'square', gain: 0.03, filter: { type: 'lowpass', frequency: 700 } });
          break;
        case 'unlock':
          [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((frequency, index) => {
            this.tone(frequency, { start: index * 0.075, duration: 0.24, type: 'triangle', gain: 0.07 });
          });
          this.noise({ duration: 0.24, gain: 0.025, frequency: 6500 });
          break;
        case 'summary':
          [392, 523.25, 659.25].forEach((frequency, index) => {
            this.tone(frequency, { start: index * 0.11, duration: 0.24, type: 'sine', gain: 0.065 });
          });
          break;
        case 'toggle':
          this.tone(520, { duration: 0.055, type: 'sine', gain: 0.05 });
          this.tone(760, { start: 0.045, duration: 0.06, type: 'sine', gain: 0.045 });
          break;
        case 'warn':
          this.tone(740, { duration: 0.09, type: 'square', gain: 0.035, filter: { type: 'lowpass', frequency: 1400 } });
          this.tone(880, { start: 0.11, duration: 0.11, type: 'square', gain: 0.038, filter: { type: 'lowpass', frequency: 1500 } });
          break;
        case 'event':
          this.tone(659.25, { duration: 0.12, type: 'triangle', gain: 0.06 });
          this.tone(880, { start: 0.12, duration: 0.16, type: 'triangle', gain: 0.06 });
          break;
        default:
          break;
      }
    } catch {
      /* 音频上下文偶发异常时保持静默,不影响游戏流程 */
    }
  }
}
