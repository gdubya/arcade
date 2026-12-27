// Procedural Nordic twilight hyttefelt, Julebukk & gift prize sprite renderer
(function () {
  "use strict";

  const S = {};

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5));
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
  S.roundRect = roundRect;

  function drawShadow(ctx, x, y, rx, ry, alpha = 0.28) {
    ctx.save();
    ctx.fillStyle = `rgba(10, 22, 44, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWarmGlow(ctx, x, y, radius, alpha = 0.35, innerColor = "255, 200, 95") {
    ctx.save();
    const g = ctx.createRadialGradient(x, y, 2, x, y, radius);
    g.addColorStop(0, `rgba(${innerColor}, ${alpha})`);
    g.addColorStop(0.5, `rgba(${innerColor}, ${alpha * 0.38})`);
    g.addColorStop(1, `rgba(${innerColor}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  S.drawWarmGlow = drawWarmGlow;

  // Snow-laden Twilight Spruce Pine
  S.drawPineTree = function (ctx, x, y, scale = 1, variant = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    drawShadow(ctx, 4, 5, 22, 8, 0.32);

    // Trunk
    ctx.fillStyle = "#3e2618";
    ctx.fillRect(-4.5, -11, 9, 14);

    const darkGreen = variant === 1 ? "#0f3328" : "#133c2e";
    const midGreen = variant === 1 ? "#194a3a" : "#1d5440";

    const tiers = [
      { top: -36, bot: -8, hw: 23 },
      { top: -54, bot: -23, hw: 18 },
      { top: -72, bot: -41, hw: 13 },
    ];

    for (let i = 0; i < tiers.length; i++) {
      const tr = tiers[i];
      ctx.beginPath();
      ctx.moveTo(0, tr.top);
      ctx.lineTo(tr.hw, tr.bot);
      ctx.lineTo(-tr.hw, tr.bot);
      ctx.closePath();
      ctx.fillStyle = darkGreen;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, tr.top);
      ctx.lineTo(2, tr.bot);
      ctx.lineTo(-tr.hw, tr.bot);
      ctx.closePath();
      ctx.fillStyle = midGreen;
      ctx.fill();

      // Twilight blue-white snow cushion on branches
      ctx.beginPath();
      ctx.moveTo(0, tr.top);
      ctx.lineTo(tr.hw * 0.62, tr.top + (tr.bot - tr.top) * 0.54);
      ctx.quadraticCurveTo(0, tr.top + (tr.bot - tr.top) * 0.44, -tr.hw * 0.64, tr.top + (tr.bot - tr.top) * 0.56);
      ctx.closePath();
      ctx.fillStyle = "#d9ecff";
      ctx.fill();
    }

    ctx.restore();
  };

  // Grand Central Village Christmas Tree (Julegran)
  S.drawJulegran = function (ctx, x, y, t, extraBright = false) {
    ctx.save();
    ctx.translate(x, y);

    drawWarmGlow(ctx, 0, -45, extraBright ? 145 : 115, extraBright ? 0.38 : 0.28, "255, 214, 102");
    drawShadow(ctx, 0, 8, 42, 14, 0.36);

    // Snow ring & wooden base
    ctx.fillStyle = "#5c3a21";
    ctx.fillRect(-8, -14, 16, 20);

    const tiers = [
      { top: -56, bot: -10, hw: 44 },
      { top: -88, bot: -40, hw: 35 },
      { top: -118, bot: -70, hw: 26 },
      { top: -144, bot: -100, hw: 17 },
    ];

    tiers.forEach((tr) => {
      ctx.beginPath();
      ctx.moveTo(0, tr.top);
      ctx.lineTo(tr.hw, tr.bot);
      ctx.lineTo(-tr.hw, tr.bot);
      ctx.closePath();
      ctx.fillStyle = "#144935";
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, tr.top);
      ctx.lineTo(3, tr.bot);
      ctx.lineTo(-tr.hw, tr.bot);
      ctx.closePath();
      ctx.fillStyle = "#1e6347";
      ctx.fill();

      // Snow trim
      ctx.strokeStyle = "#e2f1ff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-tr.hw * 0.88, tr.bot - 2);
      ctx.quadraticCurveTo(0, tr.bot + 4, tr.hw * 0.88, tr.bot - 2);
      ctx.stroke();
    });

    // Golden garland curves
    ctx.strokeStyle = "rgba(253, 224, 71, 0.65)";
    ctx.lineWidth = 1.8;
    [
      [-32, -24, 32, -20],
      [-25, -55, 26, -50],
      [-18, -84, 19, -80],
    ].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(0, y1 + 12, x2, y2);
      ctx.stroke();
    });

    // Twinkling fairy lights & red baubles
    const bulbs = [
      [-26, -22, "#ef4444"],
      [-8, -18, "#fde047"],
      [14, -20, "#38bdf8"],
      [28, -24, "#fde047"],
      [-20, -52, "#fde047"],
      [0, -47, "#ef4444"],
      [18, -50, "#4ade80"],
      [-13, -82, "#38bdf8"],
      [6, -78, "#fde047"],
      [-6, -108, "#ef4444"],
      [7, -112, "#fde047"],
    ];
    bulbs.forEach(([bx, by, col], i) => {
      const pulse = 0.65 + 0.35 * Math.sin(t * 4.5 + i * 1.3);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Glowing Top Star
    const starPulse = 1 + Math.sin(t * 4) * 0.08;
    ctx.save();
    ctx.translate(0, -150);
    ctx.scale(starPulse, starPulse);
    drawWarmGlow(ctx, 0, 0, 26, 0.7, "255, 235, 130");
    ctx.fillStyle = "#fef08a";
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? 12 : 5;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  };

  // Outdoor Snow Torch (Fakkelboks)
  S.drawSnowTorch = function (ctx, x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    const flicker = Math.sin(t * 13 + x) * 1.5;
    drawWarmGlow(ctx, 0, -8, 44 + flicker, 0.32, "255, 175, 75");
    drawShadow(ctx, 0, 3, 8, 3.5, 0.25);

    // Metal tin in snow
    roundRect(ctx, -5, -7, 10, 9, 2);
    ctx.fillStyle = "#991b1b";
    ctx.fill();
    ctx.strokeStyle = "#450a0a";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Flame
    ctx.fillStyle = "#fb923c";
    ctx.beginPath();
    ctx.moveTo(-4, -7);
    ctx.quadraticCurveTo(flicker * 0.6, -20, 0, -18);
    ctx.quadraticCurveTo(4, -13, 4, -7);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(flicker * 0.2, -10, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Crackling Outdoor Firepit (Bålpanne) with log benches
  S.drawFirepit = function (ctx, x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    const flick = Math.sin(t * 10 + y) * 2;
    drawWarmGlow(ctx, 0, -8, 86 + flick, 0.42, "255, 165, 65");

    // Curved log benches left & right
    ctx.fillStyle = "#6b442a";
    ctx.strokeStyle = "#3b2313";
    ctx.lineWidth = 1.5;
    roundRect(ctx, -34, -8, 10, 20, 4);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 24, -8, 10, 20, 4);
    ctx.fill();
    ctx.stroke();

    // Tripod & iron firebowl
    drawShadow(ctx, 0, 8, 19, 7, 0.34);
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(-15, 9);
    ctx.moveTo(12, -2);
    ctx.lineTo(15, 9);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 10);
    ctx.stroke();

    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.arc(0, -5, 15, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Logs
    ctx.fillStyle = "#78350f";
    ctx.fillRect(-10, -8, 20, 4);

    // Dancing flames
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.moveTo(-10, -7);
    ctx.quadraticCurveTo(-5, -26 + flick, 0, -18);
    ctx.quadraticCurveTo(5, -28 - flick, 10, -7);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.moveTo(-5, -7);
    ctx.quadraticCurveTo(0, -21 - flick * 0.5, 5, -7);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  };

  // Wooden Trail Signpost
  S.drawSignpost = function (ctx, x, y, text) {
    ctx.save();
    ctx.translate(x, y);
    drawShadow(ctx, 2, 4, 14, 5, 0.28);

    ctx.fillStyle = "#5c3a21";
    ctx.fillRect(-3, -34, 6, 38);

    ctx.font = "bold 10px ui-monospace, Menlo, monospace";
    const w = Math.max(82, ctx.measureText(text).width + 16);
    roundRect(ctx, -w * 0.5, -42, w, 18, 4);
    ctx.fillStyle = "#6e472b";
    ctx.fill();
    ctx.strokeStyle = "#2f1b0d";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Snow cap on sign
    ctx.fillStyle = "#e2f1ff";
    roundRect(ctx, -w * 0.5 + 2, -44, w - 4, 4, 2);
    ctx.fill();

    ctx.fillStyle = "#fef3c7";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 0, -33);
    ctx.restore();
  };

  // Steaming Gløgg & Pepperkake Table
  S.drawGloggSpot = function (ctx, x, y, collected, t) {
    ctx.save();
    ctx.translate(x, y);
    drawShadow(ctx, 0, 5, 16, 6, 0.26);

    // Small rustic wooden stump table
    ctx.fillStyle = "#6b442a";
    roundRect(ctx, -12, -10, 24, 14, 3);
    ctx.fill();
    ctx.fillStyle = "#e2f1ff";
    roundRect(ctx, -13, -12, 26, 5, 2);
    ctx.fill();

    if (!collected) {
      const bob = Math.sin(t * 4.5) * 2.5;
      drawWarmGlow(ctx, 0, -18 + bob, 28, 0.45, "255, 195, 90");

      // Red Gløgg mug
      ctx.save();
      ctx.translate(0, bob);
      roundRect(ctx, -6, -24, 12, 12, 2.5);
      ctx.fillStyle = "#dc2626";
      ctx.fill();
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Steam wisps
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 1.4;
      const sw = Math.sin(t * 6) * 2;
      ctx.beginPath();
      ctx.moveTo(-2, -26);
      ctx.quadraticCurveTo(-4 + sw, -31, -1, -35);
      ctx.moveTo(3, -26);
      ctx.quadraticCurveTo(5 - sw, -31, 2, -35);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  };

  // Friendly Snowman (Snømann)
  S.drawSnowman = function (ctx, x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    drawShadow(ctx, 2, 4, 15, 5, 0.28);

    ctx.fillStyle = "#e6f2ff";
    ctx.strokeStyle = "#94b8db";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, -6, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -21, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -33, 6.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Red scarf
    ctx.fillStyle = "#dc2626";
    roundRect(ctx, -7, -28, 14, 4, 2);
    ctx.fill();
    ctx.fillRect(3, -26, 3.5, 8);

    // Carrot nose & coal eyes
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.moveTo(0, -33);
    ctx.lineTo(8, -31.5);
    ctx.lineTo(0, -30.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(-2.5, -35, 1.2, 0, Math.PI * 2);
    ctx.arc(2, -35, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Knit nisselue hat
    ctx.fillStyle = "#b91c1c";
    ctx.beginPath();
    ctx.moveTo(-7, -37);
    ctx.lineTo(7, -37);
    ctx.lineTo(-2, -49 + Math.sin(t * 2) * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-2, -49, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  // Norwegian Wooden Kicksled (Spark)
  S.drawKicksled = function (ctx, x, y, flip = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(flip, 1);
    drawShadow(ctx, 0, 4, 18, 5, 0.22);

    // Steel runners
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-18, 2);
    ctx.lineTo(15, 2);
    ctx.quadraticCurveTo(20, 2, 21, -3);
    ctx.stroke();

    // Wooden frame & seat
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-8, 2);
    ctx.lineTo(-10, -18);
    ctx.moveTo(-13, -18);
    ctx.lineTo(-6, -18);
    ctx.moveTo(-8, -8);
    ctx.lineTo(7, -8);
    ctx.lineTo(7, 2);
    ctx.stroke();

    ctx.restore();
  };

  // Sneaky Barn Gnome (Fjøsnisse)
  S.drawFjosnisse = function (ctx, x, y, dir, t) {
    ctx.save();
    ctx.translate(x, y);
    drawShadow(ctx, 0, 4, 9, 3.5, 0.25);
    ctx.scale(dir >= 0 ? 1 : -1, 1);
    const hop = Math.abs(Math.sin(t * 7)) * 2.5;
    ctx.translate(0, -hop);

    // Grey wool coat
    roundRect(ctx, -6, -14, 12, 12, 4);
    ctx.fillStyle = "#64748b";
    ctx.fill();

    // Fluffy white beard
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.moveTo(-5, -14);
    ctx.lineTo(5, -14);
    ctx.lineTo(0, -5);
    ctx.closePath();
    ctx.fill();

    // Rosy nose
    ctx.fillStyle = "#fda4af";
    ctx.beginPath();
    ctx.arc(2, -15, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Tall red pointed nisselue
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.moveTo(-6, -16);
    ctx.lineTo(6, -16);
    ctx.lineTo(-3, -29);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  };

  // Calm Norwegian Mountain Moose (Elg)
  S.drawMoose = function (ctx, x, y, dir, t) {
    ctx.save();
    ctx.translate(x, y);
    drawShadow(ctx, 0, 5, 20, 7, 0.28);
    ctx.scale(dir >= 0 ? 1 : -1, 1);
    const step = Math.sin(t * 3.5) * 2;

    ctx.strokeStyle = "#3e2723";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(-10 + step, 6);
    ctx.moveTo(8, -4);
    ctx.lineTo(8 - step, 6);
    ctx.stroke();

    roundRect(ctx, -15, -19, 28, 15, 6);
    ctx.fillStyle = "#4e342e";
    ctx.fill();

    // Head & snout
    roundRect(ctx, 9, -25, 13, 9, 4);
    ctx.fillStyle = "#5d4037";
    ctx.fill();

    // Antlers
    ctx.strokeStyle = "#d7ccc8";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(12, -25);
    ctx.lineTo(9, -34);
    ctx.lineTo(4, -32);
    ctx.moveTo(9, -34);
    ctx.lineTo(13, -37);
    ctx.stroke();

    ctx.restore();
  };

  // Hytte Occupant standing on the porch
  S.drawOccupant = function (ctx, x, y, sweaterColor, idx = 0, mood = "idle", t = 0) {
    ctx.save();
    ctx.translate(x, y);

    const sway =
      mood === "ecstatic"
        ? Math.sin(t * 8 + idx) * 3
        : mood === "happy"
        ? Math.sin(t * 5 + idx) * 1.8
        : mood === "amused"
        ? Math.sin(t * 12) * 1.2
        : Math.sin(t * 2 + idx) * 0.6;
    const bounce = mood === "ecstatic" ? Math.abs(Math.sin(t * 8 + idx)) * 3 : 0;

    drawShadow(ctx, 0, 3, 10, 4, 0.28);
    ctx.translate(sway * 0.4, -bounce);

    // Legs / winter trousers
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-5, -8, 4, 10);
    ctx.fillRect(1, -8, 4, 10);

    // Norwegian knit sweater (Lusekofte)
    roundRect(ctx, -9, -23, 18, 16, 4);
    ctx.fillStyle = sweaterColor || "#b91c1c";
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // White Nordic yoke pattern across chest
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(-8, -19, 16, 3);
    ctx.fillStyle = sweaterColor || "#b91c1c";
    for (let px = -6; px <= 6; px += 4) {
      ctx.fillRect(px, -18.5, 1.8, 2);
    }

    // Clapping / waving arms
    ctx.strokeStyle = sweaterColor || "#b91c1c";
    ctx.lineWidth = 3.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (mood === "ecstatic" || mood === "happy") {
      const clap = Math.abs(Math.sin(t * 9 + idx)) * 5;
      ctx.moveTo(-8, -19);
      ctx.lineTo(-3 - clap, -15);
      ctx.moveTo(8, -19);
      ctx.lineTo(3 + clap, -15);
    } else {
      ctx.moveTo(-8, -19);
      ctx.lineTo(-12, -11);
      ctx.moveTo(8, -19);
      ctx.lineTo(12, -11);
    }
    ctx.stroke();

    // Head
    ctx.fillStyle = "#fed7aa";
    ctx.beginPath();
    ctx.arc(0, -29, 6, 0, Math.PI * 2);
    ctx.fill();

    // Eyes & smile
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(-2.2, -30, 1, 0, Math.PI * 2);
    ctx.arc(2.2, -30, 1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#7c2d12";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    if (mood === "amused") {
      ctx.arc(0, -27, 2, 0, Math.PI * 2);
    } else {
      ctx.arc(0, -27.5, 2.6, 0.15, Math.PI - 0.15);
    }
    ctx.stroke();

    // Cozy winter beanie or hair
    ctx.fillStyle = idx % 2 === 0 ? "#dc2626" : "#1e3a8a";
    ctx.beginPath();
    ctx.arc(0, -31, 6.2, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(0, -37.5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  // Detailed Norwegian Mountain Cabin (Hytte)
  S.drawHytte = function (ctx, x, y, cabin, state, t) {
    const {
      stars = 0,
      doorOpen = 0,
      isNearby = false,
      mood = "idle",
      displayName = "",
    } = state || {};

    ctx.save();
    ctx.translate(x, y);

    // Warm window & porch glow onto surrounding snow
    drawWarmGlow(ctx, -38, 12, 54, 0.25, "255, 200, 95");
    drawWarmGlow(ctx, 38, 12, 54, 0.25, "255, 200, 95");
    if (doorOpen > 0.05 || stars > 0) {
      drawWarmGlow(ctx, 0, 36, 76, 0.22 + doorOpen * 0.28, "255, 190, 80");
    }

    // Cast shadow
    drawShadow(ctx, 0, 26, 84, 24, 0.38);

    // Chimney + curling winter fireplace smoke
    ctx.fillStyle = "#475569";
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1.8;
    roundRect(ctx, 32, -78, 16, 30, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e2f1ff";
    roundRect(ctx, 30, -80, 20, 5, 2);
    ctx.fill();

    for (let s = 0; s < 3; s++) {
      const phase = ((t * 0.55 + s * 0.33) % 1);
      const sx = 40 + Math.sin(t * 2 + s * 2) * (5 + phase * 10);
      const sy = -84 - phase * 32;
      ctx.save();
      ctx.globalAlpha = (1 - phase) * 0.42;
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.arc(sx, sy, 4 + phase * 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Main log cabin walls (Tømmervegger)
    const wallW = 136;
    const wallH = 62;
    roundRect(ctx, -wallW * 0.5, -36, wallW, wallH, 4);
    ctx.fillStyle = cabin.wallColor || "#8b2626";
    ctx.fill();
    ctx.strokeStyle = "#1f120b";
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Horizontal log-beam lines & notched log ends
    ctx.strokeStyle = "rgba(0, 0, 0, 0.22)";
    ctx.lineWidth = 1.4;
    for (let ly = -26; ly < 22; ly += 10) {
      ctx.beginPath();
      ctx.moveTo(-wallW * 0.5 + 2, ly);
      ctx.lineTo(wallW * 0.5 - 2, ly);
      ctx.stroke();
    }

    // White/cream corner trim boards
    ctx.fillStyle = cabin.trimColor || "#f8fafc";
    ctx.fillRect(-wallW * 0.5 + 2, -34, 6, wallH - 4);
    ctx.fillRect(wallW * 0.5 - 8, -34, 6, wallH - 4);

    // Stacked birch firewood under right eave (Vedstabel)
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 4; col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? "#d6b38c" : "#b08963";
        ctx.beginPath();
        ctx.arc(38 + col * 5.5, 22 - row * 4.5, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Cross-country skis propped against left wall!
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-58, 25);
    ctx.lineTo(-53, -14);
    ctx.stroke();
    ctx.strokeStyle = "#38bdf8";
    ctx.beginPath();
    ctx.moveTo(-53, 25);
    ctx.lineTo(-48, -14);
    ctx.stroke();

    // Left & Right Glowing Paned Windows with Advent Stars
    [-40, 40].forEach((wx) => {
      roundRect(ctx, wx - 13, -16, 26, 24, 2.5);
      ctx.fillStyle = cabin.trimColor || "#f8fafc";
      ctx.fill();

      roundRect(ctx, wx - 10, -13, 20, 18, 1.5);
      ctx.fillStyle = stars > 0 ? "#fde047" : "#fbbf24";
      ctx.fill();

      // Glowing Norwegian Adventsstjerne inside window
      ctx.fillStyle = "#fffbeb";
      ctx.beginPath();
      ctx.arc(wx, -6, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Window mullions
      ctx.strokeStyle = cabin.wallColor || "#7f1d1d";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(wx, -13);
      ctx.lineTo(wx, 5);
      ctx.moveTo(wx - 10, -4);
      ctx.lineTo(wx + 10, -4);
      ctx.stroke();
    });

    // Snow-covered wooden porch deck
    roundRect(ctx, -24, 22, 48, 13, 3);
    ctx.fillStyle = "#6e472b";
    ctx.fill();
    ctx.strokeStyle = "#2f1b0d";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#d9ecff";
    roundRect(ctx, -23, 21, 46, 4, 2);
    ctx.fill();

    // Front Cabin Doorway
    roundRect(ctx, -15, -20, 30, 44, 3);
    ctx.fillStyle = cabin.trimColor || "#f8fafc";
    ctx.fill();

    if (doorOpen > 0.05) {
      // Warm golden indoor hearth interior
      roundRect(ctx, -12, -17, 24, 40, 2);
      ctx.fillStyle = "#fef08a";
      ctx.fill();

      // Swung-open wooden door leaf
      ctx.save();
      ctx.fillStyle = "#5c341d";
      ctx.strokeStyle = "#291509";
      ctx.lineWidth = 1.6;
      const openW = Math.max(5, 24 * (1 - doorOpen * 0.72));
      roundRect(ctx, -12 - doorOpen * 6, -17, openW, 40, 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      // Closed cozy timber door with evergreen Julekrans wreath
      roundRect(ctx, -12, -17, 24, 40, 2);
      ctx.fillStyle = "#5c341d";
      ctx.fill();
      ctx.strokeStyle = "#291509";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Heart cutout / wreath on door
      ctx.strokeStyle = "#15803d";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, -4, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.arc(0, -10, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Brass door latch
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(8, 4, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Steep Snow-Blanketed Gable Roof!
    if (cabin.turfRoof) {
      // Torvtak subtle dark timber fascia under deep snow
      ctx.beginPath();
      ctx.moveTo(-80, -30);
      ctx.lineTo(0, -76);
      ctx.lineTo(80, -30);
      ctx.lineTo(74, -23);
      ctx.lineTo(0, -67);
      ctx.lineTo(-74, -23);
      ctx.closePath();
      ctx.fillStyle = "#2b3a2c";
      ctx.fill();
    }

    // Deep fluffy snow roof blanket
    ctx.beginPath();
    ctx.moveTo(-82, -31);
    ctx.quadraticCurveTo(-42, -56, 0, -80);
    ctx.quadraticCurveTo(42, -56, 82, -31);
    ctx.quadraticCurveTo(78, -23, 71, -25);
    ctx.lineTo(0, -66);
    ctx.lineTo(-71, -25);
    ctx.quadraticCurveTo(-78, -23, -82, -31);
    ctx.closePath();
    ctx.fillStyle = "#e4f2ff";
    ctx.fill();
    ctx.strokeStyle = "#9dc2e6";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Glistening icicles along roof eaves
    ctx.fillStyle = "#bae6fd";
    for (let ix = -64; ix <= 64; ix += 16) {
      if (Math.abs(ix) < 10) continue;
      const iy = -28 - (1 - Math.abs(ix) / 72) * 36;
      ctx.beginPath();
      ctx.moveTo(ix - 2, iy);
      ctx.lineTo(ix + 2, iy);
      ctx.lineTo(ix, iy + 6 + (Math.abs(ix) % 3) * 2);
      ctx.closePath();
      ctx.fill();
    }

    // Occupants stepping out onto the porch when singing or greeted!
    if (doorOpen > 0.35 && cabin.occupantSweaters) {
      const count = cabin.occupantSweaters.length;
      for (let i = 0; i < count; i++) {
        const ox = (i - (count - 1) * 0.5) * 20;
        S.drawOccupant(ctx, ox, 30, cabin.occupantSweaters[i], i, mood, t);
      }
    }

    // Cabin Nameplate & Status Badge above roof
    const floatY = -96 + Math.sin(t * 3 + x * 0.02) * 2.5;
    ctx.font = "bold 11px ui-monospace, Menlo, monospace";
    const label = displayName || cabin.name;
    const badgeW = Math.max(88, ctx.measureText(label).width + (stars > 0 ? 36 : 28));

    roundRect(ctx, -badgeW * 0.5, floatY - 11, badgeW, 22, 11);
    ctx.fillStyle = stars > 0 ? "rgba(20, 48, 36, 0.9)" : isNearby ? "rgba(124, 45, 18, 0.94)" : "rgba(15, 29, 50, 0.85)";
    ctx.fill();
    ctx.strokeStyle = stars > 0 ? "#4ade80" : isNearby ? "#fde047" : "rgba(148, 197, 255, 0.45)";
    ctx.lineWidth = isNearby ? 2 : 1.4;
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (stars > 0) {
      const starStr = "★".repeat(stars);
      ctx.fillText(`${label} `, -10, floatY);
      ctx.fillStyle = "#fde047";
      ctx.fillText(starStr, badgeW * 0.5 - 16, floatY);
    } else {
      ctx.fillStyle = isNearby ? "#fef08a" : "#e2f1ff";
      ctx.fillText(`♪ ${label}`, 0, floatY);
    }

    ctx.restore();
  };

  // Playable Hero — The Julebukk! (Nisselue, Lusekofte, Glowing Fjøslykt Lantern, Halmbukk Staff & Gavesekk)
  S.drawJulebukk = function (ctx, x, y, state, t) {
    const {
      facingX = 0,
      facingY = 1,
      moving = false,
      singing = false,
      singQuality = "idle", // "idle" | "perfect" | "good" | "miss"
      giftsCount = 0,
      warmth = 1,
    } = state || {};

    ctx.save();
    ctx.translate(x, y);

    // Cozy warm lantern light cast onto snow around the Julebukk!
    const lanternRadius = 72 + warmth * 38 + Math.sin(t * 7) * 3;
    drawWarmGlow(ctx, facingX * 10, -8, lanternRadius, 0.24 + warmth * 0.16, "255, 205, 98");

    drawShadow(ctx, 0, 5, 13, 5, 0.34);

    const stride = moving ? Math.sin(t * 13) : 0;
    const bob = moving ? Math.abs(Math.sin(t * 13)) * 2.6 : singing ? Math.abs(Math.sin(t * 7)) * 2.2 : 0;
    const sway = singing ? Math.sin(t * 7) * 0.08 : 0;

    ctx.translate(0, -bob);
    ctx.rotate(sway);

    // Bulging Burlap Gift Sack (Gavesekk) on back! Grows as you win prizes!
    if (giftsCount > 0 || facingY >= 0) {
      const sackScale = 0.65 + Math.min(8, giftsCount) * 0.075;
      ctx.save();
      ctx.translate(facingX >= 0 ? -9 : 9, -14);
      ctx.scale(sackScale, sackScale);
      ctx.fillStyle = "#a16207";
      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 2, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Red ribbon tie
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(-5, -8, 10, 3);
      ctx.restore();
    }

    // Winter boots
    ctx.fillStyle = "#3b2313";
    ctx.beginPath();
    ctx.ellipse(-4.5, 2 + stride * 2.5, 4, 2.8, 0, 0, Math.PI * 2);
    ctx.ellipse(4.5, 2 - stride * 2.5, 4, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wool trousers
    ctx.fillStyle = "#1e3a5f";
    ctx.fillRect(-6, -8, 5, 9 + stride * 1.5);
    ctx.fillRect(1, -8, 5, 9 - stride * 1.5);

    // Traditional Red & Cream Julebukk Tunic / Lusekofte with sheepskin trim
    roundRect(ctx, -10, -24, 20, 17, 5);
    ctx.fillStyle = "#b91c1c";
    ctx.fill();
    ctx.strokeStyle = "#450a0a";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Fluffy white sheepskin hem & collar
    ctx.fillStyle = "#fffbeb";
    roundRect(ctx, -10.5, -10, 21, 3.8, 2);
    ctx.fill();
    roundRect(ctx, -8, -24.5, 16, 4, 2);
    ctx.fill();

    // Nordic star pattern across chest
    ctx.fillStyle = "#fde047";
    ctx.fillRect(-6, -18, 3, 3);
    ctx.fillRect(-1.5, -18, 3, 3);
    ctx.fillRect(3, -18, 3, 3);

    // Left hand holding Straw Yule Goat staff (Halmbukk!)
    const staffX = -13;
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(staffX, 2);
    ctx.lineTo(staffX, -24);
    ctx.stroke();

    // Miniature woven straw goat head on top of staff!
    ctx.fillStyle = "#eab308";
    ctx.strokeStyle = "#854d0e";
    ctx.lineWidth = 1.2;
    roundRect(ctx, staffX - 5, -30, 9, 6, 2);
    ctx.fill();
    ctx.stroke();
    // Curved goat horns + red ribbon
    ctx.strokeStyle = "#ca8a04";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(staffX - 1, -31, 4, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(staffX - 2, -25, 4, 2);

    // Right hand holding swinging Glowing Barn Lantern (Fjøslykt)
    const lanX = 14;
    const swing = stride * 2.2 + Math.sin(t * 4) * 0.8;
    ctx.strokeStyle = "#b91c1c";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(9, -20);
    ctx.lineTo(lanX, -15);
    ctx.stroke();

    ctx.save();
    ctx.translate(lanX + swing * 0.4, -13);
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, 3, Math.PI, Math.PI * 2);
    ctx.stroke();
    roundRect(ctx, -4, 0, 8, 9, 2);
    ctx.fillStyle = "#fef08a";
    ctx.fill();
    ctx.strokeStyle = "#78350f";
    ctx.stroke();
    ctx.restore();

    // Head & rosy winter cheeks
    ctx.fillStyle = "#fed7aa";
    ctx.beginPath();
    ctx.arc(0, -30, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = singQuality === "miss" ? "#fb7185" : "rgba(244, 63, 94, 0.45)";
    ctx.beginPath();
    ctx.arc(-4.2, -28.5, 1.8, 0, Math.PI * 2);
    ctx.arc(4.2, -28.5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Eyes & Singing Expression!
    ctx.fillStyle = "#1e293b";
    if (singQuality === "miss") {
      // Funny squeezed "><" off-key eyes!
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-4, -32);
      ctx.lineTo(-1.5, -30.5);
      ctx.lineTo(-4, -29);
      ctx.moveTo(4, -32);
      ctx.lineTo(1.5, -30.5);
      ctx.lineTo(4, -29);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-2.5, -31, 1.2, 0, Math.PI * 2);
      ctx.arc(2.5, -31, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (singing) {
      // Open carol-singing mouth!
      ctx.fillStyle = "#7f1d1d";
      ctx.beginPath();
      ctx.ellipse(0, -27, singQuality === "miss" ? 3.2 : 2.3, singQuality === "perfect" ? 3 : 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = "#7c2d12";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, -28, 2.4, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }

    // Pointed Red Wool Nisselue Cap with white trim & bobbing pom-pom!
    ctx.fillStyle = "#fffbeb";
    roundRect(ctx, -7.5, -36, 15, 3.5, 1.8);
    ctx.fill();

    const tipX = -5 - stride * 1.5;
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.moveTo(-7, -35);
    ctx.lineTo(7, -35);
    ctx.quadraticCurveTo(2, -46, tipX, -47);
    ctx.quadraticCurveTo(-5, -42, -7, -35);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(tipX, -47, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  // Bespoke Norwegian Gift Prize Artwork (for HUD shelf, celebration modal & finale)
  S.drawGiftIcon = function (ctx, x, y, giftId, size = 28, t = 0) {
    ctx.save();
    ctx.translate(x, y);
    const s = size / 32;
    ctx.scale(s, s);

    switch (giftId) {
      case "selbuvotter": {
        // Pair of classic black/red & white Selbu mittens with 8-petal Selburose!
        [-6, 6].forEach((mx, i) => {
          ctx.save();
          ctx.translate(mx, 0);
          ctx.rotate(i === 0 ? -0.18 : 0.18);
          roundRect(ctx, -7, -11, 14, 21, 6);
          ctx.fillStyle = "#b91c1c";
          ctx.fill();
          ctx.strokeStyle = "#fffbeb";
          ctx.lineWidth = 1.6;
          ctx.stroke();
          // Selburose star
          ctx.fillStyle = "#fffbeb";
          ctx.fillRect(-3.5, -3.5, 7, 7);
          ctx.save();
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-3.5, -3.5, 7, 7);
          ctx.restore();
          ctx.fillStyle = "#b91c1c";
          ctx.fillRect(-1.2, -1.2, 2.4, 2.4);
          ctx.restore();
        });
        break;
      }

      case "julebrus": {
        // Sparkling Ruby-Red Norwegian Julebrus bottles!
        [-5, 5].forEach((bx) => {
          roundRect(ctx, bx - 4.5, -5, 9, 17, 3);
          ctx.fillStyle = "#dc2626";
          ctx.fill();
          ctx.strokeStyle = "#7f1d1d";
          ctx.lineWidth = 1.4;
          ctx.stroke();
          // Bottle neck & gold cap
          ctx.fillStyle = "#dc2626";
          ctx.fillRect(bx - 2, -13, 4, 9);
          ctx.fillStyle = "#fbbf24";
          ctx.fillRect(bx - 2.5, -15, 5, 3);
          // Festive gold label
          ctx.fillStyle = "#fef08a";
          ctx.fillRect(bx - 3.5, 1, 7, 6);
        });
        break;
      }

      case "marsipangris": {
        // Beloved Norwegian Marzipan Pig with red silk ribbon!
        ctx.fillStyle = "#fde68a";
        ctx.strokeStyle = "#b45309";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(-1, 1, 13, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Snout & ears
        ctx.fillStyle = "#fcd34d";
        ctx.beginPath();
        ctx.ellipse(12, 1, 3.5, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(5, -7);
        ctx.lineTo(8, -13);
        ctx.lineTo(10, -5);
        ctx.closePath();
        ctx.fill();
        // Red silk ribbon around belly
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(-3, -8, 4, 18);
        ctx.beginPath();
        ctx.arc(-1, -10, 3.5, 0, Math.PI * 2);
        ctx.fill();
        // Eye
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.arc(7, -2, 1.4, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case "lusekofte": {
        // Cozy Norwegian wool knit sweater
        ctx.fillStyle = "#1e3a8a";
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-7, -12);
        ctx.lineTo(7, -12);
        ctx.lineTo(15, -3);
        ctx.lineTo(11, 2);
        ctx.lineTo(8, -2);
        ctx.lineTo(8, 12);
        ctx.lineTo(-8, 12);
        ctx.lineTo(-8, -2);
        ctx.lineTo(-11, 2);
        ctx.lineTo(-15, -3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // White & red Nordic chest pattern
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(-7, -7, 14, 5);
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(-5, -5.5, 10, 2);
        break;
      }

      case "multekrem": {
        // Crystal dessert bowl heaped with golden cloudberry cream!
        ctx.fillStyle = "#e0f2fe";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-12, -2);
        ctx.lineTo(12, -2);
        ctx.lineTo(7, 8);
        ctx.lineTo(-7, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillRect(-2, 8, 4, 4);
        ctx.fillRect(-7, 12, 14, 2.5);
        // Whipped cream & golden cloudberries
        ctx.fillStyle = "#fffbeb";
        ctx.beginPath();
        ctx.arc(-4, -4, 6, 0, Math.PI * 2);
        ctx.arc(4, -4, 6, 0, Math.PI * 2);
        ctx.arc(0, -8, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f59e0b";
        [[-4, -6], [3, -7], [0, -11], [6, -3]].forEach(([cx, cy]) => {
          ctx.beginPath();
          ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
          ctx.fill();
        });
        break;
      }

      case "pepperkakehus": {
        // Frosted Gingerbread Hytte!
        ctx.fillStyle = "#92400e";
        ctx.strokeStyle = "#fffbeb";
        ctx.lineWidth = 2;
        ctx.fillRect(-10, -2, 20, 14);
        ctx.strokeRect(-10, -2, 20, 14);
        ctx.beginPath();
        ctx.moveTo(-13, -2);
        ctx.lineTo(0, -14);
        ctx.lineTo(13, -2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Candy buttons & icing door
        ctx.fillStyle = "#fde047";
        ctx.fillRect(-3, 3, 6, 9);
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(-5, -6, 2, 0, Math.PI * 2);
        ctx.arc(5, -6, 2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case "halmbukk": {
        // Golden Straw Yule Goat tied with bright red ribbons!
        ctx.strokeStyle = "#eab308";
        ctx.lineWidth = 4.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-8, 12);
        ctx.lineTo(-5, 0);
        ctx.lineTo(6, 0);
        ctx.lineTo(9, 12);
        ctx.moveTo(5, 0);
        ctx.lineTo(8, -10);
        ctx.stroke();
        // Sweeping horns
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(6, -11, 6, Math.PI * 0.85, Math.PI * 1.9);
        ctx.stroke();
        // Red ribbon around neck & belly
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(-2, -3, 5, 6);
        ctx.fillRect(5, -7, 5, 3);
        break;
      }

      case "julekurv": {
        // Grand Woven Holiday Hamper overflowing with treats!
        ctx.fillStyle = "#b45309";
        ctx.strokeStyle = "#451a03";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-13, -1);
        ctx.lineTo(13, -1);
        ctx.lineTo(10, 12);
        ctx.lineTo(-10, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Handle & treats peeking out
        ctx.strokeStyle = "#b45309";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, -1, 11, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(-5, -4, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fb923c";
        ctx.beginPath();
        ctx.arc(5, -4, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(0, -7, 4.5, 0, Math.PI * 2);
        ctx.fill();
        // Big red bow
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(-4, 3, 8, 4);
        break;
      }

      default: {
        // Consolation Klementin orange with green leaf!
        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.arc(0, 2, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#22c55e";
        ctx.beginPath();
        ctx.ellipse(3, -9, 4, 2, -0.4, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }

    // Subtle sparkle on prize icons
    if (t > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 5);
      ctx.fillStyle = `rgba(255, 250, 205, ${0.7 * pulse})`;
      ctx.beginPath();
      ctx.arc(10, -11, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  // Procedural Vintage Festive Microphone Icon for Karaoke HUD
  S.drawMicIcon = function (ctx, x, y, size = 24, active = false, level = 0) {
    ctx.save();
    ctx.translate(x, y);
    const s = size / 24;
    ctx.scale(s, s);

    if (active && level > 0.05) {
      drawWarmGlow(ctx, 0, -2, 16 + level * 10, 0.3 + level * 0.35, "74, 222, 128");
    }

    // Capsule head
    roundRect(ctx, -4.5, -11, 9, 12, 4.5);
    ctx.fillStyle = active ? (level > 0.12 ? "#4ade80" : "#fde047") : "#94a3b8";
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Grille lines
    ctx.strokeStyle = "rgba(15, 23, 42, 0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-3, -7);
    ctx.lineTo(3, -7);
    ctx.moveTo(-3, -4);
    ctx.lineTo(3, -4);
    ctx.stroke();

    // U-cradle & stand
    ctx.strokeStyle = active ? "#fef08a" : "#cbd5e1";
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, -3.5, 7.2, 0.1, Math.PI - 0.1);
    ctx.moveTo(0, 3.8);
    ctx.lineTo(0, 9.5);
    ctx.moveTo(-4.5, 9.5);
    ctx.lineTo(4.5, 9.5);
    ctx.stroke();

    if (!active) {
      // Muted diagonal slash
      ctx.strokeStyle = "#fb7185";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-8, -9);
      ctx.lineTo(8, 7);
      ctx.stroke();
    }

    ctx.restore();
  };

  window.JULE_SPRITES = S;
})();
