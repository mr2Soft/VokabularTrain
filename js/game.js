/*
 * Spielfigur „Hüpfi“: Sterne, Entwicklung, Kleiderschrank, Serie, Abzeichen, Zeichnung (ohne DOM, testbar mit Node).
 * Alle Grafiken sind Inline-SVG, es werden keine externen Dateien gebraucht.
 */
(function (root, factory) {
  const core = typeof module === 'object' && module.exports ? require('./core.js') : root.VocabCore;
  const api = factory(core);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VocabGame = api;
})(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';

  const DEFAULT_NAME = 'Hüpfi';
  const NAME_MAX = 20;
  const STARS = { training: 2, retry: 1, free: 1 };
  const FREE_MAX = 40;  // Sterne pro Tag im freien Spiel
  const DAY_BONUS = 10;

  // ---------- Entwicklung ----------

  const STAGES = [
    { name: 'Hüpf-Baby', min: 0 },
    { name: 'Flitzer', min: 60 },
    { name: 'Springer', min: 200 },
    { name: 'Akrobat', min: 450 },
    { name: 'Champion', min: 900 },
    { name: 'Legende', min: 1600 }
  ];

  /** Stufe zu den insgesamt verdienten Sternen. progress = 0..1 auf dem Weg zur nächsten Stufe. */
  function stageOf(earned) {
    const e = Math.max(0, Number(earned) || 0);
    let index = 0;
    while (index + 1 < STAGES.length && e >= STAGES[index + 1].min) index++;
    const s = STAGES[index];
    const next = index + 1 < STAGES.length ? STAGES[index + 1].min : null;
    return { index, name: s.name, min: s.min, next, progress: next === null ? 1 : (e - s.min) / (next - s.min) };
  }

  // ---------- Kleiderschrank ----------

  function color(id, name, price, light, base, dark) {
    return { id, slot: 'color', name, price, icon: '🎨', light, base, dark };
  }
  function item(slot, id, name, price, icon) {
    return { id, slot, name, price, icon };
  }

  const ITEMS = [
    color('color-orange', 'Mandarine', 0, '#ffd08a', '#ff9633', '#d96511'),
    color('color-blue', 'Himmelblau', 0, '#b5e2ff', '#47a8f5', '#1f6fc4'),
    color('color-green', 'Apfelgrün', 20, '#d6f79a', '#83cc3c', '#4b8f1c'),
    color('color-red', 'Kirschrot', 30, '#ffb0a0', '#f25548', '#b82a2c'),
    color('color-yellow', 'Sonnengelb', 40, '#fff6b0', '#ffd22e', '#d89a00'),
    color('color-mint', 'Türkis', 50, '#bff7ea', '#34cbb4', '#0f8a7e'),
    color('color-violet', 'Traube', 60, '#dcc4ff', '#9b6ae8', '#6238ad'),
    color('color-berry', 'Himbeere', 70, '#ffc2dc', '#f0609c', '#b52c68'),
    color('color-galaxy', 'Galaxie', 180, '#a99cff', '#5b4bc4', '#241a66'),
    color('color-rainbow', 'Regenbogen', 250, '#ffffff', '#ff8a5c', '#6a4bb0'),

    item('hat', 'hat-cap', 'Kappe', 30, '🧢'),
    item('hat', 'hat-beanie', 'Bommelmütze', 40, '🧶'),
    item('hat', 'hat-party', 'Partyhut', 50, '🎉'),
    item('hat', 'hat-flowers', 'Blumenkranz', 60, '🌼'),
    item('hat', 'hat-straw', 'Strohhut', 70, '👒'),
    item('hat', 'hat-headphones', 'Kopfhörer', 90, '🎧'),
    item('hat', 'hat-propeller', 'Propellerkappe', 100, '🚁'),
    item('hat', 'hat-chef', 'Kochmütze', 110, '🍳'),
    item('hat', 'hat-pirate', 'Piratenhut', 140, '🏴‍☠️'),
    item('hat', 'hat-wizard', 'Zauberhut', 180, '🧙'),
    item('hat', 'hat-crown', 'Krone', 250, '👑'),

    item('extra', 'extra-glasses', 'Runde Brille', 25, '👓'),
    item('extra', 'extra-bowtie', 'Fliege', 35, '🎀'),
    item('extra', 'extra-scarf', 'Ringelschal', 45, '🧣'),
    item('extra', 'extra-sunglasses', 'Sonnenbrille', 60, '🕶️'),
    item('extra', 'extra-balloon', 'Luftballon', 75, '🎈'),
    item('extra', 'extra-starglasses', 'Sternenbrille', 90, '🤩'),
    item('extra', 'extra-backpack', 'Rucksack', 110, '🎒'),
    item('extra', 'extra-wings', 'Flügel', 220, '🪽'),

    item('world', 'world-meadow', 'Wiese', 0, '🌳'),
    item('world', 'world-beach', 'Strand', 60, '🏖️'),
    item('world', 'world-snow', 'Schneeland', 80, '❄️'),
    item('world', 'world-jungle', 'Dschungel', 100, '🌴'),
    item('world', 'world-sea', 'Unter Wasser', 130, '🐠'),
    item('world', 'world-city', 'Stadt bei Nacht', 160, '🌃'),
    item('world', 'world-space', 'Weltraum', 200, '🚀'),
    item('world', 'world-candy', 'Zuckerland', 240, '🍭')
  ];

  const BY_ID = new Map(ITEMS.map(i => [i.id, i]));
  const DEFAULT_WORN = { color: 'color-orange', hat: null, extra: null, world: 'world-meadow' };

  // ---------- Zustand ----------

  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const count = v => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  const isDay = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);

  /** Ergänzt fehlende oder kaputte Felder (ändert das Objekt und gibt es zurück). */
  function ensure(game) {
    const g = isObj(game) ? game : {};
    if (typeof g.name !== 'string' || !g.name.trim()) g.name = DEFAULT_NAME;
    g.stars = count(g.stars);
    g.earned = count(g.earned);
    if (!Array.isArray(g.owned)) g.owned = [];
    for (const i of ITEMS) if (i.price === 0 && !g.owned.includes(i.id)) g.owned.push(i.id);
    if (!isObj(g.worn)) g.worn = {};
    for (const slot of Object.keys(DEFAULT_WORN)) {
      const it = BY_ID.get(g.worn[slot]);
      if (!it || it.slot !== slot || !g.owned.includes(it.id)) g.worn[slot] = DEFAULT_WORN[slot];
    }
    if (!Array.isArray(g.days)) g.days = [];
    else if (!g.days.every(isDay)) g.days = g.days.filter(isDay);
    if (!isObj(g.free) || !isDay(g.free.day)) g.free = { day: '', count: 0 };
    else g.free.count = count(g.free.count);
    if (!isObj(g.badges)) g.badges = {};
    g.tamed = count(g.tamed);
    g.spoken = count(g.spoken);
    return g;
  }

  function addStars(g, n) {
    g.stars += n;
    g.earned += n;
    return n;
  }

  /** Vergibt Sterne für eine richtige Antwort und gibt die Anzahl zurück. */
  function award(game, opts) {
    const g = ensure(game);
    const kind = opts && opts.kind;
    const n = STARS[kind] || 0;
    if (kind === 'free') {
      const day = C.dayKey(opts.now == null ? Date.now() : opts.now);
      if (g.free.day !== day) g.free = { day, count: 0 };
      if (g.free.count >= FREE_MAX) return 0;
      g.free.count += n;
    }
    return addStars(g, n);
  }

  /** Trägt den Trainingstag ein. Bonus nur für die erste fertige Runde des Tages. */
  function finishDay(game, now) {
    const g = ensure(game);
    const day = C.dayKey(now == null ? Date.now() : now);
    if (g.days.includes(day)) return 0;
    g.days.push(day);
    g.days.sort();
    return addStars(g, DAY_BONUS);
  }

  function buy(game, id) {
    const g = ensure(game);
    const it = BY_ID.get(id);
    if (!it) return { ok: false, reason: 'unknown' };
    if (g.owned.includes(id)) return { ok: false, reason: 'owned' };
    if (g.stars < it.price) return { ok: false, reason: 'stars' };
    g.stars -= it.price;
    g.owned.push(id);
    return { ok: true, reason: '' };
  }

  /** Zieht etwas an. Hut und Extra werden durch nochmaliges Antippen wieder ausgezogen. */
  function wear(game, id) {
    const g = ensure(game);
    const it = BY_ID.get(id);
    if (!it) return { ok: false, reason: 'unknown' };
    if (!g.owned.includes(id)) return { ok: false, reason: 'locked' };
    const off = (it.slot === 'hat' || it.slot === 'extra') && g.worn[it.slot] === id;
    g.worn[it.slot] = off ? null : id;
    return { ok: true, reason: '' };
  }

  // ---------- Serie und Abzeichen ----------

  /** Tagesnummer aus YYYY-MM-DD, unabhängig von der Sommerzeit. */
  function dayNumber(key) {
    const [y, m, d] = key.split('-').map(Number);
    return Date.UTC(y, m - 1, d) / 86400000;
  }

  /** count = Trainingstage der laufenden Serie, active = heute schon trainiert. */
  function streak(days, now) {
    const today = dayNumber(C.dayKey(now == null ? Date.now() : now));
    const nums = [...new Set((days || []).filter(isDay).map(dayNumber))]
      .filter(n => n <= today).sort((a, b) => b - a);
    const active = nums[0] === today;
    let n = 0;
    let prev = today;
    for (const d of nums) {
      if (prev - d > 2) break; // höchstens ein Pausentag
      n++;
      prev = d;
    }
    return { count: n, active };
  }

  function badge(id, icon, name, text, key, min) {
    return { id, icon, name, text, key, min };
  }

  const BADGES = [
    badge('first', '🌱', 'Losgehüpft', 'Das erste Training geschafft.', 'days', 1),
    badge('started25', '🔎', 'Entdecker', '25 Wörter angefangen.', 'started', 25),
    badge('mastered10', '⭐', 'Zehn sitzen', '10 Wörter sitzen.', 'mastered', 10),
    badge('mastered50', '🌟', 'Wortsammler', '50 Wörter sitzen.', 'mastered', 50),
    badge('mastered100', '🏆', 'Hunderter', '100 Wörter sitzen.', 'mastered', 100),
    badge('days3', '📅', 'Dranbleiber', 'An 3 Tagen trainiert.', 'days', 3),
    badge('days7', '🗓️', 'Eine Woche', 'An 7 Tagen trainiert.', 'days', 7),
    badge('days30', '🏅', 'Dauerhüpfer', 'An 30 Tagen trainiert.', 'days', 30),
    badge('streak5', '🔥', 'Serie', '5 Trainingstage in Folge.', 'streak', 5),
    badge('tamed5', '👾', 'Monsterfänger', '5 Fehlerwörter geknackt.', 'tamed', 5),
    badge('spoken10', '🎤', 'Mutig gesprochen', '10 Mal laut geübt.', 'spoken', 10),
    badge('spoken50', '📣', 'Sprachprofi', '50 Mal laut geübt.', 'spoken', 50),
    badge('legend', '👑', 'Legende', 'Die höchste Stufe erreicht.', 'earned', STAGES[STAGES.length - 1].min)
  ];

  /** Prüft die Ziele, merkt neue Abzeichen in game.badges und gibt sie zurück. */
  function checkBadges(game, stats, now) {
    const g = ensure(game);
    const s = stats || {};
    const value = key => {
      const v = s[key];
      if (Array.isArray(v)) return v.length;
      if (isObj(v)) return v.count || 0;
      return Number(v) || 0;
    };
    const fresh = BADGES.filter(b => !g.badges[b.id] && value(b.key) >= b.min);
    for (const b of fresh) g.badges[b.id] = now == null ? Date.now() : now;
    return fresh;
  }

  // ---------- Sprüche ----------

  const LINES = {
    hello: ['Hallo! Ich bin {name}. Hüpfen wir los?', 'Schön, dass du da bist!', 'Boing! Bereit für neue Wörter?',
      '{name} ist startklar. Du auch?'],
    right: ['Super!', 'Boing, richtig!', 'Genau so!', 'Stark gemacht!', 'Das sitzt!', 'Klasse, weiter so!'],
    wrong: ['Nicht schlimm, so lernt man.', 'Schau es dir kurz an. Gleich klappt es.', 'Fast! Das üben wir nochmal.',
      'Fehler helfen beim Lernen.'],
    close: ['Ganz knapp! Schau auf die Buchstaben.', 'Fast richtig! Nur ein kleiner Dreher.', 'So nah dran!'],
    done: ['Geschafft! Ich bin stolz auf dich.', 'Runde fertig. Das war gut!', 'Juhu! Mein Sprung wird immer höher.',
      'Für heute stark trainiert!'],
    back: ['Du bist wieder da! Wie schön.', '{name} hat sich auf dich gefreut.', 'Willkommen zurück! Los geht’s.'],
    sleep: ['Zzz … {name} ruht sich aus.', 'Psst … ich träume von Wörtern.', 'Bis morgen. Schlaf gut!']
  };

  function cleanName(name) {
    const n = C.normalize(String(name == null ? '' : name).replace(/[<>&"]/g, '')).slice(0, NAME_MAX);
    return n || DEFAULT_NAME;
  }

  /** Kurzer Spruch als reiner Text (mit textContent anzeigen). */
  function line(kind, name, rng) {
    const list = LINES[kind] || LINES.hello;
    const i = Math.min(list.length - 1, Math.floor((rng || Math.random)() * list.length));
    return list[i].split('{name}').join(cleanName(name));
  }

  // ---------- Zeichnen ----------

  const INK = '#33203a';
  let uidCounter = 0;

  const path = (d, fill, extra) => `<path d="${d}" fill="${fill}" ${extra || ''}/>`;
  const stroke = (d, col, w, extra) =>
    `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra || ''}/>`;
  const circle = (x, y, r, fill, extra) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra || ''}/>`;
  const ellipse = (x, y, rx, ry, fill, extra) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra || ''}/>`;
  const line2 = (col, w) => `stroke="${col}" stroke-width="${w || 2.5}" stroke-linejoin="round" stroke-linecap="round"`;

  function starPath(x, y, r, inner) {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const a = Math.PI * i / 5 - Math.PI / 2;
      const rr = i % 2 ? r * (inner || 0.48) : r;
      d += (i ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ' ' + (y + Math.sin(a) * rr).toFixed(1);
    }
    return d + 'Z';
  }
  function sparklePath(x, y, r) {
    return `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;
  }

  /*
   * Die Figur wird in eigenen Koordinaten gezeichnet: Kugel mit Radius 60 um (0,0).
   * Danach wird sie je nach Stufe verschoben und skaliert, so passen Hüte und Extras immer.
   */
  const LOOKS = [
    { scale: 0.68, eye: 1.2 },
    { scale: 0.82, eye: 1.08, shoes: ['#e8453c', '#ffffff'] },
    { scale: 0.88, eye: 1.02, shoes: ['#2f7de1', '#ffffff'], bands: '#2f7de1', head: 'sweatband' },
    { scale: 0.92, eye: 1, shoes: ['#7b4fd0', '#ffe066'], bands: '#ffd22e', head: 'starband', cape: ['#e8453c', '#a8232f'] },
    { scale: 0.96, eye: 1, shoes: ['#1e9e6a', '#ffffff'], bands: '#1e9e6a', head: 'laurel', medal: true },
    { scale: 0.96, eye: 1, shoes: ['#f2b705', '#fff6c2'], bands: '#f2b705', head: 'crown', medal: true,
      cape: ['#5b3fc4', '#2c1a78'], aura: true }
  ];

  /** Handpositionen je Stimmung: [linke Hand, linker Ellbogen, rechte Hand, rechter Ellbogen] */
  const ARMS = {
    idle: [[-74, 28], [-72, 10], [74, 28], [72, 10]],
    happy: [[-77, -30], [-76, 2], [77, -30], [76, 2]],
    sad: [[-57, 49], [-71, 29], [57, 49], [71, 29]],
    think: [[-72, 31], [-71, 12], [27, 38], [66, 48]],
    sleep: [[-62, 42], [-71, 22], [62, 42], [71, 22]]
  };

  function arm(side, hand, elbow, col, band) {
    const sx = side * 54;
    const d = `M${sx} 8Q${elbow[0]} ${elbow[1]} ${hand[0]} ${hand[1]}`;
    let s = stroke(d, col.dark, 14) + stroke(d, col.base, 9) +
      circle(hand[0], hand[1], 9.5, col.base, line2(col.dark)) +
      circle(hand[0] - 2.5, hand[1] - 3, 3, '#fff', 'opacity=".45"');
    if (band) {
      // Schweißband kurz vor der Hand (Punkt auf der Kurve)
      const t = 0.72, u = 1 - t;
      const x = u * u * sx + 2 * u * t * elbow[0] + t * t * hand[0];
      const y = u * u * 8 + 2 * u * t * elbow[1] + t * t * hand[1];
      s += circle(x.toFixed(1), y.toFixed(1), 7.5, band, line2('rgba(0,0,0,.25)', 1.5));
    }
    return s;
  }

  function foot(side, look, col) {
    const x = side * 25;
    if (!look.shoes) {
      return ellipse(x, 61, 15, 9, col.base, line2(col.dark)) + ellipse(x - 4, 58, 5, 2.5, '#fff', 'opacity=".4"');
    }
    const [main, trim] = look.shoes;
    // Turnschuh: Spitze zeigt nach außen
    return `<g transform="translate(${x} 60) scale(${side} 1)">` +
      path('M-13 -5Q-14 7 -8 9L16 9Q24 8 22 2Q19 -3 10 -4Q7 -11 -2 -10Q-12 -10 -13 -5Z', main, line2(INK, 2.2)) +
      path('M-12 4L22 4Q23 10 16 10L-8 10Q-12 9 -12 4Z', '#fff', line2(INK, 2)) +
      stroke('M-1 -5L7 -2M-3 -1L5 2', trim, 2.2) +
      circle(-7, -2, 2.6, trim) + '</g>';
  }

  function eyes(mood, k) {
    const cx = 22, cy = -8, rx = 15.5 * k, ry = 17.5 * k;
    let s = '';
    for (const side of [-1, 1]) {
      const x = side * cx;
      if (mood === 'happy') {
        s += stroke(`M${x - rx * 0.8} ${cy + 4}Q${x} ${cy - ry * 0.95} ${x + rx * 0.8} ${cy + 4}`, INK, 5.5);
        continue;
      }
      if (mood === 'sleep') {
        s += stroke(`M${x - rx * 0.8} ${cy}Q${x} ${cy + ry * 0.65} ${x + rx * 0.8} ${cy}`, INK, 4.5) +
          stroke(`M${x + side * rx * 0.65} ${cy + 3}l${side * 5} 3`, INK, 2.5);
        continue;
      }
      const look = mood === 'sad' ? [-side * 1.5, 5] : mood === 'think' ? [5, -6] : [-side * 1.5, 1];
      const px = x + look[0], py = cy + look[1];
      s += ellipse(x, cy, rx, ry, '#fff', line2(INK, 2.5)) +
        circle(px, py, 9.8 * k, INK) +
        circle(px - 3.4 * k, py - 3.8 * k, 3.6 * k, '#fff') +
        circle(px + 3.6 * k, py + 3.4 * k, 1.7 * k, '#fff');
      if (mood === 'sad') {
        // hängende Lider: innen hoch, außen tief
        s += stroke(`M${x - side * 13} ${cy - ry - 8}Q${x} ${cy - ry - 5} ${x + side * 13} ${cy - ry + 2}`, INK, 4);
      }
    }
    if (mood === 'think') {
      s += stroke(`M${-cx - 11} ${cy - ry - 4}q11 -2 22 1`, INK, 4) +
        stroke(`M${cx - 11} ${cy - ry - 8}q11 -8 22 -2`, INK, 4);
    }
    return s;
  }

  function mouth(mood) {
    switch (mood) {
      case 'happy':
        return path('M-19 16Q0 20 19 16Q16 40 0 40Q-16 40 -19 16Z', '#6e1f3a', line2(INK, 3)) +
          path('M-10 35Q0 24 10 35Q5 39 0 39Q-5 39 -10 35Z', '#ff7b8a');
      case 'sad':
        return stroke('M-13 32Q0 18 13 32', INK, 4.5) +
          path('M-34 8Q-27 19 -30 23Q-34 27 -38 23Q-41 19 -34 8Z', '#8fd6ff', line2('#2b8ccc', 1.8));
      case 'think':
        return stroke('M-9 26Q-2 22 4 25Q9 27 13 22', INK, 4.5);
      case 'sleep':
        return ellipse(0, 25, 6, 7.5, '#6e1f3a', line2(INK, 2.5));
      default:
        return stroke('M-15 20Q0 35 15 20', INK, 4.5) +
          stroke('M-18 21l5 -3M18 21l-5 -3', INK, 2.5);
    }
  }

  // ---------- Kopfschmuck der Stufen ----------

  function crownShape() {
    return path('M-32 -51L-37 -87L-18 -70L0 -95L18 -70L37 -87L32 -51Q0 -63 -32 -51Z', '#ffd22e', line2('#9a6400')) +
      stroke('M-31 -58Q0 -69 31 -58', '#fff3a6', 3) +
      circle(-37, -88, 4.5, '#ff5a6e', line2('#9a6400', 1.5)) + circle(0, -96, 5, '#4cc4ff', line2('#9a6400', 1.5)) +
      circle(37, -88, 4.5, '#ff5a6e', line2('#9a6400', 1.5)) +
      path('M0 -73l6 7-6 7-6-7z', '#ff5a6e', line2('#9a6400', 1.5));
  }

  function headDeco(kind, col) {
    switch (kind) {
      case 'tuft':
        return stroke('M-3 -58C-8 -78 -30 -80 -26 -68M0 -58C-3 -82 20 -92 22 -76M3 -58C10 -72 28 -70 26 -62', col.dark, 6);
      case 'cowlick':
        return path('M-14 -57Q-10 -76 12 -82Q2 -72 8 -68Q16 -76 30 -72Q16 -68 16 -56Z', col.base, line2(col.dark));
      case 'sweatband':
        return path('M-48 -37Q0 -60 48 -37L41 -46Q0 -71 -41 -46Z', '#fff', line2(INK, 2.2)) +
          stroke('M-43 -43Q0 -66 43 -43', '#2f7de1', 4);
      case 'starband':
        return path('M-48 -37Q0 -60 48 -37L41 -46Q0 -71 -41 -46Z', '#7b4fd0', line2(INK, 2.2)) +
          path(starPath(0, -58, 13), '#ffd22e', line2('#9a6400', 2));
      case 'laurel': {
        let s = '';
        for (const side of [-1, 1]) {
          s += stroke(`M${side * 47} -36Q${side * 38} -60 ${side * 10} -63`, '#2f7a33', 3);
          [[46, -40, 20], [40, -50, 38], [31, -58, 55], [20, -63, 72]].forEach(([x, y, a]) => {
            s += ellipse(0, 0, 5, 10, '#5cbf4a', `${line2('#2f7a33', 1.5)} transform="translate(${side * (x + 3)} ${y - 5}) rotate(${-side * (a - 40)})"`);
          });
        }
        return s + path(starPath(0, -64, 8), '#ffd22e', line2('#9a6400', 1.5));
      }
      case 'crown':
        return crownShape();
      default:
        return '';
    }
  }

  // ---------- Hüte ----------

  const HATS = {
    'hat-cap': () =>
      path('M-45 -40C-48 -86 48 -86 45 -40Q0 -57 -45 -40Z', '#2f7de1', line2('#163f7a')) +
      path('M22 -50Q66 -54 76 -36Q58 -34 40 -42Z', '#1f5fb8', line2('#163f7a')) +
      stroke('M-2 -72Q-22 -66 -26 -47M2 -72Q20 -66 22 -50', '#7fb6ff', 2) +
      circle(0, -73, 5, '#ffd22e', line2('#163f7a', 1.8)),
    'hat-beanie': () =>
      path('M-46 -41C-48 -92 48 -92 46 -41Q0 -60 -46 -41Z', '#e8453c', line2('#8e1f22')) +
      stroke('M-32 -62Q0 -76 32 -62', '#fff', 5) +
      path('M-50 -34Q0 -57 50 -34L45 -50Q0 -73 -45 -50Z', '#fff1e0', line2('#8e1f22')) +
      stroke('M-34 -45v-10M-17 -49v-11M0 -50v-11M17 -49v-11M34 -45v-10', '#e0b99a', 2) +
      circle(0, -83, 11, '#fff1e0', line2('#8e1f22')) + circle(-3, -86, 3, '#fff'),
    'hat-party': () =>
      path('M-27 -51L3 -111L29 -52Q0 -60 -27 -51Z', '#9b6ae8', line2('#4d2796')) +
      stroke('M-17 -69L18 -76M-7 -89L11 -92', '#ffd22e', 6) +
      circle(-2, -64, 3, '#5ee0c8') + circle(12, -62, 3, '#ff7bb0') + circle(2, -83, 2.5, '#5ee0c8') +
      stroke('M-27 -51Q0 -61 29 -52', '#fff', 4) +
      path(starPath(3, -111, 10), '#ffd22e', line2('#9a6400', 1.8)),
    'hat-flowers': () => {
      let s = stroke('M-49 -36Q0 -76 49 -36', '#3f9a3a', 6);
      [[-46, -40, '#ff7bb0'], [-27, -52, '#fff'], [0, -58, '#ffb02e'], [27, -52, '#b58cff'], [46, -40, '#fff']]
        .forEach(([x, y, c]) => {
          s += ellipse(x + 11, y - 1, 6, 3.5, '#5cbf4a', `transform="rotate(-25 ${x + 11} ${y - 1})"`);
          for (let i = 0; i < 5; i++) {
            const a = i * Math.PI * 2 / 5 - Math.PI / 2;
            s += circle((x + Math.cos(a) * 6.5).toFixed(1), (y + Math.sin(a) * 6.5).toFixed(1), 5.8, c, line2('#8a4a6a', 1));
          }
          s += circle(x, y, 4.2, '#ffd22e', line2('#9a6400', 1));
        });
      return s;
    },
    'hat-straw': () =>
      path('M-68 -40Q0 -76 68 -40Q70 -34 60 -35Q0 -60 -60 -35Q-70 -34 -68 -40Z', '#f2cd6b', line2('#8f6a1c')) +
      path('M-36 -52C-36 -92 36 -92 36 -52Q0 -63 -36 -52Z', '#f7da86', line2('#8f6a1c')) +
      path('M-36 -55Q0 -67 36 -55L35 -64Q0 -76 -35 -64Z', '#e8453c') +
      stroke('M-20 -73q6 -6 12 -6M8 -78q8 0 13 5', '#c99f3c', 2),
    'hat-headphones': () =>
      stroke('M-60 -8C-66 -90 66 -90 60 -8', '#33384d', 9) + stroke('M-34 -62Q0 -78 34 -62', '#5ee0c8', 4) +
      [-1, 1].map(s => `<g transform="translate(${s * 60} -4)">` +
        ellipse(0, 0, 11, 18, '#33384d', line2('#171a28')) + ellipse(s * 4, 0, 7, 13, '#5ee0c8', line2('#171a28', 1.5)) +
        '</g>').join(''),
    'hat-propeller': () => {
      let s = path('M-42 -42C-44 -84 44 -84 42 -42Q0 -58 -42 -42Z', '#ffd22e', line2('#6b4a00'));
      s += path('M0 -74C-18 -72 -20 -60 -20 -50Q-10 -52 0 -52Z', '#e8453c') +
        path('M0 -74C22 -73 42 -62 42 -42Q32 -48 20 -50C20 -62 14 -70 0 -74Z', '#2f7de1');
      s += stroke('M-42 -42C-44 -84 44 -84 42 -42Q0 -58 -42 -42Z', '#6b4a00', 2.5);
      s += stroke('M0 -73V-86', '#555', 4) +
        ellipse(-16, -88, 16, 6, '#ff5a6e', line2('#8e1f22', 1.8)) +
        ellipse(16, -88, 16, 6, '#4cc4ff', line2('#163f7a', 1.8)) +
        circle(0, -88, 4.5, '#fff', line2('#333', 1.8));
      return s;
    },
    'hat-chef': () =>
      path('M-30 -54C-56 -56 -56 -94 -28 -90C-26 -112 24 -114 28 -91C56 -96 58 -56 30 -54Z', '#fff', line2('#7b8599')) +
      path('M-32 -46Q0 -62 32 -46L30 -67Q0 -80 -30 -67Z', '#fff', line2('#7b8599')) +
      stroke('M-14 -58v-11M0 -61v-11M14 -58v-11', '#c7cfdd', 2.5),
    'hat-pirate': () =>
      path('M-66 -46Q-50 -50 -40 -70Q-18 -108 0 -102Q18 -108 40 -70Q50 -50 66 -46Q40 -42 30 -46Q0 -60 -30 -46Q-40 -42 -66 -46Z',
        '#2d2a38', line2('#121018')) +
      stroke('M-58 -48Q-40 -45 -30 -50Q0 -64 30 -50Q40 -45 58 -48', '#ffd22e', 3) +
      stroke('M-13 -68L13 -82M13 -68L-13 -82', '#fff', 4) +
      circle(0, -78, 9, '#fff') + circle(-3.5, -79, 2.4, '#2d2a38') + circle(3.5, -79, 2.4, '#2d2a38'),
    'hat-wizard': () =>
      path('M-34 -50Q-12 -78 -2 -108Q4 -120 26 -112Q14 -108 14 -98Q20 -72 34 -50Q0 -62 -34 -50Z', '#3f4bc0', line2('#1d2470')) +
      path('M-66 -40Q0 -80 66 -40Q0 -62 -66 -40Z', '#3f4bc0', line2('#1d2470')) +
      stroke('M-33 -54Q0 -67 33 -54', '#ffd22e', 5) +
      path(starPath(-6, -76, 7), '#ffd22e') + path(starPath(10, -93, 5), '#fff3a6') + path(sparklePath(14, -72, 6), '#fff'),
    'hat-crown': crownShape
  };

  // ---------- Extras ----------

  function glasses(kind) {
    let s = stroke('M-42 -10Q-52 -14 -58 -12M42 -10Q52 -14 58 -12', INK, 3.5);
    if (kind === 'round') {
      for (const x of [-22, 22]) {
        s += circle(x, -8, 20, '#bfe9ff', `fill-opacity=".18" stroke="#7a4a2a" stroke-width="4.5"`) +
          stroke(`M${x - 13} -16q4 -7 11 -8`, '#fff', 3);
      }
      return s + stroke('M-3 -11Q0 -14 3 -11', '#7a4a2a', 4);
    }
    if (kind === 'sun') {
      for (const x of [-22, 22]) {
        s += path(`M${x - 20} -24L${x + 20} -24Q${x + 22} 11 ${x} 12Q${x - 22} 11 ${x - 20} -24Z`, '#1b2140',
          `fill-opacity=".48" stroke="${INK}" stroke-width="4" stroke-linejoin="round"`) +
          stroke(`M${x - 13} -17l8 0M${x - 14} -10l3 0`, '#fff', 3);
      }
      return s + stroke('M-2 -20Q0 -22 2 -20', INK, 4);
    }
    for (const x of [-23, 23]) {
      s += path(starPath(x, -8, 28, 0.62), '#ff5fa2', `fill-opacity=".28" stroke="#d6246e" stroke-width="3.5" stroke-linejoin="round"`);
    }
    return s + stroke('M-6 -12Q0 -17 6 -12', '#d6246e', 3.5);
  }

  /** Teile eines Extras: hinter der Kugel (back) und davor (front). */
  function extraParts(id, hands) {
    switch (id) {
      case 'extra-glasses': return { front: glasses('round') };
      case 'extra-sunglasses': return { front: glasses('sun') };
      case 'extra-starglasses': return { front: glasses('star') };
      case 'extra-bowtie':
        return { front: path('M0 48L-22 38Q-27 49 -22 59ZM0 48L22 38Q27 49 22 59Z', '#d9304f', line2('#7c1128')) +
          circle(-14, 46, 2.2, '#fff') + circle(15, 52, 2.2, '#fff') + circle(0, 48, 6.5, '#ff5a6e', line2('#7c1128')) };
      case 'extra-scarf':
        return { front:
          path('M-49 35Q0 50 49 35Q47 48 40 49Q0 66 -40 49Q-47 48 -49 35Z', '#1e9e8a', line2('#0d5a50')) +
          stroke('M-26 45l-3 10M-4 48v11M19 46l3 10', '#ffe066', 5) +
          path('M22 51L44 45L47 76Q37 80 28 78Z', '#1e9e8a', line2('#0d5a50')) +
          stroke('M26 64l19 -3', '#ffe066', 5) + stroke('M31 79v6M38 79v6M45 77v6', '#0d5a50', 2.5) };
      case 'extra-balloon': {
        const h = hands[2];
        return {
          back: stroke(`M${h[0]} ${h[1]}Q${h[0] + 16} -20 82 -56`, '#6b6478', 2),
          front: ellipse(82, -78, 19, 23, '#ff5a6e', line2('#9c1f3a')) +
            path('M82 -56l-5 6h10z', '#ff5a6e', line2('#9c1f3a', 1.5)) +
            ellipse(75, -87, 5, 8, '#fff', 'opacity=".55" transform="rotate(30 75 -87)"')
        };
      }
      case 'extra-backpack': {
        const strap = 'M-43 -34Q-56 0 -46 35';
        return {
          back:
            ellipse(-66, -32, 20, 10, '#ffb02e', `${line2('#8a5a00')} transform="rotate(-24 -66 -32)"`) +
            path('M-90 -12Q-90 -30 -70 -30L-40 -30L-30 40L-70 44Q-88 44 -88 28Z', '#3f9a5a', line2('#1f5a32', 3)) +
            path('M-88 6L-56 6L-54 32Q-70 37 -87 32Z', '#4fb86c', line2('#1f5a32')) +
            stroke('M-82 13h20', '#ffd22e', 4),
          front: ['', 'scale(-1 1)'].map(t => `<g transform="${t}">` + stroke(strap, '#1f5a32', 10) + stroke(strap, '#4fb86c', 5.5) +
            circle(-50, 22, 4, '#ffd22e', line2('#8a5a00', 1.5)) + '</g>').join('')
        };
      }
      case 'extra-wings': {
        const wing = path('M44 -6C60 -58 92 -62 98 -46Q92 -40 86 -40Q98 -28 92 -16Q84 -18 80 -16Q90 -2 80 8Q72 4 68 6Q70 20 52 22Z',
          '#fff', line2('#5a86c9')) + stroke('M58 -6Q68 -30 86 -40M60 2Q70 -8 80 -16', '#b9d4f7', 3);
        return { back: wing + `<g transform="scale(-1 1)">${wing}</g>` };
      }
      default: return {};
    }
  }

  function cape(cols, mood, stars) {
    const lift = mood === 'happy' ? -8 : 0;
    let back = path(`M-46 -8Q-78 24 ${-86} ${62 + lift}Q-68 ${54 + lift} -56 ${68 + lift}Q-38 ${56 + lift} -20 66L20 66Q38 ${56 + lift} 56 ${68 + lift}` +
      `Q68 ${54 + lift} 86 ${62 + lift}Q78 24 46 -8Z`, cols[0], line2(cols[1], 3)) +
      stroke(`M-52 10Q-62 34 -70 ${52 + lift}M52 10Q62 34 70 ${52 + lift}`, cols[1], 3);
    if (stars) back += path(starPath(-70, 42 + lift, 6), '#ffe066') + path(starPath(70, 40 + lift, 6), '#ffe066');
    return back;
  }

  function capeClasp(cols) {
    return stroke('M-59 12Q-50 32 -35 39M59 12Q50 32 35 39', cols[0], 7) +
      circle(-36, 39, 5, '#ffd22e', line2('#9a6400', 1.5)) + circle(36, 39, 5, '#ffd22e', line2('#9a6400', 1.5));
  }

  function medal() {
    return path('M-30 38L-7 56L0 49L-17 36Z', '#2f7de1', line2('#163f7a', 1.8)) +
      path('M30 38L7 56L0 49L17 36Z', '#e8453c', line2('#8e1f22', 1.8)) +
      circle(0, 53, 11.5, '#ffd22e', line2('#9a6400')) + path(starPath(0, 53, 7.5), '#fff3a6', line2('#b87d00', 1));
  }

  function moodMarks(mood) {
    if (mood === 'happy') {
      return path(sparklePath(22, 62, 11), '#ffd22e', line2('#b87d00', 1.5)) +
        path(sparklePath(178, 120, 9), '#ffd22e', line2('#b87d00', 1.5)) +
        path(sparklePath(30, 130, 6), '#ff7bb0') + path(sparklePath(170, 158, 6), '#4cc4ff');
    }
    if (mood === 'think') {
      return circle(48, 60, 4, '#fff', line2(INK, 2)) + circle(38, 47, 6, '#fff', line2(INK, 2)) +
        circle(24, 27, 17, '#fff', line2(INK, 2.5)) +
        stroke('M18 22Q18 16 24 16Q31 16 30 22Q29 25 24 28V30', INK, 3.5) + circle(24, 37, 2.4, INK);
    }
    if (mood === 'sleep') {
      return [[38, 62, 8], [26, 44, 11], [12, 22, 15]].map(([x, y, s]) => {
        const d = `M${x} ${y}h${s}l${-s} ${s}h${s}`;
        return stroke(d, '#fff', 7) + stroke(d, '#3f4bc0', 3.5);
      }).join('');
    }
    return '';
  }

  /**
   * Die Figur als SVG-Text. mood: idle|happy|sad|think|sleep.
   * Klassen für Animationen: hf-shadow, hf-figure (ganze Figur), hf-eyes.
   */
  function renderMascot(game, opts) {
    const g = isObj(game) ? game : {};
    const worn = isObj(g.worn) ? g.worn : {};
    const o = opts || {};
    const mood = ARMS[o.mood] ? o.mood : 'idle';
    const size = Number.isFinite(o.size) && o.size > 0 ? o.size : 200;
    const stage = stageOf(g.earned);
    const look = LOOKS[stage.index];

    const colItem = BY_ID.get(worn.color);
    const col = colItem && colItem.slot === 'color' ? colItem : BY_ID.get(DEFAULT_WORN.color);
    const hatId = Object.prototype.hasOwnProperty.call(HATS, worn.hat) ? worn.hat : null;
    const extraItem = BY_ID.get(worn.extra);
    const extraId = extraItem && extraItem.slot === 'extra' ? extraItem.id : null;

    const uid = 'hf' + (++uidCounter).toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    const s = look.scale;
    const lift = mood === 'happy' ? 10 : 0;   // Luftsprung
    const ground = 188;
    const cy = ground - 69 * s - lift;
    const hands = ARMS[mood];
    const extra = extraParts(extraId, hands);

    const stops = list => list.map(([at, c, a]) =>
      `<stop offset="${at}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('');
    let defs = `<radialGradient id="${uid}b" cx=".36" cy=".3" r=".75">` +
      stops([[0, col.light], [0.55, col.base], [1, col.dark]]) + '</radialGradient>' +
      `<clipPath id="${uid}c"><circle r="60"/></clipPath>`;

    let skin = circle(0, 0, 60, `url(#${uid}b)`);
    if (col.id === 'color-rainbow') {
      defs += `<linearGradient id="${uid}r" x1="0" y1="0" x2="0" y2="1">` +
        stops([[0, '#ff5a6e'], [0.2, '#ff9633'], [0.4, '#ffd22e'], [0.6, '#5cc94a'], [0.8, '#37a8f5'], [1, '#9b6ae8']]) +
        '</linearGradient>' +
        `<radialGradient id="${uid}s" cx=".36" cy=".3" r=".75">` +
        stops([[0, '#fff', 0.6], [0.5, '#fff', 0], [1, '#2a104a', 0.4]]) + '</radialGradient>';
      skin = circle(0, 0, 60, `url(#${uid}r)`) + circle(0, 0, 60, `url(#${uid}s)`);
    } else if (col.id === 'color-galaxy') {
      skin += [[-38, -30, 5], [34, -40, 4], [46, 8, 3], [-46, 16, 3.5], [-22, 45, 4.5], [30, 42, 3], [8, -47, 3]]
        .map(([x, y, r]) => path(sparklePath(x, y, r), '#fff3c0')).join('') +
        [[-30, 34], [40, -18], [14, 50], [-50, -6], [20, -36]].map(([x, y]) => circle(x, y, 1.4, '#fff')).join('');
    }
    const outline = col.id === 'color-rainbow' ? '#6a4bb0' : col.dark;

    const body =
      skin +
      `<g clip-path="url(#${uid}c)">` + ellipse(0, 68, 62, 30, '#000', 'opacity=".09"') + '</g>' +
      circle(0, 0, 60, 'none', `stroke="${outline}" stroke-width="3"`) +
      ellipse(-27, -35, 14, 8.5, '#fff', 'opacity=".6" transform="rotate(-38 -27 -35)"') +
      circle(-43, -18, 3.5, '#fff', 'opacity=".5"') +
      stroke('M46 26Q38 44 22 51', '#fff', 4, 'opacity=".3"');

    const blush = [-40, 40].map(x => ellipse(x, 15, 9.5, 6, '#ff4f7b', 'opacity=".42"')).join('');

    // Schmuck der Stufe weicht Hüten und Extras aus.
    const capeOn = look.cape && extraId !== 'extra-wings' && extraId !== 'extra-backpack';
    const medalOn = look.medal && extraId !== 'extra-scarf' && extraId !== 'extra-bowtie';
    let head = '';
    if (!hatId) head = headDeco(stage.index === 0 ? 'tuft' : stage.index === 1 ? 'cowlick' : look.head, col);

    let behind = '';
    if (look.aura) {
      defs += `<radialGradient id="${uid}a">` +
        stops([[0.5, '#fff7b0', 1], [0.75, '#ffd22e', 0.75], [1, '#ffb300', 0]]) + '</radialGradient>';
      let rays = '';
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8;
        const p = (r, d) => (Math.cos(a + d) * r).toFixed(1) + ' ' + (Math.sin(a + d) * r).toFixed(1);
        rays += `M${p(60, -0.09)}L${p(i % 2 ? 92 : 104, 0)}L${p(60, 0.09)}Z`;
      }
      behind += `<g transform="translate(100 ${cy})">` + circle(0, 0, 96, `url(#${uid}a)`) +
        path(rays, '#ffe566', 'opacity=".65"') + '</g>';
    }
    if (stage.index === 1 && mood !== 'sleep' && mood !== 'sad') {
      behind += stroke('M12 128h24M6 145h28M16 162h22', '#fff', 8) +
        stroke('M12 128h24M6 145h28M16 162h22', '#6a7fa8', 3.5);
    }

    const name = C.escHtml(typeof g.name === 'string' && g.name.trim() ? g.name.trim().slice(0, NAME_MAX) : DEFAULT_NAME);

    const figure =
      (extra.back || '') +
      (capeOn ? cape(look.cape, mood, look.aura) : '') +
      foot(-1, look, col) + foot(1, look, col) +
      (mood === 'think' ? arm(-1, hands[0], hands[1], col, look.bands) :
        arm(-1, hands[0], hands[1], col, look.bands) + arm(1, hands[2], hands[3], col, look.bands)) +
      body +
      (capeOn ? capeClasp(look.cape) : '') +
      blush +
      `<g class="hf-eyes">${eyes(mood, look.eye)}</g>` +
      mouth(mood) +
      (medalOn ? medal() : '') +
      head +
      (extra.front || '') +
      (hatId ? HATS[hatId]() : '') +
      (mood === 'think' ? arm(1, hands[2], hands[3], col, look.bands) : '');

    let sparkles = '';
    if (look.aura) {
      sparkles = [[20, 100, 8], [182, 92, 10], [172, 176, 6], [28, 176, 6], [160, 22, 7]]
        .map(([x, y, r]) => path(sparklePath(x, y, r), '#fff', line2('#e09a00', 1.5))).join('');
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="${name}">` +
      `<defs>${defs}</defs>` +
      behind +
      ellipse(100, ground + 2, (54 * s - lift).toFixed(1), (8 * s - lift * 0.2).toFixed(1), '#1c1230', 'class="hf-shadow" opacity=".22"') +
      `<g class="hf-figure"><g transform="translate(100 ${cy.toFixed(1)}) scale(${s})">${figure}</g></g>` +
      sparkles + moodMarks(mood) +
      '</svg>';
  }

  // ---------- Welten ----------

  function cloud(x, y, k, op) {
    return `<g transform="translate(${x} ${y}) scale(${k})" fill="#fff" opacity="${op || 0.92}">` +
      '<circle cx="0" cy="0" r="14"/><circle cx="17" cy="-8" r="18"/><circle cx="36" cy="0" r="13"/>' +
      '<rect x="-2" y="-2" width="40" height="16" rx="8"/></g>';
  }
  function dots(list, fill, extra) {
    return list.map(([x, y, r]) => circle(x, y, r, fill, extra)).join('');
  }
  function flower(x, y, c) {
    return dots([[x - 4, y, 3.5], [x + 4, y, 3.5], [x, y - 4, 3.5], [x, y + 4, 3.5]], c) + circle(x, y, 2.5, '#ffd22e');
  }
  function palm(x, y, k) {
    return `<g transform="translate(${x} ${y}) scale(${k})">` +
      stroke('M0 0Q10 -45 2 -90', '#9a6a36', 11) + stroke('M3 -18h9M6 -38h9M6 -58h9M3 -76h8', '#7a4f25', 2) +
      path('M2 -90Q-34 -112 -54 -78Q-26 -90 2 -86ZM2 -90Q36 -114 56 -80Q28 -92 2 -86ZM2 -90Q-14 -128 -46 -116Q-16 -110 0 -88ZM2 -90Q20 -128 50 -118Q20 -110 6 -88Z',
        '#2f9e4f') + circle(-3, -86, 6, '#8a5a2b') + circle(8, -85, 6, '#7a4a20') + '</g>';
  }
  function pine(x, y, k) {
    return `<g transform="translate(${x} ${y}) scale(${k})">` + path('M-4 0h8v10h-8z', '#7a5230') +
      path('M0 -62L18 -36H8L24 -16H12L30 4H-30L-12 -16H-24L-8 -36H-18Z', '#2f6f5c') +
      path('M0 -62L12 -45Q0 -50 -12 -45Z', '#fff') + '</g>';
  }

  const WORLDS = {
    'world-meadow': { sky: ['#8fd3ff', '#e4f7ff'], art: () =>
      circle(326, 52, 40, '#fff3a6', 'opacity=".5"') + circle(326, 52, 26, '#ffd93b') +
      cloud(48, 62, 1.1) + cloud(232, 104, 0.7, 0.8) +
      path('M0 230Q80 180 180 222T400 206V300H0Z', '#a6dd7a') +
      path('M0 255Q110 222 220 250T400 244V300H0Z', '#72c253') +
      stroke('M84 232v-24', '#8a5a2b', 8) + dots([[84, 196, 19], [70, 208, 13], [98, 208, 13]], '#3f9a46') +
      flower(34, 272, '#fff') + flower(96, 288, '#ff8fc0') + flower(310, 270, '#fff') + flower(368, 286, '#c9a2ff') +
      flower(270, 292, '#ff8fc0') },
    'world-beach': { sky: ['#7fd0ff', '#fff0d0'], art: () =>
      circle(82, 62, 42, '#fff3a6', 'opacity=".55"') + circle(82, 62, 27, '#ffcf3b') + cloud(240, 56, 0.9) +
      path('M0 196H400V300H0Z', '#37aede') +
      stroke('M20 212q14 -7 28 0t28 0M250 206q14 -7 28 0t28 0M130 224q14 -7 28 0t28 0', '#bdeeff', 4) +
      path('M0 248Q100 226 200 246T400 238V300H0Z', '#ffe3a1') +
      palm(338, 264, 1.15) +
      path(starPath(60, 274, 13), '#ff8a5c') + dots([[110, 286, 3], [230, 270, 2.5], [300, 290, 3], [180, 292, 2]], '#d9b56a') +
      path('M150 196l22 0 -11 -30z', '#fff') + path('M144 198h36l-8 10h-20z', '#d9304f') },
    'world-snow': { sky: ['#9db8e8', '#eaf3ff'], art: () =>
      path('M-20 240L90 120L200 240Z', '#b9cdee') + path('M90 120L68 144Q80 138 88 146Q100 136 113 145Z', '#fff') +
      path('M170 240L300 106L430 240Z', '#a9c1e8') + path('M300 106L274 133Q288 126 297 136Q310 125 327 134Z', '#fff') +
      path('M0 232Q100 204 200 234T400 222V300H0Z', '#e3eefc') +
      path('M0 262Q120 240 240 262T400 256V300H0Z', '#fff') +
      pine(52, 240, 1.1) + pine(92, 246, 0.7) + pine(352, 238, 1.2) +
      dots([[30, 40, 4], [80, 90, 3], [140, 36, 3.5], [190, 100, 2.5], [240, 48, 4], [296, 72, 3], [350, 34, 3.5],
        [376, 120, 3], [40, 150, 3], [130, 170, 2.5], [260, 150, 3], [330, 180, 2.5], [180, 22, 2.5]], '#fff') },
    'world-jungle': { sky: ['#a8e6c0', '#f0f9c8'], art: () =>
      path('M0 190Q40 120 90 170Q130 100 180 172Q230 110 280 168Q330 106 400 170V300H0Z', '#7cc27a', 'opacity=".7"') +
      path('M0 226Q60 180 120 224Q200 184 270 226Q340 186 400 218V300H0Z', '#3f9a55') +
      path('M0 258Q120 236 220 256T400 250V300H0Z', '#8a6a3a') + path('M0 268Q120 248 220 268T400 262V300H0Z', '#6fae45') +
      palm(40, 270, 1.25) + palm(368, 266, 1.05) +
      stroke('M110 0Q100 60 118 96M292 0Q306 44 290 74', '#2f7a3a', 5) +
      [[108, 40], [106, 68], [118, 94], [298, 32], [292, 70]].map(([x, y]) => ellipse(x + 8, y, 10, 5, '#3f9a46')).join('') +
      path('M0 0H150Q120 30 88 20Q70 52 38 36Q24 66 0 58ZM400 0H260Q282 28 312 18Q332 48 362 32Q380 58 400 52Z', '#25804a') +
      flower(86, 270, '#ff5a6e') + flower(314, 282, '#ffb02e') },
    'world-sea': { sky: ['#63d2e8', '#1668a8'], art: () =>
      path('M60 0L120 0L90 220L40 220ZM190 0L230 0L250 230L190 230ZM310 0L350 0L390 200L340 200Z', '#fff', 'opacity=".12"') +
      path('M0 258Q100 236 200 258T400 250V300H0Z', '#e8cf8c') +
      stroke('M36 270Q16 230 38 200Q56 172 36 146M58 270Q78 238 60 212', '#2f9e5c', 9) +
      stroke('M362 268Q384 230 362 200Q344 172 366 150M340 270Q322 246 338 222', '#3fae5c', 9) +
      path('M296 266q-4 -30 8 -32q10 2 6 20q10 -18 20 -10q4 10 -16 22Z', '#ff7b8a') +
      [[70, 80, '#ffb02e', 1], [326, 116, '#ff6fa5', -1], [96, 168, '#ffe14a', 1]].map(([x, y, c, d]) =>
        `<g transform="translate(${x} ${y}) scale(${d} 1)">` + path('M-14 0L-30 -12V12Z', c) + ellipse(0, 0, 20, 13, c) +
        circle(9, -3, 3, '#fff') + circle(10, -3, 1.6, INK) + '</g>').join('') +
      [[140, 60, 6], [152, 40, 4], [276, 70, 5], [286, 46, 3], [60, 120, 4], [350, 60, 7]].map(([x, y, r]) =>
        circle(x, y, r, 'none', 'stroke="#e6fbff" stroke-width="2" opacity=".8"')).join('') +
      path(starPath(130, 278, 11), '#ff8a5c') },
    'world-city': { sky: ['#1a2152', '#6a5aa8'], art: () =>
      circle(318, 56, 38, '#fff3c4', 'opacity=".12"') +
      path('M318 30C296 32 288 58 304 74C318 88 340 82 346 68C322 74 304 52 318 30Z', '#fff3c4') +
      dots([[30, 40, 1.8], [78, 84, 1.4], [120, 28, 2], [170, 70, 1.4], [214, 32, 1.8], [262, 96, 1.4], [372, 112, 1.8],
        [44, 128, 1.4], [196, 128, 1.2]], '#fff') +
      [[0, 150, 52], [56, 186, 44], [104, 128, 40], [150, 200, 56], [210, 180, 44], [258, 140, 48], [310, 192, 40], [354, 158, 46]]
        .map(([x, y, w]) => {
          let s = path(`M${x} 300V${y}h${w}V300Z`, '#232a5c');
          for (let yy = y + 10, r = 0; yy < 246; yy += 18, r++) {
            for (let xx = x + 8, c = 0; xx < x + w - 8; xx += 14, c++) {
              if ((r * 3 + c * 5 + x) % 4) s += path(`M${xx} ${yy}h6v8h-6z`, (r + c) % 3 ? '#ffd76a' : '#8fe0ff', 'opacity=".9"');
            }
          }
          return s;
        }).join('') +
      path('M0 256H400V300H0Z', '#3b3f66') + stroke('M14 280h30M90 280h30M166 280h30M242 280h30M318 280h30', '#ffe58a', 4) },
    'world-space': { sky: ['#0c0f2e', '#3a2470'], art: () =>
      dots([[24, 30, 1.8], [66, 110, 1.2], [112, 52, 1.6], [158, 18, 1.2], [204, 86, 1.8], [252, 34, 1.4], [298, 128, 1.2],
        [346, 22, 2], [382, 90, 1.4], [30, 190, 1.4], [140, 140, 1], [370, 184, 1.6], [234, 160, 1]], '#fff') +
      path(sparklePath(140, 90, 8), '#fff3c0') + path(sparklePath(330, 160, 7), '#fff3c0') +
      circle(76, 66, 30, '#ff8a5c') + stroke('M58 52q14 8 36 2M50 76q20 8 46 2', '#ffb48a', 5) +
      ellipse(76, 66, 50, 11, 'none', 'stroke="#ffd76a" stroke-width="4" transform="rotate(-18 76 66)"') +
      circle(324, 74, 17, '#5ee0c8') + circle(318, 69, 5, '#2fae9a') +
      `<g transform="translate(262 112) rotate(35)">` + path('M-9 18L-18 28L-6 26ZM9 18L18 28L6 26Z', '#e8453c') +
      path('M0 -28Q16 -8 9 24H-9Q-16 -8 0 -28Z', '#eef2ff') + circle(0, -4, 5.5, '#4cc4ff') +
      path('M-5 26L0 42L5 26Z', '#ffb02e') + '</g>' +
      path('M-20 300V262Q200 214 420 262V300Z', '#b9b6d8') +
      [[60, 270, 16, 6], [130, 288, 10, 4], [300, 268, 20, 7], [364, 286, 11, 4], [226, 292, 13, 4]]
        .map(([x, y, a, b]) => ellipse(x, y, a, b, '#9b97c2')).join('') },
    'world-candy': { sky: ['#ffd6ec', '#fff4d6'], art: () =>
      cloud(44, 58, 1) + cloud(288, 84, 0.9) +
      path('M0 228Q60 176 130 222Q200 170 270 220Q340 178 400 214V300H0Z', '#b9ecd9') +
      path('M0 254Q100 226 200 252T400 244V300H0Z', '#ff9ec4') +
      path('M0 254Q100 226 200 252T400 244V258Q380 276 360 258Q340 278 320 258Q296 274 270 262Q240 272 220 262Q200 282 180 262Q150 272 130 252Q110 272 90 256Q66 276 44 258Q24 274 0 262Z', '#fff') +
      [[48, 176, 26, '#ff5a8a'], [352, 168, 30, '#8a6ae8']].map(([x, y, r, c]) =>
        stroke(`M${x} ${y}V252`, '#fff', 8) + circle(x, y, r, c) + circle(x, y, r * 0.65, 'none', 'stroke="#fff" stroke-width="5"') +
        circle(x, y, r * 0.25, '#fff')).join('') +
      [[100, 280, '#ffd22e'], [150, 290, '#4cc4ff'], [262, 282, '#9b6ae8'], [318, 292, '#34cbb4'], [40, 290, '#ff7b5c']]
        .map(([x, y, c]) => stroke(`M${x} ${y}l9 -4`, c, 5)).join('') }
  };

  const worldCache = new Map();

  /** CSS-Wert für `background`. Enthält keine doppelten Anführungszeichen. */
  function worldStyle(game) {
    const id = game && game.worn && Object.prototype.hasOwnProperty.call(WORLDS, game.worn.world)
      ? game.worn.world : DEFAULT_WORN.world;
    if (!worldCache.has(id)) {
      const w = WORLDS[id];
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice">' +
        w.art() + '</svg>';
      const data = encodeURIComponent(svg).replace(/['()]/g, c => '%' + c.charCodeAt(0).toString(16));
      worldCache.set(id, `url('data:image/svg+xml,${data}') center bottom / cover no-repeat, ` +
        `linear-gradient(180deg, ${w.sky[0]}, ${w.sky[1]})`);
    }
    return worldCache.get(id);
  }

  return {
    STAGES, ITEMS, BADGES,
    ensure, award, finishDay, stageOf, buy, wear, streak, checkBadges, renderMascot, worldStyle, line
  };
});
