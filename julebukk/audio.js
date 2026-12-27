// Procedural Web Audio carol voice, sleighbells & winter atmosphere for Julebukk
(function () {
  "use strict";

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

  function midiToNoteName(midiInt) {
    if (!Number.isFinite(midiInt) || midiInt < 12) return "";
    const semi = ((midiInt % 12) + 12) % 12;
    const oct = Math.floor(midiInt / 12) - 1;
    return `${NOTE_NAMES[semi]}${oct}`;
  }

  const SFX = {
    ctx: null,
    muted: false,
    unlocked: false,
    musicTimer: null,
    musicStep: 0,
    musicMode: "explore",
    _micWanted: false,
    _micPromise: null,

    mic: {
      supported: Boolean(
        typeof navigator !== "undefined" &&
          navigator.mediaDevices &&
          typeof navigator.mediaDevices.getUserMedia === "function" &&
          AudioCtx
      ),
      status: "idle", // "idle" | "requesting" | "listening" | "denied" | "unsupported"
      stream: null,
      source: null,
      hpFilter: null,
      lpFilter: null,
      analyser: null,
      floatBuf: null,
      byteBuf: null,
      decimBuf: null,
      yinBuf: null,
      rms: 0,
      prevRms: 0,
      level: 0,
      noiseFloor: 0.007,
      voiceActive: false,
      onset: false,
      freq: 0,
      rawFreq: 0,
      midi: 0,
      rawMidi: 0,
      noteName: "",
      clarity: 0,
      pitchedFrame: false,
      articulated: false,
      pitchHistory: [],
      holdFrames: 0,
    },

    syncAudioSession() {
      try {
        if (!navigator.audioSession) return;
        const desired = this._micWanted ? "play-and-record" : "playback";
        if (navigator.audioSession.type !== desired) {
          navigator.audioSession.type = desired;
        }
      } catch (_) {}
    },

    ensureContext() {
      if (!AudioCtx) return null;
      this.syncAudioSession();

      if (!this.ctx) {
        try {
          this.ctx = new AudioCtx();
        } catch (_) {
          return null;
        }
      }

      if (this.ctx.state === "suspended" || this.ctx.state === "interrupted") {
        if (!this.muted) {
          this.playSilentUnlock();
        }
        this.ctx
          .resume()
          .then(() => {
            if (this.ctx && this.ctx.state === "running") {
              this.unlocked = true;
            }
          })
          .catch(() => {});
      } else if (!this.unlocked && this.ctx.state === "running" && !this.muted) {
        this.playSilentUnlock();
      }
      return this.ctx;
    },

    init() {
      if (this.muted && !this._micWanted) return;
      this.ensureContext();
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

    // Count-in tick & musical key/starting-note cue before singing starts
    countIn(finalBeat = false, cueFreq = 0, rootBassFreq = 0) {
      this.init();
      const f = cueFreq > 0 ? cueFreq : finalBeat ? 880 : 587.33;
      this.tone(f, finalBeat ? 0.24 : 0.14, "triangle", finalBeat ? 0.078 : 0.06);
      if (rootBassFreq > 0) {
        this.tone(rootBassFreq, 0.22, "sine", 0.042);
      }
      if (finalBeat) {
        this.tone(f * 2, 0.14, "sine", 0.02);
        this.sleighbell(0, 0.03);
      }
    },

    // Gentle accompaniment bass/chord pulse during a carol
    accompanimentBeat(bassFreq, strong = false) {
      if (this.muted || !this.ctx) return;
      const micScale = this.mic.status === "listening" ? 0.6 : 1.0;
      const vol = (strong ? 0.042 : 0.026) * micScale;
      this.tone(bassFreq, 0.22, "sine", vol);
      if (strong) {
        this.tone(bassFreq * 1.5, 0.18, "triangle", 0.018 * micScale);
      } else {
        this.noise(0.035, 0.012 * micScale, 4600, 2.5, "bandpass");
      }
    },

    // Sung carol note! Plays warm choir/bell pitch when on-beat, or comical goat bleat on miss
    singNote(freq, dur = 0.34, judgment = "perfect") {
      this.init();
      if (this.muted || !this.ctx) return;
      const micScale = this.mic.status === "listening" ? 0.55 : 1.0;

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
        gain.gain.linearRampToValueAtTime(0.115 * micScale, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + length);

        const subGain = this.ctx.createGain();
        subGain.gain.setValueAtTime(0.0001, now);
        subGain.gain.linearRampToValueAtTime(0.036 * micScale, now + 0.015);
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
        this.tone(freq * 1.5, 0.14, "sine", 0.022 * micScale, null, 0.01);
      } else if (judgment === "good") {
        const length = Math.max(0.2, Math.min(0.55, dur));
        this.tone(freq, length, "triangle", 0.092 * micScale);
        this.tone(freq * 2, length * 0.55, "sine", 0.022 * micScale);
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
        gain.gain.linearRampToValueAtTime(0.065 * micScale, now + 0.02);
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

    // =========================================================
    // DEVICE MICROPHONE VOCAL CAPTURE & YIN PITCH ANALYZER
    // =========================================================
    enableMic() {
      this._micWanted = true;
      if (!this.mic.supported) {
        this.mic.status = "unsupported";
        return Promise.resolve(false);
      }

      if (this.mic.status === "listening" && this.mic.stream) {
        const tracks = this.mic.stream.getAudioTracks();
        const alive = tracks.some((tr) => tr.readyState === "live");
        if (alive) {
          this.ensureContext();
          return Promise.resolve(true);
        }
      }

      if (this._micPromise) {
        return this._micPromise;
      }

      this.mic.status = "requesting";
      this.ensureContext();

      const requestStream = () =>
        navigator.mediaDevices
          .getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          })
          .catch((err) => {
            if (
              err &&
              (err.name === "NotAllowedError" ||
                err.name === "PermissionDeniedError" ||
                err.name === "SecurityError" ||
                err.name === "NotFoundError")
            ) {
              throw err;
            }
            return navigator.mediaDevices.getUserMedia({ audio: true });
          });

      this._micPromise = requestStream()
        .then((stream) => {
          this._micPromise = null;
          if (!this._micWanted) {
            stream.getTracks().forEach((tr) => tr.stop());
            return false;
          }

          const ctx = this.ensureContext();
          if (!ctx) {
            stream.getTracks().forEach((tr) => tr.stop());
            this.mic.status = "unsupported";
            return false;
          }

          this._cleanupMicNodes();

          const source = ctx.createMediaStreamSource(stream);
          const hpFilter = ctx.createBiquadFilter();
          hpFilter.type = "highpass";
          hpFilter.frequency.value = 75;
          hpFilter.Q.value = 0.7;

          const lpFilter = ctx.createBiquadFilter();
          lpFilter.type = "lowpass";
          lpFilter.frequency.value = 1350;
          lpFilter.Q.value = 0.7;

          const analyser = ctx.createAnalyser();
          analyser.fftSize = 2048;
          analyser.smoothingTimeConstant = 0;

          source.connect(hpFilter);
          hpFilter.connect(lpFilter);
          lpFilter.connect(analyser);

          this.mic.stream = stream;
          this.mic.source = source;
          this.mic.hpFilter = hpFilter;
          this.mic.lpFilter = lpFilter;
          this.mic.analyser = analyser;
          this.mic.floatBuf = new Float32Array(analyser.fftSize);
          this.mic.byteBuf =
            typeof analyser.getFloatTimeDomainData === "function"
              ? null
              : new Uint8Array(analyser.fftSize);
          this.mic.decimBuf = new Float32Array(analyser.fftSize >> 1);
          this.mic.yinBuf = new Float32Array(512);
          this.mic.noiseFloor = 0.007;
          this.mic.pitchHistory = [];
          this.mic.holdFrames = 0;
          this.mic.status = "listening";

          stream.getAudioTracks().forEach((tr) => {
            tr.addEventListener("ended", () => {
              if (this.mic.stream === stream) {
                this._cleanupMicNodes();
                this.mic.status = "idle";
              }
            });
          });

          if (ctx.state === "suspended" || ctx.state === "interrupted") {
            ctx.resume().catch(() => {});
          }
          return true;
        })
        .catch((err) => {
          this._micPromise = null;
          this._micWanted = false;
          this.syncAudioSession();
          const denied =
            err &&
            (err.name === "NotAllowedError" ||
              err.name === "PermissionDeniedError" ||
              err.name === "SecurityError");
          this.mic.status = denied ? "denied" : "unsupported";
          return false;
        });

      return this._micPromise;
    },

    _cleanupMicNodes() {
      const m = this.mic;
      try {
        if (m.source) m.source.disconnect();
        if (m.hpFilter) m.hpFilter.disconnect();
        if (m.lpFilter) m.lpFilter.disconnect();
        if (m.analyser) m.analyser.disconnect();
      } catch (_) {}
      if (m.stream) {
        try {
          m.stream.getTracks().forEach((tr) => tr.stop());
        } catch (_) {}
      }
      m.stream = null;
      m.source = null;
      m.hpFilter = null;
      m.lpFilter = null;
      m.analyser = null;
      m.rms = 0;
      m.prevRms = 0;
      m.level = 0;
      m.voiceActive = false;
      m.onset = false;
      m.freq = 0;
      m.rawFreq = 0;
      m.midi = 0;
      m.rawMidi = 0;
      m.noteName = "";
      m.clarity = 0;
      m.pitchedFrame = false;
      m.articulated = false;
      m.pitchHistory = [];
      m.holdFrames = 0;
    },

    disableMic() {
      this._micWanted = false;
      this._cleanupMicNodes();
      if (this.mic.status === "listening" || this.mic.status === "requesting") {
        this.mic.status = "idle";
      }
      this.syncAudioSession();
    },

    updateMic() {
      const m = this.mic;
      m.onset = false;
      m.pitchedFrame = false;
      m.articulated = false;
      if (m.status !== "listening" || !m.analyser || !this.ctx) {
        m.voiceActive = false;
        m.level *= 0.85;
        return m;
      }

      if (this.ctx.state === "suspended" || this.ctx.state === "interrupted") {
        this.ctx.resume().catch(() => {});
        return m;
      }

      const analyser = m.analyser;
      const rawLen = analyser.fftSize;
      const floatBuf = m.floatBuf;

      if (typeof analyser.getFloatTimeDomainData === "function") {
        analyser.getFloatTimeDomainData(floatBuf);
      } else if (m.byteBuf) {
        analyser.getByteTimeDomainData(m.byteBuf);
        for (let i = 0; i < rawLen; i++) {
          floatBuf[i] = (m.byteBuf[i] - 128) / 128;
        }
      }

      // 2x decimate (signal is already hardware low-passed at 1350 Hz) & remove DC bias
      const decim = m.decimBuf;
      const N = decim.length;
      let sum = 0;
      let sumSq = 0;
      for (let i = 0; i < N; i++) {
        const s = 0.5 * (floatBuf[i * 2] + floatBuf[i * 2 + 1]);
        decim[i] = s;
        sum += s;
        sumSq += s * s;
      }
      const mean = sum / N;
      const rms = Math.sqrt(Math.max(0, sumSq / N - mean * mean));
      m.rms = rms;

      // Adaptive room noise floor with hysteresis voice gate
      if (rms < m.noiseFloor) {
        m.noiseFloor = m.noiseFloor * 0.88 + rms * 0.12;
      } else if (!m.voiceActive) {
        m.noiseFloor = m.noiseFloor * 0.995 + rms * 0.005;
      }
      m.noiseFloor = Math.max(0.0035, Math.min(0.032, m.noiseFloor));

      const gateOn = Math.max(0.0105, m.noiseFloor * 2.35);
      const gateOff = Math.max(0.0075, m.noiseFloor * 1.65);
      const wasActive = m.voiceActive;
      const isVoiced = wasActive ? rms >= gateOff : rms >= gateOn;

      const targetLevel = isVoiced
        ? Math.min(1, Math.pow(Math.max(0, rms - m.noiseFloor) / 0.08, 0.65))
        : Math.min(0.14, (rms / gateOn) * 0.12);
      m.level += (targetLevel - m.level) * (targetLevel > m.level ? 0.48 : 0.22);

      m.onset =
        (!wasActive && isVoiced) ||
        (isVoiced && rms > m.prevRms * 1.42 && rms - m.prevRms > 0.008);
      m.articulated =
        m.onset ||
        (isVoiced && rms > m.prevRms * 1.24 && rms - m.prevRms > 0.0045);
      m.prevRms = m.prevRms * 0.6 + rms * 0.4;
      m.voiceActive = isVoiced;

      if (!isVoiced) {
        if (m.holdFrames > 0) {
          m.holdFrames--;
        } else {
          m.freq = 0;
          m.rawFreq = 0;
          m.clarity = 0;
          m.pitchHistory.length = 0;
        }
        return m;
      }

      // YIN pitch estimation over decimated vocal band (75 Hz .. 1050 Hz)
      const srEff = this.ctx.sampleRate * 0.5;
      const halfN = N >> 1;
      const minTau = Math.max(8, Math.floor(srEff / 1050));
      const maxTau = Math.min(m.yinBuf.length - 2, halfN - 2, Math.ceil(srEff / 75));
      const yin = m.yinBuf;
      yin[0] = 1;

      let runningSum = 0;
      for (let tau = 1; tau <= maxTau; tau++) {
        let diff = 0;
        for (let j = 0; j < halfN; j++) {
          const d = decim[j] - decim[j + tau];
          diff += d * d;
        }
        runningSum += diff;
        yin[tau] = runningSum > 1e-9 ? (diff * tau) / runningSum : 1;
      }

      let bestTau = -1;
      const thresh = 0.22;
      for (let tau = minTau; tau < maxTau; tau++) {
        if (yin[tau] < thresh) {
          while (tau + 1 < maxTau && yin[tau + 1] < yin[tau]) {
            tau++;
          }
          bestTau = tau;
          break;
        }
      }

      if (bestTau < 0) {
        let minVal = 0.28;
        for (let tau = minTau; tau < maxTau; tau++) {
          if (yin[tau] < minVal) {
            minVal = yin[tau];
            bestTau = tau;
          }
        }
      }

      if (bestTau > 0) {
        const y0 = yin[bestTau - 1];
        const y1 = yin[bestTau];
        const y2 = yin[bestTau + 1];
        const denom = 2 * (2 * y1 - y2 - y0);
        const delta =
          Math.abs(denom) > 1e-6 ? Math.max(-0.5, Math.min(0.5, (y2 - y0) / denom)) : 0;
        const refinedTau = bestTau + delta;
        const detectedHz = srEff / refinedTau;
        const clarity = Math.max(0, Math.min(1, 1 - y1));

        if (detectedHz >= 72 && detectedHz <= 1100) {
          const rawMidi = 69 + 12 * Math.log2(detectedHz / 440);
          m.rawMidi = rawMidi;
          const hist = m.pitchHistory;
          hist.push(rawMidi);
          if (hist.length > 3) hist.shift();

          let medMidi = rawMidi;
          if (hist.length === 3) {
            const a = hist[0];
            const b = hist[1];
            const c = hist[2];
            medMidi = a > b ? (b > c ? b : a > c ? c : a) : a > c ? a : b > c ? c : b;
          }

          if (m.midi <= 0 || Math.abs(medMidi - m.midi) > 1.35) {
            m.midi = medMidi;
          } else {
            m.midi += (medMidi - m.midi) * 0.6;
          }
          m.freq = 440 * Math.pow(2, (m.midi - 69) / 12);
          m.rawFreq = detectedHz;
          m.clarity = clarity;
          m.pitchedFrame = clarity >= 0.45;
          m.noteName = midiToNoteName(Math.round(m.midi));
          m.holdFrames = 3;
        }
      } else if (m.holdFrames > 0) {
        m.holdFrames--;
      } else {
        m.clarity = 0;
      }

      return m;
    },
  };

  const unlockAudio = () => {
    if ((!SFX.muted || SFX._micWanted) && (!SFX.ctx || SFX.ctx.state !== "running" || !SFX.unlocked)) {
      SFX.init();
    }
  };
  ["touchstart", "touchend", "pointerdown", "click", "keydown"].forEach((evt) => {
    window.addEventListener(evt, unlockAudio, { capture: true, passive: true });
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (SFX.mic.status === "listening" || SFX.mic.status === "requesting") {
        SFX._micWanted = false;
        SFX._cleanupMicNodes();
        SFX.mic.status = "idle";
        SFX.syncAudioSession();
      }
    } else if ((!SFX.muted || SFX._micWanted) && SFX.ctx && SFX.ctx.state !== "running") {
      SFX.ctx.resume().catch(() => {});
    }
  });

  window.addEventListener("pagehide", () => {
    SFX.disableMic();
  });

  window.JULE_SFX = SFX;
})();
