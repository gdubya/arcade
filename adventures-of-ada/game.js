// The Adventures of Ada — Side-Scrolling Pixel Art Engine
(function () {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const topBarEl = document.querySelector(".top-bar");
  const fullscreenBtn = document.getElementById("fullscreen-btn");
  ctx.imageSmoothingEnabled = false;

  const BASE_H = 270;
  let W = 480;
  let H = 270;
  let worldOffsetY = 0;
  let hudTopOffset = 22;

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(1, rect.width || window.innerWidth || 480);
    const cssH = Math.max(1, rect.height || window.innerHeight || 270);
    const aspect = cssW / cssH;

    // Keep exact square pixels across ultrawide, 16:9, 16:10, 4:3, and portrait phones
    if (aspect >= 320 / BASE_H) {
      H = BASE_H;
      W = Math.max(320, Math.min(800, Math.round(BASE_H * aspect)));
    } else {
      W = 320;
      H = Math.max(BASE_H, Math.round(W / aspect));
    }

    canvas.width = W;
    canvas.height = H;
    ctx.imageSmoothingEnabled = false;

    const isTouchLayout = window.matchMedia("(hover: none) and (pointer: coarse), (max-width: 760px)").matches;
    if (H > BASE_H) {
      const bottomReserved = isTouchLayout ? Math.round(78 * (H / cssH)) : 0;
      worldOffsetY = Math.max(0, Math.round((H - bottomReserved - BASE_H) * 0.62));
    } else {
      worldOffsetY = 0;
    }

    if (topBarEl) {
      const barRect = topBarEl.getBoundingClientRect();
      hudTopOffset = Math.max(16, Math.round((barRect.bottom - rect.top + 6) * (H / cssH)));
    } else {
      hudTopOffset = 22;
    }
  }

  const S = window.ADA_SPRITES;
  const SFX = window.ADA_SFX;
  const LEVELS = window.ADA_LEVELS;

  const RAINBOW = ["#ff5c8a", "#ff9f1c", "#ffe066", "#4ade80", "#4deeea", "#a855f7"];
  const TOOT_WORDS = ["POOT!", "PARP!", "TOOT!", "PRRRP!", "ZESTY!", "SPARKLE!", "WHOOSH!"];
  const BONK_WORDS = ["BONK!", "BOOP!", "SPLAT!", "OH NOES!", "BYE!", "WAFFLE!"];

  // Input state
  const keys = {
    left: false,
    right: false,
    jump: false,
    dash: false,
  };
  let jumpBuffer = 0;
  let dashBuffer = 0;

  // Game state
  let mode = "title"; // title | story | playing | paused | levelClear | victory | gameover
  let levelIdx = 0;
  let level = null;
  let time = 0;
  let runTime = 0;
  let hitstop = 0;
  let shake = 0;
  let camX = 0;

  // Player stats
  let score = 0;
  let totalPickles = 0;
  let totalDucks = 0;
  let totalToots = 0;
  let maxHp = 4;
  let hp = 4;
  let checkpointPos = null;
  let checkpointHit = false;
  let arenaLocked = false;

  // Entities
  let player = null;
  let unicorn = null;
  let platforms = [];
  let bouncers = [];
  let enemies = [];
  let collectibles = [];
  let projectiles = [];
  let particles = [];
  let popups = [];
  let boss = null;
  let waffleGoal = null;
  let ambientStars = [];

  // Pre-generate normalized starfield for full-screen parallax sky
  for (let i = 0; i < 64; i++) {
    ambientStars.push({
      nx: Math.random(),
      ny: Math.random(),
      size: Math.random() < 0.3 ? 2 : 1,
      twinkle: Math.random() * Math.PI * 2,
    });
  }

  function resetPlayerAt(pos) {
    player = {
      x: pos.x,
      y: pos.y,
      w: 12,
      h: 20,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      coyote: 0,
      jumpsLeft: 2,
      dashTimer: 0,
      dashCd: 0,
      toots: 3,
      maxToots: 3,
      tootRegen: 0,
      invuln: 0,
      anim: 0,
      squashX: 1,
      squashY: 1,
    };
    unicorn = {
      x: pos.x - 24,
      y: pos.y + 2,
      facing: 1,
      anim: 0,
      puffTimer: 0,
    };
  }

  function loadLevel(idx, showStory = true) {
    levelIdx = idx;
    level = LEVELS[idx];
    platforms = level.platforms.map((p) => ({ ...p }));
    bouncers = level.bouncers.map((b) => ({ ...b, bounceAnim: 0 }));
    enemies = level.enemies.map((e) => ({
      ...e,
      alive: true,
      dir: 1,
      baseY: e.y,
      anim: Math.random() * 10,
      w: 14,
      h: e.type === "penguin" ? 16 : 13,
    }));
    collectibles = level.collectibles.map((c) => ({
      ...c,
      taken: false,
      phase: Math.random() * Math.PI * 2,
    }));
    projectiles = [];
    particles = [];
    popups = [];
    boss = level.boss
      ? {
          ...level.boss,
          w: 24,
          h: 24,
          vx: -46,
          vy: 0,
          grounded: true,
          invuln: 0,
          shootTimer: 1.6,
          jumpTimer: 2.3,
          alive: true,
          facing: -1,
          squashX: 1,
          squashY: 1,
          tauntTimer: 0,
        }
      : null;
    waffleGoal = null;
    checkpointHit = false;
    checkpointPos = { ...level.spawn };
    arenaLocked = false;
    hp = Math.max(hp, maxHp);
    resetPlayerAt(level.spawn);
    camX = 0;

    SFX.musicMode = level.music;
    if (!SFX.muted && (mode === "playing" || mode === "story")) {
      SFX.startMusic(level.music);
    }
    if (showStory) {
      mode = "story";
    } else {
      mode = "playing";
    }
  }

  function startNewGame() {
    SFX.init();
    score = 0;
    totalPickles = 0;
    totalDucks = 0;
    totalToots = 0;
    runTime = 0;
    hp = maxHp;
    loadLevel(0, true);
    if (!SFX.muted) SFX.startMusic(level.music);
  }

  // Particle & popup helpers
  function addPopup(x, y, text, color = "#ffe066", life = 0.8) {
    popups.push({ x, y, text, color, life, maxLife: life, vy: -34 });
  }

  function burst(x, y, colors, count = 10, speed = 85, gravity = 160, size = 3) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.3 + Math.random() * 0.7) * speed;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 25,
        color: colors[i % colors.length],
        size: Math.max(1, size + (Math.random() < 0.35 ? 1 : 0)),
        life: 0.35 + Math.random() * 0.38,
        maxLife: 0.73,
        gravity,
      });
    }
  }

  function spawnRainbowFart(x, y, dir, count = 14) {
    for (let i = 0; i < count; i++) {
      const band = i % RAINBOW.length;
      particles.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (band - 2.5) * 2.2 + (Math.random() - 0.5) * 3,
        vx: -dir * (45 + Math.random() * 110),
        vy: (band - 2.5) * 9 + (Math.random() - 0.5) * 28,
        color: RAINBOW[band],
        size: 3 + Math.floor(Math.random() * 3),
        life: 0.42 + Math.random() * 0.36,
        maxLife: 0.78,
        gravity: -8,
      });
    }
  }

  function rectHit(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function damagePlayer(sourceX) {
    if (player.invuln > 0 || player.dashTimer > 0) return;
    hp--;
    player.invuln = 1.35;
    shake = 6;
    hitstop = 0.06;
    SFX.hurt();
    const pushDir = player.x + player.w / 2 >= sourceX ? 1 : -1;
    player.vx = pushDir * 155;
    player.vy = -175;
    burst(player.x + 6, player.y + 10, ["#ff5c8a", "#ffd166", "#fff"], 12, 95, 220, 3);
    addPopup(player.x + 6, player.y - 6, "OUCH!", "#ff5c8a", 0.75);
    if (hp <= 0) {
      mode = "gameover";
      SFX.stopMusic();
    }
  }

  function respawnAtCheckpoint() {
    hp--;
    if (hp <= 0) {
      mode = "gameover";
      SFX.stopMusic();
      return;
    }
    SFX.hurt();
    shake = 5;
    resetPlayerAt(checkpointPos);
    player.invuln = 1.2;
    addPopup(player.x + 6, player.y - 8, "WHOOPSIE!", "#4deeea", 0.9);
  }

  function triggerRainbowDash() {
    if (player.dashCd > 0 || player.toots < 1) return;
    player.toots = Math.max(0, player.toots - 1);
    player.dashTimer = 0.28;
    player.dashCd = 0.34;
    player.vx = player.facing * 265;
    player.vy = -52;
    player.squashX = 1.38;
    player.squashY = 0.72;
    totalToots++;
    shake = 4.2;
    SFX.unicornFart();

    // Unicorn pops right behind Ada to deliver the toot!
    unicorn.x = player.x - player.facing * 18;
    unicorn.y = player.y + 4;
    unicorn.facing = player.facing;
    spawnRainbowFart(unicorn.x + (player.facing > 0 ? 0 : 14), unicorn.y + 8, player.facing, 20);
    const word = TOOT_WORDS[Math.floor(Math.random() * TOOT_WORDS.length)];
    addPopup(unicorn.x + 4, unicorn.y - 6, word, RAINBOW[Math.floor(Math.random() * RAINBOW.length)], 0.85);
  }

  function update(dt) {
    time += dt;

    if (mode === "title") {
      // Gentle live animation on title screen
      if (Math.random() < 0.22) {
        particles.push({
          x: W * 0.5 - 44 + Math.random() * 8,
          y: worldOffsetY + 162 + (Math.random() - 0.5) * 10,
          vx: -50 - Math.random() * 45,
          vy: (Math.random() - 0.5) * 20,
          color: RAINBOW[Math.floor(Math.random() * RAINBOW.length)],
          size: 3 + Math.floor(Math.random() * 2),
          life: 0.55 + Math.random() * 0.35,
          maxLife: 0.9,
          gravity: -10,
        });
      }
      updateParticles(dt);
      return;
    }

    if (mode !== "playing") {
      updateParticles(dt);
      return;
    }

    runTime += dt;

    if (hitstop > 0) {
      hitstop -= dt;
      return;
    }

    if (shake > 0) shake = Math.max(0, shake - dt * 22);

    // Toot meter slow auto-recharge
    if (player.toots < player.maxToots) {
      player.tootRegen += dt;
      if (player.tootRegen >= 2.2) {
        player.tootRegen = 0;
        player.toots++;
      }
    }

    if (player.invuln > 0) player.invuln -= dt;
    if (player.dashCd > 0) player.dashCd -= dt;
    if (jumpBuffer > 0) jumpBuffer -= dt;
    if (dashBuffer > 0) dashBuffer -= dt;

    // Squash & stretch recovery
    player.squashX += (1 - player.squashX) * Math.min(1, dt * 14);
    player.squashY += (1 - player.squashY) * Math.min(1, dt * 14);

    // Horizontal movement (with slightly slick feel on Disco Glaciers!)
    const isIce = level.theme === "disco" && player.grounded;
    const accel = isIce ? 420 : 1200;
    const friction = isIce ? 200 : 1050;
    const maxSpeed = 136;

    if (player.dashTimer > 0) {
      player.dashTimer -= dt;
      player.vx = player.facing * 265;
      player.vy = Math.min(player.vy, 10);
      spawnRainbowFart(player.x + (player.facing > 0 ? -4 : player.w + 4), player.y + 10, player.facing, 3);
    } else {
      let move = 0;
      if (keys.left) move -= 1;
      if (keys.right) move += 1;
      if (move !== 0) {
        player.facing = move;
        player.vx += move * accel * dt;
        player.vx = Math.max(-maxSpeed, Math.min(maxSpeed, player.vx));
        player.anim += dt * 10;
      } else {
        if (Math.abs(player.vx) <= friction * dt) player.vx = 0;
        else player.vx -= Math.sign(player.vx) * friction * dt;
      }
    }

    // Coyote time
    if (player.grounded) {
      player.coyote = 0.11;
      player.jumpsLeft = 2;
    } else if (player.coyote > 0) {
      player.coyote -= dt;
    }

    // Dash input
    if (dashBuffer > 0) {
      if (player.toots >= 1 && player.dashCd <= 0) {
        dashBuffer = 0;
        triggerRainbowDash();
      }
    }

    // Jump & double-toot jump
    if (jumpBuffer > 0) {
      if (player.coyote > 0) {
        player.vy = -258;
        player.grounded = false;
        player.coyote = 0;
        player.jumpsLeft = 1;
        jumpBuffer = 0;
        player.squashX = 0.78;
        player.squashY = 1.28;
        SFX.jump(false);
        burst(player.x + 6, player.y + 20, ["#fff", "#fde047"], 5, 45, 90, 2);
      } else if (player.jumpsLeft > 0) {
        player.vy = -238;
        player.jumpsLeft--;
        jumpBuffer = 0;
        player.squashX = 0.72;
        player.squashY = 1.32;
        SFX.jump(true);
        // Cute mini unicorn puff!
        spawnRainbowFart(player.x + 6, player.y + 20, player.facing, 10);
        addPopup(player.x + 6, player.y + 18, "poof!", "#ff85c8", 0.5);
      }
    }

    // Variable jump height
    if (!keys.jump && player.vy < -105 && player.dashTimer <= 0) {
      player.vy += 420 * dt;
    }

    // Gravity
    if (player.dashTimer <= 0) {
      player.vy += 680 * dt;
      if (player.vy > 340) player.vy = 340;
    }

    // Move & collide horizontally
    player.x += player.vx * dt;
    const minWorldX = arenaLocked ? level.bossArenaX - 10 : 0;
    const maxWorldX = level.width - player.w;
    if (player.x < minWorldX) {
      player.x = minWorldX;
      player.vx = 0;
    }
    if (player.x > maxWorldX) {
      player.x = maxWorldX;
      player.vx = 0;
    }

    for (const p of platforms) {
      if (p.kind === "cloud") continue; // one-way cloud platforms
      if (rectHit(player, p)) {
        if (player.vx > 0) {
          player.x = p.x - player.w;
          player.vx = 0;
        } else if (player.vx < 0) {
          player.x = p.x + p.w;
          player.vx = 0;
        }
      }
    }

    // Move & collide vertically
    const prevBottom = player.y + player.h;
    const wasGrounded = player.grounded;
    player.y += player.vy * dt;
    player.grounded = false;

    for (const p of platforms) {
      if (player.x + player.w > p.x && player.x < p.x + p.w) {
        if (player.vy >= 0 && prevBottom <= p.y + 8 && player.y + player.h >= p.y) {
          player.y = p.y - player.h;
          player.vy = 0;
          player.grounded = true;
        } else if (p.kind !== "cloud" && player.vy < 0 && player.y <= p.y + p.h && prevBottom >= p.y + p.h) {
          player.y = p.y + p.h;
          player.vy = 0;
        }
      }
    }

    if (player.grounded && !wasGrounded) {
      player.squashX = 1.24;
      player.squashY = 0.78;
    }

    // Bouncers (toadstools / butter pads)
    for (const b of bouncers) {
      if (b.bounceAnim > 0) b.bounceAnim -= dt * 5;
      if (player.vy >= 0 && rectHit(player, b)) {
        player.y = b.y - player.h;
        player.vy = b.power;
        player.jumpsLeft = 2;
        player.squashX = 0.68;
        player.squashY = 1.38;
        b.bounceAnim = 1;
        SFX.bounce();
        burst(b.x + b.w / 2, b.y, ["#ffe066", "#ff6ec7", "#4deeea"], 9, 80, 120, 3);
        addPopup(b.x + b.w / 2, b.y - 8, "BOING!", "#4deeea", 0.65);
      }
    }

    // Fall into pit
    if (player.y > level.height + 36) {
      respawnAtCheckpoint();
    }

    // Checkpoint flamingo
    if (level.checkpoint && !checkpointHit) {
      if (Math.abs(player.x - level.checkpoint.x) < 20 && Math.abs(player.y - level.checkpoint.y) < 42) {
        checkpointHit = true;
        checkpointPos = { x: level.checkpoint.x, y: level.checkpoint.y };
        SFX.checkpoint();
        burst(level.checkpoint.x, level.checkpoint.y, RAINBOW, 16, 110, 120, 3);
        addPopup(level.checkpoint.x, level.checkpoint.y - 16, "CHECKPOINT!", "#ff85c8", 1.1);
      }
    }

    // Lock boss arena once Ada enters
    if (boss && boss.alive && !arenaLocked && player.x >= level.bossArenaX + 20) {
      arenaLocked = true;
      addPopup(boss.x + 12, boss.y - 16, "AHA! PEASANT!", "#ffd166", 1.3);
    }

    // Unicorn companion gently floats behind Ada
    const targetUX = player.x - player.facing * 20;
    const targetUY = player.y + 3 + Math.sin(time * 5.2) * 4;
    unicorn.x += (targetUX - unicorn.x) * Math.min(1, dt * 6);
    unicorn.y += (targetUY - unicorn.y) * Math.min(1, dt * 6);
    unicorn.facing = player.facing;
    unicorn.anim += dt * 7;

    // Collectibles
    for (const c of collectibles) {
      if (c.taken) continue;
      const box = { x: c.x, y: c.y + Math.sin(time * 4 + c.phase) * 3, w: 12, h: 12 };
      if (rectHit(player, box)) {
        c.taken = true;
        if (c.type === "pickle") {
          totalPickles++;
          score += 50;
          player.tootRegen += 1.05;
          if (player.tootRegen >= 2.2 && player.toots < player.maxToots) {
            player.tootRegen = 0;
            player.toots++;
          }
          SFX.pickle();
          burst(c.x + 6, c.y + 6, ["#4ade80", "#fef08a", "#ffffff"], 7, 70, 90, 2);
        } else if (c.type === "bean") {
          score += 150;
          player.toots = player.maxToots;
          player.tootRegen = 0;
          SFX.bean();
          burst(c.x + 6, c.y + 6, RAINBOW, 16, 110, 80, 3);
          addPopup(c.x + 6, c.y - 6, "FULL TOOTS!", "#e879f9", 0.95);
        } else if (c.type === "duck") {
          totalDucks++;
          score += 500;
          SFX.duck();
          burst(c.x + 7, c.y + 7, ["#fde047", "#fb923c", "#ffffff"], 18, 120, 120, 3);
          addPopup(c.x + 7, c.y - 10, "QUACK! +500", "#fde047", 1.2);
        } else if (c.type === "cupcake") {
          score += 200;
          hp = Math.min(maxHp, hp + 1);
          SFX.heart();
          burst(c.x + 6, c.y + 6, ["#ff85c8", "#ef4444", "#ffffff"], 12, 90, 100, 3);
          addPopup(c.x + 6, c.y - 8, "+1 HEART!", "#ff85c8", 1.0);
        }
      }
    }

    // Enemies
    for (const e of enemies) {
      if (!e.alive) continue;
      e.anim += dt * 7;
      if (e.type === "bee" || e.type === "ghost") {
        e.x += e.dir * e.speed * dt;
        e.y = e.baseY + Math.sin(time * 3.4 + e.phase) * 14;
      } else {
        e.x += e.dir * e.speed * dt;
      }
      if (e.x < e.minX) {
        e.x = e.minX;
        e.dir = 1;
      } else if (e.x > e.maxX) {
        e.x = e.maxX;
        e.dir = -1;
      }

      if (rectHit(player, e)) {
        const stomp = player.vy > 0 && player.y + player.h - player.vy * dt <= e.y + 8;
        if (player.dashTimer > 0 || stomp) {
          e.alive = false;
          score += 120;
          hitstop = 0.04;
          shake = 3.5;
          SFX.bonk();
          if (stomp && player.dashTimer <= 0) {
            player.vy = -215;
            player.jumpsLeft = 2;
          }
          burst(e.x + 7, e.y + 7, RAINBOW, 12, 110, 140, 3);
          const word = BONK_WORDS[Math.floor(Math.random() * BONK_WORDS.length)];
          addPopup(e.x + 7, e.y - 6, word, "#ffe066", 0.75);
        } else {
          damagePlayer(e.x + e.w / 2);
        }
      }
    }

    // Boss: Grand Duke Broccoli IV
    if (boss && boss.alive && arenaLocked) {
      if (boss.invuln > 0) boss.invuln -= dt;
      boss.squashX += (1 - boss.squashX) * Math.min(1, dt * 10);
      boss.squashY += (1 - boss.squashY) * Math.min(1, dt * 10);

      boss.x += boss.vx * dt;
      if (boss.x < boss.minX) {
        boss.x = boss.minX;
        boss.vx = Math.abs(boss.vx);
        boss.facing = 1;
      } else if (boss.x > boss.maxX) {
        boss.x = boss.maxX;
        boss.vx = -Math.abs(boss.vx);
        boss.facing = -1;
      }

      boss.jumpTimer -= dt;
      if (boss.jumpTimer <= 0 && boss.grounded) {
        boss.vy = -220;
        boss.grounded = false;
        boss.jumpTimer = 2.0 + Math.random() * 1.1;
        boss.squashX = 0.8;
        boss.squashY = 1.24;
      }

      boss.vy += 580 * dt;
      boss.y += boss.vy * dt;
      if (boss.y >= 190) {
        boss.y = 190;
        boss.vy = 0;
        boss.grounded = true;
      }

      // Throw Sentient Croutons!
      boss.shootTimer -= dt;
      if (boss.shootTimer <= 0) {
        boss.shootTimer = 1.6 + Math.random() * 0.8;
        const dir = player.x < boss.x ? -1 : 1;
        projectiles.push({
          x: boss.x + (dir < 0 ? -4 : boss.w),
          y: boss.y + 10,
          w: 9,
          h: 9,
          vx: dir * 135,
          vy: -40 - Math.random() * 40,
          life: 3.5,
        });
        addPopup(boss.x + 12, boss.y - 10, "CROUTON!", "#fcd34d", 0.65);
      }

      // Player hits boss
      if (rectHit(player, boss)) {
        const stomp = player.vy > 0 && player.y + player.h - player.vy * dt <= boss.y + 12;
        if ((stomp || player.dashTimer > 0) && boss.invuln <= 0) {
          boss.hp--;
          boss.invuln = 0.85;
          boss.squashX = 1.45;
          boss.squashY = 0.62;
          player.vy = -245;
          if (player.dashTimer > 0) {
            player.vx = -player.facing * 140;
            player.dashTimer = 0;
          }
          hitstop = 0.07;
          shake = 6.5;
          SFX.bossHit();
          burst(boss.x + 12, boss.y + 12, ["#4ade80", "#ffd166", "#ff6ec7"], 18, 140, 150, 3);
          addPopup(boss.x + 12, boss.y - 14, boss.hp > 0 ? "MY FLORETS!" : "DEFEATED!", "#4ade80", 0.95);
          score += 250;

          if (boss.hp <= 0) {
            boss.alive = false;
            projectiles = [];
            arenaLocked = false;
            score += 1000;
            burst(boss.x + 12, boss.y + 12, RAINBOW, 36, 170, 90, 4);
            SFX.victory();
            waffleGoal = { x: 1465, y: 162, w: 20, h: 20 };
            addPopup(1475, 134, "THE GOLDEN WAFFLE!", "#fde047", 1.8);
          }
        } else if (boss.invuln <= 0 && !stomp) {
          damagePlayer(boss.x + boss.w / 2);
        }
      }
    }

    // Sentient Crouton projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      pr.x += pr.vx * dt;
      pr.vy += 120 * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;
      if (pr.y > 205) {
        pr.y = 205;
        pr.vy = -Math.abs(pr.vy) * 0.65;
      }
      if (rectHit(player, pr)) {
        if (player.dashTimer > 0) {
          burst(pr.x, pr.y, ["#fcd34d", "#fff"], 8, 80, 120, 2);
          projectiles.splice(i, 1);
          continue;
        }
        damagePlayer(pr.x + 4);
        projectiles.splice(i, 1);
        continue;
      }
      if (pr.life <= 0) projectiles.splice(i, 1);
    }

    // Check Level Portal
    if (level.portal) {
      const pBox = { x: level.portal.x - 10, y: level.portal.y - 4, w: 30, h: 48 };
      if (rectHit(player, pBox)) {
        SFX.portal();
        score += 300;
        burst(level.portal.x + 6, level.portal.y + 18, RAINBOW, 28, 150, 90, 3);
        mode = "levelClear";
      }
    }

    // Check Golden Waffle of Gravity (final win!)
    if (waffleGoal) {
      const gBox = { x: waffleGoal.x, y: waffleGoal.y + Math.sin(time * 4) * 5, w: 20, h: 20 };
      if (rectHit(player, gBox)) {
        SFX.victory();
        score += 1500;
        burst(waffleGoal.x + 10, waffleGoal.y + 10, RAINBOW, 42, 180, 80, 4);
        mode = "victory";
      }
    }

    // Camera follows Ada smoothly
    const maxCamX = Math.max(0, level.width - W);
    const arenaCamMin = level.bossArenaX ? Math.max(0, Math.min(maxCamX, level.bossArenaX - 24)) : 0;
    const targetCamX = arenaLocked
      ? Math.max(arenaCamMin, Math.min(maxCamX, W < 520 ? player.x - W * 0.4 : arenaCamMin))
      : Math.max(0, Math.min(maxCamX, player.x - W * 0.36));
    camX += (targetCamX - camX) * Math.min(1, dt * 7);

    updateParticles(dt);
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const pp = popups[i];
      pp.y += pp.vy * dt;
      pp.vy *= 0.94;
      pp.life -= dt;
      if (pp.life <= 0) popups.splice(i, 1);
    }
  }

  // =========================================================================
  // RENDERING
  // =========================================================================
  function drawBackground(theme) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    if (theme === "disco") {
      grad.addColorStop(0, "#120c2c");
      grad.addColorStop(0.55, "#2b1d5a");
      grad.addColorStop(1, "#1e4b6e");
    } else if (theme === "waffle") {
      grad.addColorStop(0, "#3b173c");
      grad.addColorStop(0.52, "#9c3b5b");
      grad.addColorStop(1, "#f29e4c");
    } else {
      grad.addColorStop(0, "#3a2564");
      grad.addColorStop(0.5, "#f08cae");
      grad.addColorStop(1, "#95f2d9");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Twinkling stars
    if (theme === "disco" || theme === "waffle") {
      const starSpanY = worldOffsetY + 145;
      for (const st of ambientStars) {
        const a = 0.45 + 0.55 * Math.sin(time * 3 + st.twinkle);
        ctx.fillStyle = `rgba(255,250,220,${a.toFixed(2)})`;
        ctx.fillRect(((st.nx * W - camX * 0.08) % W + W) % W, Math.round(st.ny * starSpanY), st.size, st.size);
      }
    }

    // Disco-ball moon on level 2 or sun on meadow/waffle
    const celestialX = Math.round(W * 0.8);
    if (theme === "disco") {
      const moonY = Math.round(worldOffsetY * 0.65 + 52);
      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath();
      ctx.arc(celestialX, moonY, 22, 0, Math.PI * 2);
      ctx.fill();
      for (let sy = -18; sy <= 18; sy += 6) {
        for (let sx = -18; sx <= 18; sx += 6) {
          if (sx * sx + sy * sy < 360) {
            ctx.fillStyle = (Math.floor(time * 5 + sx + sy) % 3 === 0) ? "#ff6ec7" : "#4deeea";
            ctx.fillRect(celestialX + sx - 2, moonY + sy - 2, 4, 4);
          }
        }
      }
      // Subtle rainbow light beams
      ctx.save();
      ctx.globalAlpha = 0.1;
      for (let b = 0; b < 3; b++) {
        ctx.fillStyle = RAINBOW[(b * 2) % 6];
        ctx.beginPath();
        ctx.moveTo(celestialX, moonY);
        const ang = Math.sin(time * 0.9 + b * 2) * 0.6 + 1.4;
        ctx.lineTo(celestialX + Math.cos(ang - 0.14) * (H + 80), moonY + Math.sin(ang - 0.14) * (H + 80));
        ctx.lineTo(celestialX + Math.cos(ang + 0.14) * (H + 80), moonY + Math.sin(ang + 0.14) * (H + 80));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else {
      const sunY = Math.round(worldOffsetY * 0.65 + (theme === "waffle" ? 76 : 64));
      ctx.fillStyle = theme === "waffle" ? "#ffe066" : "#fff3b0";
      ctx.beginPath();
      ctx.arc(celestialX, sunY, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    // Parallax fluffy clouds
    const cloudCol = theme === "disco" ? "rgba(196,181,253,0.22)" : "rgba(255,255,255,0.62)";
    ctx.fillStyle = cloudCol;
    const cloudSpan = W + 100;
    const cloudCount = Math.max(6, Math.ceil(cloudSpan / 100));
    for (let i = 0; i < cloudCount; i++) {
      const cx = (((i * 110 - camX * 0.15 + time * 5) % cloudSpan) + cloudSpan) % cloudSpan - 50;
      const cy = Math.round(worldOffsetY * 0.72) + 34 + (i % 3) * 26;
      ctx.fillRect(Math.round(cx), cy, 42, 10);
      ctx.fillRect(Math.round(cx) + 8, cy - 6, 26, 8);
    }

    // Distant candy mountains
    ctx.fillStyle =
      theme === "disco" ? "#261d4a" : theme === "waffle" ? "#6c2c4e" : "#8b6fa8";
    const mtnCount = Math.ceil(W / 120) + 2;
    const mtnBaseY = Math.max(H, worldOffsetY + 230);
    for (let i = -1; i < mtnCount; i++) {
      const mx = Math.round(i * 120 - ((camX * 0.22) % 120));
      ctx.beginPath();
      ctx.moveTo(mx, mtnBaseY);
      ctx.lineTo(mx + 60, worldOffsetY + 128 + (i % 2) * 18);
      ctx.lineTo(mx + 120, mtnBaseY);
      ctx.closePath();
      ctx.fill();
    }

    // Closer hills
    const hillColor = theme === "disco" ? "#1d4e68" : theme === "waffle" ? "#8e3e44" : "#56a388";
    ctx.fillStyle = hillColor;
    const hillCount = Math.ceil(W / 96) + 2;
    const hillY = worldOffsetY + 240;
    for (let i = -1; i < hillCount; i++) {
      const hx = Math.round(i * 96 - ((camX * 0.4) % 96));
      ctx.beginPath();
      ctx.arc(hx + 48, hillY, 56, Math.PI, 0);
      ctx.fill();
    }
    if (hillY < H) {
      ctx.fillRect(0, hillY, W, H - hillY);
    }
  }

  function drawPlatform(p) {
    const x = Math.round(p.x - camX);
    const y = Math.round(p.y);
    if (x + p.w < -10 || x > W + 10) return;

    // Extend ground-level blocks seamlessly to the bottom of taller full-screen viewports
    const drawH = p.y + p.h >= 265 ? Math.max(p.h, H - worldOffsetY - p.y + 8) : p.h;

    if (p.kind === "grass") {
      ctx.fillStyle = "#6c4832";
      ctx.fillRect(x, y + 6, p.w, drawH);
      ctx.fillStyle = "#8a5f42";
      for (let gx = x + 6; gx < x + p.w - 8; gx += 18) {
        ctx.fillRect(gx, y + 14, 8, 4);
      }
      ctx.fillStyle = "#4ade80";
      ctx.fillRect(x, y, p.w, 6);
      ctx.fillStyle = "#86efac";
      ctx.fillRect(x, y, p.w, 2);
      // Tiny pixel flowers
      for (let fx = x + 12; fx < x + p.w - 10; fx += 28) {
        ctx.fillStyle = fx % 56 === 0 ? "#ff6ec7" : "#ffe066";
        ctx.fillRect(fx, y - 2, 2, 2);
      }
    } else if (p.kind === "cheese") {
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(x, y, p.w, p.h);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(x, y, p.w, p.h - 4);
      ctx.fillStyle = "#d97706";
      for (let cx = x + 8; cx < x + p.w - 8; cx += 18) {
        ctx.fillRect(cx, y + 4, 4, 3);
      }
    } else if (p.kind === "ice") {
      ctx.fillStyle = "#164e63";
      ctx.fillRect(x, y + 6, p.w, drawH);
      ctx.fillStyle = "#22d3ee";
      ctx.fillRect(x, y, p.w, 6);
      ctx.fillStyle = "#cffafe";
      ctx.fillRect(x, y, p.w, 2);
      for (let ix = x + 10; ix < x + p.w - 10; ix += 24) {
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.fillRect(ix, y + 12, 6, 3);
      }
    } else if (p.kind === "wafer") {
      ctx.fillStyle = "#ff4ecd";
      ctx.fillRect(x, y, p.w, p.h);
      ctx.fillStyle = "#4deeea";
      ctx.fillRect(x + 2, y + 2, p.w - 4, 3);
      ctx.fillStyle = "#ffe066";
      ctx.fillRect(x + 2, y + 8, p.w - 4, 3);
    } else if (p.kind === "waffle") {
      ctx.fillStyle = "#b45309";
      ctx.fillRect(x, y, p.w, drawH);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(x, y, p.w, 5);
      // Crispy waffle grid
      ctx.fillStyle = "#d97706";
      for (let wy = y + 6; wy < y + drawH - 4; wy += 10) {
        for (let wx = x + 4; wx < x + p.w - 6; wx += 10) {
          ctx.fillRect(wx, wy, 6, 6);
        }
      }
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(x, y, p.w, 2);
    } else if (p.kind === "cloud") {
      ctx.fillStyle = "#fff7ed";
      ctx.fillRect(x + 4, y, p.w - 8, p.h);
      ctx.fillRect(x, y + 3, p.w, p.h - 5);
      ctx.fillStyle = "#fed7aa";
      ctx.fillRect(x + 4, y + p.h - 3, p.w - 8, 3);
    }
  }

  function drawSprite(img, x, y, facing = 1, sx = 1, sy = 1) {
    ctx.save();
    ctx.translate(Math.round(x + img.width / 2), Math.round(y + img.height));
    ctx.scale(facing * sx, sy);
    ctx.drawImage(img, -Math.round(img.width / 2), -img.height);
    ctx.restore();
  }

  function drawHUD() {
    const topY = hudTopOffset;

    // Heart bar
    for (let i = 0; i < maxHp; i++) {
      const hx = 10 + i * 14;
      ctx.fillStyle = i < hp ? "#ff4e88" : "#3b2c52";
      ctx.fillRect(hx + 1, topY + 2, 4, 4);
      ctx.fillRect(hx + 6, topY + 2, 4, 4);
      ctx.fillRect(hx, topY + 4, 11, 4);
      ctx.fillRect(hx + 2, topY + 8, 7, 2);
      ctx.fillRect(hx + 4, topY + 10, 3, 2);
      if (i < hp) {
        ctx.fillStyle = "#ffb3cd";
        ctx.fillRect(hx + 2, topY + 3, 2, 2);
      }
    }

    // Rainbow Toot Meter
    ctx.fillStyle = "rgba(15,10,27,0.65)";
    ctx.fillRect(8, topY + 16, 66, 9);
    for (let i = 0; i < player.maxToots; i++) {
      const tx = 10 + i * 21;
      if (i < player.toots) {
        for (let b = 0; b < 3; b++) {
          ctx.fillStyle = RAINBOW[(b * 2 + Math.floor(time * 6)) % 6];
          ctx.fillRect(tx, topY + 18 + b * 2, 18, 2);
        }
      } else {
        ctx.fillStyle = "#3a2d54";
        ctx.fillRect(tx, topY + 18, 18, 5);
      }
    }
    ctx.fillStyle = "#fff7ed";
    ctx.font = "bold 7px monospace";
    ctx.fillText("TOOT", 77, topY + 23);

    // Top-right score / collectibles
    ctx.fillStyle = "rgba(15,10,27,0.65)";
    ctx.fillRect(W - 146, topY, 138, 24);
    ctx.drawImage(S.pickleStar, W - 141, topY + 2);
    ctx.fillStyle = "#bbf7d0";
    ctx.font = "bold 9px monospace";
    ctx.fillText(String(totalPickles), W - 127, topY + 12);

    ctx.drawImage(S.duck, W - 102, topY + 1);
    ctx.fillStyle = "#fde047";
    ctx.fillText(`${totalDucks}/3`, W - 85, topY + 12);

    ctx.fillStyle = "#fff7ed";
    ctx.textAlign = "right";
    ctx.fillText(String(score).padStart(5, "0"), W - 12, topY + 12);
    ctx.fillStyle = "#c4b5fd";
    ctx.font = "7px monospace";
    ctx.fillText(`LVL ${level.id}: ${level.name.toUpperCase()}`, W - 12, topY + 21);
    ctx.textAlign = "left";

    // Boss HP bar
    if (boss && boss.alive && arenaLocked) {
      const bw = Math.min(180, W - 28);
      const bx = Math.round((W - bw) / 2);
      const by = topY + 28;
      ctx.fillStyle = "rgba(15,10,27,0.8)";
      ctx.fillRect(bx - 2, by, bw + 4, 14);
      ctx.fillStyle = "#3b1d2e";
      ctx.fillRect(bx, by + 2, bw, 10);
      ctx.fillStyle = "#4ade80";
      ctx.fillRect(bx, by + 2, Math.round((boss.hp / boss.maxHp) * bw), 10);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 7px monospace";
      ctx.textAlign = "center";
      ctx.fillText("GRAND DUKE BROCCOLI IV", W / 2, by + 10);
      ctx.textAlign = "left";
    }
  }

  function renderWorld() {
    drawBackground(level.theme);

    ctx.save();
    const sx = shake > 0 ? Math.round((Math.random() - 0.5) * shake * 2) : 0;
    const sy = shake > 0 ? Math.round((Math.random() - 0.5) * shake * 2) : 0;
    ctx.translate(sx, sy + worldOffsetY);

    // Platforms
    for (const p of platforms) drawPlatform(p);

    // Wooden quirky signs
    if (level.signs) {
      for (const sg of level.signs) {
        const x = Math.round(sg.x - camX);
        if (x < -80 || x > W + 80) continue;
        ctx.fillStyle = "#78350f";
        ctx.fillRect(x + 1, sg.y + 8, 3, 12);
        ctx.fillStyle = "#d97706";
        ctx.fillRect(x - 16, sg.y, 38, 10);
        ctx.fillStyle = "#fffbeb";
        ctx.font = "bold 6px monospace";
        ctx.textAlign = "center";
        ctx.fillText(sg.text, x + 3, sg.y + 7);
        ctx.textAlign = "left";
      }
    }

    // Flamingo Checkpoint
    if (level.checkpoint) {
      const fx = Math.round(level.checkpoint.x - camX);
      const fy = Math.round(level.checkpoint.y);
      ctx.fillStyle = "#f472b6";
      ctx.fillRect(fx, fy + 16, 2, 26);
      ctx.fillStyle = checkpointHit ? "#ff6ec7" : "#f9a8d4";
      ctx.fillRect(fx - 4, fy + 10, 10, 7);
      ctx.fillRect(fx + 3, fy + 2, 3, 10);
      ctx.fillRect(fx + 3, fy + 2, 6, 3);
      if (checkpointHit) {
        ctx.fillStyle = "#ffe066";
        ctx.fillRect(fx - 2, fy - 4, 4, 2);
      }
    }

    // Bouncers (Toadstools / Butter Pads)
    for (const b of bouncers) {
      const bx = Math.round(b.x - camX);
      const squ = b.bounceAnim * 4;
      if (level.theme === "waffle") {
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(bx, b.y + squ, b.w, b.h - squ);
        ctx.fillStyle = "#eab308";
        ctx.fillRect(bx, b.y + b.h - 2, b.w, 2);
      } else {
        ctx.fillStyle = "#fef3c7";
        ctx.fillRect(bx + 8, b.y + 4, 8, 6);
        ctx.fillStyle = "#ff5c8a";
        ctx.fillRect(bx, b.y + squ, b.w, 6 - squ / 2);
        ctx.fillStyle = "#fff";
        ctx.fillRect(bx + 4, b.y + 2 + squ / 2, 3, 2);
        ctx.fillRect(bx + 15, b.y + 2 + squ / 2, 3, 2);
      }
    }

    // Level Portal
    if (level.portal) {
      const px = Math.round(level.portal.x - camX);
      const py = Math.round(level.portal.y);
      ctx.save();
      ctx.translate(px + 10, py + 22);
      for (let r = 24; r >= 8; r -= 5) {
        ctx.fillStyle = RAINBOW[(Math.floor(time * 8 + r)) % RAINBOW.length];
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.68, r, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = level.theme === "meadow" ? "#d97706" : "#fff";
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Golden Waffle of Gravity (after defeating boss!)
    if (waffleGoal) {
      const wy = waffleGoal.y + Math.sin(time * 4) * 5;
      ctx.drawImage(S.waffle, Math.round(waffleGoal.x - camX), Math.round(wy));
    }

    // Collectibles
    for (const c of collectibles) {
      if (c.taken) continue;
      const cx = Math.round(c.x - camX);
      const cy = Math.round(c.y + Math.sin(time * 4 + c.phase) * 3);
      if (cx < -20 || cx > W + 20) continue;
      const img =
        c.type === "pickle"
          ? S.pickleStar
          : c.type === "bean"
            ? S.glitterBean
            : c.type === "duck"
              ? S.duck
              : S.cupcake;
      ctx.drawImage(img, cx, cy);
    }

    // Enemies
    for (const e of enemies) {
      if (!e.alive) continue;
      const ex = Math.round(e.x - camX);
      if (ex < -24 || ex > W + 24) continue;
      let img;
      const f = Math.floor(e.anim) % 2 === 0;
      if (e.type === "turnip") img = f ? S.turnip1 : S.turnip2;
      else if (e.type === "bee") img = f ? S.bee1 : S.bee2;
      else if (e.type === "penguin") img = f ? S.penguin1 : S.penguin2;
      else img = S.ghost;
      drawSprite(img, ex, e.y, e.dir);
    }

    // Boss: Grand Duke Broccoli IV
    if (boss && boss.alive) {
      const bx = Math.round(boss.x - camX);
      if (boss.invuln <= 0 || Math.floor(time * 18) % 2 === 0) {
        drawSprite(S.broccoli, bx, boss.y - 2, boss.facing, boss.squashX, boss.squashY);
      }
    }

    // Projectiles (Sentient Croutons)
    for (const pr of projectiles) {
      ctx.drawImage(S.crouton, Math.round(pr.x - camX), Math.round(pr.y));
    }

    // Rainbow & sparkle particles
    for (const p of particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - camX), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Sir Reginald Tootsalot (Unicorn Companion)
    const uImg = Math.floor(unicorn.anim) % 2 === 0 ? S.unicorn1 : S.unicorn2;
    drawSprite(uImg, unicorn.x - camX, unicorn.y, unicorn.facing);

    // Ada (our 13-year-old auburn-haired heroine!)
    let aImg = S.adaIdle;
    if (player.dashTimer > 0) aImg = S.adaDash;
    else if (!player.grounded) aImg = S.adaJump;
    else if (Math.abs(player.vx) > 8) aImg = Math.floor(player.anim) % 2 === 0 ? S.adaRun1 : S.adaRun2;

    if (player.invuln <= 0 || Math.floor(time * 16) % 2 === 0) {
      drawSprite(aImg, player.x - camX - 2, player.y - 1, player.facing, player.squashX, player.squashY);
    }

    // Floating absurd words
    ctx.textAlign = "center";
    ctx.font = "bold 8px monospace";
    for (const pp of popups) {
      const a = Math.max(0, Math.min(1, pp.life / pp.maxLife));
      ctx.globalAlpha = a;
      ctx.fillStyle = "#161026";
      ctx.fillText(pp.text, Math.round(pp.x - camX) + 1, Math.round(pp.y) + 1);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, Math.round(pp.x - camX), Math.round(pp.y));
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";

    ctx.restore();
    drawHUD();
  }

  function renderPanel(title, lines, cta, accent = "#ffe066", showPortraits = false) {
    const pw = Math.min(388, W - 24);
    const ph = Math.min(198, H - hudTopOffset - 24);
    const px = Math.round((W - pw) * 0.5);
    const py = Math.round(Math.max(hudTopOffset + 8, (H - ph) * 0.5));
    const compact = pw < 350;

    ctx.fillStyle = "rgba(18, 11, 34, 0.86)";
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(px, py, pw, ph);

    ctx.textAlign = "center";
    ctx.fillStyle = accent;
    ctx.font = compact ? "bold 11px monospace" : "bold 14px monospace";
    ctx.fillText(title, W / 2, py + 32);

    if (showPortraits && !compact) {
      ctx.drawImage(S.adaIdle, px + 22, py + 50, 32, 44);
      ctx.drawImage(S.unicorn1, px + pw - 58, py + 60, 32, 26);
    }

    ctx.fillStyle = "#fff7ed";
    ctx.font = compact ? "8px monospace" : "9px monospace";
    const lineStart = py + (compact ? 58 : 64);
    lines.forEach((ln, i) => {
      ctx.fillText(ln, W / 2, lineStart + i * 16);
    });

    const blink = Math.floor(time * 2.5) % 2 === 0;
    ctx.fillStyle = blink ? "#4deeea" : "#ff85c8";
    ctx.font = compact ? "bold 10px monospace" : "bold 11px monospace";
    ctx.fillText(cta, W / 2, py + ph - 20);
    ctx.textAlign = "left";
  }

  function renderTitle() {
    drawBackground("meadow");

    const groundY = worldOffsetY + 202;
    // Meadow strip extending seamlessly to bottom edge
    ctx.fillStyle = "#6c4832";
    ctx.fillRect(0, groundY + 8, W, Math.max(60, H - (groundY + 8)));
    ctx.fillStyle = "#4ade80";
    ctx.fillRect(0, groundY, W, 10);
    ctx.fillStyle = "#86efac";
    ctx.fillRect(0, groundY, W, 3);

    // Rainbow particles from Sir Reginald Tootsalot
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Animated Ada & Unicorn duo centered
    const bob = Math.sin(time * 5) * 3;
    ctx.drawImage(S.unicorn1, Math.round(W * 0.5 - 46), Math.round(worldOffsetY + 154 + bob), 40, 32);
    const aFrame = Math.floor(time * 6) % 2 === 0 ? S.adaRun1 : S.adaRun2;
    ctx.drawImage(aFrame, Math.round(W * 0.5), Math.round(worldOffsetY + 148 + bob), 36, 48);

    // Title Banner
    const compact = W < 360;
    const titleY = Math.max(hudTopOffset + 26, worldOffsetY + 54);
    ctx.textAlign = "center";
    ctx.fillStyle = "#2d143d";
    ctx.font = compact ? "bold 17px monospace" : "bold 22px monospace";
    ctx.fillText("THE ADVENTURES OF ADA", W / 2 + 2, titleY + 2);
    ctx.fillStyle = "#ffe066";
    ctx.fillText("THE ADVENTURES OF ADA", W / 2, titleY);

    ctx.fillStyle = "#fff7ed";
    ctx.font = compact ? "bold 7px monospace" : "bold 9px monospace";
    ctx.fillText("Chronicle of the Sneeze-Powered Unicorn & the Golden Waffle", W / 2, titleY + 18);

    // Start pill
    const pillW = 196;
    const pillX = Math.round((W - pillW) * 0.5);
    const pillY = Math.min(H - 36, worldOffsetY + 224);
    const blink = Math.floor(time * 2.5) % 2 === 0;
    ctx.fillStyle = "rgba(18,11,34,0.78)";
    ctx.fillRect(pillX, pillY, pillW, 26);
    ctx.strokeStyle = blink ? "#ff6ec7" : "#4deeea";
    ctx.lineWidth = 2;
    ctx.strokeRect(pillX, pillY, pillW, 26);
    ctx.fillStyle = "#fff7ed";
    ctx.font = "bold 10px monospace";
    ctx.fillText("CLICK / PRESS ENTER TO PLAY", W / 2, pillY + 17);
    ctx.textAlign = "left";
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    if (mode === "title") {
      renderTitle();
      return;
    }

    renderWorld();

    if (mode === "story") {
      renderPanel(level.storyTitle, level.storyLines, "[ SPACE / TAP TO BEGIN ]", "#ff85c8", true);
    } else if (mode === "paused") {
      renderPanel("PAUSED", ["Sir Reginald is catching his breath.", "Take your time, brave Ada!"], "[ PRESS P / TAP TO RESUME ]", "#4deeea");
    } else if (mode === "levelClear") {
      renderPanel(
        `${level.name.toUpperCase()} CLEARED!`,
        [
          `Pickle Stars Collected: ${totalPickles}`,
          `Golden Rubber Ducks: ${totalDucks}/3`,
          `Unicorn Toots Unleashed: ${totalToots}`,
          `Current Score: ${score}`,
        ],
        "[ SPACE / TAP FOR NEXT REALM ]",
        "#4ade80"
      );
    } else if (mode === "gameover") {
      renderPanel(
        "OH NOES! NAP TIME!",
        [
          "Grand Duke Broccoli IV giggled smugly.",
          "Ada's hair remains magnificently auburn.",
          `Score: ${score}  |  Toots: ${totalToots}`,
        ],
        "[ SPACE / TAP TO RETRY LEVEL ]",
        "#ff5c8a"
      );
    } else if (mode === "victory") {
      const secs = Math.floor(runTime);
      const mm = Math.floor(secs / 60);
      const ss = String(secs % 60).padStart(2, "0");
      renderPanel(
        "HAIL ADA, WAFFLE CHAMPION!",
        [
          "Gravity is restored! The Wi-Fi is back!",
          "Sir Tootsalot was awarded a glittery medal.",
          `Score: ${score}  |  Ducks: ${totalDucks}/3  |  Time: ${mm}:${ss}`,
          `Pickle Stars: ${totalPickles}  |  Total Toots: ${totalToots}`,
        ],
        "[ SPACE / TAP TO PLAY AGAIN ]",
        "#ffe066",
        true
      );
    }
  }

  // Advance dialog / overlays
  function handleConfirm() {
    SFX.init();
    if (mode === "title") {
      startNewGame();
    } else if (mode === "story") {
      mode = "playing";
      if (!SFX.muted) SFX.startMusic(level.music);
    } else if (mode === "paused") {
      mode = "playing";
    } else if (mode === "levelClear") {
      if (levelIdx + 1 < LEVELS.length) {
        loadLevel(levelIdx + 1, true);
      } else {
        mode = "victory";
      }
    } else if (mode === "gameover") {
      hp = maxHp;
      loadLevel(levelIdx, false);
    } else if (mode === "victory") {
      startNewGame();
    }
  }

  // Keyboard bindings
  window.addEventListener("keydown", (e) => {
    const code = e.code;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(code)) {
      e.preventDefault();
    }

    if (code === "KeyM") {
      const muted = SFX.toggleMute();
      document.getElementById("mute-btn").textContent = muted ? "SFX: OFF" : "SFX: ON";
      return;
    }
    if (code === "KeyP" && (mode === "playing" || mode === "paused")) {
      mode = mode === "playing" ? "paused" : "playing";
      return;
    }
    if (code === "KeyR" && (mode === "playing" || mode === "gameover")) {
      hp = maxHp;
      loadLevel(levelIdx, false);
      return;
    }

    if (mode !== "playing") {
      if (code === "Enter" || code === "Space") {
        handleConfirm();
      }
      return;
    }

    if (code === "ArrowLeft" || code === "KeyA") keys.left = true;
    if (code === "ArrowRight" || code === "KeyD") keys.right = true;
    if (code === "Space" || code === "ArrowUp" || code === "KeyW") {
      if (!keys.jump) jumpBuffer = 0.14;
      keys.jump = true;
    }
    if (code === "ShiftLeft" || code === "ShiftRight" || code === "KeyX" || code === "KeyE") {
      if (!keys.dash) dashBuffer = 0.14;
      keys.dash = true;
    }
  });

  window.addEventListener("keyup", (e) => {
    const code = e.code;
    if (code === "ArrowLeft" || code === "KeyA") keys.left = false;
    if (code === "ArrowRight" || code === "KeyD") keys.right = false;
    if (code === "Space" || code === "ArrowUp" || code === "KeyW") keys.jump = false;
    if (code === "ShiftLeft" || code === "ShiftRight" || code === "KeyX" || code === "KeyE") keys.dash = false;
  });

  // Canvas click/tap advances overlays
  canvas.addEventListener("pointerdown", () => {
    if (mode !== "playing") handleConfirm();
  });

  // HUD top-bar buttons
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

  document.getElementById("mute-btn").addEventListener("click", (e) => {
    const muted = SFX.toggleMute();
    e.currentTarget.textContent = muted ? "SFX: OFF" : "SFX: ON";
    e.currentTarget.blur();
  });

  document.getElementById("pause-btn").addEventListener("click", (e) => {
    if (mode === "playing") mode = "paused";
    else if (mode === "paused") mode = "playing";
    e.currentTarget.blur();
  });

  // Touch buttons (pointer-captured for reliable holds)
  document.querySelectorAll(".touch-btn").forEach((btn) => {
    const keyName = btn.dataset.key;
    let btnPointerId = null;
    const press = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      SFX.init();
      btnPointerId = ev.pointerId;
      try { btn.setPointerCapture(ev.pointerId); } catch (_) {}
      btn.classList.add("pressed");
      if (mode !== "playing") {
        handleConfirm();
        return;
      }
      if (keyName === "jump") jumpBuffer = 0.14;
      if (keyName === "dash") dashBuffer = 0.14;
      keys[keyName] = true;
    };
    const release = (ev) => {
      if (btnPointerId !== null && ev.pointerId !== btnPointerId) return;
      ev.preventDefault();
      btnPointerId = null;
      btn.classList.remove("pressed");
      keys[keyName] = false;
    };
    btn.addEventListener("pointerdown", press);
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointercancel", release);
    btn.addEventListener("lostpointercapture", release);
  });

  // Responsive full-screen viewport listeners
  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("orientationchange", resizeCanvas);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", resizeCanvas);
  }
  resizeCanvas();

  // Fixed-timestep loop
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
