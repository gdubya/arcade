// Procedural 8-bit chiptune & unicorn-toot audio synthesizer
(function () {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;

  const SFX = {
    ctx: null,
    muted: false,
    unlocked: false,
    musicTimer: null,
    musicStep: 0,
    musicMode: "meadow",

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

    tone(freq, dur, type = "square", vol = 0.08, slideTo = null, delay = 0) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },

    noiseBurst(dur, vol = 0.07, filterFreq = 900, delay = 0) {
      if (this.muted || !this.ctx) return;
      const sampleRate = this.ctx.sampleRate;
      const length = Math.max(1, Math.floor(sampleRate * dur));
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(filterFreq, this.ctx.currentTime + delay);
      filter.Q.value = 1.4;
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime + delay;
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now);
    },

    jump(isDouble = false) {
      this.init();
      if (isDouble) {
        // Tiny glittery puff toot for double jump
        this.tone(210, 0.11, "sawtooth", 0.07, 130);
        this.tone(520, 0.12, "triangle", 0.07, 880, 0.02);
        this.tone(740, 0.09, "sine", 0.05, 1120, 0.06);
      } else {
        this.tone(280, 0.12, "square", 0.06, 560);
      }
    },

    unicornFart() {
      this.init();
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      // Glorious wobbly rainbow brass-toot
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(118, now + 0.12);
      osc.frequency.exponentialRampToValueAtTime(215, now + 0.24);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.36);

      lfo.type = "square";
      lfo.frequency.setValueAtTime(26, now);
      lfoGain.gain.setValueAtTime(24, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(920, now);
      filter.frequency.exponentialRampToValueAtTime(340, now + 0.36);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.37);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.39);
      lfo.stop(now + 0.39);

      // Bubbly rainbow sparkle tail
      const notes = [523, 659, 784, 1046, 1318];
      notes.forEach((n, i) => {
        this.tone(n, 0.11, "triangle", 0.055, n * 1.12, 0.05 + i * 0.045);
      });
    },

    pickle() {
      this.init();
      this.tone(660, 0.08, "triangle", 0.07, 880);
      this.tone(990, 0.12, "sine", 0.06, 1240, 0.05);
    },

    bean() {
      this.init();
      [440, 554, 659, 880, 1108].forEach((n, i) => {
        this.tone(n, 0.1, "square", 0.055, n * 1.05, i * 0.04);
      });
    },

    duck() {
      this.init();
      // Classic rubber duck squeak-honk
      this.tone(720, 0.08, "sawtooth", 0.065, 520);
      this.tone(880, 0.12, "sawtooth", 0.065, 620, 0.09);
      this.tone(1174, 0.2, "triangle", 0.06, 1568, 0.19);
    },

    heart() {
      this.init();
      this.tone(523, 0.1, "triangle", 0.08);
      this.tone(659, 0.1, "triangle", 0.08, null, 0.08);
      this.tone(1046, 0.2, "sine", 0.08, null, 0.16);
    },

    bonk() {
      this.init();
      this.tone(240, 0.11, "square", 0.09, 72);
      this.tone(520, 0.09, "triangle", 0.06, 980, 0.04);
      this.noiseBurst(0.08, 0.06, 1200);
    },

    bounce() {
      this.init();
      this.tone(220, 0.18, "sine", 0.09, 680);
      this.tone(330, 0.14, "triangle", 0.06, 920, 0.04);
    },

    hurt() {
      this.init();
      this.tone(320, 0.12, "sawtooth", 0.085, 160);
      this.tone(190, 0.2, "sawtooth", 0.085, 85, 0.08);
    },

    checkpoint() {
      this.init();
      [523, 659, 784, 1046].forEach((n, i) => {
        this.tone(n, 0.14, "triangle", 0.07, null, i * 0.07);
      });
    },

    bossHit() {
      this.init();
      this.tone(190, 0.16, "sawtooth", 0.1, 60);
      this.noiseBurst(0.14, 0.09, 700);
      this.tone(440, 0.12, "square", 0.06, 220, 0.05);
    },

    portal() {
      this.init();
      [523, 659, 784, 1046, 1318, 1568].forEach((n, i) => {
        this.tone(n, 0.18, "triangle", 0.07, n * 1.03, i * 0.075);
      });
    },

    victory() {
      this.init();
      const seq = [
        [523, 0.14], [659, 0.14], [784, 0.14], [1046, 0.28],
        [784, 0.12], [1046, 0.12], [1318, 0.42],
      ];
      let t = 0;
      seq.forEach(([n, d]) => {
        this.tone(n, d, "triangle", 0.085, null, t);
        this.tone(n * 0.5, d, "square", 0.04, null, t);
        t += d * 0.92;
      });
    },

    startMusic(mode = "meadow") {
      this.musicMode = mode;
      this.stopMusic();
      if (this.muted) return;

      const patterns = {
        meadow: {
          bpm: 138,
          lead: [523, 0, 659, 784, 659, 0, 587, 523, 440, 0, 523, 659, 587, 0, 392, 0],
          bass: [131, 0, 196, 0, 175, 0, 196, 0, 147, 0, 196, 0, 131, 0, 196, 0],
        },
        disco: {
          bpm: 148,
          lead: [392, 466, 523, 0, 587, 523, 466, 392, 523, 0, 622, 587, 523, 466, 392, 0],
          bass: [131, 131, 156, 156, 175, 175, 196, 196, 131, 131, 156, 156, 196, 175, 156, 131],
        },
        waffle: {
          bpm: 156,
          lead: [440, 523, 659, 523, 440, 0, 392, 440, 494, 587, 659, 784, 659, 0, 587, 0],
          bass: [110, 0, 165, 0, 131, 0, 165, 0, 147, 0, 196, 0, 165, 0, 123, 0],
        },
      };

      const p = patterns[mode] || patterns.meadow;
      const stepMs = (60 / p.bpm / 2) * 1000;

      this.musicTimer = setInterval(() => {
        if (this.muted || !this.ctx || this.ctx.state !== "running") return;
        const i = this.musicStep % p.lead.length;
        const leadNote = p.lead[i];
        const bassNote = p.bass[i];
        if (leadNote > 0) {
          this.tone(leadNote, 0.14, "triangle", 0.055);
        }
        if (bassNote > 0) {
          this.tone(bassNote, 0.16, "square", 0.032);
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

  // Unlock/resume Web Audio on any valid user gesture (needed for iOS Safari & mobile browsers)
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

  window.ADA_SFX = SFX;
})();
