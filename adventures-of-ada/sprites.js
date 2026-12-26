// Crisp pixel-art sprites pre-rendered onto offscreen canvases
(function () {
  function makeSprite(rows, palette) {
    const h = rows.length;
    const w = rows[0].length;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x];
        if (ch === "." || ch === " ") continue;
        const col = palette[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }

  // Ada's color palette — 13-year-old with gorgeous flowing auburn hair!
  const adaPal = {
    h: "#7a2815", // deep auburn shadow
    a: "#b84422", // vibrant auburn base
    b: "#e2733b", // sunlit copper auburn highlight
    r: "#5eead4", // teal hair ribbon / clip
    s: "#ffd6ba", // warm skin
    p: "#f4a4a4", // rosy cheek
    e: "#2b1d2e", // expressive eyes
    w: "#ffffff", // eye glint / shoe stripe
    u: "#6d4aff", // starry purple hoodie
    v: "#8b6eff", // hoodie highlight
    g: "#ffd166", // tiny star on hoodie
    d: "#2d6a9f", // denim shorts
    t: "#2dd4bf", // teal sneakers
    k: "#1e1b2e", // dark outline/sole
  };

  // 16x22 pixel art Ada frames (facing right)
  const adaIdle = makeSprite([
    "....hhhaa.......",
    "...habbbah......",
    "..habbbaabh.....",
    ".hababrrbbah....",
    ".habsssssabh....",
    ".hassewsewah....",
    ".habsppsssbh....",
    "..hhassssah.....",
    "..habbuubbh.....",
    ".habbuugubh.....",
    ".ha.uvuuuv.h....",
    ".h..uvuuuv..s...",
    "....uuuuuu......",
    "....uuvuuu......",
    "....dddddd......",
    "....dd..dd......",
    "....ss..ss......",
    "....ss..ss......",
    "...ttt..ttt.....",
    "...www..www.....",
    "...kkk..kkk.....",
    "................",
  ], adaPal);

  const adaRun1 = makeSprite([
    "....hhhaa.......",
    "...habbbah......",
    "..habbbaabh.....",
    "hhababrrbbah....",
    "habasssssabh....",
    ".hassewsewah....",
    ".habsppsssbh....",
    "..hhassssah.....",
    "...abbuubbh.....",
    "..aabbugubh.....",
    ".h..uvuuuvs.....",
    "....uuuuuu......",
    "....uuvuuu......",
    "....dddddd......",
    "...dd...ddd.....",
    "..ss.....ss.....",
    "..tt......ss....",
    "..ww......tt....",
    "..kk......ww....",
    "..........kk....",
    "................",
    "................",
  ], adaPal);

  const adaRun2 = makeSprite([
    "....hhhaa.......",
    "...habbbah......",
    ".hhabbbaabh.....",
    "habbabrrbbah....",
    ".habsssssabh....",
    ".hassewsewah....",
    ".habsppsssbh....",
    "..hhassssah.....",
    "...abbuubbh.....",
    "..aabbugubh.....",
    "....uvuuuv......",
    "...suuuuuu......",
    "....uuvuuu......",
    "....dddddd......",
    "....dd..dd......",
    ".....ss..ss.....",
    ".....tt..tt.....",
    ".....ww..ww.....",
    ".....kk..kk.....",
    "................",
    "................",
    "................",
  ], adaPal);

  const adaJump = makeSprite([
    "...hhhhaa.......",
    "..habbbbah......",
    ".habbbbaabh.....",
    "habbabrrbbah....",
    ".habsssssabh....",
    ".hassewsewah....",
    ".habsppsssbh..s.",
    "..hhassssah..u..",
    "..habbuubbh.u...",
    ".habbuugubuu....",
    ".h..uvuuuv......",
    "....uuuuuu......",
    "....uuvuuu......",
    "....dddddd......",
    "...dd...ddd.....",
    "..ss.....ss.....",
    "..tt.....tt.....",
    "..ww.....ww.....",
    "..kk.....kk.....",
    "................",
    "................",
    "................",
  ], adaPal);

  const adaDash = makeSprite([
    ".....hhhaa......",
    "..hhhabbbah.....",
    "hhabbbbbaabh....",
    "abbababrbbah....",
    "..habsssssabh...",
    "..hassewsewah...",
    "...absppsssbh...",
    "...hhassssah....",
    "....abbuubbh....",
    "...aabbugubhss..",
    "...h.uvuuuvu....",
    ".....uuuuuu.....",
    "....uddddd......",
    "...ddd...dd.....",
    "..ss......ss....",
    "..tt......tt....",
    "..ww......ww....",
    "..kk......kk....",
    "................",
    "................",
    "................",
    "................",
  ], adaPal);

  // Sir Reginald Tootsalot — fluffy miniature cloud-unicorn companion!
  const uniPal = {
    w: "#ffffff",
    c: "#f0e6ff",
    p: "#ff85c8", // pink mane/tail
    b: "#74e8ff", // cyan mane streak
    y: "#ffe066", // horn gold
    g: "#f59e0b", // horn shadow
    k: "#2a1b3d", // eye
    h: "#c084fc", // tiny hooves
  };

  const unicorn1 = makeSprite([
    "...........y....",
    "..........gy....",
    ".........wwy....",
    ".......ppwwww...",
    "......pbbwwkw...",
    "......ppwwwww...",
    "...wwwppwwww....",
    "..bwwwwwwww.....",
    ".ppwwwwwwww.....",
    "pbbwwwwwwww.....",
    ".p.wwwwwwww.....",
    "...w.w..w.w.....",
    "...h.h..h.h.....",
  ], uniPal);

  const unicorn2 = makeSprite([
    "...........y....",
    "..........gy....",
    ".........wwy....",
    ".......ppwwww...",
    "......pbbwwkw...",
    "......ppwwwww...",
    "...wwwppwwww....",
    ".pwwwwwwwww.....",
    "pbbwwwwwwww.....",
    ".ppwwwwwwww.....",
    "...wwwwwwww.....",
    "..w..w..w..w....",
    "..h..h..h..h....",
  ], uniPal);

  // Grumpy Turnip enemy (14x14)
  const turnipPal = {
    g: "#4ade80",
    d: "#16a34a",
    p: "#a855f7",
    l: "#d8b4fe",
    w: "#fef3c7",
    k: "#1e1b2e",
    r: "#ef4444",
  };
  const turnip1 = makeSprite([
    "....g..d..g...",
    ".....gdgdg....",
    "......ddd.....",
    "....ppppppp...",
    "...pllppplpp..",
    "..ppwkpppkupp.".replace("u", "w"),
    "..ppkkpppkpp..",
    "..pprrrrrrpp..",
    "...pwwwwwwp...",
    "...wwwwwwww...",
    "....wwwwww....",
    ".....w..w.....",
    "....k....k....",
    "..............",
  ], turnipPal);

  const turnip2 = makeSprite([
    "...g...d...g..",
    "....gdgdgdg...",
    "......ddd.....",
    "....ppppppp...",
    "...pllppplpp..",
    "..ppwkpppkwwp.".replace("ww", "wp"),
    "..ppkkpppkpp..",
    "..pprrrrrrpp..",
    "...pwwwwwwp...",
    "...wwwwwwww...",
    "....wwwwww....",
    "....w....w....",
    "...k......k...",
    "..............",
  ], turnipPal);

  // Sarcastic Bee (14x12)
  const beePal = {
    w: "#e0f2fe",
    y: "#facc15",
    k: "#1e1b2e",
    s: "#f97316",
  };
  const bee1 = makeSprite([
    "....ww..ww....",
    "...wwwwwwww...",
    "....ww..ww....",
    "...yyyyyyyy...",
    "..ykkykkykky..",
    ".kkyykyykkyyk.",
    "..yyyykkyyyy..",
    "..kkyyyyyykk..",
    "...yyyyyyyy...",
    "s...kk..kk....",
    "..............",
    "..............",
  ], beePal);

  const bee2 = makeSprite([
    "..............",
    "...ww....ww...",
    "..wwww..wwww..",
    "...yyyyyyyy...",
    "..ykkykkykky..",
    ".kkyykyykkyyk.",
    "..yyyykkyyyy..",
    "..kkyyyyyykk..",
    "...yyyyyyyy...",
    "s...kk..kk....",
    "..............",
    "..............",
  ], beePal);

  // Disco Penguin with sunglasses (14x16)
  const pengPal = {
    k: "#1e293b",
    b: "#334155",
    w: "#f8fafc",
    g: "#ff4ecd", // hot pink disco glasses!
    c: "#38bdf8",
    o: "#fb923c",
    y: "#fde047",
  };
  const penguin1 = makeSprite([
    "....kkkkkk....",
    "...kbbbbbbk...",
    "...kggggggk...",
    "...kgckkcgk...",
    "...kkoooook...",
    "..kkwwwwwwkk..",
    ".kbkwwwwwwkbk.",
    ".kbkwwwwwwkbk.",
    ".k.kwwwwwwk.k.",
    "...kwwwwwwk...",
    "...kwwwwwwk...",
    "....kwwwwk....",
    "....oo..oo....",
    "...ooo..ooo...",
    "..............",
    "..............",
  ], pengPal);

  const penguin2 = makeSprite([
    "....kkkkkk....",
    "...kbbbbbbk...",
    "...kggggggk...",
    "...kgckkcgk...",
    "...kkoooook...",
    ".kbkwwwwwwkbk.",
    ".k.kwwwwwwk.k.",
    "...kwwwwwwk...",
    "...kwwwwwwk...",
    "...kwwwwwwk...",
    "...kwwwwwwk...",
    "....kwwwwk....",
    "...ooo..oo....",
    "..oooo...oo...",
    "..............",
    "..............",
  ], pengPal);

  // Kazoo Ghost (14x15)
  const ghostPal = {
    w: "#f0fdfa",
    c: "#99f6e4",
    k: "#134e4a",
    y: "#fbbf24", // golden kazoo!
    p: "#f472b6",
  };
  const ghost = makeSprite([
    "....wwwwww....",
    "...wwccccww...",
    "..wwwwwwwwww..",
    "..wwkkwwkkww..",
    "..wpwwwwwwpw..",
    ".yywwkkkkww...",
    "yyyyywwwwww...",
    "..wwwwwwwwww..",
    "..wwwwwwwwww..",
    "..wwwwwwwwww..",
    "..ww.wwww.ww..",
    "..w...ww...w..",
    "..............",
    "..............",
    "..............",
  ], ghostPal);

  // Grand Duke Broccoli IV — Boss! (26x26)
  const brocPal = {
    g: "#22c55e",
    l: "#86efac",
    d: "#15803d",
    s: "#a3e635",
    t: "#65a30d",
    y: "#ffd166", // royal crown & monocle
    r: "#ef4444", // velvet cape & jewel
    w: "#ffffff",
    k: "#1e1b2e",
    m: "#bae6fd", // monocle glass
  };
  const broccoli = makeSprite([
    "..........y..y..y.........",
    "..........yyryyyy.........",
    "..........yyyyyyy.........",
    "......ggggllgggllgggg.....",
    "....ggllgggggllggggllgg...",
    "...glggggggdggggggdggglg..",
    "..ggdggggggdggggggdggggg..",
    "..gggggggggggggggggggggg..",
    "...ggdggggggdggggggdggg...",
    "....ggllssssssssssllgg....",
    "......sswkkssymmmys.......",
    "......sswkkssymkmyss......",
    "......sssssssyyyyyss......",
    "......ssskkkkkkkksss......",
    ".....rrssttttttttssrr.....",
    "....rrrssttttttttssrrr....",
    "...rrrrssttttttttssrrrr...",
    "...rrrr.stttttttts.rrrr...",
    "..rrrr..stttttttts..rrrr..",
    "..rrrr..stttttttts..rrrr..",
    "........sss....sss........",
    ".......tttt....tttt.......",
    "......kkkkk....kkkkk......",
    "......kkkkk....kkkkk......",
    "..........................",
    "..........................",
  ], brocPal);

  // Sentient Crouton projectile (10x10)
  const crouton = makeSprite([
    "..bbbbbb..",
    ".bllbbllb.",
    "bbwkbbkwbb",
    "bbkkbbkkbb",
    "bbyyyyyybb",
    "bbykkyyybb",
    "bbbbbbbbbb",
    ".bdddddd..",
    "..dddddd..",
    "..........",
  ], {
    b: "#d97706",
    l: "#fcd34d",
    d: "#92400e",
    w: "#fffbeb",
    k: "#1e1b2e",
    y: "#fef08a",
  });

  // Glittery Pickle Star (12x12)
  const pickleStar = makeSprite([
    ".....yy.....",
    "....ygly....",
    ".yyygggyyy..",
    "..ygwgggy...",
    "...gllgg....",
    "..ygdgkgy...",
    "..ygglggy...",
    ".yy.ggg.yy..",
    ".....g......",
    "............",
    "............",
    "............",
  ], {
    y: "#fef08a",
    g: "#4ade80",
    l: "#bbf7d0",
    d: "#15803d",
    w: "#ffffff",
    k: "#166534",
  });

  // Suspicious Glitter Bean (10x10)
  const glitterBean = makeSprite([
    "...pppp...",
    "..pwwppp..",
    ".ppwwbppp.",
    ".ppbbbbpp.",
    ".pppccppp.",
    "..ppccpp..",
    "...pppp...",
    "....y.....",
    "...yyy....",
    "....y.....",
  ], {
    p: "#e879f9",
    b: "#38bdf8",
    c: "#a855f7",
    w: "#ffffff",
    y: "#fde047",
  });

  // Golden Rubber Duck (14x13)
  const duck = makeSprite([
    ".....yyyy.....",
    "....yyyyyy....",
    "...yyywkyy....",
    "..ooyyyyyy....",
    "..oooyyyyy....",
    "....yyyyyy..y.",
    "...yyylllyyyy.",
    "..yyyllllyyyy.",
    "..yyyyyyyyyyy.",
    "...yyyyyyyyy..",
    "....ggggggg...",
    "..............",
    "..............",
  ], {
    y: "#fde047",
    l: "#fef9c3",
    g: "#eab308",
    o: "#fb923c",
    w: "#ffffff",
    k: "#1e1b2e",
  });

  // Heart Cupcake (12x12)
  const cupcake = makeSprite([
    ".....rr.....",
    "...rpppppr..",
    "..ppwppwppp.",
    ".pppppppppp.",
    ".ppwwpppppp.",
    "..cccccccc..",
    "..cbcbcbcb..",
    "...cbcbcb...",
    "...cbcbcb...",
    "....cccc....",
    "............",
    "............",
  ], {
    r: "#ef4444",
    p: "#ff85c8",
    w: "#ffffff",
    c: "#fbbf24",
    b: "#d97706",
  });

  // Golden Waffle of Gravity (18x18)
  const waffle = makeSprite([
    "....yyyyyyyyyy....",
    "..yyggyyyyyyggyy..",
    ".yggllggggggllggy.",
    ".yglgygylgygylggy.",
    "yyggggggggggggggyy",
    "yylgygylgygylgygyy",
    "yyggggggggggggggyy",
    "yylgygylgygylgygyy",
    "yyggggggggggggggyy",
    ".yglgygylgygylggy.",
    ".yggllggggggllggy.",
    "..yyggyyyyyyggyy..",
    "....yyyyyyyyyy....",
    "......y....y......",
    ".....yyy..yyy.....",
    "......y....y......",
    "..................",
    "..................",
  ], {
    y: "#fde047",
    g: "#f59e0b",
    l: "#fef9c3",
  });

  window.ADA_SPRITES = {
    adaIdle,
    adaRun1,
    adaRun2,
    adaJump,
    adaDash,
    unicorn1,
    unicorn2,
    turnip1,
    turnip2,
    bee1,
    bee2,
    penguin1,
    penguin2,
    ghost,
    broccoli,
    crouton,
    pickleStar,
    glitterBean,
    duck,
    cupcake,
    waffle,
  };
})();
