// Oliver's Skeikampen Ski — A SkiFree-inspired Norwegian alpine descent
(function () {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const topBarEl = document.querySelector(".top-bar");
  const fullscreenBtn = document.getElementById("fullscreen-btn");
  const muteBtn = document.getElementById("mute-btn");
  const pauseBtn = document.getElementById("pause-btn");
  const touchControls = document.getElementById("touch-controls");

  const SFX = window.SKEI_SFX;
  const SPR = window.SKEI_SPRITES;

  // Dynamic full-screen logical viewport
  let W = 960;
  let H = 600;
  let dpr = 1;
  let viewScale = 1;
  let hudTopOffset = 58;
  const PIXELS_PER_METER = 16;
  const YETI_START_METERS = 2000;
  const STORAGE_KEY = "oliver_skeikampen_ski_best_v1";

  function getCameraLeadY() {
    return Math.max(195, Math.min(310, H * 0.30));
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(1, rect.width || window.innerWidth || 960);
    const cssH = Math.max(1, rect.height || window.innerHeight || 600);

    // Ensure enough logical slope width/height on compact mobile viewports while staying 1:1 on desktop
    viewScale = Math.min(1, cssW / 540, cssH / 440);
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    W = cssW / viewScale;
    H = cssH / viewScale;

    canvas.width = Math.max(1, Math.round(cssW * dpr));
    canvas.height = Math.max(1, Math.round(cssH * dpr));

    if (topBarEl) {
      const barRect = topBarEl.getBoundingClientRect();
      hudTopOffset = Math.max(46, (barRect.bottom - rect.top + 10) / viewScale);
    } else {
      hudTopOffset = 58;
    }

    syncSnowflakes();
    if (mode === "playing") {
      spawnMountainAhead();
    }
  }

  // Continuous carving parameters (smooth, predictable steering with auto-centering)
  const CARVE_MAX_VX = 325;
  const STRAIGHT_VY = 475;
  const CARVE_VY_DROP = 125;
  const BRAKE_VY = 125;
  const BRAKE_MAX_VX = 175;

  const TRICK_LIST = [
    { id: "spread", name: "SPREAD EAGLE!", pts: 150, dur: 0.34 },
    { id: "spin",   name: "360° SPIN!",    pts: 250, dur: 0.38 },
    { id: "grab",   name: "METHOD GRAB!",  pts: 300, dur: 0.34 },
    { id: "flip",   name: "SKEI BACKFLIP!", pts: 450, dur: 0.42 },
  ];

  // Rounded-rect path helper (safe across all Safari/iPadOS versions)
  function drawRoundRect(x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  // Persistent High Scores
  function loadBest() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          dist: Number(parsed.dist) || 0,
          score: Number(parsed.score) || 0,
        };
      }
    } catch (_) {}
    return { dist: 0, score: 0 };
  }

  function saveBest(best) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(best));
    } catch (_) {}
  }

  let bestRecord = loadBest();

  // Game state
  let mode = "title"; // "title" | "playing" | "paused" | "caught"
  let time = 0;
  let runTime = 0;
  let shakeTimer = 0;
  let shakeAmp = 0;
  let newBestDist = false;
  let newBestScore = false;

  // Player (Oliver)
  const player = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    z: 0,
    vz: 0,
    steer: 0,
    braking: false,
    angleIndex: 0,
    tucking: false,
    stamina: 100,
    iceBoostTimer: 0,
    landBoostTimer: 0,
    crashed: false,
    crashTimer: 0,
    invulnTimer: 0,
    trick: "none",
    trickProgress: 0,
    trickDuration: 0.36,
    trickCountThisJump: 0,
    jumpAirPoints: 0,
    score: 0,
    gatesCleared: 0,
    gateCombo: 0,
    bestTrickCount: 0,
    yetisEscaped: 0,
    lastCarveSound: 0,
  };

  // Camera
  const camera = { x: 0, y: 0 };

  // World entities
  let obstacles = [];
  let tracks = [];
  let particles = [];
  let popups = [];
  let snowflakes = [];
  let liftChairs = [];
  let liftLineX = 320;
  let lastSpawnY = 200;
  let lastGateY = 480;
  let lastLiftTowerY = 8200;
  let nextGateRed = true;
  let currentZoneId = 0;
  let warningFlags = { park: false, ridge: false, yetiWarn1: false, yetiWarn2: false };

  // Banner notification
  const banner = { text: "", sub: "", timer: 0, danger: false };

  // The Inevitable Yeti state
  const yeti = {
    active: false,
    mode: "chase", // "chase" | "chomp" | "dance"
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facing: 1,
    wave: 0,
    nextSpawnMeters: YETI_START_METERS,
    chompTimer: 0,
    roarCooldown: 0,
    leapedOver: false,
  };

  // Input state
  const keys = {
    left: false,
    right: false,
    up: false,
    down: false,
    boost: false,
    jumpHeld: false,
  };
  let lastSteerDir = 0;
  let pointerSteerActive = false;
  let activePointerId = null;
  let pointerCanvasX = W * 0.5;
  let pointerCanvasY = H * 0.65;

  // Initialize / adapt ambient snowfall to viewport area
  function syncSnowflakes() {
    const targetCount = Math.max(75, Math.min(240, Math.round(85 * ((W * H) / (960 * 600)))));
    for (let i = 0; i < snowflakes.length; i++) {
      if (snowflakes[i].x > W) snowflakes[i].x = Math.random() * W;
      if (snowflakes[i].y > H) snowflakes[i].y = Math.random() * H;
    }
    while (snowflakes.length < targetCount) {
      snowflakes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 1.2 + Math.random() * 2.4,
        speed: 35 + Math.random() * 55,
        drift: (Math.random() - 0.5) * 35,
      });
    }
    if (snowflakes.length > targetCount) {
      snowflakes.length = targetCount;
    }
  }

  function showBanner(text, sub = "", duration = 2.6, danger = false) {
    banner.text = text;
    banner.sub = sub;
    banner.timer = duration;
    banner.danger = danger;
  }

  function addPopup(wx, wy, text, color = "#ffd166", big = false) {
    popups.push({
      x: wx,
      y: wy,
      text,
      color,
      big,
      life: 1.15,
      maxLife: 1.15,
    });
  }

  function spawnSnowBurst(wx, wy, count = 12, color = "#ffffff", speed = 130) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.85);
      particles.push({
        x: wx,
        y: wy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 25,
        r: 2 + Math.random() * 3.5,
        color,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
      });
    }
  }

  function getDistMeters() {
    return Math.max(0, Math.floor(player.y / PIXELS_PER_METER));
  }

  function getElevationMeters(distM) {
    // Skeikampen Summit 1123m -> Base ~773m at 2000m
    return Math.max(770, Math.round(1123 - distM * 0.176));
  }

  function getZoneInfo(distM) {
    if (distM < 500) return { id: 0, name: "SUMMIT BOWL", color: "#38bdf8" };
    if (distM < 1200) return { id: 1, name: "SKEI TERRAIN PARK", color: "#22c55e" };
    if (distM < 2000) return { id: 2, name: "BLACK DIAMOND RIDGE", color: "#f97316" };
    return { id: 3, name: "YETI TERRITORY!", color: "#ef4444" };
  }

  // Reset full run
  function resetRun(startPlaying = true) {
    runTime = 0;
    shakeTimer = 0;
    shakeAmp = 0;
    newBestDist = false;
    newBestScore = false;

    player.x = 0;
    player.y = 0;
    player.vx = 0;
    player.vy = 0;
    player.z = 0;
    player.vz = 0;
    player.steer = 0;
    player.braking = false;
    player.angleIndex = 0;
    player.tucking = false;
    player.stamina = 100;
    player.iceBoostTimer = 0;
    player.landBoostTimer = 0;
    player.crashed = false;
    player.crashTimer = 0;
    player.invulnTimer = 0;
    player.trick = "none";
    player.trickProgress = 0;
    player.trickCountThisJump = 0;
    player.jumpAirPoints = 0;
    player.score = 0;
    player.gatesCleared = 0;
    player.gateCombo = 0;
    player.bestTrickCount = 0;
    player.yetisEscaped = 0;

    camera.x = 0;
    camera.y = -getCameraLeadY();

    obstacles = [];
    tracks = [];
    particles = [];
    popups = [];
    liftChairs = [];
    liftLineX = 280;
    lastSpawnY = 240;
    lastGateY = 460;
    lastLiftTowerY = 500 * PIXELS_PER_METER;
    nextGateRed = true;
    currentZoneId = 0;
    warningFlags = { park: false, ridge: false, yetiWarn1: false, yetiWarn2: false };

    yeti.active = false;
    yeti.mode = "chase";
    yeti.wave = 0;
    yeti.nextSpawnMeters = YETI_START_METERS;
    yeti.chompTimer = 0;
    yeti.roarCooldown = 0;
    yeti.leapedOver = false;

    // Place scenic Skeikampen Summit Arch & welcome features!
    obstacles.push({ type: "summit_sign", x: 0, y: -36, solid: false });
    // Friendly starter rainbow ramp right ahead!
    obstacles.push({ type: "ramp", x: 110, y: 310, big: false, triggered: false });
    obstacles.push({ type: "cocoa", x: -95, y: 390, collected: false });
    // Side framing spruce trees at summit
    for (let i = -3; i <= 3; i++) {
      if (Math.abs(i) >= 2) {
        obstacles.push({
          type: "pine",
          x: i * 115 + (Math.random() - 0.5) * 30,
          y: -15 + (Math.random() - 0.5) * 50,
          scale: 0.95 + Math.random() * 0.35,
          variant: Math.random() < 0.5 ? 0 : 1,
          r: 17,
        });
      }
    }

    // Pre-populate first stretch of mountain
    spawnMountainAhead();

    if (startPlaying) {
      mode = "playing";
      pauseBtn.textContent = "PAUSE";
      showBanner("SKEIKAMPEN SUMMIT — 1,123 m", "Carve through gates, hit jumps & beware 2,000 m!", 2.8, false);
      SFX.init();
      SFX.startMusic("slope");
    }
  }

  // Procedural Mountain Spawner
  function spawnMountainAhead() {
    const targetY = player.y + H + 260;

    while (lastSpawnY < targetY) {
      const distM = lastSpawnY / PIXELS_PER_METER;
      const zone = getZoneInfo(distM);

      // Row step decreases slightly as slope gets gnarlier
      const stepY = zone.id === 0 ? 94 : zone.id === 1 ? 82 : zone.id === 2 ? 70 : 66;
      lastSpawnY += stepY;

      // Milestone warning signs
      if (!warningFlags.park && distM >= 490) {
        warningFlags.park = true;
        obstacles.push({ type: "sign", x: player.x - 130, y: lastSpawnY, label: "SKEI PARK 500m", danger: false });
        obstacles.push({ type: "ramp", x: player.x + 25, y: lastSpawnY + 45, big: true, triggered: false });
        liftLineX = player.x + 260;
        lastLiftTowerY = lastSpawnY + 120;
      }
      if (!warningFlags.ridge && distM >= 1190) {
        warningFlags.ridge = true;
        obstacles.push({ type: "sign", x: player.x + 120, y: lastSpawnY, label: "BLACK RIDGE", danger: false });
      }
      if (!warningFlags.yetiWarn1 && distM >= 1680) {
        warningFlags.yetiWarn1 = true;
        obstacles.push({ type: "sign", x: player.x - 110, y: lastSpawnY, label: "FARE! YETI 2000m", danger: true });
      }
      if (!warningFlags.yetiWarn2 && distM >= 1910) {
        warningFlags.yetiWarn2 = true;
        obstacles.push({ type: "sign", x: player.x + 90, y: lastSpawnY, label: "YETI AHEAD!!", danger: true });
      }

      // Optional Slalom Gates every ~340-440px!
      let gateX = null;
      if (lastSpawnY - lastGateY > 360 + Math.random() * 110) {
        lastGateY = lastSpawnY;
        const offset = (nextGateRed ? -1 : 1) * (110 + Math.random() * 145);
        gateX = player.x + offset;
        obstacles.push({
          type: "gate",
          x: gateX,
          y: lastSpawnY,
          halfW: 54,
          isRed: nextGateRed,
          passed: false,
        });
        nextGateRed = !nextGateRed;
      }

      // Chairlift pylons in Skei Terrain Park & upper Black Ridge (500m - 1550m)
      if (distM >= 505 && distM <= 1560 && lastSpawnY >= lastLiftTowerY) {
        // Gently keep chairlift near the player's horizontal corridor if they wander far
        if (Math.abs(liftLineX - player.x) > 540) {
          liftLineX = player.x + (liftLineX > player.x ? 310 : -310);
        }
        obstacles.push({
          type: "lift_tower",
          x: liftLineX,
          y: lastLiftTowerY,
          r: 15,
        });
        // Add moving overhead chairs along the cable
        liftChairs.push({
          x: liftLineX - 24,
          y: lastLiftTowerY - 80,
          occupied: Math.random() < 0.8,
        });
        liftChairs.push({
          x: liftLineX - 24,
          y: lastLiftTowerY + 135,
          occupied: Math.random() < 0.75,
        });
        lastLiftTowerY += 430;
      }

      // Number of items in this horizontal band (scales with full-screen width)
      const bandWidth = Math.max(1560, W + 640);
      const baseDensity = zone.id === 0 ? 4 : zone.id === 1 ? 5 : zone.id === 2 ? 7 : 7;
      const scaledDensity = baseDensity * (bandWidth / 1560);
      const count = Math.floor(scaledDensity) + (Math.random() < (scaledDensity - Math.floor(scaledDensity)) + 0.35 ? 1 : 0);

      for (let i = 0; i < count; i++) {
        const ox = player.x - bandWidth * 0.5 + Math.random() * bandWidth;
        const oy = lastSpawnY + (Math.random() - 0.5) * (stepY * 0.7);

        // Keep center of slalom gate clear!
        if (gateX !== null && Math.abs(ox - gateX) < 88 && Math.abs(oy - lastSpawnY) < 60) {
          continue;
        }
        // Keep close overlap away from existing obstacles
        let tooClose = false;
        for (let k = Math.max(0, obstacles.length - 36); k < obstacles.length; k++) {
          const other = obstacles[k];
          if (Math.abs(other.x - ox) < 52 && Math.abs(other.y - oy) < 48) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        const roll = Math.random();

        // Pick obstacle type by zone flavor
        if (roll < 0.36) {
          obstacles.push({
            type: "pine",
            x: ox,
            y: oy,
            scale: 0.85 + Math.random() * 0.45,
            variant: Math.random() < 0.5 ? 0 : 1,
            r: 16,
          });
        } else if (roll < 0.47) {
          const large = zone.id >= 2 ? Math.random() < 0.65 : Math.random() < 0.35;
          obstacles.push({
            type: "rock",
            x: ox,
            y: oy,
            large,
            r: large ? 17 : 12,
            hoppable: !large,
          });
        } else if (roll < 0.56) {
          obstacles.push({
            type: "stump",
            x: ox,
            y: oy,
            r: 11,
            hoppable: true,
          });
        } else if (roll < 0.65) {
          obstacles.push({
            type: "mogul",
            x: ox,
            y: oy,
            triggered: false,
          });
        } else if (roll < (zone.id === 1 ? 0.79 : 0.73)) {
          const big = zone.id === 1 ? Math.random() < 0.45 : Math.random() < 0.22;
          obstacles.push({
            type: "ramp",
            x: ox,
            y: oy,
            big,
            triggered: false,
          });
        } else if (roll < 0.80) {
          obstacles.push({
            type: "ice",
            x: ox,
            y: oy,
            rx: 40 + Math.random() * 24,
            ry: 24 + Math.random() * 14,
          });
        } else if (roll < 0.86) {
          obstacles.push({
            type: "dead_tree",
            x: ox,
            y: oy,
            scale: 0.9 + Math.random() * 0.3,
            r: 13,
          });
        } else if (roll < 0.91) {
          // Moving NPC skier or snowboarder!
          const isBoarder = zone.id >= 1 && Math.random() < 0.52;
          const colors = ["#38bdf8", "#f97316", "#a855f7", "#22c55e", "#ec4899"];
          obstacles.push({
            type: isBoarder ? "snowboarder" : "npc_skier",
            x: ox,
            y: oy,
            vx: (Math.random() < 0.5 ? -1 : 1) * (isBoarder ? 115 : 65),
            vy: isBoarder ? 165 : 130,
            color: colors[Math.floor(Math.random() * colors.length)],
            phase: Math.random() * 10,
            r: 13,
            hit: false,
          });
        } else if (roll < 0.955) {
          // Friendly Husky dog trotting sideways!
          const dir = Math.random() < 0.5 ? 1 : -1;
          obstacles.push({
            type: "husky",
            x: ox,
            y: oy,
            vx: dir * (78 + Math.random() * 32),
            vy: 20,
            dir,
            barked: false,
            r: 11,
            hoppable: true,
          });
        } else {
          // Steaming Norwegian Hot Cocoa pickup!
          obstacles.push({
            type: "cocoa",
            x: ox,
            y: oy,
            collected: false,
          });
        }
      }
    }
  }

  // Trigger Jump or Air Trick
  function handleJumpOrTrick() {
    if (mode === "title") {
      resetRun(true);
      return;
    }
    if (mode === "caught" && yeti.mode === "dance") {
      resetRun(true);
      return;
    }
    if (mode !== "playing" || player.crashed) return;

    if (player.z <= 2) {
      // Ground ollie / hop!
      player.vz = 250;
      player.trick = "none";
      player.trickProgress = 0;
      player.trickCountThisJump = 0;
      player.jumpAirPoints = 0;
      SFX.jump(false);
      spawnSnowBurst(player.x, player.y + 6, 7, "#ffffff", 80);
    } else if (player.z > 14 && (player.trick === "none" || player.trickProgress >= 0.92)) {
      // Pull an airborne trick!
      const pick = TRICK_LIST[player.trickCountThisJump % TRICK_LIST.length];
      player.trick = pick.id;
      player.trickProgress = 0;
      player.trickDuration = pick.dur;
      player.trickCountThisJump++;
      const pts = pick.pts * player.trickCountThisJump;
      player.jumpAirPoints += pts;
      if (player.trickCountThisJump > player.bestTrickCount) {
        player.bestTrickCount = player.trickCountThisJump;
      }
      SFX.trick(player.trickCountThisJump);
      addPopup(player.x, player.y - player.z - 24, `${pick.name} +${pts}`, "#ffd166", true);
    }
  }

  function triggerCrash(reason = "OOF!") {
    if (player.crashed || player.invulnTimer > 0) return;
    player.crashed = true;
    player.crashTimer = 0.85;
    player.invulnTimer = 1.6;
    player.vx = 0;
    player.vy = 0;
    player.z = 0;
    player.vz = 0;
    player.steer = 0;
    player.braking = false;
    player.tucking = false;
    player.trick = "none";
    player.jumpAirPoints = 0;
    player.gateCombo = 0;
    shakeTimer = 0.25;
    shakeAmp = 7;
    SFX.crash();
    spawnSnowBurst(player.x, player.y, 18, "#ffffff", 160);
    addPopup(player.x, player.y - 26, reason, "#ff5c6c", true);
  }

  function spawnYetiWave() {
    yeti.active = true;
    yeti.mode = "chase";
    yeti.wave++;
    yeti.leapedOver = false;
    yeti.roarCooldown = 2.6;
    const fromLeft = Math.random() < 0.5;
    const spawnOffsetX = Math.min(480, W * 0.42);
    yeti.x = player.x + (fromLeft ? -spawnOffsetX : spawnOffsetX);
    yeti.y = player.y - Math.max(210, getCameraLeadY() + 20);
    yeti.facing = fromLeft ? 1 : -1;

    shakeTimer = 0.45;
    shakeAmp = 8;
    SFX.yetiRoar();
    SFX.startMusic("yeti");

    if (yeti.wave === 1) {
      showBanner("⚠️ THE SKEIKAMPEN YETI! ⚠️", "HOLD [F] OR [SHIFT] TO TUCK & OUTRUN IT!", 3.5, true);
    } else {
      showBanner(`⚠️ YETI WAVE #${yeti.wave}! IT'S FASTER! ⚠️`, "Tuck, hit ice & ramps — the Yeti is inevitable!", 3.2, true);
    }
  }

  function catchOliver() {
    if (mode !== "playing") return;
    mode = "caught";
    yeti.mode = "chomp";
    yeti.chompTimer = 0;
    yeti.x = player.x;
    yeti.y = player.y;
    player.tucking = false;
    shakeTimer = 0.45;
    shakeAmp = 9;
    SFX.stopMusic();
    SFX.yetiChomp();
    spawnSnowBurst(player.x, player.y - 10, 26, "#ffffff", 190);

    // Check & save best records
    const distM = getDistMeters();
    if (distM > bestRecord.dist) {
      bestRecord.dist = distM;
      newBestDist = true;
    }
    if (player.score > bestRecord.score) {
      bestRecord.score = player.score;
      newBestScore = true;
    }
    if (newBestDist || newBestScore) {
      saveBest(bestRecord);
    }
  }

  function computeAngleIndex(steer, braking) {
    if (braking) {
      return steer < -0.1 ? -3 : 3;
    }
    const absS = Math.abs(steer);
    if (absS < 0.14) return 0;
    if (absS < 0.58) return steer < 0 ? -1 : 1;
    return steer < 0 ? -2 : 2;
  }

  function updateSteerState(targetSteer, braking, dt) {
    const prevAngle = player.angleIndex;
    const prevSteer = player.steer;
    const reversing = targetSteer !== 0 && prevSteer !== 0 && Math.sign(targetSteer) !== Math.sign(prevSteer);
    const centering = targetSteer === 0;
    const rate = centering ? (keys.down ? 14 : 6.2) : reversing ? 11.5 : 8.2;
    const step = rate * dt;

    if (Math.abs(targetSteer - player.steer) <= step) {
      player.steer = targetSteer;
    } else {
      player.steer += Math.sign(targetSteer - player.steer) * step;
    }

    player.braking = braking;
    player.angleIndex = computeAngleIndex(player.steer, player.braking);

    if (
      player.angleIndex !== prevAngle &&
      Math.abs(player.angleIndex) >= 2 &&
      player.z <= 2 &&
      time - player.lastCarveSound > 0.18
    ) {
      SFX.carve(Math.abs(player.angleIndex) / 3);
      player.lastCarveSound = time;
    }
  }

  // Main Simulation Step
  function update(dt) {
    time += dt;

    // Snowfall always drifts nicely
    const windSpeed = mode === "playing" ? (yeti.active ? 2.4 : 1 + Math.abs(player.vy) / 500) : 0.7;
    for (let i = 0; i < snowflakes.length; i++) {
      const f = snowflakes[i];
      f.x += (f.drift - (mode === "playing" ? player.vx * 0.12 : 0)) * dt;
      f.y += f.speed * windSpeed * dt;
      if (f.y > H + 6) {
        f.y = -6;
        f.x = Math.random() * W;
      }
      if (f.x < -6) f.x = W + 6;
      if (f.x > W + 6) f.x = -6;
    }

    if (shakeTimer > 0) {
      shakeTimer = Math.max(0, shakeTimer - dt);
    }

    if (banner.timer > 0) {
      banner.timer = Math.max(0, banner.timer - dt);
    }

    // Update floating particles & popups even during caught dance
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.y -= 42 * dt;
      p.life -= dt;
      if (p.life <= 0) popups.splice(i, 1);
    }

    // Caught sequence: Yeti chomps then does classic happy dance!
    if (mode === "caught") {
      if (yeti.mode === "chomp") {
        yeti.chompTimer += dt;
        if (yeti.chompTimer >= 0.92) {
          yeti.mode = "dance";
          spawnSnowBurst(yeti.x, yeti.y - 44, 14, "#ffd166", 120);
        }
      }
      return;
    }

    if (mode !== "playing") return;

    runTime += dt;

    // Timers
    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.iceBoostTimer > 0) player.iceBoostTimer = Math.max(0, player.iceBoostTimer - dt);
    if (player.landBoostTimer > 0) player.landBoostTimer = Math.max(0, player.landBoostTimer - dt);

    // Steering input (smooth, deterministic carving with automatic self-centering)
    if (!player.crashed) {
      let targetSteer = 0;
      const braking = keys.up;

      if (keys.left || keys.right) {
        if (keys.left && keys.right) {
          targetSteer = lastSteerDir || 0;
        } else {
          targetSteer = keys.left ? -1 : 1;
        }
      } else if (pointerSteerActive) {
        const playerScreenX = W * 0.5 + (player.x - camera.x);
        const dx = pointerCanvasX - playerScreenX;
        if (Math.abs(dx) <= 16) {
          targetSteer = 0;
        } else {
          const norm = (Math.abs(dx) - 16) / 155;
          targetSteer = Math.sign(dx) * Math.min(1, norm);
        }
      }

      updateSteerState(targetSteer, braking, dt);
    }

    // Crash recovery
    if (player.crashed) {
      player.crashTimer -= dt;
      if (player.crashTimer <= 0) {
        player.crashed = false;
        player.steer = 0;
        player.braking = false;
        player.angleIndex = 0;
      }
    } else {
      // Tuck Boost stamina (classic SkiFree 'F' key!) — works smoothly while carving too
      const wantsTuck = keys.boost && !player.braking;
      if (wantsTuck && player.stamina > 2) {
        if (!player.tucking && player.z <= 2) {
          SFX.boost();
        }
        player.tucking = true;
        player.stamina = Math.max(0, player.stamina - 28 * dt);
      } else {
        player.tucking = false;
        player.stamina = Math.min(100, player.stamina + 14 * dt);
      }

      // Compute smooth downhill velocity directly from continuous carve angle
      const distM = getDistMeters();
      const slopeMult = 1 + Math.min(0.18, distM / 12000);
      const absS = Math.abs(player.steer);
      let targetVx = (player.braking ? player.steer * BRAKE_MAX_VX : player.steer * CARVE_MAX_VX) * slopeMult;
      let targetVy = (player.braking ? BRAKE_VY : STRAIGHT_VY - absS * CARVE_VY_DROP) * slopeMult;

      if (player.tucking) {
        targetVy += 190;
        targetVx *= 0.9;
      }
      if (player.iceBoostTimer > 0) {
        targetVy += 145;
      }
      if (player.landBoostTimer > 0) {
        targetVy += 80;
      }

      // Crisp, consistent response (slightly slicker on glacial ice)
      const accel = player.iceBoostTimer > 0 ? 7.5 : 14;
      player.vx += (targetVx - player.vx) * Math.min(1, accel * dt);
      player.vy += (targetVy - player.vy) * Math.min(1, accel * dt);

      player.x += player.vx * dt;
      player.y += player.vy * dt;

      // Vertical Jump & Trick Physics
      if (player.z > 0 || player.vz > 0) {
        player.z += player.vz * dt;
        player.vz -= 920 * dt;

        if (player.trick !== "none") {
          player.trickProgress += dt / player.trickDuration;
          if (player.trickProgress >= 1) {
            player.trickProgress = 1;
            player.trick = "none";
          }
        }

        // Touchdown!
        if (player.z <= 0) {
          player.z = 0;
          player.vz = 0;
          const badFlipLanding = player.trick === "flip" && player.trickProgress < 0.65;
          if (badFlipLanding) {
            SFX.land(false);
            triggerCrash("BOTCHED FLIP!");
          } else {
            SFX.land(true);
            spawnSnowBurst(player.x, player.y + 6, 10, "#ffffff", 110);
            if (player.jumpAirPoints > 0) {
              player.score += player.jumpAirPoints;
              player.stamina = Math.min(100, player.stamina + 16);
              player.landBoostTimer = 0.45;
              addPopup(player.x, player.y - 26, `STOMPED! +${player.jumpAirPoints}`, "#4ade80", true);
            }
          }
          player.trick = "none";
          player.trickProgress = 0;
          player.jumpAirPoints = 0;
          player.trickCountThisJump = 0;
        }
      } else {
        // Leave twin carved ski tracks in the snow!
        if (player.vy > 40 || Math.abs(player.vx) > 40) {
          tracks.push({
            x: player.x,
            y: player.y + 5,
            angle: Math.atan2(player.vy, player.vx),
            tuck: player.tucking,
          });
          if (tracks.length > 260) tracks.shift();

          // Hard carving snow spray!
          if (Math.abs(player.angleIndex) >= 2 && Math.random() < 0.55) {
            particles.push({
              x: player.x - Math.sign(player.vx) * 6,
              y: player.y + 4,
              vx: -player.vx * 0.28 + (Math.random() - 0.5) * 40,
              vy: -30 - Math.random() * 40,
              r: 2.2 + Math.random() * 2,
              color: "#ffffff",
              life: 0.25 + Math.random() * 0.15,
              maxLife: 0.4,
            });
          }
        }
      }
    }

    // Camera smoothly tracks Oliver with forward downhill view
    camera.x += (player.x - camera.x) * Math.min(1, 10 * dt);
    camera.y = player.y - getCameraLeadY();

    // Zone transition banners
    const distM = getDistMeters();
    const zone = getZoneInfo(distM);
    if (zone.id !== currentZoneId) {
      currentZoneId = zone.id;
      if (zone.id === 1) {
        showBanner("SKEI TERRAIN PARK — 500 m", "Watch for Big Air Kickers & the 8-Seater Express!", 2.8, false);
      } else if (zone.id === 2) {
        showBanner("BLACK DIAMOND RIDGE — 1,200 m", "Steeper lines & blue ice — Yeti spotted at 2,000 m!", 3.0, false);
      }
    }

    // Spawn upcoming mountain obstacles & prune behind camera
    spawnMountainAhead();

    // Animate moving chairlifts overhead
    for (let i = liftChairs.length - 1; i >= 0; i--) {
      const c = liftChairs[i];
      c.y -= 75 * dt; // Chairlift climbs UP the mountain!
      if (c.y < camera.y - 250 || c.y > camera.y + H + 500) {
        liftChairs.splice(i, 1);
      }
    }

    // Update obstacles & check collisions
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];

      // Prune well above camera
      if (o.y < camera.y - 240) {
        obstacles.splice(i, 1);
        continue;
      }

      // Move dynamic mountain life
      if (o.type === "npc_skier") {
        o.phase += dt;
        o.x += Math.sin(o.phase * 1.9) * 85 * dt;
        o.y += o.vy * dt;
      } else if (o.type === "snowboarder") {
        o.phase += dt;
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        if (Math.sin(o.phase * 1.3) > 0.96) o.vx = -o.vx;
      } else if (o.type === "husky") {
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        if (!o.barked && Math.hypot(o.x - player.x, o.y - player.y) < 150) {
          o.barked = true;
          SFX.bark();
        }
      }

      // Skip collision checks if far from Oliver
      const dx = player.x - o.x;
      const dy = player.y - o.y;
      if (Math.abs(dy) > 75 || Math.abs(dx) > 90) continue;

      // 1. Slalom Gate
      if (o.type === "gate" && !o.passed) {
        if (player.y >= o.y - 8 && player.y <= o.y + 18) {
          if (Math.abs(dx) <= o.halfW - 4) {
            o.passed = true;
            player.gatesCleared++;
            player.gateCombo++;
            const pts = 100 + Math.min(250, (player.gateCombo - 1) * 25);
            player.score += pts;
            player.stamina = Math.min(100, player.stamina + 8);
            SFX.gate(player.gateCombo);
            addPopup(player.x, player.y - 28, `GATE x${player.gateCombo}! +${pts}`, "#38bdf8", false);
          } else if (Math.abs(Math.abs(dx) - o.halfW) < 12 && player.z < 24) {
            // Clipped a slalom pole!
            o.passed = true;
            triggerCrash("CLIPPED POLE!");
          }
        }
        continue;
      }

      // 2. Rainbow Jump Ramp / Big Air Kicker
      if (o.type === "ramp" && !o.triggered && player.z < 12 && !player.crashed) {
        const halfW = o.big ? 34 : 24;
        if (Math.abs(dx) < halfW && Math.abs(dy) < 14) {
          o.triggered = true;
          player.vz = o.big ? 610 : 475;
          player.trick = "none";
          player.trickProgress = 0;
          player.trickCountThisJump = 0;
          player.jumpAirPoints = o.big ? 150 : 75;
          SFX.jump(true);
          spawnSnowBurst(o.x, o.y, 14, "#ffd166", 145);
          addPopup(player.x, player.y - 24, o.big ? "BIG AIR!! TAP SPACE!" : "AIRBORNE!", "#38bdf8", o.big);
        }
        continue;
      }

      // 3. Mogul Snow Bump
      if (o.type === "mogul" && !o.triggered && player.z < 6 && !player.crashed) {
        if (Math.abs(dx) < 19 && Math.abs(dy) < 10) {
          o.triggered = true;
          player.vz = 235;
          player.jumpAirPoints = 25;
          SFX.jump(false);
          spawnSnowBurst(o.x, o.y, 6, "#ffffff", 75);
        }
        continue;
      }

      // 4. Glacial Blue Ice Speed Patch
      if (o.type === "ice" && player.z < 4 && !player.crashed) {
        const nx = dx / o.rx;
        const ny = dy / o.ry;
        if (nx * nx + ny * ny <= 1) {
          if (player.iceBoostTimer <= 0.1) {
            SFX.ice();
            addPopup(player.x, player.y - 24, "ICE BOOST!", "#67e8f9", false);
          }
          player.iceBoostTimer = 0.55;
        }
        continue;
      }

      // 5. Hot Cocoa Pickup
      if (o.type === "cocoa" && !o.collected) {
        if (Math.hypot(dx, dy) < 28 && player.z < 55) {
          o.collected = true;
          player.stamina = Math.min(100, player.stamina + 48);
          player.score += 150;
          SFX.cocoa();
          spawnSnowBurst(o.x, o.y - 8, 12, "#ffd166", 110);
          addPopup(o.x, o.y - 26, "HOT COCOA! +BOOST", "#ffd166", true);
        }
        continue;
      }

      // 6. Solid Obstacles (trees, rocks, stumps, lift towers, skiers, husky)
      if (o.r && !player.crashed) {
        // Can Oliver jump cleanly over it?
        const clearHeight = o.hoppable ? 14 : o.type === "lift_tower" ? 85 : 42;
        if (player.z >= clearHeight) {
          // Style bonus for jumping over obstacles!
          if (!o.jumpedBonus && Math.hypot(dx, dy) < o.r + 14) {
            o.jumpedBonus = true;
            player.jumpAirPoints += 50;
            addPopup(player.x, player.y - player.z - 12, "CLEARED! +50", "#4ade80", false);
          }
          continue;
        }
        if (Math.hypot(dx, dy) < o.r + 9) {
          const msg =
            o.type === "husky"
              ? "WOOF!"
              : o.type === "npc_skier" || o.type === "snowboarder"
              ? "WATCH OUT!"
              : o.type === "lift_tower"
              ? "CLANG!"
              : "WIPEOUT!";
          triggerCrash(msg);
          if (o.type === "npc_skier" || o.type === "snowboarder") {
            o.vx = -o.vx;
          }
        }
      }
    }

    // THE INEVITABLE YETI!
    if (!yeti.active && distM >= yeti.nextSpawnMeters) {
      spawnYetiWave();
    }

    if (yeti.active) {
      // Yeti gets progressively faster with each wave so it is truly inevitable!
      const yetiMaxSpeed = 570 + (yeti.wave - 1) * 65;
      const dx = player.x - yeti.x;
      const dy = player.y - yeti.y;
      const distToOliver = Math.hypot(dx, dy) || 1;

      yeti.facing = dx >= 0 ? 1 : -1;
      yeti.vx = (dx / distToOliver) * yetiMaxSpeed;
      yeti.vy = (dy / distToOliver) * yetiMaxSpeed;
      // Ensure Yeti always charges strongly downhill too
      if (yeti.vy < yetiMaxSpeed * 0.55) yeti.vy = yetiMaxSpeed * 0.55;

      yeti.x += yeti.vx * dt;
      yeti.y += yeti.vy * dt;

      // Yeti smashes through pine trees in its path with snow puffs!
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        if ((o.type === "pine" || o.type === "dead_tree") && Math.hypot(o.x - yeti.x, o.y - yeti.y) < 30) {
          spawnSnowBurst(o.x, o.y - 16, 10, "#e2f0ff", 130);
          obstacles.splice(i, 1);
        }
      }

      // Periodic Yeti roar
      yeti.roarCooldown -= dt;
      if (yeti.roarCooldown <= 0 && distToOliver < 460) {
        yeti.roarCooldown = 4.2;
        SFX.yetiRoar();
      }

      // Can Oliver leap OVER the Yeti using a Big Air ramp?!
      if (distToOliver < 34) {
        if (player.z > 55) {
          if (!yeti.leapedOver) {
            yeti.leapedOver = true;
            player.score += 500;
            addPopup(player.x, player.y - player.z - 25, "YETI LEAP!! +500", "#ffd166", true);
            SFX.trick(4);
          }
        } else {
          catchOliver();
          return;
        }
      }

      // Did Oliver temporarily outrun this Yeti wave?
      if (player.y - yeti.y > Math.max(620, getCameraLeadY() + 340)) {
        yeti.active = false;
        player.yetisEscaped++;
        player.score += 1000;
        yeti.nextSpawnMeters = distM + Math.max(420, 750 - yeti.wave * 110);
        SFX.cocoa();
        SFX.startMusic("slope");
        showBanner(
          `OUTRAN YETI #${player.yetisEscaped}! +1000`,
          `An even faster Yeti lurks at ${yeti.nextSpawnMeters} m...`,
          3.0,
          false
        );
      }
    }
  }

  // =========================================================
  // RENDERING
  // =========================================================
  function drawSnowBackground() {
    const distM = getDistMeters();
    // Subtle alpine snow tint shifts slightly colder/deeper as dusk/blizzard hits Yeti Territory
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    if (distM >= 2000) {
      bgGrad.addColorStop(0, "#dceaf8");
      bgGrad.addColorStop(1, "#eaf3fc");
    } else if (distM >= 1200) {
      bgGrad.addColorStop(0, "#e5f1fc");
      bgGrad.addColorStop(1, "#f2f8ff");
    } else {
      bgGrad.addColorStop(0, "#edf6ff");
      bgGrad.addColorStop(1, "#f8fbff");
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle sculpted snow contour flecks scrolling with camera
    const grid = 140;
    const startX = Math.floor((camera.x - W * 0.6) / grid) * grid;
    const startY = Math.floor((camera.y - 100) / grid) * grid;

    ctx.fillStyle = "rgba(148, 184, 218, 0.22)";
    for (let gy = startY; gy < camera.y + H + grid; gy += grid) {
      for (let gx = startX; gx < camera.x + W * 0.6 + grid; gx += grid) {
        const h = Math.sin(gx * 0.017 + gy * 0.031) * 43758.5453;
        const frac = h - Math.floor(h);
        const sx = W * 0.5 + (gx - camera.x) + frac * 70 - 35;
        const sy = gy - camera.y + ((frac * 13) % 1) * 70 - 35;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 12 + frac * 14, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Distance marker lines every 500m across the piste!
    const firstMarker = Math.max(500, Math.floor((camera.y / PIXELS_PER_METER) / 500) * 500);
    for (let m = firstMarker; m <= (camera.y + H) / PIXELS_PER_METER + 100; m += 500) {
      const sy = m * PIXELS_PER_METER - camera.y;
      if (sy < -20 || sy > H + 20) continue;
      ctx.save();
      ctx.strokeStyle = m === 2000 ? "rgba(230, 57, 70, 0.45)" : "rgba(59, 130, 246, 0.22)";
      ctx.lineWidth = m === 2000 ? 4 : 2;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(W, sy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = m === 2000 ? "#c81e2f" : "#3b6fa0";
      ctx.font = "bold 12px ui-monospace, monospace";
      ctx.fillText(m === 2000 ? "⚠️ 2,000 m — YETI BOUNDARY ⚠️" : `${m} m`, 18, sy - 6);
      ctx.restore();
    }
  }

  function drawSkiTracks() {
    if (tracks.length < 2) return;
    ctx.save();
    for (let i = 1; i < tracks.length; i++) {
      const a = tracks[i - 1];
      const b = tracks[i];
      if (Math.hypot(b.x - a.x, b.y - a.y) > 48) continue;

      const ax = W * 0.5 + (a.x - camera.x);
      const ay = a.y - camera.y;
      const bx = W * 0.5 + (b.x - camera.x);
      const by = b.y - camera.y;
      if (ay < -20 && by < -20) continue;

      const alpha = (i / tracks.length) * 0.36;
      ctx.strokeStyle = b.tuck ? `rgba(56, 189, 248, ${alpha + 0.15})` : `rgba(116, 158, 198, ${alpha})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ax - 4.5, ay);
      ctx.lineTo(bx - 4.5, by);
      ctx.moveTo(ax + 4.5, ay);
      ctx.lineTo(bx + 4.5, by);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawChairliftCableAndChairs() {
    const distM = getDistMeters();
    if (distM < 440 || distM > 1650) return;

    const cableX = W * 0.5 + (liftLineX - camera.x);
    if (cableX > -120 && cableX < W + 120) {
      ctx.save();
      ctx.strokeStyle = "rgba(51, 65, 85, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cableX - 24, 0);
      ctx.lineTo(cableX - 24, H);
      ctx.moveTo(cableX + 24, 0);
      ctx.lineTo(cableX + 24, H);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < liftChairs.length; i++) {
      const c = liftChairs[i];
      const sx = W * 0.5 + (c.x - camera.x);
      const sy = c.y - camera.y;
      if (sx > -80 && sx < W + 80 && sy > -120 && sy < H + 120) {
        SPR.drawChairlift(ctx, sx, sy, c.occupied);
      }
    }
  }

  // Classic SkiFree-style compact alpine HUD
  function drawHud() {
    const distM = getDistMeters();
    const elevM = getElevationMeters(distM);
    const zone = getZoneInfo(distM);
    const speedKmh = Math.round(Math.hypot(player.vx, player.vy) * 0.145);
    const topY = hudTopOffset;

    // Top-left Zone & Altitude Pill
    ctx.save();
    ctx.fillStyle = "rgba(15, 29, 48, 0.84)";
    ctx.strokeStyle = yeti.active ? "#ef4444" : "rgba(103, 232, 249, 0.45)";
    ctx.lineWidth = 2;
    drawRoundRect(14, topY, 248, 66, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = zone.color;
    ctx.font = "bold 12px ui-monospace, Menlo, monospace";
    ctx.textAlign = "left";
    ctx.fillText(zone.name, 26, topY + 20);

    ctx.fillStyle = "#e2f0ff";
    ctx.font = "bold 11px ui-monospace, Menlo, monospace";
    const elevText = distM >= 2000 ? "OUT OF BOUNDS" : `ALTITUDE: ${elevM} m`;
    ctx.fillText(`${elevText}  •  GATES: ${player.gatesCleared}`, 26, topY + 38);

    // Tuck Stamina Bar
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 10px ui-monospace, Menlo, monospace";
    ctx.fillText("TUCK [F]", 26, topY + 56);

    const barX = 86;
    const barY = topY + 47;
    const barW = 162;
    const barH = 10;
    ctx.fillStyle = "#0b1626";
    ctx.fillRect(barX, barY, barW, barH);
    const fillW = (player.stamina / 100) * barW;
    ctx.fillStyle = player.tucking ? "#ff5c6c" : player.stamina > 25 ? "#38bdf8" : "#f59e0b";
    ctx.fillRect(barX, barY, fillW, barH);
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barW, barH);

    // Top-right Classic SkiFree Telemetry Box!
    const boxW = 205;
    const boxX = W - boxW - 14;
    ctx.fillStyle = "rgba(248, 251, 255, 0.92)";
    ctx.strokeStyle = "#1b365d";
    ctx.lineWidth = 2.5;
    drawRoundRect(boxX, topY, boxW, 92, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = "bold 12px ui-monospace, Menlo, monospace";
    const rows = [
      ["DIST:", `${distM} m`, distM >= 1800 ? "#d92638" : "#0f172a"],
      ["SPEED:", `${speedKmh} km/h`, player.tucking ? "#e63946" : "#0284c7"],
      ["STYLE:", `${player.score}`, "#b45309"],
      ["BEST:", `${bestRecord.dist} m`, "#475569"],
    ];
    rows.forEach(([label, val, col], idx) => {
      const ry = topY + 20 + idx * 20;
      ctx.fillStyle = "#475569";
      ctx.textAlign = "left";
      ctx.fillText(label, boxX + 12, ry);
      ctx.fillStyle = col;
      ctx.textAlign = "right";
      ctx.fillText(val, boxX + boxW - 12, ry);
    });

    // Yeti Proximity Radar Pill when Yeti is chasing!
    const compactHud = W < 760;
    if (yeti.active && mode === "playing") {
      const d = Math.round(Math.hypot(player.x - yeti.x, player.y - yeti.y) / PIXELS_PER_METER);
      const pulse = 0.65 + Math.sin(time * 12) * 0.35;
      const pillY = compactHud ? topY + 100 : topY;
      ctx.fillStyle = `rgba(185, 28, 28, ${0.85 * pulse + 0.15})`;
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2;
      drawRoundRect(W * 0.5 - 118, pillY, 236, 32, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 13px ui-monospace, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText(`👹 YETI BEHIND: ${d} m!`, W * 0.5, pillY + 20);
    }

    // Center Milestone / Warning Banner
    if (banner.timer > 0 && mode === "playing") {
      const alpha = Math.min(1, banner.timer * 1.6);
      const bw = Math.min(460, W - 28);
      const bannerY = compactHud ? (yeti.active ? topY + 140 : topY + 102) : topY + 46;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = banner.danger ? "rgba(153, 27, 27, 0.92)" : "rgba(15, 29, 48, 0.88)";
      ctx.strokeStyle = banner.danger ? "#ffd166" : "#67e8f9";
      ctx.lineWidth = 2.5;
      drawRoundRect(W * 0.5 - bw * 0.5, bannerY, bw, 56, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = banner.danger ? "#ffd166" : "#ffffff";
      ctx.font = "bold 15px ui-monospace, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText(banner.text, W * 0.5, bannerY + 22);
      if (banner.sub) {
        ctx.fillStyle = "#e0f2fe";
        ctx.font = "bold 11px ui-monospace, Menlo, monospace";
        ctx.fillText(banner.sub, W * 0.5, bannerY + 42);
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  function drawTitleOverlay() {
    ctx.save();
    ctx.fillStyle = "rgba(11, 22, 38, 0.58)";
    ctx.fillRect(0, 0, W, H);

    // Card
    const cw = Math.min(520, W - 28);
    const ch = 365;
    const cx = (W - cw) * 0.5;
    const cy = Math.max(10, Math.min(H - ch - 10, Math.max(hudTopOffset + 8, (H - ch) * 0.5)));

    ctx.fillStyle = "rgba(16, 33, 56, 0.94)";
    ctx.strokeStyle = "#67e8f9";
    ctx.lineWidth = 3;
    drawRoundRect(cx, cy, cw, ch, 18);
    ctx.fill();
    ctx.stroke();

    // Small Norwegian flag badge
    SPR.drawNorwegianFlag(ctx, W * 0.5 - 16, cy + 20, 32, 21, time);

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd166";
    ctx.font = "bold 28px ui-monospace, Menlo, monospace";
    ctx.fillText("OLIVER'S SKEIKAMPEN SKI", W * 0.5, cy + 74);

    ctx.fillStyle = "#bae6fd";
    ctx.font = "bold 13px ui-monospace, Menlo, monospace";
    ctx.fillText("SUMMIT 1,123 m  •  GAUSDAL, NORWAY", W * 0.5, cy + 98);

    // Preview Oliver & Yeti side by side!
    SPR.drawOliver(ctx, W * 0.5 - 120, cy + 170, { angleIndex: 1, tucking: false, z: 0 }, time);
    SPR.drawRainbowRamp(ctx, W * 0.5, cy + 168, false);
    SPR.drawYeti(ctx, W * 0.5 + 125, cy + 185, { mode: "chase", facing: -1 }, time);

    ctx.fillStyle = "#e2f0ff";
    ctx.font = "13px ui-monospace, Menlo, monospace";
    ctx.fillText("Carve past pines, rocks & huskies • Hit Rainbow Jumps for tricks", W * 0.5, cy + 224);
    ctx.fillText("Hold [F] or [Shift] to Tuck Boost & try to outrun the 2,000m Yeti!", W * 0.5, cy + 246);

    if (bestRecord.dist > 0) {
      ctx.fillStyle = "#ffd166";
      ctx.font = "bold 12px ui-monospace, Menlo, monospace";
      ctx.fillText(`PERSONAL BEST: ${bestRecord.dist} m  •  HIGH STYLE: ${bestRecord.score}`, W * 0.5, cy + 274);
    }

    // Start CTA button
    const pulse = 1 + Math.sin(time * 5) * 0.025;
    ctx.save();
    ctx.translate(W * 0.5, cy + 318);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "#e63946";
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 2.5;
    drawRoundRect(-130, -23, 260, 46, 23);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px ui-monospace, Menlo, monospace";
    ctx.fillText("DROP IN!  [SPACE / TAP]", 0, 5);
    ctx.restore();

    ctx.restore();
  }

  function drawPauseOverlay() {
    ctx.save();
    ctx.fillStyle = "rgba(11, 22, 38, 0.58)";
    ctx.fillRect(0, 0, W, H);

    const cw = Math.min(340, W - 28);
    ctx.fillStyle = "rgba(16, 33, 56, 0.94)";
    ctx.strokeStyle = "#67e8f9";
    ctx.lineWidth = 3;
    drawRoundRect(W * 0.5 - cw * 0.5, H * 0.5 - 78, cw, 156, 16);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd166";
    ctx.font = "bold 26px ui-monospace, Menlo, monospace";
    ctx.fillText("PAUSED", W * 0.5, H * 0.5 - 24);

    ctx.fillStyle = "#e2f0ff";
    ctx.font = "13px ui-monospace, Menlo, monospace";
    ctx.fillText("Catch your breath on Skeikampen!", W * 0.5, H * 0.5 + 8);
    ctx.fillStyle = "#67e8f9";
    ctx.font = "bold 13px ui-monospace, Menlo, monospace";
    ctx.fillText("Press [P] or tap RESUME to continue", W * 0.5, H * 0.5 + 42);
    ctx.restore();
  }

  function drawCaughtOverlay() {
    if (yeti.mode !== "dance") return;

    const distM = getDistMeters();
    ctx.save();
    // Keep top area clear so you can watch the Yeti's happy dance right on the slope,
    // and keep bottom clear of desktop controls pill / mobile touch buttons!
    const cw = Math.min(480, W - 28);
    const ch = 258;
    const cx = (W - cw) * 0.5;
    const isTouchLayout = window.matchMedia("(hover: none) and (pointer: coarse), (max-width: 780px)").matches;
    const bottomPad = Math.round((isTouchLayout ? 80 : 48) / viewScale);
    const cy = Math.max(hudTopOffset + 8, Math.min(H - ch - 12, H - ch - bottomPad));

    ctx.fillStyle = "rgba(15, 29, 48, 0.93)";
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 3;
    drawRoundRect(cx, cy, cw, ch, 16);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#ff5c6c";
    ctx.font = "bold 22px ui-monospace, Menlo, monospace";
    ctx.fillText("THE YETI GOT OLIVER!", W * 0.5, cy + 36);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "12px ui-monospace, Menlo, monospace";
    ctx.fillText("The Skeikampen Yeti is inevitable... (look at him dance!)", W * 0.5, cy + 56);

    // Stats grid
    const stats = [
      ["DISTANCE", `${distM} m${newBestDist ? " ★NEW!" : ""}`, newBestDist ? "#ffd166" : "#ffffff"],
      ["STYLE SCORE", `${player.score}${newBestScore ? " ★NEW!" : ""}`, newBestScore ? "#ffd166" : "#67e8f9"],
      ["SLALOM GATES", `${player.gatesCleared}`, "#4ade80"],
      ["YETIS OUTRUN", `${player.yetisEscaped}`, "#f97316"],
    ];

    const boxGap = 16;
    const statW = (cw - 56 - boxGap) * 0.5;
    stats.forEach(([lbl, val, col], idx) => {
      const colIdx = idx % 2;
      const rowIdx = Math.floor(idx / 2);
      const bx = cx + 28 + colIdx * (statW + boxGap);
      const by = cy + 76 + rowIdx * 52;
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      drawRoundRect(bx, by, statW, 42, 8);
      ctx.fill();

      ctx.textAlign = "left";
      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 10px ui-monospace, Menlo, monospace";
      ctx.fillText(lbl, bx + 12, by + 16);
      ctx.fillStyle = col;
      ctx.font = "bold 15px ui-monospace, Menlo, monospace";
      ctx.fillText(val, bx + 12, by + 34);
    });

    // Play Again button
    ctx.fillStyle = "#22c55e";
    ctx.strokeStyle = "#dcfce7";
    ctx.lineWidth = 2;
    drawRoundRect(W * 0.5 - 125, cy + 194, 250, 44, 22);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#052e16";
    ctx.font = "bold 15px ui-monospace, Menlo, monospace";
    ctx.fillText("SKI AGAIN!  [SPACE / TAP]", W * 0.5, cy + 221);
    ctx.restore();
  }

  function render() {
    ctx.setTransform(dpr * viewScale, 0, 0, dpr * viewScale, 0, 0);
    ctx.save();
    if (shakeTimer > 0) {
      const sx = (Math.random() - 0.5) * shakeAmp * 2;
      const sy = (Math.random() - 0.5) * shakeAmp * 2;
      ctx.translate(sx, sy);
    }

    drawSnowBackground();

    // Ground decals first: ice patches, moguls, ramps, ski tracks
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      const sx = W * 0.5 + (o.x - camera.x);
      const sy = o.y - camera.y;
      if (sx < -140 || sx > W + 140 || sy < -140 || sy > H + 140) continue;

      if (o.type === "ice") SPR.drawIcePatch(ctx, sx, sy, o.rx, o.ry);
      else if (o.type === "mogul") SPR.drawMogul(ctx, sx, sy);
      else if (o.type === "ramp") SPR.drawRainbowRamp(ctx, sx, sy, o.big);
    }

    drawSkiTracks();

    // Depth-sorted drawable sprites (by world Y)
    const drawList = [];

    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (o.type === "ice" || o.type === "mogul" || o.type === "ramp") continue;
      if (o.type === "cocoa" && o.collected) continue;
      const sx = W * 0.5 + (o.x - camera.x);
      const sy = o.y - camera.y;
      if (sx < -160 || sx > W + 160 || sy < -160 || sy > H + 160) continue;
      drawList.push({ y: o.y, kind: "obs", o, sx, sy });
    }

    // Add Oliver (hide Oliver once eaten in dance mode)
    if (!(mode === "caught" && yeti.mode === "dance")) {
      if (!(mode === "caught" && yeti.mode === "chomp")) {
        drawList.push({
          y: player.y + (player.z > 10 ? 2 : 0),
          kind: "oliver",
          sx: W * 0.5 + (player.x - camera.x),
          sy: player.y - camera.y,
        });
      }
    }

    // Add Yeti
    if (yeti.active || mode === "caught") {
      drawList.push({
        y: yeti.y + 4,
        kind: "yeti",
        sx: W * 0.5 + (yeti.x - camera.x),
        sy: yeti.y - camera.y,
      });
    }

    drawList.sort((a, b) => a.y - b.y);

    for (let i = 0; i < drawList.length; i++) {
      const item = drawList[i];
      if (item.kind === "oliver") {
        SPR.drawOliver(ctx, item.sx, item.sy, {
          angleIndex: player.angleIndex,
          z: player.z,
          tucking: player.tucking,
          crashed: player.crashed,
          trick: player.trick,
          trickProgress: player.trickProgress,
          invuln: player.invulnTimer,
        }, time);
      } else if (item.kind === "yeti") {
        SPR.drawYeti(ctx, item.sx, item.sy, {
          mode: yeti.mode,
          facing: yeti.facing,
          chompTimer: yeti.chompTimer,
        }, time);
      } else {
        const o = item.o;
        switch (o.type) {
          case "summit_sign": SPR.drawSummitSign(ctx, item.sx, item.sy, time); break;
          case "sign": SPR.drawWarningSign(ctx, item.sx, item.sy, o.label, o.danger); break;
          case "pine": SPR.drawPineTree(ctx, item.sx, item.sy, o.scale, o.variant); break;
          case "dead_tree": SPR.drawDeadTree(ctx, item.sx, item.sy, o.scale); break;
          case "rock": SPR.drawRock(ctx, item.sx, item.sy, o.large); break;
          case "stump": SPR.drawStump(ctx, item.sx, item.sy); break;
          case "gate": SPR.drawSlalomGate(ctx, item.sx, item.sy, o.halfW, o.isRed, o.passed, time); break;
          case "lift_tower": SPR.drawLiftTower(ctx, item.sx, item.sy); break;
          case "npc_skier": SPR.drawNpcSkier(ctx, item.sx, item.sy, Math.cos(o.phase * 1.9), o.color, time); break;
          case "snowboarder": SPR.drawSnowboarder(ctx, item.sx, item.sy, Math.sign(o.vx), o.color, time); break;
          case "husky": SPR.drawHusky(ctx, item.sx, item.sy, o.dir, time); break;
          case "cocoa": SPR.drawCocoa(ctx, item.sx, item.sy, time); break;
        }
      }
    }

    // Overhead Skeikampen Express chairlifts pass ABOVE skiers!
    drawChairliftCableAndChairs();

    // Snow burst particles
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const sx = W * 0.5 + (p.x - camera.x);
      const sy = p.y - camera.y;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating score / trick popups
    for (let i = 0; i < popups.length; i++) {
      const p = popups[i];
      const sx = W * 0.5 + (p.x - camera.x);
      const sy = p.y - camera.y;
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life * 1.6);
      ctx.font = p.big ? "bold 16px ui-monospace, Menlo, monospace" : "bold 13px ui-monospace, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(11, 22, 38, 0.85)";
      ctx.strokeText(p.text, sx, sy);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, sx, sy);
      ctx.restore();
    }

    // Falling snow overlay
    ctx.fillStyle = yeti.active ? "rgba(255, 255, 255, 0.9)" : "rgba(255, 255, 255, 0.72)";
    for (let i = 0; i < snowflakes.length; i++) {
      const f = snowflakes[i];
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Speed vignette when tucking!
    if (mode === "playing" && player.tucking) {
      const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.35, W * 0.5, H * 0.5, W * 0.65);
      vig.addColorStop(0, "rgba(103, 232, 249, 0)");
      vig.addColorStop(1, "rgba(14, 165, 233, 0.2)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();

    // HUD & Overlays (not affected by screen shake)
    if (mode !== "title") {
      drawHud();
    }
    if (mode === "title") {
      drawTitleOverlay();
    } else if (mode === "paused") {
      drawPauseOverlay();
    } else if (mode === "caught") {
      drawCaughtOverlay();
    }
  }

  // =========================================================
  // CONTROLS (Keyboard, Pointer Drag, Mobile Touch Buttons)
  // =========================================================
  function togglePause() {
    if (mode === "playing") {
      mode = "paused";
      pauseBtn.textContent = "RESUME";
      SFX.stopMusic();
    } else if (mode === "paused") {
      mode = "playing";
      pauseBtn.textContent = "PAUSE";
      SFX.startMusic(yeti.active ? "yeti" : "slope");
    }
  }

  window.addEventListener("keydown", (e) => {
    const code = e.code;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(code)) {
      e.preventDefault();
    }

    if (code === "KeyM") {
      const muted = SFX.toggleMute();
      muteBtn.textContent = muted ? "SFX: OFF" : "SFX: ON";
      return;
    }
    if (code === "KeyP" || code === "Escape") {
      togglePause();
      return;
    }
    if (code === "KeyR") {
      resetRun(true);
      return;
    }

    if (code === "Space" || code === "Enter") {
      if (!keys.jumpHeld) {
        keys.jumpHeld = true;
        handleJumpOrTrick();
      }
      return;
    }

    if (mode === "title" && ["ArrowDown", "KeyS", "ArrowLeft", "ArrowRight"].includes(code)) {
      resetRun(true);
    }

    if (code === "ArrowLeft" || code === "KeyA") {
      if (!keys.left) lastSteerDir = -1;
      keys.left = true;
      pointerSteerActive = false;
      activePointerId = null;
    }
    if (code === "ArrowRight" || code === "KeyD") {
      if (!keys.right) lastSteerDir = 1;
      keys.right = true;
      pointerSteerActive = false;
      activePointerId = null;
    }
    if (code === "ArrowDown" || code === "KeyS") {
      keys.down = true;
    }
    if (code === "ArrowUp" || code === "KeyW") {
      keys.up = true;
    }
    if (code === "KeyF" || code === "ShiftLeft" || code === "ShiftRight") {
      keys.boost = true;
    }
  });

  window.addEventListener("keyup", (e) => {
    const code = e.code;
    if (code === "ArrowLeft" || code === "KeyA") {
      keys.left = false;
      if (keys.right) lastSteerDir = 1;
    }
    if (code === "ArrowRight" || code === "KeyD") {
      keys.right = false;
      if (keys.left) lastSteerDir = -1;
    }
    if (code === "ArrowDown" || code === "KeyS") keys.down = false;
    if (code === "ArrowUp" || code === "KeyW") keys.up = false;
    if (code === "KeyF" || code === "ShiftLeft" || code === "ShiftRight") keys.boost = false;
    if (code === "Space" || code === "Enter") keys.jumpHeld = false;
  });

  window.addEventListener("blur", () => {
    keys.left = false;
    keys.right = false;
    keys.up = false;
    keys.down = false;
    keys.boost = false;
    keys.jumpHeld = false;
    lastSteerDir = 0;
    pointerSteerActive = false;
    activePointerId = null;
  });

  // Canvas pointer click/drag steering (smooth proportional drag + multi-touch safe)
  function toCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H,
    };
  }

  canvas.addEventListener("pointerdown", (e) => {
    SFX.init();
    if (mode === "title") {
      resetRun(true);
      return;
    }
    if (mode === "paused") {
      togglePause();
      return;
    }
    if (mode === "caught" && yeti.mode === "dance") {
      resetRun(true);
      return;
    }
    if (mode === "playing") {
      const pt = toCanvasCoords(e.clientX, e.clientY);
      pointerCanvasX = pt.x;
      pointerCanvasY = pt.y;
      pointerSteerActive = true;
      activePointerId = e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!pointerSteerActive || mode !== "playing") return;
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    const pt = toCanvasCoords(e.clientX, e.clientY);
    pointerCanvasX = pt.x;
    pointerCanvasY = pt.y;
  });

  const endCanvasPointer = (e) => {
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    pointerSteerActive = false;
    activePointerId = null;
  };
  canvas.addEventListener("pointerup", endCanvasPointer);
  canvas.addEventListener("pointercancel", endCanvasPointer);
  canvas.addEventListener("lostpointercapture", endCanvasPointer);

  // Header buttons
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
      const getFullscreenEl = () => document.fullscreenElement || document.webkitFullscreenElement;
      const syncFullscreenBtn = () => {
        const active = Boolean(getFullscreenEl());
        fullscreenBtn.textContent = active ? "EXIT" : "FULL";
        fullscreenBtn.setAttribute("aria-label", active ? "Exit Fullscreen" : "Enter Fullscreen");
      };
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
      syncFullscreenBtn();
    }
  }

  muteBtn.addEventListener("click", () => {
    const muted = SFX.toggleMute();
    muteBtn.textContent = muted ? "SFX: OFF" : "SFX: ON";
    muteBtn.blur();
  });

  pauseBtn.addEventListener("click", () => {
    togglePause();
    pauseBtn.blur();
  });

  // Mobile Touch Buttons (pointer-captured & multi-touch safe)
  if (touchControls) {
    const btns = touchControls.querySelectorAll(".touch-btn");
    btns.forEach((btn) => {
      const k = btn.dataset.key;
      let btnPointerId = null;
      const onDown = (e) => {
        e.preventDefault();
        e.stopPropagation();
        SFX.init();
        btnPointerId = e.pointerId;
        try { btn.setPointerCapture(e.pointerId); } catch (_) {}
        btn.classList.add("pressed");
        if (k === "jump") {
          handleJumpOrTrick();
        } else {
          if (k === "left" || k === "right") {
            lastSteerDir = k === "left" ? -1 : 1;
            pointerSteerActive = false;
            activePointerId = null;
          }
          keys[k] = true;
        }
      };
      const onUp = (e) => {
        if (btnPointerId !== null && e.pointerId !== btnPointerId) return;
        e.preventDefault();
        btnPointerId = null;
        btn.classList.remove("pressed");
        if (k !== "jump") {
          keys[k] = false;
          if (k === "left" && keys.right) lastSteerDir = 1;
          if (k === "right" && keys.left) lastSteerDir = -1;
        }
      };
      btn.addEventListener("pointerdown", onDown);
      btn.addEventListener("pointerup", onUp);
      btn.addEventListener("pointercancel", onUp);
      btn.addEventListener("lostpointercapture", onUp);
    });
  }

  // Responsive full-screen viewport listeners
  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("orientationchange", resizeCanvas);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", resizeCanvas);
  }

  // Boot & Main Loop
  resizeCanvas();
  resetRun(false);
  mode = "title";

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
