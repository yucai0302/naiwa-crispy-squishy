/**
 * Crispy Squishy ASMR Web Audio Synthesizer + 奶娃hub Voice Engine
 */
class NaiwaAudioEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.sfxEnabled = true;
    this.voiceEnabled = true;
    this.lastVoiceAt = 0;

    // Official voice clips downloaded from 奶娃hub (lin-alg/NaiLoong)
    this.voices = [
      { text: "嘟噗。", src: "assets/audio/dupu.mp3" },
      { text: "嘎脚塞！", src: "assets/audio/gajiaosai.mp3" },
      { text: "嘎嘎滴啦水~", src: "assets/audio/gagadilashui.mp3" },
      { text: "Hola~ 嘎巴跌！", src: "assets/audio/hola_ganbadie.mp3" },
      { text: "安迪~", src: "assets/audio/andi.mp3" },
      { text: "咳哈哈哈哈~", src: "assets/audio/nailong_laugh.mp3" }
    ];
    this.audioPool = new Map();
    this.laughSrc = "assets/audio/nailong_laugh.mp3";
    this.laughText = "咳哈哈哈哈~";
    this.laughBuffer = null;
    this.laughLoading = null;
    this.laughSourceNode = null;
    this.preloadLaughElement();
  }

  preloadLaughElement() {
    const el = new Audio(this.laughSrc);
    el.preload = "auto";
    el.load();
    this.audioPool.set(this.laughSrc, el);
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 1.0);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (!this.laughBuffer && !this.laughLoading) {
      this.loadLaughBuffer();
    }
    return this.ctx;
  }

  loadLaughBuffer() {
    if (!this.ctx || typeof fetch !== "function") return;
    this.laughLoading = fetch(this.laughSrc)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => (buf && this.ctx ? this.ctx.decodeAudioData(buf) : null))
      .then((decoded) => {
        if (decoded) this.laughBuffer = decoded;
      })
      .catch(() => {})
      .finally(() => {
        this.laughLoading = null;
      });
  }

  stopOtherVoices() {
    this.audioPool.forEach((el, src) => {
      if (src !== this.laughSrc && !el.paused) {
        el.pause();
        el.currentTime = 0;
      }
    });
  }

  createNoiseBuffer(ctx, durationSec) {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      // Slightly spiky noise makes crispy cracks pop realistically
      const white = Math.random() * 2 - 1;
      const spike = Math.random() < 0.03 ? (Math.random() * 2 - 1) * 1.9 : 1;
      data[i] = Math.max(-1, Math.min(1, white * spike));
    }
    return buffer;
  }

  getFlavorProfile(flavor) {
    switch (flavor) {
      case "mint":
        return { baseFreq: 4200, q: 2.2, crunchGain: 0.72, pitchMul: 1.2 };
      case "berry":
        return { baseFreq: 3400, q: 1.8, crunchGain: 0.65, pitchMul: 1.08 };
      case "choco":
        return { baseFreq: 2100, q: 1.3, crunchGain: 0.8, pitchMul: 0.86 };
      case "caramel":
      default:
        return { baseFreq: 2950, q: 1.65, crunchGain: 0.76, pitchMul: 1.0 };
    }
  }

  /**
   * Play a crisp shell crackle + soft squishy thump on press.
   * @param {object} opts { intensity: 0..1, shellRatio: 0..1, flavor: string }
   */
  playPress({ intensity = 0.8, shellRatio = 1, flavor = "caramel" } = {}) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const prof = this.getFlavorProfile(flavor);

    // 1. Soft squishy core compression thump (always present)
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = "sine";
    const startHz = 190 + intensity * 70;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.095);

    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(0.22 * (0.6 + intensity * 0.4), now + 0.01);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);

    // 2. Crispy shell crackle cluster (stronger when shell is intact!)
    if (shellRatio > 0.02) {
      const burstCount = 3 + Math.floor(Math.random() * 4);
      const gainScale = prof.crunchGain * (0.45 + 0.55 * shellRatio) * (0.65 + 0.35 * intensity);

      for (let i = 0; i < burstCount; i++) {
        const delay = i === 0 ? 0 : 0.008 + Math.random() * 0.055;
        this.triggerMicroCrack(
          ctx,
          now + delay,
          prof.baseFreq * (0.72 + Math.random() * 0.78),
          prof.q,
          gainScale * (0.55 + Math.random() * 0.55),
          0.014 + Math.random() * 0.022
        );
      }

      // Sharp sugar/wax snap transient
      const snapOsc = ctx.createOscillator();
      const snapGain = ctx.createGain();
      snapOsc.type = "triangle";
      snapOsc.frequency.setValueAtTime(1450 * prof.pitchMul + Math.random() * 500, now);
      snapOsc.frequency.exponentialRampToValueAtTime(280, now + 0.024);

      snapGain.gain.setValueAtTime(0.18 * gainScale, now);
      snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

      snapOsc.connect(snapGain);
      snapGain.connect(ctx.destination);
      snapOsc.start(now);
      snapOsc.stop(now + 0.032);
    } else {
      // Bare squishy wet/rubbery pop when shell is gone
      const popOsc = ctx.createOscillator();
      const popGain = ctx.createGain();
      popOsc.type = "triangle";
      popOsc.frequency.setValueAtTime(320, now);
      popOsc.frequency.exponentialRampToValueAtTime(520, now + 0.045);
      popGain.gain.setValueAtTime(0.14, now);
      popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      popOsc.connect(popGain);
      popGain.connect(ctx.destination);
      popOsc.start(now);
      popOsc.stop(now + 0.065);
    }
  }

  /**
   * Subtle continuous ASMR micro-crackles while kneading/dragging.
   */
  playKneadTick(shellRatio = 0.5, flavor = "caramel") {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const prof = this.getFlavorProfile(flavor);

    if (shellRatio > 0.02) {
      this.triggerMicroCrack(
        ctx,
        now,
        prof.baseFreq * (0.85 + Math.random() * 0.7),
        prof.q * 1.2,
        0.34 * (0.4 + 0.6 * shellRatio),
        0.012 + Math.random() * 0.015
      );
    } else {
      // Soft foamy rub sound
      this.triggerMicroCrack(ctx, now, 880 + Math.random() * 320, 0.9, 0.12, 0.028);
    }
  }

  /**
   * Satisfying bouncy "duang" on release.
   */
  playRebound(slowMode = false) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    if (slowMode) {
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.22);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    } else {
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(390, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(270, now + 0.16);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    }
  }

  /**
   * Big mega crispy shatter cascade when shell reaches 0%.
   */
  playShatter(flavor = "caramel") {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const prof = this.getFlavorProfile(flavor);

    for (let i = 0; i < 11; i++) {
      const offset = i * 0.014 + Math.random() * 0.025;
      this.triggerMicroCrack(
        ctx,
        now + offset,
        prof.baseFreq * (0.55 + Math.random() * 1.15),
        prof.q * 0.9,
        0.55 + Math.random() * 0.4,
        0.022 + Math.random() * 0.032
      );
    }

    // Crisp sparkly chime accent
    const chime = ctx.createOscillator();
    const cGain = ctx.createGain();
    chime.type = "triangle";
    chime.frequency.setValueAtTime(880 * prof.pitchMul, now + 0.02);
    chime.frequency.exponentialRampToValueAtTime(1320 * prof.pitchMul, now + 0.16);
    cGain.gain.setValueAtTime(0.11, now + 0.02);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    chime.connect(cGain);
    cGain.connect(ctx.destination);
    chime.start(now + 0.02);
    chime.stop(now + 0.24);
  }

  /**
   * Re-coat crispy shell shimmer sound.
   */
  playReglaze() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  triggerMicroCrack(ctx, startTime, freq, q, volume, duration) {
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(freq, startTime);
    filter.Q.setValueAtTime(q, startTime);

    const highpass = ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.setValueAtTime(900, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.0025);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    src.connect(filter);
    filter.connect(highpass);
    highpass.connect(gain);
    gain.connect(ctx.destination);

    const randomOffset = Math.random() * Math.max(0.05, this.noiseBuffer.duration - duration - 0.02);
    src.start(startTime, randomOffset, duration + 0.01);
  }

  /**
   * Play Naiwa's iconic classic laugh right after the crispy shell shatters.
   * Uses decoded Web Audio AudioBuffer when ready (works even during drag/knead)
   * with HTMLAudioElement fallback.
   * @returns {string|null} The spoken caption text, or null if both SFX & voice are muted
   */
  playClassicLaugh() {
    if (!this.sfxEnabled && !this.voiceEnabled) return null;
    this.lastVoiceAt = performance.now() + 1800;
    this.stopOtherVoices();

    const ctx = this.ensureContext();
    if (ctx && this.laughBuffer) {
      if (this.laughSourceNode) {
        try {
          this.laughSourceNode.stop();
        } catch (_) {}
      }
      const src = ctx.createBufferSource();
      src.buffer = this.laughBuffer;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.95, ctx.currentTime);
      src.connect(gain);
      gain.connect(ctx.destination);
      // Tiny 70ms beat so the initial shatter crunch lands cleanly before the laugh
      src.start(ctx.currentTime + 0.07);
      this.laughSourceNode = src;
      src.onended = () => {
        if (this.laughSourceNode === src) this.laughSourceNode = null;
      };
      return this.laughText;
    }

    // Fallback to preloaded HTMLAudioElement
    let el = this.audioPool.get(this.laughSrc);
    if (!el) {
      el = new Audio(this.laughSrc);
      el.preload = "auto";
      this.audioPool.set(this.laughSrc, el);
    }
    el.pause();
    el.currentTime = 0;
    el.volume = 0.95;
    setTimeout(() => {
      el.play().catch(() => {});
    }, 70);
    return this.laughText;
  }

  /**
   * Play a real 奶娃hub voice line (with cooldown so it doesn't spam).
   * @param {boolean} forceLaugh If true, plays the iconic classic laugh
   * @returns {string|null} The spoken caption text, or null if skipped
   */
  playVoice(forceLaugh = false) {
    if (forceLaugh) return this.playClassicLaugh();
    if (!this.voiceEnabled) return null;
    const now = performance.now();
    if (now - this.lastVoiceAt < 1100) return null;
    this.lastVoiceAt = now;

    const pick = this.voices[Math.floor(Math.random() * (this.voices.length - 1))];

    let audio = this.audioPool.get(pick.src);
    if (!audio) {
      audio = new Audio(pick.src);
      audio.preload = "auto";
      this.audioPool.set(pick.src, audio);
    }

    audio.currentTime = 0;
    audio.volume = 0.72;
    audio.play().catch(() => {});
    return pick.text;
  }
}

window.NaiwaAudioEngine = NaiwaAudioEngine;
