// Procedural Web Audio carol voice, sleighbells & winter atmosphere for Julebukk
(function () {
  "use strict";

  const AudioCtx = window.AudioContext || window.webkitAudioContext;

  const SFX = {
    ctx: null,
    muted: false,
    unlocked: false,
    musicTimer: null,
    musicStep: 0,
    musicMode: "explore",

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
        this.ctx
          .resume()
          .then(() => {
            if (this.ctx && this.ctx.state === "running") {
              this.unlocked = true;
            }
          })
          .catch(() => {});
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
        if (this.musicMode !== "none") {
          this.startMusic(this.musicMode);
        }
      }
      return this.muted;
    },

    tone(freq, dur, type = "triangle", vol = 0.08, slideTo = null, delay = 0) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(24, freq), now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, slideTo), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.018, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    },

    noise(dur, vol = 0.05, filterFreq = 1800, q = 1.4, filterType = "bandpass", delay = 0) {
      if (this.muted || !this.ctx) return;
      const sr = this.ctx.sampleRate;
      const len = Math.max(1, Math.floor(sr * dur));
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, this.ctx.currentTime + delay);
      filter.Q.value = q;
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime + delay;
      gain.gain.setValueAtTime(Math.max(0.0001, vol), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now);
    },

    // Soft crunch of boots on fresh Norwegian winter snow
    footstep(deepSnow = false) {
      this.init();
      if (this.muted || !this.ctx) return;
      if (deepSnow) {
        this.noise(0.09, 0.032, 950 + Math.random() * 220, 1.1, "bandpass");
      } else {
        this.noise(0.06, 0.024, 1850 + Math.random() * 350, 1.6, "bandpass");
      }
    },

    // Crisp sleighbell jingle
    sleighbell(delay = 0, vol = 0.035) {
      this.init();
      if (this.muted || !this.ctx) return;
      this.noise(0.085, vol, 5200, 3.2, "bandpass", delay);
      this.tone(2637, 0.07, "sine", vol * 0.45, null, delay);
      this.tone(3520, 0.055, "sine", vol * 0.35, null, delay + 0.01);
    },

    // Three-rap wooden hytte door knock
    knock() {
      this.init();
      [0, 0.14, 0.28].forEach((d, idx) => {
        const p = 145 + idx * 8;
        this.tone(p, 0.055, "triangle", 0.12, 72, d);
        this.noise(0.04, 0.08, 620, 1.2, "lowpass", d);
      });
    },

    // Warm cabin door opening + welcoming hearth chime
    doorOpen() {
      this.init();
      this.tone(190, 0.16, "sine", 0.04, 245, 0.02);
      [523.25, 659.25, 783.99].forEach((f, i) => {
        this.tone(f, 0.22, "triangle", 0.055, null, 0.08 + i * 0.055);
      });
      this.sleighbell(0.12, 0.028);
    },

    // Count-in tick before singing starts
    countIn(finalBeat = false) {
      this.init();
      const f = finalBeat ? 880 : 587.33;
      this.tone(f, 0.09, "triangle", 0.065);
      if (finalBeat) {
        this.sleighbell(0, 0.03);
      }
    },

    // Gentle accompaniment bass/chord pulse during a carol
    accompanimentBeat(bassFreq, strong = false) {
      if (this.muted || !this.ctx) return;
      const vol = strong ? 0.042 : 0.026;
      this.tone(bassFreq, 0.22, "sine", vol);
      if (strong) {
        this.tone(bassFreq * 1.5, 0.18, "triangle", 0.018);
      } else {
        this.noise(0.035, 0.012, 4600, 2.5, "bandpass");
      }
    },

    // Sung carol note! Plays warm choir/bell pitch when on-beat, or comical goat bleat on miss
    singNote(freq, dur = 0.34, judgment = "perfect") {
      this.init();
      if (this.muted || !this.ctx) return;

      if (judgment === "perfect") {
        // Warm choir voice + golden bell overtone + subtle vibrato shimmer
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const sub = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        const gain = this.ctx.createGain();

        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now);

        sub.type = "sine";
        sub.frequency.setValueAtTime(freq * 2, now);

        lfo.type = "sine";
        lfo.frequency.setValueAtTime(5.5, now);
        lfoGain.gain.setValueAtTime(freq * 0.008, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        const length = Math.max(0.24, Math.min(0.68, dur));
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.115, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + length);

        const subGain = this.ctx.createGain();
        subGain.gain.setValueAtTime(0.0001, now);
        subGain.gain.linearRampToValueAtTime(0.036, now + 0.015);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + length * 0.75);

        osc.connect(gain);
        sub.connect(subGain);
        gain.connect(this.ctx.destination);
        subGain.connect(this.ctx.destination);

        osc.start(now);
        sub.start(now);
        lfo.start(now);
        osc.stop(now + length + 0.03);
        sub.stop(now + length + 0.03);
        lfo.stop(now + length + 0.03);

        // Soft fifth/third sparkle on strong hits
        this.tone(freq * 1.5, 0.14, "sine", 0.022, null, 0.01);
      } else if (judgment === "good") {
        const length = Math.max(0.2, Math.min(0.55, dur));
        this.tone(freq, length, "triangle", 0.092);
        this.tone(freq * 2, length * 0.55, "sine", 0.022);
      } else {
        // Off-key voice crack / funny Julebukk goat bleat ("Bææ!")
        const flat = (freq || 330) * (Math.random() < 0.5 ? 0.87 : 1.13);
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(flat, now);
        osc.frequency.linearRampToValueAtTime(flat * 0.84, now + 0.22);

        lfo.type = "sine";
        lfo.frequency.setValueAtTime(24, now);
        lfoGain.gain.setValueAtTime(18, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        filter.type = "bandpass";
        filter.frequency.setValueAtTime(920, now);
        filter.Q.value = 1.8;

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.065, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.25);
        lfo.stop(now + 0.25);
      }
    },

    // Gift prize fanfare based on stars earned (1..3)
    giftPrize(stars = 2) {
      this.init();
      if (stars >= 3) {
        const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
        notes.forEach((n, i) => {
          const d = i === notes.length - 1 ? 0.38 : 0.12;
          this.tone(n, d, "triangle", 0.095, null, i * 0.085);
          this.tone(n * 0.5, d, "sine", 0.045, null, i * 0.085);
        });
        this.sleighbell(0.08, 0.04);
        this.sleighbell(0.32, 0.04);
        this.sleighbell(0.52, 0.05);
      } else {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, i) => {
          this.tone(n, i === 3 ? 0.3 : 0.12, "triangle", 0.085, null, i * 0.09);
        });
        this.sleighbell(0.24, 0.038);
      }
    },

    // Gentle friendly chuckle when singing was too rusty (<50%)
    rustySong() {
      this.init();
      [392, 370, 349, 330].forEach((n, i) => {
        this.tone(n, 0.14, "triangle", 0.065, n * 0.96, i * 0.12);
      });
    },

    // Picking up warm gløgg / pepperkake or warming by outdoor fire
    warmUp() {
      this.init();
      [587.33, 739.99, 880, 1174.66].forEach((n, i) => {
        this.tone(n, 0.13, "sine", 0.06, null, i * 0.05);
      });
      this.sleighbell(0.1, 0.025);
    },

    // Grand finale when all 8 cabins have gifted prizes!
    villageCelebration() {
      this.init();
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5, 1567.98];
      fanfare.forEach((n, i) => {
        this.tone(n, i === fanfare.length - 1 ? 0.55 : 0.13, "triangle", 0.09, null, i * 0.095);
        this.tone(n * 0.5, 0.16, "sine", 0.045, null, i * 0.095);
      });
      [0.1, 0.3, 0.5, 0.72].forEach((d) => this.sleighbell(d, 0.045));
    },

    startMusic(mode = "explore") {
      this.musicMode = mode;
      this.stopMusic();
      if (this.muted || mode === "none") return;

      // Cozy Norwegian twilight music-box stroll vs festive Romjul celebration
      const patterns = {
        explore: {
          bpm: 108,
          lead: [
            659.25, 0, 783.99, 659.25, 587.33, 0, 523.25, 0,
            587.33, 659.25, 783.99, 0, 659.25, 0, 0, 0,
            880.0, 0, 783.99, 659.25, 587.33, 659.25, 523.25, 0,
            493.88, 587.33, 523.25, 0, 0, 0, 0, 0,
          ],
          bass: [
            261.63, 0, 0, 0, 196.0, 0, 0, 0,
            220.0, 0, 0, 0, 196.0, 0, 0, 0,
            174.61, 0, 0, 0, 196.0, 0, 0, 0,
            196.0, 0, 261.63, 0, 0, 0, 0, 0,
          ],
        },
        finale: {
          bpm: 136,
          lead: [
            523.25, 659.25, 783.99, 1046.5, 880.0, 1046.5, 783.99, 659.25,
            587.33, 659.25, 783.99, 659.25, 523.25, 0, 523.25, 0,
          ],
          bass: [
            261.63, 0, 196.0, 0, 220.0, 0, 196.0, 0,
            174.61, 0, 196.0, 0, 261.63, 0, 196.0, 0,
          ],
        },
      };

      const p = patterns[mode] || patterns.explore;
      const stepMs = (60 / p.bpm / 2) * 1000;

      this.musicTimer = setInterval(() => {
        if (this.muted || !this.ctx || this.ctx.state !== "running") return;
        const i = this.musicStep % p.lead.length;
        const leadNote = p.lead[i];
        const bassNote = p.bass[i];
        if (leadNote > 0) {
          this.tone(leadNote, 0.24, "sine", mode === "finale" ? 0.038 : 0.028);
          this.tone(leadNote * 2, 0.12, "triangle", 0.01);
        }
        if (bassNote > 0) {
          this.tone(bassNote, 0.3, "triangle", 0.024);
        }
        if (mode === "finale" && i % 4 === 0) {
          this.sleighbell(0, 0.016);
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

  window.JULE_SFX = SFX;
})();
