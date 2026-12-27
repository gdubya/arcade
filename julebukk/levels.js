// Hyttefelt layout, authentic Norwegian Christmas carols & gift prize catalog
(function () {
  "use strict";

  const NOTE_SEMITONES = {
    C: 0,
    "C#": 1,
    Db: 1,
    D: 2,
    "D#": 3,
    Eb: 3,
    E: 4,
    F: 5,
    "F#": 6,
    Gb: 6,
    G: 7,
    "G#": 8,
    Ab: 8,
    A: 9,
    "A#": 10,
    Bb: 10,
    B: 11,
  };

  function noteHz(pitch) {
    const m = /^([A-G](?:#|b)?)(\d)$/.exec(pitch);
    if (!m) return 440;
    const semi = NOTE_SEMITONES[m[1]];
    const oct = Number(m[2]);
    const midi = (oct + 1) * 12 + semi;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function makeCarol(def) {
    const beatSec = 60 / def.bpm;
    const notes = def.notes.map((n, idx) => ({
      index: idx,
      beat: n[0],
      time: n[0] * beatSec,
      lane: n[1], // 0: Left, 1: Down, 2: Up, 3: Right
      pitch: n[2],
      freq: noteHz(n[2]),
      lyric: n[3] || "♪",
      dur: (n[4] || 0.9) * beatSec,
    }));
    const last = notes[notes.length - 1];
    return {
      id: def.id,
      title: def.title,
      subtitle: def.subtitle,
      bpm: def.bpm,
      beatSec,
      bassHz: noteHz(def.bassRoot || "C3"),
       bassFifthHz: noteHz(def.bassFifth || "G2"),
      totalDuration: (last ? last.time : 8) + beatSec * 2.4,
      notes,
    };
  }

  const CAROLS = {
    pa_laven: makeCarol({
      id: "pa_laven",
      title: "På låven sitter nissen",
      subtitle: "Margrethe Munthe (1911)",
      bpm: 120,
      bassRoot: "G2",
      bassFifth: "D3",
      notes: [
        [0, 0, "D4", "På"],
        [1, 1, "G4", "lå-"],
        [2, 1, "G4", "ven"],
        [3, 2, "A4", "sit-"],
        [4, 2, "A4", "ter"],
        [5, 3, "B4", "nis-"],
        [6, 1, "G4", "sen"],
        [7.5, 2, "B4", "med sin"],
        [8.5, 3, "C5", "ju-"],
        [9.5, 2, "B4", "le-"],
        [10.5, 1, "A4", "grøt,"],
        [12, 3, "D5", "så"],
        [13, 2, "B4", "god"],
        [14, 3, "C5", "og"],
        [15, 1, "A4", "søt,"],
        [16.5, 2, "B4", "så"],
        [17.5, 1, "A4", "god"],
        [18.5, 0, "F#4", "og"],
        [19.5, 1, "G4", "søt!", 1.5],
      ],
    }),

    bjelleklang: makeCarol({
      id: "bjelleklang",
      title: "Bjelleklang",
      subtitle: "Norsk juleklassiker",
      bpm: 128,
      bassRoot: "C3",
      bassFifth: "G2",
      notes: [
        [0, 1, "E4", "Bjel-"],
        [1, 1, "E4", "le-"],
        [2, 1, "E4", "klang,", 1.4],
        [4, 1, "E4", "bjel-"],
        [5, 1, "E4", "le-"],
        [6, 1, "E4", "klang,", 1.4],
        [8, 1, "E4", "o-"],
        [9, 3, "G4", "ver"],
        [10, 0, "C4", "skog"],
        [11, 1, "D4", "og"],
        [12, 2, "E4", "hei!", 1.5],
        [14, 2, "F4", "Hør på"],
        [15, 2, "F4", "bjel-le-"],
        [16, 1, "E4", "klan-gen"],
        [17, 1, "E4", "vår,"],
        [18, 3, "G4", "nå er"],
        [19, 3, "G4", "det"],
        [20, 2, "F4", "jul"],
        [21, 1, "D4", "hos"],
        [22, 0, "C4", "meg!", 1.6],
      ],
    }),

    musevisa: makeCarol({
      id: "musevisa",
      title: "Musevisa",
      subtitle: "Alf Prøysen (1946)",
      bpm: 124,
      bassRoot: "C3",
      bassFifth: "G2",
      notes: [
        [0, 0, "C4", "Hei-"],
        [1, 1, "E4", "sann"],
        [2, 2, "G4", "og"],
        [3, 3, "C5", "hopp-sann"],
        [4.5, 2, "A4", "og"],
        [5.5, 2, "G4", "fal-le-"],
        [6.5, 1, "E4", "ral-le-"],
        [7.5, 2, "G4", "ra!", 1.4],
        [9.5, 1, "F4", "På ju-"],
        [10.5, 3, "A4", "le-kvel-"],
        [11.5, 2, "G4", "den skal"],
        [12.5, 1, "F4", "vi ha"],
        [13.5, 1, "E4", "det"],
        [14.5, 2, "G4", "rik-tig"],
        [15.5, 1, "D4", "rik-tig"],
        [16.5, 0, "C4", "bra!", 1.6],
      ],
    }),

    sjo_og_land: makeCarol({
      id: "sjo_og_land",
      title: "Jeg gikk meg over sjø og land",
      subtitle: "Tradisjonell juletregang",
      bpm: 120,
      bassRoot: "F2",
      bassFifth: "C3",
      notes: [
        [0, 0, "C4", "Jeg"],
        [1, 1, "F4", "gikk"],
        [2, 1, "F4", "meg"],
        [3, 2, "G4", "o-"],
        [4, 2, "G4", "ver"],
        [5, 3, "A4", "sjø"],
        [6, 1, "F4", "og"],
        [7, 1, "F4", "land,"],
        [8.5, 2, "A4", "der"],
        [9.5, 3, "C5", "møt-"],
        [10.5, 3, "C5", "te"],
        [11.5, 2, "Bb4", "jeg"],
        [12.5, 2, "A4", "en"],
        [13.5, 1, "G4", "gam-mel"],
        [14.5, 1, "G4", "mann,"],
        [16, 3, "A4", "han"],
        [17, 2, "G4", "spur-te"],
        [18, 0, "E4", "hvor"],
        [19, 1, "F4", "jeg bor!", 1.5],
      ],
    }),

    himmel_bla: makeCarol({
      id: "himmel_bla",
      title: "Deilig er den himmel blå",
      subtitle: "Stjernevise i vinternatten",
      bpm: 112,
      bassRoot: "F2",
      bassFifth: "C3",
      notes: [
        [0, 0, "F4", "Dei-"],
        [1, 1, "G4", "lig"],
        [2, 2, "A4", "er"],
        [3, 3, "Bb4", "den"],
        [4, 2, "A4", "him-"],
        [5, 1, "G4", "mel"],
        [6, 0, "F4", "blå,", 1.5],
        [8, 2, "A4", "lyst"],
        [9, 2, "A4", "det"],
        [10, 1, "G4", "er"],
        [11, 0, "F4", "å"],
        [12, 1, "G4", "se"],
        [13, 1, "G4", "der-"],
        [14, 0, "F4", "på,", 1.5],
        [16, 3, "C5", "gyl-ne"],
        [17, 2, "A4", "stjer-ner"],
        [18, 1, "G4", "blin-"],
        [19, 0, "F4", "ker!", 1.6],
      ],
    }),

    o_jul: makeCarol({
      id: "o_jul",
      title: "O jul med din glede",
      subtitle: "Gustava Kielland (1880)",
      bpm: 126,
      bassRoot: "G2",
      bassFifth: "D3",
      notes: [
        [0, 0, "D4", "O"],
        [1, 1, "G4", "jul", 1.3],
        [2.5, 1, "G4", "med"],
        [3.5, 2, "A4", "din"],
        [4.5, 3, "B4", "gle-"],
        [6, 1, "G4", "de"],
        [7, 2, "B4", "og"],
        [8, 3, "D5", "barn-"],
        [9.5, 2, "B4", "li-ge"],
        [10.5, 1, "G4", "lyst,"],
        [12, 2, "A4", "vi"],
        [13, 2, "A4", "øns-"],
        [14, 3, "B4", "ker"],
        [15, 3, "C5", "deg"],
        [16, 2, "B4", "vel-"],
        [17, 1, "A4", "kom-"],
        [18, 0, "G4", "men!", 1.6],
      ],
    }),

    glade_jul: makeCarol({
      id: "glade_jul",
      title: "Glade jul",
      subtitle: "Stille romjulskveld på fjellet",
      bpm: 106,
      bassRoot: "C3",
      bassFifth: "G2",
      notes: [
        [0, 1, "G4", "Gla-", 1.3],
        [1.5, 2, "A4", "de"],
        [2.5, 1, "G4", "jul,"],
        [4, 0, "E4", "♪", 1.5],
        [6, 1, "G4", "hel-", 1.3],
        [7.5, 2, "A4", "li-ge"],
        [8.5, 1, "G4", "jul!"],
        [10, 0, "E4", "♪", 1.5],
        [12, 3, "D5", "Eng-", 1.5],
        [14, 3, "D5", "ler"],
        [15, 2, "B4", "da-ler", 1.5],
        [17, 3, "C5", "ned", 1.5],
        [19, 3, "C5", "i"],
        [20, 1, "G4", "skjul!", 1.8],
      ],
    }),

    deilig_er_jorden: makeCarol({
      id: "deilig_er_jorden",
      title: "Deilig er jorden",
      subtitle: "Hyttefeltets store nyttårsfinale",
      bpm: 114,
      bassRoot: "F2",
      bassFifth: "C3",
      notes: [
        [0, 1, "F4", "Dei-", 1.6],
        [2, 1, "F4", "lig"],
        [3, 1, "F4", "er"],
        [4, 2, "G4", "jor-"],
        [5, 0, "E4", "♪"],
        [6, 1, "F4", "den,", 1.5],
        [8, 2, "A4", "prek-", 1.6],
        [10, 2, "A4", "tig"],
        [11, 2, "A4", "er"],
        [12, 3, "Bb4", "Guds"],
        [13, 1, "G4", "him-"],
        [14, 2, "A4", "mel,", 1.5],
        [16, 3, "C5", "skjønn"],
        [17.5, 3, "D5", "er"],
        [18.5, 2, "C5", "sje-le-"],
        [19.5, 2, "Bb4", "nes"],
        [20.5, 1, "A4", "pil-"],
        [21.5, 1, "G4", "grims-"],
        [22.5, 0, "F4", "gang!", 1.8],
      ],
    }),
  };

  // 8 Norwegian Hytter spread across the snowy mountain hyttefelt
  const CABINS = [
    {
      id: "granly",
      name: "Granly Hytte",
      occupants: "Bestemor & Bestefar",
      x: -360,
      y: -170,
      wallColor: "#8b2626", // Classic Norwegian rødmalte tømmervegger
      trimColor: "#f8fafc",
      turfRoof: true,
      occupantSweaters: ["#b91c1c", "#1e3a5f"],
      carolId: "pa_laven",
      greeting: "Å, se! En ekte julebukk på trappa vår!",
      praisePerfect: "Fantastisk sunget! Her får du nyolabbede Selbuvotter!",
      praiseGood: "Så koselig julesang! Værsågod, varme Selbuvotter til turen!",
      tryAgainLine: "Haha, litt hes i kulda? Ta en slurk gløgg og prøv gjerne igjen!",
      gift: {
        id: "selbuvotter",
        name: "Selbuvotter",
        desc: "Hand-knitted wool rose mittens",
        basePoints: 450,
      },
    },
    {
      id: "furuheim",
      name: "Furuheim",
      occupants: "Tante Astrid & Bamse",
      x: 380,
      y: -160,
      wallColor: "#4a3525", // Deep stained mountain timber
      trimColor: "#fef08a",
      turfRoof: false,
      occupantSweaters: ["#0f766e"],
      carolId: "bjelleklang",
      greeting: "God romjul! Kan du en munter sang med bjelleklang?",
      praisePerfect: "Helt klokkerent! Selv Bamse logrer i takt — her er rød julebrus!",
      praiseGood: "Kjempefint! Ingenting smaker bedre enn iskald rød julebrus!",
      tryAgainLine: "Voff! Bamse ulte visst høyere enn deg — bank på og prøv igjen!",
      gift: {
        id: "julebrus",
        name: "Rød Julebrus",
        desc: "Festive crate of sparkling ruby soda",
        basePoints: 450,
      },
    },
    {
      id: "snotoppen",
      name: "Snøtoppen",
      occupants: "Familien Bakke",
      x: -770,
      y: 120,
      wallColor: "#9a3412", // Warm ochre-red cabin
      trimColor: "#f1f5f9",
      turfRoof: true,
      occupantSweaters: ["#7c2d12", "#15803d"],
      carolId: "musevisa",
      greeting: "Heisann og hoppsann! Synger du Musevisa for oss?",
      praisePerfect: "Mesterlig! Du vinner husets største gull-marsipangris!",
      praiseGood: "Hurra, nå ble det skikkelig julestemning! Her er marsipangrisen!",
      tryAgainLine: "Oi, den gikk litt i krøll i svingene — prøv en gang til!",
      gift: {
        id: "marsipangris",
        name: "Marsipangris",
        desc: "Prize marzipan pig with red silk bow",
        basePoints: 500,
      },
    },
    {
      id: "kosekroken",
      name: "Kosekroken",
      occupants: "Onkel Henrik",
      x: 760,
      y: 150,
      wallColor: "#334155", // Modern dark slate timber hytte
      trimColor: "#e2e8f0",
      turfRoof: false,
      occupantSweaters: ["#ca8a04"],
      carolId: "sjo_og_land",
      greeting: "Velkommen til Kosekroken! Klar for litt juletregang på trappa?",
      praisePerfect: "For en stemmeprakt! Denne ekte lusekofta har du fortjent!",
      praiseGood: "Veldig bra trøkk i sangen! Her får du en varm lusekofte!",
      tryAgainLine: "Litt ustemt i verset der, gitt! Rist løs og bank på igjen!",
      gift: {
        id: "lusekofte",
        name: "Lusekofte",
        desc: "Classic Norwegian wool knit sweater",
        basePoints: 500,
      },
    },
    {
      id: "nordlysbu",
      name: "Nordlysbu",
      occupants: "Kari & Lars",
      x: -690,
      y: -530,
      wallColor: "#7f1d1d",
      trimColor: "#fde68a",
      turfRoof: true,
      occupantSweaters: ["#4338ca", "#be123c"],
      carolId: "himmel_bla",
      greeting: "Se på stjernene over åsen! Syng en sang under nordlyset!",
      praisePerfect: "Magisk harmoni! Her får du nyplukket fjellmultekrem på glass!",
      praiseGood: "Nydelig klang i vinterkvelden! Værsågod, ekte multekrem!",
      tryAgainLine: "Stjernene blinket litt skjevt — varm opp stemmen og prøv på nytt!",
      gift: {
        id: "multekrem",
        name: "Multekrem",
        desc: "Golden Arctic cloudberries & cream",
        basePoints: 550,
      },
    },
    {
      id: "tyttebaerkollen",
      name: "Tyttebærkollen",
      occupants: "Nora & Emil",
      x: 680,
      y: -520,
      wallColor: "#5c4033",
      trimColor: "#bbf7d0",
      turfRoof: true,
      occupantSweaters: ["#dc2626", "#2563eb"],
      carolId: "o_jul",
      greeting: "Julebukk! Vi har bakt i hele dag — syng «O jul med din glede»!",
      praisePerfect: "Råbra! Du får hele det glaserte pepperkakehuset vårt!",
      praiseGood: "Så glad og fin sang! Værsågod, et pyntet pepperkakehus!",
      tryAgainLine: "Haha, nesten! Gi oss et nytt vers så blir det premie!",
      gift: {
        id: "pepperkakehus",
        name: "Pepperkakehus",
        desc: "Frosted gingerbread hytte with candy",
        basePoints: 550,
      },
    },
    {
      id: "vargstua",
      name: "Vargstua",
      occupants: "Fjellfører Svein",
      x: -360,
      y: 520,
      wallColor: "#3f2e21",
      trimColor: "#fed7aa",
      turfRoof: false,
      occupantSweaters: ["#166534"],
      carolId: "glade_jul",
      greeting: "Stille kveld i høyfjellet. Klarer du «Glade jul» med ro og klang?",
      praisePerfect: "Gåsehud fra pipe til skigard! Ta denne håndlagde halmbukken!",
      praiseGood: "Vakkert og stemningsfullt! Denne halmbukken passer deg perfekt!",
      tryAgainLine: "Fjellet ga litt rart ekko der — pust rolig og prøv en gang til!",
      gift: {
        id: "halmbukk",
        name: "Halmbukk",
        desc: "Handwoven straw Yule goat with ribbon",
        basePoints: 600,
      },
    },
    {
      id: "stjernehoyden",
      name: "Stjernehøyden",
      occupants: "Hytteforeningen",
      x: 370,
      y: 530,
      wallColor: "#7c1d26",
      trimColor: "#fef08a",
      turfRoof: true,
      occupantSweaters: ["#b91c1c", "#1d4ed8", "#15803d"],
      carolId: "deilig_er_jorden",
      greeting: "Velkommen til fest på Stjernehøyden! Avslutt med «Deilig er jorden»!",
      praisePerfect: "Stående applaus i hele hyttefeltet! Her er Den Store Julekurven!",
      praiseGood: "Strålende sunget! Du vinner hytteforeningens store julekurv!",
      tryAgainLine: "Siste høye tonen glapp så vidt — prøv igjen, vi heier på deg!",
      gift: {
        id: "julekurv",
        name: "Romjulskurven",
        desc: "Grand hamper of krumkaker & treats",
        basePoints: 700,
      },
    },
  ];

  // Plowed snow roads connecting the central Julegran square (0, 60) to every hytte
  const PATHS = [
    // Central ring around Julegran square
    [
      [-150, 10],
      [0, -45],
      [150, 10],
      [150, 145],
      [0, 185],
      [-150, 145],
      [-150, 10],
    ],
    // Northwest lane -> Granly -> Nordlysbu
    [
      [-150, 10],
      [-360, -85],
      [-540, -280],
      [-690, -445],
    ],
    // Northeast lane -> Furuheim -> Tyttebærkollen
    [
      [150, 10],
      [380, -75],
      [545, -275],
      [680, -435],
    ],
    // West lane -> Snøtoppen
    [
      [-150, 145],
      [-450, 180],
      [-770, 205],
    ],
    // East lane -> Kosekroken
    [
      [150, 145],
      [455, 195],
      [760, 235],
    ],
    // Southwest lane -> Vargstua
    [
      [-90, 175],
      [-235, 390],
      [-360, 605],
    ],
    // Southeast lane -> Stjernehøyden
    [
      [90, 175],
      [240, 395],
      [370, 615],
    ],
    // Scenic upper ridge cross-trail between Nordlysbu and Tyttebærkollen
    [
      [-690, -445],
      [-260, -560],
      [0, -535],
      [260, -560],
      [680, -435],
    ],
    // Scenic lower cross-trail between Vargstua and Stjernehøyden
    [
      [-360, 605],
      [0, 665],
      [370, 615],
    ],
  ];

  // Frozen mountain tarn (ice skating glide pond!)
  const FROZEN_TARN = {
    x: 0,
    y: -325,
    rx: 155,
    ry: 82,
  };

  // Outdoor firepits (bålpanner) that radiate cozy warmth & light
  const FIREPITS = [
    { x: 0, y: 118, label: "Julegran-bålet" },
    { x: -535, y: -265, label: "Nordløypa bålpanne" },
    { x: 540, y: -260, label: "Østkollen bålpanne" },
    { x: 0, y: 635, label: "Sydløypa bålpanne" },
  ];

  // Steaming Gløgg & Pepperkake stops for bonus points and warmth
  const GLOGG_SPOTS = [
    { x: -455, y: 160 },
    { x: 455, y: 175 },
    { x: 0, y: -535 },
    { x: -245, y: 390 },
    { x: 245, y: 395 },
  ];

  // Wooden hyttefelt trail signposts
  const SIGNPOSTS = [
    { x: -135, y: -15, text: "← Granly / Nordlysbu" },
    { x: 135, y: -15, text: "Furuheim / Kollen →" },
    { x: -145, y: 175, text: "← Snøtoppen / Vargstua" },
    { x: 145, y: 175, text: "Kosekroken / Høyden →" },
  ];

  window.JULE_LEVELS = {
    WORLD_HALF_W: 1140,
    WORLD_HALF_H: 860,
    CAROLS,
    CABINS,
    PATHS,
    FROZEN_TARN,
    FIREPITS,
    GLOGG_SPOTS,
    SIGNPOSTS,
    noteHz,
  };
})();
