/* ============================================================================
 *  TED & ROBIN'S DIMENSIONAL ADVENTURE — 9th Birthday HTML5 / Three.js Game
 * ============================================================================
 *
 *  EASY CUSTOMIZATION BEFORE GIFTING:
 *  Edit BIRTHDAY_MESSAGE and BIRTHDAY_SIGNATURE right below!
 * ============================================================================ */

const BIRTHDAY_MESSAGE = `Dear Ted,

Happy 9th Birthday! Watching your curiosity grow is like watching a whole new dimension unfold—from asking thoughtful questions about how light, nature, and the universe work, to sharing adventures side-by-side with Robin.

May your ninth year be filled with hidden forest trails, brilliant discoveries, great puzzles, and endless wonder. Never stop exploring!`;

const BIRTHDAY_SIGNATURE = `With all our love on your 9th Birthday ♥`;

const HINT_DELAY_MS = 30000; // 30 seconds without puzzle progress triggers a gentle clue

const COLORS = {
  // Botanical Storybook Palette
  skyDayTop: 0x7ec4cf,
  skyDayHorizon: 0xf7e3af,
  skyNightTop: 0x091126,
  skyNightHorizon: 0x1d2d50,

  mossLight: 0x6ba368,
  mossMid: 0x4b7f52,
  mossDark: 0x2d5438,
  cliffStone: 0x7e8476,
  cliffWarm: 0x968973,
  soilRich: 0x6b4c35,
  woodWarm: 0x8b5e34,
  woodDark: 0x5c3a21,
  birchCream: 0xe9dfc8,

  pondWater: 0x4ea8b8,
  pondDeep: 0x2d7d90,
  waterfallFoam: 0xdff8fc,

  sunGold: 0xffd166,
  beamCore: 0xfff3b0,
  crystalCyan: 0xa8f0ff,
  fernDormant: 0x7f7554,
  fernLush: 0x38a169,
  pollenGold: 0xfacc15,

  // Ted (Older Brother — The Scientist)
  tedHair: 0x462b19,
  tedTunic: 0x2b6a4b,
  tedShirt: 0xf4ebd9,
  tedPants: 0x6e5842,
  tedPack: 0x7a4b26,
  tedRing: 0x4ade80,

  // Robin (Younger Brother — The Explorer)
  robinHair: 0xd96b27,
  robinBeanie: 0x3576c4,
  robinJacket: 0xf59e0b,
  robinPants: 0x34495e,
  robinPack: 0x8d6b48,
  robinRing: 0xfbbf24,

  skinWarm: 0xf4c7a5,
  mushroomCap: 0xe05a47,
  mushroomSpot: 0xfff8e7,
  fireflyGlow: 0xffe066
};

/* ============================================================================
 *  1. WEB AUDIO SYNTHESIZER (Cozy Marimba, Crystal Shimmer, Nature Ambience)
 * ============================================================================ */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.ambientGain = null;
    this.muted = false;
    this.started = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);
      this._startAmbience();
      this.started = true;
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    this.unlock();
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, now, 0.04);
    }
    return this.muted;
  }

  _startAmbience() {
    if (!this.ctx) return;
    // Gentle filtered pink-ish noise bed for soft breeze & pond water
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.35;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    // Slow LFO breathing like gentle wind through leaves
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 130;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0.12;

    noise.connect(filter);
    filter.connect(this.ambientGain);
    this.ambientGain.connect(this.masterGain);

    noise.start();
    lfo.start();
  }

  playKalimba(freq = 523.25, duration = 0.45, volume = 0.22, delay = 0) {
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t);

    // Warm wood/tine overtone
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2.98, t);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(volume * 0.16, t);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);

    osc1.connect(gain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + duration + 0.03);
    osc2.stop(t + 0.12);
  }

  playCrystalShimmer(step = 0) {
    this.unlock();
    if (!this.ctx) return;
    const scale = [587.33, 659.25, 783.99, 880.0, 987.77, 1174.66];
    const base = scale[step % scale.length];
    const partials = [1, 1.5, 2.01];
    partials.forEach((mult, idx) => {
      const t = this.ctx.currentTime + idx * 0.035;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * mult, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11 / (idx + 1), t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.65);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }

  playWoodMechanism() {
    this.unlock();
    if (!this.ctx) return;
    const notes = [196, 246.94, 293.66];
    notes.forEach((f, i) => {
      this.playKalimba(f, 0.24, 0.22, i * 0.07);
    });
  }

  playHop(high = false) {
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const startF = high ? 320 : 240;
    const endF = high ? 620 : 440;
    osc.frequency.setValueAtTime(startF, t);
    osc.frequency.exponentialRampToValueAtTime(endF, t + 0.16);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  playLeafBreeze() {
    this.unlock();
    if (!this.ctx) return;
    [392.0, 493.88, 587.33, 783.99].forEach((f, i) => {
      this.playKalimba(f, 0.45, 0.13, i * 0.06);
    });
  }

  playSwap(isTed) {
    this.playKalimba(isTed ? 392.0 : 523.25, 0.25, 0.15, 0);
    this.playKalimba(isTed ? 493.88 : 659.25, 0.28, 0.15, 0.05);
  }

  playOwlCoo() {
    this.unlock();
    if (!this.ctx) return;
    const notes = [
      { f1: 440, f2: 392, d: 0.22, offset: 0 },
      { f1: 415, f2: 349.23, d: 0.34, offset: 0.28 }
    ];
    notes.forEach((n) => {
      const t = this.ctx.currentTime + n.offset;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f1, t);
      osc.frequency.exponentialRampToValueAtTime(n.f2, t + n.d);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + n.d);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + n.d + 0.03);
    });
  }

  playFireflyAwaken(count = 1) {
    // Ascending pentatonic sparkle tailored to firefly #1..9
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5, 1567.98];
    const base = pentatonic[Math.max(0, Math.min(8, count - 1))];
    this.playKalimba(base, 0.55, 0.22, 0);
    this.playKalimba(base * 1.25, 0.65, 0.16, 0.09);
    this.playKalimba(base * 1.5, 0.75, 0.14, 0.18);
  }

  playDimensionUnfold() {
    const chord = [261.63, 329.63, 392.0, 493.88, 587.33, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      this.playKalimba(f, 1.1, 0.18, idx * 0.11);
    });
  }

  playBirthdayConstellation() {
    // 9-note ascending harmonic arpeggio (one chime for each year of Ted's 9th birthday!)
    const nineNotes = [
      261.63, // 1: C4
      293.66, // 2: D4
      329.63, // 3: E4
      392.00, // 4: G4
      440.00, // 5: A4
      523.25, // 6: C5
      587.33, // 7: D5
      659.25, // 8: E5
      783.99  // 9: G5
    ];
    nineNotes.forEach((freq, idx) => {
      this.playKalimba(freq, 1.35, 0.21, idx * 0.22);
      if (idx >= 5) {
        this.playKalimba(freq * 1.5, 1.4, 0.09, idx * 0.22 + 0.04);
      }
    });
    // Gentle warm resolving major-9th chord bloom
    [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((freq, idx) => {
      this.playKalimba(freq, 2.2, 0.15, 2.25 + idx * 0.06);
    });
  }
}

/* ============================================================================
 *  2. PROCEDURAL TEXTURES & STORYBOOK TOON MATERIALS
 * ============================================================================ */

function createMaterialLibrary(THREE) {
  // 4-step RGBA cel-shading gradient texture (universally compatible across WebGL1 & WebGL2)
  const gradCanvas = document.createElement('canvas');
  gradCanvas.width = 4;
  gradCanvas.height = 1;
  const gCtx = gradCanvas.getContext('2d');
  const shades = ['#5c665e', '#929c92', '#cfd6cc', '#ffffff'];
  shades.forEach((c, i) => {
    gCtx.fillStyle = c;
    gCtx.fillRect(i, 0, 1, 1);
  });
  const gradientMap = new THREE.CanvasTexture(gradCanvas);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.generateMipmaps = false;

  // Soft radial glow sprite texture for fireflies, stars, and sunbeams
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 64;
  glowCanvas.height = 64;
  const ctx = glowCanvas.getContext('2d');
  const rad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  rad.addColorStop(0, 'rgba(255, 255, 240, 1)');
  rad.addColorStop(0.35, 'rgba(255, 232, 135, 0.72)');
  rad.addColorStop(0.7, 'rgba(255, 196, 70, 0.22)');
  rad.addColorStop(1, 'rgba(255, 180, 50, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 64, 64);
  const glowTexture = new THREE.CanvasTexture(glowCanvas);

  // Cozy checkered picnic blanket texture
  const picCanvas = document.createElement('canvas');
  picCanvas.width = 128;
  picCanvas.height = 128;
  const pCtx = picCanvas.getContext('2d');
  const sq = 16;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      if ((x + y) % 2 === 0) {
        pCtx.fillStyle = '#fdf6e2';
      } else {
        pCtx.fillStyle = (x % 2 === 0) ? '#d9534f' : '#e47a75';
      }
      pCtx.fillRect(x * sq, y * sq, sq, sq);
    }
  }
  const picnicTexture = new THREE.CanvasTexture(picCanvas);
  picnicTexture.colorSpace = THREE.SRGBColorSpace;

  function toon(color, opts = {}) {
    return new THREE.MeshToonMaterial({
      color,
      gradientMap,
      ...opts
    });
  }

  function standard(color, opts = {}) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.78,
      metalness: opts.metalness ?? 0.06,
      flatShading: opts.flatShading ?? true,
      ...opts
    });
  }

  return { gradientMap, glowTexture, picnicTexture, toon, standard };
}

/* ============================================================================
 *  3. PROCEDURAL CHARACTER & CREATURE BUILDERS (Ted, Robin, Owl, Beetle)
 * ============================================================================ */

function createBrotherRig(THREE, mats, who) {
  const isTed = who === 'ted';
  const root = new THREE.Group();
  root.name = who;

  const bodyScale = isTed ? 1.06 : 0.86;
  const visual = new THREE.Group();
  visual.scale.setScalar(bodyScale);
  root.add(visual);

  // Soft glowing indicator ring beneath feet
  const ringGroup = new THREE.Group();
  ringGroup.position.y = 0.03;
  root.add(ringGroup);

  const ringColor = isTed ? COLORS.tedRing : COLORS.robinRing;
  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.34, 0.48, 28),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  innerRing.rotation.x = -Math.PI / 2;
  ringGroup.add(innerRing);

  const outerHalo = new THREE.Mesh(
    new THREE.CircleGeometry(0.56, 24),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  outerHalo.rotation.x = -Math.PI / 2;
  outerHalo.position.y = -0.005;
  ringGroup.add(outerHalo);

  // Legs & Boots
  const legMat = mats.toon(isTed ? COLORS.tedPants : COLORS.robinPants);
  const bootMat = mats.toon(COLORS.woodDark);

  function makeLeg(xOffset) {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.34, 0);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.16, 4, 8), legMat);
    shin.position.y = -0.11;
    shin.castShadow = true;
    pivot.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.22), bootMat);
    boot.position.set(0, -0.25, 0.03);
    boot.castShadow = true;
    pivot.add(boot);
    return pivot;
  }

  const leftLeg = makeLeg(-0.12);
  const rightLeg = makeLeg(0.12);
  visual.add(leftLeg, rightLeg);

  // Torso (Ted: forest-green explorer vest over cream shirt; Robin: warm amber jacket)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.56;
  visual.add(torsoGroup);

  const mainCoatColor = isTed ? COLORS.tedTunic : COLORS.robinJacket;
  const torsoMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.25, 0.44, 12),
    mats.toon(mainCoatColor)
  );
  torsoMesh.castShadow = true;
  torsoGroup.add(torsoMesh);

  if (isTed) {
    // Cream shirt collar & brass explorer buttons
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.18, 0.1, 10),
      mats.toon(COLORS.tedShirt)
    );
    collar.position.y = 0.2;
    torsoGroup.add(collar);

    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.1, 0.05),
      mats.toon(0x1f4f37)
    );
    pocket.position.set(0.09, 0.04, 0.21);
    torsoGroup.add(pocket);
  } else {
    // Cozy wooden toggle buttons on Robin's yellow/amber jacket
    for (let b = -1; b <= 1; b += 2) {
      const toggle = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.035, 0.05),
        mats.toon(COLORS.woodDark)
      );
      toggle.position.set(0, b * 0.08, 0.23);
      torsoGroup.add(toggle);
    }
  }

  // Small Explorer Backpack
  const packGroup = new THREE.Group();
  packGroup.position.set(0, 0.03, -0.22);
  const packMat = mats.toon(isTed ? COLORS.tedPack : COLORS.robinPack);
  const packBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.18), packMat);
  packBody.castShadow = true;
  packGroup.add(packBody);
  const packFlap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.31, 8),
    mats.toon(COLORS.woodDark)
  );
  packFlap.rotation.z = Math.PI / 2;
  packFlap.position.set(0, 0.15, 0);
  packGroup.add(packFlap);
  torsoGroup.add(packGroup);

  // Arms
  const sleeveMat = mats.toon(isTed ? COLORS.tedShirt : COLORS.robinJacket);
  const skinMat = mats.toon(COLORS.skinWarm);

  function makeArm(xOffset) {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.16, 0);
    const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.18, 4, 8), sleeveMat);
    armMesh.position.y = -0.11;
    armMesh.castShadow = true;
    pivot.add(armMesh);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), skinMat);
    hand.position.y = -0.23;
    pivot.add(hand);
    return pivot;
  }

  const leftArm = makeArm(-0.27);
  const rightArm = makeArm(0.27);
  torsoGroup.add(leftArm, rightArm);

  // Held Item Anchor (for Robin's glowing seed)
  const carryAnchor = new THREE.Group();
  carryAnchor.position.set(0, -0.05, 0.34);
  torsoGroup.add(carryAnchor);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.44;
  torsoGroup.add(headGroup);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Eyes & Friendly Smile
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e242b });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
  leftEye.position.set(-0.085, 0.02, 0.215);
  rightEye.position.set(0.085, 0.02, 0.215);
  headGroup.add(leftEye, rightEye);

  // Rosy cheeks
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xef9a8a, transparent: true, opacity: 0.65 });
  const leftCheek = new THREE.Mesh(new THREE.CircleGeometry(0.036, 10), cheekMat);
  const rightCheek = new THREE.Mesh(new THREE.CircleGeometry(0.036, 10), cheekMat);
  leftCheek.position.set(-0.13, -0.03, 0.22);
  leftCheek.rotation.y = -0.35;
  rightCheek.position.set(0.13, -0.03, 0.22);
  rightCheek.rotation.y = 0.35;
  headGroup.add(leftCheek, rightCheek);

  if (isTed) {
    // TED: Slightly darker brown hair + rather large round glasses!
    const hairMat = mats.toon(COLORS.tedHair);
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.258, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    hairCap.rotation.x = -0.18;
    hairCap.position.y = 0.02;
    hairCap.castShadow = true;
    headGroup.add(hairCap);

    // Swept explorer hair tufts
    const tuft1 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 7), hairMat);
    tuft1.position.set(-0.08, 0.19, 0.17);
    tuft1.rotation.set(0.7, 0.2, 0.45);
    const tuft2 = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.15, 7), hairMat);
    tuft2.position.set(0.06, 0.21, 0.16);
    tuft2.rotation.set(0.65, -0.2, -0.35);
    headGroup.add(tuft1, tuft2);

    // Rather large round glasses (prominently visible from front, top-down, and 3D!)
    const frameMat = mats.standard(0x2b2520, { roughness: 0.35, metalness: 0.45 });
    const lensMat = new THREE.MeshBasicMaterial({
      color: 0xdff7ff,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide
    });

    const glassesGroup = new THREE.Group();
    glassesGroup.position.set(0, 0.025, 0.228);

    [-0.098, 0.098].forEach((gx) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.014, 10, 22), frameMat);
      rim.position.x = gx;
      glassesGroup.add(rim);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.072, 18), lensMat);
      lens.position.set(gx, 0, 0.002);
      glassesGroup.add(lens);
    });

    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.05, 6), frameMat);
    bridge.rotation.z = Math.PI / 2;
    glassesGroup.add(bridge);

    // Temple arms going back toward ears
    [-0.172, 0.172].forEach((tx) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.14), frameMat);
      arm.position.set(tx, 0, -0.065);
      glassesGroup.add(arm);
    });

    headGroup.add(glassesGroup);
  } else {
    // ROBIN: Lighter gingery hair peeking out + cozy blue knit beanie!
    const gingerMat = mats.toon(COLORS.robinHair);

    // Gingery bangs & side tufts peeking warmly below the beanie cuff
    const bangPositions = [
      { x: -0.11, y: 0.10, z: 0.20, rz: 0.35 },
      { x: -0.02, y: 0.11, z: 0.22, rz: 0.12 },
      { x: 0.09, y: 0.10, z: 0.20, rz: -0.3 },
      { x: -0.21, y: 0.04, z: 0.07, rz: 0.5 },
      { x: 0.21, y: 0.04, z: 0.07, rz: -0.5 },
      { x: 0, y: 0.03, z: -0.22, rz: 0 }
    ];
    bangPositions.forEach((bp) => {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), gingerMat);
      tuft.scale.set(1.1, 0.75, 0.9);
      tuft.position.set(bp.x, bp.y, bp.z);
      tuft.rotation.z = bp.rz;
      headGroup.add(tuft);
    });

    // Cozy blue knit beanie
    const beanieMat = mats.toon(COLORS.robinBeanie);
    const cuffMat = mats.toon(0x285e9e);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.055, 10, 22), cuffMat);
    cuff.rotation.x = Math.PI / 2 - 0.18;
    cuff.position.set(0, 0.13, -0.02);
    cuff.castShadow = true;
    headGroup.add(cuff);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.242, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      beanieMat
    );
    dome.rotation.x = -0.18;
    dome.position.set(0, 0.11, -0.02);
    dome.castShadow = true;
    headGroup.add(dome);

    const pomPom = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), mats.toon(0xe8f1fc));
    pomPom.position.set(0, 0.36, -0.07);
    headGroup.add(pomPom);
  }

  return {
    id: who,
    isTed,
    root,
    visual,
    torsoGroup,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    innerRing,
    outerHalo,
    carryAnchor,
    bodyScale,
    // Dynamic kinematic state
    pos: new THREE.Vector3(0, 0, 0),
    lastSafePos: new THREE.Vector3(0, 0, 0),
    facing: 0,
    walkPhase: 0,
    isMoving: false,
    hopOffset: 0,
    squeezeScale: 1,
    actionAnim: null, // For climbing ladders, leaf breeze float-back, mushroom bounce, cave crawl
    carryingSeed: false
  };
}

function createOwlRig(THREE, mats) {
  const owl = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.22, 0.22, 6, 12),
    mats.toon(0x8d6e53)
  );
  body.position.y = 0.34;
  body.castShadow = true;
  owl.add(body);

  const belly = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 10),
    mats.toon(0xe6d5b8)
  );
  belly.scale.set(0.95, 1.15, 0.6);
  belly.position.set(0, 0.3, 0.12);
  owl.add(belly);

  const head = new THREE.Group();
  head.position.y = 0.56;
  owl.add(head);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), mats.toon(0x8d6e53));
  head.add(headMesh);

  // Ear tufts
  [-0.13, 0.13].forEach((ex, i) => {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 6), mats.toon(0x6d5038));
    tuft.position.set(ex, 0.17, 0);
    tuft.rotation.z = i === 0 ? 0.35 : -0.35;
    head.add(tuft);
  });

  // Big golden owl eyes
  [-0.075, 0.075].forEach((ex) => {
    const ring = new THREE.Mesh(new THREE.CircleGeometry(0.068, 12), mats.toon(0xfef3c7));
    ring.position.set(ex, 0.02, 0.185);
    head.add(ring);
    const pupil = new THREE.Mesh(
      new THREE.CircleGeometry(0.036, 10),
      new THREE.MeshBasicMaterial({ color: 0x1c1917 })
    );
    pupil.position.set(ex, 0.02, 0.19);
    head.add(pupil);
  });

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.09, 6), mats.toon(0xf59e0b));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.03, 0.21);
  head.add(beak);

  owl.userData.head = head;
  return owl;
}

function createBeetleRig(THREE, mats) {
  const group = new THREE.Group();
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    mats.toon(0x3f6a4e)
  );
  shell.scale.set(1.25, 0.95, 1.0);
  shell.castShadow = true;
  group.add(shell);

  // Moss tufts on the beetle's back
  [-0.18, 0.12].forEach((mx, idx) => {
    const moss = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.16 - idx * 0.03),
      mats.toon(COLORS.mossLight)
    );
    moss.position.set(mx, 0.48, idx === 0 ? 0.08 : -0.08);
    group.add(moss);
  });

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mats.toon(0x2a4434));
  head.position.set(-0.62, 0.18, 0);
  group.add(head);

  group.userData.shell = shell;
  return group;
}

function createFireflyEntity(THREE, mats, index) {
  const group = new THREE.Group();

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xfffbeb })
  );
  group.add(core);

  // Tiny translucent wings
  const wingMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide
  });
  const leftWing = new THREE.Mesh(new THREE.CircleGeometry(0.1, 8), wingMat);
  leftWing.scale.set(1.4, 0.7, 1);
  leftWing.position.set(-0.1, 0.07, 0);
  const rightWing = leftWing.clone();
  rightWing.position.set(0.1, 0.07, 0);
  group.add(leftWing, rightWing);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.glowTexture,
      color: COLORS.fireflyGlow,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  halo.scale.setScalar(0.95);
  group.add(halo);

  return {
    index,
    group,
    core,
    leftWing,
    rightWing,
    halo,
    awakened: false,
    hiddenInCave: false,
    hiddenInArch: false,
    hiddenInBasket: false,
    isSummitNinth: false,
    homePos: new THREE.Vector3(),
    currentPos: new THREE.Vector3(),
    constellationPos: new THREE.Vector3(),
    orbitPhase: index * ((Math.PI * 2) / 8)
  };
}

/* ============================================================================
 *  4. CONTINUOUS MULTI-DIMENSIONAL WORLD BUILDER (1D Line -> 2D Plane -> 3D Island)
 * ============================================================================ */

function buildWorld(THREE, scene, mats) {
  const world = {
    props1D: new THREE.Group(),
    backdrop1D: new THREE.Group(),
    plane2D: new THREE.Group(),
    extrude3D: new THREE.Group(),
    underIsland3D: new THREE.Group(),
    beamsGroup: new THREE.Group(),
    constellationGroup: new THREE.Group()
  };

  scene.add(
    world.plane2D,
    world.underIsland3D,
    world.extrude3D,
    world.props1D,
    world.backdrop1D,
    world.beamsGroup,
    world.constellationGroup
  );

  // ---------- Sky Dome (Golden Hour -> Starry Twilight) ----------
  const skyGeo = new THREE.SphereGeometry(120, 28, 20);
  const posAttr = skyGeo.attributes.position;
  const skyColors = new Float32Array(posAttr.count * 3);
  skyGeo.setAttribute('color', new THREE.BufferAttribute(skyColors, 3));
  const skyMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    depthWrite: false
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  const cTopDay = new THREE.Color(COLORS.skyDayTop);
  const cHorDay = new THREE.Color(COLORS.skyDayHorizon);
  const cTopNight = new THREE.Color(COLORS.skyNightTop);
  const cHorNight = new THREE.Color(COLORS.skyNightHorizon);
  const tmpTop = new THREE.Color();
  const tmpHor = new THREE.Color();
  const tmpCol = new THREE.Color();

  world.updateSky = (nightMix) => {
    tmpTop.copy(cTopDay).lerp(cTopNight, nightMix);
    tmpHor.copy(cHorDay).lerp(cHorNight, nightMix);
    for (let i = 0; i < posAttr.count; i++) {
      const y = posAttr.getY(i);
      const t = Math.max(0, Math.min(1, (y + 15) / 95));
      tmpCol.copy(tmpHor).lerp(tmpTop, Math.pow(t, 0.72));
      skyColors[i * 3] = tmpCol.r;
      skyColors[i * 3 + 1] = tmpCol.g;
      skyColors[i * 3 + 2] = tmpCol.b;
    }
    skyGeo.attributes.color.needsUpdate = true;
  };
  world.updateSky(0);

  // ---------- Starry Sky Points (Fades in during Birthday Finale) ----------
  const starCount = 420;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.12 + Math.random() * 0.88);
    const r = 82 + Math.random() * 24;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    size: 1.45,
    map: mats.glowTexture,
    color: 0xfff8dc,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);
  world.starMat = starMat;
  world.stars = stars;

  // ---------- Ambient Forest Pollen / Firefly Motes ----------
  const moteCount = 110;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 20;
    motePos[i * 3 + 1] = 0.4 + Math.random() * 7.5;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 18;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    size: 0.36,
    map: mats.glowTexture,
    color: 0xffe58f,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);
  world.motes = motes;

  // ---------- Warm Storybook Lighting ----------
  const hemiLight = new THREE.HemisphereLight(0xfff5d6, 0x355c42, 1.05);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffe7b3, 1.55);
  sunLight.position.set(-14, 24, 16);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 64;
  const d = 13;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0012;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x9be2f2, 0.42);
  fillLight.position.set(14, 10, -12);
  scene.add(fillLight);

  world.hemiLight = hemiLight;
  world.sunLight = sunLight;
  world.fillLight = fillLight;

  // ---------- Helper: Stylized Low-Poly Tree ----------
  function makeTree(scale = 1, pine = true) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14 * scale, 0.22 * scale, 0.9 * scale, 7),
      mats.toon(COLORS.woodWarm)
    );
    trunk.position.y = 0.45 * scale;
    trunk.castShadow = true;
    g.add(trunk);

    if (pine) {
      const tiers = [
        { y: 1.15, r: 0.72, h: 1.05, c: COLORS.mossDark },
        { y: 1.72, r: 0.56, h: 0.92, c: COLORS.mossMid },
        { y: 2.22, r: 0.38, h: 0.78, c: COLORS.mossLight }
      ];
      tiers.forEach((t) => {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(t.r * scale, t.h * scale, 8),
          mats.toon(t.c)
        );
        cone.position.y = t.y * scale;
        cone.castShadow = true;
        g.add(cone);
      });
    } else {
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.75 * scale, 1),
        mats.toon(COLORS.mossLight)
      );
      crown.position.y = 1.35 * scale;
      crown.castShadow = true;
      g.add(crown);
    }
    return g;
  }

  // ---------- Helper: Botanical Fern (Dormant -> Lush Blooming with Golden Pollen) ----------
  function makeFern() {
    const group = new THREE.Group();
    const fronds = [];
    const frondMat = mats.toon(COLORS.fernDormant);

    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      const pivot = new THREE.Group();
      pivot.rotation.y = angle;

      const blade = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.85, 5),
        frondMat
      );
      blade.scale.set(1, 1, 0.35);
      blade.position.set(0, 0.38, 0.18);
      blade.rotation.x = 0.35; // Curled inward while dormant
      blade.castShadow = true;
      pivot.add(blade);
      group.add(pivot);
      fronds.push(blade);
    }

    const coreBud = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      mats.toon(0x9a8c5c)
    );
    coreBud.position.y = 0.18;
    group.add(coreBud);

    const glowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.glowTexture,
        color: COLORS.pollenGold,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    glowSprite.position.y = 0.55;
    glowSprite.scale.setScalar(1.6);
    group.add(glowSprite);

    return { group, fronds, frondMat, coreBud, glowSprite, bloomed: false, bloomProgress: 0 };
  }

  // ---------- Helper: Floating Safety Leaf Carrier ----------
  const leafCarrier = new THREE.Group();
  const leafShapeMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 0.06, 12),
    mats.toon(0x52b788)
  );
  leafShapeMesh.scale.set(1.25, 1, 0.82);
  leafCarrier.add(leafShapeMesh);
  const leafGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.glowTexture,
      color: 0xa7f3d0,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  leafGlow.scale.setScalar(1.9);
  leafCarrier.add(leafGlow);
  leafCarrier.visible = false;
  scene.add(leafCarrier);
  world.leafCarrier = leafCarrier;

  // =========================================================================
  //  BASE 2D ISLAND MEADOW, POND & STREAM (Shared across 1D, 2D & 3D)
  // =========================================================================

  // Main mossy island top disc
  const meadow = new THREE.Mesh(
    new THREE.CylinderGeometry(9.6, 9.3, 0.5, 36),
    mats.toon(COLORS.mossMid)
  );
  meadow.position.y = -0.25;
  meadow.receiveShadow = true;
  world.plane2D.add(meadow);

  // Warm sunlit grass path along the 1D Southern Bank (z = 6.2)
  const bankStrip = new THREE.Mesh(
    new THREE.BoxGeometry(18.4, 0.08, 1.5),
    mats.toon(0x7ab36e)
  );
  bankStrip.position.set(0, 0.01, 6.2);
  bankStrip.receiveShadow = true;
  world.plane2D.add(bankStrip);

  // Central Sunlit Pond Surface
  const pondMat = new THREE.MeshStandardMaterial({
    color: COLORS.pondWater,
    roughness: 0.18,
    metalness: 0.12,
    transparent: true,
    opacity: 0.88
  });
  const pondMesh = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.12, 6.6), pondMat);
  pondMesh.position.set(0.5, -0.02, -0.2);
  pondMesh.receiveShadow = true;
  world.plane2D.add(pondMesh);
  world.pondMesh = pondMesh;

  // Grassy Shoreline Banks framing the pond cleanly
  const northShore = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.14, 3.2), mats.toon(COLORS.mossLight));
  northShore.position.set(3.4, 0.01, -5.4);
  northShore.receiveShadow = true;
  world.plane2D.add(northShore);

  const neGroveFloor = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 2.5), mats.toon(COLORS.mossLight));
  neGroveFloor.position.set(5.9, 0.01, -3.1);
  neGroveFloor.receiveShadow = true;
  world.plane2D.add(neGroveFloor);

  const swBankFloor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 8.6), mats.toon(COLORS.mossLight));
  swBankFloor.position.set(-7.1, 0.01, 2.9);
  swBankFloor.receiveShadow = true;
  world.plane2D.add(swBankFloor);

  // Winding Northwest Stream leading into sluice
  const upperStream = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.1, 0.9), pondMat);
  upperStream.position.set(-6.4, 0.02, 2.5);
  world.plane2D.add(upperStream);

  // Diverted Stream Branch to Fern 1 (grows when sluice pulled!)
  const divertedStream = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.11, 2.4),
    new THREE.MeshBasicMaterial({ color: 0x67d5e8, transparent: true, opacity: 0.88 })
  );
  divertedStream.position.set(-7.5, 0.03, 1.35);
  divertedStream.scale.set(1, 1, 0.01);
  divertedStream.visible = false;
  world.plane2D.add(divertedStream);
  world.divertedStream = divertedStream;

  // =========================================================================
  //  LEVEL 1 PROPS (1D: The Line — along z = 6.2)
  // =========================================================================

  // Cozy Forest Silhouette Backdrop Curtain behind z = 4.7 during Level 1
  const backdropMat1 = new THREE.MeshBasicMaterial({ color: 0x132a1f, transparent: true, opacity: 1 });
  const backdropMat2 = new THREE.MeshBasicMaterial({ color: 0x1d3d2d, transparent: true, opacity: 1 });
  const backdropWall = new THREE.Mesh(new THREE.PlaneGeometry(36, 16), backdropMat1);
  backdropWall.position.set(0, 5.5, 4.4);
  world.backdrop1D.add(backdropWall);

  const silhouetteMaterials = [backdropMat1, backdropMat2];
  for (let i = -11; i <= 11; i += 1.6) {
    const h = 3.5 + Math.abs(Math.sin(i * 1.3)) * 3.4;
    const silCone = new THREE.Mesh(new THREE.ConeGeometry(1.25, h, 7), backdropMat2);
    silCone.position.set(i, h * 0.5, 4.75);
    world.backdrop1D.add(silCone);
  }
  world.silhouetteMaterials = silhouetteMaterials;

  // Far-Left Ancient Sunbeam Root Arch (x = -9.3, z = 6.2)
  const sunOrigin1D = new THREE.Group();
  sunOrigin1D.position.set(-9.3, 0, 6.2);
  const rootPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 2.5, 8), mats.toon(COLORS.woodDark));
  rootPillar.position.y = 1.25;
  sunOrigin1D.add(rootPillar);
  const sunAperture = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 12, 12),
    new THREE.MeshBasicMaterial({ color: COLORS.beamCore })
  );
  sunAperture.position.set(0.25, 1.05, 0);
  sunOrigin1D.add(sunAperture);
  world.props1D.add(sunOrigin1D);

  // Glowing Seed Cradle & Seed (x = -7.5, z = 6.2)
  const seedPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.46, 0.22, 10),
    mats.toon(COLORS.woodWarm)
  );
  seedPedestal.position.set(-7.5, 0.11, 6.2);
  world.props1D.add(seedPedestal);

  const glowingSeed = new THREE.Group();
  const seedBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe066 })
  );
  seedBody.scale.set(0.85, 1.2, 0.85);
  glowingSeed.add(seedBody);
  const seedCap = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.14, 10),
    mats.toon(COLORS.woodWarm)
  );
  seedCap.position.y = 0.16;
  glowingSeed.add(seedCap);
  const seedHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.glowTexture,
      color: COLORS.sunGold,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  seedHalo.scale.setScalar(1.1);
  glowingSeed.add(seedHalo);
  glowingSeed.position.set(-7.5, 0.42, 6.2);
  scene.add(glowingSeed);
  world.glowingSeed = glowingSeed;

  // Sliding Crystal Prism on Wooden Rail (x around -4.2 to -2.8, z = 6.2)
  const prismTrack = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.09, 0.46),
    mats.toon(COLORS.woodDark)
  );
  prismTrack.position.set(-3.5, 0.05, 6.2);
  world.props1D.add(prismTrack);

  const prism1D = new THREE.Group();
  prism1D.position.set(-4.2, 0, 6.2);
  const prismBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.38, 0.45, 8),
    mats.toon(COLORS.woodWarm)
  );
  prismBase.position.y = 0.24;
  prism1D.add(prismBase);

  const crystalMat = new THREE.MeshStandardMaterial({
    color: COLORS.crystalCyan,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.32,
    roughness: 0.12,
    metalness: 0.15,
    transparent: true,
    opacity: 0.88,
    flatShading: true
  });
  const prismCrystal1D = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), crystalMat);
  prismCrystal1D.scale.set(0.85, 1.3, 0.85);
  prismCrystal1D.position.y = 1.02;
  prism1D.add(prismCrystal1D);
  world.props1D.add(prism1D);
  world.prism1D = prism1D;
  world.prismCrystal1D = prismCrystal1D;

  // Sleeping Mossy Beetle & Low Bramble Arch with Canopy Dewdrop Lens (x = 0.6, z = 6.2)
  const beetle = createBeetleRig(THREE, mats);
  beetle.position.set(0.6, 0.04, 6.2);
  world.props1D.add(beetle);
  world.beetle = beetle;

  const brambleArch = new THREE.Group();
  brambleArch.position.set(0.6, 0, 6.2);
  const archTorus = new THREE.Mesh(
    new THREE.TorusGeometry(1.32, 0.16, 8, 18, Math.PI),
    mats.toon(COLORS.woodDark)
  );
  archTorus.position.y = 1.12;
  brambleArch.add(archTorus);

  // Dewdrop crystal at crown of bramble arch (y = 2.48) to bend refracted beam cleanly over beetle
  const archDewdrop = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), crystalMat);
  archDewdrop.position.y = 2.48;
  brambleArch.add(archDewdrop);
  world.props1D.add(brambleArch);

  // Glowing Soil Patch & Sprouting Vine (x = 6.0, z = 6.2)
  const soilPatch = new THREE.Group();
  soilPatch.position.set(6.0, 0, 6.2);
  const soilMound = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.68, 0.16, 14),
    mats.toon(COLORS.soilRich)
  );
  soilMound.position.y = 0.08;
  soilPatch.add(soilMound);

  const soilRing = new THREE.Mesh(
    new THREE.RingGeometry(0.54, 0.68, 22),
    new THREE.MeshBasicMaterial({
      color: COLORS.sunGold,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide
    })
  );
  soilRing.rotation.x = -Math.PI / 2;
  soilRing.position.y = 0.04;
  soilPatch.add(soilRing);

  // Sprouting Glowing Vine (scales up when sunbeam hits planted seed!)
  const vineGroup = new THREE.Group();
  const vineCurvePoints = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    vineCurvePoints.push(
      new THREE.Vector3(Math.sin(t * Math.PI * 3) * 0.25, t * 3.1, Math.cos(t * Math.PI * 3) * 0.25)
    );
  }
  const vineCurve = new THREE.CatmullRomCurve3(vineCurvePoints);
  const vineStem = new THREE.Mesh(
    new THREE.TubeGeometry(vineCurve, 24, 0.11, 8, false),
    mats.toon(0x4ade80)
  );
  vineGroup.add(vineStem);
  for (let i = 1; i <= 5; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.48, 5), mats.toon(0x86efac));
    leaf.position.copy(vineCurve.getPoint(i / 6));
    leaf.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.9;
    vineGroup.add(leaf);
  }
  vineGroup.scale.set(0.01, 0.01, 0.01);
  vineGroup.visible = false;
  soilPatch.add(vineGroup);

  world.props1D.add(soilPatch);
  world.soilPatch = soilPatch;
  world.vineGroup = vineGroup;
  world.soilRing = soilRing;

  // =========================================================================
  //  LEVEL 2 PROPS (2D: The Plane — Sluice, Log, Lilypads, Hollow Trunk, Mirrors, 3 Ferns)
  // =========================================================================

  // 1. Heavy Wooden Sluice Lever (-6.8, 0, +3.6) & Sluice Gate (-6.8, 0, +2.5)
  const sluiceGroup = new THREE.Group();
  sluiceGroup.position.set(-6.8, 0, 3.6);
  const leverBase = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.24, 0.5), mats.toon(COLORS.cliffStone));
  leverBase.position.y = 0.12;
  sluiceGroup.add(leverBase);

  const leverPivot = new THREE.Group();
  leverPivot.position.y = 0.22;
  leverPivot.rotation.z = 0.48; // Tilted right initially
  const leverStick = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.05, 8), mats.toon(COLORS.woodWarm));
  leverStick.position.y = 0.5;
  leverPivot.add(leverStick);
  const leverHandle = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), mats.toon(0xd97706));
  leverHandle.position.y = 1.02;
  leverPivot.add(leverHandle);
  sluiceGroup.add(leverPivot);
  world.plane2D.add(sluiceGroup);
  world.sluiceLeverPivot = leverPivot;

  const sluiceGate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.18), mats.toon(COLORS.woodDark));
  sluiceGate.position.set(-6.8, 0.35, 2.5);
  world.plane2D.add(sluiceGate);
  world.sluiceGate = sluiceGate;

  // Floating Mossy Log Bridge
  const logBridge = new THREE.Group();
  const logCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.48, 5.2, 12),
    mats.toon(COLORS.woodWarm)
  );
  logCyl.rotation.x = Math.PI / 2;
  logCyl.scale.set(1.15, 0.55, 1);
  logCyl.receiveShadow = true;
  logCyl.castShadow = true;
  logBridge.add(logCyl);
  const logMoss = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 4.7), mats.toon(COLORS.mossLight));
  logMoss.position.y = 0.24;
  logBridge.add(logMoss);
  logBridge.position.set(-3.8, -0.05, 2.1);
  logBridge.rotation.y = 0.45;
  world.plane2D.add(logBridge);
  world.logBridge = logBridge;

  // Mid-Pond Mossy Islet (-2.2, 0, -2.8)
  const midIslet = new THREE.Mesh(
    new THREE.CylinderGeometry(1.52, 1.65, 0.24, 18),
    mats.toon(COLORS.mossLight)
  );
  midIslet.position.set(-2.2, 0.02, -2.8);
  midIslet.receiveShadow = true;
  world.plane2D.add(midIslet);

  // 3 Fragile Lilypads leading east across northern water
  const lilypads = [];
  [-0.5, 1.0, 2.5].forEach((lx, idx) => {
    const padGroup = new THREE.Group();
    padGroup.position.set(lx, 0.05, -3.1 + (idx % 2 === 0 ? 0.06 : -0.08));
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.06, 16, 1, false, 0.25, Math.PI * 1.85),
      mats.toon(0x52b788)
    );
    padGroup.add(pad);
    if (idx === 1) {
      const lotus = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 7), mats.toon(0xf4a2b8));
      lotus.position.set(0.22, 0.12, -0.18);
      padGroup.add(lotus);
    }
    world.plane2D.add(padGroup);
    lilypads.push(padGroup);
  });
  world.lilypads = lilypads;

  // Fallen Hollow Tree Trunk (+5.8, 0, -4.45) — Robin can squeeze through!
  const hollowTrunk = new THREE.Group();
  hollowTrunk.position.set(5.8, 0, -4.45);
  // Outer bark arch
  const outerBark = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.72, 1.65, 14, 1, true),
    mats.toon(COLORS.woodDark, { side: THREE.DoubleSide })
  );
  outerBark.rotation.x = Math.PI / 2;
  outerBark.position.y = 0.46;
  outerBark.castShadow = true;
  hollowTrunk.add(outerBark);

  // Flanking rocks/brambles so only the hollow log tunnel crosses into the northern alcove
  [-1.3, 1.3].forEach((rx) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), mats.toon(COLORS.cliffStone));
    rock.position.set(rx, 0.45, 0);
    rock.castShadow = true;
    hollowTrunk.add(rock);
  });
  world.plane2D.add(hollowTrunk);
  world.hollowTrunk = hollowTrunk;

  // Mossy Stone Switch (+6.8, 0, -5.9)
  const stoneSwitch2D = new THREE.Group();
  stoneSwitch2D.position.set(6.8, 0, -5.9);
  const swRim = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.14, 16), mats.toon(COLORS.cliffStone));
  swRim.position.y = 0.07;
  stoneSwitch2D.add(swRim);
  const swPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 0.18, 16),
    mats.toon(COLORS.robinRing)
  );
  swPlate.position.y = 0.15;
  stoneSwitch2D.add(swPlate);
  world.plane2D.add(stoneSwitch2D);
  world.stoneSwitchPlate2D = swPlate;

  // Sun-Crystal Pillar for Level 2 Optics (-0.6, 0, +4.8)
  const sunPillar2D = new THREE.Group();
  sunPillar2D.position.set(-0.6, 0, 4.8);
  const pillarStone = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.95, 8), mats.toon(COLORS.cliffWarm));
  pillarStone.position.y = 0.47;
  sunPillar2D.add(pillarStone);
  const pillarOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.26, 0),
    new THREE.MeshBasicMaterial({ color: COLORS.beamCore })
  );
  pillarOrb.position.y = 1.08;
  sunPillar2D.add(pillarOrb);
  world.plane2D.add(sunPillar2D);

  // Helper: Rotatable Botanical Leaf-Mirror
  function makeLeafMirror(x, z) {
    const root = new THREE.Group();
    root.position.set(x, 0, z);

    const outcrop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.95, 0.22, 14),
      mats.toon(COLORS.cliffStone)
    );
    outcrop.position.y = 0.06;
    outcrop.receiveShadow = true;
    root.add(outcrop);

    const turret = new THREE.Group();
    turret.position.y = 0.18;
    root.add(turret);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.65, 8), mats.toon(COLORS.woodWarm));
    stem.position.y = 0.32;
    turret.add(stem);

    // Flat double-sided golden leaf-mirror blade (aligned in local X-Y plane, normal along local Z)
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.72, 0.1), mats.toon(0x3f7d58));
    frame.position.y = 0.82;
    frame.castShadow = true;
    turret.add(frame);

    const reflectiveFace = new THREE.Mesh(
      new THREE.BoxGeometry(0.94, 0.58, 0.13),
      new THREE.MeshStandardMaterial({
        color: 0xffe885,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.28,
        roughness: 0.1,
        metalness: 0.75
      })
    );
    reflectiveFace.position.y = 0.82;
    turret.add(reflectiveFace);

    return { root, turret };
  }

  // Leaf-Mirror #1 (-0.6, 0, +0.6) + Stepping stones to Southern Bank
  const mirror1 = makeLeafMirror(-0.6, 0.6);
  world.plane2D.add(mirror1.root);
  world.mirror1 = mirror1;

  [1.7, 2.55].forEach((sz) => {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.16, 10), mats.toon(COLORS.cliffStone));
    step.position.set(-0.6, 0.03, sz);
    world.plane2D.add(step);
  });

  // Leaf-Mirror #2 (+2.6, 0, +0.6) — Starts sunken until Robin presses Mossy Stone Switch!
  const mirror2Group = new THREE.Group();
  const mirror2 = makeLeafMirror(2.6, 0.6);
  mirror2Group.add(mirror2.root);
  [1.7, 2.55].forEach((sz) => {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.16, 10), mats.toon(COLORS.cliffStone));
    step.position.set(2.6, 0.03, sz);
    mirror2Group.add(step);
  });
  mirror2Group.position.y = -0.95; // Submerged initially
  world.plane2D.add(mirror2Group);
  world.mirror2 = mirror2;
  world.mirror2Group = mirror2Group;

  // 3 Dormant Ferns in Level 2
  const fern1 = makeFern();
  fern1.group.position.set(-7.8, 0.06, 0.4);
  world.plane2D.add(fern1.group);

  const fern2 = makeFern();
  fern2.group.position.set(5.0, 0.06, -6.1);
  world.plane2D.add(fern2.group);

  // Mossy rock pedestal for Fern 3 in the pond (+2.6, 0, -2.1)
  const fern3Rock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 1.0, 0.25, 12),
    mats.toon(COLORS.mossLight)
  );
  fern3Rock.position.set(2.6, 0.05, -2.1);
  world.plane2D.add(fern3Rock);

  const fern3 = makeFern();
  fern3.group.position.set(2.6, 0.16, -2.1);
  world.plane2D.add(fern3.group);

  world.ferns = [fern1, fern2, fern3];

  // =========================================================================
  //  LEVEL 3 EXTRUDABLE 3D FLOATING ISLAND DIORAMA
  //  (Flattened in 2D; extrudes upward into full 3D Volume on Level 2 completion!)
  // =========================================================================

  // Floating Rocky Underside Root-Cone
  const underCone1 = new THREE.Mesh(
    new THREE.ConeGeometry(9.2, 6.2, 14),
    mats.standard(COLORS.cliffWarm, { roughness: 0.9 })
  );
  underCone1.rotation.x = Math.PI;
  underCone1.position.y = -3.35;
  world.underIsland3D.add(underCone1);

  const underCone2 = new THREE.Mesh(
    new THREE.ConeGeometry(5.5, 4.4, 10),
    mats.standard(COLORS.woodDark, { roughness: 0.92 })
  );
  underCone2.rotation.x = Math.PI;
  underCone2.position.set(1.2, -5.2, -0.8);
  world.underIsland3D.add(underCone2);
  world.underIsland3D.scale.y = 0.02;
  world.underIsland3D.visible = false;

  // Helper to build a mossy-topped cliff block
  function makeTerraceBlock(x, z, w, h, d, topColor = COLORS.mossLight) {
    const g = new THREE.Group();
    const rock = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.toon(COLORS.cliffStone));
    rock.position.y = h * 0.5;
    rock.castShadow = true;
    rock.receiveShadow = true;
    g.add(rock);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.18, d + 0.14), mats.toon(topColor));
    cap.position.y = h - 0.05;
    cap.receiveShadow = true;
    g.add(cap);

    g.position.set(x, 0, z);
    return g;
  }

  // 1. Western Mid-Terrace (y = 2.6, x in [-7.2, -2.2], z in [-3.0, +3.0])
  const midTerrace = makeTerraceBlock(-4.7, 0.0, 5.0, 2.6, 6.0);
  world.extrude3D.add(midTerrace);

  // 2. Behind-the-Waterfall Cliff Ledge (y = 2.6, x in [-3.2, +2.0], z in [-5.6, -2.8])
  const waterfallLedge = makeTerraceBlock(-0.6, -4.2, 5.2, 2.6, 2.8, COLORS.mossMid);
  world.extrude3D.add(waterfallLedge);

  // Rear Cliff Wall above the Waterfall Ledge & Secret Mossy Cave Mouth (+0.8, 2.6, -5.35)
  const rearCliffLeft = makeTerraceBlock(-1.0, -5.8, 2.4, 5.0, 1.0, COLORS.mossDark);
  const rearCliffRight = makeTerraceBlock(1.9, -5.8, 1.4, 5.0, 1.0, COLORS.mossDark);
  world.extrude3D.add(rearCliffLeft, rearCliffRight);

  const caveFrame = new THREE.Group();
  caveFrame.position.set(0.75, 2.6, -5.35);
  const caveArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.2, 8, 14, Math.PI),
    mats.toon(COLORS.cliffWarm)
  );
  caveArch.position.y = 0.45;
  caveFrame.add(caveArch);
  const caveDark = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 1.2),
    new THREE.MeshBasicMaterial({ color: 0x0d1b16 })
  );
  caveDark.position.set(0, 0.5, -0.18);
  caveFrame.add(caveDark);
  world.extrude3D.add(caveFrame);
  world.waterfallCavePos = new THREE.Vector3(0.75, 2.6, -5.1);

  // 3. Cascading 3D Waterfall Curtain (pours from upper spout rock in front of secret grotto ledge!)
  const waterfallSpoutRock = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.45, 2.8),
    mats.toon(COLORS.cliffWarm)
  );
  waterfallSpoutRock.position.set(-0.2, 4.75, -4.1);
  waterfallSpoutRock.castShadow = true;
  world.extrude3D.add(waterfallSpoutRock);

  const waterfallMat = new THREE.MeshStandardMaterial({
    color: 0x9be8f5,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.68,
    roughness: 0.15,
    side: THREE.DoubleSide
  });
  const waterfallCurtain = new THREE.Mesh(new THREE.BoxGeometry(1.85, 4.75, 0.16), waterfallMat);
  waterfallCurtain.position.set(-0.2, 2.38, -2.72);
  world.extrude3D.add(waterfallCurtain);

  const waterfallFoamRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.14, 8, 18),
    new THREE.MeshBasicMaterial({ color: COLORS.waterfallFoam, transparent: true, opacity: 0.75 })
  );
  waterfallFoamRing.rotation.x = Math.PI / 2;
  waterfallFoamRing.position.set(-0.2, 0.1, -2.55);
  world.extrude3D.add(waterfallFoamRing);
  world.waterfallCurtain = waterfallCurtain;
  world.waterfallFoamRing = waterfallFoamRing;

  // 4. Carved Stone Stairway (Mid-Terrace y=2.6 -> Upper Terrace y=4.6, x: -2.2 -> +1.8, z in [1.4, 2.7])
  for (let s = 0; s < 8; s++) {
    const t = (s + 0.5) / 8;
    const sx = -2.2 + t * 4.0;
    const sh = 2.6 + (s + 1) * (2.0 / 8);
    const stepBlock = makeTerraceBlock(sx, 2.05, 0.54, sh, 1.3, COLORS.cliffWarm);
    world.extrude3D.add(stepBlock);
  }

  // 5. Eastern Upper Terrace (y = 4.6, x in [+1.8, +6.6], z in [-2.0, +2.8])
  const upperTerrace = makeTerraceBlock(4.2, 0.4, 4.8, 4.6, 4.8);
  world.extrude3D.add(upperTerrace);

  // 6. Summit Picnic Plateau (y = 6.8, x in [-2.5, +0.5], z in [-2.2, +1.3])
  const summitPlateau = makeTerraceBlock(-1.0, -0.45, 3.0, 6.8, 3.5, 0x7cb975);
  world.extrude3D.add(summitPlateau);

  // Lush Decorative Trees placed on edges/ledges
  const treeSpots = [
    { x: 8.2, y: 0, z: 0.4, s: 1.15, p: true },
    { x: 7.9, y: 0, z: 2.1, s: 0.95, p: false },
    { x: -7.8, y: 0, z: -3.4, s: 1.1, p: true },
    { x: -8.3, y: 0, z: 5.2, s: 1.0, p: true },
    { x: 7.8, y: 0, z: 5.4, s: 1.05, p: false },
    { x: -6.4, y: 2.6, z: -2.1, s: 0.95, p: true },
    { x: 5.8, y: 4.6, z: 2.1, s: 0.9, p: true },
    { x: -2.0, y: 6.8, z: -1.7, s: 0.82, p: false }
  ];
  treeSpots.forEach((ts) => {
    const tr = makeTree(ts.s, ts.p);
    tr.position.set(ts.x, ts.y, ts.z);
    world.extrude3D.add(tr);
  });

  // ---------- Level 3 Interactive Props Group (Visible in Level 3) ----------
  const props3D = new THREE.Group();
  world.extrude3D.add(props3D);
  world.props3D = props3D;

  // Tall Twisted Root-Ladder (x = -5.8, z = +3.08, y: 0 -> 2.6)
  const ladderGroup = new THREE.Group();
  ladderGroup.position.set(-5.8, 0, 3.08);
  [-0.28, 0.28].forEach((lx) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.75, 7), mats.toon(COLORS.woodDark));
    rail.position.set(lx, 1.35, 0);
    ladderGroup.add(rail);
  });
  for (let r = 0; r < 6; r++) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.62, 6), mats.toon(COLORS.woodWarm));
    rung.rotation.z = Math.PI / 2;
    rung.position.set(0, 0.35 + r * 0.42, 0);
    ladderGroup.add(rung);
  }
  props3D.add(ladderGroup);

  // Wooden Pulley Winch & Lowerable Log Ramp (x = -3.6, y = 2.6, z = 2.8)
  const pulleyPost = new THREE.Group();
  pulleyPost.position.set(-4.35, 2.6, 2.7);
  const pBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.4, 8), mats.toon(COLORS.woodDark));
  pBeam.position.y = 0.7;
  pulleyPost.add(pBeam);
  const pulleyWheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 16), mats.toon(COLORS.robinJacket));
  pulleyWheel.position.set(0.2, 1.15, 0);
  pulleyPost.add(pulleyWheel);

  const pulleyBasket = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.38, 10), mats.toon(COLORS.woodWarm));
  pulleyBasket.position.set(0.4, 0.35, -0.5);
  pulleyPost.add(pulleyBasket);
  props3D.add(pulleyPost);
  world.pulleyWheel = pulleyWheel;
  world.pulleyBasket = pulleyBasket;

  // Hinged Log Ramp (pivots at (-3.5, 2.6, 3.0) down to (y=0, z=5.7))
  const rampPivot = new THREE.Group();
  rampPivot.position.set(-3.5, 2.6, 3.0);
  const rampLen = 3.75;
  const rampBoard = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.18, rampLen), mats.toon(COLORS.woodWarm));
  rampBoard.position.set(0, -0.05, rampLen * 0.5);
  rampBoard.castShadow = true;
  rampBoard.receiveShadow = true;
  rampPivot.add(rampBoard);
  rampPivot.rotation.x = -0.95; // Raised vertically initially!
  props3D.add(rampPivot);
  world.rampPivot = rampPivot;

  // 3 Giant Bouncy Mushrooms + Floating Sun-Switch Pedestal (North of Upper Terrace)
  const mushroomDefs = [
    { x: 5.2, y: 4.85, z: -2.55, r: 0.68 },
    { x: 5.65, y: 5.25, z: -3.75, r: 0.65 },
    { x: 5.45, y: 5.55, z: -4.95, r: 0.66 }
  ];
  const bouncyMushrooms = [];
  mushroomDefs.forEach((m) => {
    const mg = new THREE.Group();
    mg.position.set(m.x, m.y, m.z);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.26, 1.8, 10),
      mats.toon(COLORS.birchCream)
    );
    stem.position.y = -0.9;
    mg.add(stem);

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(m.r, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      mats.toon(COLORS.mushroomCap)
    );
    cap.scale.y = 0.65;
    cap.position.y = -0.05;
    cap.castShadow = true;
    mg.add(cap);

    for (let sp = 0; sp < 5; sp++) {
      const a = (sp / 5) * Math.PI * 2;
      const spot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), mats.toon(COLORS.mushroomSpot));
      spot.position.set(Math.cos(a) * m.r * 0.55, 0.18, Math.sin(a) * m.r * 0.55);
      mg.add(spot);
    }
    props3D.add(mg);
    bouncyMushrooms.push(mg);
  });
  world.bouncyMushrooms = bouncyMushrooms;

  // Floating Sun-Switch Pedestal (+5.4, 5.8, -6.15)
  const sunSwitchGroup = new THREE.Group();
  sunSwitchGroup.position.set(5.4, 5.8, -6.15);
  const floatRock = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.8, 10), mats.toon(COLORS.cliffStone));
  floatRock.rotation.x = Math.PI;
  floatRock.position.y = -0.9;
  sunSwitchGroup.add(floatRock);
  const floatCap = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.18, 14), mats.toon(COLORS.mossLight));
  floatCap.position.y = -0.05;
  sunSwitchGroup.add(floatCap);

  const sunSwitchPlate3D = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.54, 0.16, 16),
    mats.toon(COLORS.sunGold)
  );
  sunSwitchPlate3D.position.y = 0.08;
  sunSwitchGroup.add(sunSwitchPlate3D);

  // Solar Emitter Obelisk behind switch
  const sunObelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.1, 7), mats.toon(COLORS.cliffWarm));
  sunObelisk.position.set(-0.45, 0.55, 0.35);
  sunSwitchGroup.add(sunObelisk);
  props3D.add(sunSwitchGroup);
  world.sunSwitchPlate3D = sunSwitchPlate3D;

  // Cliffside Crystal Prism on Upper Terrace (+4.8, 4.6, +1.2)
  const prism3D = new THREE.Group();
  prism3D.position.set(4.8, 4.6, 1.2);
  const p3Base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.4, 10), mats.toon(COLORS.cliffWarm));
  p3Base.position.y = 0.2;
  prism3D.add(p3Base);
  const prism3DTurret = new THREE.Group();
  prism3DTurret.position.y = 0.85;
  const p3Crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.44, 0), crystalMat);
  p3Crystal.scale.set(0.85, 1.35, 0.85);
  prism3DTurret.add(p3Crystal);
  // Directional golden pointer vane so Ted can clearly see where the cliffside prism aims!
  const p3Pointer = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 6), mats.toon(COLORS.sunGold));
  p3Pointer.rotation.x = Math.PI / 2;
  p3Pointer.position.set(0, -0.32, 0.42);
  prism3DTurret.add(p3Pointer);
  prism3D.add(prism3DTurret);
  props3D.add(prism3D);
  world.prism3DTurret = prism3DTurret;

  // Ancient Stone Archway (+1.9, 4.6, -0.4) — Gateway to the Summit!
  const archway = new THREE.Group();
  archway.position.set(1.9, 4.6, -0.4);
  [-0.78, 0.78].forEach((az) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.9, 0.48), mats.toon(COLORS.cliffWarm));
    col.position.set(0, 0.95, az);
    col.castShadow = true;
    archway.add(col);
  });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 2.2), mats.toon(COLORS.cliffWarm));
  lintel.position.y = 2.05;
  archway.add(lintel);

  const archKeystoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.05,
    roughness: 0.3
  });
  const archKeystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), archKeystoneMat);
  archKeystone.position.set(0, 2.08, 0);
  archway.add(archKeystone);
  props3D.add(archway);
  world.archKeystoneMat = archKeystoneMat;

  // Glowing Summit Stair-Bridge (Unfurls from x=+1.8, y=4.6 up to x=+0.5, y=6.8 along z=-0.4)
  const summitBridgeGroup = new THREE.Group();
  for (let b = 0; b < 6; b++) {
    const bt = (b + 0.5) / 6;
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.16, 1.25),
      new THREE.MeshStandardMaterial({
        color: 0xfff3b0,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.92
      })
    );
    step.position.set(1.75 - bt * 1.3, 4.75 + bt * 2.05, -0.4);
    summitBridgeGroup.add(step);
  }
  summitBridgeGroup.visible = false;
  props3D.add(summitBridgeGroup);
  world.summitBridgeGroup = summitBridgeGroup;

  // Summit Cozy Picnic Blanket & Two Glowing Stepping Stones (y = 6.8)
  const picnicBlanket = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.05, 1.35),
    new THREE.MeshToonMaterial({ map: mats.picnicTexture, gradientMap: mats.gradientMap })
  );
  picnicBlanket.position.set(-1.1, 6.87, -1.15);
  picnicBlanket.receiveShadow = true;
  props3D.add(picnicBlanket);

  const picnicBasket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.3), mats.toon(COLORS.woodWarm));
  picnicBasket.position.set(-1.55, 7.03, -1.35);
  props3D.add(picnicBasket);

  // Two Summit Stepping Stones (Ted: Forest-Green at (-1.65, 6.88, +0.45), Robin: Warm-Amber at (-0.35, 6.88, +0.45))
  function makeSummitStone(x, z, color) {
    const g = new THREE.Group();
    g.position.set(x, 6.87, z);
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.54, 0.12, 18),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.25,
        roughness: 0.35
      })
    );
    g.add(pad);
    return { group: g, pad };
  }
  const summitStoneTed = makeSummitStone(-1.65, 0.45, COLORS.tedRing);
  const summitStoneRobin = makeSummitStone(-0.35, 0.45, COLORS.robinRing);
  props3D.add(summitStoneTed.group, summitStoneRobin.group);
  world.summitStoneTed = summitStoneTed;
  world.summitStoneRobin = summitStoneRobin;

  // ---------- Perched Hint Owl ----------
  const owlGroup = new THREE.Group();
  const owlPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.7, 8), mats.toon(COLORS.woodWarm));
  owlPost.position.y = -0.35;
  owlGroup.add(owlPost);
  const owlRig = createOwlRig(THREE, mats);
  owlGroup.add(owlRig);
  scene.add(owlGroup);
  world.owlGroup = owlGroup;
  world.owlRig = owlRig;

  // ---------- 9 Fireflies ----------
  const fireflies = [];
  for (let i = 0; i < 9; i++) {
    const ff = createFireflyEntity(THREE, mats, i);
    ff.group.visible = false;
    scene.add(ff.group);
    fireflies.push(ff);
  }
  world.fireflies = fireflies;

  // Constellation Connecting Golden Lines (for the "9" in the Starry Finale!)
  const constEdgePairs = [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], // Top loop of "9"
    [4, 6], [6, 7], [7, 8]                           // Graceful tail of "9"
  ];
  const linePositions = new Float32Array(constEdgePairs.length * 2 * 3);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  const lineMat = new THREE.LineBasicMaterial({
    color: 0xffe680,
    transparent: true,
    opacity: 0
  });
  const constellationLines = new THREE.LineSegments(lineGeo, lineMat);
  world.constellationGroup.add(constellationLines);
  world.constellationLines = constellationLines;
  world.constellationLineMat = lineMat;
  world.constEdgePairs = constEdgePairs;

  // Initially flatten 3D extrusions for 1D/2D
  world.extrude3D.scale.y = 0.04;
  props3D.visible = false;

  return world;
}

/* ============================================================================
 *  5. GOLDEN SUNBEAM RENDERER HELPER
 * ============================================================================ */

function rebuildSunbeams(THREE, beamsGroup, segments) {
  while (beamsGroup.children.length > 0) {
    const child = beamsGroup.children.pop();
    if (child.geometry) child.geometry.dispose();
  }
  if (!segments || segments.length === 0) return;

  const coreMat = new THREE.MeshBasicMaterial({
    color: COLORS.beamCore,
    transparent: true,
    opacity: 0.92
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: COLORS.sunGold,
    transparent: true,
    opacity: 0.34,
    depthWrite: false
  });

  segments.forEach(([pA, pB]) => {
    const dir = new THREE.Vector3().subVectors(pB, pA);
    const len = dir.length();
    if (len < 0.05) return;

    const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize()
    );

    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, len, 8), coreMat);
    core.position.copy(mid);
    core.quaternion.copy(quat);
    beamsGroup.add(core);

    const halo = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, len, 8), haloMat);
    halo.position.copy(mid);
    halo.quaternion.copy(quat);
    beamsGroup.add(halo);

    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), coreMat);
    spark.position.copy(pB);
    beamsGroup.add(spark);
  });
}

/* ============================================================================
 *  6. MAIN GAME APPLICATION — CONTROLS, PUZZLES, CAMERA & BIRTHDAY FINALE
 * ============================================================================ */

window.initDimensionalAdventure = function initDimensionalAdventure(THREE) {
  const container = document.getElementById('canvas-container');
  const sound = new SoundEngine();

  // ---------- WebGL Renderer & Continuous Scene ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xdcebd8, 0.0085);

  const mats = createMaterialLibrary(THREE);
  const world = buildWorld(THREE, scene, mats);

  const ted = createBrotherRig(THREE, mats, 'ted');
  const robin = createBrotherRig(THREE, mats, 'robin');
  scene.add(ted.root, robin.root);

  // ---------- Dual Native Cameras (Ortho for 1D & 2D; Persp Dolly-Zoom for 2D->3D & 3D) ----------
  let aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const orthoCam = new THREE.OrthographicCamera(-10 * aspect, 10 * aspect, 10, -10, 0.1, 160);
  const perspCam = new THREE.PerspectiveCamera(38, aspect, 0.4, 300);
  let activeCamera = orthoCam;

  // ---------- DOM References ----------
  const ui = {
    titleScreen: document.getElementById('title-screen'),
    loadingStatus: document.getElementById('loading-status'),
    btnStart1P: document.getElementById('btn-start-1p'),
    btnStart2P: document.getElementById('btn-start-2p'),
    mask1D: document.getElementById('mask-1d'),
    maskCaption: document.getElementById('mask-caption'),
    hudTop: document.getElementById('hud-top'),
    hudBottom: document.getElementById('hud-bottom'),
    controlsBar: document.getElementById('controls-bar'),
    dimPill: document.getElementById('dim-pill'),
    dimTitle: document.getElementById('dim-title'),
    fireflyCounter: document.getElementById('firefly-counter'),
    fireflyText: document.getElementById('firefly-text'),
    btnModeToggle: document.getElementById('btn-mode-toggle'),
    btnPartnerFollow: document.getElementById('btn-partner-follow'),
    btnLevelSelect: document.getElementById('btn-level-select'),
    levelMenu: document.getElementById('level-menu'),
    lvlOpts: [
      document.getElementById('lvl-opt-1'),
      document.getElementById('lvl-opt-2'),
      document.getElementById('lvl-opt-3')
    ],
    lvlStates: [
      document.getElementById('lvl-state-1'),
      document.getElementById('lvl-state-2'),
      document.getElementById('lvl-state-3')
    ],
    btnReset: document.getElementById('btn-reset'),
    btnMute: document.getElementById('btn-mute'),
    promptTed: document.getElementById('prompt-ted'),
    promptRobin: document.getElementById('prompt-robin'),
    thoughtBubble: document.getElementById('thought-bubble'),
    hintBubble: document.getElementById('hint-bubble'),
    hintSpeaker: document.getElementById('hint-speaker'),
    hintText: document.getElementById('hint-text'),
    toastContainer: document.getElementById('toast-container'),
    finaleHeadline: document.getElementById('finale-headline'),
    birthdayOverlay: document.getElementById('birthday-card-overlay'),
    cardMessageBody: document.getElementById('card-message-body'),
    cardSignature: document.getElementById('card-signature'),
    btnHideCard: document.getElementById('btn-hide-card'),
    btnShowCard: document.getElementById('btn-show-card'),
    btnPlayAgain: document.getElementById('btn-play-again')
  };

  // Populate Customizable Birthday Message
  ui.cardMessageBody.textContent = BIRTHDAY_MESSAGE;
  ui.cardSignature.textContent = BIRTHDAY_SIGNATURE;
  if (ui.loadingStatus) {
    ui.loadingStatus.textContent = 'Forest diorama ready! Choose 1 Player or 2 Players to begin.';
  }

  // ---------- Game & Puzzle State ----------
  const state = {
    started: false,
    mode: '1p',              // '1p' or '2p'
    autoDropInArmed: true,   // Seamless 1P -> 2P when second player presses any Arrow Key
    activeBrother: 'ted',    // Active brother in 1P
    partnerFollow: false,    // Toggle with F in 1P
    currentLevel: 1,         // 1 (1D), 2 (2D), 3 (3D)
    maxUnlockedLevel: 1,
    transition: null,        // Active dimensional transition state
    finaleActive: false,
    finaleTimer: 0,
    cardShownOnce: false,
    nightMix: 0,

    // Hint & Thought Bubble tracking
    lastProgressTime: performance.now(),
    hintVisible: false,
    thoughtTimer: 0,
    thoughtAnchor: null,

    // Camera state
    orthoHalfH: 3.6,
    camTarget: new THREE.Vector3(0, 1.15, 6.2),
    camPos: new THREE.Vector3(0, 1.55, 22.0),
    orbitYaw: 0.52,
    orbitPitch: 0.58,
    orbitDist: 25.5,
    isDraggingOrbit: false,
    dragLastX: 0,
    dragLastY: 0,

    // Level 1 Puzzle State
    l1: {
      prismState: 0,         // 0: blocked by beetle, 1: high arch over beetle, 2: focused onto planted seed
      prismX: -4.2,
      prismAngle: 0,
      seedState: 'pedestal', // 'pedestal' | 'carried' | 'planted'
      vineProgress: 0,
      completed: false
    },

    // Level 2 Puzzle State
    l2: {
      sluicePulled: false,
      sluiceAnim: 0,
      switchPressed: false,
      mirror2Rise: 0,
      mirror1Step: 3,        // 45° increments (0..7); step 1 or 5 reflects North beam East!
      mirror2Step: 3,        // step 1 or 5 reflects East beam North onto Fern 3!
      completed: false
    },

    // Level 3 Puzzle State
    l3: {
      pulleyLowered: false,
      rampAnim: 0,
      caveFreed: false,
      sunSwitchPressed: false,
      prismStep: 2,          // 45° increments (0..7); step 5 aims into Stone Archway!
      archIlluminated: false,
      firefliesCount: 0,
      summitHoldTimer: 0,
      completed: false
    }
  };

  // ---------- Toast & Thought Helpers ----------
  function showToast(msg, duration = 2900) {
    const el = document.createElement('div');
    el.className = 'toast-item';
    el.textContent = msg;
    ui.toastContainer.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.35s ease';
      setTimeout(() => el.remove(), 380);
    }, duration);
  }

  function showThought(brotherOrVec, text, duration = 2.4) {
    ui.thoughtBubble.textContent = text;
    ui.thoughtBubble.classList.remove('hidden');
    state.thoughtAnchor = brotherOrVec;
    state.thoughtTimer = duration;
  }

  function markProgress() {
    state.lastProgressTime = performance.now();
    if (state.hintVisible) {
      state.hintVisible = false;
      ui.hintBubble.classList.add('hidden');
    }
  }

  // ---------- Controls Helper Bar & HUD Refresh ----------
  function refreshHUD() {
    const lvlNames = { 1: ['1D', 'The Line'], 2: ['2D', 'The Plane'], 3: ['3D', 'The Volume'] };
    const [pill, title] = lvlNames[state.currentLevel] || ['3D', 'The Volume'];
    ui.dimPill.textContent = pill;
    ui.dimTitle.textContent = title;

    ui.btnModeToggle.textContent = state.mode === '1p' ? '1P · Solo' : '2P · Co-Op';
    ui.btnPartnerFollow.style.display = state.mode === '1p' ? 'inline-block' : 'none';
    ui.btnPartnerFollow.textContent = state.partnerFollow ? '[F] Follow' : '[F] Stay';

    if (state.currentLevel === 3) {
      ui.fireflyCounter.classList.remove('hidden');
      ui.fireflyText.textContent = `Fireflies: ${state.l3.firefliesCount} / 9`;
    } else {
      ui.fireflyCounter.classList.add('hidden');
    }

    // Update Level Select Locks
    for (let i = 0; i < 3; i++) {
      const lvl = i + 1;
      const unlocked = lvl <= state.maxUnlockedLevel;
      ui.lvlOpts[i].disabled = !unlocked;
      ui.lvlStates[i].textContent = lvl === state.currentLevel
        ? 'Current'
        : (unlocked ? 'Unlocked' : 'Locked');
    }

    // Controls helper bar text
    const camHint = state.currentLevel === 3
      ? ' · Rotate 3D: <kbd>Drag</kbd> or <kbd>Q</kbd>/<kbd>R</kbd>'
      : '';
    if (state.mode === '1p') {
      const activeName = state.activeBrother === 'ted' ? 'Ted' : 'Robin';
      const moveKeys = state.autoDropInArmed
        ? '<kbd>WASD</kbd> Move (<kbd>Arrows</kbd> = 2P Drop-In!)'
        : '<kbd>WASD</kbd>/<kbd>Arrows</kbd> Move';
      ui.controlsBar.innerHTML =
        `Active: <strong>${activeName}</strong> · ${moveKeys} · <kbd>Space</kbd>/<kbd>E</kbd> Interact · <kbd>Tab</kbd>/<kbd>C</kbd> Swap · <kbd>F</kbd> ${state.partnerFollow ? 'Follow' : 'Stay'}${camHint}`;
    } else {
      ui.controlsBar.innerHTML =
        `<strong>Ted:</strong> <kbd>WASD</kbd> + <kbd>E</kbd>/<kbd>Space</kbd> · <strong>Robin:</strong> <kbd>Arrows</kbd> + <kbd>Enter</kbd>/<kbd>R-Shift</kbd>${camHint}`;
    }
  }

  // ---------- Firefly Placement & Constellation Setup ----------
  const fireflyConfigs = [
    // 2 Exploration (Lower mossy ledges & behind trees)
    { x: 7.45, y: 0.72, z: 1.25 },
    { x: -6.85, y: 0.72, z: -4.65 },
    // 2 Vertical Teamwork (Mid-terrace root-ladder & pulley basket)
    { x: -6.0, y: 3.32, z: 0.45 },
    { x: -3.55, y: 3.32, z: -1.15, hiddenInBasket: true },
    // 2 Hidden 3D Perspective (Inside small mossy cave behind waterfall)
    { x: 0.55, y: 3.25, z: -5.55, hiddenInCave: true },
    { x: 0.95, y: 3.35, z: -5.55, hiddenInCave: true },
    // 2 Light & Switch Finale (Released from Stone Archway)
    { x: 1.9, y: 5.75, z: -0.75, hiddenInArch: true },
    { x: 1.9, y: 5.75, z: -0.05, hiddenInArch: true },
    // 9th Firefly (Summit Stepping Stones!)
    { x: -1.0, y: 7.55, z: 0.1, isSummitNinth: true }
  ];

  // Local 2D coordinates (x, y) for the "9" Constellation above the 3D Island
  const nineShape2D = [
    { x: 0.0, y: 14.8 },   // 0: Top crown of 9
    { x: -1.35, y: 14.0 }, // 1: Upper-left loop
    { x: -1.3, y: 12.6 },  // 2: Lower-left loop
    { x: 0.0, y: 12.05 },  // 3: Bottom of loop
    { x: 1.32, y: 12.8 },  // 4: Right junction of 9
    { x: 1.35, y: 14.05 }, // 5: Upper-right loop
    { x: 1.12, y: 11.35 }, // 6: Mid descending stem
    { x: 0.52, y: 10.15 }, // 7: Lower curve
    { x: -0.78, y: 9.65 }  // 8: Graceful bottom tail tip
  ];

  // ---------- Level Initialization & Reset ----------
  function setupLevel(levelNum) {
    state.currentLevel = levelNum;
    state.maxUnlockedLevel = Math.max(state.maxUnlockedLevel, levelNum);
    state.transition = null;
    state.finaleActive = false;
    state.finaleTimer = 0;
    state.nightMix = 0;

    world.updateSky(0);
    world.starMat.opacity = 0;
    world.constellationLineMat.opacity = 0;
    world.hemiLight.intensity = 1.05;
    world.sunLight.intensity = 1.55;
    scene.fog.color.setHex(0xdcebd8);

    ui.finaleHeadline.classList.add('hidden');
    ui.birthdayOverlay.classList.add('hidden');
    ui.btnShowCard.classList.add('hidden');

    ted.actionAnim = null;
    robin.actionAnim = null;
    ted.carryingSeed = false;
    robin.carryingSeed = false;
    ted.hopOffset = 0;
    robin.hopOffset = 0;
    ted.squeezeScale = 1;
    robin.squeezeScale = 1;
    world.leafCarrier.visible = false;

    rebuildSunbeams(THREE, world.beamsGroup, []);

    if (levelNum === 1) {
      // ----- LEVEL 1: 1D THE LINE -----
      activeCamera = orthoCam;
      state.orthoHalfH = 3.55;
      state.camTarget.set(0, 1.25, 6.2);
      state.camPos.set(0, 1.65, 22.0);

      ui.mask1D.classList.remove('hidden');
      ui.mask1D.style.setProperty('--mask-bar-height', '25vh');
      ui.maskCaption.textContent = 'Move left & right along the sunlit forest line';

      world.backdrop1D.visible = true;
      world.silhouetteMaterials.forEach((m) => { m.opacity = 1; });
      world.props1D.visible = true;
      world.extrude3D.scale.y = 0.04;
      world.props3D.visible = false;
      world.underIsland3D.visible = false;

      state.l1.prismState = 0;
      state.l1.prismX = -4.2;
      state.l1.prismAngle = 0;
      state.l1.seedState = 'pedestal';
      state.l1.vineProgress = 0;
      state.l1.completed = false;

      world.prism1D.position.x = -4.2;
      world.prismCrystal1D.rotation.z = 0;
      world.glowingSeed.visible = true;
      world.glowingSeed.position.set(-7.5, 0.42, 6.2);
      world.vineGroup.visible = false;
      world.vineGroup.scale.setScalar(0.01);

      ted.pos.set(-5.6, 0, 6.2);
      robin.pos.set(-6.8, 0, 6.2);
      ted.facing = Math.PI / 2;
      robin.facing = Math.PI / 2;

      world.owlGroup.position.set(1.95, 1.85, 5.65);
      world.owlGroup.rotation.y = -0.2;

      world.fireflies.forEach((ff) => { ff.group.visible = false; });
      state.partnerFollow = false;
    } else if (levelNum === 2) {
      // ----- LEVEL 2: 2D THE PLANE -----
      activeCamera = orthoCam;
      state.orthoHalfH = 8.9;
      state.camTarget.set(0, 0, -0.1);
      state.camPos.set(0, 28.0, 1.6); // Slight 3.3° tilt for crisp top-down storybook readability

      ui.mask1D.classList.add('hidden');
      world.backdrop1D.visible = false;
      world.props1D.visible = true;
      world.vineGroup.visible = true;
      world.vineGroup.scale.setScalar(1);
      world.glowingSeed.visible = false;

      world.extrude3D.scale.y = 0.04;
      world.props3D.visible = false;
      world.underIsland3D.visible = false;

      state.l2.sluicePulled = false;
      state.l2.sluiceAnim = 0;
      state.l2.switchPressed = false;
      state.l2.mirror2Rise = 0;
      state.l2.mirror1Step = 3;
      state.l2.mirror2Step = 3;
      state.l2.completed = false;

      world.sluiceLeverPivot.rotation.z = 0.48;
      world.sluiceGate.position.y = 0.35;
      world.divertedStream.visible = false;
      world.divertedStream.scale.z = 0.01;
      world.logBridge.position.set(-3.8, -0.05, 2.1);
      world.logBridge.rotation.y = 0.45;
      world.mirror2Group.position.y = -0.95;
      world.stoneSwitchPlate2D.position.y = 0.15;

      world.ferns.forEach((f) => {
        f.bloomed = false;
        f.bloomProgress = 0;
        f.frondMat.color.setHex(COLORS.fernDormant);
        f.glowSprite.material.opacity = 0;
        f.fronds.forEach((blade) => { blade.rotation.x = 0.35; });
      });

      ted.pos.set(-3.2, 0, 5.2);
      robin.pos.set(1.2, 0, 5.2);
      ted.facing = Math.PI;
      robin.facing = Math.PI;

      world.owlGroup.position.set(5.2, 0.72, 3.8);
      world.owlGroup.rotation.y = -0.45;

      world.fireflies.forEach((ff) => { ff.group.visible = false; });
      state.partnerFollow = false;
    } else if (levelNum === 3) {
      // ----- LEVEL 3: 3D THE VOLUME -----
      activeCamera = perspCam;
      perspCam.fov = 38;
      perspCam.near = 0.5;
      perspCam.far = 260;
      perspCam.updateProjectionMatrix();

      state.orbitYaw = 0.48;
      state.orbitPitch = 0.56;
      state.orbitDist = 25.5;
      state.camTarget.set(0, 2.3, 0);

      ui.mask1D.classList.add('hidden');
      world.backdrop1D.visible = false;
      world.props1D.visible = false;
      world.extrude3D.scale.y = 1.0;
      world.props3D.visible = true;
      world.underIsland3D.visible = true;
      world.underIsland3D.scale.y = 1.0;

      // Ensure Level 2 props look harmoniously completed on the 3D island floor
      world.ferns.forEach((f) => {
        f.bloomed = true;
        f.bloomProgress = 1;
        f.frondMat.color.setHex(COLORS.fernLush);
        f.fronds.forEach((blade) => { blade.rotation.x = 1.05; });
      });
      world.logBridge.position.set(-2.2, 0.03, 0.6);
      world.logBridge.rotation.y = 0;
      world.mirror2Group.position.y = 0;

      state.l3.pulleyLowered = false;
      state.l3.rampAnim = 0;
      state.l3.caveFreed = false;
      state.l3.sunSwitchPressed = false;
      state.l3.prismStep = 2;
      state.l3.archIlluminated = false;
      state.l3.firefliesCount = 0;
      state.l3.summitHoldTimer = 0;
      state.l3.completed = false;

      world.rampPivot.rotation.x = -0.95;
      world.sunSwitchPlate3D.position.y = 0.08;
      world.archKeystoneMat.color.setHex(0x64748b);
      world.archKeystoneMat.emissiveIntensity = 0.05;
      world.summitBridgeGroup.visible = false;

      fireflyConfigs.forEach((cfg, idx) => {
        const ff = world.fireflies[idx];
        ff.awakened = false;
        ff.hiddenInCave = !!cfg.hiddenInCave;
        ff.hiddenInArch = !!cfg.hiddenInArch;
        ff.hiddenInBasket = !!cfg.hiddenInBasket;
        ff.isSummitNinth = !!cfg.isSummitNinth;
        ff.homePos.set(cfg.x, cfg.y, cfg.z);
        ff.currentPos.copy(ff.homePos);
        ff.group.position.copy(ff.homePos);
        ff.group.visible = !(ff.hiddenInCave || ff.hiddenInArch || ff.hiddenInBasket || ff.isSummitNinth);
      });

      ted.pos.set(-2.2, 0, 5.4);
      robin.pos.set(0.8, 0, 5.4);
      ted.facing = Math.PI;
      robin.facing = Math.PI;

      world.owlGroup.position.set(-1.6, 3.32, 2.55);
      world.owlGroup.rotation.y = 0.35;
    }

    ted.lastSafePos.copy(ted.pos);
    robin.lastSafePos.copy(robin.pos);
    ted.root.position.copy(ted.pos);
    robin.root.position.copy(robin.pos);

    markProgress();
    refreshHUD();
  }

  // ---------- Input Tracking (Keyboard + Orbit Pointer Drag) ----------
  const keys = Object.create(null);

  function enableSeamless2PDropIn() {
    if (state.mode === '1p' && state.autoDropInArmed) {
      state.mode = '2p';
      state.partnerFollow = false;
      sound.playSwap(false);
      showToast('Robin joined! (2-Player Co-Op active)');
      refreshHUD();
    }
  }

  window.addEventListener('keydown', (e) => {
    sound.unlock();
    const code = e.code;

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)) {
      if (state.started) e.preventDefault();
    }

    const wasDown = !!keys[code];
    keys[code] = true;

    if (!state.started || state.transition) return;

    // Seamless Drop-In: Any Arrow Key in 1P mode immediately drops in Player 2 as Robin!
    if (
      state.mode === '1p' &&
      state.autoDropInArmed &&
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)
    ) {
      enableSeamless2PDropIn();
    }

    if (wasDown) return; // Discrete actions only on initial key press

    // 1-Player Swap (Tab or C) & Follow/Stay Toggle (F)
    if (state.mode === '1p') {
      if (code === 'Tab' || code === 'KeyC') {
        state.activeBrother = state.activeBrother === 'ted' ? 'robin' : 'ted';
        sound.playSwap(state.activeBrother === 'ted');
        refreshHUD();
      } else if (code === 'KeyF') {
        state.partnerFollow = !state.partnerFollow;
        sound.playKalimba(state.partnerFollow ? 587.33 : 440, 0.25, 0.14);
        showToast(state.partnerFollow ? 'Partner: Following you' : 'Partner: Staying put', 1700);
        refreshHUD();
      } else if (code === 'Space' || code === 'KeyE') {
        triggerInteract(state.activeBrother === 'ted' ? ted : robin);
      }
    } else {
      // 2-Player Co-Op Discrete Interactions
      if (code === 'KeyE' || code === 'Space') {
        triggerInteract(ted);
      }
      if (code === 'Enter' || code === 'ShiftRight' || code === 'NumpadEnter') {
        triggerInteract(robin);
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  // Level 3 Mouse / Touch Drag Orbit
  renderer.domElement.addEventListener('pointerdown', (e) => {
    sound.unlock();
    if (state.currentLevel === 3 && !state.transition) {
      state.isDraggingOrbit = true;
      state.dragLastX = e.clientX;
      state.dragLastY = e.clientY;
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (!state.isDraggingOrbit) return;
    const dx = e.clientX - state.dragLastX;
    const dy = e.clientY - state.dragLastY;
    state.dragLastX = e.clientX;
    state.dragLastY = e.clientY;
    state.orbitYaw -= dx * 0.0075;
    state.orbitPitch = Math.max(0.26, Math.min(1.18, state.orbitPitch + dy * 0.0055));
  });

  window.addEventListener('pointerup', () => {
    state.isDraggingOrbit = false;
  });

  // ---------- UI Button Listeners ----------
  function startGame(mode) {
    sound.unlock();
    state.started = true;
    state.mode = mode;
    state.autoDropInArmed = mode === '1p';
    state.activeBrother = 'ted';
    ui.titleScreen.classList.add('hidden');
    ui.hudTop.classList.remove('hidden');
    ui.hudBottom.classList.remove('hidden');
    setupLevel(1);
    sound.playKalimba(523.25, 0.4, 0.18, 0);
    sound.playKalimba(659.25, 0.5, 0.18, 0.08);
  }

  ui.btnStart1P.addEventListener('click', () => startGame('1p'));
  ui.btnStart2P.addEventListener('click', () => startGame('2p'));

  ui.btnModeToggle.addEventListener('click', () => {
    if (state.mode === '1p') {
      state.mode = '2p';
      state.partnerFollow = false;
      showToast('Switched to 2-Player Co-Op');
    } else {
      state.mode = '1p';
      // Disarm auto-drop-in when manually toggled back to 1P so solo players can use WASD or Arrows freely!
      state.autoDropInArmed = false;
      showToast('Switched to 1-Player (WASD or Arrows enabled)');
    }
    sound.playSwap(state.mode === '1p');
    refreshHUD();
  });

  ui.btnPartnerFollow.addEventListener('click', () => {
    if (state.mode !== '1p') return;
    state.partnerFollow = !state.partnerFollow;
    sound.playKalimba(state.partnerFollow ? 587.33 : 440, 0.25, 0.14);
    refreshHUD();
  });

  ui.btnLevelSelect.addEventListener('click', () => {
    ui.levelMenu.classList.toggle('hidden');
  });

  ui.lvlOpts.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetLvl = Number(btn.dataset.level);
      if (targetLvl <= state.maxUnlockedLevel) {
        ui.levelMenu.classList.add('hidden');
        setupLevel(targetLvl);
        showToast(`Entered Dimension ${targetLvl}D`);
      }
    });
  });

  ui.btnReset.addEventListener('click', () => {
    ui.levelMenu.classList.add('hidden');
    setupLevel(state.currentLevel);
    sound.playKalimba(392, 0.3, 0.16);
    showToast('Level reset');
  });

  ui.btnMute.addEventListener('click', () => {
    const muted = sound.toggleMute();
    ui.btnMute.textContent = muted ? '🔇' : '🔊';
  });

  ui.btnHideCard.addEventListener('click', () => {
    ui.birthdayOverlay.classList.add('hidden');
    ui.btnShowCard.classList.remove('hidden');
  });

  ui.btnShowCard.addEventListener('click', () => {
    ui.birthdayOverlay.classList.remove('hidden');
    ui.btnShowCard.classList.add('hidden');
  });

  document.querySelectorAll('[data-replay]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lvl = Number(btn.dataset.replay);
      state.maxUnlockedLevel = 3;
      setupLevel(lvl);
    });
  });

  ui.btnPlayAgain.addEventListener('click', () => {
    state.maxUnlockedLevel = 3;
    setupLevel(1);
  });

  // =========================================================================
  //  LEAF-BREEZE SAFETY NET (Zero Fail-States!)
  // =========================================================================

  function triggerLeafFloatBack(brother, message) {
    if (brother.actionAnim) return;
    sound.playLeafBreeze();
    if (message) showThought(brother, message, 2.5);

    const startPos = brother.pos.clone();
    const targetPos = brother.lastSafePos.clone();
    brother.actionAnim = {
      type: 'leafFloat',
      t: 0,
      duration: 0.95,
      startPos,
      targetPos
    };
  }

  // =========================================================================
  //  WALKABLE ZONES & SURFACE NAVIGATION (1D, 2D, and 3D)
  // =========================================================================

  function evaluate2DWalk(brother, x, z) {
    // Bound to island meadow radius
    if (x * x + z * z > 8.9 * 8.9) return { ok: false };

    // 1. Southern & Southwestern Bank
    if (z >= 3.0 && z <= 7.2 && x >= -8.8 && x <= 8.5) return { ok: true, safe: true };
    if (x >= -8.8 && x <= -5.1 && z >= -1.2 && z <= 7.2) return { ok: true, safe: true };

    // 2. Mirror #1 Outcrop & Stepping Stones
    if (x >= -1.35 && x <= 0.15 && z >= -0.1 && z <= 3.3) return { ok: true, safe: true };

    // 3. Mirror #2 Outcrop & Stepping Stones (once risen!)
    if (state.l2.switchPressed && state.l2.mirror2Rise > 0.75) {
      if (x >= 1.85 && x <= 3.35 && z >= -0.1 && z <= 3.3) return { ok: true, safe: true };
    }

    // 4. Floating Mossy Log Bridge (once sluice lever pulled!)
    if (state.l2.sluicePulled && state.l2.sluiceAnim > 0.65) {
      if (x >= -2.95 && x <= -1.45 && z >= -2.3 && z <= 3.3) return { ok: true, safe: true };
    }

    // 5. Mid-Pond Mossy Islet (-2.2, -2.8)
    const dIslet = Math.hypot(x - (-2.2), z - (-2.8));
    if (dIslet <= 1.52) return { ok: true, safe: true };

    // 6. Fragile Lilypad Chain (Robin hops across; Ted is gently floated back by a leaf!)
    if (x >= -1.2 && x <= 3.35 && z >= -3.85 && z <= -2.35) {
      if (!brother.isTed) {
        return { ok: true, safe: false, lilypad: true };
      }
      return {
        ok: false,
        leafFloat: true,
        reason: 'Fragile lilypads! Lightweight Robin can hop across.'
      };
    }

    // 7. Northeast Grove
    if (x >= 3.15 && x <= 8.4 && z >= -4.05 && z <= -1.9) return { ok: true, safe: true };

    // 8. Fallen Hollow Tree Trunk (+5.8, -4.45) — Robin squeezes through!
    if (x >= 5.15 && x <= 6.45 && z >= -5.2 && z <= -3.85) {
      if (!brother.isTed) {
        return { ok: true, safe: false, squeeze: true };
      }
      showThought(brother, 'Too narrow for Ted! Robin can squeeze through.', 2.2);
      return { ok: false };
    }

    // 9. Northern Sanctuary Alcove (Fern 2 & Mossy Stone Switch)
    if (x >= 3.8 && x <= 8.4 && z >= -6.9 && z <= -5.0) return { ok: true, safe: true };

    return { ok: false };
  }

  // Level 3 Unambiguous Multi-Terrace Height & Ramp Evaluator
  function evaluate3DSurface(brother, x, z, currentY) {
    const r2 = x * x + z * z;

    // Floating Sun-Switch Pedestal & Bouncy Mushrooms extend slightly north of rim (z down to -6.9)
    const onSunPedestal = Math.hypot(x - 5.4, z - (-6.15)) <= 1.08;
    if (onSunPedestal) {
      if (brother.isTed) {
        return { leafFloat: true, reason: 'Only nimble Robin can bounce out here!' };
      }
      return { ok: true, y: 5.8, safe: true };
    }

    // Giant Bouncy Mushroom Chain (x in [4.55, 6.35], z in [-5.5, -2.0])
    if (x >= 4.55 && x <= 6.35 && z >= -5.5 && z < -2.0 && currentY >= 3.8) {
      if (brother.isTed) {
        return { leafFloat: true, reason: 'Bouncy mushrooms! Robin is light enough to hop across.' };
      }
      const t = Math.max(0, Math.min(1, (-2.0 - z) / 3.5));
      const baseH = 4.6 + t * 1.2;
      const bounceArc = Math.abs(Math.sin(t * Math.PI * 3)) * 0.42;
      return { ok: true, y: baseH, hop: bounceArc, safe: false };
    }

    // Outer Floating Island Cliff Edge -> Gentle Leaf Breeze Float-Back!
    if (r2 > 9.15 * 9.15) {
      return { leafFloat: true, reason: 'Whoa! A friendly forest breeze floats you back.' };
    }

    // 1. Summit Picnic Plateau (y = 6.8, x in [-2.5, +0.5], z in [-2.2, +1.3])
    if (x >= -2.5 && x <= 0.55 && z >= -2.2 && z <= 1.3) {
      if (currentY >= 5.5) return { ok: true, y: 6.8, safe: true };
      return { ok: false }; // Tall summit spire wall from below
    }

    // 2. Glowing Archway Stair-Bridge (x in [0.5, 1.9], z in [-1.05, 0.25], y: 4.6 -> 6.8)
    if (state.l3.archIlluminated && x >= 0.5 && x <= 1.9 && z >= -1.05 && z <= 0.25) {
      if (currentY >= 3.8) {
        const t = Math.max(0, Math.min(1, (1.85 - x) / 1.3));
        return { ok: true, y: 4.6 + t * 2.2, safe: true };
      }
    }

    // 3. Eastern Upper Terrace (y = 4.6, x in [1.8, 6.6], z in [-2.0, 2.8])
    if (x >= 1.8 && x <= 6.6 && z >= -2.0 && z <= 2.8) {
      if (currentY >= 3.7) return { ok: true, y: 4.6, safe: true };
      return { ok: false };
    }

    // 4. Carved Stone Stairway (Mid-Terrace y=2.6 -> Upper Terrace y=4.6, x in [-2.3, 1.85], z in [1.4, 2.7])
    if (x >= -2.3 && x <= 1.85 && z >= 1.4 && z <= 2.7) {
      if (currentY >= 1.8) {
        const t = Math.max(0, Math.min(1, (x - (-2.2)) / 4.0));
        return { ok: true, y: 2.6 + t * 2.0, safe: true };
      }
      return { ok: false };
    }

    // 5. Western Mid-Terrace (y = 2.6, x in [-7.2, -2.2], z in [-3.0, 3.0])
    if (x >= -7.2 && x <= -2.2 && z >= -3.0 && z <= 3.0) {
      if (currentY >= 1.7) return { ok: true, y: 2.6, safe: true };
      return { ok: false };
    }

    // 6. Behind-the-Waterfall Cliff Ledge (y = 2.6, x in [-3.3, 2.0], z in [-5.4, -2.8])
    if (x >= -3.3 && x <= 2.0 && z >= -5.4 && z <= -2.8) {
      if (currentY >= 1.7) return { ok: true, y: 2.6, safe: true };
      return { ok: false };
    }
    // Block rear cliff rock wall behind cave
    if (x >= -2.3 && x <= 2.6 && z < -5.35) {
      return { ok: false };
    }

    // 7. Lowered Pulley Log Ramp (x in [-4.15, -2.85], z in [2.9, 6.2], y: 2.6 <-> 0.0)
    if (state.l3.pulleyLowered && state.l3.rampAnim > 0.85) {
      if (x >= -4.15 && x <= -2.85 && z >= 2.85 && z <= 6.25) {
        const t = Math.max(0, Math.min(1, (6.1 - z) / 3.1));
        const rampY = t * 2.6;
        if (Math.abs(currentY - rampY) <= 1.25) {
          return { ok: true, y: rampY, safe: true };
        }
      }
    }

    // 8. Ground Base Level (y = 0)
    // Check if stepping off a high terrace cliff into empty air (> 1.1m drop) -> Leaf Breeze Safety Net!
    if (currentY > 1.25) {
      return {
        leafFloat: true,
        reason: 'A giant glowing leaf catches you gently!'
      };
    }

    // Avoid deep central pond water on ground level (except across the mossy log bridge at x in [-2.9, -1.5])
    const inPondBox = x > -3.8 && x < 4.8 && z > -3.1 && z < 2.9;
    const onGroundLogBridge = x >= -2.95 && x <= -1.45;
    if (inPondBox && !onGroundLogBridge) {
      return { ok: false };
    }

    return { ok: true, y: 0.0, safe: true };
  }

  // =========================================================================
  //  CONTEXTUAL INTERACTIONS (Prisms, Seeds, Levers, Mirrors, Ladders, Caves)
  // =========================================================================

  function findNearestInteraction(brother) {
    if (state.transition || state.finaleActive || brother.actionAnim) return null;
    const p = brother.pos;

    if (state.currentLevel === 1) {
      // 1. Glowing Seed (Robin picks up; soil patch plants)
      if (state.l1.seedState === 'pedestal' && Math.abs(p.x - (-7.5)) < 1.3) {
        return brother.isTed
          ? { id: 'seed_ted_info', label: 'Inspect Seed', pos: world.glowingSeed.position }
          : { id: 'pickup_seed', label: 'Pick Up Seed', pos: world.glowingSeed.position };
      }
      if (state.l1.seedState === 'carried' && brother.carryingSeed && Math.abs(p.x - 6.0) < 1.4) {
        return { id: 'plant_seed', label: 'Plant Seed', pos: world.soilPatch.position };
      }
      // 2. Sliding Crystal Prism (Ted operates)
      if (Math.abs(p.x - state.l1.prismX) < 1.55) {
        return brother.isTed
          ? { id: 'prism_1d', label: 'Slide & Angle Prism', pos: world.prism1D.position }
          : { id: 'prism_robin_info', label: 'Inspect Prism', pos: world.prism1D.position };
      }
    } else if (state.currentLevel === 2) {
      // 1. Heavy Wooden Sluice Lever (-6.8, 0, 3.6)
      if (!state.l2.sluicePulled && Math.hypot(p.x - (-6.8), p.z - 3.6) < 1.5) {
        return brother.isTed
          ? { id: 'pull_sluice', label: 'Pull Sluice Lever', pos: new THREE.Vector3(-6.8, 1.1, 3.6) }
          : { id: 'sluice_heavy', label: 'Try Heavy Lever', pos: new THREE.Vector3(-6.8, 1.1, 3.6) };
      }
      // 2. Hollow Tree Trunk Quick Squeeze for Robin (+5.8, 0, -4.45)
      if (Math.hypot(p.x - 5.8, p.z - (-3.7)) < 1.25 || Math.hypot(p.x - 5.8, p.z - (-5.2)) < 1.25) {
        if (!brother.isTed) {
          return { id: 'squeeze_trunk', label: 'Crawl Through Trunk', pos: new THREE.Vector3(5.8, 0.9, -4.45) };
        }
      }
      // 3. Leaf-Mirror #1 (-0.6, 0, 0.6)
      if (Math.hypot(p.x - (-0.6), p.z - 0.6) < 1.55) {
        return brother.isTed
          ? { id: 'rotate_m1', label: 'Rotate Leaf-Mirror (45°)', pos: new THREE.Vector3(-0.6, 1.2, 0.6) }
          : { id: 'mirror_info', label: 'Inspect Leaf-Mirror', pos: new THREE.Vector3(-0.6, 1.2, 0.6) };
      }
      // 4. Leaf-Mirror #2 (+2.6, 0, 0.6) once risen
      if (state.l2.switchPressed && Math.hypot(p.x - 2.6, p.z - 0.6) < 1.55) {
        return brother.isTed
          ? { id: 'rotate_m2', label: 'Rotate Leaf-Mirror (45°)', pos: new THREE.Vector3(2.6, 1.2, 0.6) }
          : { id: 'mirror_info', label: 'Inspect Leaf-Mirror', pos: new THREE.Vector3(2.6, 1.2, 0.6) };
      }
    } else if (state.currentLevel === 3) {
      // 1. Tall Twisted Root-Ladder (Bottom: (-5.8, 0, 3.6), Top: (-5.8, 2.6, 2.6))
      const nearLadderBottom = p.y < 1.0 && Math.hypot(p.x - (-5.8), p.z - 3.6) < 1.45;
      const nearLadderTop = Math.abs(p.y - 2.6) < 0.7 && Math.hypot(p.x - (-5.8), p.z - 2.6) < 1.35;
      if (nearLadderBottom || nearLadderTop) {
        if (brother.isTed) {
          return {
            id: nearLadderBottom ? 'climb_ladder_up' : 'climb_ladder_down',
            label: nearLadderBottom ? 'Climb Root-Ladder' : 'Climb Down',
            pos: new THREE.Vector3(-5.8, nearLadderBottom ? 1.5 : 3.4, 3.1)
          };
        }
        if (nearLadderBottom) {
          return { id: 'ladder_too_tall', label: 'Reach for Ladder', pos: new THREE.Vector3(-5.8, 1.4, 3.1) };
        }
      }

      // 2. Wooden Pulley Winch on Mid-Terrace (-4.1, 2.6, 2.6)
      if (!state.l3.pulleyLowered && Math.abs(p.y - 2.6) < 0.7 && Math.hypot(p.x - (-4.1), p.z - 2.6) < 1.5) {
        return brother.isTed
          ? { id: 'lower_pulley', label: 'Lower Pulley Ramp', pos: new THREE.Vector3(-4.1, 3.8, 2.6) }
          : { id: 'pulley_heavy', label: 'Inspect Pulley', pos: new THREE.Vector3(-4.1, 3.8, 2.6) };
      }

      // 3. Secret Mossy Cave Behind Waterfall (+0.75, 2.6, -4.85)
      if (!state.l3.caveFreed && Math.abs(p.y - 2.6) < 0.7 && Math.hypot(p.x - 0.75, p.z - (-4.85)) < 1.5) {
        return brother.isTed
          ? { id: 'cave_too_small', label: 'Peek Into Small Cave', pos: new THREE.Vector3(0.75, 3.5, -5.2) }
          : { id: 'crawl_cave', label: 'Crawl Into Mossy Cave', pos: new THREE.Vector3(0.75, 3.5, -5.2) };
      }

      // 4. Giant Bouncy Mushrooms Quick-Hop for Robin
      if (!brother.isTed && Math.abs(p.y - 4.6) < 0.6 && Math.hypot(p.x - 5.2, p.z - (-1.7)) < 1.4) {
        return { id: 'hop_mushrooms_out', label: 'Bounce Across Mushrooms', pos: new THREE.Vector3(5.2, 5.4, -2.4) };
      }
      if (!brother.isTed && Math.abs(p.y - 5.8) < 0.6 && Math.hypot(p.x - 5.4, p.z - (-5.7)) < 1.4) {
        return { id: 'hop_mushrooms_back', label: 'Bounce Back to Terrace', pos: new THREE.Vector3(5.4, 6.4, -5.2) };
      }

      // 5. Cliffside Crystal Prism on Upper Terrace (+4.8, 4.6, +1.2)
      if (Math.abs(p.y - 4.6) < 0.7 && Math.hypot(p.x - 4.8, p.z - 1.2) < 1.6) {
        return brother.isTed
          ? { id: 'rotate_prism_3d', label: 'Align Cliffside Prism', pos: new THREE.Vector3(4.8, 5.9, 1.2) }
          : { id: 'prism_robin_info', label: 'Inspect Cliffside Prism', pos: new THREE.Vector3(4.8, 5.9, 1.2) };
      }
    }

    return null;
  }

  function awakenFirefly(ff) {
    if (ff.awakened) return;
    ff.awakened = true;
    ff.hiddenInCave = false;
    ff.hiddenInArch = false;
    ff.hiddenInBasket = false;
    ff.group.visible = true;

    state.l3.firefliesCount += 1;
    sound.playFireflyAwaken(state.l3.firefliesCount);
    markProgress();
    refreshHUD();

    ui.fireflyCounter.classList.add('pulse');
    setTimeout(() => ui.fireflyCounter.classList.remove('pulse'), 280);
  }

  function triggerInteract(brother) {
    const action = findNearestInteraction(brother);
    if (!action) return;

    switch (action.id) {
      // ----- LEVEL 1 -----
      case 'seed_ted_info':
        showThought(ted, 'Robin loves gathering glowing forest seeds!');
        sound.playKalimba(440, 0.25, 0.12);
        break;

      case 'pickup_seed':
        state.l1.seedState = 'carried';
        robin.carryingSeed = true;
        sound.playKalimba(587.33, 0.35, 0.2, 0);
        sound.playKalimba(783.99, 0.45, 0.18, 0.08);
        markProgress();
        break;

      case 'plant_seed':
        state.l1.seedState = 'planted';
        robin.carryingSeed = false;
        world.glowingSeed.position.set(6.0, 0.22, 6.2);
        sound.playKalimba(523.25, 0.4, 0.2, 0);
        sound.playKalimba(659.25, 0.45, 0.2, 0.09);
        showToast('Seed planted! Now shine the sunbeam onto it.');
        markProgress();
        break;

      case 'prism_robin_info':
        showThought(robin, 'Ted knows all about crystal prisms and light!');
        sound.playKalimba(493.88, 0.25, 0.12);
        break;

      case 'prism_1d': {
        if (state.l1.seedState === 'planted') {
          state.l1.prismState = 2; // Focuses overhead beam straight onto planted seed!
        } else {
          state.l1.prismState = state.l1.prismState === 0 ? 1 : 0;
        }
        sound.playCrystalShimmer(state.l1.prismState);
        markProgress();
        break;
      }

      // ----- LEVEL 2 -----
      case 'sluice_heavy':
        showThought(robin, 'Oof, too heavy! Ted is strong enough to pull this.');
        sound.playKalimba(330, 0.25, 0.12);
        break;

      case 'pull_sluice':
        state.l2.sluicePulled = true;
        world.divertedStream.visible = true;
        sound.playWoodMechanism();
        showToast('Stream diverted! Fern 1 watered & mossy log floated into place.');
        markProgress();
        break;

      case 'squeeze_trunk': {
        const goingNorth = robin.pos.z > -4.45;
        robin.actionAnim = {
          type: 'moveLerp',
          t: 0,
          duration: 0.65,
          startPos: robin.pos.clone(),
          targetPos: new THREE.Vector3(5.8, 0, goingNorth ? -5.35 : -3.55),
          squeeze: true
        };
        sound.playHop(false);
        markProgress();
        break;
      }

      case 'mirror_info':
        showThought(robin, 'Ted can angle these shiny leaf-mirrors!');
        sound.playKalimba(493.88, 0.25, 0.12);
        break;

      case 'rotate_m1':
        state.l2.mirror1Step = (state.l2.mirror1Step + 1) % 8;
        sound.playCrystalShimmer(state.l2.mirror1Step);
        markProgress();
        break;

      case 'rotate_m2':
        state.l2.mirror2Step = (state.l2.mirror2Step + 1) % 8;
        sound.playCrystalShimmer(state.l2.mirror2Step + 2);
        markProgress();
        break;

      // ----- LEVEL 3 -----
      case 'ladder_too_tall':
        showThought(robin, 'The root rungs are high! Ted can climb up and lower the ramp.');
        sound.playKalimba(349.23, 0.25, 0.12);
        break;

      case 'climb_ladder_up':
        ted.actionAnim = {
          type: 'moveLerp',
          t: 0,
          duration: 0.85,
          startPos: ted.pos.clone(),
          targetPos: new THREE.Vector3(-5.8, 2.6, 2.45)
        };
        sound.playWoodMechanism();
        markProgress();
        break;

      case 'climb_ladder_down':
        ted.actionAnim = {
          type: 'moveLerp',
          t: 0,
          duration: 0.75,
          startPos: ted.pos.clone(),
          targetPos: new THREE.Vector3(-5.8, 0, 3.75)
        };
        sound.playWoodMechanism();
        break;

      case 'pulley_heavy':
        showThought(robin, 'Ted can turn this pulley wheel!');
        break;

      case 'lower_pulley':
        state.l3.pulleyLowered = true;
        sound.playWoodMechanism();
        // Reveal Firefly #4 in the pulley basket nook on the Mid-Terrace!
        world.fireflies[3].hiddenInBasket = false;
        world.fireflies[3].group.visible = true;
        showToast('Log ramp lowered! Robin can climb up to the Mid-Terrace.');
        markProgress();
        break;

      case 'cave_too_small':
        showThought(ted, 'My glasses won’t fit! Robin can crawl into this waterfall cave.');
        sound.playKalimba(392, 0.25, 0.12);
        break;

      case 'crawl_cave':
        state.l3.caveFreed = true;
        sound.playHop(true);
        robin.actionAnim = {
          type: 'caveCrawl',
          t: 0,
          duration: 1.05,
          entryPos: robin.pos.clone(),
          insidePos: new THREE.Vector3(0.75, 2.6, -5.65)
        };
        setTimeout(() => {
          awakenFirefly(world.fireflies[4]);
          setTimeout(() => awakenFirefly(world.fireflies[5]), 220);
          showToast('Robin discovered 2 fireflies inside the waterfall cave!');
        }, 450);
        markProgress();
        break;

      case 'hop_mushrooms_out':
        sound.playHop(true);
        robin.actionAnim = {
          type: 'mushroomArc',
          t: 0,
          duration: 0.95,
          startPos: robin.pos.clone(),
          targetPos: new THREE.Vector3(5.4, 5.8, -5.85)
        };
        markProgress();
        break;

      case 'hop_mushrooms_back':
        sound.playHop(false);
        robin.actionAnim = {
          type: 'mushroomArc',
          t: 0,
          duration: 0.95,
          startPos: robin.pos.clone(),
          targetPos: new THREE.Vector3(5.0, 4.6, -1.4)
        };
        break;

      case 'rotate_prism_3d':
        state.l3.prismStep = (state.l3.prismStep + 1) % 8;
        sound.playCrystalShimmer(state.l3.prismStep);
        markProgress();
        break;
    }
  }

  // =========================================================================
  //  DIMENSIONAL TRANSITIONS & BIRTHDAY FINALE
  // =========================================================================

  function startTransition1Dto2D() {
    if (state.transition) return;
    state.l1.completed = true;
    state.maxUnlockedLevel = Math.max(state.maxUnlockedLevel, 2);
    sound.playDimensionUnfold();
    showToast('The seed sprouts—unfolding the world into 2 Dimensions!');

    state.transition = {
      type: '1d_to_2d',
      t: 0,
      duration: 3.1,
      startPos: state.camPos.clone(),
      endPos: new THREE.Vector3(0, 28.0, 1.6),
      startTarget: state.camTarget.clone(),
      endTarget: new THREE.Vector3(0, 0, -0.1),
      startHalfH: state.orthoHalfH,
      endHalfH: 8.9
    };
  }

  function startTransition2Dto3D() {
    if (state.transition) return;
    state.l2.completed = true;
    state.maxUnlockedLevel = 3;
    sound.playDimensionUnfold();
    showToast('All 3 ferns bloomed—extruding into the 3rd Dimension!');

    // Switch seamlessly to Dolly-Zoom PerspectiveCamera at 2° FOV matching Ortho framing!
    activeCamera = perspCam;
    world.props3D.visible = true;
    world.underIsland3D.visible = true;

    // Glide Ted and Robin gently onto the sunny southern clearing as cliffs extrude
    ted.pos.set(-2.2, 0, 5.4);
    robin.pos.set(0.8, 0, 5.4);
    ted.lastSafePos.copy(ted.pos);
    robin.lastSafePos.copy(robin.pos);

    state.transition = {
      type: '2d_to_3d',
      t: 0,
      duration: 3.6
    };
  }

  function startBirthdayFinale() {
    if (state.finaleActive) return;
    state.l3.completed = true;
    state.finaleActive = true;
    state.finaleTimer = 0;
    state.cardShownOnce = false;

    awakenFirefly(world.fireflies[8]); // Awaken the 9th Firefly!
    sound.playBirthdayConstellation();
    ui.finaleHeadline.classList.remove('hidden');

    // Pose Ted and Robin celebrating side-by-side on the summit
    ted.facing = 0.25;
    robin.facing = -0.25;
  }

  // =========================================================================
  //  GENTLE 30-SECOND HINT SYSTEM (Robin in 1P, Perched Owl in 2P)
  // =========================================================================

  function getContextualClue() {
    if (state.currentLevel === 1) {
      if (state.l1.prismState === 0 && state.l1.seedState === 'pedestal') {
        return 'The bright sunbeam is dazzling that sleepy beetle! Maybe Ted can angle the crystal prism first.';
      }
      if (state.l1.seedState === 'pedestal') {
        return 'Now that the sunbeam arcs overhead, Robin can carry the glowing seed on the left past the beetle!';
      }
      if (state.l1.seedState === 'carried') {
        return 'Carry the glowing seed all the way right to plant it in the warm soil patch!';
      }
      return 'The seed is planted! Ted can angle the crystal prism one more click to shine sunlight onto it.';
    }

    if (state.currentLevel === 2) {
      if (!state.l2.sluicePulled) {
        return 'That wooden sluice lever on the southwest bank looks heavy—just right for Ted to pull!';
      }
      if (!state.l2.switchPressed) {
        return 'A mossy log floated across the water! Nimble Robin can hop the lilypads and squeeze through the hollow trunk.';
      }
      return 'Both leaf-mirrors are above water now! Ted can rotate them in 45° steps to bounce sunlight onto the pond fern.';
    }

    if (state.currentLevel === 3) {
      if (!world.fireflies[0].awakened || !world.fireflies[1].awakened) {
        return 'Try rotating the 3D island with Q/R or dragging—two fireflies are tucked around the lower mossy edges!';
      }
      if (!state.l3.pulleyLowered) {
        return 'Ted can climb the tall root-ladder on the western cliff and lower the wooden pulley ramp for Robin.';
      }
      if (!world.fireflies[2].awakened || !world.fireflies[3].awakened) {
        return 'Check around the mid-terrace overlook and the pulley basket for two glowing friends!';
      }
      if (!state.l3.caveFreed) {
        return 'Have you peeked behind the northern waterfall? Rotate the camera to spot a small cave Robin can enter!';
      }
      if (!state.l3.sunSwitchPressed) {
        return 'Up on the eastern terrace, lightweight Robin can bounce across the giant spotted mushrooms to a sun-switch!';
      }
      if (!state.l3.archIlluminated) {
        return 'Golden light is reaching the cliffside prism! Ted can align it toward the stone archway.';
      }
      return 'Eight fireflies are dancing with you! Climb through the archway to the summit and stand together on the two glowing stones.';
    }

    return '';
  }

  // =========================================================================
  //  CHARACTER MOVEMENT, PARTNER AI & PROCEDURAL ANIMATION
  // =========================================================================

  function getMoveInputFor(brother) {
    let mx = 0;
    let mz = 0;

    if (state.mode === '1p') {
      const isActive = state.activeBrother === brother.id;
      if (!isActive) return { mx: 0, mz: 0 };

      if (keys.KeyA || (!state.autoDropInArmed && keys.ArrowLeft)) mx -= 1;
      if (keys.KeyD || (!state.autoDropInArmed && keys.ArrowRight)) mx += 1;
      if (keys.KeyW || (!state.autoDropInArmed && keys.ArrowUp)) mz -= 1;
      if (keys.KeyS || (!state.autoDropInArmed && keys.ArrowDown)) mz += 1;
    } else {
      if (brother.isTed) {
        if (keys.KeyA) mx -= 1;
        if (keys.KeyD) mx += 1;
        if (keys.KeyW) mz -= 1;
        if (keys.KeyS) mz += 1;
      } else {
        if (keys.ArrowLeft) mx -= 1;
        if (keys.ArrowRight) mx += 1;
        if (keys.ArrowUp) mz -= 1;
        if (keys.ArrowDown) mz += 1;
      }
    }

    const len = Math.hypot(mx, mz);
    if (len > 1) {
      mx /= len;
      mz /= len;
    }
    return { mx, mz };
  }

  function stepBrother(brother, dt, elapsed) {
    // Handle scripted smooth animations (leaf breeze float, ladder climb, mushroom arc, cave crawl)
    if (brother.actionAnim) {
      const anim = brother.actionAnim;
      anim.t += dt / anim.duration;
      const k = Math.min(1, anim.t);
      const ease = k * k * (3 - 2 * k);

      if (anim.type === 'leafFloat') {
        brother.pos.lerpVectors(anim.startPos, anim.targetPos, ease);
        brother.hopOffset = Math.sin(k * Math.PI) * 1.15;
        world.leafCarrier.visible = true;
        world.leafCarrier.position.set(
          brother.pos.x,
          brother.pos.y + brother.hopOffset - 0.04,
          brother.pos.z
        );
        world.leafCarrier.rotation.y += dt * 3.2;
      } else if (anim.type === 'moveLerp') {
        brother.pos.lerpVectors(anim.startPos, anim.targetPos, ease);
        brother.squeezeScale = anim.squeeze ? (1 - Math.sin(k * Math.PI) * 0.24) : 1;
      } else if (anim.type === 'mushroomArc') {
        brother.pos.lerpVectors(anim.startPos, anim.targetPos, ease);
        brother.hopOffset = Math.abs(Math.sin(k * Math.PI * 3)) * 0.72;
      } else if (anim.type === 'caveCrawl') {
        const pingPong = k < 0.5 ? (k * 2) : (1 - (k - 0.5) * 2);
        brother.pos.lerpVectors(anim.entryPos, anim.insidePos, pingPong);
        brother.squeezeScale = 1 - pingPong * 0.28;
      }

      if (k >= 1) {
        if (anim.type === 'leafFloat') world.leafCarrier.visible = false;
        brother.hopOffset = 0;
        brother.squeezeScale = 1;
        brother.lastSafePos.copy(brother.pos);
        brother.actionAnim = null;
      }
      brother.isMoving = true;
      updateBrotherPose(brother, dt, elapsed);
      return;
    }

    if (!state.started || state.transition || state.finaleActive) {
      brother.isMoving = false;
      updateBrotherPose(brother, dt, elapsed);
      return;
    }

    let { mx, mz } = getMoveInputFor(brother);

    // 1-Player Gentle Partner Follow Logic
    if (state.mode === '1p' && state.partnerFollow && state.activeBrother !== brother.id) {
      const leader = state.activeBrother === 'ted' ? ted : robin;
      // Stay politely if resting on one of the Summit Stepping Stones!
      const onSummitStone = state.currentLevel === 3 && brother.pos.y > 6.5 && (
        (brother.isTed && Math.hypot(brother.pos.x - (-1.65), brother.pos.z - 0.45) < 0.6) ||
        (!brother.isTed && Math.hypot(brother.pos.x - (-0.35), brother.pos.z - 0.45) < 0.6)
      );
      if (!onSummitStone) {
        const dx = leader.pos.x - brother.pos.x;
        const dz = leader.pos.z - brother.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 1.35 && Math.abs(leader.pos.y - brother.pos.y) < 1.3) {
          mx = dx / dist;
          mz = dz / dist;
          // In Level 3, convert world follow vector back or skip camera rotation below
          applyMovementVector(brother, mx, mz, dt, false);
          updateBrotherPose(brother, dt, elapsed);
          return;
        }
      }
    }

    applyMovementVector(brother, mx, mz, dt, state.currentLevel === 3);
    updateBrotherPose(brother, dt, elapsed);
  }

  function applyMovementVector(brother, mx, mz, dt, cameraRelative) {
    const speed = brother.isTed ? 4.25 : 4.55;
    brother.hopOffset *= Math.pow(0.08, dt);
    brother.squeezeScale += (1 - brother.squeezeScale) * Math.min(1, dt * 10);

    if (Math.hypot(mx, mz) < 0.02) {
      brother.isMoving = false;
      return;
    }

    let vx = mx;
    let vz = mz;

    if (state.currentLevel === 1) {
      // Strictly 1D along the X-axis!
      vz = 0;
      if (Math.abs(vx) < 0.02) {
        brother.isMoving = false;
        return;
      }
      const nextX = Math.max(-8.6, Math.min(8.5, brother.pos.x + vx * speed * dt));

      // Check if dazzled mossy beetle is blocking x = 0.6!
      if (state.l1.prismState === 0 && brother.pos.x < -0.25 && nextX >= -0.25) {
        showThought(brother, 'The dazzled beetle blocks the arch! Refract the sunbeam over it.', 2.3);
        brother.isMoving = false;
        return;
      }

      brother.pos.x = nextX;
      brother.pos.z = 6.2;
      brother.pos.y = 0;
      brother.facing = vx > 0 ? Math.PI / 2 : -Math.PI / 2;
      brother.isMoving = true;
      brother.lastSafePos.copy(brother.pos);
      return;
    }

    if (cameraRelative) {
      const cosY = Math.cos(state.orbitYaw);
      const sinY = Math.sin(state.orbitYaw);
      // Screen Right = (cosY, -sinY), Screen Forward/Into-Screen = (-sinY, -cosY)
      vx = mx * cosY + mz * sinY;
      vz = -mx * sinY + mz * cosY;
    }

    brother.facing = Math.atan2(vx, vz);
    const stepX = vx * speed * dt;
    const stepZ = vz * speed * dt;

    if (state.currentLevel === 2) {
      const tryFull = evaluate2DWalk(brother, brother.pos.x + stepX, brother.pos.z + stepZ);
      if (tryFull.leafFloat) {
        triggerLeafFloatBack(brother, tryFull.reason);
        return;
      }
      if (tryFull.ok) {
        brother.pos.x += stepX;
        brother.pos.z += stepZ;
        if (tryFull.safe) brother.lastSafePos.copy(brother.pos);
        if (tryFull.lilypad) brother.hopOffset = Math.abs(Math.sin(brother.walkPhase * 1.4)) * 0.28;
        if (tryFull.squeeze) brother.squeezeScale = 0.78;
        brother.isMoving = true;
        return;
      }
      // Smooth shoreline wall-sliding
      const tryX = evaluate2DWalk(brother, brother.pos.x + stepX, brother.pos.z);
      if (tryX.ok) {
        brother.pos.x += stepX;
        if (tryX.safe) brother.lastSafePos.copy(brother.pos);
        brother.isMoving = true;
        return;
      }
      const tryZ = evaluate2DWalk(brother, brother.pos.x, brother.pos.z + stepZ);
      if (tryZ.ok) {
        brother.pos.z += stepZ;
        if (tryZ.safe) brother.lastSafePos.copy(brother.pos);
        brother.isMoving = true;
        return;
      }
      brother.isMoving = false;
      return;
    }

    // Level 3 Multi-Terrace 3D Movement
    const res = evaluate3DSurface(brother, brother.pos.x + stepX, brother.pos.z + stepZ, brother.pos.y);
    if (res.leafFloat) {
      brother.pos.x += stepX * 1.6;
      brother.pos.z += stepZ * 1.6;
      triggerLeafFloatBack(brother, res.reason);
      return;
    }
    if (res.ok) {
      brother.pos.x += stepX;
      brother.pos.z += stepZ;
      brother.pos.y += (res.y - brother.pos.y) * Math.min(1, dt * 16);
      if (res.hop !== undefined) brother.hopOffset = res.hop;
      if (res.safe) brother.lastSafePos.set(brother.pos.x, res.y, brother.pos.z);
      brother.isMoving = true;
      return;
    }

    // Slide cleanly along cliff faces
    const resX = evaluate3DSurface(brother, brother.pos.x + stepX, brother.pos.z, brother.pos.y);
    if (resX.ok) {
      brother.pos.x += stepX;
      brother.pos.y += (resX.y - brother.pos.y) * Math.min(1, dt * 16);
      if (resX.safe) brother.lastSafePos.set(brother.pos.x, resX.y, brother.pos.z);
      brother.isMoving = true;
      return;
    }
    const resZ = evaluate3DSurface(brother, brother.pos.x, brother.pos.z + stepZ, brother.pos.y);
    if (resZ.ok) {
      brother.pos.z += stepZ;
      brother.pos.y += (resZ.y - brother.pos.y) * Math.min(1, dt * 16);
      if (resZ.safe) brother.lastSafePos.set(brother.pos.x, resZ.y, brother.pos.z);
      brother.isMoving = true;
      return;
    }
    brother.isMoving = false;
  }

  function updateBrotherPose(brother, dt, elapsed) {
    brother.root.position.set(
      brother.pos.x,
      brother.pos.y + brother.hopOffset,
      brother.pos.z
    );

    // Smooth yaw turn
    let diff = brother.facing - brother.visual.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    brother.visual.rotation.y += diff * Math.min(1, dt * 14);

    // Squeeze scale for hollow logs & waterfall cave
    const s = brother.bodyScale;
    brother.visual.scale.set(s * brother.squeezeScale, s * brother.squeezeScale, s);

    // Ring brightness (Active brother glows brightly in 1P; both glow warmly in 2P)
    const isHighlighted = state.mode === '2p' || state.activeBrother === brother.id;
    const pulse = 0.88 + Math.sin(elapsed * 4.2 + (brother.isTed ? 0 : 1.5)) * 0.12;
    brother.innerRing.material.opacity = isHighlighted ? 0.92 * pulse : 0.32;
    brother.outerHalo.material.opacity = isHighlighted ? 0.28 * pulse : 0.06;
    const ringScale = isHighlighted ? (1.04 + Math.sin(elapsed * 4.2) * 0.05) : 0.86;
    brother.innerRing.scale.setScalar(ringScale);

    if (brother.isMoving) {
      brother.walkPhase += dt * 11.5;
      const swing = Math.sin(brother.walkPhase) * 0.55;
      brother.leftLeg.rotation.x = swing;
      brother.rightLeg.rotation.x = -swing;
      brother.leftArm.rotation.x = brother.carryingSeed ? -0.85 : -swing * 0.8;
      brother.rightArm.rotation.x = brother.carryingSeed ? -0.85 : swing * 0.8;
      brother.torsoGroup.position.y = 0.56 + Math.abs(Math.cos(brother.walkPhase)) * 0.055;
      brother.headGroup.rotation.z = Math.sin(brother.walkPhase * 0.5) * 0.05;
    } else if (state.finaleActive) {
      // Joyful birthday celebration wave at the summit!
      brother.leftLeg.rotation.x = 0;
      brother.rightLeg.rotation.x = 0;
      brother.rightArm.rotation.x = -2.4 + Math.sin(elapsed * 6.5) * 0.35;
      brother.leftArm.rotation.x = brother.isTed ? -0.3 : (-2.3 - Math.sin(elapsed * 6.5) * 0.35);
      brother.torsoGroup.position.y = 0.56 + Math.abs(Math.sin(elapsed * 3.5)) * 0.05;
    } else {
      // Curious idle (inactive brother in 1P sits/crouches curiously!)
      const sittingCuriously = state.mode === '1p' && !isHighlighted && !state.partnerFollow;
      const targetTorsoY = sittingCuriously ? 0.44 : (0.56 + Math.sin(elapsed * 2.4) * 0.018);
      brother.torsoGroup.position.y += (targetTorsoY - brother.torsoGroup.position.y) * Math.min(1, dt * 8);
      brother.leftLeg.rotation.x += ((sittingCuriously ? -0.95 : 0) - brother.leftLeg.rotation.x) * 0.18;
      brother.rightLeg.rotation.x += ((sittingCuriously ? -0.95 : 0) - brother.rightLeg.rotation.x) * 0.18;
      const armTarget = brother.carryingSeed ? -0.85 : (sittingCuriously ? -0.35 : 0);
      brother.leftArm.rotation.x += (armTarget - brother.leftArm.rotation.x) * 0.18;
      brother.rightArm.rotation.x += (armTarget - brother.rightArm.rotation.x) * 0.18;
      brother.headGroup.rotation.y = Math.sin(elapsed * 1.1 + (brother.isTed ? 0 : 2)) * 0.18;
    }

    // Attach glowing seed to Robin's hands while carried
    if (brother.carryingSeed) {
      brother.carryAnchor.getWorldPosition(world.glowingSeed.position);
    }
  }

  // =========================================================================
  //  PER-LEVEL PUZZLE UPDATES & OPTICS RAY TRACING
  // =========================================================================

  function updateLevel1Puzzles(dt, elapsed) {
    // Smoothly slide & tilt Crystal Prism along wooden rail
    const prismTargets = [
      { x: -4.2, angle: 0 },
      { x: -3.35, angle: 0.46 },
      { x: -2.85, angle: 0.32 }
    ];
    const tgt = prismTargets[state.l1.prismState];
    state.l1.prismX += (tgt.x - state.l1.prismX) * Math.min(1, dt * 9);
    state.l1.prismAngle += (tgt.angle - state.l1.prismAngle) * Math.min(1, dt * 9);
    world.prism1D.position.x = state.l1.prismX;
    world.prismCrystal1D.rotation.z = -state.l1.prismAngle;
    world.prismCrystal1D.rotation.y = elapsed * 0.5;

    // Animate Sleeping Mossy Beetle (puffed up when dazzled in state 0; peaceful sleep in state 1/2)
    const beetleScaleY = state.l1.prismState === 0
      ? 1.12 + Math.sin(elapsed * 9) * 0.06
      : 0.78 + Math.sin(elapsed * 1.8) * 0.04;
    world.beetle.scale.y += (beetleScaleY - world.beetle.scale.y) * Math.min(1, dt * 8);

    // Build 1D Sunbeam Segments
    const pOrigin = new THREE.Vector3(-9.05, 1.05, 6.2);
    const pPrism = new THREE.Vector3(state.l1.prismX, 1.05, 6.2);
    const pArchLens = new THREE.Vector3(0.6, 2.48, 6.2);

    const segments = [[pOrigin, pPrism]];
    if (state.l1.prismState === 0) {
      // Blocked directly by the sleeping beetle!
      segments.push([pPrism, new THREE.Vector3(0.05, 0.75, 6.2)]);
      ui.maskCaption.textContent = 'A sleeping mossy beetle blocks the golden sunbeam…';
    } else if (state.l1.prismState === 1) {
      // Refracted high UP and OVER the beetle, landing past the soil patch
      segments.push([pPrism, pArchLens]);
      segments.push([pArchLens, new THREE.Vector3(8.2, 0.35, 6.2)]);
      ui.maskCaption.textContent = state.l1.seedState === 'planted'
        ? 'Seed planted! Angle the prism to focus sunlight onto the soil patch.'
        : 'Sunbeam refracted overhead! Robin can carry the glowing seed past the beetle.';
    } else if (state.l1.prismState === 2) {
      // Focused cleanly onto the planted seed at x = 6.0!
      const pSoil = new THREE.Vector3(6.0, 0.25, 6.2);
      segments.push([pPrism, pArchLens]);
      segments.push([pArchLens, pSoil]);
      ui.maskCaption.textContent = 'Sunlight nourishes the glowing seed!';

      if (state.l1.seedState === 'planted' && !state.l1.completed) {
        world.vineGroup.visible = true;
        state.l1.vineProgress = Math.min(1, state.l1.vineProgress + dt * 1.15);
        const s = Math.max(0.02, state.l1.vineProgress);
        world.vineGroup.scale.set(s, s, s);
        world.vineGroup.rotation.y = (1 - s) * 2.5;
        if (state.l1.vineProgress >= 1) {
          startTransition1Dto2D();
        }
      }
    }

    rebuildSunbeams(THREE, world.beamsGroup, segments);
  }

  function updateLevel2Puzzles(dt, elapsed) {
    // 1. Sluice Lever, Stream & Floating Log Bridge
    if (state.l2.sluicePulled) {
      state.l2.sluiceAnim = Math.min(1, state.l2.sluiceAnim + dt * 1.25);
      const e = state.l2.sluiceAnim;
      world.sluiceLeverPivot.rotation.z = 0.48 - e * 0.96;
      world.sluiceGate.position.y = 0.35 + e * 0.72;
      world.divertedStream.scale.z = Math.max(0.02, e);

      world.logBridge.position.x = -3.8 + e * 1.6;
      world.logBridge.position.z = 2.1 - e * 1.5;
      world.logBridge.position.y = -0.05 + e * 0.08;
      world.logBridge.rotation.y = 0.45 * (1 - e);

      if (e >= 0.92 && !world.ferns[0].bloomed) {
        world.ferns[0].bloomed = true;
        sound.playFireflyAwaken(2);
      }
    } else {
      world.logBridge.position.y = -0.05 + Math.sin(elapsed * 2.2) * 0.03;
    }

    // 2. Mossy Stone Switch (+6.8, 0, -5.9) — Pressed by Robin!
    const robinOnSwitch = Math.hypot(robin.pos.x - 6.8, robin.pos.z - (-5.9)) < 0.85;
    if (robinOnSwitch && !state.l2.switchPressed) {
      state.l2.switchPressed = true;
      world.ferns[1].bloomed = true;
      sound.playFireflyAwaken(4);
      showToast('Fern 2 bloomed & a sunken Leaf-Mirror rose from the pond!');
      markProgress();
    }

    if (state.l2.switchPressed) {
      world.stoneSwitchPlate2D.position.y = 0.08;
      state.l2.mirror2Rise = Math.min(1, state.l2.mirror2Rise + dt * 1.2);
      world.mirror2Group.position.y = -0.95 * (1 - state.l2.mirror2Rise);
    }

    // 3. Leaf-Mirror Rotation & Exact Vector Reflection Optics
    const targetAng1 = state.l2.mirror1Step * (Math.PI / 4);
    const targetAng2 = state.l2.mirror2Step * (Math.PI / 4);
    world.mirror1.turret.rotation.y += (targetAng1 - world.mirror1.turret.rotation.y) * Math.min(1, dt * 12);
    world.mirror2.turret.rotation.y += (targetAng2 - world.mirror2.turret.rotation.y) * Math.min(1, dt * 12);

    const beamY = 0.95;
    const pStart = new THREE.Vector3(-0.6, beamY, 4.55);
    const pM1 = new THREE.Vector3(-0.6, beamY, 0.6);
    const segments = [[pStart, pM1]];

    // Reflect incoming North ray I = (0, 0, -1) off Mirror 1 normal N1 = (sin a1, 0, cos a1)
    const n1 = new THREE.Vector3(Math.sin(targetAng1), 0, Math.cos(targetAng1));
    const inc1 = new THREE.Vector3(0, 0, -1);
    const dot1 = inc1.dot(n1);
    const ref1 = Math.abs(dot1) < 0.1
      ? inc1.clone()
      : inc1.clone().sub(n1.clone().multiplyScalar(2 * dot1)).normalize();

    // Does reflected ray travel East (+1, 0, 0) to risen Mirror 2 at (+2.6, 0.6)?
    const hitsMirror2 = state.l2.switchPressed && state.l2.mirror2Rise > 0.8 && ref1.x > 0.92 && Math.abs(ref1.z) < 0.2;
    if (hitsMirror2) {
      const pM2 = new THREE.Vector3(2.6, beamY, 0.6);
      segments.push([pM1, pM2]);

      const n2 = new THREE.Vector3(Math.sin(targetAng2), 0, Math.cos(targetAng2));
      const inc2 = new THREE.Vector3(1, 0, 0);
      const dot2 = inc2.dot(n2);
      const ref2 = Math.abs(dot2) < 0.1
        ? inc2.clone()
        : inc2.clone().sub(n2.clone().multiplyScalar(2 * dot2)).normalize();

      // Does Mirror 2 reflect North (0, 0, -1) onto Fern 3 at (+2.6, -2.1)?
      const hitsFern3 = ref2.z < -0.92 && Math.abs(ref2.x) < 0.2;
      if (hitsFern3) {
        segments.push([pM2, new THREE.Vector3(2.6, 0.65, -2.1)]);
        if (!world.ferns[2].bloomed) {
          world.ferns[2].bloomed = true;
          sound.playFireflyAwaken(6);
          showToast('Golden sunlight illuminated Fern 3!');
          markProgress();
        }
      } else {
        segments.push([pM2, pM2.clone().add(ref2.multiplyScalar(4.8))]);
      }
    } else {
      segments.push([pM1, pM1.clone().add(ref1.multiplyScalar(4.8))]);
    }

    rebuildSunbeams(THREE, world.beamsGroup, segments);

    // Animate all 3 Ferns unfurling & check Level 2 victory!
    let allBloomed = true;
    world.ferns.forEach((f) => {
      if (f.bloomed) {
        f.bloomProgress = Math.min(1, f.bloomProgress + dt * 1.4);
        f.frondMat.color.setHex(COLORS.fernLush);
        f.glowSprite.material.opacity = 0.72 * f.bloomProgress;
        f.fronds.forEach((blade) => {
          blade.rotation.x = 0.35 + f.bloomProgress * 0.75;
        });
      } else {
        allBloomed = false;
      }
    });

    if (allBloomed && world.ferns[2].bloomProgress >= 0.98 && !state.l2.completed) {
      startTransition2Dto3D();
    }
  }

  function updateLevel3Puzzles(dt, elapsed) {
    // Orbit Camera via Q / R keys
    if (!state.finaleActive) {
      if (keys.KeyQ) state.orbitYaw += dt * 1.45;
      if (keys.KeyR) state.orbitYaw -= dt * 1.45;
    }

    // Animate Cascading Waterfall & Foam Ring
    world.waterfallFoamRing.scale.setScalar(0.94 + Math.sin(elapsed * 5.2) * 0.08);
    world.waterfallCurtain.material.opacity = 0.64 + Math.sin(elapsed * 7.0) * 0.06;

    // 1. Pulley Log Ramp Lowering Animation
    if (state.l3.pulleyLowered) {
      state.l3.rampAnim = Math.min(1, state.l3.rampAnim + dt * 1.4);
      // Slope from (y=2.6, z=3.0) down to (y=0, z=6.1): angle = +0.69 rad downward
      world.rampPivot.rotation.x = -0.95 + state.l3.rampAnim * 1.64;
      world.pulleyWheel.rotation.z = state.l3.rampAnim * Math.PI * 3;
      world.pulleyBasket.position.y = 0.35 + state.l3.rampAnim * 0.55;
    }

    // 2. Touch / Proximity Awakening for Visible Dormant Fireflies (#1, #2, #3, #4)
    world.fireflies.forEach((ff) => {
      if (ff.awakened || !ff.group.visible || ff.isSummitNinth) return;
      [ted, robin].forEach((bro) => {
        const dy = Math.abs((bro.pos.y + 0.7) - ff.homePos.y);
        const dHoriz = Math.hypot(bro.pos.x - ff.homePos.x, bro.pos.z - ff.homePos.z);
        if (dy < 1.15 && dHoriz < 1.25) {
          awakenFirefly(ff);
        }
      });
    });

    // 3. Upper Terrace Sun-Switch (+5.4, 5.8, -6.15) — Pressed by Robin!
    const robinOnSunSwitch =
      Math.abs(robin.pos.y - 5.8) < 0.6 &&
      Math.hypot(robin.pos.x - 5.4, robin.pos.z - (-6.15)) < 0.9;
    if (robinOnSunSwitch && !state.l3.sunSwitchPressed) {
      state.l3.sunSwitchPressed = true;
      world.sunSwitchPlate3D.position.y = 0.02;
      sound.playCrystalShimmer(4);
      showToast('Sun-Switch activated! Golden light reaches the cliffside prism.');
      markProgress();
    }

    // 4. Cliffside Crystal Prism & Stone Archway Illumination
    const targetPrismYaw = state.l3.prismStep * (Math.PI / 4);
    world.prism3DTurret.rotation.y += (targetPrismYaw - world.prism3DTurret.rotation.y) * Math.min(1, dt * 12);

    const beamSegments3D = [];
    if (state.l3.sunSwitchPressed && !state.finaleActive) {
      const pSun = new THREE.Vector3(4.95, 6.45, -5.8);
      const pPrism3 = new THREE.Vector3(4.8, 5.5, 1.2);
      beamSegments3D.push([pSun, pPrism3]);

      if (state.l3.prismStep === 5) {
        // Step 5 aims West-Northwest straight into the Stone Archway Keystone!
        const pKeystone = new THREE.Vector3(1.9, 6.68, -0.4);
        beamSegments3D.push([pPrism3, pKeystone]);

        if (!state.l3.archIlluminated) {
          state.l3.archIlluminated = true;
          world.archKeystoneMat.color.setHex(0xfef08a);
          world.archKeystoneMat.emissiveIntensity = 0.85;
          world.summitBridgeGroup.visible = true;
          awakenFirefly(world.fireflies[6]);
          setTimeout(() => awakenFirefly(world.fireflies[7]), 220);
          showToast('The Stone Archway ignited—releasing 2 fireflies & a path to the summit!');
          markProgress();
        }
      } else {
        const dir = new THREE.Vector3(Math.sin(targetPrismYaw), 0.18, Math.cos(targetPrismYaw));
        beamSegments3D.push([pPrism3, pPrism3.clone().add(dir.multiplyScalar(4.4))]);
      }
    }
    rebuildSunbeams(THREE, world.beamsGroup, beamSegments3D);

    // 5. Summit Stepping Stones -> Awaken the 9th Firefly!
    const tedOnSummitStone =
      ted.pos.y > 6.4 && Math.hypot(ted.pos.x - (-1.65), ted.pos.z - 0.45) < 0.72;
    const robinOnSummitStone =
      robin.pos.y > 6.4 && Math.hypot(robin.pos.x - (-0.35), robin.pos.z - 0.45) < 0.72;

    world.summitStoneTed.pad.material.emissiveIntensity = tedOnSummitStone ? 0.9 : 0.22;
    world.summitStoneRobin.pad.material.emissiveIntensity = robinOnSummitStone ? 0.9 : 0.22;

    if (!state.finaleActive && tedOnSummitStone && robinOnSummitStone) {
      if (state.l3.firefliesCount >= 8) {
        state.l3.summitHoldTimer += dt;
        if (state.l3.summitHoldTimer > 0.35) {
          startBirthdayFinale();
        }
      } else if (state.thoughtTimer <= 0) {
        showThought(
          ted,
          `Awaken all 8 island fireflies first (${state.l3.firefliesCount}/8 found)!`,
          2.6
        );
      }
    } else {
      state.l3.summitHoldTimer = 0;
    }

    // 6. Animate Fireflies (Dormant bob, Lantern Orbit around Ted & Robin, or "9" Starry Constellation!)
    updateFirefliesAndFinale(dt, elapsed);
  }

  function updateFirefliesAndFinale(dt, elapsed) {
    if (state.finaleActive) {
      state.finaleTimer += dt;

      // Smooth golden-hour -> deep starry twilight transition
      state.nightMix = Math.min(1, state.nightMix + dt * 0.34);
      world.updateSky(state.nightMix);
      world.starMat.opacity = state.nightMix * (0.85 + Math.sin(elapsed * 2.1) * 0.12);
      world.hemiLight.intensity = 1.05 - state.nightMix * 0.55;
      world.sunLight.intensity = 1.55 - state.nightMix * 1.05;
      scene.fog.color.lerp(new THREE.Color(0x0c1630), dt * 1.2);

      // Gentle celebratory slow rotation of the 3D island beneath the stars
      if (!state.isDraggingOrbit) {
        state.orbitYaw += dt * 0.22;
        state.orbitPitch += (0.42 - state.orbitPitch) * Math.min(1, dt * 0.8);
        state.orbitDist += (27.5 - state.orbitDist) * Math.min(1, dt * 0.8);
      }
      state.camTarget.lerp(new THREE.Vector3(-0.3, 6.2, -0.2), Math.min(1, dt * 1.2));

      // After 3-second pause enjoying the constellation & chimes, fade in Birthday Card Overlay!
      if (state.finaleTimer >= 3.2 && !state.cardShownOnce) {
        state.cardShownOnce = true;
        ui.birthdayOverlay.classList.remove('hidden');
      }
    }

    // Camera-facing basis vectors so the "9" constellation always reads right-side-up in the sky!
    const rightX = Math.cos(state.orbitYaw);
    const rightZ = -Math.sin(state.orbitYaw);

    world.fireflies.forEach((ff, idx) => {
      if (!ff.group.visible) return;

      // Flutter tiny wings
      const flap = Math.sin(elapsed * 26 + idx) * 0.45;
      ff.leftWing.rotation.y = flap;
      ff.rightWing.rotation.y = -flap;
      ff.halo.scale.setScalar(0.92 + Math.sin(elapsed * 5 + idx) * 0.16);

      if (state.finaleActive) {
        // Swirl gracefully into the "9" Constellation above the 3D island!
        const pt = nineShape2D[idx];
        const swirl = Math.max(0, 1 - state.finaleTimer * 0.42);
        const swirlAng = elapsed * 2.5 + idx * 0.7;
        ff.constellationPos.set(
          -0.4 + rightX * pt.x + Math.cos(swirlAng) * swirl * 1.8,
          pt.y + Math.sin(elapsed * 1.8 + idx) * 0.08,
          -0.3 + rightZ * pt.x + Math.sin(swirlAng) * swirl * 1.8
        );
        ff.currentPos.lerp(ff.constellationPos, Math.min(1, dt * 1.9));
        ff.halo.scale.setScalar(1.35 + Math.sin(elapsed * 4 + idx) * 0.2);
      } else if (ff.awakened) {
        // Orbit Ted & Robin like tiny warm lanterns!
        const host = idx % 2 === 0 ? ted : robin;
        const orbitAng = elapsed * 1.85 + ff.orbitPhase;
        const radius = 0.78 + (idx % 3) * 0.14;
        const target = new THREE.Vector3(
          host.pos.x + Math.cos(orbitAng) * radius,
          host.pos.y + 1.05 + Math.sin(elapsed * 2.6 + idx) * 0.22,
          host.pos.z + Math.sin(orbitAng) * radius
        );
        ff.currentPos.lerp(target, Math.min(1, dt * 4.5));
      } else {
        // Gentle dormant lantern hover
        ff.currentPos.set(
          ff.homePos.x,
          ff.homePos.y + Math.sin(elapsed * 2.4 + idx) * 0.14,
          ff.homePos.z
        );
      }

      ff.group.position.copy(ff.currentPos);
    });

    // Update shimmering golden constellation lines for the "9"
    if (state.finaleActive) {
      const lineAlpha = Math.max(0, Math.min(0.68, (state.finaleTimer - 1.1) * 0.45));
      world.constellationLineMat.opacity = lineAlpha;
      const arr = world.constellationLines.geometry.attributes.position.array;
      world.constEdgePairs.forEach(([a, b], eIdx) => {
        const pA = world.fireflies[a].currentPos;
        const pB = world.fireflies[b].currentPos;
        const base = eIdx * 6;
        arr[base] = pA.x;
        arr[base + 1] = pA.y;
        arr[base + 2] = pA.z;
        arr[base + 3] = pB.x;
        arr[base + 4] = pB.y;
        arr[base + 5] = pB.z;
      });
      world.constellationLines.geometry.attributes.position.needsUpdate = true;
    }
  }

  // =========================================================================
  //  CAMERA & TRANSITION CONTROLLER + FLOATING SCREEN-SPACE PROMPTS
  // =========================================================================

  function updateCameraAndTransitions(dt) {
    aspect = window.innerWidth / Math.max(1, window.innerHeight);

    if (state.transition) {
      const tr = state.transition;
      tr.t += dt / tr.duration;
      const raw = Math.min(1, tr.t);
      const ease = raw * raw * (3 - 2 * raw);

      if (tr.type === '1d_to_2d') {
        // Smoothly open 1D horizontal mask vertically & pull orthographic camera up to top-down 2D!
        const barVh = 25 * (1 - ease);
        ui.mask1D.style.setProperty('--mask-bar-height', `${barVh.toFixed(2)}vh`);
        world.silhouetteMaterials.forEach((m) => { m.opacity = Math.max(0, 1 - ease * 1.4); });

        state.camPos.lerpVectors(tr.startPos, tr.endPos, ease);
        state.camTarget.lerpVectors(tr.startTarget, tr.endTarget, ease);
        state.orthoHalfH = tr.startHalfH + (tr.endHalfH - tr.startHalfH) * ease;

        if (raw >= 1) {
          setupLevel(2);
        }
      } else if (tr.type === '2d_to_3d') {
        // Extrude 3D cliffs, trees, rocks, and waterfall upward out of the 2D plane
        world.extrude3D.scale.y = 0.04 + ease * 0.96;
        world.underIsland3D.scale.y = 0.02 + ease * 0.98;

        // Smooth Hitchcock Dolly-Zoom from 2° Ortho-matched FOV to 38° 3D Diorama Perspective!
        const fov = 2.0 + ease * 36.0;
        const halfH = 8.9 - ease * 0.3;
        const dist = halfH / Math.tan(THREE.MathUtils.degToRad(fov * 0.5));
        const pitch = 1.51 - ease * (1.51 - 0.56); // From top-down (~86.5° elevation) to cozy 3D angle
        const yaw = ease * 0.48;

        state.camTarget.set(0, ease * 2.3, -0.1 * (1 - ease));
        perspCam.fov = fov;
        perspCam.aspect = aspect;
        perspCam.near = Math.max(0.5, dist - 36);
        perspCam.far = dist + 95;
        perspCam.updateProjectionMatrix();

        perspCam.position.set(
          state.camTarget.x + Math.sin(yaw) * Math.cos(pitch) * dist,
          state.camTarget.y + Math.sin(pitch) * dist,
          state.camTarget.z + Math.cos(yaw) * Math.cos(pitch) * dist
        );
        perspCam.lookAt(state.camTarget);

        if (raw >= 1) {
          setupLevel(3);
        }
        return;
      }
    }

    if (activeCamera === orthoCam) {
      if (state.currentLevel === 1 && !state.transition) {
        // Gently track midpoint of active brother in 1D while keeping full line framed
        const focusBro = state.mode === '1p' ? (state.activeBrother === 'ted' ? ted : robin) : ted;
        const targetX = THREE.MathUtils.clamp(focusBro.pos.x * 0.25, -1.8, 1.8);
        state.camTarget.x += (targetX - state.camTarget.x) * Math.min(1, dt * 4);
        state.camPos.x = state.camTarget.x;
      }
      orthoCam.left = -state.orthoHalfH * aspect;
      orthoCam.right = state.orthoHalfH * aspect;
      orthoCam.top = state.orthoHalfH;
      orthoCam.bottom = -state.orthoHalfH;
      orthoCam.updateProjectionMatrix();
      orthoCam.position.copy(state.camPos);
      orthoCam.lookAt(state.camTarget);
    } else {
      perspCam.aspect = aspect;
      perspCam.updateProjectionMatrix();
      perspCam.position.set(
        state.camTarget.x + Math.sin(state.orbitYaw) * Math.cos(state.orbitPitch) * state.orbitDist,
        state.camTarget.y + Math.sin(state.orbitPitch) * state.orbitDist,
        state.camTarget.z + Math.cos(state.orbitYaw) * Math.cos(state.orbitPitch) * state.orbitDist
      );
      perspCam.lookAt(state.camTarget);
    }
  }

  const projVec = new THREE.Vector3();
  function projectToScreen(worldVec, yOffset = 0) {
    projVec.copy(worldVec);
    projVec.y += yOffset;
    projVec.project(activeCamera);
    if (projVec.z > 1) return null;
    return {
      x: (projVec.x * 0.5 + 0.5) * window.innerWidth,
      y: (-projVec.y * 0.5 + 0.5) * window.innerHeight
    };
  }

  function updateWorldSpaceUI(dt, elapsed) {
    // Owl gentle head bob
    if (world.owlRig.userData.head) {
      world.owlRig.userData.head.rotation.z = Math.sin(elapsed * 1.6) * 0.12;
      world.owlRig.userData.head.rotation.y = Math.cos(elapsed * 0.9) * 0.22;
    }

    if (!state.started || state.transition || state.finaleActive) {
      ui.promptTed.classList.add('hidden');
      ui.promptRobin.classList.add('hidden');
      ui.hintBubble.classList.add('hidden');
      ui.thoughtBubble.classList.add('hidden');
      return;
    }

    // 1. Contextual Interaction Prompts
    function updatePromptFor(brother, el, keyLabel, isRobinStyle) {
      if (state.mode === '1p' && state.activeBrother !== brother.id) {
        el.classList.add('hidden');
        return;
      }
      const act = findNearestInteraction(brother);
      if (!act) {
        el.classList.add('hidden');
        return;
      }
      const scr = projectToScreen(act.pos, 0.35);
      if (!scr) {
        el.classList.add('hidden');
        return;
      }
      el.classList.toggle('robin-style', isRobinStyle);
      el.innerHTML = `<span class="key-pill">${keyLabel}</span>${act.label}`;
      el.style.left = `${scr.x}px`;
      el.style.top = `${scr.y}px`;
      el.classList.remove('hidden');
    }

    updatePromptFor(ted, ui.promptTed, state.mode === '1p' ? 'E / Space' : 'E', false);
    updatePromptFor(robin, ui.promptRobin, state.mode === '1p' ? 'E / Space' : 'Enter', true);

    // 2. Short Thought Feedback Bubble
    if (state.thoughtTimer > 0 && state.thoughtAnchor) {
      state.thoughtTimer -= dt;
      const anchorPos = state.thoughtAnchor.pos || state.thoughtAnchor;
      const scr = projectToScreen(anchorPos, 1.85);
      if (scr && state.thoughtTimer > 0) {
        ui.thoughtBubble.style.left = `${scr.x}px`;
        ui.thoughtBubble.style.top = `${scr.y}px`;
      } else {
        ui.thoughtBubble.classList.add('hidden');
      }
    } else {
      ui.thoughtBubble.classList.add('hidden');
    }

    // 3. Gentle 30-Second Hint Bubble (Above Robin in 1P, or Perched Owl in 2P)
    const idleMs = performance.now() - state.lastProgressTime;
    if (idleMs >= HINT_DELAY_MS) {
      if (!state.hintVisible) {
        state.hintVisible = true;
        if (state.mode === '2p') sound.playOwlCoo();
        else sound.playKalimba(659.25, 0.3, 0.12);
      }
      const clue = getContextualClue();
      if (clue) {
        const useOwl = state.mode === '2p';
        ui.hintSpeaker.textContent = useOwl ? '🦉 Wise Forest Owl' : '✨ Robin’s Idea';
        ui.hintText.textContent = clue;
        const anchor = useOwl ? world.owlGroup.position : robin.pos;
        const scr = projectToScreen(anchor, useOwl ? 1.25 : 1.75);
        if (scr) {
          ui.hintBubble.style.left = `${Math.max(150, Math.min(window.innerWidth - 150, scr.x))}px`;
          ui.hintBubble.style.top = `${Math.max(110, scr.y)}px`;
          ui.hintBubble.classList.remove('hidden');
        }
      }
    } else {
      ui.hintBubble.classList.add('hidden');
    }
  }

  // ---------- Window Resize ----------
  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    updateCameraAndTransitions(0);
  });

  // Initialize decorative background scene on Title Screen
  setupLevel(1);

  // ---------- Main Animation Loop ----------
  let lastTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const elapsed = now * 0.001;

    // Gentle drift of forest motes
    world.motes.rotation.y = elapsed * 0.04;
    world.motes.position.y = Math.sin(elapsed * 0.7) * 0.18;

    stepBrother(ted, dt, elapsed);
    stepBrother(robin, dt, elapsed);

    if (!state.transition) {
      if (state.currentLevel === 1) updateLevel1Puzzles(dt, elapsed);
      else if (state.currentLevel === 2) updateLevel2Puzzles(dt, elapsed);
      else if (state.currentLevel === 3) updateLevel3Puzzles(dt, elapsed);
    }

    updateCameraAndTransitions(dt);
    updateWorldSpaceUI(dt, elapsed);

    renderer.render(scene, activeCamera);
  }

  requestAnimationFrame(animate);
};
