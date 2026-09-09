/**
 * Procedural Web Audio API Engine for Office Duck Race.
 * 100% synthesized in real-time with zero external audio assets.
 */

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isMuted = false;
    this.volume = 0.7;

    // Procedural wind/water rush nodes
    this.ambienceSource = null;
    this.ambienceFilter = null;
    this.ambienceGain = null;
    this.isAmbienceActive = false;

    // Rate-limiter for synthesized quacks and SFX
    this.lastQuackTimestamp = 0;
    this.lastBoostTimestamp = 0;
    this.lastWhirlpoolTimestamp = 0;

    // Procedural Climax Heartbeat Synth
    this.heartbeatTimer = null;
    this.isHeartbeatActive = false;
    this.heartbeatTension = 0;
  }

  /**
   * Initializes or resumes AudioContext synchronously on user gesture.
   */
  init() {
    try {
      if (!this.ctx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return false;

        this.ctx = new AudioContextClass();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }

      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch((err) => {
          console.warn('AudioContext resume rejected:', err);
        });
      }
      return true;
    } catch (e) {
      console.warn('AudioContext init failed:', e);
      return false;
    }
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (!this.masterGain || !this.ctx) return;
    const target = this.isMuted ? 0 : this.volume;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      const target = this.isMuted ? 0 : this.volume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.03);
    }
    return this.isMuted;
  }

  /**
   * Procedural pink/white noise buffer generator.
   */
  _createNoiseBuffer() {
    if (!this.ctx) return null;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(2, bufferSize, this.ctx.sampleRate);

    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        data[i] = (b0 + b1 + b2 + white * 0.1) * 0.4;
      }
    }
    return buffer;
  }

  /**
   * Starts ambient water current & rushing wind noise.
   */
  startAmbience() {
    if (!this.ctx || this.isAmbienceActive) return;
    try {
      const buffer = this._createNoiseBuffer();
      if (!buffer) return;

      this.ambienceSource = this.ctx.createBufferSource();
      this.ambienceSource.buffer = buffer;
      this.ambienceSource.loop = true;

      this.ambienceFilter = this.ctx.createBiquadFilter();
      this.ambienceFilter.type = 'bandpass';
      this.ambienceFilter.frequency.setValueAtTime(320, this.ctx.currentTime);
      this.ambienceFilter.Q.setValueAtTime(2.0, this.ctx.currentTime);

      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.setValueAtTime(0.01, this.ctx.currentTime);
      this.ambienceGain.gain.linearRampToValueAtTime(0.12, this.ctx.currentTime + 0.6);

      this.ambienceSource.connect(this.ambienceFilter);
      this.ambienceFilter.connect(this.ambienceGain);
      this.ambienceGain.connect(this.masterGain);

      this.ambienceSource.start();
      this.isAmbienceActive = true;
    } catch (e) {
      console.warn('Audio ambience start failed:', e);
    }
  }

  /**
   * Modulates wind/water intensity based on race progress [0..1].
   */
  updateAmbience(progress, speedMult = 1.0) {
    if (!this.ctx || !this.isAmbienceActive || !this.ambienceFilter || !this.ambienceGain) return;
    const clampedProgress = Math.max(0, Math.min(1, progress));
    const targetFreq = 300 + (clampedProgress * 1200) * speedMult;
    const targetGain = 0.08 + (clampedProgress * 0.22);

    this.ambienceFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.1);
    this.ambienceGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.1);
  }

  /**
   * Smoothly stops ambient rushing noise.
   */
  stopAmbience() {
    if (!this.ctx || !this.isAmbienceActive || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    this.ambienceGain.gain.setValueAtTime(this.ambienceGain.gain.value, now);
    this.ambienceGain.gain.linearRampToValueAtTime(0.0001, now + 0.5);

    setTimeout(() => {
      if (this.ambienceSource) {
        try { this.ambienceSource.stop(); } catch (_) {}
        this.ambienceSource.disconnect();
        this.ambienceSource = null;
      }
      if (this.ambienceFilter) {
        this.ambienceFilter.disconnect();
        this.ambienceFilter = null;
      }
      if (this.ambienceGain) {
        this.ambienceGain.disconnect();
        this.ambienceGain = null;
      }
      this.isAmbienceActive = false;
    }, 550);
  }

  /**
   * Starts accelerating heartbeat loop for late-race climax tension.
   */
  startHeartbeat() {
    if (this.isHeartbeatActive) return;
    this.isHeartbeatActive = true;
    this._playHeartbeatPulse();
    this._scheduleNextHeartbeat();
  }

  /**
   * Dynamically updates heartbeat tension factor [0..1] to accelerate BPM.
   */
  updateHeartbeat(tension = 0) {
    this.heartbeatTension = Math.max(0, Math.min(1, tension));
    if (!this.isHeartbeatActive) {
      this.startHeartbeat();
    }
  }

  /**
   * Internal scheduler that recalculates interval dynamically based on tension.
   */
  _scheduleNextHeartbeat() {
    if (!this.isHeartbeatActive) return;
    if (this.heartbeatTimer) {
      clearTimeout(this.heartbeatTimer);
    }
    // Map tension (0..1) to BPM (90..175)
    const bpm = 90 + this.heartbeatTension * 85;
    const intervalMs = Math.max(300, (60 / bpm) * 1000);

    this.heartbeatTimer = setTimeout(() => {
      if (!this.isHeartbeatActive) return;
      this._playHeartbeatPulse();
      this._scheduleNextHeartbeat();
    }, intervalMs);
  }

  /**
   * Synthesizes a deep sub-bass "lub-dub" double pulse.
   */
  _playHeartbeatPulse() {
    if (!this.ctx || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;
      // Pulse 1: "lub" (deeper, lower pitch)
      this._synthesizeThump(t, 56, 38, 0.12, 0.42);

      // Pulse 2: "dub" ~140ms later (slightly higher pitch, sharper punch)
      this._synthesizeThump(t + 0.14, 72, 46, 0.10, 0.48);
    } catch (_) {}
  }

  _synthesizeThump(time, startFreq, endFreq, duration, peakGain) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), time + duration);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(140, time);
    filter.Q.setValueAtTime(2.0, time);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  /**
   * Smoothly stops climax heartbeat loop.
   */
  stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearTimeout(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    this.isHeartbeatActive = false;
    this.heartbeatTension = 0;
  }

  /**
   * Synthesizes an authentic FM duck quack.
   */
  playQuack(pitchMultiplier = 1.0) {
    if (!this.ctx || this.isMuted) return;
    const now = performance.now();
    if (now - this.lastQuackTimestamp < 250) return; // Prevent audio clipping
    this.lastQuackTimestamp = now;

    try {
      const t = this.ctx.currentTime;
      const baseFreq = (380 + Math.random() * 50) * pitchMultiplier;

      // Carrier
      const carrier = this.ctx.createOscillator();
      carrier.type = 'sawtooth';
      carrier.frequency.setValueAtTime(baseFreq, t);
      carrier.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, t + 0.22);

      // Modulator (FM)
      const modulator = this.ctx.createOscillator();
      modulator.type = 'triangle';
      modulator.frequency.setValueAtTime(baseFreq * 0.45, t);

      const modGain = this.ctx.createGain();
      modGain.gain.setValueAtTime(baseFreq * 1.3, t);
      modGain.gain.exponentialRampToValueAtTime(10, t + 0.22);

      modulator.connect(carrier.frequency);

      // Duck bill formant filter
      const formant = this.ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(1250, t);
      formant.Q.setValueAtTime(3.8, t);

      // Volume envelope
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.26, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);

      carrier.connect(formant);
      formant.connect(gain);
      gain.connect(this.masterGain);

      carrier.start(t);
      modulator.start(t);
      carrier.stop(t + 0.26);
      modulator.stop(t + 0.26);
    } catch (_) {}
  }

  /**
   * Countdown beeps for 3, 2, 1.
   */
  playCountdownBeep(num) {
    if (!this.ctx || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(num === 1 ? 880 : 587.33, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + 0.26);
    } catch (_) {}
  }

  /**
   * Starting whistle on "GO!".
   */
  playStartWhistle() {
    if (!this.ctx || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;

      [2250, 2450].forEach((freq) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';

        osc.frequency.setValueAtTime(freq * 0.8, t);
        osc.frequency.exponentialRampToValueAtTime(freq, t + 0.05);

        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        lfo.frequency.setValueAtTime(26, t);
        lfoGain.gain.setValueAtTime(12, t);
        lfo.connect(osc.frequency);
        lfo.start(t);
        lfo.stop(t + 0.6);

        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.2, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(t);
        osc.stop(t + 0.62);
      });
    } catch (_) {}
  }

  /**
   * Triumphant victory fanfare arpeggios, sustained chord, and cheer burst.
   */
  playVictoryFanfare() {
    if (!this.ctx || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;

      const notes = [
        { f: 523.25, time: 0.00, dur: 0.15 }, // C5
        { f: 659.25, time: 0.12, dur: 0.15 }, // E5
        { f: 783.99, time: 0.24, dur: 0.15 }, // G5
        { f: 1046.5, time: 0.36, dur: 0.85 }, // C6
      ];

      notes.forEach(({ f, time, dur }) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, t + time);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2600, t + time);

        gain.gain.setValueAtTime(0.001, t + time);
        gain.gain.linearRampToValueAtTime(0.18, t + time + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + time + dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        osc.start(t + time);
        osc.stop(t + time + dur);
      });

      // Sustained brass chord: C4, G4, C5, E5
      [261.63, 392.00, 523.25, 659.25].forEach((freq) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t + 0.5);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2200, t + 0.5);

        gain.gain.setValueAtTime(0.001, t + 0.5);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.55);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        osc.start(t + 0.5);
        osc.stop(t + 1.82);
      });
    } catch (_) {}
  }

  /**
   * CTR-Style high-pitch synth boost swoosh.
   */
  playBoostSwoosh() {
    if (!this.ctx || this.isMuted) return;
    const now = performance.now();
    if (now - this.lastBoostTimestamp < 120) return;
    this.lastBoostTimestamp = now;

    try {
      const t = this.ctx.currentTime;

      // Primary ascending whoosh tone
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.exponentialRampToValueAtTime(1550, t + 0.32);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(450, t);
      filter.frequency.exponentialRampToValueAtTime(2200, t + 0.32);
      filter.Q.setValueAtTime(3.5, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.24, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + 0.44);

      // Secondary crystal harmonic chime
      const chime = this.ctx.createOscillator();
      const chimeGain = this.ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(880, t + 0.02);
      chime.frequency.exponentialRampToValueAtTime(1760, t + 0.28);

      chimeGain.gain.setValueAtTime(0.001, t + 0.02);
      chimeGain.gain.linearRampToValueAtTime(0.12, t + 0.06);
      chimeGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);

      chime.connect(chimeGain);
      chimeGain.connect(this.masterGain);

      chime.start(t + 0.02);
      chime.stop(t + 0.36);
    } catch (_) {}
  }

  /**
   * Deep water splash and spray burst for whale re-entry.
   */
  playWaterSplash() {
    if (!this.ctx || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;

      // 1. Deep impact sub-bass thump
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(95, t);
      sub.frequency.exponentialRampToValueAtTime(32, t + 0.55);

      subGain.gain.setValueAtTime(0.001, t);
      subGain.gain.linearRampToValueAtTime(0.35, t + 0.03);
      subGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);

      sub.connect(subGain);
      subGain.connect(this.masterGain);
      sub.start(t);
      sub.stop(t + 0.66);

      // 2. High-volume pink/white water spray foam burst
      const buffer = this._createNoiseBuffer();
      if (buffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1600, t);
        filter.frequency.exponentialRampToValueAtTime(380, t + 0.7);

        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.001, t);
        noiseGain.gain.linearRampToValueAtTime(0.28, t + 0.05);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);

        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.masterGain);

        noise.start(t);
        noise.stop(t + 0.78);
      }
    } catch (_) {}
  }

  /**
   * Playful bubbly liquid whirl when spinning in a whirlpool.
   */
  playWhirlpoolSpin() {
    if (!this.ctx || this.isMuted) return;
    const now = performance.now();
    if (now - this.lastWhirlpoolTimestamp < 180) return;
    this.lastWhirlpoolTimestamp = now;

    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(720, t);
      osc.frequency.exponentialRampToValueAtTime(340, t + 0.45);

      // Fast liquid vibrato
      lfo.frequency.setValueAtTime(16, t);
      lfoGain.gain.setValueAtTime(45, t);
      lfo.connect(osc.frequency);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);

      osc.connect(gain);
      gain.connect(this.masterGain);

      lfo.start(t);
      osc.start(t);
      lfo.stop(t + 0.5);
      osc.stop(t + 0.5);
    } catch (_) {}
  }

  /**
   * Sparkling mystery box collect / shatter chime.
   */
  playMysteryBoxChime() {
    if (!this.ctx || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;
      const notes = [659.25, 783.99, 987.77, 1318.51]; // E5, G5, B5, E6
      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t + i * 0.045);

        gain.gain.setValueAtTime(0.001, t + i * 0.045);
        gain.gain.linearRampToValueAtTime(0.18, t + i * 0.045 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.045 + 0.18);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(t + i * 0.045);
        osc.stop(t + i * 0.045 + 0.2);
      });
    } catch (_) {}
  }
}

export const audioEngine = new AudioEngine();
