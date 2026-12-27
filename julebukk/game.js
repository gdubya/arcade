// Romjulens Julebukk — Navigate a snowy Norwegian hyttefelt & sing carols for gift prizes!
(function () {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const topBarEl = document.querySelector(".top-bar");
  const backBtn = document.getElementById("back-btn");
  const titleChipEl = document.getElementById("title-chip");
  const langBtn = document.getElementById("lang-btn");
  const songsBtn = document.getElementById("songs-btn");
  const micBtn = document.getElementById("mic-btn");
  const fullscreenBtn = document.getElementById("fullscreen-btn");
  const muteBtn = document.getElementById("mute-btn");
  const pauseBtn = document.getElementById("pause-btn");
  const controlsBarEl = document.getElementById("controls-bar");
  const touchControls = document.getElementById("touch-controls");
  const touchActionBtn = document.getElementById("touch-action-btn");

  const SFX = window.JULE_SFX;
  const LVL = window.JULE_LEVELS;
  const SPR = window.JULE_SPRITES;

  const STORAGE_KEY = "julebukk_hyttefelt_best_v1";
  const PREFS_KEY = "julebukk_hyttefelt_prefs_v1";

  // Logical viewport dimensions
  let W = 960;
  let H = 600;
  let dpr = 1;
  let viewScale = 1;
  let hudTopOffset = 56;

  const LANE_META = [
    { key: "←", altKey: "1", color: "#ef4444", dark: "#7f1d1d", name: "Low" },
    { key: "↓", altKey: "2", color: "#22c55e", dark: "#14532d", name: "Mid" },
    { key: "↑", altKey: "3", color: "#38bdf8", dark: "#0c4a6e", name: "Clear" },
    { key: "→", altKey: "4", color: "#fbbf24", dark: "#78350f", name: "High" },
  ];

  function detectDefaultPrefs() {
    let isNorwegian = false;
    try {
      const navLang = (navigator.language || "").toLowerCase();
      isNorwegian =
        navLang.startsWith("no") || navLang.startsWith("nb") || navLang.startsWith("nn");
    } catch (_) {}
    return {
      lang: isNorwegian ? "no" : "en",
      songbook: isNorwegian ? "no" : "mix",
      singMode: "karaoke",
    };
  }

  function loadPrefs() {
    const fallback = detectDefaultPrefs();
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const lang = parsed.lang === "no" || parsed.lang === "en" ? parsed.lang : fallback.lang;
        const songbook = ["en", "no", "mix"].includes(parsed.songbook)
          ? parsed.songbook
          : fallback.songbook;
        const singMode = ["karaoke", "voice", "buttons"].includes(parsed.singMode)
          ? parsed.singMode
          : fallback.singMode;
        return { lang, songbook, singMode };
      }
    } catch (_) {}
    return fallback;
  }

  function savePrefs() {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({
          lang: currentLang,
          songbook: currentSongbook,
          singMode: currentSingMode,
        })
      );
    } catch (_) {}
  }

  const initialPrefs = loadPrefs();
  let currentLang = initialPrefs.lang;
  let currentSongbook = initialPrefs.songbook;
  // Singing gameplay modes: "karaoke" (Pitch + Rhythm, default) | "voice" (Voice Beat) | "buttons"
  let currentSingMode = initialPrefs.singMode;

  function T() {
    return (LVL.I18N && LVL.I18N[currentLang]) || LVL.I18N.en;
  }

  function fmt(template, vars) {
    let out = template || "";
    const keysList = Object.keys(vars || {});
    for (let i = 0; i < keysList.length; i++) {
      const k = keysList[i];
      out = out.split(`{${k}}`).join(String(vars[k]));
    }
    return out;
  }

  function drawRoundRect(x, y, w, h, r) {
    SPR.roundRect(ctx, x, y, w, h, r);
  }

  function loadBest() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          score: Number(parsed.score) || 0,
          gifts: Number(parsed.gifts) || 0,
          stars: Number(parsed.stars) || 0,
        };
      }
    } catch (_) {}
    return { score: 0, gifts: 0, stars: 0 };
  }

  function saveBest(record) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
    } catch (_) {}
  }

  let bestRecord = loadBest();
  let newBestScore = false;

  // Game modes: "title" | "explore" | "carol" | "result" | "finale" | "paused"
  let mode = "title";
  let pausedFromMode = "explore";
  let time = 0;

  // Player state
  const player = {
    x: 0,
    y: 135,
    vx: 0,
    vy: 0,
    facingX: 0,
    facingY: 1,
    moving: false,
    warmth: 1.0,
    onPath: true,
    onIce: false,
    stepTimer: 0,
    score: 0,
  };

  const camera = { x: 0, y: 80 };

  // Per-cabin progress: id -> { stars: 0..3, bestHarmony: 0, attempts: 0, doorOpen: 0 }
  let cabinProgress = {};
  let nearbyCabin = null;
  let finaleShownThisRun = false;

  // World scenery & ambient life
  let trees = [];
  let torches = [];
  let snowmen = [];
  let sleds = [];
  let gloggSpots = [];
  let critters = [];
  let footprints = [];
  let particles = [];
  let popups = [];
  let snowflakes = [];

  // Banner toast
  const banner = { text: "", sub: "", timer: 0 };

  // Active Carol Singing Session
  const carolSession = {
    cabin: null,
    carol: null,
    songbookUsed: "mix",
    phase: "knocking", // "knocking" | "countdown" | "singing" | "finishing"
    phaseTimer: 0,
    countdownBeat: 3,
    songTime: -1.2,
    nextBeatIndex: 0,
    notes: [],
    streak: 0,
    maxStreak: 0,
    perfectCount: 0,
    goodCount: 0,
    missCount: 0,
    harmonyUnits: 0,
    harmonyPct: 50,
    songScore: 0,
    lastJudgment: "",
    lastJudgmentKey: "",
    lastJudgmentColor: "#fde047",
    lastJudgmentTimer: 0,
    singQuality: "idle",
    singMouthTimer: 0,
    occupantMood: "idle",
    laneFlashes: [0, 0, 0, 0],
    bellHitBoxes: [],
    carolActionBoxes: [],
    lastResolvedMidi: null,
    articulatedSincePrev: true,
    voiceLatchUntil: -99,
    orbX: 0.5,
    pitchHint: "",
    earnedStars: 0,
    wonNewGift: false,
    upgradedStars: false,
    totalPrizePoints: 0,
  };

  // Interactive UI hitboxes for title, pause, result & finale overlays
  let overlayButtons = [];

  // Input state
  const keys = {
    left: false,
    right: false,
    up: false,
    down: false,
  };
  let pointerWalkActive = false;
  let pointerIdWalk = null;
  let pointerTargetWorldX = 0;
  let pointerTargetWorldY = 0;

  function getFullscreenEl() {
    return document.fullscreenElement || document.webkitFullscreenElement;
  }

  function syncFullscreenBtn() {
    if (!fullscreenBtn || fullscreenBtn.hidden) return;
    const t = T();
    const active = Boolean(getFullscreenEl());
    fullscreenBtn.textContent = active ? t.fullExit : t.fullEnter;
    fullscreenBtn.setAttribute("aria-label", active ? t.fullExitAria : t.fullEnterAria);
  }

  function syncMicBtn() {
    if (!micBtn) return;
    const t = T();
    const compact = (window.innerWidth || 960) <= 600;
    const dict = compact && t.micBtnShort ? t.micBtnShort : t.micBtn;
    micBtn.textContent = (dict && dict[currentSingMode]) || "MIC: KARAOKE";
    micBtn.title = t.micBtnTitle || "";
    const usingMic = currentSingMode !== "buttons";
    const isLive = usingMic && SFX.mic && SFX.mic.status === "listening";
    micBtn.classList.toggle("icon-btn-accent", usingMic && !isLive);
    micBtn.classList.toggle("icon-btn-mic-live", isLive);
  }

  function syncDomLocale() {
    const t = T();
    document.documentElement.lang = currentLang === "no" ? "no" : "en";
    document.title = t.pageTitle;

    for (let i = 0; i < 4; i++) {
      LANE_META[i].name = t.lanes[i] || LANE_META[i].name;
    }

    if (backBtn) {
      backBtn.textContent = t.backToArcade;
      backBtn.title = t.backToArcadeTitle;
    }
    if (titleChipEl) {
      titleChipEl.textContent = t.titleChip;
    }
    if (langBtn) {
      langBtn.textContent = t.langBtn;
      langBtn.title = t.langBtnTitle;
    }
    if (songsBtn) {
      songsBtn.textContent = t.songsBtn[currentSongbook] || t.songsBtn.mix;
      songsBtn.title = t.songsBtnTitle;
    }
    syncMicBtn();
    if (muteBtn) {
      muteBtn.textContent = SFX.muted ? t.sfxOff : t.sfxOn;
    }
    if (pauseBtn) {
      pauseBtn.textContent = mode === "paused" ? t.resume : t.pause;
    }
    if (controlsBarEl) {
      controlsBarEl.innerHTML = t.controlsHtml;
    }
    syncFullscreenBtn();
    syncTouchVisibility();
    resizeCanvas();
  }

  function setLanguage(nextLang, announce = false) {
    const normalized = nextLang === "no" ? "no" : "en";
    if (currentLang === normalized && !announce) return;
    currentLang = normalized;
    savePrefs();
    syncDomLocale();
    if (carolSession.lastJudgmentKey && T()[carolSession.lastJudgmentKey]) {
      carolSession.lastJudgment = T()[carolSession.lastJudgmentKey];
    }
    if (announce) {
      SFX.sleighbell(0, 0.03);
      if (mode === "explore") {
        showBanner(T().langSwitchedTitle, T().langSwitchedSub, 2.4);
      }
    }
  }

  function cycleLanguage(announce = true) {
    setLanguage(currentLang === "en" ? "no" : "en", announce);
  }

  function setSongbook(nextBook, announce = false) {
    const normalized = ["en", "no", "mix"].includes(nextBook) ? nextBook : "mix";
    if (currentSongbook === normalized && !announce) return;
    currentSongbook = normalized;
    savePrefs();
    syncDomLocale();
    if (announce) {
      SFX.sleighbell(0, 0.032);
      if (mode === "explore") {
        const info = T().songbookSwitched[currentSongbook];
        if (info) {
          showBanner(info.title, info.sub, 2.6);
        }
      }
    }
  }

  function cycleSongbook(announce = true) {
    const order = ["mix", "en", "no"];
    const idx = order.indexOf(currentSongbook);
    const next = order[(idx + 1) % order.length];
    setSongbook(next, announce);
  }

  function requestMicForSinging(announceFailure = true) {
    if (currentSingMode === "buttons") return;
    SFX.enableMic().then((ok) => {
      syncMicBtn();
      if (!ok && currentSingMode !== "buttons") {
        currentSingMode = "buttons";
        syncMicBtn();
        if (announceFailure) {
          showBanner(T().micDeniedTitle, T().micDeniedSub, 3.8);
        }
      }
    });
    syncMicBtn();
  }

  function setSingMode(nextMode, announce = false) {
    const normalized = ["karaoke", "voice", "buttons"].includes(nextMode)
      ? nextMode
      : "karaoke";
    const changed = currentSingMode !== normalized;
    currentSingMode = normalized;
    savePrefs();

    if (currentSingMode === "buttons") {
      SFX.disableMic();
    } else {
      requestMicForSinging(true);
    }
    syncMicBtn();

    if (announce && (changed || currentSingMode !== "buttons")) {
      SFX.sleighbell(0, 0.03);
      if (mode === "explore") {
        const info = T().singModeSwitched && T().singModeSwitched[currentSingMode];
        if (info) {
          showBanner(info.title, info.sub, 2.8);
        }
      }
    }
  }

  function cycleSingMode(announce = true) {
    const order = ["karaoke", "voice", "buttons"];
    const idx = order.indexOf(currentSingMode);
    const next = order[(idx + 1) % order.length];
    setSingMode(next, announce);
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(1, rect.width || window.innerWidth || 960);
    const cssH = Math.max(1, rect.height || window.innerHeight || 600);

    viewScale = Math.min(1, cssW / 560, cssH / 460);
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    W = cssW / viewScale;
    H = cssH / viewScale;

    canvas.width = Math.max(1, Math.round(cssW * dpr));
    canvas.height = Math.max(1, Math.round(cssH * dpr));

    if (topBarEl) {
      const barRect = topBarEl.getBoundingClientRect();
      hudTopOffset = Math.max(46, (barRect.bottom - rect.top + 8) / viewScale);
    } else {
      hudTopOffset = 56;
    }

    syncSnowflakes();
  }

  function syncSnowflakes() {
    const target = Math.max(65, Math.min(190, Math.round(85 * ((W * H) / (960 * 600)))));
    while (snowflakes.length < target) {
      snowflakes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 1.1 + Math.random() * 2.3,
        speed: 22 + Math.random() * 36,
        drift: (Math.random() - 0.5) * 24,
        phase: Math.random() * Math.PI * 2,
      });
    }
    if (snowflakes.length > target) {
      snowflakes.length = target;
    }
  }

  function showBanner(text, sub = "", duration = 3.0) {
    banner.text = text;
    banner.sub = sub;
    banner.timer = duration;
  }

  function addPopup(wx, wy, text, color = "#fde047", big = false) {
    popups.push({
      x: wx,
      y: wy,
      text,
      color,
      big,
      life: 1.25,
      maxLife: 1.25,
    });
  }

  function spawnSparkles(wx, wy, count = 12, color = "#fde047", speed = 95) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.3 + Math.random() * 0.85);
      particles.push({
        x: wx,
        y: wy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 24,
        r: 2 + Math.random() * 3,
        color,
        life: 0.4 + Math.random() * 0.4,
        maxLife: 0.8,
      });
    }
  }

  // Distance from point (px, py) to segment (ax, ay)-(bx, by)
  function distToSegment(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq <= 0.0001) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  function isPointOnPlowedPath(px, py, margin = 42) {
    if (Math.hypot(px, py - 68) < 175) return true;
    for (let i = 0; i < LVL.CABINS.length; i++) {
      const c = LVL.CABINS[i];
      if (Math.hypot(px - c.x, py - (c.y + 52)) < 78) return true;
    }
    for (let i = 0; i < LVL.PATHS.length; i++) {
      const poly = LVL.PATHS[i];
      for (let j = 0; j < poly.length - 1; j++) {
        const d = distToSegment(px, py, poly[j][0], poly[j][1], poly[j + 1][0], poly[j + 1][1]);
        if (d <= margin) return true;
      }
    }
    return false;
  }

  function isPointNearCabinOrLandmark(px, py) {
    if (Math.hypot(px, py - 25) < 150) return true;
    const tarn = LVL.FROZEN_TARN;
    const tx = (px - tarn.x) / (tarn.rx + 40);
    const ty = (py - tarn.y) / (tarn.ry + 40);
    if (tx * tx + ty * ty <= 1) return true;

    for (let i = 0; i < LVL.CABINS.length; i++) {
      const c = LVL.CABINS[i];
      if (Math.abs(px - c.x) < 145 && Math.abs(py - c.y) < 130) return true;
    }
    for (let i = 0; i < LVL.FIREPITS.length; i++) {
      const fp = LVL.FIREPITS[i];
      if (Math.hypot(px - fp.x, py - fp.y) < 75) return true;
    }
    return false;
  }

  // Deterministic pseudo-random generator so the hyttefelt forest looks charming & consistent
  function buildHyttefeltWorld() {
    trees = [];
    torches = [];
    snowmen = [];
    sleds = [];

    let seed = 12272026;
    function rand() {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    }

    [
      [-72, 165],
      [72, 165],
      [-115, 22],
      [115, 22],
    ].forEach(([tx, ty]) => torches.push({ x: tx, y: ty }));

    LVL.CABINS.forEach((c, idx) => {
      torches.push({ x: c.x - 42, y: c.y + 62 });
      torches.push({ x: c.x + 42, y: c.y + 62 });
      if (idx % 2 === 0) {
        sleds.push({ x: c.x - 84, y: c.y + 24, flip: 1 });
      } else {
        snowmen.push({ x: c.x + 88, y: c.y + 30 });
      }
    });

    snowmen.push({ x: -120, y: -285 });
    sleds.push({ x: 118, y: -270, flip: -1 });

    for (let i = 0; i < 290; i++) {
      const px = (rand() * 2 - 1) * (LVL.WORLD_HALF_W - 30);
      const py = (rand() * 2 - 1) * (LVL.WORLD_HALF_H - 30);
      const onEdge =
        Math.abs(px) > LVL.WORLD_HALF_W - 140 || Math.abs(py) > LVL.WORLD_HALF_H - 120;

      if (isPointOnPlowedPath(px, py, onEdge ? 44 : 58)) continue;
      if (isPointNearCabinOrLandmark(px, py)) continue;

      let tooClose = false;
      for (let k = 0; k < trees.length; k++) {
        if (Math.hypot(trees[k].x - px, trees[k].y - py) < 52) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      trees.push({
        x: px,
        y: py,
        scale: 0.85 + rand() * 0.45,
        variant: rand() < 0.5 ? 0 : 1,
        r: 16,
      });
    }
  }

  function getGiftsWonCount() {
    let count = 0;
    for (let i = 0; i < LVL.CABINS.length; i++) {
      const st = cabinProgress[LVL.CABINS[i].id];
      if (st && st.stars > 0) count++;
    }
    return count;
  }

  function getTotalStarsCount() {
    let total = 0;
    for (let i = 0; i < LVL.CABINS.length; i++) {
      const st = cabinProgress[LVL.CABINS[i].id];
      if (st) total += st.stars;
    }
    return total;
  }

  function updateBestRecords() {
    const gifts = getGiftsWonCount();
    const stars = getTotalStarsCount();
    let changed = false;
    if (player.score > bestRecord.score) {
      bestRecord.score = player.score;
      newBestScore = true;
      changed = true;
    }
    if (gifts > bestRecord.gifts) {
      bestRecord.gifts = gifts;
      changed = true;
    }
    if (stars > bestRecord.stars) {
      bestRecord.stars = stars;
      changed = true;
    }
    if (changed) {
      saveBest(bestRecord);
    }
  }

  function syncTouchVisibility() {
    if (!touchControls) return;
    const hideForOverlay = mode !== "explore";
    touchControls.classList.toggle("hidden-for-overlay", hideForOverlay);
    if (touchActionBtn && mode === "explore") {
      const t = T();
      if (nearbyCabin) {
        touchActionBtn.classList.add("ready");
        touchActionBtn.textContent = t.touchKnock;
      } else {
        touchActionBtn.classList.remove("ready");
        touchActionBtn.textContent = t.touchSing;
      }
    }
  }

  function resetGame(startExploring = true) {
    newBestScore = false;
    finaleShownThisRun = false;

    player.x = 0;
    player.y = 142;
    player.vx = 0;
    player.vy = 0;
    player.facingX = 0;
    player.facingY = 1;
    player.moving = false;
    player.warmth = 1.0;
    player.onPath = true;
    player.onIce = false;
    player.score = 0;

    camera.x = player.x;
    camera.y = player.y - 25;

    cabinProgress = {};
    LVL.CABINS.forEach((c) => {
      cabinProgress[c.id] = {
        stars: 0,
        bestHarmony: 0,
        attempts: 0,
        doorOpen: 0,
      };
    });

    gloggSpots = LVL.GLOGG_SPOTS.map((g) => ({
      x: g.x,
      y: g.y,
      collected: false,
    }));

    critters = [
      {
        type: "fjosnisse",
        x: -230,
        y: -115,
        homeX: -230,
        homeY: -115,
        vx: 42,
        vy: 14,
        dir: 1,
        greetedCooldown: 0,
      },
      {
        type: "fjosnisse",
        x: 270,
        y: 265,
        homeX: 270,
        homeY: 265,
        vx: -38,
        vy: 16,
        dir: -1,
        greetedCooldown: 0,
      },
      {
        type: "moose",
        x: -420,
        y: -470,
        homeX: -420,
        homeY: -470,
        vx: 26,
        vy: 6,
        dir: 1,
        greetedCooldown: 0,
      },
    ];

    footprints = [];
    particles = [];
    popups = [];
    nearbyCabin = null;
    pointerWalkActive = false;
    pointerIdWalk = null;

    if (startExploring) {
      mode = "explore";
      const t = T();
      pauseBtn.textContent = t.pause;
      showBanner(t.welcomeTitle, t.welcomeSub, 3.8);
      SFX.init();
      if (currentSingMode !== "buttons") {
        requestMicForSinging(true);
      }
      SFX.startMusic("explore");
    }
    syncTouchVisibility();
  }

  // =========================================================
  // CAROL SINGING MINIGAME LOGIC
  // =========================================================
  function startCarolAtCabin(cabin) {
    if (!cabin) return;
    const carol = LVL.getCabinCarol(cabin, currentSongbook);
    if (!carol) return;

    pointerWalkActive = false;
    pointerIdWalk = null;
    keys.left = false;
    keys.right = false;
    keys.up = false;
    keys.down = false;

    player.x = cabin.x;
    player.y = cabin.y + 66;
    player.vx = 0;
    player.vy = 0;
    player.moving = false;
    player.facingX = 0;
    player.facingY = -1;
    player.warmth = Math.min(1, player.warmth + 0.25);

    carolSession.cabin = cabin;
    carolSession.carol = carol;
    carolSession.songbookUsed = currentSongbook;
    carolSession.phase = "knocking";
    carolSession.phaseTimer = 0;
    carolSession.countdownBeat = 3;
    carolSession.songTime = -carol.beatSec * 3;
    carolSession.nextBeatIndex = 0;
    carolSession.notes = carol.notes.map((n) => ({
      ...n,
      status: "pending",
      hitTimeOffset: 0,
      voicedFrames: 0,
      perfectFrames: 0,
      goodFrames: 0,
      offKeyFrames: 0,
      semiWeightedSum: 0,
      claritySum: 0,
      firstInTuneAbsDt: Infinity,
      articulated: false,
    }));
    carolSession.streak = 0;
    carolSession.maxStreak = 0;
    carolSession.perfectCount = 0;
    carolSession.goodCount = 0;
    carolSession.missCount = 0;
    carolSession.harmonyUnits = 0;
    carolSession.harmonyPct = 0;
    carolSession.songScore = 0;
    carolSession.lastJudgment = "";
    carolSession.lastJudgmentKey = "";
    carolSession.lastJudgmentTimer = 0;
    carolSession.singQuality = "idle";
    carolSession.singMouthTimer = 0;
    carolSession.occupantMood = "idle";
    carolSession.laneFlashes = [0, 0, 0, 0];
    carolSession.carolActionBoxes = [];
    carolSession.lastResolvedMidi = null;
    carolSession.articulatedSincePrev = true;
    carolSession.voiceLatchUntil = -99;
    carolSession.orbX = 0.5;
    carolSession.pitchHint = "";
    carolSession.earnedStars = 0;
    carolSession.wonNewGift = false;
    carolSession.upgradedStars = false;
    carolSession.totalPrizePoints = 0;

    if (currentSingMode !== "buttons" && SFX.mic.status !== "listening") {
      requestMicForSinging(true);
    }

    mode = "carol";
    SFX.stopMusic();
    SFX.knock();
    syncTouchVisibility();
  }

  function triggerCarolLane(laneIndex) {
    if (mode !== "carol") return;
    if (currentSingMode !== "buttons" && SFX.mic && SFX.mic.status === "listening") return;
    if (carolSession.phase !== "singing" && carolSession.phase !== "countdown") return;
    if (laneIndex < 0 || laneIndex > 3) return;

    carolSession.laneFlashes[laneIndex] = 1.0;

    const tNow = carolSession.songTime;
    let bestNote = null;
    let bestAbsDiff = Infinity;

    for (let i = 0; i < carolSession.notes.length; i++) {
      const n = carolSession.notes[i];
      if (n.status !== "pending" || n.lane !== laneIndex) continue;
      const diff = Math.abs(n.time - tNow);
      if (diff <= 0.34 && diff < bestAbsDiff) {
        bestAbsDiff = diff;
        bestNote = n;
      }
    }

    if (!bestNote) {
      let wrongLaneNote = null;
      for (let i = 0; i < carolSession.notes.length; i++) {
        const n = carolSession.notes[i];
        if (n.status === "pending" && Math.abs(n.time - tNow) <= 0.14) {
          wrongLaneNote = n;
          break;
        }
      }
      if (wrongLaneNote) {
        wrongLaneNote.status = "miss";
        registerNoteOutcome(wrongLaneNote, "miss", "judgeWrong");
      } else if (carolSession.phase === "singing") {
        carolSession.streak = 0;
        carolSession.singQuality = "miss";
        carolSession.singMouthTimer = 0.22;
        SFX.singNote(240 + laneIndex * 55, 0.16, "miss");
      }
      return;
    }

    if (bestAbsDiff <= 0.115) {
      bestNote.status = "perfect";
      registerNoteOutcome(bestNote, "perfect", "judgePerfect");
    } else if (bestAbsDiff <= 0.24) {
      bestNote.status = "good";
      registerNoteOutcome(bestNote, "good", "judgeGood");
    } else {
      bestNote.status = "miss";
      registerNoteOutcome(bestNote, "miss", "judgeEarly");
    }
  }

  function registerNoteOutcome(note, quality, labelKey) {
    const cabin = carolSession.cabin;
    carolSession.singQuality = quality;
    carolSession.singMouthTimer = Math.max(0.28, Math.min(0.55, note.dur));
    carolSession.lastJudgmentKey = labelKey;
    carolSession.lastJudgment = T()[labelKey] || labelKey;
    carolSession.lastJudgmentTimer = 0.85;

    const warmthMult = player.warmth >= 0.75 ? 1.1 : 1.0;

    if (quality === "perfect") {
      carolSession.perfectCount++;
      carolSession.streak++;
      if (carolSession.streak > carolSession.maxStreak) {
        carolSession.maxStreak = carolSession.streak;
      }
      carolSession.harmonyUnits += 1.0;
      const pts = Math.round((150 + Math.min(12, carolSession.streak) * 15) * warmthMult);
      carolSession.songScore += pts;
      carolSession.lastJudgmentColor = "#fde047";
      carolSession.occupantMood = carolSession.streak >= 4 ? "ecstatic" : "happy";
      SFX.singNote(note.freq, note.dur, "perfect");
      spawnSparkles(cabin.x + (Math.random() - 0.5) * 34, cabin.y + 8, 8, "#fde047", 75);
    } else if (quality === "good") {
      carolSession.goodCount++;
      carolSession.streak++;
      if (carolSession.streak > carolSession.maxStreak) {
        carolSession.maxStreak = carolSession.streak;
      }
      carolSession.harmonyUnits += 0.65;
      const pts = Math.round((95 + Math.min(8, carolSession.streak) * 8) * warmthMult);
      carolSession.songScore += pts;
      carolSession.lastJudgmentColor = "#4ade80";
      carolSession.occupantMood = "happy";
      SFX.singNote(note.freq, note.dur, "good");
    } else {
      carolSession.missCount++;
      carolSession.streak = 0;
      carolSession.lastJudgmentColor = "#fb7185";
      carolSession.occupantMood = "amused";
      SFX.singNote(note.freq, 0.2, "miss");
    }

    const total = Math.max(1, carolSession.notes.length);
    carolSession.harmonyPct = Math.min(
      100,
      Math.round((carolSession.harmonyUnits / total) * 100)
    );
  }

  function finishCarolPerformance() {
    const cabin = carolSession.cabin;
    const prog = cabinProgress[cabin.id];
    prog.attempts++;

    const total = Math.max(1, carolSession.notes.length);
    const pct = Math.min(100, Math.round((carolSession.harmonyUnits / total) * 100));
    carolSession.harmonyPct = pct;

    let stars = 0;
    if (pct >= 90) stars = 3;
    else if (pct >= 78) stars = 2;
    else if (pct >= 60) stars = 1;

    carolSession.earnedStars = stars;
    carolSession.wonNewGift = prog.stars === 0 && stars > 0;
    carolSession.upgradedStars = prog.stars > 0 && stars > prog.stars;

    let giftBonus = 0;
    if (carolSession.wonNewGift) {
      giftBonus = cabin.gift.basePoints + stars * 150;
    } else if (carolSession.upgradedStars) {
      giftBonus = (stars - prog.stars) * 200;
    }

    const awardedScore =
      carolSession.wonNewGift || carolSession.upgradedStars
        ? carolSession.songScore + giftBonus
        : stars > 0
        ? Math.round(carolSession.songScore * 0.25)
        : 25;

    carolSession.totalPrizePoints = awardedScore;
    player.score += awardedScore;

    if (stars > prog.stars) {
      prog.stars = stars;
    }
    if (pct > prog.bestHarmony) {
      prog.bestHarmony = pct;
    }

    updateBestRecords();

    mode = "result";
    syncTouchVisibility();

    if (stars > 0) {
      SFX.giftPrize(stars);
      spawnSparkles(cabin.x, cabin.y + 18, 22, "#fde047", 130);
    } else {
      SFX.rustySong();
    }
  }

  function closeResultOverlay(retrySong = false) {
    if (retrySong && carolSession.cabin) {
      startCarolAtCabin(carolSession.cabin);
      return;
    }

    if (!finaleShownThisRun && getGiftsWonCount() >= LVL.CABINS.length) {
      finaleShownThisRun = true;
      mode = "finale";
      SFX.villageCelebration();
      SFX.startMusic("finale");
      syncTouchVisibility();
      return;
    }

    mode = "explore";
    SFX.startMusic(getGiftsWonCount() >= LVL.CABINS.length ? "finale" : "explore");
    syncTouchVisibility();
  }

  // =========================================================
  // SIMULATION UPDATE
  // =========================================================
  function update(dt) {
    time += dt;

    for (let i = 0; i < snowflakes.length; i++) {
      const f = snowflakes[i];
      f.x +=
        (f.drift +
          Math.sin(time * 1.4 + f.phase) * 10 -
          (mode === "explore" ? player.vx * 0.08 : 0)) *
        dt;
      f.y += f.speed * dt;
      if (f.y > H + 6) {
        f.y = -6;
        f.x = Math.random() * W;
      }
      if (f.x < -6) f.x = W + 6;
      if (f.x > W + 6) f.x = -6;
    }

    if (banner.timer > 0) {
      banner.timer = Math.max(0, banner.timer - dt);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 90 * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.y -= 34 * dt;
      p.life -= dt;
      if (p.life <= 0) popups.splice(i, 1);
    }

    if (mode === "paused" || mode === "title") {
      return;
    }

    for (let i = 0; i < LVL.CABINS.length; i++) {
      const c = LVL.CABINS[i];
      const prog = cabinProgress[c.id];
      if (!prog) continue;
      const shouldOpen =
        (mode === "carol" || mode === "result") &&
        carolSession.cabin &&
        carolSession.cabin.id === c.id &&
        !(mode === "carol" && carolSession.phase === "knocking" && carolSession.phaseTimer < 0.36);
      const target = shouldOpen ? 1 : 0;
      prog.doorOpen += (target - prog.doorOpen) * Math.min(1, dt * 8);
    }

    if (mode === "carol") {
      updateCarolMode(dt);
      if (carolSession.cabin) {
        const targetCamX = carolSession.cabin.x + (W > 740 ? 115 : 0);
        const targetCamY = carolSession.cabin.y + 10;
        camera.x += (targetCamX - camera.x) * Math.min(1, dt * 6);
        camera.y += (targetCamY - camera.y) * Math.min(1, dt * 6);
      }
      return;
    }

    if (mode !== "explore") {
      return;
    }

    updateExploreMode(dt);
  }

  function updateExploreMode(dt) {
    let ix = 0;
    let iy = 0;
    if (keys.left) ix -= 1;
    if (keys.right) ix += 1;
    if (keys.up) iy -= 1;
    if (keys.down) iy += 1;

    if (ix !== 0 || iy !== 0) {
      const len = Math.hypot(ix, iy);
      ix /= len;
      iy /= len;
      pointerWalkActive = false;
    } else if (pointerWalkActive) {
      const dx = pointerTargetWorldX - player.x;
      const dy = pointerTargetWorldY - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        ix = dx / dist;
        iy = dy / dist;
      } else {
        pointerWalkActive = false;
      }
    }

    const tarn = LVL.FROZEN_TARN;
    const tnx = (player.x - tarn.x) / (tarn.rx - 8);
    const tny = (player.y - tarn.y) / (tarn.ry - 8);
    player.onIce = tnx * tnx + tny * tny <= 1;
    player.onPath = player.onIce || isPointOnPlowedPath(player.x, player.y, 44);

    const warmthSpeedFactor = 0.88 + player.warmth * 0.16;
    const maxSpeed = (player.onIce ? 260 : player.onPath ? 222 : 158) * warmthSpeedFactor;

    if (player.onIce) {
      player.vx += (ix * maxSpeed - player.vx) * Math.min(1, dt * 3.4);
      player.vy += (iy * maxSpeed - player.vy) * Math.min(1, dt * 3.4);
    } else {
      player.vx += (ix * maxSpeed - player.vx) * Math.min(1, dt * 13);
      player.vy += (iy * maxSpeed - player.vy) * Math.min(1, dt * 13);
    }

    const speed = Math.hypot(player.vx, player.vy);
    player.moving = speed > 16;
    if (Math.abs(ix) > 0.05 || Math.abs(iy) > 0.05) {
      player.facingX = ix;
      player.facingY = iy;
    }

    let nextX = player.x + player.vx * dt;
    let nextY = player.y + player.vy * dt;

    nextX = Math.max(-LVL.WORLD_HALF_W + 42, Math.min(LVL.WORLD_HALF_W - 42, nextX));
    nextY = Math.max(-LVL.WORLD_HALF_H + 55, Math.min(LVL.WORLD_HALF_H - 42, nextY));

    for (let i = 0; i < LVL.CABINS.length; i++) {
      const c = LVL.CABINS[i];
      const halfW = 72;
      const topY = c.y - 44;
      const botY = c.y + 30;
      if (nextX > c.x - halfW && nextX < c.x + halfW && nextY > topY && nextY < botY) {
        const overlapLeft = nextX - (c.x - halfW);
        const overlapRight = c.x + halfW - nextX;
        const overlapTop = nextY - topY;
        const overlapBot = botY - nextY;
        const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBot);
        if (minOverlap === overlapLeft) nextX = c.x - halfW;
        else if (minOverlap === overlapRight) nextX = c.x + halfW;
        else if (minOverlap === overlapTop) nextY = topY;
        else nextY = botY;
      }
    }

    const circleBlockers = [{ x: 0, y: -4, r: 28 }];
    for (let i = 0; i < LVL.FIREPITS.length; i++) {
      circleBlockers.push({ x: LVL.FIREPITS[i].x, y: LVL.FIREPITS[i].y, r: 22 });
    }
    for (let i = 0; i < trees.length; i++) {
      const tr = trees[i];
      if (Math.abs(tr.x - nextX) < 48 && Math.abs(tr.y - nextY) < 48) {
        circleBlockers.push({ x: tr.x, y: tr.y, r: tr.r });
      }
    }
    for (let i = 0; i < circleBlockers.length; i++) {
      const b = circleBlockers[i];
      const dx = nextX - b.x;
      const dy = nextY - b.y;
      const dist = Math.hypot(dx, dy);
      const minDist = b.r + 11;
      if (dist > 0.001 && dist < minDist) {
        nextX = b.x + (dx / dist) * minDist;
        nextY = b.y + (dy / dist) * minDist;
      }
    }

    player.x = nextX;
    player.y = nextY;

    if (player.moving && !player.onIce) {
      player.stepTimer -= dt * (speed / 180);
      if (player.stepTimer <= 0) {
        player.stepTimer = 0.27;
        footprints.push({
          x: player.x + (footprints.length % 2 === 0 ? -4 : 4),
          y: player.y + 3,
          deep: !player.onPath,
          life: 6.5,
        });
        if (footprints.length > 90) footprints.shift();
        SFX.footstep(!player.onPath);
      }
    }

    for (let i = footprints.length - 1; i >= 0; i--) {
      footprints[i].life -= dt;
      if (footprints[i].life <= 0) footprints.splice(i, 1);
    }

    let nearFire = false;
    for (let i = 0; i < LVL.FIREPITS.length; i++) {
      if (Math.hypot(player.x - LVL.FIREPITS[i].x, player.y - LVL.FIREPITS[i].y) < 95) {
        nearFire = true;
        break;
      }
    }
    if (nearFire) {
      player.warmth = Math.min(1, player.warmth + dt * 0.45);
    } else if (!player.onPath && player.moving) {
      player.warmth = Math.max(0.35, player.warmth - dt * 0.045);
    } else {
      player.warmth = Math.min(1, player.warmth + dt * 0.02);
    }

    for (let i = 0; i < gloggSpots.length; i++) {
      const g = gloggSpots[i];
      if (!g.collected && Math.hypot(player.x - g.x, player.y - g.y) < 32) {
        g.collected = true;
        player.warmth = 1.0;
        player.score += 150;
        updateBestRecords();
        SFX.warmUp();
        spawnSparkles(g.x, g.y - 14, 14, "#fbbf24", 85);
        addPopup(g.x, g.y - 26, T().popupGlogg, "#fde047", true);
      }
    }

    for (let i = 0; i < critters.length; i++) {
      const cr = critters[i];
      cr.x += cr.vx * dt;
      cr.y += cr.vy * dt;
      if (Math.abs(cr.x - cr.homeX) > 75) {
        cr.vx = -cr.vx;
        cr.dir = Math.sign(cr.vx) || 1;
      }
      if (Math.abs(cr.y - cr.homeY) > 35) {
        cr.vy = -cr.vy;
      }
      if (cr.greetedCooldown > 0) {
        cr.greetedCooldown = Math.max(0, cr.greetedCooldown - dt);
      } else if (Math.hypot(player.x - cr.x, player.y - cr.y) < 52) {
        cr.greetedCooldown = 14;
        if (cr.type === "fjosnisse") {
          player.score += 100;
          updateBestRecords();
          SFX.warmUp();
          spawnSparkles(cr.x, cr.y - 12, 10, "#fde047", 75);
          addPopup(cr.x, cr.y - 28, T().popupNisse, "#fde047", false);
        } else {
          addPopup(cr.x, cr.y - 34, T().popupMoose, "#bae6fd", false);
        }
      }
    }

    let closest = null;
    let closestDist = 78;
    for (let i = 0; i < LVL.CABINS.length; i++) {
      const c = LVL.CABINS[i];
      const d = Math.hypot(player.x - c.x, player.y - (c.y + 46));
      if (d < closestDist) {
        closestDist = d;
        closest = c;
      }
    }
    if (closest !== nearbyCabin) {
      nearbyCabin = closest;
      syncTouchVisibility();
    }

    camera.x += (player.x - camera.x) * Math.min(1, dt * 7.5);
    camera.y += (player.y - 18 - camera.y) * Math.min(1, dt * 7.5);
  }

  const KARAOKE_PERFECT_SEMI = 0.75;
  const KARAOKE_GOOD_SEMI = 1.28;
  const KARAOKE_MIN_CLARITY = 0.54;
  const KARAOKE_EARLY_SEC = 0.13;
  const KARAOKE_LATE_SEC = 0.20;
  const KARAOKE_PERFECT_TIMING = 0.11;

  // Octave-independent signed semitone distance in [-6, +6]
  function foldedSemitoneDiff(sungMidi, targetMidi) {
    let d = (sungMidi - targetMidi) % 12;
    if (d > 6) d -= 12;
    if (d < -6) d += 12;
    return d;
  }

  function getKaraokeLateLimit(note) {
    const nextNote = carolSession.notes[note.index + 1];
    if (!nextNote) return KARAOKE_LATE_SEC;
    return Math.min(KARAOKE_LATE_SEC, Math.max(0.105, (nextNote.time - note.time) * 0.56));
  }

  function tryResolveKaraokeNote(note, dtNote, forceExpire) {
    if (note.status !== "pending") return false;
    const inTuneFrames = note.perfectFrames + note.goodFrames;

    // Immediate off-key fail if sustaining a clearly wrong pitch past the beat
    if (!forceExpire && dtNote >= 0.08 && note.offKeyFrames >= 6 && inTuneFrames === 0) {
      note.status = "miss";
      carolSession.voiceLatchUntil = note.time + 0.12;
      carolSession.articulatedSincePrev = false;
      registerNoteOutcome(note, "miss", "judgeOffKey");
      return true;
    }

    const minFrames = forceExpire
      ? note.dur < 0.28
        ? 2
        : 4
      : note.dur < 0.28
      ? 3
      : note.dur < 0.65
      ? 4
      : 6;

    if (inTuneFrames < minFrames) {
      if (forceExpire) {
        note.status = "miss";
        const missKey = note.offKeyFrames >= 2 ? "judgeOffKey" : "judgeMiss";
        registerNoteOutcome(note, "miss", missKey);
        return true;
      }
      return false;
    }

    const minEvalDt = note.dur >= 0.65 ? 0.085 : 0.05;
    if (!forceExpire && dtNote < minEvalDt) {
      return false;
    }

    if (!forceExpire && note.offKeyFrames > Math.floor(inTuneFrames * 0.6)) {
      return false;
    }

    const meanAbsSemi =
      note.claritySum > 0 ? Math.abs(note.semiWeightedSum / note.claritySum) : 99;

    if (inTuneFrames <= note.offKeyFrames || meanAbsSemi > KARAOKE_GOOD_SEMI) {
      if (forceExpire) {
        note.status = "miss";
        registerNoteOutcome(note, "miss", "judgeOffKey");
        return true;
      }
      return false;
    }

    const prevNote = note.index > 0 ? carolSession.notes[note.index - 1] : null;
    const samePitchAsPrev = Boolean(
      prevNote && Math.abs(prevNote.midi - note.midi) < 0.1 && prevNote.status !== "miss"
    );
    const lackedArticulation = samePitchAsPrev && !note.articulated;

    const isPerfect =
      meanAbsSemi <= KARAOKE_PERFECT_SEMI &&
      note.perfectFrames >= note.goodFrames &&
      note.offKeyFrames <= Math.floor(inTuneFrames * 0.3) &&
      note.firstInTuneAbsDt <= KARAOKE_PERFECT_TIMING &&
      !lackedArticulation;

    const quality = isPerfect ? "perfect" : "good";
    note.status = quality;
    carolSession.laneFlashes[note.lane] = 1.0;
    carolSession.voiceLatchUntil =
      note.time + Math.min(0.15, Math.max(0.075, note.dur * 0.38));
    carolSession.articulatedSincePrev = false;
    carolSession.lastResolvedMidi = note.midi;
    registerNoteOutcome(note, quality, isPerfect ? "judgePerfect" : "judgeGood");
    return true;
  }

  function evaluateMicSinging() {
    if (currentSingMode === "buttons") return;
    const mic = SFX.updateMic();
    if (mic.status !== "listening") return;

    if (mic.voiceActive) {
      if (carolSession.singMouthTimer < 0.14) {
        carolSession.singMouthTimer = 0.14;
      }
      if (carolSession.singQuality === "idle") {
        carolSession.singQuality = "good";
      }
    } else {
      carolSession.pitchHint = "";
      carolSession.articulatedSincePrev = true;
    }

    if (mic.onset) {
      carolSession.voiceLatchUntil = -99;
    }
    if (mic.articulated || !mic.pitchedFrame) {
      carolSession.articulatedSincePrev = true;
    } else if (
      mic.pitchedFrame &&
      carolSession.lastResolvedMidi !== null &&
      Math.abs(foldedSemitoneDiff(mic.midi, carolSession.lastResolvedMidi)) >= 1.2
    ) {
      carolSession.articulatedSincePrev = true;
    }

    // Update live vocal orb position (0..1 across the 4-lane highway)
    const tNow = carolSession.songTime;
    let focusNote = null;
    for (let i = 0; i < carolSession.notes.length; i++) {
      const n = carolSession.notes[i];
      if (n.status === "pending") {
        focusNote = n;
        break;
      }
    }

    if (mic.voiceActive && mic.midi > 0) {
      let targetNorm = 0.5;
      if (currentSingMode === "karaoke" && focusNote && focusNote.time - tNow <= 1.6) {
        const laneCenterNorm = (focusNote.lane + 0.5) / 4;
        const rawDiff = foldedSemitoneDiff(mic.midi, focusNote.midi);
        targetNorm = Math.max(0.06, Math.min(0.94, laneCenterNorm + rawDiff * 0.09));
        if (focusNote.time - tNow <= 0.65 && mic.pitchedFrame && mic.clarity >= KARAOKE_MIN_CLARITY) {
          carolSession.pitchHint =
            Math.abs(rawDiff) <= 0.8 ? "on" : rawDiff < 0 ? "low" : "high";
        }
      } else {
        const chromaNorm = (((mic.midi - 48) % 12) + 12) % 12 / 12;
        targetNorm = 0.08 + chromaNorm * 0.84;
      }
      carolSession.orbX += (targetNorm - carolSession.orbX) * 0.36;
    }

    if (
      carolSession.phase !== "singing" &&
      !(carolSession.phase === "countdown" && tNow >= -0.17)
    ) {
      return;
    }
    if (!focusNote) return;

    const dtNote = tNow - focusNote.time;

    // Voice-Beat Mode: rhythm-only vocal detection (any pitch works!)
    if (currentSingMode === "voice") {
      if (dtNote < -0.17 || dtNote > 0.26) return;
      const canTrigger =
        mic.onset || (mic.voiceActive && dtNote >= -0.05 && tNow >= carolSession.voiceLatchUntil);
      if (canTrigger) {
        const quality = Math.abs(dtNote) <= 0.135 ? "perfect" : "good";
        focusNote.status = quality;
        carolSession.laneFlashes[focusNote.lane] = 1.0;
        carolSession.voiceLatchUntil =
          focusNote.time + Math.min(0.18, Math.max(0.09, focusNote.dur * 0.45));
        registerNoteOutcome(
          focusNote,
          quality,
          quality === "perfect" ? "judgePerfect" : "judgeGood"
        );
      }
      return;
    }

    // Karaoke Mode: Strict Concert-Key Pitch (octave-folded) + Sustained Stability + Rhythm
    const lateLimit = getKaraokeLateLimit(focusNote);
    if (dtNote < -KARAOKE_EARLY_SEC || dtNote > lateLimit) {
      return;
    }

    if (mic.voiceActive && tNow >= carolSession.voiceLatchUntil) {
      if (mic.pitchedFrame && mic.freq > 0 && mic.clarity >= KARAOKE_MIN_CLARITY) {
        const signedSemi = foldedSemitoneDiff(mic.midi, focusNote.midi);
        const absSemi = Math.abs(signedSemi);

        carolSession.pitchHint =
          absSemi <= 0.8 ? "on" : signedSemi < 0 ? "low" : "high";

        if (absSemi <= KARAOKE_GOOD_SEMI) {
          if (absSemi <= KARAOKE_PERFECT_SEMI) {
            focusNote.perfectFrames++;
          } else {
            focusNote.goodFrames++;
          }
          focusNote.semiWeightedSum += signedSemi * mic.clarity;
          focusNote.claritySum += mic.clarity;
          if (carolSession.articulatedSincePrev) {
            focusNote.articulated = true;
          }
          if (focusNote.firstInTuneAbsDt === Infinity || mic.articulated) {
            focusNote.firstInTuneAbsDt = Math.min(focusNote.firstInTuneAbsDt, Math.abs(dtNote));
          }
        } else {
          // Do not penalize pre-beat holdover of the immediately preceding hit note
          const prevNote =
            focusNote.index > 0 ? carolSession.notes[focusNote.index - 1] : null;
          const holdingPrevPreBeat =
            dtNote < -0.02 &&
            prevNote &&
            prevNote.status !== "miss" &&
            Math.abs(foldedSemitoneDiff(mic.midi, prevNote.midi)) <= KARAOKE_GOOD_SEMI;
          if (!holdingPrevPreBeat) {
            focusNote.offKeyFrames++;
          }
        }
      } else {
        focusNote.voicedFrames++;
      }
    }

    tryResolveKaraokeNote(focusNote, dtNote, false);
  }

  function updateCarolMode(dt) {
    for (let i = 0; i < 4; i++) {
      if (carolSession.laneFlashes[i] > 0) {
        carolSession.laneFlashes[i] = Math.max(0, carolSession.laneFlashes[i] - dt * 4.5);
      }
    }
    if (carolSession.lastJudgmentTimer > 0) {
      carolSession.lastJudgmentTimer = Math.max(0, carolSession.lastJudgmentTimer - dt);
    }
    if (carolSession.singMouthTimer > 0) {
      carolSession.singMouthTimer = Math.max(0, carolSession.singMouthTimer - dt);
      if (carolSession.singMouthTimer === 0) {
        carolSession.singQuality = "idle";
      }
    }

    const carol = carolSession.carol;

    if (carolSession.phase === "knocking") {
      if (currentSingMode !== "buttons") {
        SFX.updateMic();
      }
      carolSession.phaseTimer += dt;
      if (carolSession.phaseTimer >= 0.38 && carolSession.phaseTimer - dt < 0.38) {
        SFX.doorOpen();
      }
      if (carolSession.phaseTimer >= 1.35) {
        carolSession.phase = "countdown";
        carolSession.phaseTimer = 0;
        carolSession.countdownBeat = 3;
        carolSession.songTime = -carol.beatSec * 3;
        const tonicCue = carol.bassHz < 115 ? carol.bassHz * 4 : carol.bassHz * 2;
        SFX.countIn(false, tonicCue, carol.bassHz);
      }
      return;
    }

    if (carolSession.phase === "countdown") {
      const prevTime = carolSession.songTime;
      carolSession.songTime += dt;
      evaluateMicSinging();
      const beat2 = -carol.beatSec * 2;
      const beat1 = -carol.beatSec * 1;
      if (prevTime < beat2 && carolSession.songTime >= beat2) {
        carolSession.countdownBeat = 2;
        const fifthCue = carol.bassFifthHz < 115 ? carol.bassFifthHz * 4 : carol.bassFifthHz * 2;
        SFX.countIn(false, fifthCue, carol.bassFifthHz);
      }
      if (prevTime < beat1 && carolSession.songTime >= beat1) {
        carolSession.countdownBeat = 1;
        const startFreq =
          carol.notes && carol.notes.length > 0 ? carol.notes[0].freq : carol.bassHz * 2;
        SFX.countIn(true, startFreq, carol.bassHz);
      }
      if (carolSession.songTime >= 0) {
        carolSession.phase = "singing";
        carolSession.nextBeatIndex = 0;
      }
      return;
    }

    if (carolSession.phase === "singing") {
      carolSession.songTime += dt;

      const beatTime = carolSession.nextBeatIndex * carol.beatSec;
      if (carolSession.songTime >= beatTime && beatTime <= carol.totalDuration - carol.beatSec) {
        const isDownbeat = carolSession.nextBeatIndex % (carol.beatsPerBar || 2) === 0;
        SFX.accompanimentBeat(isDownbeat ? carol.bassHz : carol.bassFifthHz, isDownbeat);
        carolSession.nextBeatIndex++;
      }

      evaluateMicSinging();

      const karaokeLive = currentSingMode === "karaoke" && SFX.mic.status === "listening";
      const voiceLive = currentSingMode === "voice" && SFX.mic.status === "listening";

      for (let i = 0; i < carolSession.notes.length; i++) {
        const n = carolSession.notes[i];
        if (n.status !== "pending") continue;
        if (karaokeLive) {
          const lateLimit = getKaraokeLateLimit(n);
          if (carolSession.songTime > n.time + lateLimit) {
            tryResolveKaraokeNote(n, carolSession.songTime - n.time, true);
          }
        } else {
          const missWindow = voiceLive ? 0.26 : 0.25;
          if (carolSession.songTime > n.time + missWindow) {
            n.status = "miss";
            registerNoteOutcome(n, "miss", "judgeMiss");
          }
        }
      }

      const allResolved = carolSession.notes.every((n) => n.status !== "pending");
      if (allResolved && carolSession.songTime >= carol.totalDuration - carol.beatSec * 0.9) {
        carolSession.phase = "finishing";
        carolSession.phaseTimer = 0;
      }
      return;
    }

    if (carolSession.phase === "finishing") {
      carolSession.phaseTimer += dt;
      if (carolSession.phaseTimer >= 0.7) {
        finishCarolPerformance();
      }
    }
  }

  // =========================================================
  // RENDERING
  // =========================================================
  function worldToScreen(wx, wy) {
    return {
      x: W * 0.5 + (wx - camera.x),
      y: H * 0.5 + (wy - camera.y),
    };
  }

  function screenToWorld(sx, sy) {
    return {
      x: camera.x + (sx - W * 0.5),
      y: camera.y + (sy - H * 0.5),
    };
  }

  function drawSnowWorld() {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, "#122645");
    bgGrad.addColorStop(0.5, "#1b365d");
    bgGrad.addColorStop(1, "#152c4e");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const startCellX = Math.floor((camera.x - W * 0.6) / 220);
    const endCellX = Math.ceil((camera.x + W * 0.6) / 220);
    const startCellY = Math.floor((camera.y - H * 0.6) / 220);
    const endCellY = Math.ceil((camera.y + H * 0.6) / 220);

    ctx.fillStyle = "rgba(186, 220, 255, 0.055)";
    for (let cy = startCellY; cy <= endCellY; cy++) {
      for (let cx = startCellX; cx <= endCellX; cx++) {
        const hx = Math.sin(cx * 12.9898 + cy * 78.233) * 43758.5453;
        const frac = hx - Math.floor(hx);
        const wx = cx * 220 + frac * 90;
        const wy = cy * 220 + ((frac * 7) % 1) * 90;
        const pt = worldToScreen(wx, wy);
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, 75 + frac * 40, 28 + frac * 15, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.strokeStyle = "rgba(214, 236, 255, 0.28)";
    ctx.lineWidth = 82;
    drawPathGeometry();
    ctx.stroke();

    ctx.strokeStyle = "#274975";
    ctx.lineWidth = 68;
    drawPathGeometry();
    ctx.stroke();

    ctx.strokeStyle = "rgba(165, 205, 245, 0.2)";
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 16]);
    drawPathGeometry();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    const plaza = worldToScreen(0, 68);
    ctx.fillStyle = "rgba(214, 236, 255, 0.22)";
    ctx.beginPath();
    ctx.ellipse(plaza.x, plaza.y, 166, 124, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#284b78";
    ctx.beginPath();
    ctx.ellipse(plaza.x, plaza.y, 156, 115, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < LVL.CABINS.length; i++) {
      const c = LVL.CABINS[i];
      const yard = worldToScreen(c.x, c.y + 52);
      ctx.fillStyle = "#274975";
      ctx.beginPath();
      ctx.ellipse(yard.x, yard.y, 70, 44, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const tarn = LVL.FROZEN_TARN;
    const tScreen = worldToScreen(tarn.x, tarn.y);
    ctx.save();
    ctx.fillStyle = "rgba(219, 238, 255, 0.35)";
    ctx.beginPath();
    ctx.ellipse(tScreen.x, tScreen.y, tarn.rx + 8, tarn.ry + 6, 0, 0, Math.PI * 2);
    ctx.fill();

    const iceGrad = ctx.createRadialGradient(
      tScreen.x - 30,
      tScreen.y - 20,
      10,
      tScreen.x,
      tScreen.y,
      tarn.rx
    );
    iceGrad.addColorStop(0, "#7dd3fc");
    iceGrad.addColorStop(0.65, "#38bdf8");
    iceGrad.addColorStop(1, "#0284c7");
    ctx.fillStyle = iceGrad;
    ctx.globalAlpha = 0.58;
    ctx.beginPath();
    ctx.ellipse(tScreen.x, tScreen.y, tarn.rx, tarn.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tScreen.x - 75, tScreen.y - 18);
    ctx.lineTo(tScreen.x - 15, tScreen.y - 36);
    ctx.moveTo(tScreen.x + 10, tScreen.y + 22);
    ctx.lineTo(tScreen.x + 80, tScreen.y + 2);
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < footprints.length; i++) {
      const fp = footprints[i];
      const pt = worldToScreen(fp.x, fp.y);
      ctx.fillStyle = fp.deep
        ? `rgba(11, 24, 46, ${Math.min(0.45, fp.life * 0.1)})`
        : `rgba(14, 30, 56, ${Math.min(0.32, fp.life * 0.08)})`;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, fp.deep ? 4.2 : 3.2, fp.deep ? 2.6 : 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const drawList = [];
    const marginX = W * 0.65 + 140;
    const marginY = H * 0.65 + 140;

    drawList.push({
      sortY: -4,
      draw: () => {
        const p = worldToScreen(0, -4);
        SPR.drawJulegran(ctx, p.x, p.y, time, getGiftsWonCount() >= LVL.CABINS.length);
      },
    });

    for (let i = 0; i < LVL.CABINS.length; i++) {
      const c = LVL.CABINS[i];
      if (Math.abs(c.x - camera.x) > marginX || Math.abs(c.y - camera.y) > marginY) continue;
      const prog = cabinProgress[c.id] || { stars: 0, doorOpen: 0 };
      const isActiveCarolCabin =
        (mode === "carol" || mode === "result") &&
        carolSession.cabin &&
        carolSession.cabin.id === c.id;
      const loc = LVL.getCabinLocale(c, currentLang, currentSongbook);
      drawList.push({
        sortY: c.y + 26,
        draw: () => {
          const p = worldToScreen(c.x, c.y);
          SPR.drawHytte(
            ctx,
            p.x,
            p.y,
            c,
            {
              stars: prog.stars,
              doorOpen: prog.doorOpen,
              isNearby: mode === "explore" && nearbyCabin && nearbyCabin.id === c.id,
              mood: isActiveCarolCabin
                ? carolSession.occupantMood
                : prog.stars > 0
                ? "happy"
                : "idle",
              displayName: loc.name,
            },
            time
          );
        },
      });
    }

    for (let i = 0; i < trees.length; i++) {
      const tr = trees[i];
      if (Math.abs(tr.x - camera.x) > marginX || Math.abs(tr.y - camera.y) > marginY) continue;
      drawList.push({
        sortY: tr.y,
        draw: () => {
          const p = worldToScreen(tr.x, tr.y);
          SPR.drawPineTree(ctx, p.x, p.y, tr.scale, tr.variant);
        },
      });
    }

    for (let i = 0; i < torches.length; i++) {
      const tc = torches[i];
      if (Math.abs(tc.x - camera.x) > marginX || Math.abs(tc.y - camera.y) > marginY) continue;
      drawList.push({
        sortY: tc.y,
        draw: () => {
          const p = worldToScreen(tc.x, tc.y);
          SPR.drawSnowTorch(ctx, p.x, p.y, time);
        },
      });
    }

    for (let i = 0; i < LVL.FIREPITS.length; i++) {
      const fp = LVL.FIREPITS[i];
      if (Math.abs(fp.x - camera.x) > marginX || Math.abs(fp.y - camera.y) > marginY) continue;
      drawList.push({
        sortY: fp.y,
        draw: () => {
          const p = worldToScreen(fp.x, fp.y);
          SPR.drawFirepit(ctx, p.x, p.y, time);
        },
      });
    }

    for (let i = 0; i < LVL.SIGNPOSTS.length; i++) {
      const sp = LVL.SIGNPOSTS[i];
      if (Math.abs(sp.x - camera.x) > marginX || Math.abs(sp.y - camera.y) > marginY) continue;
      drawList.push({
        sortY: sp.y,
        draw: () => {
          const p = worldToScreen(sp.x, sp.y);
          SPR.drawSignpost(ctx, p.x, p.y, sp.text);
        },
      });
    }

    for (let i = 0; i < gloggSpots.length; i++) {
      const gs = gloggSpots[i];
      if (Math.abs(gs.x - camera.x) > marginX || Math.abs(gs.y - camera.y) > marginY) continue;
      drawList.push({
        sortY: gs.y,
        draw: () => {
          const p = worldToScreen(gs.x, gs.y);
          SPR.drawGloggSpot(ctx, p.x, p.y, gs.collected, time);
        },
      });
    }

    for (let i = 0; i < snowmen.length; i++) {
      const sm = snowmen[i];
      if (Math.abs(sm.x - camera.x) > marginX || Math.abs(sm.y - camera.y) > marginY) continue;
      drawList.push({
        sortY: sm.y,
        draw: () => {
          const p = worldToScreen(sm.x, sm.y);
          SPR.drawSnowman(ctx, p.x, p.y, time);
        },
      });
    }
    for (let i = 0; i < sleds.length; i++) {
      const sl = sleds[i];
      if (Math.abs(sl.x - camera.x) > marginX || Math.abs(sl.y - camera.y) > marginY) continue;
      drawList.push({
        sortY: sl.y,
        draw: () => {
          const p = worldToScreen(sl.x, sl.y);
          SPR.drawKicksled(ctx, p.x, p.y, sl.flip);
        },
      });
    }

    for (let i = 0; i < critters.length; i++) {
      const cr = critters[i];
      drawList.push({
        sortY: cr.y,
        draw: () => {
          const p = worldToScreen(cr.x, cr.y);
          if (cr.type === "fjosnisse") {
            SPR.drawFjosnisse(ctx, p.x, p.y, cr.dir, time);
          } else {
            SPR.drawMoose(ctx, p.x, p.y, cr.dir, time);
          }
        },
      });
    }

    drawList.push({
      sortY: player.y,
      draw: () => {
        const p = worldToScreen(player.x, player.y);
        const isSingingNow = mode === "carol" && carolSession.singMouthTimer > 0;
        SPR.drawJulebukk(
          ctx,
          p.x,
          p.y,
          {
            facingX: player.facingX,
            facingY: player.facingY,
            moving: mode === "explore" && player.moving,
            singing: isSingingNow,
            singQuality: mode === "carol" ? carolSession.singQuality : "idle",
            giftsCount: getGiftsWonCount(),
            warmth: player.warmth,
          },
          time
        );
      },
    });

    drawList.sort((a, b) => a.sortY - b.sortY);
    for (let i = 0; i < drawList.length; i++) {
      drawList[i].draw();
    }

    // Interactive Knock Prompt above nearby cabin porch!
    if (mode === "explore" && nearbyCabin) {
      const prog = cabinProgress[nearbyCabin.id];
      const activeCarol = LVL.getCabinCarol(nearbyCabin, currentSongbook);
      const p = worldToScreen(nearbyCabin.x, nearbyCabin.y + 88);
      const bob = Math.sin(time * 6) * 3;
      const t = T();
      const promptText = fmt(
        prog && prog.stars > 0 ? t.promptSingAgain : t.promptKnockSing,
        { carol: activeCarol ? activeCarol.title : "" }
      );

      ctx.save();
      ctx.font = "bold 12px ui-monospace, Menlo, monospace";
      const maxPromptW = W - 24;
      if (ctx.measureText(promptText).width + 26 > maxPromptW) {
        ctx.font = "bold 10.5px ui-monospace, Menlo, monospace";
      }
      const pw = Math.min(maxPromptW, ctx.measureText(promptText).width + 26);
      const px = Math.max(12 + pw * 0.5, Math.min(W - 12 - pw * 0.5, p.x));
      drawRoundRect(px - pw * 0.5, p.y + bob - 15, pw, 30, 15);
      ctx.fillStyle = "rgba(185, 28, 28, 0.95)";
      ctx.fill();
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#fef9c3";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(promptText, px, p.y + bob);
      ctx.restore();
    }

    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      const sp = worldToScreen(pt.x, pt.y);
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = 0; i < popups.length; i++) {
      const pop = popups[i];
      const sp = worldToScreen(pop.x, pop.y);
      ctx.save();
      ctx.globalAlpha = Math.min(1, pop.life * 1.5);
      ctx.font = pop.big
        ? "bold 15px ui-monospace, Menlo, monospace"
        : "bold 12px ui-monospace, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(8, 17, 32, 0.9)";
      ctx.strokeText(pop.text, sp.x, sp.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, sp.x, sp.y);
      ctx.restore();
    }

    const vig = ctx.createRadialGradient(
      W * 0.5,
      H * 0.5,
      Math.min(W, H) * 0.3,
      W * 0.5,
      H * 0.5,
      Math.max(W, H) * 0.72
    );
    vig.addColorStop(0, "rgba(7, 15, 30, 0)");
    vig.addColorStop(1, "rgba(6, 13, 26, 0.45)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(240, 248, 255, 0.78)";
    for (let i = 0; i < snowflakes.length; i++) {
      const f = snowflakes[i];
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPathGeometry() {
    ctx.beginPath();
    for (let i = 0; i < LVL.PATHS.length; i++) {
      const poly = LVL.PATHS[i];
      for (let j = 0; j < poly.length; j++) {
        const pt = worldToScreen(poly[j][0], poly[j][1]);
        if (j === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
    }
    for (let i = 0; i < LVL.CABINS.length; i++) {
      const c = LVL.CABINS[i];
      const p1 = worldToScreen(c.x, c.y + 42);
      const p2 = worldToScreen(c.x, c.y + 88);
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
    }
  }

  // =========================================================
  // EXPLORATION HUD & MINIMAP & GIFT SHELF
  // =========================================================
  function drawExploreHud() {
    const t = T();
    const giftsWon = getGiftsWonCount();
    const totalStars = getTotalStarsCount();

    const cardX = 14;
    const cardY = hudTopOffset;
    const cardW = 216;
    const cardH = 88;

    drawRoundRect(cardX, cardY, cardW, cardH, 12);
    ctx.fillStyle = "rgba(11, 23, 42, 0.86)";
    ctx.fill();
    ctx.strokeStyle = "rgba(253, 224, 71, 0.42)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = "#fde047";
    ctx.font = "bold 13px ui-monospace, Menlo, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(`${t.hudGiftSack}: ${giftsWon} / ${LVL.CABINS.length}`, cardX + 12, cardY + 10);

    ctx.fillStyle = "#e2f1ff";
    ctx.font = "bold 12px ui-monospace, Menlo, monospace";
    ctx.fillText(`${t.hudScore}: ${player.score}`, cardX + 12, cardY + 30);
    ctx.fillStyle = "#fbbf24";
    ctx.textAlign = "right";
    ctx.fillText(`★ ${totalStars}/24`, cardX + cardW - 12, cardY + 30);

    ctx.textAlign = "left";
    ctx.fillStyle = "#9ec0e0";
    ctx.font = "bold 10px ui-monospace, Menlo, monospace";
    ctx.fillText(t.hudWarmth, cardX + 12, cardY + 54);

    const barX = cardX + 98;
    const barY = cardY + 54;
    const barW = 104;
    const barH = 10;
    drawRoundRect(barX, barY, barW, barH, 5);
    ctx.fillStyle = "rgba(30, 58, 95, 0.85)";
    ctx.fill();
    drawRoundRect(barX, barY, Math.max(8, barW * player.warmth), barH, 5);
    ctx.fillStyle = player.warmth > 0.65 ? "#fbbf24" : "#38bdf8";
    ctx.fill();

    ctx.fillStyle = "#93c5fd";
    ctx.font = "10px ui-monospace, Menlo, monospace";
    ctx.fillText(
      player.onIce ? t.terrainIce : player.onPath ? t.terrainPath : t.terrainSnow,
      cardX + 12,
      cardY + 70
    );

    // Top-Right Hyttefelt Radar Minimap
    const mapW = 132;
    const mapH = 100;
    const mapX = W - mapW - 14;
    const mapY = hudTopOffset;

    drawRoundRect(mapX, mapY, mapW, mapH, 12);
    ctx.fillStyle = "rgba(11, 23, 42, 0.86)";
    ctx.fill();
    ctx.strokeStyle = "rgba(147, 197, 253, 0.4)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const toMiniX = (wx) => mapX + mapW * 0.5 + (wx / LVL.WORLD_HALF_W) * (mapW * 0.43);
    const toMiniY = (wy) => mapY + mapH * 0.5 + (wy / LVL.WORLD_HALF_H) * (mapH * 0.42);

    ctx.strokeStyle = "rgba(148, 197, 255, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < LVL.PATHS.length; i++) {
      const poly = LVL.PATHS[i];
      for (let j = 0; j < poly.length; j++) {
        const mx = toMiniX(poly[j][0]);
        const my = toMiniY(poly[j][1]);
        if (j === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      }
    }
    ctx.stroke();

    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.arc(toMiniX(0), toMiniY(0), 3, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < LVL.CABINS.length; i++) {
      const c = LVL.CABINS[i];
      const prog = cabinProgress[c.id];
      const mx = toMiniX(c.x);
      const my = toMiniY(c.y);
      if (prog && prog.stars > 0) {
        ctx.fillStyle = "#4ade80";
        ctx.beginPath();
        ctx.arc(mx, my, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const pulse = 3.5 + Math.sin(time * 5 + i) * 1.1;
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.arc(mx, my, pulse, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(toMiniX(player.x), toMiniY(player.y), 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Collected Gift Prizes Shelf (Top-center below top-bar)
    if (W >= 620) {
      const slotSize = 32;
      const gap = 6;
      const shelfW = LVL.CABINS.length * slotSize + (LVL.CABINS.length - 1) * gap + 20;
      const shelfX = (W - shelfW) * 0.5;
      const shelfY = hudTopOffset;

      drawRoundRect(shelfX, shelfY, shelfW, 44, 22);
      ctx.fillStyle = "rgba(11, 23, 42, 0.82)";
      ctx.fill();
      ctx.strokeStyle = "rgba(253, 224, 71, 0.3)";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      for (let i = 0; i < LVL.CABINS.length; i++) {
        const c = LVL.CABINS[i];
        const prog = cabinProgress[c.id];
        const sx = shelfX + 10 + i * (slotSize + gap) + slotSize * 0.5;
        const sy = shelfY + 22;

        ctx.fillStyle =
          prog && prog.stars > 0 ? "rgba(34, 197, 94, 0.2)" : "rgba(30, 58, 95, 0.5)";
        ctx.beginPath();
        ctx.arc(sx, sy, 14, 0, Math.PI * 2);
        ctx.fill();

        if (prog && prog.stars > 0) {
          SPR.drawGiftIcon(ctx, sx, sy, c.gift.id, 22, time);
        } else {
          ctx.fillStyle = "rgba(148, 197, 255, 0.45)";
          ctx.font = "bold 11px ui-monospace, Menlo, monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("?", sx, sy);
        }
      }
    }

    // Compass pointer toward nearest unvisited cabin
    if (!nearbyCabin && giftsWon < LVL.CABINS.length) {
      let targetCabin = null;
      let bestDist = Infinity;
      for (let i = 0; i < LVL.CABINS.length; i++) {
        const c = LVL.CABINS[i];
        if (cabinProgress[c.id] && cabinProgress[c.id].stars > 0) continue;
        const d = Math.hypot(c.x - player.x, c.y - player.y);
        if (d < bestDist) {
          bestDist = d;
          targetCabin = c;
        }
      }
      if (targetCabin && bestDist > 280) {
        const ang = Math.atan2(targetCabin.y - player.y, targetCabin.x - player.x);
        const radius = Math.min(W, H) * 0.34;
        const ax = W * 0.5 + Math.cos(ang) * radius;
        const ay = H * 0.5 + Math.sin(ang) * radius;
        const loc = LVL.getCabinLocale(targetCabin, currentLang, currentSongbook);

        ctx.save();
        ctx.translate(ax, ay);
        ctx.font = "bold 10px ui-monospace, Menlo, monospace";
        const arrowGlyph =
          Math.abs(Math.cos(ang)) > Math.abs(Math.sin(ang))
            ? Math.cos(ang) > 0
              ? "→"
              : "←"
            : Math.sin(ang) > 0
            ? "↓"
            : "↑";
        const chipText = `${arrowGlyph} ${loc.name}`;
        const chipW = Math.max(112, ctx.measureText(chipText).width + 22);
        drawRoundRect(-chipW * 0.5, -13, chipW, 26, 13);
        ctx.fillStyle = "rgba(15, 29, 50, 0.85)";
        ctx.fill();
        ctx.strokeStyle = "rgba(253, 224, 71, 0.65)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = "#fde047";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(chipText, 0, 0);
        ctx.restore();
      }
    }

    if (banner.timer > 0) {
      const alpha = Math.min(1, banner.timer * 2);
      ctx.save();
      ctx.globalAlpha = alpha;
      const bw = Math.min(W - 32, 510);
      const bx = (W - bw) * 0.5;
      const by = hudTopOffset + 54;
      drawRoundRect(bx, by, bw, 54, 14);
      ctx.fillStyle = "rgba(15, 29, 50, 0.92)";
      ctx.fill();
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#fde047";
      ctx.font = "bold 14px ui-monospace, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(banner.text, W * 0.5, by + 20);

      if (banner.sub) {
        ctx.fillStyle = "#dbeafe";
        ctx.font = "11px ui-monospace, Menlo, monospace";
        ctx.fillText(banner.sub, W * 0.5, by + 39);
      }
      ctx.restore();
    }
  }

  // =========================================================
  // CAROL SINGING STAGE OVERLAY
  // =========================================================
  function drawCarolOverlay() {
    const cabin = carolSession.cabin;
    const carol = carolSession.carol;
    if (!cabin || !carol) return;

    const t = T();
    const loc = LVL.getCabinLocale(
      cabin,
      currentLang,
      carolSession.songbookUsed || currentSongbook
    );

    const porchScreen = worldToScreen(cabin.x, cabin.y - 88);
    if (carolSession.phase === "knocking" || carolSession.phase === "countdown") {
      ctx.save();
      ctx.font = "bold 12px ui-monospace, Menlo, monospace";
      const msg = `"${loc.greeting}"`;
      if (ctx.measureText(msg).width + 28 > W - 28) {
        ctx.font = "bold 10.5px ui-monospace, Menlo, monospace";
      }
      const bw = Math.min(W - 24, Math.max(240, ctx.measureText(msg).width + 28));
      const bx = Math.max(12, Math.min(W - bw - 12, porchScreen.x - bw * 0.5));
      const by = Math.max(hudTopOffset + 6, porchScreen.y - 36);

      drawRoundRect(bx, by, bw, 44, 12);
      ctx.fillStyle = "rgba(255, 251, 235, 0.96)";
      ctx.fill();
      ctx.strokeStyle = "#b45309";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#7c2d12";
      ctx.font = "bold 10px ui-monospace, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText(loc.occupants.toUpperCase(), bx + bw * 0.5, by + 14);

      ctx.fillStyle = "#1e293b";
      ctx.font =
        ctx.measureText(msg).width + 24 > bw
          ? "bold 10.5px ui-monospace, Menlo, monospace"
          : "bold 12px ui-monospace, Menlo, monospace";
      ctx.fillText(msg, bx + bw * 0.5, by + 31);
      ctx.restore();
    }

    const wide = W > 740;
    const panelW = Math.min(W - 24, wide ? 430 : 410);
    const panelH = Math.min(H - hudTopOffset - 18, 500);
    const panelX = wide ? W - panelW - 22 : (W - panelW) * 0.5;
    const panelY = hudTopOffset + Math.max(4, (H - hudTopOffset - panelH) * 0.5 - 4);

    ctx.save();
    drawRoundRect(panelX, panelY, panelW, panelH, 18);
    ctx.fillStyle = "rgba(10, 21, 39, 0.92)";
    ctx.fill();
    ctx.strokeStyle = "rgba(253, 224, 71, 0.65)";
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Header: Carol Title (auto-fitted so long English/Norwegian titles never overlap gift icon)
    const titleStr = `♪ ${carol.title}`;
    const maxTitleW = panelW - 64;
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 16px ui-monospace, Menlo, monospace";
    if (ctx.measureText(titleStr).width > maxTitleW) {
      ctx.font = "bold 13.5px ui-monospace, Menlo, monospace";
    }
    if (ctx.measureText(titleStr).width > maxTitleW) {
      ctx.font = "bold 11.5px ui-monospace, Menlo, monospace";
    }
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(titleStr, panelX + 16, panelY + 14);

    ctx.fillStyle = "#93c5fd";
    ctx.font = "11px ui-monospace, Menlo, monospace";
    ctx.fillText(`${loc.name} • ${t.prizeLabel}: ${loc.giftName}`, panelX + 16, panelY + 34);

    SPR.drawGiftIcon(ctx, panelX + panelW - 28, panelY + 28, cabin.gift.id, 28, time);

    // Harmony / Holiday Cheer Progress Meter
    const meterX = panelX + 16;
    const meterY = panelY + 56;
    const meterW = panelW - 32;
    const meterH = 14;

    drawRoundRect(meterX, meterY, meterW, meterH, 7);
    ctx.fillStyle = "rgba(30, 58, 95, 0.85)";
    ctx.fill();

    const threshX = meterX + meterW * 0.6;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(threshX, meterY - 2);
    ctx.lineTo(threshX, meterY + meterH + 2);
    ctx.stroke();

    const fillW = Math.max(0, Math.min(meterW, (carolSession.harmonyPct / 100) * meterW));
    if (fillW > 2) {
      drawRoundRect(meterX, meterY, fillW, meterH, 7);
      ctx.fillStyle =
        carolSession.harmonyPct >= 90
          ? "#fde047"
          : carolSession.harmonyPct >= 60
          ? "#4ade80"
          : "#fb923c";
      ctx.fill();
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 10px ui-monospace, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      fmt(t.harmonyMeter, { pct: carolSession.harmonyPct }),
      meterX + meterW * 0.5,
      meterY + meterH * 0.5 + 0.5
    );

    // 4-Lane Note Highway
    const trackTop = panelY + 80;
    const bellAreaH = 68;
    const hitLineY = panelY + panelH - bellAreaH - 22;
    const trackH = hitLineY - trackTop + 14;
    const laneAreaX = panelX + 16;
    const laneAreaW = panelW - 32;
    const laneW = laneAreaW / 4;

    drawRoundRect(laneAreaX, trackTop, laneAreaW, trackH, 12);
    ctx.fillStyle = "rgba(16, 33, 58, 0.85)";
    ctx.fill();

    // Subtle song-length progress bar along top edge of highway
    const songDur = Math.max(1, carol.totalDuration - carol.beatSec);
    const songProg = Math.max(0, Math.min(1, carolSession.songTime / songDur));
    if (songProg > 0.005) {
      ctx.save();
      drawRoundRect(laneAreaX, trackTop, laneAreaW, trackH, 12);
      ctx.clip();
      ctx.fillStyle = "rgba(253, 224, 71, 0.55)";
      ctx.fillRect(laneAreaX, trackTop, laneAreaW * songProg, 3.5);
      ctx.restore();
    }

    for (let l = 0; l < 4; l++) {
      const lx = laneAreaX + l * laneW;
      if (l > 0) {
        ctx.strokeStyle = "rgba(148, 197, 255, 0.14)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lx, trackTop + 4);
        ctx.lineTo(lx, trackTop + trackH - 4);
        ctx.stroke();
      }
      if (carolSession.laneFlashes[l] > 0) {
        ctx.save();
        ctx.globalAlpha = carolSession.laneFlashes[l] * 0.25;
        ctx.fillStyle = LANE_META[l].color;
        ctx.fillRect(lx + 2, trackTop + 2, laneW - 4, trackH - 4);
        ctx.restore();
      }
    }

    ctx.strokeStyle = "rgba(253, 224, 71, 0.78)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(laneAreaX + 6, hitLineY);
    ctx.lineTo(laneAreaX + laneAreaW - 6, hitLineY);
    ctx.stroke();

    for (let l = 0; l < 4; l++) {
      const cx = laneAreaX + (l + 0.5) * laneW;
      const flash = carolSession.laneFlashes[l];
      ctx.beginPath();
      ctx.arc(cx, hitLineY, 17 + flash * 3, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(15, 29, 50, 0.9)";
      ctx.fill();
      ctx.strokeStyle = LANE_META[l].color;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }

    // Falling Melody Notes with Lyrics!
    const lookAheadSec = 2.15;
    const pixelsPerSec = (hitLineY - (trackTop + 20)) / lookAheadSec;

    ctx.save();
    drawRoundRect(laneAreaX, trackTop, laneAreaW, trackH, 12);
    ctx.clip();

    for (let i = 0; i < carolSession.notes.length; i++) {
      const n = carolSession.notes[i];
      if (n.status === "perfect" || n.status === "good") continue;
      const dtNote = n.time - carolSession.songTime;
      if (dtNote > lookAheadSec + 0.2 || dtNote < -0.35) continue;

      const cx = laneAreaX + (n.lane + 0.5) * laneW;
      const ny = hitLineY - dtNote * pixelsPerSec;
      const meta = LANE_META[n.lane];

      ctx.save();
      if (n.status === "miss") {
        ctx.globalAlpha = 0.4;
      }

      const pillW = Math.min(laneW - 10, 82);
      const pillH = 28;
      drawRoundRect(cx - pillW * 0.5, ny - pillH * 0.5, pillW, pillH, 14);
      ctx.fillStyle = n.status === "miss" ? "#64748b" : meta.color;
      ctx.fill();
      ctx.strokeStyle = "#fffbeb";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = n.lane === 3 ? "#1e293b" : "#ffffff";
      ctx.font = "bold 12px ui-monospace, Menlo, monospace";
      if (ctx.measureText(n.lyric).width > pillW - 10) {
        ctx.font = "bold 10.5px ui-monospace, Menlo, monospace";
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(n.lyric, cx, ny + 0.5);
      ctx.restore();
    }
    ctx.restore();

    // Live Vocal Pitch Orb / Voice Pulse on Hit Line when Mic is active!
    if (currentSingMode !== "buttons" && SFX.mic && SFX.mic.status === "listening") {
      const mic = SFX.mic;
      if (mic.level > 0.04) {
        ctx.save();
        ctx.strokeStyle =
          carolSession.pitchHint === "on"
            ? `rgba(74, 222, 128, ${Math.min(0.85, 0.25 + mic.level * 0.75)})`
            : `rgba(253, 224, 71, ${Math.min(0.8, 0.2 + mic.level * 0.65)})`;
        ctx.lineWidth = 3 + mic.level * 4;
        ctx.beginPath();
        ctx.moveTo(laneAreaX + 8, hitLineY);
        ctx.lineTo(laneAreaX + laneAreaW - 8, hitLineY);
        ctx.stroke();
        ctx.restore();
      }

      if (currentSingMode === "karaoke" && mic.voiceActive && mic.midi > 0) {
        const orbScreenX = laneAreaX + carolSession.orbX * laneAreaW;
        const onPitch = carolSession.pitchHint === "on";
        const orbCol = onPitch ? "#4ade80" : "#38bdf8";
        SPR.drawWarmGlow(
          ctx,
          orbScreenX,
          hitLineY,
          24 + mic.level * 12,
          0.55,
          onPitch ? "74, 222, 128" : "56, 189, 248"
        );
        ctx.save();
        ctx.beginPath();
        ctx.arc(orbScreenX, hitLineY, 11 + mic.level * 3, 0, Math.PI * 2);
        ctx.fillStyle = orbCol;
        ctx.fill();
        ctx.strokeStyle = "#fffbeb";
        ctx.lineWidth = 2.2;
        ctx.stroke();

        if (mic.noteName) {
          ctx.fillStyle = "#0f172a";
          ctx.font = "bold 9.5px ui-monospace, Menlo, monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(mic.noteName, orbScreenX, hitLineY + 0.5);
        }
        ctx.restore();
      }
    }

    if (carolSession.phase === "knocking") {
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 20px ui-monospace, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText(t.knockCallout, panelX + panelW * 0.5, trackTop + trackH * 0.48);
    } else if (carolSession.phase === "countdown") {
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 28px ui-monospace, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText(
        carolSession.countdownBeat === 1
          ? t.singCallout
          : fmt(t.readyCountdown, { beat: carolSession.countdownBeat }),
        panelX + panelW * 0.5,
        trackTop + trackH * 0.48
      );
    } else if (carolSession.lastJudgmentTimer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, carolSession.lastJudgmentTimer * 1.8);
      ctx.fillStyle = carolSession.lastJudgmentColor;
      ctx.font = "bold 17px ui-monospace, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText(carolSession.lastJudgment, panelX + panelW * 0.5, trackTop + 24);
      if (carolSession.streak >= 3) {
        ctx.fillStyle = "#fde047";
        ctx.font = "bold 12px ui-monospace, Menlo, monospace";
        ctx.fillText(
          `${carolSession.streak}${t.streakSuffix}`,
          panelX + panelW * 0.5,
          trackTop + 43
        );
      }
      ctx.restore();
    }

    carolSession.bellHitBoxes = [];
    carolSession.carolActionBoxes = [];
    const btnY = panelY + panelH - bellAreaH + 4;
    const btnH = bellAreaH - 14;

    if (currentSingMode === "buttons") {
      for (let l = 0; l < 4; l++) {
        const meta = LANE_META[l];
        const bx = laneAreaX + l * laneW + 4;
        const bw = laneW - 8;
        const pressed = carolSession.laneFlashes[l] > 0.25;

        carolSession.bellHitBoxes.push({
          lane: l,
          x: bx,
          y: btnY - 10,
          w: bw,
          h: btnH + 14,
        });

        drawRoundRect(bx, btnY + (pressed ? 2 : 0), bw, btnH, 12);
        ctx.fillStyle = pressed ? meta.color : meta.dark;
        ctx.fill();
        ctx.strokeStyle = meta.color;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.fillStyle = pressed && l === 3 ? "#1e293b" : "#ffffff";
        ctx.font = "bold 17px ui-monospace, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(meta.key, bx + bw * 0.5, btnY + btnH * 0.4 + (pressed ? 2 : 0));

        ctx.fillStyle = pressed && l === 3 ? "#1e293b" : "#dbeafe";
        ctx.font = "bold 10px ui-monospace, Menlo, monospace";
        ctx.fillText(
          fmt(t.tapBell, { key: meta.altKey }),
          bx + bw * 0.5,
          btnY + btnH * 0.76 + (pressed ? 2 : 0)
        );
      }
    } else {
      // Only allow tapping lane hit circles as fallback when mic is not actively listening
      if (SFX.mic.status !== "listening") {
        for (let l = 0; l < 4; l++) {
          carolSession.bellHitBoxes.push({
            lane: l,
            x: laneAreaX + l * laneW,
            y: hitLineY - 26,
            w: laneW,
            h: 48,
          });
        }
      }

      const mic = SFX.mic;
      const modeBtnW = 104;
      const dockGap = 8;
      const dockX = laneAreaX;
      const dockW = laneAreaW - modeBtnW - dockGap;
      const modeBtnX = dockX + dockW + dockGap;

      if (mic.status === "listening") {
        // Live Karaoke / Voice-Beat Vocal Meter Dock
        drawRoundRect(dockX, btnY, dockW, btnH, 12);
        ctx.fillStyle = "rgba(16, 40, 62, 0.94)";
        ctx.fill();
        ctx.strokeStyle = mic.voiceActive ? "#4ade80" : "rgba(253, 224, 71, 0.65)";
        ctx.lineWidth = 2;
        ctx.stroke();

        SPR.drawMicIcon(ctx, dockX + 22, btnY + btnH * 0.5, 23, true, mic.level);

        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#fde047";
        ctx.font = "bold 10.5px ui-monospace, Menlo, monospace";
        const promptLabel =
          currentSingMode === "karaoke" ? t.micDockSingKaraoke : t.micDockSingVoice;
        if (ctx.measureText(promptLabel).width > dockW - 48) {
          ctx.font = "bold 9.5px ui-monospace, Menlo, monospace";
        }
        ctx.fillText(promptLabel, dockX + 42, btnY + 16);

        // Live VU Meter Bar
        const vuX = dockX + 42;
        const vuY = btnY + 30;
        const vuW = Math.max(54, dockW - 172);
        const vuH = 12;
        drawRoundRect(vuX, vuY, vuW, vuH, 6);
        ctx.fillStyle = "rgba(11, 23, 42, 0.9)";
        ctx.fill();

        const fillVu = Math.max(0, Math.min(vuW, mic.level * vuW));
        if (fillVu > 2) {
          drawRoundRect(vuX, vuY, fillVu, vuH, 6);
          ctx.fillStyle = mic.voiceActive ? "#4ade80" : "#38bdf8";
          ctx.fill();
        }

        // Detected Pitch & Guidance readout
        let statusStr = "";
        let statusCol = "#93c5fd";
        if (mic.voiceActive) {
          if (currentSingMode === "karaoke") {
            const pitchTag = mic.noteName ? `♪ ${mic.noteName}` : "♪";
            if (carolSession.pitchHint === "on") {
              statusStr = `${pitchTag} ${t.micDockPitchOn}`;
              statusCol = "#4ade80";
            } else if (carolSession.pitchHint === "low") {
              statusStr = `${pitchTag} ${t.micDockPitchLow}`;
              statusCol = "#38bdf8";
            } else if (carolSession.pitchHint === "high") {
              statusStr = `${pitchTag} ${t.micDockPitchHigh}`;
              statusCol = "#fb923c";
            } else {
              statusStr = `${pitchTag}`;
              statusCol = "#fde047";
            }
          } else {
            statusStr = t.micDockListening;
            statusCol = "#4ade80";
          }
        } else {
          statusStr = currentSingMode === "karaoke" ? "♪ --" : "♪";
          statusCol = "#64748b";
        }

        ctx.fillStyle = statusCol;
        ctx.font = "bold 10.5px ui-monospace, Menlo, monospace";
        const maxStatusW = dockW - (42 + vuW + 16);
        if (ctx.measureText(statusStr).width > maxStatusW) {
          ctx.font = "bold 9.5px ui-monospace, Menlo, monospace";
        }
        ctx.textAlign = "right";
        ctx.fillText(statusStr, dockX + dockW - 10, vuY + vuH * 0.5 + 0.5);
      } else {
        // Clickable "Tap to Enable Mic" Prompt Button
        const requesting = mic.status === "requesting";
        drawRoundRect(dockX, btnY, dockW, btnH, 12);
        ctx.fillStyle = requesting ? "rgba(30, 58, 95, 0.92)" : "rgba(21, 128, 61, 0.92)";
        ctx.fill();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2.2;
        ctx.stroke();

        SPR.drawMicIcon(ctx, dockX + 22, btnY + btnH * 0.5, 22, true, 0.35);

        ctx.fillStyle = "#fef9c3";
        ctx.font = "bold 12px ui-monospace, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          requesting ? t.micDockRequesting : t.micDockEnable,
          dockX + 14 + dockW * 0.5,
          btnY + btnH * 0.5
        );

        carolSession.carolActionBoxes.push({
          x: dockX,
          y: btnY,
          w: dockW,
          h: btnH,
          onClick: () => requestMicForSinging(true),
        });
      }

      // Quick Mode Switch Button on the right ([V] KARAOKE / [V] BEAT / USE BUTTONS)
      const rightIsFallback = mic.status !== "listening";
      drawRoundRect(modeBtnX, btnY, modeBtnW, btnH, 12);
      ctx.fillStyle = "rgba(23, 46, 79, 0.94)";
      ctx.fill();
      ctx.strokeStyle = "rgba(253, 224, 71, 0.7)";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = "#fde047";
      ctx.font = "bold 10.5px ui-monospace, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const rightLabel = rightIsFallback
        ? t.micUseButtonsBtn
        : (t.micDockModeBtn && t.micDockModeBtn[currentSingMode]) || "[V] MODE";
      ctx.fillText(rightLabel, modeBtnX + modeBtnW * 0.5, btnY + btnH * 0.5);

      carolSession.carolActionBoxes.push({
        x: modeBtnX,
        y: btnY,
        w: modeBtnW,
        h: btnH,
        onClick: () => {
          if (rightIsFallback) {
            setSingMode("buttons", true);
          } else {
            cycleSingMode(true);
          }
        },
      });
    }

    ctx.restore();
  }

  // Helper to render Language, Carol Songbook & Singing Mode pill rows on Title & Pause screens
  function drawOptionPillRows(startX, innerW, row1Y, row2Y, row3Y, pillH) {
    const t = T();
    const compact = innerW < 340;
    const labelW = compact ? 72 : 90;
    const pillsX = startX + labelW;
    const pillsW = innerW - labelW;
    const gap = 6;

    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#93c5fd";
    ctx.font = "bold 10.5px ui-monospace, Menlo, monospace";
    ctx.fillText(t.optLanguageLabel, startX, row1Y + pillH * 0.5);
    ctx.fillText(t.optCarolsLabel, startX, row2Y + pillH * 0.5);
    ctx.fillText(t.optSingingLabel, startX, row3Y + pillH * 0.5);

    // Row 1: Language [ENGLISH] [NORSK]
    const langOpts = [
      { id: "lang_en", val: "en", label: t.optLangEn },
      { id: "lang_no", val: "no", label: t.optLangNo },
    ];
    const langBtnW = (pillsW - gap) * 0.5;
    for (let i = 0; i < langOpts.length; i++) {
      const opt = langOpts[i];
      const bx = pillsX + i * (langBtnW + gap);
      const active = currentLang === opt.val;
      drawRoundRect(bx, row1Y, langBtnW, pillH, 8);
      ctx.fillStyle = active ? "rgba(30, 64, 110, 0.96)" : "rgba(15, 29, 50, 0.85)";
      ctx.fill();
      ctx.strokeStyle = active ? "#fde047" : "rgba(148, 197, 255, 0.35)";
      ctx.lineWidth = active ? 2 : 1.3;
      ctx.stroke();

      ctx.fillStyle = active ? "#fde047" : "#cbd5e1";
      ctx.font = "bold 11px ui-monospace, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText(opt.label, bx + langBtnW * 0.5, row1Y + pillH * 0.5 + 0.5);

      overlayButtons.push({
        id: opt.id,
        x: bx,
        y: row1Y,
        w: langBtnW,
        h: pillH,
        onClick: () => setLanguage(opt.val, true),
      });
    }

    // Row 2: Songbook [ENGLISH] [NORWEGIAN] [MIX]
    const songOpts = [
      { id: "songs_en", val: "en", label: compact ? "EN" : t.optSongsEn },
      { id: "songs_no", val: "no", label: compact ? "NO" : t.optSongsNo },
      {
        id: "songs_mix",
        val: "mix",
        label: compact ? (currentLang === "no" ? "MIKS" : "MIX") : t.optSongsMix,
      },
    ];
    const songBtnW = (pillsW - gap * 2) / 3;
    for (let i = 0; i < songOpts.length; i++) {
      const opt = songOpts[i];
      const bx = pillsX + i * (songBtnW + gap);
      const active = currentSongbook === opt.val;
      drawRoundRect(bx, row2Y, songBtnW, pillH, 8);
      ctx.fillStyle = active ? "rgba(21, 94, 63, 0.92)" : "rgba(15, 29, 50, 0.85)";
      ctx.fill();
      ctx.strokeStyle = active ? "#fde047" : "rgba(148, 197, 255, 0.35)";
      ctx.lineWidth = active ? 2 : 1.3;
      ctx.stroke();

      ctx.fillStyle = active ? "#fef08a" : "#cbd5e1";
      ctx.font = "bold 10.5px ui-monospace, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText(opt.label, bx + songBtnW * 0.5, row2Y + pillH * 0.5 + 0.5);

      overlayButtons.push({
        id: opt.id,
        x: bx,
        y: row2Y,
        w: songBtnW,
        h: pillH,
        onClick: () => setSongbook(opt.val, true),
      });
    }

    // Row 3: Singing Mode [KARAOKE] [VOICE BEAT] [BUTTONS]
    const singOpts = [
      { id: "sing_karaoke", val: "karaoke", label: t.optSingKaraoke },
      {
        id: "sing_voice",
        val: "voice",
        label: compact ? (currentLang === "no" ? "TAKT" : "BEAT") : t.optSingVoice,
      },
      {
        id: "sing_buttons",
        val: "buttons",
        label: compact ? (currentLang === "no" ? "KNAPP" : "KEYS") : t.optSingButtons,
      },
    ];
    const singBtnW = (pillsW - gap * 2) / 3;
    for (let i = 0; i < singOpts.length; i++) {
      const opt = singOpts[i];
      const bx = pillsX + i * (singBtnW + gap);
      const active = currentSingMode === opt.val;
      drawRoundRect(bx, row3Y, singBtnW, pillH, 8);
      ctx.fillStyle = active ? "rgba(124, 45, 18, 0.92)" : "rgba(15, 29, 50, 0.85)";
      ctx.fill();
      ctx.strokeStyle = active ? "#fde047" : "rgba(148, 197, 255, 0.35)";
      ctx.lineWidth = active ? 2 : 1.3;
      ctx.stroke();

      ctx.fillStyle = active ? "#fef08a" : "#cbd5e1";
      ctx.font = "bold 10px ui-monospace, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText(opt.label, bx + singBtnW * 0.5, row3Y + pillH * 0.5 + 0.5);

      overlayButtons.push({
        id: opt.id,
        x: bx,
        y: row3Y,
        w: singBtnW,
        h: pillH,
        onClick: () => setSingMode(opt.val, true),
      });
    }
    ctx.restore();
  }

  // =========================================================
  // GIFT PRIZE RESULT CARD, TITLE, PAUSE & FINALE OVERLAYS
  // =========================================================
  function drawResultOverlay() {
    overlayButtons = [];
    const cabin = carolSession.cabin;
    if (!cabin) return;

    const t = T();
    const loc = LVL.getCabinLocale(
      cabin,
      currentLang,
      carolSession.songbookUsed || currentSongbook
    );

    ctx.fillStyle = "rgba(6, 13, 25, 0.68)";
    ctx.fillRect(0, 0, W, H);

    const availH = H - hudTopOffset - 12;
    const cardW = Math.min(W - 28, 470);
    const cardH = Math.min(availH, 384);
    const cardX = (W - cardW) * 0.5;
    const cardY = hudTopOffset + Math.max(4, (availH - cardH) * 0.5);

    const won = carolSession.earnedStars > 0;

    drawRoundRect(cardX, cardY, cardW, cardH, 20);
    ctx.fillStyle = "rgba(13, 27, 48, 0.96)";
    ctx.fill();
    ctx.strokeStyle = won ? "#fde047" : "#fb923c";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = won ? "#fde047" : "#fdba74";
    ctx.font = "bold 20px ui-monospace, Menlo, monospace";
    const headline =
      carolSession.earnedStars === 3
        ? t.result3Stars
        : carolSession.earnedStars === 2
        ? t.result2Stars
        : carolSession.earnedStars === 1
        ? t.result1Star
        : t.result0Stars;
    ctx.fillText(headline, W * 0.5, cardY + 18);

    const quote =
      carolSession.earnedStars === 3
        ? loc.praisePerfect
        : carolSession.earnedStars >= 1
        ? loc.praiseGood
        : loc.tryAgainLine;

    ctx.fillStyle = "#dbeafe";
    ctx.font = "12px ui-monospace, Menlo, monospace";
    drawWrappedText(`"${quote}"`, W * 0.5, cardY + 48, cardW - 40, 16);

    const boxW = cardW - 44;
    const boxH = 128;
    const boxX = cardX + 22;
    const boxY = cardY + 94;

    drawRoundRect(boxX, boxY, boxW, boxH, 14);
    ctx.fillStyle = won ? "rgba(20, 52, 43, 0.72)" : "rgba(48, 28, 24, 0.65)";
    ctx.fill();
    ctx.strokeStyle = won ? "rgba(74, 222, 128, 0.6)" : "rgba(251, 146, 60, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const iconX = boxX + 66;
    const iconY = boxY + boxH * 0.5;
    if (won) {
      SPR.drawWarmGlow(ctx, iconX, iconY, 52, 0.5, "253, 224, 71");
      SPR.drawGiftIcon(ctx, iconX, iconY, cabin.gift.id, 62, time);
    } else {
      SPR.drawGiftIcon(ctx, iconX, iconY, "klementin", 48, 0);
    }

    ctx.textAlign = "left";
    ctx.fillStyle = won ? "#4ade80" : "#fdba74";
    ctx.font = "bold 11px ui-monospace, Menlo, monospace";
    ctx.fillText(won ? t.prizeHeaderWon : t.prizeHeaderLost, boxX + 124, boxY + 22);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 18px ui-monospace, Menlo, monospace";
    const prizeTitle = won ? loc.giftName : t.consolationName;
    if (ctx.measureText(prizeTitle).width > boxW - 134) {
      ctx.font = "bold 15px ui-monospace, Menlo, monospace";
    }
    ctx.fillText(prizeTitle, boxX + 124, boxY + 44);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "11.5px ui-monospace, Menlo, monospace";
    ctx.fillText(won ? loc.giftDesc : t.consolationDesc, boxX + 124, boxY + 72);

    ctx.fillStyle = "#fde047";
    ctx.font = "bold 13px ui-monospace, Menlo, monospace";
    ctx.fillText(`+${carolSession.totalPrizePoints} ${t.pointsSuffix}`, boxX + 124, boxY + 96);

    ctx.textAlign = "center";
    ctx.fillStyle = "#e2f1ff";
    ctx.font = "bold 11.5px ui-monospace, Menlo, monospace";
    ctx.fillText(
      fmt(t.breakdownLine, {
        pct: carolSession.harmonyPct,
        p: carolSession.perfectCount,
        g: carolSession.goodCount,
        m: carolSession.missCount,
      }),
      W * 0.5,
      cardY + 240
    );

    const btnY = cardY + cardH - 64;
    const btnH = 44;
    const btnGap = 12;
    const btnW = (cardW - 44 - btnGap) * 0.5;

    const retryX = cardX + 22;
    drawRoundRect(retryX, btnY, btnW, btnH, 11);
    ctx.fillStyle = won ? "#1e3a5f" : "#b91c1c";
    ctx.fill();
    ctx.strokeStyle = won ? "#60a5fa" : "#fde047";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 13px ui-monospace, Menlo, monospace";
    ctx.textBaseline = "middle";
    ctx.fillText(t.btnRetry, retryX + btnW * 0.5, btnY + btnH * 0.5);

    overlayButtons.push({
      id: "retry",
      x: retryX,
      y: btnY,
      w: btnW,
      h: btnH,
      onClick: () => closeResultOverlay(true),
    });

    const contX = retryX + btnW + btnGap;
    drawRoundRect(contX, btnY, btnW, btnH, 11);
    ctx.fillStyle = won ? "#15803d" : "#1e3a5f";
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#fef9c3";
    ctx.fillText(t.btnContinue, contX + btnW * 0.5, btnY + btnH * 0.5);

    overlayButtons.push({
      id: "continue",
      x: contX,
      y: btnY,
      w: btnW,
      h: btnH,
      onClick: () => closeResultOverlay(false),
    });
  }

  function drawFinaleOverlay() {
    overlayButtons = [];
    const t = T();
    ctx.fillStyle = "rgba(6, 13, 25, 0.78)";
    ctx.fillRect(0, 0, W, H);

    const availH = H - hudTopOffset - 12;
    const cardW = Math.min(W - 24, 540);
    const cardH = Math.min(availH, 420);
    const cardX = (W - cardW) * 0.5;
    const cardY = hudTopOffset + Math.max(4, (availH - cardH) * 0.5);

    drawRoundRect(cardX, cardY, cardW, cardH, 22);
    ctx.fillStyle = "rgba(13, 27, 48, 0.97)";
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 20px ui-monospace, Menlo, monospace";
    ctx.fillText(t.finaleTitle, W * 0.5, cardY + 15);

    ctx.fillStyle = "#dbeafe";
    ctx.font = "11.5px ui-monospace, Menlo, monospace";
    ctx.fillText(t.finaleSub, W * 0.5, cardY + 42);

    const cols = 4;
    const cellW = (cardW - 52) / cols;
    const cellH = Math.min(84, Math.floor((cardH - 178) * 0.5));
    const gridX = cardX + 26;
    const gridY = cardY + 68;

    for (let i = 0; i < LVL.CABINS.length; i++) {
      const c = LVL.CABINS[i];
      const loc = LVL.getCabinLocale(c, currentLang, currentSongbook);
      const prog = cabinProgress[c.id] || { stars: 1 };
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = gridX + col * cellW + cellW * 0.5;
      const cy = gridY + row * (cellH + 8);

      drawRoundRect(cx - cellW * 0.46, cy, cellW * 0.92, cellH, 12);
      ctx.fillStyle = "rgba(21, 45, 76, 0.9)";
      ctx.fill();
      ctx.strokeStyle = "rgba(253, 224, 71, 0.45)";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      SPR.drawGiftIcon(ctx, cx, cy + cellH * 0.36, c.gift.id, Math.min(34, cellH * 0.42), time);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 9.5px ui-monospace, Menlo, monospace";
      ctx.fillText(loc.giftName, cx, cy + cellH - 28);

      ctx.fillStyle = "#fde047";
      ctx.font = "bold 11px ui-monospace, Menlo, monospace";
      ctx.fillText("★".repeat(prog.stars), cx, cy + cellH - 14);
    }

    const statsY = gridY + cellH * 2 + 20;
    const totalStars = getTotalStarsCount();
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 13.5px ui-monospace, Menlo, monospace";
    ctx.fillText(
      fmt(t.finaleStats, { score: player.score, stars: totalStars }) +
        (newBestScore ? t.newRecordTag : ""),
      W * 0.5,
      statsY
    );

    ctx.fillStyle = "#93c5fd";
    ctx.font = "11px ui-monospace, Menlo, monospace";
    ctx.fillText(
      fmt(t.bestRecordFinale, { score: bestRecord.score, stars: bestRecord.stars }),
      W * 0.5,
      statsY + 21
    );

    const btnY = cardY + cardH - 56;
    const btnH = 44;
    const btnGap = 14;
    const btnW = (cardW - 52 - btnGap) * 0.5;

    const roamX = cardX + 26;
    drawRoundRect(roamX, btnY, btnW, btnH, 11);
    ctx.fillStyle = "#15803d";
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#fef9c3";
    ctx.font = "bold 12px ui-monospace, Menlo, monospace";
    ctx.textBaseline = "middle";
    ctx.fillText(t.btnKeepRoaming, roamX + btnW * 0.5, btnY + btnH * 0.5);

    overlayButtons.push({
      id: "roam",
      x: roamX,
      y: btnY,
      w: btnW,
      h: btnH,
      onClick: () => {
        mode = "explore";
        syncTouchVisibility();
      },
    });

    const restartX = roamX + btnW + btnGap;
    drawRoundRect(restartX, btnY, btnW, btnH, 11);
    ctx.fillStyle = "#b91c1c";
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.fillText(t.btnNewNight, restartX + btnW * 0.5, btnY + btnH * 0.5);

    overlayButtons.push({
      id: "restart",
      x: restartX,
      y: btnY,
      w: btnW,
      h: btnH,
      onClick: () => resetGame(true),
    });
  }

  function drawTitleOverlay() {
    overlayButtons = [];
    const t = T();
    ctx.fillStyle = "rgba(7, 15, 29, 0.56)";
    ctx.fillRect(0, 0, W, H);

    const availH = H - hudTopOffset - 12;
    const cardW = Math.min(W - 28, 500);
    const cardH = Math.min(availH, 434);
    const cardX = (W - cardW) * 0.5;
    const cardY = hudTopOffset + Math.max(4, (availH - cardH) * 0.5);
    const tight = cardH < 410;

    drawRoundRect(cardX, cardY, cardW, cardH, 22);
    ctx.fillStyle = "rgba(12, 25, 45, 0.94)";
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2.6;
    ctx.stroke();

    SPR.drawGiftIcon(ctx, cardX + 42, cardY + 36, "halmbukk", 30, time);
    SPR.drawGiftIcon(ctx, cardX + cardW - 42, cardY + 36, "selbuvotter", 30, time);

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#fde047";
    ctx.font = tight
      ? "bold 19.5px ui-monospace, Menlo, monospace"
      : "bold 23px ui-monospace, Menlo, monospace";
    ctx.fillText(t.titleHeading, W * 0.5, cardY + 14);

    ctx.fillStyle = "#93c5fd";
    ctx.font = "bold 10.5px ui-monospace, Menlo, monospace";
    ctx.fillText(t.titleSubheading, W * 0.5, cardY + 41);

    const lines = t.titleRules || [];
    const ruleStartY = tight ? cardY + 62 : cardY + 68;
    const ruleStep = tight ? 17.5 : 20;
    ctx.fillStyle = "#e2f1ff";
    ctx.font = tight
      ? "11px ui-monospace, Menlo, monospace"
      : "12px ui-monospace, Menlo, monospace";
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], W * 0.5, ruleStartY + i * ruleStep);
    }

    // Start CTA Button at bottom
    const btnW = Math.min(cardW - 56, 290);
    const btnH = tight ? 39 : 44;
    const btnX = (W - btnW) * 0.5;
    const btnY = cardY + cardH - btnH - 12;

    // Language, Carol Songbook & Singing Mode Selector Pills above Start Button
    const pillH = tight ? 24 : 27;
    const pillGap = tight ? 5 : 6;
    const row3Y = btnY - pillH - (tight ? 8 : 10);
    const row2Y = row3Y - pillH - pillGap;
    const row1Y = row2Y - pillH - pillGap;

    if (bestRecord.score > 0) {
      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 11px ui-monospace, Menlo, monospace";
      ctx.fillText(
        fmt(t.bestRecordTitle, {
          score: bestRecord.score,
          gifts: bestRecord.gifts,
          stars: bestRecord.stars,
        }),
        W * 0.5,
        row1Y - (tight ? 17 : 20)
      );
    }

    drawOptionPillRows(cardX + 24, cardW - 48, row1Y, row2Y, row3Y, pillH);

    const pulse = 1 + Math.sin(time * 4.5) * 0.02;
    ctx.save();
    ctx.translate(W * 0.5, btnY + btnH * 0.5);
    ctx.scale(pulse, pulse);
    drawRoundRect(-btnW * 0.5, -btnH * 0.5, btnW, btnH, 14);
    ctx.fillStyle = "#b91c1c";
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.fillStyle = "#fef9c3";
    ctx.font = "bold 14.5px ui-monospace, Menlo, monospace";
    ctx.textBaseline = "middle";
    ctx.fillText(t.btnStart, 0, 1);
    ctx.restore();

    overlayButtons.push({
      id: "start",
      x: btnX,
      y: btnY,
      w: btnW,
      h: btnH,
      onClick: () => resetGame(true),
    });
  }

  function drawPauseOverlay() {
    overlayButtons = [];
    const t = T();
    ctx.fillStyle = "rgba(6, 13, 25, 0.72)";
    ctx.fillRect(0, 0, W, H);

    const availH = H - hudTopOffset - 12;
    const bw = Math.min(W - 28, 420);
    const bh = Math.min(availH, 272);
    const bx = (W - bw) * 0.5;
    const by = hudTopOffset + Math.max(4, (availH - bh) * 0.5);

    drawRoundRect(bx, by, bw, bh, 18);
    ctx.fillStyle = "rgba(13, 27, 48, 0.96)";
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 20px ui-monospace, Menlo, monospace";
    ctx.fillText(t.pausedTitle, W * 0.5, by + 15);

    ctx.fillStyle = "#dbeafe";
    ctx.font = "11.5px ui-monospace, Menlo, monospace";
    ctx.fillText(t.pauseResumeHint, W * 0.5, by + 44);

    // Language, Carol Songbook & Singing Mode Selector Pills inside Pause Menu!
    drawOptionPillRows(bx + 20, bw - 40, by + 72, by + 107, by + 142, 28);

    // Resume & Restart Action Buttons
    const btnY = by + bh - 54;
    const btnH = 40;
    const gap = 12;
    const actionW = (bw - 40 - gap) * 0.5;

    const resumeX = bx + 20;
    drawRoundRect(resumeX, btnY, actionW, btnH, 10);
    ctx.fillStyle = "#15803d";
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#fef9c3";
    ctx.font = "bold 12.5px ui-monospace, Menlo, monospace";
    ctx.textBaseline = "middle";
    ctx.fillText(t.btnResume, resumeX + actionW * 0.5, btnY + btnH * 0.5);

    overlayButtons.push({
      id: "resume",
      x: resumeX,
      y: btnY,
      w: actionW,
      h: btnH,
      onClick: () => togglePause(),
    });

    const restartX = resumeX + actionW + gap;
    drawRoundRect(restartX, btnY, actionW, btnH, 10);
    ctx.fillStyle = "#b91c1c";
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.fillText(t.btnRestartShort, restartX + actionW * 0.5, btnY + btnH * 0.5);

    overlayButtons.push({
      id: "restart_pause",
      x: restartX,
      y: btnY,
      w: actionW,
      h: btnH,
      onClick: () => resetGame(true),
    });
  }

  function drawWrappedText(text, cx, startY, maxWidth, lineHeight) {
    const words = text.split(" ");
    let line = "";
    let y = startY;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, cx, y);
        line = words[i];
        y += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, cx, y);
    }
  }

  function render() {
    ctx.save();
    ctx.setTransform(dpr * viewScale, 0, 0, dpr * viewScale, 0, 0);

    drawSnowWorld();

    if (mode === "explore") {
      drawExploreHud();
    } else if (mode === "carol") {
      drawCarolOverlay();
    } else if (mode === "result") {
      drawResultOverlay();
    } else if (mode === "finale") {
      drawFinaleOverlay();
    } else if (mode === "title") {
      drawTitleOverlay();
    } else if (mode === "paused") {
      drawPauseOverlay();
    }

    ctx.restore();
  }

  // =========================================================
  // INPUTS & EVENT LISTENERS
  // =========================================================
  function togglePause() {
    const t = T();
    if (mode === "explore" || mode === "carol") {
      pausedFromMode = mode;
      mode = "paused";
      pauseBtn.textContent = t.resume;
      SFX.stopMusic();
      syncTouchVisibility();
    } else if (mode === "paused") {
      mode = pausedFromMode;
      pauseBtn.textContent = t.pause;
      if (mode === "explore") {
        SFX.startMusic(getGiftsWonCount() >= LVL.CABINS.length ? "finale" : "explore");
      }
      syncTouchVisibility();
    }
  }

  function triggerExploreAction() {
    if (mode !== "explore") return;
    if (nearbyCabin) {
      startCarolAtCabin(nearbyCabin);
    } else {
      const t = T();
      SFX.sleighbell(0, 0.035);
      showBanner(t.walkToPorchTitle, t.walkToPorchSub, 2.2);
    }
  }

  window.addEventListener("keydown", (e) => {
    const code = e.code;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(code)) {
      e.preventDefault();
    }

    if (code === "KeyM") {
      const muted = SFX.toggleMute();
      muteBtn.textContent = muted ? T().sfxOff : T().sfxOn;
      return;
    }
    if (code === "KeyV" && !e.repeat) {
      cycleSingMode(true);
      return;
    }
    if (code === "KeyL" && !e.repeat) {
      cycleLanguage(true);
      return;
    }
    if (code === "KeyC" && !e.repeat && mode !== "carol") {
      cycleSongbook(true);
      return;
    }
    if (code === "KeyP" || code === "Escape") {
      togglePause();
      return;
    }
    if (code === "KeyR") {
      resetGame(true);
      return;
    }

    if (mode === "title") {
      if (["Space", "Enter", "KeyE"].includes(code)) {
        resetGame(true);
      }
      return;
    }

    if (mode === "paused") {
      if (code === "Space" || code === "Enter") {
        togglePause();
      }
      return;
    }

    if (mode === "result") {
      if (code === "KeyT") {
        closeResultOverlay(true);
      } else if (code === "Space" || code === "Enter" || code === "KeyE") {
        closeResultOverlay(false);
      }
      return;
    }

    if (mode === "finale") {
      if (code === "Space" || code === "Enter") {
        mode = "explore";
        syncTouchVisibility();
      }
      return;
    }

    if (mode === "carol") {
      if (e.repeat) return;
      if (code === "ArrowLeft" || code === "KeyA" || code === "Digit1") {
        triggerCarolLane(0);
      } else if (code === "ArrowDown" || code === "KeyS" || code === "Digit2") {
        triggerCarolLane(1);
      } else if (code === "ArrowUp" || code === "KeyW" || code === "Digit3") {
        triggerCarolLane(2);
      } else if (code === "ArrowRight" || code === "KeyD" || code === "Digit4") {
        triggerCarolLane(3);
      }
      return;
    }

    if (mode === "explore") {
      if ((code === "Space" || code === "Enter" || code === "KeyE") && !e.repeat) {
        triggerExploreAction();
        return;
      }
      if (code === "ArrowLeft" || code === "KeyA") keys.left = true;
      if (code === "ArrowRight" || code === "KeyD") keys.right = true;
      if (code === "ArrowUp" || code === "KeyW") keys.up = true;
      if (code === "ArrowDown" || code === "KeyS") keys.down = true;
    }
  });

  window.addEventListener("keyup", (e) => {
    const code = e.code;
    if (code === "ArrowLeft" || code === "KeyA") keys.left = false;
    if (code === "ArrowRight" || code === "KeyD") keys.right = false;
    if (code === "ArrowUp" || code === "KeyW") keys.up = false;
    if (code === "ArrowDown" || code === "KeyS") keys.down = false;
  });

  window.addEventListener("blur", () => {
    keys.left = false;
    keys.right = false;
    keys.up = false;
    keys.down = false;
    pointerWalkActive = false;
    pointerIdWalk = null;
  });

  function toLogicalCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H,
    };
  }

  canvas.addEventListener("pointerdown", (e) => {
    SFX.init();
    const pt = toLogicalCoords(e.clientX, e.clientY);

    if (mode === "title" || mode === "paused" || mode === "result" || mode === "finale") {
      for (let i = 0; i < overlayButtons.length; i++) {
        const b = overlayButtons[i];
        if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
          b.onClick();
          return;
        }
      }
      return;
    }

    if (mode === "carol") {
      for (let i = 0; i < carolSession.carolActionBoxes.length; i++) {
        const b = carolSession.carolActionBoxes[i];
        if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
          b.onClick();
          return;
        }
      }
      for (let i = 0; i < carolSession.bellHitBoxes.length; i++) {
        const b = carolSession.bellHitBoxes[i];
        if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
          triggerCarolLane(b.lane);
          return;
        }
      }
      return;
    }

    if (mode === "explore") {
      const worldPt = screenToWorld(pt.x, pt.y);
      if (
        nearbyCabin &&
        Math.abs(worldPt.x - nearbyCabin.x) < 95 &&
        worldPt.y > nearbyCabin.y - 95 &&
        worldPt.y < nearbyCabin.y + 115
      ) {
        startCarolAtCabin(nearbyCabin);
        return;
      }

      pointerWalkActive = true;
      pointerIdWalk = e.pointerId;
      pointerTargetWorldX = worldPt.x;
      pointerTargetWorldY = worldPt.y;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (_) {}
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!pointerWalkActive || mode !== "explore") return;
    if (pointerIdWalk !== null && e.pointerId !== pointerIdWalk) return;
    const pt = toLogicalCoords(e.clientX, e.clientY);
    const worldPt = screenToWorld(pt.x, pt.y);
    pointerTargetWorldX = worldPt.x;
    pointerTargetWorldY = worldPt.y;
  });

  const endWalkPointer = (e) => {
    if (pointerIdWalk !== null && e.pointerId !== pointerIdWalk) return;
    pointerWalkActive = false;
    pointerIdWalk = null;
  };
  canvas.addEventListener("pointerup", endWalkPointer);
  canvas.addEventListener("pointercancel", endWalkPointer);
  canvas.addEventListener("lostpointercapture", endWalkPointer);

  // Header buttons
  if (langBtn) {
    langBtn.addEventListener("click", () => {
      SFX.init();
      cycleLanguage(true);
      langBtn.blur();
    });
  }

  if (songsBtn) {
    songsBtn.addEventListener("click", () => {
      SFX.init();
      cycleSongbook(true);
      songsBtn.blur();
    });
  }

  if (micBtn) {
    micBtn.addEventListener("click", () => {
      SFX.init();
      cycleSingMode(true);
      micBtn.blur();
    });
  }

  // Ensure mobile Safari click activation can also unlock getUserMedia if pointerdown wasn't enough
  canvas.addEventListener("click", () => {
    if (
      currentSingMode !== "buttons" &&
      (mode === "explore" || mode === "carol") &&
      SFX.mic.status === "idle"
    ) {
      requestMicForSinging(true);
    }
  });

  if (fullscreenBtn) {
    const canFullscreen = Boolean(
      document.fullscreenEnabled ||
        document.webkitFullscreenEnabled ||
        document.documentElement.requestFullscreen ||
        document.documentElement.webkitRequestFullscreen
    );
    if (!canFullscreen) {
      fullscreenBtn.hidden = true;
    } else {
      fullscreenBtn.addEventListener("click", () => {
        try {
          if (getFullscreenEl()) {
            const exit = document.exitFullscreen || document.webkitExitFullscreen;
            if (exit) Promise.resolve(exit.call(document)).catch(() => {});
          } else {
            const req =
              document.documentElement.requestFullscreen ||
              document.documentElement.webkitRequestFullscreen;
            if (req) Promise.resolve(req.call(document.documentElement)).catch(() => {});
          }
        } catch (_) {}
        fullscreenBtn.blur();
      });
      document.addEventListener("fullscreenchange", () => {
        syncFullscreenBtn();
        resizeCanvas();
      });
      document.addEventListener("webkitfullscreenchange", () => {
        syncFullscreenBtn();
        resizeCanvas();
      });
    }
  }

  muteBtn.addEventListener("click", () => {
    const muted = SFX.toggleMute();
    muteBtn.textContent = muted ? T().sfxOff : T().sfxOn;
    muteBtn.blur();
  });

  pauseBtn.addEventListener("click", () => {
    togglePause();
    pauseBtn.blur();
  });

  // On-screen Touch D-pad & Knock Button
  if (touchControls) {
    const btns = touchControls.querySelectorAll(".touch-btn");
    btns.forEach((btn) => {
      const k = btn.dataset.key;
      let btnPid = null;
      const onDown = (e) => {
        e.preventDefault();
        e.stopPropagation();
        SFX.init();
        btnPid = e.pointerId;
        try {
          btn.setPointerCapture(e.pointerId);
        } catch (_) {}
        btn.classList.add("pressed");
        if (k === "action") {
          triggerExploreAction();
        } else {
          pointerWalkActive = false;
          keys[k] = true;
        }
      };
      const onUp = (e) => {
        if (btnPid !== null && e.pointerId !== btnPid) return;
        e.preventDefault();
        btnPid = null;
        btn.classList.remove("pressed");
        if (k !== "action") {
          keys[k] = false;
        }
      };
      btn.addEventListener("pointerdown", onDown);
      btn.addEventListener("pointerup", onUp);
      btn.addEventListener("pointercancel", onUp);
      btn.addEventListener("lostpointercapture", onUp);
    });
  }

  window.addEventListener("resize", () => {
    syncMicBtn();
    resizeCanvas();
  });
  window.addEventListener("orientationchange", () => {
    syncMicBtn();
    resizeCanvas();
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", resizeCanvas);
  }

  document.addEventListener("visibilitychange", () => {
    syncMicBtn();
  });

  // Boot & Animation Loop
  buildHyttefeltWorld();
  syncDomLocale();
  resetGame(false);
  mode = "title";
  syncTouchVisibility();

  let lastTs = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
