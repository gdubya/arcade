// Crisp retro-alpine sprite renderer for Oliver's Skeikampen Ski
(function () {
  const S = {};

  // Helper: rounded rect
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // Soft snow cast shadow
  function drawShadow(ctx, x, y, rx, ry, alpha = 0.22) {
    ctx.save();
    ctx.fillStyle = `rgba(38, 76, 122, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Norwegian Flag (fluttering)
  S.drawNorwegianFlag = function (ctx, x, y, w, h, t) {
    ctx.save();
    const wave = Math.sin(t * 7) * 2.2;
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(w * 0.5, wave, w, wave * 0.5);
    ctx.lineTo(w, h + wave * 0.5);
    ctx.quadraticCurveTo(w * 0.5, h + wave, 0, h);
    ctx.closePath();
    ctx.fillStyle = "#ba0c2f";
    ctx.fill();

    ctx.clip();
    // White cross
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, h * 0.36, w, h * 0.28);
    ctx.fillRect(w * 0.26, 0, w * 0.22, h + 6);
    // Blue inner cross
    ctx.fillStyle = "#00205b";
    ctx.fillRect(0, h * 0.43, w, h * 0.14);
    ctx.fillRect(w * 0.31, 0, w * 0.12, h + 6);
    ctx.restore();
  };

  // Skeikampen Summit Start Arch
  S.drawSummitSign = function (ctx, x, y, t) {
    ctx.save();
    ctx.translate(x, y);

    // Shadow
    drawShadow(ctx, 0, 12, 130, 14, 0.16);

    // Wooden posts
    ctx.fillStyle = "#5c3a21";
    ctx.strokeStyle = "#362011";
    ctx.lineWidth = 2;
    ctx.fillRect(-114, -76, 12, 86);
    ctx.strokeRect(-114, -76, 12, 86);
    ctx.fillRect(102, -76, 12, 86);
    ctx.strokeRect(102, -76, 12, 86);

    // Overhead alpine timber sign board
    roundRect(ctx, -124, -84, 248, 42, 7);
    ctx.fillStyle = "#6e472b";
    ctx.fill();
    ctx.strokeStyle = "#2f1b0d";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Inner snow-trimmed placard
    roundRect(ctx, -118, -78, 236, 30, 4);
    ctx.fillStyle = "#162d4c";
    ctx.fill();

    // Snow cap on top of sign
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(-124, -80);
    ctx.quadraticCurveTo(-80, -91, -30, -83);
    ctx.quadraticCurveTo(35, -92, 90, -84);
    ctx.quadraticCurveTo(114, -88, 124, -80);
    ctx.lineTo(124, -75);
    ctx.lineTo(-124, -75);
    ctx.closePath();
    ctx.fill();

    // Text
    ctx.fillStyle = "#ffd166";
    ctx.font = "bold 14px ui-monospace, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SKEIKAMPEN  1123 m", 0, -68);

    ctx.fillStyle = "#d8f0ff";
    ctx.font = "bold 9px ui-monospace, Menlo, monospace";
    ctx.fillText("OLIVER'S ALPINE DESCENT  •  GAUSDAL", 0, -54);

    // Flag poles on both sides
    ctx.fillStyle = "#c8d6e5";
    ctx.fillRect(-110, -116, 3, 40);
    ctx.fillRect(107, -116, 3, 40);
    S.drawNorwegianFlag(ctx, -107, -114, 26, 17, t);
    S.drawNorwegianFlag(ctx, 110, -114, 26, 17, t + 1.1);

    ctx.restore();
  };

  // Mountain Warning / Section Sign
  S.drawWarningSign = function (ctx, x, y, label, danger = false) {
    ctx.save();
    ctx.translate(x, y);
    drawShadow(ctx, 2, 4, 16, 5, 0.2);

    // Wooden post
    ctx.fillStyle = "#5c3a21";
    ctx.fillRect(-3, -38, 6, 40);

    if (danger) {
      // Norwegian yellow/red triangle warning sign
      ctx.beginPath();
      ctx.moveTo(0, -64);
      ctx.lineTo(22, -28);
      ctx.lineTo(-22, -28);
      ctx.closePath();
      ctx.fillStyle = "#ffd166";
      ctx.fill();
      ctx.strokeStyle = "#d92638";
      ctx.lineWidth = 4;
      ctx.lineJoin = "round";
      ctx.stroke();

      ctx.fillStyle = "#1a1a1a";
      ctx.font = "bold 17px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("!", 0, -40);
    } else {
      roundRect(ctx, -38, -52, 76, 20, 4);
      ctx.fillStyle = "#1b3b66";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    if (label) {
      ctx.font = "bold 10px ui-monospace, monospace";
      const tw = ctx.measureText(label).width + 12;
      roundRect(ctx, -tw / 2, -24, tw, 15, 3);
      ctx.fillStyle = danger ? "#a61c2b" : "#152b47";
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 0, -16.5);
    }

    ctx.restore();
  };

  // Snow-laden Norwegian Spruce Pine Tree
  S.drawPineTree = function (ctx, x, y, scale = 1, variant = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    drawShadow(ctx, 5, 4, 20, 7, 0.22);

    // Trunk
    ctx.fillStyle = "#5a3822";
    ctx.fillRect(-4, -10, 8, 13);

    const greenDark = variant === 1 ? "#144532" : "#195138";
    const greenMid = variant === 1 ? "#1d5e43" : "#246e4b";

    // 3 tiered pine boughs
    const tiers = [
      { top: -32, bot: -7, hw: 21 },
      { top: -48, bot: -21, hw: 17 },
      { top: -64, bot: -37, hw: 12 },
    ];

    for (let i = 0; i < tiers.length; i++) {
      const t = tiers[i];
      ctx.beginPath();
      ctx.moveTo(0, t.top);
      ctx.lineTo(t.hw, t.bot);
      ctx.lineTo(-t.hw, t.bot);
      ctx.closePath();
      ctx.fillStyle = greenDark;
      ctx.fill();

      // Sunlit left facet
      ctx.beginPath();
      ctx.moveTo(0, t.top);
      ctx.lineTo(2, t.bot);
      ctx.lineTo(-t.hw, t.bot);
      ctx.closePath();
      ctx.fillStyle = greenMid;
      ctx.fill();

      // Crisp snow cap on branches
      ctx.beginPath();
      ctx.moveTo(0, t.top);
      ctx.lineTo(t.hw * 0.56, t.top + (t.bot - t.top) * 0.54);
      ctx.quadraticCurveTo(0, t.top + (t.bot - t.top) * 0.44, -t.hw * 0.6, t.top + (t.bot - t.top) * 0.55);
      ctx.closePath();
      ctx.fillStyle = "#f2f8ff";
      ctx.fill();
    }

    ctx.restore();
  };

  // Bare Dead Winter Tree
  S.drawDeadTree = function (ctx, x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    drawShadow(ctx, 4, 3, 14, 5, 0.2);

    ctx.strokeStyle = "#4d382a";
    ctx.lineCap = "round";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(-1, -40);
    ctx.stroke();

    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-1, -18);
    ctx.lineTo(-13, -30);
    ctx.moveTo(-1, -24);
    ctx.lineTo(13, -36);
    ctx.moveTo(-1, -34);
    ctx.lineTo(-9, -46);
    ctx.moveTo(-1, -36);
    ctx.lineTo(8, -48);
    ctx.stroke();

    // Snow tufts in forks
    ctx.fillStyle = "#eef6ff";
    ctx.beginPath();
    ctx.arc(-6, -24, 3, 0, Math.PI * 2);
    ctx.arc(6, -31, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Granite Boulder / Rock
  S.drawRock = function (ctx, x, y, large = false) {
    ctx.save();
    ctx.translate(x, y);
    const s = large ? 1.35 : 0.82;
    ctx.scale(s, s);
    drawShadow(ctx, 3, 4, 18, 6, 0.22);

    ctx.beginPath();
    ctx.moveTo(-17, 4);
    ctx.lineTo(-13, -10);
    ctx.lineTo(-2, -16);
    ctx.lineTo(12, -11);
    ctx.lineTo(17, 3);
    ctx.lineTo(5, 7);
    ctx.lineTo(-11, 7);
    ctx.closePath();
    ctx.fillStyle = "#5c6b7a";
    ctx.fill();
    ctx.strokeStyle = "#323d47";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Lighter facet
    ctx.beginPath();
    ctx.moveTo(-13, -10);
    ctx.lineTo(-2, -16);
    ctx.lineTo(4, -5);
    ctx.lineTo(-10, -2);
    ctx.closePath();
    ctx.fillStyle = "#8597a8";
    ctx.fill();

    // Snow patch on top
    ctx.beginPath();
    ctx.moveTo(-11, -10);
    ctx.lineTo(-2, -16);
    ctx.lineTo(9, -11);
    ctx.quadraticCurveTo(0, -6, -11, -10);
    ctx.fillStyle = "#f4f9ff";
    ctx.fill();

    ctx.restore();
  };

  // Hop-able Tree Stump
  S.drawStump = function (ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    drawShadow(ctx, 2, 3, 12, 4, 0.2);

    ctx.fillStyle = "#6b442a";
    ctx.strokeStyle = "#3c2414";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.lineTo(-8, -9);
    ctx.lineTo(8, -9);
    ctx.lineTo(10, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Top ring
    ctx.fillStyle = "#c99b6d";
    ctx.beginPath();
    ctx.ellipse(0, -9, 8, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Snow puff
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(-2, -10, 5.5, 2.3, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Snow Mogul / Bump
  S.drawMogul = function (ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(128, 172, 214, 0.42)";
    ctx.beginPath();
    ctx.ellipse(0, 3, 21, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(-2, 0, 17, 6, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(107, 154, 198, 0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 2, 16, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.restore();
  };

  // Classic SkiFree Rainbow Ramp & Skeikampen Big Air Kicker
  S.drawRainbowRamp = function (ctx, x, y, big = false) {
    ctx.save();
    ctx.translate(x, y);
    const w = big ? 64 : 44;
    const h = big ? 20 : 14;
    const colors = ["#e63946", "#f77f00", "#ffd166", "#2ec4b6", "#3a86ff"];

    drawShadow(ctx, 0, h * 0.5 + 4, w * 0.54, 6, 0.24);

    // Side snow banks
    ctx.fillStyle = "#d5e7f7";
    ctx.beginPath();
    ctx.moveTo(-w * 0.56, -h * 0.5);
    ctx.lineTo(-w * 0.5, h * 0.5);
    ctx.lineTo(w * 0.5, h * 0.5);
    ctx.lineTo(w * 0.56, -h * 0.5);
    ctx.closePath();
    ctx.fill();

    // Horizontal rainbow stripes (classic SkiFree style!)
    const stripeH = h / colors.length;
    for (let i = 0; i < colors.length; i++) {
      ctx.fillStyle = colors[i];
      ctx.fillRect(-w * 0.5, -h * 0.5 + i * stripeH, w, stripeH + 0.6);
    }

    // Crisp outline & lip highlight
    ctx.strokeStyle = "#1b314d";
    ctx.lineWidth = 2;
    ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);

    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fillRect(-w * 0.5 + 1, h * 0.5 - 3, w - 2, 2.5);

    if (big) {
      // Terrain park side flags!
      ctx.fillStyle = "#223";
      ctx.fillRect(-w * 0.5 - 3, -h * 0.5 - 18, 2.5, 22);
      ctx.fillRect(w * 0.5 + 1, -h * 0.5 - 18, 2.5, 22);
      ctx.fillStyle = "#ff4d6d";
      ctx.beginPath();
      ctx.moveTo(-w * 0.5 - 1, -h * 0.5 - 18);
      ctx.lineTo(-w * 0.5 + 10, -h * 0.5 - 14);
      ctx.lineTo(-w * 0.5 - 1, -h * 0.5 - 10);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + 3, -h * 0.5 - 18);
      ctx.lineTo(w * 0.5 + 14, -h * 0.5 - 14);
      ctx.lineTo(w * 0.5 + 3, -h * 0.5 - 10);
      ctx.fill();
    }

    ctx.restore();
  };

  // Glistening Blue Ice Speed Patch
  S.drawIcePatch = function (ctx, x, y, rx, ry) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(125, 211, 252, 0.42)";
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0.12, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Specular ice streaks
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.45, -ry * 0.25);
    ctx.lineTo(-rx * 0.05, -ry * 0.5);
    ctx.moveTo(rx * 0.05, ry * 0.3);
    ctx.lineTo(rx * 0.48, ry * 0.02);
    ctx.stroke();
    ctx.restore();
  };

  // Alpine Slalom Gate Pair
  S.drawSlalomGate = function (ctx, x, y, halfW, isRed, passed, t) {
    ctx.save();
    ctx.translate(x, y);
    const poleColor = passed ? "#22c55e" : isRed ? "#e63946" : "#2563eb";
    const flagColor = passed ? "#4ade80" : isRed ? "#ff4d5a" : "#3b82f6";

    // Subtle snow line between gates
    ctx.strokeStyle = passed ? "rgba(34, 197, 94, 0.35)" : "rgba(59, 130, 246, 0.18)";
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-halfW, 0);
    ctx.lineTo(halfW, 0);
    ctx.stroke();
    ctx.setLineDash([]);

    [-halfW, halfW].forEach((px, idx) => {
      drawShadow(ctx, px + 3, 2, 7, 3, 0.2);
      ctx.fillStyle = poleColor;
      ctx.fillRect(px - 2, -34, 4, 36);

      // Fluttering slalom flag pointing inward
      const dir = idx === 0 ? 1 : -1;
      const flutter = Math.sin(t * 8 + idx) * 1.5;
      ctx.fillStyle = flagColor;
      ctx.beginPath();
      ctx.moveTo(px + dir * 2, -33);
      ctx.lineTo(px + dir * 18, -28 + flutter);
      ctx.lineTo(px + dir * 2, -20);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    ctx.restore();
  };

  // Skeikampen Express Chairlift Pylon
  S.drawLiftTower = function (ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    drawShadow(ctx, 8, 5, 22, 8, 0.24);

    // Concrete base with yellow safety pad!
    ctx.fillStyle = "#f59e0b";
    roundRect(ctx, -10, -20, 20, 22, 4);
    ctx.fill();
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Steel tower mast
    ctx.fillStyle = "#475569";
    ctx.fillRect(-5, -92, 10, 74);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(-2, -92, 3, 74);

    // Crossbar & sheave wheels
    ctx.fillStyle = "#334155";
    ctx.fillRect(-36, -95, 72, 6);
    ctx.fillStyle = "#1e293b";
    [-30, -18, 18, 30].forEach((wx) => {
      ctx.beginPath();
      ctx.arc(wx, -92, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  };

  // Overhead Moving Chairlift Seat + Shadow
  S.drawChairlift = function (ctx, x, y, occupied = true) {
    ctx.save();
    // Shadow far below on the snow
    drawShadow(ctx, x + 28, y + 72, 18, 6, 0.13);

    ctx.translate(x, y);
    // Hanger bar
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(0, -4);
    ctx.stroke();

    // Seat bench
    ctx.fillStyle = "#1e3a5f";
    ctx.fillRect(-16, -6, 32, 7);
    ctx.fillStyle = "#e63946";
    ctx.fillRect(-16, -12, 32, 5);

    if (occupied) {
      // Tiny passenger skiers dangling their skis!
      [-7, 6].forEach((px, i) => {
        ctx.fillStyle = i === 0 ? "#ffd166" : "#38bdf8";
        ctx.fillRect(px - 3, -15, 6, 9);
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.arc(px, -18, 3, 0, Math.PI * 2);
        ctx.fill();
        // Little dangling skis
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px - 2, 2);
        ctx.lineTo(px - 4, 10);
        ctx.moveTo(px + 2, 2);
        ctx.lineTo(px, 10);
        ctx.stroke();
      });
    }
    ctx.restore();
  };

  // NPC Novice Skier
  S.drawNpcSkier = function (ctx, x, y, dir, color, t) {
    ctx.save();
    ctx.translate(x, y);
    drawShadow(ctx, 0, 5, 11, 4, 0.2);

    const lean = dir * 0.25;
    ctx.rotate(lean);

    // Snowplow wedge skis
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-7, -2);
    ctx.lineTo(-2, 10);
    ctx.moveTo(7, -2);
    ctx.lineTo(2, 10);
    ctx.stroke();

    // Body
    roundRect(ctx, -7, -14, 14, 14, 4);
    ctx.fillStyle = color;
    ctx.fill();

    // Head & beanie
    ctx.fillStyle = "#ffd6ba";
    ctx.beginPath();
    ctx.arc(0, -19, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(0, -21, 5, Math.PI, Math.PI * 2);
    ctx.fill();

    // Poles waving
    const swing = Math.sin(t * 7) * 2;
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-7, -9);
    ctx.lineTo(-14, 2 + swing);
    ctx.moveTo(7, -9);
    ctx.lineTo(14, 2 - swing);
    ctx.stroke();

    ctx.restore();
  };

  // Carving Snowboarder
  S.drawSnowboarder = function (ctx, x, y, dir, boardColor, t) {
    ctx.save();
    ctx.translate(x, y);
    drawShadow(ctx, 0, 6, 14, 4.5, 0.22);

    // Snowboard
    ctx.save();
    ctx.rotate(dir * 0.45);
    roundRect(ctx, -14, 1, 28, 6, 3);
    ctx.fillStyle = boardColor;
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // Legs & jacket
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-5, -4, 4, 7);
    ctx.fillRect(2, -4, 4, 7);

    roundRect(ctx, -8, -17, 16, 14, 4);
    ctx.fillStyle = "#7c3aed";
    ctx.fill();

    // Arms out for balance
    const bob = Math.sin(t * 6) * 2;
    ctx.strokeStyle = "#7c3aed";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-7, -13);
    ctx.lineTo(-15, -10 + bob);
    ctx.moveTo(7, -13);
    ctx.lineTo(15, -12 - bob);
    ctx.stroke();

    // Helmet & goggles
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(0, -22, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(-4, -23, 8, 3);

    ctx.restore();
  };

  // Friendly Norwegian Husky / Ski Dog (SkiFree tribute!)
  S.drawHusky = function (ctx, x, y, dir, t) {
    ctx.save();
    ctx.translate(x, y);
    drawShadow(ctx, 0, 5, 11, 4, 0.18);
    ctx.scale(dir >= 0 ? 1 : -1, 1);

    const trot = Math.sin(t * 14) * 3;
    // Legs
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(-7 - trot * 0.5, 6);
    ctx.moveTo(5, 0);
    ctx.lineTo(6 + trot * 0.5, 6);
    ctx.stroke();

    // Curled husky tail
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-10, -4, 4, 0.2, Math.PI * 1.4);
    ctx.stroke();

    // Body
    roundRect(ctx, -9, -8, 17, 9, 4);
    ctx.fillStyle = "#64748b";
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(-6, -3, 12, 4);

    // Head + pointy ears
    ctx.fillStyle = "#475569";
    ctx.beginPath();
    ctx.arc(9, -8, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(11, -7, 3, 0, Math.PI * 2);
    ctx.fill();
    // Ears
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.moveTo(6, -11);
    ctx.lineTo(8, -16);
    ctx.lineTo(10, -11);
    ctx.fill();
    // Cute nose & red bandana
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(13, -8, 2, 2);
    ctx.fillStyle = "#e63946";
    ctx.fillRect(4, -6, 4, 3);

    ctx.restore();
  };

  // Hot Cocoa / Boost Pickup
  S.drawCocoa = function (ctx, x, y, t) {
    ctx.save();
    const hover = Math.sin(t * 5) * 3.5;
    ctx.translate(x, y + hover);

    // Warm golden glow
    const grad = ctx.createRadialGradient(0, -6, 2, 0, -6, 20);
    grad.addColorStop(0, "rgba(255, 209, 102, 0.65)");
    grad.addColorStop(1, "rgba(255, 209, 102, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -6, 20, 0, Math.PI * 2);
    ctx.fill();

    // Mug handle
    ctx.strokeStyle = "#e63946";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(8, -6, 4, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();

    // Mug body
    roundRect(ctx, -8, -14, 16, 15, 3);
    ctx.fillStyle = "#e63946";
    ctx.fill();
    ctx.strokeStyle = "#7f1d1d";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Nordic stripe on mug
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-7, -8, 14, 3);

    // Cocoa + marshmallow
    ctx.fillStyle = "#5c3317";
    ctx.beginPath();
    ctx.ellipse(0, -13, 6.5, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fffbeb";
    ctx.fillRect(-2.5, -15, 5, 3);

    // Rising steam wisps
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 1.5;
    const s = Math.sin(t * 6) * 2;
    ctx.beginPath();
    ctx.moveTo(-3, -17);
    ctx.quadraticCurveTo(-5 + s, -22, -2, -26);
    ctx.moveTo(3, -17);
    ctx.quadraticCurveTo(5 - s, -22, 2, -26);
    ctx.stroke();

    ctx.restore();
  };

  // OLIVER — Hero Skier!
  // angleIndex: -3 (hard left) .. 0 (straight) .. +3 (hard right)
  S.drawOliver = function (ctx, x, y, state, t) {
    const {
      angleIndex = 0,
      z = 0,
      tucking = false,
      crashed = false,
      trick = "none",
      trickProgress = 0,
      invuln = 0,
    } = state;

    ctx.save();
    // Ground shadow shrinks slightly when high in the air
    const shadowScale = Math.max(0.45, 1 - z / 150);
    drawShadow(ctx, x, y + 6, 13 * shadowScale, 4.5 * shadowScale, 0.26 * shadowScale);

    // Translate up by jump altitude z
    ctx.translate(x, y - z);

    // Blink briefly after recovery
    if (invuln > 0 && Math.floor(t * 16) % 2 === 0 && !crashed) {
      ctx.globalAlpha = 0.65;
    }

    // WIPEOUT / SNOW SPLAT POSE
    if (crashed) {
      // Snow impact mound
      ctx.fillStyle = "#d8eaf9";
      ctx.beginPath();
      ctx.ellipse(0, 4, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Scattered skis in an X
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-18, -8);
      ctx.lineTo(14, 10);
      ctx.moveTo(18, -6);
      ctx.lineTo(-14, 9);
      ctx.stroke();

      // Oliver tumbled upside down / sitting dazed in the snow
      roundRect(ctx, -9, -8, 18, 13, 5);
      ctx.fillStyle = "#e63946";
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-9, -3, 18, 3);

      // Head & crooked goggles
      ctx.fillStyle = "#ffd6ba";
      ctx.beginPath();
      ctx.arc(0, -13, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1d3557";
      ctx.beginPath();
      ctx.arc(0, -15, 6, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.arc(0, -21, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Spinning dizzy stars!
      for (let i = 0; i < 3; i++) {
        const a = t * 7 + (i * Math.PI * 2) / 3;
        const sx = Math.cos(a) * 12;
        const sy = -22 + Math.sin(a) * 4;
        ctx.fillStyle = "#ffd166";
        ctx.beginPath();
        ctx.arc(sx, sy, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // AIRBORNE TRICK TRANSFORMS
    let spreadEagle = false;
    let grabPose = false;
    if (z > 4) {
      if (trick === "spin") {
        ctx.rotate(trickProgress * Math.PI * 2);
      } else if (trick === "flip") {
        ctx.rotate(-trickProgress * Math.PI * 2);
      } else if (trick === "spread") {
        spreadEagle = true;
      } else if (trick === "grab") {
        grabPose = true;
        ctx.rotate(Math.sin(trickProgress * Math.PI) * 0.45);
      }
    }

    // Ski angle geometry based on angleIndex (-3..3)
    const skiRad = [-1.15, -0.68, -0.34, 0, 0.34, 0.68, 1.15][angleIndex + 3] || 0;
    const facing = angleIndex === 0 ? 0 : angleIndex > 0 ? 1 : -1;

    // Speed aura when tucking!
    if (tucking && z <= 4) {
      ctx.strokeStyle = "rgba(103, 232, 249, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, -26);
      ctx.lineTo(-14, -40 - (t * 60) % 10);
      ctx.moveTo(12, -26);
      ctx.lineTo(14, -40 - ((t * 60 + 5) % 10));
      ctx.stroke();
    }

    // Skis
    ctx.save();
    if (spreadEagle) {
      // Iconic spread-eagle V skis!
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 3.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4, -2);
      ctx.lineTo(-16, 12);
      ctx.moveTo(4, -2);
      ctx.lineTo(16, 12);
      ctx.stroke();
    } else if (grabPose) {
      // Crossed X grab skis
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 3.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-12, -4);
      ctx.lineTo(12, 9);
      ctx.moveTo(12, -4);
      ctx.lineTo(-12, 9);
      ctx.stroke();
    } else {
      ctx.rotate(-skiRad);
      const skiLen = tucking ? 15 : 13;
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 3.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4.5, -skiLen * 0.45);
      ctx.lineTo(-4.5, skiLen);
      ctx.moveTo(4.5, -skiLen * 0.45);
      ctx.lineTo(4.5, skiLen);
      ctx.stroke();
      // Gold ski tips
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(-6, skiLen - 2, 3, 3);
      ctx.fillRect(3, skiLen - 2, 3, 3);
    }
    ctx.restore();

    // Boots & navy ski pants
    const crouchY = tucking ? 4 : 0;
    ctx.fillStyle = "#1d3557";
    ctx.fillRect(-6, -6 + crouchY, 5, 9 - crouchY * 0.4);
    ctx.fillRect(1, -6 + crouchY, 5, 9 - crouchY * 0.4);

    // Flowing Norwegian scarf behind Oliver!
    const scarfWave = Math.sin(t * (tucking ? 20 : 12)) * 3;
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -17 + crouchY);
    ctx.quadraticCurveTo(-facing * 8 + scarfWave, -24 + crouchY, -facing * 12 + scarfWave * 1.4, -29 + crouchY);
    ctx.stroke();

    // Torso: Red Norwegian Alpine Jacket with crisp white/navy Nordic chest stripe
    ctx.save();
    ctx.translate(0, crouchY);
    ctx.rotate(facing * 0.14);

    roundRect(ctx, -8, -20, 16, 15, 4);
    ctx.fillStyle = "#e63946";
    ctx.fill();
    ctx.strokeStyle = "#8a1522";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Nordic knit stripe across chest
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-7.2, -14, 14.4, 4);
    ctx.fillStyle = "#1d3557";
    ctx.fillRect(-7.2, -12.8, 14.4, 1.6);

    // Arms & Ski Poles
    ctx.strokeStyle = "#e63946";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    if (spreadEagle) {
      // Arms thrown wide & high!
      ctx.beginPath();
      ctx.moveTo(-7, -16);
      ctx.lineTo(-18, -25);
      ctx.moveTo(7, -16);
      ctx.lineTo(18, -25);
      ctx.stroke();
    } else if (tucking) {
      // Aero tuck poles angled straight back
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-8, -14);
      ctx.lineTo(-14, -28);
      ctx.moveTo(8, -14);
      ctx.lineTo(14, -28);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-7, -16);
      ctx.lineTo(-12, -9);
      ctx.moveTo(7, -16);
      ctx.lineTo(12, -9);
      ctx.stroke();

      // Ski poles
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-12, -9);
      ctx.lineTo(-16 - facing * 2, 4);
      ctx.moveTo(12, -9);
      ctx.lineTo(16 - facing * 2, 4);
      ctx.stroke();
    }

    // Head (with golden-blond hair peek + navy knit helmet/beanie + cyan ski goggles)
    ctx.fillStyle = "#ffd6ba";
    ctx.beginPath();
    ctx.arc(0, -25, 6.2, 0, Math.PI * 2);
    ctx.fill();

    // Hair tuft
    ctx.fillStyle = "#f4b942";
    ctx.fillRect(-5, -28, 10, 3);

    // Navy helmet/beanie with pom-pom
    ctx.fillStyle = "#1d3557";
    ctx.beginPath();
    ctx.arc(0, -27, 6.4, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.arc(0, -34, 2.7, 0, Math.PI * 2);
    ctx.fill();

    // Glossy alpine goggles shifted slightly toward turn direction
    const gx = facing * 1.5;
    roundRect(ctx, -5 + gx, -26.5, 10, 4.2, 2);
    ctx.fillStyle = "#0ea5e9";
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Goggle shine
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(-3.5 + gx, -25.7, 3, 1.4);

    ctx.restore();
    ctx.restore();
  };

  // THE INEVITABLE YETI (Abominable Snowman of Skeikampen!)
  S.drawYeti = function (ctx, x, y, state, t) {
    const { mode = "chase", facing = 1, chompTimer = 0 } = state;
    ctx.save();
    ctx.translate(x, y);

    const bounce =
      mode === "dance"
        ? Math.abs(Math.sin(t * 9)) * 10
        : mode === "chase"
        ? Math.abs(Math.sin(t * 14)) * 5
        : 0;

    drawShadow(ctx, 0, 10, 26, 9, 0.28);
    ctx.translate(0, -bounce);

    const stride = mode === "chase" ? Math.sin(t * 14) : mode === "dance" ? Math.sin(t * 9) : 0;

    // Big shaggy yeti legs
    ctx.fillStyle = "#cbd5e1";
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2.4;

    // Left leg
    roundRect(ctx, -15, -6 + stride * 4, 11, 18, 4);
    ctx.fill();
    ctx.stroke();
    // Right leg
    roundRect(ctx, 4, -6 - stride * 4, 11, 18, 4);
    ctx.fill();
    ctx.stroke();

    // Huge shaggy torso
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.lineTo(-26, -24);
    ctx.lineTo(-20, -44);
    ctx.lineTo(-8, -50);
    ctx.lineTo(8, -50);
    ctx.lineTo(20, -44);
    ctx.lineTo(26, -24);
    ctx.lineTo(22, -4);
    ctx.quadraticCurveTo(0, 3, -22, -4);
    ctx.closePath();
    ctx.fillStyle = "#e2e8f0";
    ctx.fill();
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Shaggy ice-blue chest fur tuft
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.moveTo(-13, -38);
    ctx.lineTo(13, -38);
    ctx.lineTo(16, -16);
    ctx.lineTo(7, -11);
    ctx.lineTo(0, -16);
    ctx.lineTo(-7, -11);
    ctx.lineTo(-16, -16);
    ctx.closePath();
    ctx.fill();

    // Long flailing Yeti arms!
    const armL = mode === "dance" ? -28 + Math.sin(t * 9) * 14 : -24 - stride * 14;
    const armR = mode === "dance" ? -28 - Math.sin(t * 9) * 14 : -24 + stride * 14;

    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";

    if (mode === "chomp") {
      // Holding Oliver up toward mouth!
      ctx.beginPath();
      ctx.moveTo(-20, -34);
      ctx.lineTo(-10, -46);
      ctx.moveTo(20, -34);
      ctx.lineTo(10, -46);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-21, -35);
      ctx.lineTo(-34, armL);
      ctx.moveTo(21, -35);
      ctx.lineTo(34, armR);
      ctx.stroke();

      // Dark outline accents & claws
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-36, armL - 4);
      ctx.lineTo(-39, armL - 9);
      ctx.moveTo(-33, armL - 5);
      ctx.lineTo(-34, armL - 11);
      ctx.moveTo(36, armR - 4);
      ctx.lineTo(39, armR - 9);
      ctx.moveTo(33, armR - 5);
      ctx.lineTo(34, armR - 11);
      ctx.stroke();
    }

    // Yeti Head
    ctx.fillStyle = "#e2e8f0";
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -56, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Spiky crown fur
    ctx.beginPath();
    ctx.moveTo(-9, -68);
    ctx.lineTo(-4, -76);
    ctx.lineTo(1, -69);
    ctx.lineTo(6, -76);
    ctx.lineTo(10, -68);
    ctx.fillStyle = "#f1f5f9";
    ctx.fill();
    ctx.stroke();

    // Face patch
    ctx.fillStyle = "#94a3b8";
    roundRect(ctx, -10, -63, 20, 14, 5);
    ctx.fill();

    // Glowing Yeti eyes!
    const eyeShift = facing * 1.5;
    if (mode === "dance") {
      // Happy squinting arcs!
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-4.5, -58, 3, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(4.5, -58, 3, Math.PI, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#ff2a44";
      ctx.beginPath();
      ctx.arc(-4.5 + eyeShift, -58, 3, 0, Math.PI * 2);
      ctx.arc(4.5 + eyeShift, -58, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(-5.5 + eyeShift, -59, 2, 2);
      ctx.fillRect(3.5 + eyeShift, -59, 2, 2);
      // Fierce brow
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-9, -63);
      ctx.lineTo(-2, -60);
      ctx.moveTo(9, -63);
      ctx.lineTo(2, -60);
      ctx.stroke();
    }

    // Mouth (chomp animation or roaring fangs!)
    const mouthOpen =
      mode === "chomp"
        ? 4 + Math.abs(Math.sin(chompTimer * 18)) * 7
        : mode === "dance"
        ? 5
        : 6 + Math.sin(t * 10) * 1.5;

    ctx.fillStyle = "#7f1d1d";
    roundRect(ctx, -7, -53, 14, mouthOpen, 3);
    ctx.fill();

    // Fangs
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(-5, -53);
    ctx.lineTo(-3, -49);
    ctx.lineTo(-1, -53);
    ctx.moveTo(1, -53);
    ctx.lineTo(3, -49);
    ctx.lineTo(5, -53);
    ctx.fill();

    // During chomp, draw Oliver's little red jacket & skis poking out comically!
    if (mode === "chomp" && chompTimer < 0.75) {
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-18, -50);
      ctx.lineTo(-6, -48);
      ctx.moveTo(18, -51);
      ctx.lineTo(6, -48);
      ctx.stroke();
      ctx.fillStyle = "#e63946";
      ctx.fillRect(-5, -52, 10, 5);
    }

    // Happy toothpick / sparkle during victory jig!
    if (mode === "dance") {
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6, -50);
      ctx.lineTo(14, -47);
      ctx.stroke();
    }

    ctx.restore();
  };

  window.SKEI_SPRITES = S;
})();
