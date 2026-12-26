// Handcrafted levels for The Adventures of Ada
(function () {
  function starArc(cx, cy, count, rx, ry) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const x = cx - rx + t * rx * 2;
      const y = cy - Math.sin(t * Math.PI) * ry;
      out.push({ x: Math.round(x), y: Math.round(y), type: "pickle" });
    }
    return out;
  }

  function starRow(x, y, count, gap = 20) {
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push({ x: x + i * gap, y, type: "pickle" });
    }
    return out;
  }

  const LEVELS = [
    // =========================================================================
    // LEVEL 1: Glitter-Bog Meadow
    // =========================================================================
    {
      id: 1,
      name: "Glitter-Bog Meadow",
      music: "meadow",
      theme: "meadow",
      width: 2260,
      height: 270,
      storyTitle: "Chapter 1: Tuesday, 4:07 PM",
      storyLines: [
        "Grand Duke Broccoli IV stole the Golden Waffle",
        "of Gravity because he hates falling down stairs.",
        "Sir Reginald Tootsalot ate a glittery turnip.",
        "Use Rainbow Fart Dash [SHIFT / X] to soar!"
      ],
      spawn: { x: 40, y: 180 },
      checkpoint: { x: 1090, y: 168 },
      portal: { x: 2150, y: 170, label: "BAGEL PORTAL" },
      platforms: [
        // Starting meadow
        { x: 0, y: 220, w: 340, h: 60, kind: "grass" },
        { x: 190, y: 172, w: 72, h: 14, kind: "cheese" },
        // Small gap + toadstool jump
        { x: 380, y: 220, w: 230, h: 60, kind: "grass" },
        { x: 455, y: 178, w: 80, h: 14, kind: "cheese" },
        { x: 545, y: 136, w: 68, h: 14, kind: "cheese" },
        // Wide fart-dash canyon with clouds
        { x: 655, y: 210, w: 120, h: 70, kind: "grass" },
        { x: 825, y: 185, w: 88, h: 14, kind: "cheese" },
        { x: 960, y: 210, w: 250, h: 70, kind: "grass" },
        // Elevated duck perch
        { x: 970, y: 122, w: 68, h: 14, kind: "cloud" },
        // Stepping cheese bridges
        { x: 1255, y: 190, w: 96, h: 14, kind: "cheese" },
        { x: 1390, y: 162, w: 88, h: 14, kind: "cheese" },
        { x: 1520, y: 215, w: 260, h: 65, kind: "grass" },
        { x: 1610, y: 155, w: 80, h: 14, kind: "cheese" },
        // Final sprint to Toasted Bagel Portal
        { x: 1830, y: 196, w: 110, h: 14, kind: "cloud" },
        { x: 1990, y: 220, w: 270, h: 60, kind: "grass" },
      ],
      bouncers: [
        { x: 412, y: 210, w: 24, h: 10, power: -335 },
        { x: 1560, y: 205, w: 24, h: 10, power: -345 },
      ],
      enemies: [
        { type: "turnip", x: 260, y: 206, minX: 160, maxX: 320, speed: 34 },
        { type: "turnip", x: 490, y: 206, minX: 430, maxX: 590, speed: 38 },
        { type: "bee", x: 760, y: 150, minX: 670, maxX: 840, speed: 46, phase: 0 },
        { type: "turnip", x: 1140, y: 196, minX: 1030, maxX: 1190, speed: 42 },
        { type: "bee", x: 1340, y: 128, minX: 1250, maxX: 1440, speed: 52, phase: 1.4 },
        { type: "turnip", x: 1670, y: 201, minX: 1590, maxX: 1755, speed: 44 },
        { type: "bee", x: 1900, y: 140, minX: 1810, maxX: 1990, speed: 55, phase: 0.8 },
      ],
      collectibles: [
        ...starRow(120, 194, 4, 22),
        ...starArc(226, 150, 3, 24, 14),
        ...starArc(360, 185, 3, 30, 26),
        ...starRow(468, 156, 3, 22),
        { x: 572, y: 114, type: "bean" },
        ...starArc(800, 165, 5, 55, 34),
        // Secret Golden Rubber Duck #1
        { x: 998, y: 98, type: "duck" },
        ...starRow(1120, 184, 3, 24),
        ...starArc(1302, 166, 3, 28, 18),
        ...starArc(1432, 136, 3, 28, 18),
        { x: 1644, y: 132, type: "cupcake" },
        ...starRow(1545, 190, 2, 24),
        ...starArc(1885, 170, 4, 42, 26),
        ...starRow(2040, 194, 4, 22),
      ],
      signs: [
        { x: 88, y: 200, text: "BEWARE: SARCASM" },
        { x: 690, y: 190, text: "SHIFT = TOOT!" },
        { x: 1030, y: 190, text: "FLAMINGO SAVED" },
        { x: 2065, y: 200, text: "BAGEL PORTAL ->" },
      ],
    },

    // =========================================================================
    // LEVEL 2: The Disco-Penguin Glaciers
    // =========================================================================
    {
      id: 2,
      name: "Disco-Penguin Glaciers",
      music: "disco",
      theme: "disco",
      width: 2420,
      height: 270,
      storyTitle: "Chapter 2: The Gravity Tax",
      storyLines: [
        "Disco Penguins raised the gravity tax to 400%",
        "and replaced every sidewalk with slippery ice.",
        "Good news: Sir Tootsalot's farts are tax-exempt.",
        "Bonk the sunglasses penguins to keep boogying!"
      ],
      spawn: { x: 40, y: 180 },
      checkpoint: { x: 1180, y: 168 },
      portal: { x: 2305, y: 162, label: "DISCO PORTAL" },
      platforms: [
        { x: 0, y: 220, w: 300, h: 60, kind: "ice" },
        { x: 220, y: 168, w: 90, h: 14, kind: "wafer" },
        { x: 350, y: 214, w: 220, h: 66, kind: "ice" },
        { x: 430, y: 146, w: 80, h: 14, kind: "wafer" },
        { x: 620, y: 194, w: 130, h: 14, kind: "wafer" },
        { x: 800, y: 164, w: 110, h: 14, kind: "wafer" },
        { x: 960, y: 210, w: 300, h: 70, kind: "ice" },
        { x: 1045, y: 132, w: 84, h: 14, kind: "cloud" },
        // Mid-air neon gauntlet
        { x: 1310, y: 188, w: 110, h: 14, kind: "wafer" },
        { x: 1475, y: 212, w: 200, h: 68, kind: "ice" },
        { x: 1560, y: 140, w: 72, h: 14, kind: "wafer" },
        { x: 1730, y: 180, w: 120, h: 14, kind: "wafer" },
        { x: 1900, y: 150, w: 110, h: 14, kind: "wafer" },
        // Secret perch
        { x: 1815, y: 96, w: 72, h: 14, kind: "cloud" },
        { x: 2060, y: 212, w: 360, h: 68, kind: "ice" },
      ],
      bouncers: [
        { x: 374, y: 204, w: 24, h: 10, power: -350 },
        { x: 1500, y: 202, w: 24, h: 10, power: -350 },
        { x: 1775, y: 170, w: 24, h: 10, power: -325 },
      ],
      enemies: [
        { type: "penguin", x: 210, y: 204, minX: 110, maxX: 280, speed: 46 },
        { type: "penguin", x: 470, y: 198, minX: 390, maxX: 550, speed: 54 },
        { type: "ghost", x: 700, y: 140, minX: 610, maxX: 810, speed: 48, phase: 0.3 },
        { type: "penguin", x: 1100, y: 194, minX: 990, maxX: 1230, speed: 58 },
        { type: "ghost", x: 1380, y: 135, minX: 1290, maxX: 1470, speed: 56, phase: 1.7 },
        { type: "penguin", x: 1580, y: 196, minX: 1525, maxX: 1650, speed: 52 },
        { type: "ghost", x: 1960, y: 118, minX: 1860, maxX: 2040, speed: 60, phase: 2.2 },
        { type: "penguin", x: 2190, y: 196, minX: 2090, maxX: 2265, speed: 62 },
      ],
      collectibles: [
        ...starRow(125, 194, 4, 22),
        ...starArc(265, 142, 3, 24, 16),
        ...starArc(470, 122, 3, 28, 16),
        { x: 678, y: 170, type: "bean" },
        ...starArc(775, 145, 4, 44, 28),
        { x: 1082, y: 108, type: "cupcake" },
        ...starRow(1010, 184, 3, 24),
        ...starArc(1365, 164, 3, 30, 20),
        { x: 1590, y: 116, type: "bean" },
        ...starArc(1685, 160, 4, 42, 26),
        // Secret Golden Rubber Duck #2
        { x: 1845, y: 74, type: "duck" },
        ...starArc(1955, 124, 3, 28, 18),
        ...starRow(2110, 186, 5, 22),
      ],
      signs: [
        { x: 92, y: 200, text: "SLIPPERY BOOGIE" },
        { x: 1120, y: 190, text: "NO TAX ON TOOTS" },
        { x: 2210, y: 192, text: "WAFFLE PALACE ->" },
      ],
    },

    // =========================================================================
    // LEVEL 3: The Waffle Palace (Final Showdown!)
    // =========================================================================
    {
      id: 3,
      name: "The Waffle Palace",
      music: "waffle",
      theme: "waffle",
      width: 1760,
      height: 270,
      storyTitle: "Chapter 3: Syrup & Destiny",
      storyLines: [
        "At last! The crispy halls of the Waffle Palace!",
        "Grand Duke Broccoli IV awaits in his throne room",
        "armed with sentient croutons and bad posture.",
        "Stomp or Fart-Dash him 5 times to win!"
      ],
      spawn: { x: 40, y: 180 },
      checkpoint: { x: 980, y: 168 },
      portal: null, // Unlocked after defeating Grand Duke Broccoli IV!
      bossArenaX: 1180,
      platforms: [
        { x: 0, y: 220, w: 280, h: 60, kind: "waffle" },
        { x: 330, y: 194, w: 120, h: 14, kind: "waffle" },
        { x: 500, y: 168, w: 120, h: 14, kind: "waffle" },
        { x: 670, y: 210, w: 240, h: 70, kind: "waffle" },
        // Secret rubber duck balcony
        { x: 730, y: 120, w: 72, h: 14, kind: "cloud" },
        // Final approach bridge
        { x: 950, y: 214, w: 220, h: 66, kind: "waffle" },
        // Grand Duke Broccoli IV Boss Arena
        { x: 1170, y: 214, w: 590, h: 66, kind: "waffle" },
        // Tactical waffle ledges inside arena
        { x: 1255, y: 158, w: 80, h: 12, kind: "cloud" },
        { x: 1425, y: 132, w: 90, h: 12, kind: "cloud" },
        { x: 1595, y: 158, w: 80, h: 12, kind: "cloud" },
      ],
      bouncers: [
        { x: 700, y: 200, w: 24, h: 10, power: -345 },
        { x: 1205, y: 204, w: 24, h: 10, power: -335 },
        { x: 1700, y: 204, w: 24, h: 10, power: -335 },
      ],
      enemies: [
        { type: "turnip", x: 200, y: 206, minX: 110, maxX: 260, speed: 46 },
        { type: "bee", x: 430, y: 142, minX: 340, maxX: 540, speed: 54, phase: 0.4 },
        { type: "penguin", x: 800, y: 194, minX: 720, maxX: 890, speed: 56 },
        { type: "ghost", x: 1040, y: 145, minX: 960, maxX: 1120, speed: 50, phase: 1.1 },
      ],
      boss: {
        x: 1540,
        y: 188,
        hp: 5,
        maxHp: 5,
        minX: 1265,
        maxX: 1680,
      },
      collectibles: [
        ...starRow(110, 194, 3, 24),
        ...starArc(390, 168, 4, 42, 22),
        ...starArc(560, 142, 4, 42, 22),
        // Secret Golden Rubber Duck #3
        { x: 760, y: 96, type: "duck" },
        { x: 855, y: 184, type: "cupcake" },
        { x: 1060, y: 186, type: "bean" },
        ...starRow(1275, 134, 2, 34),
        ...starRow(1450, 108, 2, 34),
        ...starRow(1615, 134, 2, 34),
      ],
      signs: [
        { x: 88, y: 200, text: "MM.. SYRUP!" },
        { x: 1020, y: 194, text: "BOSS AHEAD!" },
      ],
    },
  ];

  window.ADA_LEVELS = LEVELS;
})();
