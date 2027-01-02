/*
 * Zeichnungen für die Übungen zur Unit: Dinge, Lagen (on, under, ...), Zimmer, Haus, Familie.
 * Reine Logik ohne DOM, testbar mit Node. Jede Zeichenfunktion gibt einen SVG-Text zurück.
 * Alle Grafiken sind eigene Inline-SVG ohne Verläufe und ohne IDs.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VocabScene = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- Daten ----------

  const COLORS = {
    red: { de: 'rot', hex: '#e8453c' },
    blue: { de: 'blau', hex: '#2f7de1' },
    green: { de: 'grün', hex: '#46ab3c' },
    yellow: { de: 'gelb', hex: '#ffd61f' },
    orange: { de: 'orange', hex: '#ff8a14' },
    black: { de: 'schwarz', hex: '#454350' },
    white: { de: 'weiß', hex: '#ffffff' },
    purple: { de: 'lila', hex: '#9a55d4' }
  };

  const PAINT = ['red', 'blue', 'green', 'yellow', 'orange', 'purple'];
  const ALL = ['red', 'blue', 'green', 'yellow', 'orange', 'black', 'white', 'purple'];

  const THINGS = {
    cat: { en: 'cat', plural: 'cats', de: 'die Katze', colors: ['black', 'white', 'orange'] },
    dog: { en: 'dog', plural: 'dogs', de: 'der Hund', colors: ['black', 'white', 'orange'] },
    ball: { en: 'ball', plural: 'balls', de: 'der Ball', colors: ALL },
    box: { en: 'box', plural: 'boxes', de: 'die Kiste', colors: PAINT },
    bed: { en: 'bed', plural: 'beds', de: 'das Bett', colors: PAINT },
    table: { en: 'table', plural: 'tables', de: 'der Tisch', colors: ['red', 'blue', 'green', 'yellow', 'white'] },
    chair: { en: 'chair', plural: 'chairs', de: 'der Stuhl', colors: ALL },
    sofa: { en: 'sofa', plural: 'sofas', de: 'das Sofa', colors: ['red', 'blue', 'green', 'yellow', 'orange', 'purple'] },
    lamp: { en: 'lamp', plural: 'lamps', de: 'die Lampe', colors: ALL },
    cupboard: { en: 'cupboard', plural: 'cupboards', de: 'der Schrank', colors: ['red', 'blue', 'green', 'yellow', 'white'] },
    shelf: { en: 'shelf', plural: 'shelves', de: 'das Regal', colors: ['red', 'blue', 'green', 'white', 'black'] },
    book: { en: 'book', plural: 'books', de: 'das Buch', colors: ALL },
    bag: { en: 'bag', plural: 'bags', de: 'die Tasche', colors: ALL },
    bin: { en: 'bin', plural: 'bins', de: 'der Mülleimer', colors: ['red', 'blue', 'green', 'yellow', 'black'] },
    window: { en: 'window', plural: 'windows', de: 'das Fenster', colors: ['red', 'blue', 'green', 'yellow', 'white'] },
    mirror: { en: 'mirror', plural: 'mirrors', de: 'der Spiegel', colors: ['red', 'blue', 'green', 'yellow', 'purple'] },
    hat: { en: 'hat', plural: 'hats', de: 'der Hut', colors: ALL },
    phone: { en: 'phone', plural: 'phones', de: 'das Handy', colors: ALL },
    tablet: { en: 'tablet', plural: 'tablets', de: 'das Tablet', colors: ['red', 'blue', 'green', 'black', 'white', 'purple'] },
    pencil: { en: 'pencil', plural: 'pencils', de: 'der Bleistift', colors: ['red', 'blue', 'green', 'yellow', 'orange', 'purple'] },
    bike: { en: 'bike', plural: 'bikes', de: 'das Fahrrad', colors: ALL.filter(c => c !== 'white') },
    pillow: { en: 'pillow', plural: 'pillows', de: 'das Kissen', colors: ALL },
    carpet: { en: 'carpet', plural: 'carpets', de: 'der Teppich', colors: ['red', 'blue', 'green', 'yellow', 'orange', 'purple'] },
    fridge: { en: 'fridge', plural: 'fridges', de: 'der Kühlschrank', colors: ['white', 'red', 'blue', 'green', 'yellow'] },
    door: { en: 'door', plural: 'doors', de: 'die Tür', colors: ['red', 'blue', 'green', 'yellow', 'white', 'purple'] },
    plant: { en: 'plant', plural: 'plants', de: 'die Pflanze' },
    pizza: { en: 'pizza', plural: 'pizzas', de: 'die Pizza' },
    cake: { en: 'cake', plural: 'cakes', de: 'der Kuchen' },
    house: { en: 'house', plural: 'houses', de: 'das Haus', colors: ['red', 'blue', 'green', 'yellow', 'white'] },
    robot: { en: 'robot', plural: 'robots', de: 'der Roboter', colors: ALL }
  };

  const RELS = ['on', 'under', 'in', 'behind', 'next to', 'in front of'];

  const COMBOS = {
    'on': {
      table: ['cat', 'book', 'lamp', 'cake', 'pizza', 'phone', 'tablet'],
      bed: ['cat', 'dog', 'pillow', 'tablet', 'book'],
      chair: ['cat', 'bag', 'hat', 'book'],
      sofa: ['cat', 'dog', 'pillow'],
      shelf: ['book', 'ball', 'robot', 'plant'],
      box: ['cat', 'ball'],
      cupboard: ['plant', 'ball'],
      carpet: ['dog', 'robot']
    },
    'under': {
      table: ['cat', 'dog', 'ball', 'box', 'bag'],
      bed: ['cat', 'dog', 'ball', 'box', 'book'],
      chair: ['cat', 'ball', 'bag']
    },
    'in': {
      box: ['cat', 'dog', 'ball', 'robot', 'book'],
      bag: ['book', 'ball', 'tablet', 'pencil', 'cat'],
      bin: ['ball', 'pencil', 'book'],
      cupboard: ['hat', 'ball', 'robot', 'cake']
    },
    'behind': {
      sofa: ['cat', 'dog', 'robot', 'lamp'],
      box: ['cat', 'dog', 'robot'],
      cupboard: ['cat', 'dog', 'ball'],
      door: ['cat', 'dog']
    },
    'next to': {
      table: ['chair', 'dog', 'plant'],
      bed: ['lamp', 'cupboard'],
      sofa: ['lamp', 'plant'],
      chair: ['bag', 'ball'],
      door: ['bike', 'cupboard', 'bin'],
      box: ['cat', 'ball'],
      house: ['bike', 'dog'],
      fridge: ['bin', 'cat']
    },
    'in front of': {
      box: ['ball', 'cat'],
      sofa: ['dog', 'cat', 'ball'],
      cupboard: ['robot', 'dog', 'box'],
      door: ['cat', 'bag'],
      house: ['dog', 'bike']
    }
  };

  const PLACES = [];
  for (const rel of RELS) {
    for (const base of Object.keys(COMBOS[rel])) {
      for (const thing of COMBOS[rel][base]) PLACES.push({ thing, rel, base });
    }
  }

  const ROOMS = [
    { id: 'attic', en: 'attic', de: 'der Dachboden' },
    { id: 'bedroom', en: 'bedroom', de: 'das Schlafzimmer' },
    { id: 'bathroom', en: 'bathroom', de: 'das Badezimmer' },
    { id: 'living room', en: 'living room', de: 'das Wohnzimmer' },
    { id: 'dining room', en: 'dining room', de: 'das Esszimmer' },
    { id: 'kitchen', en: 'kitchen', de: 'die Küche' },
    { id: 'hall', en: 'hall', de: 'der Flur' },
    { id: 'garden', en: 'garden', de: 'der Garten' }
  ];

  const person = (name, age, gender, skin, hair, style, shirt, extra) =>
    Object.assign({ name, age, gender, skin, hair, style, shirt }, extra || {});

  const PEOPLE = {
    rose: person('Rose', 'old', 'f', '#f8cfae', '#cfd3dc', 'bun', '#9a55d4', { glasses: true }),
    george: person('George', 'old', 'm', '#eab58c', '#b9bec9', 'bald', '#3f8f5a', { moustache: true }),
    emma: person('Emma', 'adult', 'f', '#fbd9b9', '#8a4b23', 'long', '#e8453c'),
    david: person('David', 'adult', 'm', '#d59a6c', '#2e2320', 'short', '#2f7de1', { beard: true }),
    tom: person('Tom', 'adult', 'm', '#fbd9b9', '#d9772b', 'side', '#e09a10', { glasses: true }),
    sara: person('Sara', 'adult', 'f', '#a86b45', '#231a1a', 'curly', '#17998a'),
    lucy: person('Lucy', 'child', 'f', '#fbd9b9', '#f2bd35', 'pigtails', '#f0609c'),
    ben: person('Ben', 'child', 'm', '#d59a6c', '#5a3420', 'spiky', '#46ab3c'),
    mia: person('Mia', 'child', 'f', '#a86b45', '#231a1a', 'puffs', '#ffb51f'),
    leo: person('Leo', 'child', 'm', '#f3c49c', '#c2461f', 'mop', '#5b63d6', { freckles: true })
  };

  const kin = (parents, partner) => ({ parents, partner: partner || null });

  const TREES = [
    {
      me: 'lucy',
      people: {
        rose: kin([], 'george'), george: kin([], 'rose'),
        emma: kin(['rose', 'george'], 'david'), david: kin([], 'emma'),
        tom: kin(['rose', 'george'], 'sara'), sara: kin([], 'tom'),
        lucy: kin(['emma', 'david']), ben: kin(['emma', 'david']),
        mia: kin(['sara', 'tom']), leo: kin(['sara', 'tom'])
      }
    },
    {
      me: 'leo',
      people: {
        george: kin([], 'rose'), rose: kin([], 'george'),
        david: kin(['rose', 'george'], 'emma'), emma: kin([], 'david'),
        sara: kin(['rose', 'george'], 'tom'), tom: kin([], 'sara'),
        mia: kin(['david', 'emma']), leo: kin(['david', 'emma']),
        ben: kin(['sara', 'tom'])
      }
    }
  ];

  // ---------- Zeichenhelfer ----------

  const INK = '#33203a';
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const f = n => Math.round(n * 10) / 10;

  const attrs = (fill, sw, extra) =>
    `fill="${fill}"${sw ? ` stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"` : ''}${extra ? ' ' + extra : ''}`;
  const P = (d, fill, sw, extra) => `<path d="${d}" ${attrs(fill, sw === undefined ? 2.6 : sw, extra)}/>`;
  const R = (x, y, w, h, r, fill, sw, extra) =>
    `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${r}" ${attrs(fill, sw === undefined ? 2.6 : sw, extra)}/>`;
  const C = (x, y, r, fill, sw, extra) =>
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" ${attrs(fill, sw === undefined ? 2.6 : sw, extra)}/>`;
  const E = (x, y, rx, ry, fill, sw, extra) =>
    `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" ${attrs(fill, sw === undefined ? 2.6 : sw, extra)}/>`;
  const S = (d, col, w, extra) =>
    `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra || ''}/>`;
  /** Dicker Strich mit dunkler Kontur (Rohre, Stiele, Schwänze). */
  const tube = (d, col, w) => S(d, INK, w + 4.5) + S(d, col, w);
  const at = (x, y, s, inner) => `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s * 100) / 100})">${inner}</g>`;

  /** Hellere (t > 0) oder dunklere (t < 0) Farbe. */
  function tint(hex, t) {
    const n = parseInt(hex.slice(1), 16);
    const mix = v => Math.round(t > 0 ? v + (255 - v) * t : v * (1 + t));
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => mix(v).toString(16).padStart(2, '0')).join('');
  }

  const shine = (x, y, rx, ry) => E(x, y, rx, ry, '#fff', 0, 'opacity=".55"');

  // ---------- Dinge ----------
  // Ursprung: Mitte unten. w und h = Ausmaße. c = Farbe (hex).

  function petEyes(x, y, dx, r) {
    return [-1, 1].map(s =>
      C(x + s * dx, y, r, '#fff', 1.6) + C(x + s * dx, y + 0.5, r * 0.66, INK, 0) + C(x + s * dx - 1, y - 1, r * 0.24, '#fff', 0)
    ).join('');
  }

  function catArt(c) {
    const light = c === COLORS.white.hex ? '#fde8e2' : c === COLORS.black.hex ? '#d9d6e2' : '#fff1da';
    const line = c === COLORS.black.hex ? '#e8e6f0' : INK;
    return tube('M14 -8C30 -6 30 -24 23 -31', c, 6) +
      P('M-17 -2C-19 -22 -10 -30 0 -30C10 -30 19 -22 17 -2Q0 2 -17 -2Z', c) +
      E(0, -12, 8, 10, light, 0) +
      E(-8, -3, 6.5, 4, light, 2) + E(8, -3, 6.5, 4, light, 2) +
      P('M-19 -38L-19 -56L-6 -49Z', c) + P('M19 -38L19 -56L6 -49Z', c) +
      P('M-16 -46L-16 -51L-11 -48.5Z', '#ff9db0', 0) + P('M16 -46L16 -51L11 -48.5Z', '#ff9db0', 0) +
      E(0, -36, 20, 16, c) +
      petEyes(0, -39, 8, 4.8) +
      E(0, -29, 8, 5.5, light, 0) +
      P('M-2.6 -32L2.6 -32L0 -29Z', '#ff6f8d', 1.2) +
      S('M0 -29q-1 4 -5 3M0 -29q1 4 5 3', INK, 1.5) +
      S('M-13 -31l-11 -2M-13 -28l-11 2M13 -31l11 -2M13 -28l11 2', line, 1.3);
  }

  function dogArt(c) {
    const ear = c === COLORS.black.hex ? '#26242e' : c === COLORS.white.hex ? '#b07a4c' : '#a4521a';
    const light = c === COLORS.black.hex ? '#d9d6e2' : '#fff1da';
    return tube('M-17 -10Q-30 -12 -28 -28', c, 6) +
      P('M-20 -2C-22 -24 -12 -31 0 -31C13 -31 22 -24 20 -2Q0 2 -20 -2Z', c) +
      E(0, -12, 8, 11, light, 0) +
      E(-9, -4, 7.5, 5, c, 2.2) + E(9, -4, 7.5, 5, c, 2.2) +
      E(0, -39, 18, 17, c) +
      P('M-12 -53C-28 -56 -32 -34 -26 -27C-20 -22 -15 -32 -13 -42Z', ear) +
      P('M12 -53C28 -56 32 -34 26 -27C20 -22 15 -32 13 -42Z', ear) +
      petEyes(0, -43, 7, 4.4) +
      E(0, -31, 11, 8.5, light, 1.8) +
      P('M-3 -26Q-4 -18 1 -18Q6 -18 4 -26Z', '#ff7d92', 1.6) +
      E(0, -35, 4.8, 3.6, INK, 0) + C(-1.5, -36, 1.2, '#fff', 0) +
      S('M0 -31v4M-6 -27Q0 -24 6 -27', INK, 1.8) +
      R(-11, -23.5, 22, 4, 2, '#e8453c', 1.6);
  }

  function ballArt(c) {
    const stripe = c === COLORS.white.hex ? '#aab2c4' : '#fff';
    return C(0, -18, 18, c) +
      S('M-16 -25Q0 -12 16 -25', stripe, 4.5) +
      S('M-14 -8Q0 -17 14 -8', stripe, 2.5) +
      C(0, -18, 18, 'none') + shine(-7, -29, 5, 3);
  }

  function boxArt(c) {
    return R(-34, -44, 68, 44, 3, c) +
      R(-7, -44, 14, 17, 0, tint(c, 0.5), 2) +
      R(-37, -50, 74, 11, 3, tint(c, 0.2)) +
      S('M0 -50v11', INK, 2) +
      S('M18 -8h8M22 -16v8l-4 -4M22 -16l4 4', INK, 2);
  }
  function boxOpenBack(c) {
    return P('M-34 -44L-26 -58L26 -58L34 -44Z', tint(c, -0.5)) +
      P('M-26 -58L-34 -68L24 -66L26 -58Z', tint(c, 0.3)) +
      P('M-34 -44L-50 -56L-42 -62L-26 -52Z', tint(c, 0.15)) +
      P('M34 -44L50 -56L42 -62L26 -52Z', tint(c, 0.15));
  }
  function boxOpenFront(c) {
    return R(-34, -44, 68, 44, 3, c) +
      P('M-34 -44L-44 -31L-4 -29L0 -44Z', tint(c, 0.25)) +
      P('M34 -44L44 -31L4 -29L0 -44Z', tint(c, 0.25)) +
      S('M-22 -9h12M-16 -18v9M-19 -15l3 -3 3 3', INK, 2);
  }
  const boxArtOpen = c => boxOpenBack(c) + boxOpenFront(c);

  function bedArt(c) {
    return R(-75, -88, 14, 88, 5, '#c58a52') + R(61, -68, 14, 68, 5, '#c58a52') +
      R(-63, -62, 126, 16, 5, '#fff') +
      R(-57, -72, 34, 15, 7, '#fff') +
      P('M-22 -66Q20 -70 63 -64L63 -46L-22 -46Z', c) +
      S('M-22 -60L63 -58', tint(c, 0.55), 4) +
      R(-63, -50, 126, 8, 2, '#a96f3d');
  }

  function tableArt(c) {
    return R(-52, -66, 10, 66, 3, tint(c, -0.15)) + R(42, -66, 10, 66, 3, tint(c, -0.15)) +
      R(-55, -68, 110, 9, 2, tint(c, -0.1)) +
      R(-62, -78, 124, 12, 5, c) + S('M-52 -74h50', '#fff', 2.5, 'opacity=".6"');
  }

  function chairArt(c) {
    const d = tint(c, -0.18);
    return R(-27, -104, 7, 56, 3, d) + R(20, -104, 7, 56, 3, d) +
      R(-25, -104, 50, 13, 5, c) + R(-23, -84, 46, 11, 4, c) +
      R(-28, -50, 8, 50, 3, d) + R(20, -50, 8, 50, 3, d) +
      R(-32, -56, 64, 11, 4, c);
  }

  function sofaArt(c) {
    const d = tint(c, -0.14), l = tint(c, 0.16);
    return R(-62, -10, 11, 10, 3, '#8a5a32') + R(51, -10, 11, 10, 3, '#8a5a32') +
      R(-66, -80, 132, 56, 16, d) +
      R(-56, -72, 54, 36, 9, c) + R(2, -72, 54, 36, 9, c) +
      R(-64, -44, 128, 36, 7, c) +
      R(-56, -46, 56, 16, 7, l) + R(0, -46, 56, 16, 7, l) +
      R(-78, -58, 24, 50, 11, d) + R(54, -58, 24, 50, 11, d);
  }

  function lampArt(c) {
    const shade = c === COLORS.black.hex ? c : c;
    return E(0, -5, 18, 5, '#8b93a8') +
      R(-3, -82, 6, 76, 2, '#b9c0d0') +
      P('M-13 -108L13 -108L23 -76Q0 -70 -23 -76Z', shade) +
      S('M-9 -102l-6 20', '#fff', 3.5, 'opacity=".55"') +
      C(9, -68, 2.5, INK, 0) + S('M9 -73v4', INK, 1.5);
  }

  const cupboardFrame = c => R(-38, -8, 10, 8, 2, tint(c, -0.4)) + R(28, -8, 10, 8, 2, tint(c, -0.4)) +
    R(-42, -128, 84, 122, 5, c) + R(-45, -132, 90, 9, 3, tint(c, -0.2));
  function cupboardArt(c) {
    return cupboardFrame(c) +
      R(-35, -117, 33, 104, 3, tint(c, 0.2), 2.2) + R(2, -117, 33, 104, 3, tint(c, 0.2), 2.2) +
      C(-8, -66, 3.5, '#ffd22e', 2) + C(8, -66, 3.5, '#ffd22e', 2);
  }
  function cupboardOpenBack(c) {
    return cupboardFrame(c) +
      R(-35, -118, 70, 106, 2, tint(c, -0.55)) +
      R(-35, -66, 70, 6, 1, tint(c, 0.15), 2);
  }
  function cupboardOpenFront(c) {
    const door = s => P(`M${s * 35} -118L${s * 58} -126L${s * 58} -4L${s * 35} -12Z`, tint(c, 0.2)) +
      C(s * 52, -65, 3.5, '#ffd22e', 2);
    return door(-1) + door(1) + R(-35, -15, 70, 4, 1, tint(c, 0.15), 2);
  }

  function shelfArt(c) {
    return P('M-40 -8L-40 8L-28 -8Z', tint(c, -0.25)) + P('M40 -8L40 8L28 -8Z', tint(c, -0.25)) +
      R(-54, -14, 108, 9, 3, c);
  }

  function bookArt(c) {
    const l = c === COLORS.black.hex ? '#e8e6f0' : '#fff';
    return R(-17, -40, 36, 40, 3, '#fff') + R(-19, -42, 34, 40, 3, c) +
      S('M-12 -40v36', tint(c, -0.35), 3) +
      R(-6, -34, 16, 10, 2, l, 1.8) + S('M-3 -29h10', INK, 1.5) + S('M-3 -16h11M-3 -10h8', l, 2);
  }

  function bagBack(c) {
    return S('M-13 -42C-14 -68 14 -68 13 -42', INK, 9) + S('M-13 -42C-14 -68 14 -68 13 -42', tint(c, -0.2), 4.5) +
      E(0, -43, 25, 8, tint(c, -0.55));
  }
  function bagFront(c) {
    return P('M-25 -43Q0 -30 25 -43L30 -6Q30 0 22 0L-22 0Q-30 0 -30 -6Z', c) +
      R(-15, -23, 30, 17, 5, tint(c, 0.25), 2.2) + S('M-9 -17h18', INK, 2);
  }
  const bagArt = c => bagBack(c) + bagFront(c);

  function binBack(c) {
    return E(0, -46, 23, 7, tint(c, -0.55));
  }
  function binFront(c) {
    return P('M-23 -46Q0 -32 23 -46L18 -4Q0 4 -18 -4Z', c) +
      S('M-11 -31L-9 -8M0 -29v23M11 -31L9 -8', tint(c, -0.35), 3) +
      S('M-23 -46Q0 -32 23 -46', tint(c, 0.45), 3.5);
  }
  const binArt = c => binBack(c) + binFront(c);

  function windowArt(c) {
    return R(-36, -66, 72, 64, 4, c) +
      R(-30, -60, 60, 52, 2, '#a9dcff', 2) +
      C(15, -46, 7, '#ffd22e', 1.5) +
      P('M-30 -8L-30 -20Q-14 -34 2 -20Q16 -30 30 -18L30 -8Z', '#7ccf57', 1.6) +
      R(-2.5, -60, 5, 52, 0, c, 1.6) + R(-30, -36, 60, 5, 0, c, 1.6) +
      R(-41, -5, 82, 8, 3, c);
  }

  function mirrorArt(c) {
    return E(0, -36, 25, 35, c) + E(0, -36, 18, 28, '#d5eefc', 2) +
      S('M-10 -42L4 -57M-9 -29L11 -50', '#fff', 4) +
      C(0, -71, 3.5, '#ffd22e', 2);
  }

  function hatArt(c) {
    return E(0, -7, 27, 7, c) +
      P('M-16 -9L-14 -29Q0 -36 14 -29L16 -9Q0 -3 -16 -9Z', c) +
      P('M-15.6 -16Q0 -11 15.6 -16L16 -9Q0 -3 -16 -9Z', c === COLORS.red.hex ? '#2f7de1' : '#e8453c', 2) +
      shine(-7, -26, 3, 5);
  }

  function phoneArt(c) {
    return R(-12, -40, 24, 40, 5, c) + R(-8.5, -34, 17, 27, 2, '#a9dcff', 1.6) +
      S('M-3 -37h6', c === COLORS.black.hex ? '#fff' : INK, 2) + C(0, -3.8, 1.8, '#fff', 1.2) +
      S('M-5 -17l9 -12', '#fff', 2.5);
  }

  function tabletArt(c) {
    return R(-25, -36, 50, 36, 6, c) + R(-19, -31, 36, 26, 2, '#a9dcff', 1.8) +
      S('M-13 -14l11 -12M-5 -11l6 -7', '#fff', 3) + C(21, -18, 2, '#fff', 1.2);
  }

  function pencilArt(c) {
    return '<g transform="translate(0 -8)">' +
      R(-22, -7, 38, 14, 1, c) + S('M-20 -2.5h34', tint(c, 0.45), 2.5) +
      P('M16 -7L31 0L16 7Z', '#f6d3a4') + P('M25 -2.8L31 0L25 2.8Z', INK, 1) +
      R(-26, -7, 6, 14, 0, '#c9d0dd', 2) + R(-32, -7, 7, 14, 3, '#ff8fab', 2.2) +
      '</g>';
  }

  function bikeArt(c) {
    const wheel = x => C(x, -23, 21, '#fff', 0) + C(x, -23, 21, 'none', 7) +
      C(x, -23, 20.5, 'none', 0, 'stroke="#6b6478" stroke-width="2.5"') +
      S(`M${x - 17} -23h34M${x} -40v34M${x - 12} -35l24 24M${x + 12} -35l-24 24`, '#9aa0b4', 1.4) + C(x, -23, 3.5, INK, 0);
    return wheel(-31) + wheel(31) +
      tube('M-31 -23L-12 -52L18 -52L-1 -23Z M-1 -23L-15 -58 M31 -23L18 -52L16 -65L27 -67', c, 4.5) +
      R(-25, -63, 19, 6, 3, INK, 0) + C(-1, -23, 5, '#c9d0dd', 2);
  }

  function pillowArt(c) {
    return P('M-28 -28Q0 -21 28 -28Q21 -14 28 0Q0 -7 -28 0Q-21 -14 -28 -28Z', c) +
      S('M-17 -20Q-14 -14 -17 -8M17 -20Q14 -14 17 -8', tint(c, -0.3), 2.5) + shine(-6, -19, 8, 3.5);
  }

  function carpetArt(c) {
    let fringe = '';
    for (let i = 0; i < 5; i++) {
      const y = -20 + i * 4;
      fringe += `M${f(-56 - i * 2.4)} ${y}h-9M${f(75 - (4 - i) * 2.4 - 9)} ${y}h9`;
    }
    return S(fringe, INK, 2) +
      P('M-55 -22L55 -22L68 -1L-68 -1Z', c) +
      P('M-45 -18L45 -18L54 -5L-54 -5Z', tint(c, 0.4), 1.8) +
      P('M0 -17L22 -11.5L0 -6L-22 -11.5Z', tint(c, -0.15), 1.8);
  }

  function fridgeArt(c) {
    return R(-27, -5, 10, 5, 1, INK, 0) + R(17, -5, 10, 5, 1, INK, 0) +
      R(-31, -124, 62, 120, 9, c) +
      S('M-31 -82h62', INK, 2.6) +
      R(-23, -112, 5, 22, 2.5, '#c9d0dd', 1.8) + R(-23, -74, 5, 30, 2.5, '#c9d0dd', 1.8) +
      R(4, -108, 12, 12, 2, '#ffd22e', 1.6) + C(12, -68, 5, '#46ab3c', 1.6);
  }

  function doorArt(c) {
    return R(-33, -130, 66, 130, 3, '#a96f3d') + R(-27, -124, 54, 124, 2, c) +
      R(-18, -114, 36, 40, 3, tint(c, 0.25), 2) + R(-18, -62, 36, 48, 3, tint(c, 0.25), 2) +
      C(19, -68, 4.5, '#ffd22e', 2);
  }

  function plantArt() {
    const leaf = (d, c) => P(d, c, 2.2);
    return leaf('M0 -26C-6 -50 -2 -66 2 -72C10 -60 10 -44 0 -26Z', '#57bd45') +
      leaf('M-2 -26C-26 -30 -30 -48 -27 -57C-12 -54 -4 -42 -2 -26Z', '#3fa339') +
      leaf('M2 -26C26 -30 30 -48 27 -57C12 -54 4 -42 2 -26Z', '#3fa339') +
      S('M0 -30v-32M-4 -32q-8 -12 -17 -18M4 -32q8 -12 17 -18', '#2c7a2a', 1.6) +
      P('M-17 -24L17 -24L12 0L-12 0Z', '#d9743f') + R(-20, -29, 40, 8, 2, '#ef8d55');
  }

  function pizzaArt() {
    return E(0, -10, 31, 10, '#fff') + E(0, -13, 27, 10, '#e8a74a') + E(0, -14, 22, 7.5, '#ffdf6b', 1.5) +
      [[-12, -15], [2, -18], [13, -14], [-1, -11]].map(([x, y]) => E(x, y, 4.2, 2.6, '#d9362c', 1.2)).join('') +
      S('M-7 -9l3 -1M8 -19l3 1', '#3fa339', 2.5);
  }

  function cakeArt() {
    return E(0, -4, 29, 5, '#fff') + R(-22, -28, 44, 24, 4, '#c9813f') +
      S('M-22 -15h44', '#fff1da', 3.5) +
      P('M-23 -30Q-23 -34 -18 -34L18 -34Q23 -34 23 -30L23 -25Q18 -18 13 -25Q8 -18 3 -25Q-3 -18 -8 -25Q-13 -18 -18 -25Q-22 -20 -23 -25Z', '#ff8fb4') +
      R(-2.5, -45, 5, 12, 1, '#6fc3ff', 1.8) + P('M0 -56Q6 -49 0 -46Q-6 -49 0 -56Z', '#ffb51f', 1.6) +
      C(-13, -36, 3.5, '#e8453c', 1.5) + C(13, -36, 3.5, '#e8453c', 1.5);
  }

  function houseArt(c) {
    return R(22, -96, 12, 24, 1, '#a96f3d') +
      R(-42, -58, 84, 58, 2, c) +
      P('M-52 -56L0 -98L52 -56Z', c === COLORS.red.hex ? '#7b4a34' : '#d9473c') +
      R(-9, -34, 18, 34, 2, '#a96f3d') + C(4, -17, 2, '#ffd22e', 1) +
      [-31, 17].map(x => R(x, -45, 15, 15, 2, '#a9dcff', 2) + S(`M${x + 7.5} -45v15M${x} -37.5h15`, INK, 1.4)).join('') +
      C(0, -70, 7, '#a9dcff', 2);
  }

  function robotArt(c) {
    const m = c === COLORS.white.hex ? '#c9d0dd' : tint(c, 0.25);
    return S('M0 -62v-9', INK, 3) + C(0, -72, 4, '#ff5a6e', 2) +
      R(-13, -9, 10, 9, 2, '#8b93a8') + R(3, -9, 10, 9, 2, '#8b93a8') +
      tube('M-15 -29L-22 -17', m, 4.5) + tube('M15 -29L22 -17', m, 4.5) +
      R(-16, -35, 32, 27, 5, c) +
      R(-9, -29, 18, 12, 2, '#fff', 1.8) + C(-4, -23, 2.2, '#46ab3c', 0) + C(4, -23, 2.2, '#e8453c', 0) +
      R(-19, -62, 38, 27, 8, c) +
      R(-14, -57, 28, 17, 5, '#e6f6ff', 1.8) + C(-6, -50, 3.4, INK, 0) + C(6, -50, 3.4, INK, 0) +
      S('M-5 -44q5 3 10 0', INK, 1.8);
  }

  const brown = '#c9904f';
  const ART = {
    cat: { w: 52, h: 56, c: 'orange', draw: catArt },
    dog: { w: 58, h: 57, c: '#d3904c', draw: dogArt },
    ball: { w: 36, h: 36, c: 'red', draw: ballArt },
    box: { w: 74, h: 50, c: '#d29a5b', draw: boxArt, alone: { w: 100, h: 68, draw: boxArtOpen } },
    bed: { w: 150, h: 88, c: 'blue', draw: bedArt },
    table: { w: 124, h: 78, c: brown, draw: tableArt },
    chair: { w: 64, h: 104, c: brown, draw: chairArt },
    sofa: { w: 156, h: 80, c: 'green', draw: sofaArt },
    lamp: { w: 46, h: 108, c: 'yellow', draw: lampArt },
    cupboard: { w: 90, h: 132, c: brown, draw: cupboardArt },
    shelf: { w: 108, h: 22, c: brown, draw: shelfArt, drop: 8 },
    book: { w: 38, h: 42, c: 'red', draw: bookArt },
    bag: { w: 60, h: 62, c: 'purple', draw: bagArt },
    bin: { w: 46, h: 53, c: '#9aa6bc', draw: binArt },
    window: { w: 82, h: 69, c: 'white', draw: windowArt },
    mirror: { w: 50, h: 75, c: brown, draw: mirrorArt },
    hat: { w: 54, h: 36, c: 'blue', draw: hatArt },
    phone: { w: 24, h: 40, c: 'black', draw: phoneArt },
    tablet: { w: 50, h: 36, c: 'black', draw: tabletArt },
    pencil: { w: 64, h: 16, c: 'yellow', draw: pencilArt },
    bike: { w: 108, h: 70, c: 'red', draw: bikeArt },
    pillow: { w: 56, h: 28, c: 'yellow', draw: pillowArt },
    carpet: { w: 152, h: 23, c: 'red', draw: carpetArt },
    fridge: { w: 62, h: 124, c: 'white', draw: fridgeArt },
    door: { w: 66, h: 130, c: '#d29a5b', draw: doorArt },
    plant: { w: 56, h: 72, draw: plantArt },
    pizza: { w: 62, h: 24, draw: pizzaArt },
    cake: { w: 58, h: 56, draw: cakeArt },
    house: { w: 104, h: 98, c: 'yellow', draw: houseArt },
    robot: { w: 50, h: 76, c: '#8fb3d9', draw: robotArt }
  };

  /** Farbname oder Standardfarbe eines Dings als hex. */
  function hexOf(thing, color) {
    if (own(COLORS, color) && THINGS[thing].colors) return COLORS[color].hex;
    const c = ART[thing].c;
    return c && own(COLORS, c) ? COLORS[c].hex : c;
  }

  const label = (thing, color) => (own(COLORS, color) && THINGS[thing].colors ? color + ' ' : '') + THINGS[thing].en;

  function svg(viewBox, inner, name, size) {
    const dim = size ? `width="${size}" height="${size}"` : 'width="100%"';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" ${dim} role="img" aria-label="${name}">${inner}</svg>`;
  }

  const sizeOf = (opts, dflt) => (opts && Number.isFinite(opts.size) && opts.size > 0 ? opts.size : dflt);

  /** Ein Ding allein (quadratisch). */
  function item(thing, opts) {
    if (!own(THINGS, thing)) return '';
    const o = opts || {};
    const a = ART[thing];
    const art = a.alone || a;
    const side = Math.max(art.w, art.h) + 8;
    const bottom = (side - art.h) / 2 + (a.drop || 0);
    return svg(`${f(-side / 2)} ${f(bottom - side)} ${f(side)} ${f(side)}`, art.draw(hexOf(thing, o.color)),
      label(thing, o.color), sizeOf(o, 96));
  }

  // ---------- Lagen ----------

  /* Ablagefläche (on): y, x = Bereich; clear (under): Höhe, Breite, Mitte */
  const SURFACE = {
    table: { y: -77, w: 110 }, bed: { y: -62, w: 78, x: 20 }, chair: { y: -54, w: 58, x: 0 },
    sofa: { y: -44, w: 104 }, shelf: { y: -13, w: 100 }, box: { y: -49, w: 70 },
    cupboard: { y: -131, w: 84 }, carpet: { y: -7, w: 100 }
  };
  const CLEAR = { table: { h: 64, w: 80 }, bed: { h: 39, w: 106 }, chair: { h: 43, w: 38 } };
  const OPEN = {
    box: { rim: -44, w: 60, back: boxOpenBack, front: boxOpenFront, width: 100, height: 68 },
    bag: { rim: -38, w: 48, back: bagBack, front: bagFront },
    bin: { rim: -40, w: 40, back: binBack, front: binFront },
    cupboard: { floor: -63, w: 62, h: 49, back: cupboardOpenBack, front: cupboardOpenFront, width: 118, height: 132 }
  };
  const TALL = { cupboard: 1, door: 1, fridge: 1, house: 1 };

  const rectOf = (x, y, w, h) => ({ x: x - w / 2, y: y - h, w, h });

  function union(a, b) {
    const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
    return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
  }

  const clampN = n => Math.min(3, Math.max(1, Math.floor(Number(n)) || 1));

  /** n Kopien nebeneinander, Mitte unten bei (x, y), Gesamtbreite höchstens maxW, Höhe höchstens maxH. */
  function copies(obj, x, y, maxW, maxH, baseScale) {
    const a = ART[obj.thing];
    const n = clampN(obj.n);
    const gap = 5;
    let s = baseScale || 1;
    if (maxH) s = Math.min(s, maxH / a.h);
    if (maxW) s = Math.min(s, (maxW - gap * (n - 1)) / (a.w * n));
    const total = a.w * s * n + gap * (n - 1);
    let out = '';
    for (let i = 0; i < n; i++) {
      out += at(x - total / 2 + a.w * s * (i + 0.5) + gap * i, y + (a.drop || 0) * s, s, a.draw(hexOf(obj.thing, obj.color)));
    }
    return { svg: out, box: rectOf(x, y + (a.drop || 0) * s, total, a.h * s), w: total, s };
  }

  /**
   * Setzt ein Grundding (Mitte unten bei 0,0) und höchstens ein Ding daran zusammen.
   * Ergibt Schichten in Zeichenreihenfolge und die Ausmaße je Objekt.
   */
  function compose(base, dep) {
    if (!dep) {
      const c = copies(base, 0, 0);
      return { layers: [{ obj: base, svg: c.svg }], boxes: [{ obj: base, box: c.box }], box: c.box };
    }
    const rel = dep.rel, t = base.thing, a = ART[t];
    const color = hexOf(t, base.color);
    let baseSvg = a.draw(color);
    let baseBox = rectOf(0, a.drop || 0, a.w, a.h);
    const n = clampN(dep.n);
    let c, layers;

    if (rel === 'in' && own(OPEN, t)) {
      const o = OPEN[t];
      if (o.floor !== undefined) {
        c = copies(dep, 0, o.floor, o.w, o.h);
      } else {
        // Das Ding steckt im Behälter: gut die Hälfte schaut oben heraus.
        const da = ART[dep.thing];
        const s = copies(dep, 0, 0, o.w, 70).s;
        const show = dep.thing === 'ball' ? 0.22 : 0.32;
        c = copies(dep, 0, o.rim + da.h * s * show, o.w, 70);
      }
      if (o.width) baseBox = rectOf(0, 0, o.width, o.height);
      layers = [{ obj: base, svg: o.back(color) }, { obj: dep, svg: c.svg }, { obj: base, svg: o.front(color) }];
      if (dep.thing === 'pencil') {
        // Stift steht schräg im Behälter, sonst bliebe er unsichtbar.
        const art = ART.pencil.draw(hexOf('pencil', dep.color));
        let s = '';
        for (let i = 0; i < n; i++) {
          s += `<g transform="translate(${(i - (n - 1) / 2) * 11} ${o.rim - 11}) rotate(-72) translate(0 8)">${art}</g>`;
        }
        layers[1].svg = s;
        c = { box: { x: -(n * 11 + 14) / 2, y: o.rim - 44, w: n * 11 + 14, h: 50 } };
      }
    } else {
      const da = ART[dep.thing];
      if (rel === 'on') {
        const sf = SURFACE[t] || { y: -a.h, w: a.w };
        const small = t === 'carpet' || t === 'sofa' || t === 'bed' ? 0.95 : 1;
        c = copies(dep, sf.x || 0, sf.y, sf.w, t === 'shelf' ? 54 : 80, small);
        layers = [{ obj: base, svg: baseSvg }, { obj: dep, svg: c.svg }];
      } else if (rel === 'under') {
        const cl = CLEAR[t] || { h: 30, w: a.w * 0.6 };
        c = copies(dep, 0, -1, cl.w, cl.h);
        layers = [{ obj: base, svg: baseSvg }, { obj: dep, svg: c.svg }];
      } else if (rel === 'behind') {
        const s = Math.min(1, 90 / da.h);
        const total = da.w * s * n + 5 * (n - 1);
        if (own(TALL, t)) {
          // Seitlich hervorschauen: die linke Hälfte ist verdeckt.
          const edge = t === 'house' ? 42 : t === 'fridge' ? 31 : t === 'door' ? 33 : 42;
          c = copies(dep, edge + total * 0.04, -12, null, null, s);
        } else {
          const top = t === 'sofa' ? -80 : -50;
          const x = t === 'sofa' ? 26 : a.w / 2 - total * 0.35;
          c = copies(dep, x, top + da.h * s * (t === 'sofa' ? 0.38 : 0.34), null, null, s);
        }
        layers = [{ obj: dep, svg: c.svg }, { obj: base, svg: baseSvg }];
      } else if (rel === 'in front of') {
        const total = da.w * n + 5 * (n - 1);
        const x = t === 'house' ? -a.w * 0.3 : Math.max(0, a.w / 2 - total / 2 - 14) * -0.5;
        c = copies(dep, x, Math.min(24, da.h * 0.45), null, null, Math.min(1, 80 / da.h));
        layers = [{ obj: base, svg: baseSvg }, { obj: dep, svg: c.svg }];
      } else { // next to
        const total = da.w * n + 5 * (n - 1);
        c = copies(dep, a.w / 2 + 14 + total / 2, 0);
        layers = [{ obj: base, svg: baseSvg }, { obj: dep, svg: c.svg }];
      }
    }
    return {
      layers,
      boxes: [{ obj: base, box: baseBox }, { obj: dep, box: c.box }],
      box: union(baseBox, c.box)
    };
  }

  /** Ein Ding in einer Lage zu einem anderen Ding. */
  function place(thing, rel, base, opts) {
    if (!own(THINGS, thing) || !own(THINGS, base) || !RELS.includes(rel)) return '';
    const o = opts || {};
    const g = compose({ thing: base, color: o.baseColor, n: 1 }, { thing, rel, base, color: o.color, n: 1 });
    const b = g.box;
    const wall = base === 'shelf';
    const w = Math.max(b.w + 24, 190);
    const h = Math.max(w * 0.72, b.h + 40);
    const bottom = wall ? b.y + b.h + (h - b.h) / 2 : b.y + b.h + 12;
    const x0 = b.x + b.w / 2 - w / 2, y0 = bottom - h;
    let bg = R(x0, y0, w, h, 14, '#eaf4ff', 0);
    if (!wall) {
      bg += P(`M${f(x0)} -20h${f(w)}V${f(bottom - 14)}q0 14 -14 14H${f(x0 + 14)}q-14 0 -14 -14Z`, '#f1dfc2', 0) +
        S(`M${f(x0)} -20h${f(w)}`, '#cdb48c', 2);
    }
    return svg(`${f(x0)} ${f(y0)} ${f(w)} ${f(h)}`, bg + g.layers.map(l => l.svg).join(''),
      `${label(thing, o.color)} ${rel} the ${label(base, o.baseColor)}`);
  }

  // ---------- Zimmer ----------

  const ROOM_W = 360;
  const WALL_THINGS = { window: 1, mirror: 1, shelf: 1 };
  const GAP = 30;
  const WALLS = ['#e4f1ff', '#fdeede', '#e9f7e4', '#f3ebfb', '#fff6d6', '#ffe9ee'];

  /** Grundding mit seinem Anhang, in Spec-Reihenfolge. */
  function groupsOf(spec) {
    const objs = ((spec && spec.objects) || []).filter(o => o && own(THINGS, o.thing));
    const bases = objs.filter(o => !o.rel);
    const used = new Set();
    const groups = [];
    for (const b of bases) {
      const deps = objs.filter(o => o.rel && !used.has(o) && (o.base === b.id || o.base === b.thing));
      // Nur ein Ding pro Grundding; weitere werden als eigene Gruppe mit gleichem Grundding gezeichnet.
      if (!deps.length) groups.push(compose(b, null));
      else {
        used.add(deps[0]);
        groups.push(compose(b, deps[0]));
      }
    }
    for (const o of objs) {
      if (o.rel && !used.has(o)) groups.push(compose(Object.assign({}, o, { rel: undefined }), null));
    }
    return groups;
  }

  /** Verteilt die Gruppen auf Wand und Bodenreihen. Liefert auch die Ausmaße je Objekt (für Tests). */
  function arrange(spec) {
    const groups = groupsOf(spec);
    const isWall = g => own(WALL_THINGS, g.boxes[0].obj.thing);
    const rows = list => {
      const out = [];
      let row = [], w = 0;
      for (const g of list) {
        const gw = Math.max(g.box.w, 52);
        if (row.length && w + GAP + gw > ROOM_W - 16) { out.push({ row, w }); row = []; w = 0; }
        w += (row.length ? GAP : 0) + gw;
        row.push(g);
      }
      if (row.length) out.push({ row, w });
      return out;
    };
    const placed = [];
    let y = 12;
    const put = (r, baseline) => {
      // Freien Platz gleichmäßig verteilen
      const extra = (ROOM_W - 16 - r.w) / (r.row.length + 1);
      let x = 8 + extra;
      for (const g of r.row) {
        const gw = Math.max(g.box.w, 52);
        placed.push({ g, dx: x + (gw - g.box.w) / 2 - g.box.x, dy: baseline });
        x += gw + GAP + extra;
      }
    };
    for (const r of rows(groups.filter(isWall))) {
      const up = Math.max(...r.row.map(g => -g.box.y));
      const down = Math.max(...r.row.map(g => g.box.y + g.box.h));
      put(r, y + up);
      y += up + down + 14;
    }
    let floor = null;
    for (const r of rows(groups.filter(g => !isWall(g)))) {
      const up = Math.max(...r.row.map(g => -g.box.y));
      const down = Math.max(0, ...r.row.map(g => g.box.y + g.box.h));
      const baseline = y + up;
      if (floor === null) floor = Math.max(y - 4, baseline - 26);
      put(r, baseline);
      y = baseline + down + 16;
    }
    const height = Math.round(Math.max(y + 4, 200));
    if (floor === null) floor = height - 50;
    return { width: ROOM_W, height, floor: Math.round(floor), placed };
  }

  const shift = (b, dx, dy) => ({ x: b.x + dx, y: b.y + dy, w: b.w, h: b.h });

  /** { width, height, boxes: [{ id, thing, x, y, w, h }] } */
  function layout(spec) {
    const a = arrange(spec);
    const boxes = [];
    for (const p of a.placed) {
      for (const b of p.g.boxes) {
        boxes.push(Object.assign({ id: b.obj.id, thing: b.obj.thing }, shift(b.box, p.dx, p.dy)));
      }
    }
    return { width: a.width, height: a.height, boxes };
  }

  const attrText = v => String(v == null ? '' : v).replace(/[^\w -]/g, '');

  /** Zimmer aus einer Spec. Jedes Objekt liegt in <g data-id="..."> mit großer, unsichtbarer Tippfläche. */
  function room(spec) {
    const a = arrange(spec);
    const wall = spec && /^#[0-9a-f]{6}$/i.test(spec.wall) ? spec.wall : WALLS[0];
    let out = R(0, 0, a.width, a.height, 14, wall, 0) +
      P(`M0 ${a.floor}H${a.width}V${a.height - 14}q0 14 -14 14H14q-14 0 -14 -14Z`, '#e9cfa4', 0) +
      S(`M0 ${a.floor}H${a.width}`, '#b98e58', 3);
    const names = [];
    for (const p of a.placed) {
      let inner = '';
      const hit = new Set();
      for (const l of p.g.layers) {
        const id = attrText(l.obj.id || l.obj.thing);
        let tap = '';
        if (!hit.has(l.obj)) {
          hit.add(l.obj);
          const b = p.g.boxes.find(x => x.obj === l.obj).box;
          const w = Math.max(b.w, 48), h = Math.max(b.h, 48);
          tap = `<rect x="${f(b.x - (w - b.w) / 2)}" y="${f(b.y - (h - b.h) / 2)}" width="${f(w)}" height="${f(h)}" fill="transparent" pointer-events="all"/>`;
          names.push(label(l.obj.thing, l.obj.color));
        }
        inner += `<g data-id="${id}">${tap}${l.svg}</g>`;
      }
      out += `<g transform="translate(${f(p.dx)} ${f(p.dy)})">${inner}</g>`;
    }
    return svg(`0 0 ${a.width} ${a.height}`, out, 'room: ' + names.join(', '));
  }

  // ---------- Zufallszimmer ----------

  const COUNTABLE = new Set(['cat', 'dog', 'ball', 'box', 'chair', 'lamp', 'book', 'bag', 'hat', 'pillow', 'plant',
    'pencil', 'robot', 'pizza', 'cake', 'phone', 'tablet']);
  const FREE = ['cat', 'dog', 'ball', 'robot', 'bag', 'box', 'chair', 'lamp', 'plant', 'bin', 'window', 'mirror', 'table'];
  const NOT_IN_ROOM = new Set(['house', 'bike']);

  const pick = (list, rng) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
  function shuffle(list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.min(i, Math.floor(rng() * (i + 1)));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /** Höchste Anzahl, die an dieser Stelle noch gut zu sehen ist. */
  function maxN(o) {
    if (!COUNTABLE.has(o.thing)) return 1;
    if (!o.rel) return 3;
    if (o.rel === 'behind' || o.rel === 'in front of' || o.thing === 'pencil') return 1;
    if (o.rel === 'next to') return 2;
    const limit = o.rel === 'on' ? (SURFACE[o.base] || { w: 0 }).w
      : o.rel === 'under' ? (CLEAR[o.base] || { w: 0 }).w : (OPEN[o.base] || { w: 0 }).w;
    // Kopien sollen nicht kleiner als 60 % werden
    const fit = Math.floor((limit + 5) / (ART[o.thing].w * 0.6 + 5));
    return Math.max(1, Math.min(3, fit));
  }

  function newObject(thing, rng, extra) {
    const o = Object.assign({ id: thing, thing, color: null, n: 1 }, extra || {});
    if (THINGS[thing].colors) o.color = pick(THINGS[thing].colors, rng);
    return o;
  }

  function randomRoom(rng, opts) {
    const r = rng || Math.random;
    const count = Math.min(8, Math.max(2, Math.floor((opts && opts.count) || 5)));
    const pairs = Math.min(Math.floor(count / 2), 2 + (count > 5 && r() < 0.5 ? 1 : 0));
    const used = new Set();
    const objects = [];
    let wallWidth = 0;
    const takeWall = t => {
      if (!own(WALL_THINGS, t)) return true;
      const w = (t === 'shelf' ? 108 : ART[t].w) + GAP;
      if (wallWidth + w > ROOM_W) return false;
      wallWidth += w;
      return true;
    };
    let made = 0;
    // Erst die Lage wählen, dann ein Paar, damit alle sechs Lagen gleich oft vorkommen.
    for (let tries = 0; made < pairs && tries < 80; tries++) {
      const rel = pick(RELS, r);
      const options = PLACES.filter(p => p.rel === rel && !used.has(p.thing) && !used.has(p.base) &&
        !NOT_IN_ROOM.has(p.base) && !NOT_IN_ROOM.has(p.thing));
      if (!options.length) continue;
      const p = pick(options, r);
      if (!takeWall(p.base)) continue;
      used.add(p.thing).add(p.base);
      const base = newObject(p.base, r);
      const dep = newObject(p.thing, r, { rel: p.rel, base: p.base });
      const m = maxN(dep);
      if (m > 1 && r() < 0.35) dep.n = 2 + Math.floor(r() * (m - 1));
      objects.push([base, dep]);
      made++;
    }
    let total = made * 2;
    for (const t of shuffle(FREE, r)) {
      if (total >= count) break;
      if (used.has(t) || !takeWall(t)) continue;
      used.add(t);
      const o = newObject(t, r);
      if (COUNTABLE.has(t) && r() < 0.35) o.n = 2 + Math.floor(r() * 2);
      objects.push([o]);
      total++;
    }
    return { wall: pick(WALLS, r), objects: [].concat(...shuffle(objects, r)) };
  }

  /** Zweites Bild mit 2 bis 4 Unterschieden. changes: [{ id, thing, key: 'color'|'n', from, to }] */
  function variant(spec, rng) {
    const r = rng || Math.random;
    const copy = { wall: spec.wall, objects: spec.objects.map(o => Object.assign({}, o)) };
    const isBase = o => copy.objects.some(d => d.rel && (d.base === o.id || d.base === o.thing));
    const options = [];
    for (const o of copy.objects) {
      if (!own(THINGS, o.thing)) continue;
      if (THINGS[o.thing].colors && own(COLORS, o.color)) options.push({ o, key: 'color' });
      if (!isBase(o) && maxN(o) > 1) options.push({ o, key: 'n' });
    }
    const want = 2 + Math.floor(r() * 3);
    const order = shuffle(options, r);
    // Möglichst verschiedene Dinge ändern
    const seen = new Set();
    const first = [], rest = [];
    for (const c of order) {
      (seen.has(c.o) ? rest : first).push(c);
      seen.add(c.o);
    }
    const changes = [];
    for (const { o, key } of first.concat(rest).slice(0, want)) {
      const from = key === 'n' ? clampN(o.n) : o.color;
      let list;
      if (key === 'n') {
        list = [1, 2, 3].filter(v => v <= maxN(o) && v !== from);
      } else {
        list = THINGS[o.thing].colors.filter(v => v !== from);
      }
      const to = pick(list, r);
      o[key] = to;
      changes.push({ id: o.id, thing: o.thing, key, from, to });
    }
    return { spec: copy, changes };
  }

  // ---------- Menschen ----------

  /** Kopf mit Mittelpunkt (0,0), Radius etwa 30. */
  function headArt(p) {
    const h = p.hair, child = p.age === 'child';
    let back = '', front = '';
    switch (p.style) {
      case 'long': back = P('M-33 30C-42 -20 -28 -40 0 -40C28 -40 42 -20 33 30Q18 36 14 22L-14 22Q-18 36 -33 30Z', h);
        front = P('M-29 -4C-30 -28 -14 -34 2 -33C22 -32 31 -20 29 -4C18 -8 8 -16 4 -24C-4 -12 -16 -6 -29 -4Z', h); break;
      case 'bun': back = C(0, -36, 14, h) + P('M-31 8C-36 -22 -20 -35 0 -35C20 -35 36 -22 31 8Z', h);
        front = P('M-29 -6C-30 -26 -14 -32 0 -32C14 -32 30 -26 29 -6C18 -18 8 -22 0 -22C-8 -22 -18 -18 -29 -6Z', h); break;
      case 'bald': back = C(-27, -2, 10, h) + C(27, -2, 10, h);
        front = S('M-7 -27q7 -5 15 -1', h, 3.5); break;
      case 'short': front = P('M-29 -3C-34 -30 -16 -36 0 -36C16 -36 34 -30 29 -3Q26 -18 18 -20Q0 -16 -18 -21Q-26 -18 -29 -3Z', h); break;
      case 'side': front = P('M-29 -3C-34 -28 -18 -37 2 -36C24 -36 34 -22 29 -3Q28 -16 20 -23Q4 -10 -22 -16Q-27 -12 -29 -3Z', h); break;
      case 'curly':
        back = [[-27, -6], [-30, 10], [-22, -24], [-7, -32], [10, -32], [24, -23], [30, -6], [29, 10]]
          .map(([x, y]) => C(x, y, 11, h)).join('');
        front = [[-18, -23], [-4, -27], [11, -26], [22, -18]].map(([x, y]) => C(x, y, 8, h, 0)).join(''); break;
      case 'pigtails': back = [-1, 1].map(s => P(`M${s * 24} -12C${s * 48} -18 ${s * 48} 16 ${s * 37} 24C${s * 32} 12 ${s * 24} 8 ${s * 22} -2Z`, h)).join('');
        front = P('M-29 -4C-31 -28 -16 -34 0 -34C16 -34 31 -28 29 -4Q20 -18 8 -18L2 -28L-4 -18Q-20 -18 -29 -4Z', h) +
          C(-29, -10, 4.5, '#e8453c', 1.8) + C(29, -10, 4.5, '#e8453c', 1.8); break;
      case 'spiky': front = P('M-29 -4L-32 -20L-22 -22L-22 -36L-9 -30L-1 -43L7 -31L21 -38L20 -24L32 -22L29 -4Q22 -17 0 -17Q-22 -17 -29 -4Z', h); break;
      case 'puffs': back = C(-24, -24, 15, h) + C(24, -24, 15, h);
        front = P('M-29 -3C-32 -28 -16 -32 0 -32C16 -32 32 -28 29 -3C20 -20 10 -20 0 -20C-10 -20 -20 -20 -29 -3Z', h) +
          C(-19, -20, 4, '#ffd22e', 1.6) + C(19, -20, 4, '#ffd22e', 1.6); break;
      default: front = P('M-31 2C-38 -30 -16 -39 0 -38C20 -39 38 -28 31 2Q24 -6 24 -14Q14 -8 6 -17Q-2 -9 -12 -16Q-18 -8 -24 -14Q-24 -6 -31 2Z', h);
    }
    const ey = child ? 1 : -1, er = child ? 4.6 : 3.6;
    let face = C(-28, 4, 6, p.skin, 2.2) + C(28, 4, 6, p.skin, 2.2) +
      E(0, 1, child ? 29 : 27, child ? 28 : 31, p.skin);
    let detail = [-11, 11].map(x => C(x, ey, er, INK, 0) + C(x - 1.4, ey - 1.5, er * 0.34, '#fff', 0)).join('') +
      [-18, 18].map(x => E(x, 11, 5, 3, '#ff5f7e', 0, 'opacity=".35"')).join('') +
      S('M0 5q3 5 -1 6', tint(p.skin, -0.35), 2) +
      S(`M-16 ${ey - 8}q5 -3 10 -1M6 ${ey - 9}q5 -2 10 1`, tint(p.hair, -0.35), 2.2);
    if (p.beard) {
      detail += P('M-25 8Q-22 34 0 34Q22 34 25 8Q14 20 8 14L-8 14Q-14 20 -25 8Z', h, 2.2) +
        E(0, 19, 8, 4.5, '#fff', 1.8);
    } else {
      detail += p.gender === 'f'
        ? P('M-8 17Q0 20 8 17Q6 25 0 25Q-6 25 -8 17Z', '#c93a55', 1.8)
        : S('M-9 18Q0 26 9 18', INK, 2.6);
    }
    if (p.moustache) detail += P('M0 13Q8 10 14 17Q6 19 0 16Q-6 19 -14 17Q-8 10 0 13Z', h, 1.8);
    if (p.age === 'old') detail += S('M-22 -4l-4 -2M-22 2l-4 1M22 -4l4 -2M22 2l4 1M-8 -18h16', tint(p.skin, -0.3), 1.6);
    if (p.freckles) detail += [[-19, 8], [-15, 11], [19, 8], [15, 11]].map(([x, y]) => C(x, y, 1.2, '#b0603a', 0)).join('');
    if (p.glasses) {
      detail += C(-11, ey, 8.5, 'none', 2.4) + C(11, ey, 8.5, 'none', 2.4) + S(`M-2.5 ${ey}h5M-19.5 ${ey}l-7 -1M19.5 ${ey}l7 -1`, INK, 2.4);
    }
    return back + face + detail + front;
  }

  function face(personId, opts) {
    if (!own(PEOPLE, personId)) return '';
    const p = PEOPLE[personId];
    return svg('-50 -52 100 100',
      P('M-30 48Q-28 28 0 28Q28 28 30 48Z', p.shirt) + at(0, -3, p.age === 'child' ? 0.98 : 1, headArt(p)),
      p.name, sizeOf(opts, 96));
  }

  /** Ganze Figur, Füße bei (0,0). */
  function figure(id) {
    const p = PEOPLE[id];
    const k = p.age === 'child' ? 0.86 : 1;
    const dress = p.gender === 'f';
    return at(0, 0, k,
      R(-10, -18, 8, 18, 3, '#4a5a8a', 2) + R(2, -18, 8, 18, 3, '#4a5a8a', 2) +
      (dress ? P('M-9 -40L9 -40L18 -12L-18 -12Z', p.shirt, 2.4) : R(-13, -40, 26, 25, 7, p.shirt, 2.4)) +
      tube('M-11 -35L-18 -22', p.skin, 3.5) + tube('M11 -35L18 -22', p.skin, 3.5) +
      at(0, -54, p.age === 'child' ? 0.6 : 0.54, headArt(p)));
  }

  // ---------- Haus ----------

  const HOUSE_W = 360, HOUSE_H = 448;
  const AREAS = {
    'attic': { x: 92, y: 22, w: 176, h: 78, wall: '#e8d3b0' },
    'bedroom': { x: 14, y: 100, w: 190, h: 92, wall: '#dfe6ff' },
    'bathroom': { x: 204, y: 100, w: 142, h: 92, wall: '#d4f1f4' },
    'living room': { x: 14, y: 192, w: 180, h: 92, wall: '#ffeccc' },
    'dining room': { x: 194, y: 192, w: 152, h: 92, wall: '#fbe0e0' },
    'kitchen': { x: 14, y: 284, w: 200, h: 92, wall: '#e6f5d6' },
    'hall': { x: 214, y: 284, w: 132, h: 92, wall: '#efe4f8' },
    'garden': { x: 4, y: 378, w: 352, h: 66, wall: '#c8ecff' }
  };
  /* Stehplätze für Bewohner (x, Boden) */
  const SPOTS = {
    'attic': [[180, 96], [148, 96], [214, 96]],
    'bedroom': [[150, 188], [180, 188], [118, 188]],
    'bathroom': [[280, 188], [318, 188], [248, 188]],
    'living room': [[134, 280], [168, 280], [102, 280]],
    'dining room': [[270, 280], [326, 280], [214, 280]],
    'kitchen': [[134, 372], [170, 372], [98, 372]],
    'hall': [[280, 372], [246, 372], [314, 372]],
    'garden': [[150, 436], [200, 436], [110, 436]]
  };

  const use = (thing, x, y, s, color) => at(x, y, s, ART[thing].draw(hexOf(thing, color)));

  function furnish(id) {
    switch (id) {
      case 'attic':
        return C(180, 50, 12, '#a9dcff') + S('M180 38v24M168 50h24', INK, 2) +
          use('box', 123, 98, 0.58) + use('box', 127, 69, 0.4) + use('box', 238, 98, 0.5, 'red') +
          S('M98 96q4 -14 18 -18M262 96q-4 -14 -18 -18', '#b98e58', 2);
      case 'bedroom':
        return use('window', 106, 152, 0.62) + use('bed', 70, 190, 0.66, 'blue') + use('lamp', 186, 190, 0.6, 'yellow') +
          use('carpet', 140, 191, 0.5, 'purple');
      case 'bathroom':
        return use('mirror', 315, 157, 0.52, 'blue') +
          R(301, 160, 30, 10, 4, '#fff') + R(312, 170, 8, 20, 2, '#fff') + tube('M316 160v-5h-6', '#b9c0d0', 2) +
          tube('M216 166v-36q0 -8 12 -6', '#b9c0d0', 3) + P('M224 120l10 4l-3 7l-9 -4z', '#b9c0d0', 2) +
          S('M226 136v5M233 139v5M228 148v4', '#2f9be0', 2.5) +
          P('M210 160h56v10q0 16 -16 16h-24q-16 0 -16 -16z', '#fff') + R(207, 156, 62, 8, 4, '#fff') +
          C(222, 154, 5, '#fff', 1.6) + C(232, 152, 7, '#fff', 1.6) + C(244, 154, 5, '#fff', 1.6) +
          S('M218 190l4 -5M258 190l-4 -5', INK, 4);
      case 'living room':
        return use('sofa', 68, 282, 0.62, 'green') +
          R(150, 262, 40, 20, 2, '#a96f3d') + R(146, 226, 48, 34, 4, '#454350') + R(151, 231, 38, 24, 2, '#8fd0ff', 1.6) +
          S('M156 249l12 -12', '#fff', 3) + use('window', 68, 226, 0.4);
      case 'dining room':
        return use('lamp', 270, 260, 0, 'red') + S('M270 192v18', INK, 2.5) + P('M256 222q0 -14 14 -14t14 14z', '#e8453c') +
          use('chair', 222, 282, 0.5) + '<g transform="translate(318 282) scale(-.5 .5)">' + ART.chair.draw(hexOf('chair')) + '</g>' +
          use('table', 270, 282, 0.56) + use('cake', 270, 239, 0.52);
      case 'kitchen':
        return use('fridge', 40, 374, 0.64) +
          R(68, 334, 44, 40, 3, '#fff') + R(68, 330, 44, 7, 2, '#8b93a8') + R(75, 346, 30, 20, 3, '#454350', 2) +
          S('M76 341h4M88 341h4M100 341h4', INK, 3) + R(76, 318, 24, 12, 3, '#e8453c') + S('M72 320h4M100 320h5', INK, 3) +
          R(150, 338, 58, 36, 3, '#c9904f') + R(147, 333, 64, 8, 2, '#a96f3d') + S('M179 342v30M172 354h2M184 354h2', INK, 2.2) +
          use('pizza', 180, 333, 0.62) + R(148, 292, 60, 24, 3, '#c9904f') + S('M178 292v24M171 306h2M183 306h2', INK, 2.2);
      case 'hall':
        return use('door', 240, 374, 0.6, 'red') +
          P('M280 374v-12h16v-14h16v-14h16v-14h16v54z', '#c9904f') + S('M282 340L338 300', INK, 5) + S('M282 340L338 300', '#a96f3d', 2) +
          S('M284 340v20M306 324v22M328 308v22', INK, 2) +
          use('hat', 278, 322, 0.46, 'blue') + C(278, 322, 2.5, INK, 0);
      default: // garden
        return C(34, 397, 10, '#ffd22e', 2) +
          R(53, 410, 10, 28, 2, '#a96f3d') + C(46, 405, 15, '#57bd45') + C(70, 405, 15, '#57bd45') + C(58, 393, 16, '#57bd45') +
          C(52, 404, 3, '#e8453c', 1) + C(68, 398, 3, '#e8453c', 1) +
          S('M236 420h104M236 430h104', INK, 5) + S('M236 420h104M236 430h104', '#fff', 2) +
          [240, 260, 280, 300, 320, 340].map(x => P(`M${x - 4} 436v-22l4 -5l4 5v22z`, '#fff', 2)).join('') +
          [[92, '#ff5fa2'], [214, '#9a55d4'], [230, '#ff8a14']].map(([x, c]) =>
            S(`M${x} 439v-12`, '#2c7a2a', 2.5) + [[-4, 0], [4, 0], [0, -4], [0, 4]]
              .map(([dx, dy]) => C(x + dx, 425 + dy, 3.6, c, 1.2)).join('') + C(x, 425, 3, '#ffd22e', 1.2)).join('');
    }
  }

  /** Haus im Querschnitt. who: { roomId: [PersonenId oder Tier] }, highlight: roomId. */
  function house(opts) {
    const o = opts || {};
    const who = o.who || {};
    let out = R(0, 0, HOUSE_W, HOUSE_H, 14, '#d9f0ff', 0) +
      R(286, 32, 18, 50, 2, '#a96f3d') +
      P(`M4 102L180 6L356 102Z`, '#d9473c', 3);
    for (const room of ROOMS) {
      const a = AREAS[room.id];
      let g = '';
      if (room.id === 'attic') {
        g += P('M74 100L132 30Q180 14 228 30L286 100Z', a.wall);
      } else if (room.id === 'garden') {
        g += R(a.x, a.y, a.w, a.h, 10, a.wall, 0) +
          P(`M4 424H356V434Q356 444 346 444H14Q4 444 4 434Z`, '#7ccf57', 0) + S('M4 424H356', '#3f9a3a', 2.5);
      } else {
        g += R(a.x, a.y, a.w, a.h, 0, a.wall, 3) + R(a.x + 2, a.y + a.h - 8, a.w - 4, 6, 0, '#d8b383', 0);
      }
      g += furnish(room.id);
      const list = Array.isArray(who[room.id]) ? who[room.id].slice(0, 3) : [];
      list.forEach((id, i) => {
        const [x, y] = SPOTS[room.id][i];
        if (own(PEOPLE, id)) {
          g += `<g data-person="${id}">${at(x, y, room.id === 'attic' || room.id === 'garden' ? 0.8 : 0.96, figure(id))}</g>`;
        } else if (own(THINGS, id)) {
          g += `<g data-person="${id}">${use(id, x, y, 0.7)}</g>`;
        }
      });
      out += `<g data-room="${room.id}">${g}</g>`;
    }
    if (own(AREAS, o.highlight)) {
      const a = AREAS[o.highlight];
      const mark = o.highlight === 'attic'
        ? 'M74 100L132 30Q180 14 228 30L286 100Z'
        : `M${a.x + 4} ${a.y + 4}h${a.w - 8}v${a.h - 8}h${8 - a.w}Z`;
      out += `<g class="vs-mark" pointer-events="none">${S(mark, INK, 10)}${S(mark, '#ff2f7a', 6)}</g>`;
    }
    return svg(`0 0 ${HOUSE_W} ${HOUSE_H}`, out, 'house');
  }

  // ---------- Familie ----------

  const parentsOf = (tree, id) => (tree.people[id] && tree.people[id].parents) || [];
  const siblings = (tree, a, b) => a !== b && parentsOf(tree, a).some(p => parentsOf(tree, b).includes(p));

  /** Was ist `to` für `from`? */
  function relation(tree, from, to) {
    const people = tree && tree.people;
    if (!people || !own(people, from) || !own(people, to) || from === to) return null;
    const female = PEOPLE[to].gender === 'f';
    if (people[from].partner === to) return 'partner';
    const parents = parentsOf(tree, from);
    if (parents.includes(to)) return female ? 'mum' : 'dad';
    if (siblings(tree, from, to)) return female ? 'sister' : 'brother';
    if (parents.some(p => parentsOf(tree, p).includes(to))) return female ? 'grandma' : 'grandpa';
    // Geschwister eines Elternteils und deren Partner
    const uncles = Object.keys(people).filter(id => parents.some(p => siblings(tree, p, id)));
    if (uncles.includes(to) || uncles.some(u => people[u].partner === to && !parents.includes(to))) {
      return female ? 'aunt' : 'uncle';
    }
    if (parentsOf(tree, to).some(p => uncles.includes(p))) return 'cousin';
    return null;
  }

  const SLOT = 84, TREE_W = 344, ROW_Y = [40, 152, 264];

  /** Positionen: Großeltern, ihre Kinder mit Partnern (Blutsverwandte innen), darunter die Enkel. */
  function treeLayout(tree) {
    const people = tree.people;
    const ids = Object.keys(people);
    const roots = ids.filter(id => !parentsOf(tree, id).length &&
      (!people[id].partner || !parentsOf(tree, people[id].partner).length));
    const children = ids.filter(id => parentsOf(tree, id).some(p => roots.includes(p)));
    const pos = {};
    const mid = TREE_W / 2;
    roots.forEach((id, i) => { pos[id] = { x: mid + (i - (roots.length - 1) / 2) * SLOT, y: ROW_Y[0] }; });
    const couples = children.map((c, i) => {
      const partner = people[c].partner;
      return partner ? (i === 0 && children.length > 1 ? [partner, c] : [c, partner]) : [c];
    });
    const total = couples.reduce((n, c) => n + c.length, 0);
    let x = mid - (total * SLOT) / 2 + SLOT / 2;
    for (const couple of couples) {
      for (const id of couple) { pos[id] = { x, y: ROW_Y[1] }; x += SLOT; }
      const kids = ids.filter(id => parentsOf(tree, id).some(p => couple.includes(p)));
      const center = couple.reduce((s, id) => s + pos[id].x, 0) / couple.length;
      kids.forEach((id, i) => { pos[id] = { x: center + (i - (kids.length - 1) / 2) * SLOT, y: ROW_Y[2] }; });
    }
    return { pos, roots, children };
  }

  function family(tree, opts) {
    const o = opts || {};
    const marked = [].concat(o.highlight || []);
    const { pos } = treeLayout(tree);
    const ids = Object.keys(tree.people).filter(id => pos[id] && own(PEOPLE, id));
    const line = d => S(d, '#6b5a78', 3.5);
    let lines = '', hearts = '', marks = '';
    const done = new Set();
    const families = new Map();
    for (const id of ids) {
      const partner = tree.people[id].partner;
      if (partner && !done.has(partner) && pos[partner]) {
        const a = pos[id], b = pos[partner];
        lines += line(`M${a.x} ${a.y}L${b.x} ${b.y}`);
        const x = (a.x + b.x) / 2, y = a.y;
        hearts += P(`M${x} ${y + 7}C${x - 13} ${y - 1} ${x - 7} ${y - 11} ${x} ${y - 4}C${x + 7} ${y - 11} ${x + 13} ${y - 1} ${x} ${y + 7}Z`, '#ff5a7a', 1.8);
      }
      done.add(id);
      const parents = parentsOf(tree, id).filter(p => pos[p]);
      if (parents.length) {
        const key = parents.slice().sort().join('+');
        if (!families.has(key)) families.set(key, { parents, kids: [] });
        families.get(key).kids.push(id);
      }
    }
    for (const { parents, kids } of families.values()) {
      const px = parents.reduce((s, p) => s + pos[p].x, 0) / parents.length;
      const py = pos[parents[0]].y;
      const bar = pos[kids[0]].y - 50;
      const xs = kids.map(k => pos[k].x).concat(px);
      lines += line(`M${px} ${py}V${bar}M${Math.min(...xs)} ${bar}H${Math.max(...xs)}` +
        kids.map(k => `M${pos[k].x} ${bar}V${pos[k].y - 24}`).join(''));
    }
    let nodes = '';
    for (const id of ids) {
      const p = PEOPLE[id], { x, y } = pos[id];
      const on = marked.includes(id), me = id === tree.me;
      if (on) marks += R(x - 40, y - 39, 80, 94, 14, '#fff0a8', 0, 'stroke="#ff2f7a" stroke-width="4.5"');
      let g = C(x, y, 32, me ? '#ffe066' : '#d8ebff', me ? 4 : 2.5) +
        at(x, y + 1, 0.68, headArt(p)) +
        R(x - 34, y + 30, 68, 21, 10, '#fff', 2) +
        `<text x="${x}" y="${y + 45.5}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14.5" font-weight="700" fill="${INK}">${p.name}</text>`;
      if (me) {
        let star = '';
        for (let i = 0; i < 10; i++) {
          const a = Math.PI * i / 5 - Math.PI / 2, r = i % 2 ? 5.5 : 12;
          star += (i ? 'L' : 'M') + f(x + 27 + Math.cos(a) * r) + ' ' + f(y - 24 + Math.sin(a) * r);
        }
        g += P(star + 'Z', '#ff8a14', 2);
      }
      nodes += `<g data-person="${id}">${g}</g>`;
    }
    return svg(`0 0 ${TREE_W} 322`, marks + lines + hearts + nodes, 'family tree');
  }

  return {
    THINGS, COLORS, RELS, PLACES, ROOMS, PEOPLE, TREES,
    relation, randomRoom, variant, item, place, room, layout, house, face, family
  };
});
