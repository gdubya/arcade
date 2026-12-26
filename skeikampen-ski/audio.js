// Procedural Web Audio synthesizer for Oliver's Skeikampen Ski
(function () {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;

  const SFX = {
    ctx: null,
    muted: false,
    unlocked: false,
    musicTimer: null,
    musicStep: 0,
    musicMode: "slope",

    init() {
      if (this.muted || !AudioCtx) return;
      try {
        if (navigator.audioSession && navigator.audioSession.type !== "playback") {
          navigator.audioSession.type = "playback";
        }
      } catch (_) {}

      if (!this.ctx) {
        try {
          this.ctx = new AudioCtx();
        } catch (_) {
          return;
        }
      }

      if (this.ctx.state === "suspended" || this.ctx.state === "interrupted") {
        this.playSilentUnlock();
        this.ctx.resume().then(() => {
          if (this.ctx && this.ctx.state === "running") {
            this.unlocked = true;
          }
        }).catch(() => {});
      } else if (!this.unlocked && this.ctx.state === "running") {
        this.playSilentUnlock();
      }
    },

    playSilentUnlock() {
      if (!this.ctx || this.unlocked) return;
      try {
        const buffer = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(this.ctx.destination);
        src.start(0);
        if (this.ctx.state === "running") {
          this.unlocked = true;
        }
      } catch (_) {}
    },

    toggleMute() {
      this.muted = !this.muted;
      if (this.muted) {
        this.stopMusic();
      } else {
        this.init();
        this.startMusic(this.musicMode);
      }
      return this.muted;
    },

    tone(freq, dur, type = "triangle", vol = 0.08, slideTo = null, delay = 0) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, slideTo), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.025);
    },

    noise(dur, vol = 0.06, filterFreq = 1600, q = 1.2, filterType = "bandpass", delay = 0) {
      if (this.muted || !this.ctx) return;
      const sr = this.ctx.sampleRate;
      const len = Math.max(1, Math.floor(sr * dur));
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, this.ctx.currentTime + delay);
      filter.Q.value = q;
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime + delay;
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now);
    },

    carve(intensity = 0.7) {
      this.init();
      const v = Math.min(0.075, 0.025 + intensity * 0.04);
      this.noise(0.11, v, 2100 + intensity * 900, 1.5, "bandpass");
    },

    jump(big = false) {
      this.init();
      if (big) {
        this.tone(240, 0.2, "triangle", 0.09, 680);
        this.tone(360, 0.18, "sine", 0.06, 960, 0.04);
        this.noise(0.16, 0.045, 2400, 1.0, "highpass");
      } else {
        this.tone(260, 0.11, "triangle", 0.07, 520);
      }
    },

    trick(combo = 1) {
      this.init();
      const base = 523 * Math.pow(1.09, Math.min(6, combo - 1));
      this.tone(base, 0.09, "triangle", 0.075, base * 1.15);
      this.tone(base * 1.25, 0.11, "sine", 0.065, base * 1.5, 0.05);
    },

    land(clean = true) {
      this.init();
      if (clean) {
        this.noise(0.09, 0.05, 1100, 0.9, "lowpass");
        this.tone(190, 0.08, "sine", 0.05, 110);
      } else {
        this.crash();
      }
    },

    gate(combo = 1) {
      this.init();
      const pitch = 587 * Math.pow(1.06, Math.min(8, combo - 1));
      this.tone(pitch, 0.09, "triangle", 0.08);
      this.tone(pitch * 1.25, 0.13, "triangle", 0.075, null, 0.06);
    },

    cocoa() {
      this.init();
      [523, 659, 784, 1046].forEach((n, i) => {
        this.tone(n, 0.11, "triangle", 0.075, n * 1.04, i * 0.045);
      });
    },

    ice() {
      this.init();
      this.tone(1100, 0.14, "sine", 0.045, 1650);
      this.noise(0.12, 0.035, 3600, 2.2, "bandpass");
    },

    bark() {
      this.init();
      this.tone(520, 0.065, "sawtooth", 0.06, 310);
      this.tone(580, 0.075, "sawtooth", 0.055, 330, 0.085);
    },

    boost() {
      this.init();
      this.noise(0.18, 0.055, 1400, 0.8, "bandpass");
      this.tone(220, 0.16, "sawtooth", 0.045, 420);
    },

    crash() {
      this.init();
      this.noise(0.22, 0.11, 520, 0.7, "lowpass");
      this.tone(180, 0.16, "sawtooth", 0.09, 55);
      this.tone(115, 0.19, "square", 0.05, 48, 0.04);
    },

    yetiRoar() {
      this.init();
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      // Deep growling Yeti roar with vibrato
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(155, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.16);
      osc.frequency.exponentialRampToValueAtTime(76, now + 0.65);

      lfo.type = "sine";
      lfo.frequency.setValueAtTime(28, now);
      lfoGain.gain.setValueAtTime(22, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(780, now);
      filter.frequency.exponentialRampToValueAtTime(260, now + 0.65);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.7);
      lfo.stop(now + 0.7);

      this.noise(0.55, 0.09, 440, 0.8, "bandpass", 0.02);
    },

    yetiChomp() {
      this.init();
      // Comical chomp-chomp-burp!
      this.tone(240, 0.09, "square", 0.09, 95, 0.0);
      this.noise(0.08, 0.09, 900, 1.0, "bandpass", 0.0);
      this.tone(260, 0.09, "square", 0.09, 90, 0.16);
      this.noise(0.08, 0.09, 950, 1.0, "bandpass", 0.16);
      this.tone(220, 0.11, "square", 0.09, 78, 0.34);
      // Little cheeky dance notes
      const notes = [330, 392, 494, 392, 523];
      notes.forEach((n, i) => {
        this.tone(n, 0.12, "triangle", 0.07, null, 0.62 + i * 0.11);
      });
    },

    startMusic(mode = "slope") {
      this.musicMode = mode;
      this.stopMusic();
      if (this.muted) return;

      // Crisp upbeat alpine chiptune vs frantic Yeti chase!
      const patterns = {
        slope: {
          bpm: 142,
          lead: [523, 659, 784, 659, 880, 784, 659, 523, 587, 659, 784, 587, 659, 0, 523, 0],
          bass: [131, 0, 196, 0, 175, 0, 196, 0, 147, 0, 196, 0, 131, 0, 196, 0],
        },
        yeti: {
          bpm: 184,
          lead: [330, 349, 392, 349, 330, 311, 330, 0, 392, 415, 466, 415, 392, 349, 330, 294],
          bass: [110, 110, 123, 123, 131, 131, 123, 110, 110, 110, 147, 147, 131, 123, 110, 98],
        },
      };

      const p = patterns[mode] || patterns.slope;
      const stepMs = (60 / p.bpm / 2) * 1000;

      this.musicTimer = setInterval(() => {
        if (this.muted || !this.ctx || this.ctx.state !== "running") return;
        const i = this.musicStep % p.lead.length;
        const leadNote = p.lead[i];
        const bassNote = p.bass[i];
        if (leadNote > 0) {
          this.tone(leadNote, 0.11, mode === "yeti" ? "sawtooth" : "triangle", mode === "yeti" ? 0.042 : 0.045);
        }
        if (bassNote > 0) {
          this.tone(bassNote, 0.12, "square", mode === "yeti" ? 0.038 : 0.026);
        }
        this.musicStep++;
      }, stepMs);
    },

    stopMusic() {
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    },
  };

  const unlockAudio = () => {
    if (!SFX.muted && (!SFX.ctx || SFX.ctx.state !== "running" || !SFX.unlocked)) {
      SFX.init();
    }
  };
  ["touchstart", "touchend", "pointerdown", "click", "keydown"].forEach((evt) => {
    window.addEventListener(evt, unlockAudio, { capture: true, passive: true });
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !SFX.muted && SFX.ctx && SFX.ctx.state !== "running") {
      SFX.ctx.resume().catch(() => {});
    }
  });

  window.SKEI_SFX = SFX;
})();
