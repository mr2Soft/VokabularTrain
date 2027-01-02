/*
 * Die neun Zusatzspiele (Paare, Karten zuordnen, Fehler-Monster, Ballons, Wort-Fänger, Buchstabensuppe, Hüpfi retten,
 * Satz-Zug, Hör-Detektiv). Oben die reine Logik (testbar mit Node), darunter die Oberfläche.
 * Im Browser nach core.js und learn.js laden, Aussehen in css/games.css.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./core.js'), require('./learn.js'));
  } else {
    root.VocabGames = factory(root.VocabCore, root.VocabLearn);
  }
})(typeof self !== 'undefined' ? self : this, function (C, L) {
  'use strict';

  const SHORT_DE = 24;
  const SOUP_SIZE = 8;

  // =====================================================================
  // Reine Logik
  // =====================================================================

  /** Kurze deutsche Anzeige: die ersten Varianten, solange sie zusammen in eine Zeile passen. */
  function shortDe(card) {
    const de = C.normalize(card.de);
    // Ganze Sätze ("Ich sehe was, was du ...") werden nicht am Komma getrennt.
    if (/[.!?]$/.test(de)) return de;
    const parts = de.split(/, (?![^()]*\))/);
    let out = parts[0];
    for (let i = 1; i < parts.length; i++) {
      if ((out + ', ' + parts[i]).length > SHORT_DE) break;
      out += ', ' + parts[i];
    }
    return out;
  }

  const english = card => L.typeTarget(card);

  function deParts(card) {
    const de = C.normalize(card.de).toLowerCase();
    return [de, shortDe(card).toLowerCase()].concat(de.split(/, |\//).map(s => s.trim())).filter(Boolean);
  }

  /** Zwei Karten, die nicht nebeneinander angeboten werden dürfen (gleiches Deutsch oder Englisch). */
  function conflict(a, b) {
    if (a === b || a.id === b.id) return true;
    const de = new Set(deParts(a));
    if (deParts(b).some(p => de.has(p))) return true;
    const en = new Set(L.variants(a.en).concat(english(a).toLowerCase()));
    return L.variants(b.en).concat(english(b).toLowerCase()).some(v => en.has(v));
  }

  /** Bis zu n Karten, die sich paarweise nicht widersprechen. mode 'emoji': zusätzlich verschiedene Bilder. */
  function distinctCards(cards, n, start, mode) {
    const out = (start || []).slice();
    for (const c of cards) {
      if (out.length >= n) break;
      if (mode === 'emoji' && (!c.emoji || out.some(o => o.emoji === c.emoji))) continue;
      if (out.some(o => conflict(o, c))) continue;
      out.push(c);
    }
    return out;
  }

  /**
   * Antwortmöglichkeiten: die richtige Karte plus n-1 falsche, gemischt.
   * pools: Kartenlisten nach Vorrang. Gibt weniger als n zurück, wenn es nicht genug gibt.
   */
  function optionCards(card, pools, n, rng, mode) {
    let out = [card];
    for (const pool of pools) out = distinctCards(C.shuffle(pool || [], rng), n, out, mode);
    return C.shuffle(out, rng);
  }

  /** Zufällige, widerspruchsfreie Wörter; kurze (für Ballons und Karten) zuerst. */
  function pickWords(cards, n, rng) {
    const mixed = C.shuffle(cards, rng);
    const short = c => english(c).length <= 18 && shortDe(c).length <= 32;
    return distinctCards(mixed.filter(short).concat(mixed.filter(c => !short(c))), n);
  }

  /**
   * Runden für "Karten zuordnen": [{ open: [Karte], hidden: [Karte], openLang: 'de'|'en' }].
   * Bis zu 9 offene Karten, höchstens 6 verdeckte, möglichst 2 weniger als offene (mindestens 1 weniger).
   * Eine zweite Runde mit anderen verdeckten Wörtern, wenn noch genug übrig sind.
   */
  function matchRounds(cards, rng) {
    const words = pickWords(cards, 15, rng);
    const size = Math.min(9, words.length);
    if (size < 2) return [];
    const count = Math.max(1, Math.min(6, size - 2));
    const unused = C.shuffle(words, rng);
    const rounds = [];
    while (rounds.length < 2 && unused.length >= (rounds.length ? Math.min(2, count) : 1)) {
      const hidden = unused.splice(0, count);
      const others = C.shuffle(words.filter(w => !hidden.includes(w)), rng).slice(0, size - hidden.length);
      rounds.push({
        open: C.shuffle(hidden.concat(others), rng),
        hidden: C.shuffle(hidden, rng),
        openLang: (rng || Math.random)() < 0.5 ? 'de' : 'en'
      });
    }
    return rounds;
  }

  /** Warteschlange: ein falsch beantwortetes Wort kommt genau einmal später wieder. */
  function makeQueue(items) {
    const list = items.slice();
    const again = new Set();
    const missed = new Set();
    let pos = 0;
    return {
      total: items.length,
      next() { return pos < list.length ? list[pos++] : null; },
      wrong(item) {
        missed.add(item);
        if (!again.has(item)) { again.add(item); list.push(item); }
      },
      isRetry(item) { return missed.has(item); },
      get right() { return items.length - missed.size; }
    };
  }

  /** Wort nur aus Buchstaben a-z (führendes "to " entfällt), Länge 3 bis max; sonst ''. */
  function letterWord(card, max) {
    const w = english(card).replace(/^to /i, '');
    return new RegExp('^[A-Za-z]{3,' + (max || 9) + '}$').test(w) ? w.toLowerCase() : '';
  }

  /** Wörter für Suppe bzw. Rettung: [{ card, word }], keines steckt in einem anderen. */
  function wordList(cards, n, max, rng) {
    const out = [];
    for (const card of C.shuffle(cards, rng)) {
      if (out.length >= n) break;
      const word = letterWord(card, max);
      if (!word) continue;
      if (out.some(o => o.word.includes(word) || word.includes(o.word) || conflict(o.card, card))) continue;
      out.push({ card, word });
    }
    return out;
  }

  const DIRS = [[1, 0], [0, 1], [1, 1]];   // [dx, dy]: rechts, runter, schräg nach rechts unten

  /** Wie oft steht das Wort (vorwärts, in den erlaubten Richtungen) im Gitter? */
  function countInGrid(grid, word) {
    let n = 0;
    const size = grid.length;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        for (const [dx, dy] of DIRS) {
          let i = 0;
          while (i < word.length && y + dy * i < size && x + dx * i < size && grid[y + dy * i][x + dx * i] === word[i]) i++;
          if (i === word.length) n++;
        }
      }
    }
    return n;
  }

  /**
   * Buchstabengitter. Gibt { grid: string[][], placed: [{ word, cells: [index] }] } zurück.
   * Höchstens zwei Wörter liegen schräg. Wörter, die nicht passen, fehlen in placed.
   */
  function buildSoup(words, rng, size) {
    const r = rng || Math.random;
    const n = size || SOUP_SIZE;
    const sorted = words.filter(w => w.length <= n).sort((a, b) => b.length - a.length);
    const filler = 'abcdefghijklmnopqrstuvwxyz';
    let best = null;
    for (let attempt = 0; attempt < 200; attempt++) {
      const grid = Array.from({ length: n }, () => Array(n).fill(''));
      const placed = [];
      let diagonals = 0;
      sorted.forEach((word, wi) => {
        const pref = diagonals < 2 && r() < 0.25 ? 2 : (wi + attempt) % 2;
        const order = [pref, (pref + 1) % 2, pref === 2 ? 0 : 2];
        for (const d of order) {
          if (d === 2 && diagonals >= 2) continue;
          const [dx, dy] = DIRS[d];
          const spots = [];
          for (let y = 0; y + dy * (word.length - 1) < n; y++) {
            for (let x = 0; x + dx * (word.length - 1) < n; x++) {
              if ([...word].every((ch, i) => {
                const g = grid[y + dy * i][x + dx * i];
                return !g || g === ch;
              })) spots.push([x, y]);
            }
          }
          if (!spots.length) continue;
          const [x, y] = spots[Math.floor(r() * spots.length)];
          const cells = [...word].map((ch, i) => {
            grid[y + dy * i][x + dx * i] = ch;
            return (y + dy * i) * n + x + dx * i;
          });
          placed.push({ word, cells });
          if (d === 2) diagonals++;
          break;
        }
      });
      for (let tries = 0; tries < 20; tries++) {
        const full = grid.map(row => row.map(ch => ch || filler[Math.floor(r() * filler.length)]));
        if (placed.every(p => countInGrid(full, p.word) === 1)) {
          if (placed.length === sorted.length) return { grid: full, placed };
          if (!best || placed.length > best.placed.length) best = { grid: full, placed };
          break;
        }
      }
    }
    return best;
  }

  /** Zellen der Linie von Zelle a nach Richtung Zelle b, auf die erlaubten Richtungen eingerastet. */
  function lineCells(a, b, size) {
    const n = size || SOUP_SIZE;
    let ax = a % n, ay = Math.floor(a / n);
    let dx = b % n - ax, dy = Math.floor(b / n) - ay;
    let sx, sy, len;
    if (Math.abs(dy) * 2 < Math.abs(dx)) { sx = Math.sign(dx); sy = 0; len = Math.abs(dx); }
    else if (Math.abs(dx) * 2 < Math.abs(dy) || dx * dy <= 0) {
      if (Math.abs(dx) > Math.abs(dy)) { sx = Math.sign(dx); sy = 0; len = Math.abs(dx); }
      else { sx = 0; sy = Math.sign(dy); len = Math.abs(dy); }
    } else {
      sx = Math.sign(dx); sy = Math.sign(dy);
      len = Math.min(Math.abs(dx), Math.abs(dy));
    }
    const out = [];
    for (let i = 0; i <= len; i++) out.push((ay + sy * i) * n + ax + sx * i);
    return out;
  }

  const plainLetter = ch => ch.toLowerCase().normalize('NFD').charAt(0);

  /** Buchstabenraten: guess(l) -> 'hit' | 'miss' | 'again'. */
  function rescueState(word, balloons) {
    const letters = [...word].map(plainLetter);
    const used = new Set();
    let left = balloons || 7;
    let hinted = false;
    return {
      get left() { return left; },
      get hinted() { return hinted; },
      get solved() { return letters.every(l => used.has(l)); },
      get lost() { return left <= 0; },
      shown() { return [...word].map((ch, i) => (used.has(letters[i]) ? ch : '')); },
      guess(letter) {
        const l = plainLetter(letter);
        if (used.has(l)) return 'again';
        used.add(l);
        if (letters.includes(l)) return 'hit';
        left--;
        return 'miss';
      },
      /** Einmal je Wort: gibt den aufgedeckten Buchstaben zurück oder ''. */
      hint() {
        const l = letters.find(x => !used.has(x));
        if (hinted || !l) return '';
        hinted = true;
        used.add(l);
        return l;
      }
    };
  }

  const sentenceWords = card => C.normalize(card.sentence).split(' ');

  /** Karten, aus denen ein Satz-Zug gebaut werden kann (Satz mit Übersetzung, 3 bis 7 Wörter). */
  function trainCards(cards) {
    const seen = new Set();
    return cards.filter(c => {
      if (!c.sentence || !c.translation || seen.has(c.sentence)) return false;
      const n = sentenceWords(c).length;
      if (n < 3 || n > 7) return false;
      seen.add(c.sentence);
      return true;
    });
  }

  /** Wörter für das Monster: schwierige, notfalls aufgefüllt mit den schwächsten begonnenen. */
  function monsterWords(ctx, n) {
    const max = n || 8;
    let out = distinctCards(ctx.trouble || [], max);
    if (out.length >= 3) return out;
    const weakest = list => (list || []).filter(c => (c.box || 0) > 0)
      .sort((a, b) => (a.box - b.box) || (a.score || 0) - (b.score || 0) || (b.wrong || 0) - (a.wrong || 0));
    for (const pool of [weakest(ctx.cards), weakest(ctx.allCards), C.shuffle(ctx.cards || [], ctx.rng)]) {
      out = distinctCards(pool, Math.max(out.length, 5), out);
      if (out.length >= 5) break;
    }
    return out;
  }

  // =====================================================================
  // Gemeinsame Oberfläche
  // =====================================================================

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function button(cls, text, label) {
    const b = el('button', cls, text);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    return b;
  }

  const pick = (list, rng) => list[Math.floor((rng || Math.random)() * list.length)];
  const PRAISE = ['Super!', 'Klasse!', 'Stark!', 'Genau!', 'Toll gemacht!', 'Jawohl!', 'Spitze!'];
  const COMFORT = ['Fast! Schau mal:', 'Nicht schlimm. Merk dir:', 'Gleich klappt es. Richtig ist:'];
  const CONFETTI = ['#ff5a8a', '#ffd22e', '#4cc4ff', '#83cc3c', '#9b6ae8', '#ff9633'];

  /** Bereich, den eine feste Leiste am unteren Rand verdeckt. */
  function bottomReserve() {
    let reserve = 0;
    for (const e of document.querySelectorAll('nav, footer, [data-bottom-bar]')) {
      const pos = getComputedStyle(e).position;
      const rect = e.getBoundingClientRect();
      if ((pos === 'fixed' || pos === 'sticky') && rect.height && rect.bottom >= window.innerHeight - 4 &&
          rect.top > window.innerHeight / 2) reserve = Math.max(reserve, window.innerHeight - rect.top);
    }
    return reserve;
  }

  /** Rahmen eines Spiels: Kopf mit Ziel, Fortschritt und Hüpfi, Bühne, Timer, Animationen, Aufräumen. */
  function shell(host, ctx, id, goal, opts) {
    const o = opts || {};
    const rng = ctx.rng || Math.random;
    const timers = new Set();
    const listeners = [];
    let alive = true;
    let finished = false;
    let raf = 0;
    let last = 0;
    let frame = null;
    let sayTimer = null;

    host.textContent = '';
    const root = el('div', 'vg vg-' + id + (ctx.reducedMotion ? ' vg-still' : ''));
    const head = el('div', 'vg-head');
    const buddy = el('div', 'vg-buddy');
    buddy.setAttribute('aria-hidden', 'true');
    const words = el('div', 'vg-words');
    const goalLine = el('div', 'vg-goal', goal);
    const say = el('div', 'vg-say');
    say.setAttribute('aria-live', 'polite');
    words.append(goalLine, say);
    const count = el('div', 'vg-count');
    const bar = el('div', 'vg-progress');
    const fill = el('i');
    bar.appendChild(fill);
    if (!o.noBuddy) head.appendChild(buddy);
    head.append(words, count);
    const stage = el('div', 'vg-stage');
    if (ctx.world) stage.style.background = ctx.world;
    root.append(head, bar, stage);
    host.appendChild(root);

    const g = {
      root, stage, rng,
      get alive() { return alive; },

      on(target, type, fn, options) {
        target.addEventListener(type, fn, options);
        listeners.push([target, type, fn, options]);
      },
      /** Sofort beim Antippen auslösen; Tastatur (click ohne Zeiger) geht auch. */
      press(target, fn) {
        g.on(target, 'pointerdown', e => { if (e.button === 0) { e.preventDefault(); fn(e); } });
        g.on(target, 'click', e => { if (e.detail === 0) fn(e); });
      },
      after(ms, fn) {
        const t = setTimeout(() => { timers.delete(t); if (alive) fn(); }, ms);
        timers.add(t);
        return t;
      },
      /** Bildschleife mit Zeitschritt in Sekunden; ruht, wenn die Seite verdeckt ist. */
      loop(fn) {
        frame = fn;
        const tick = now => {
          if (!alive) return;
          const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
          last = document.hidden ? 0 : now;
          if (!document.hidden && frame) frame(dt);
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      mascot(target, mood, size) {
        // SVG kommt aus der App selbst (VocabGame), nicht aus Nutzereingaben.
        target.innerHTML = ctx.mascot ? ctx.mascot(mood, size) : '';
      },
      say(text, mood, tone) {
        say.textContent = text;
        say.className = 'vg-say' + (tone ? ' vg-' + tone : '');
        g.mascot(buddy, mood || 'idle', 56);
        if (sayTimer) clearTimeout(sayTimer);
        if (mood === 'happy' || mood === 'sad') sayTimer = g.after(1500, () => g.mascot(buddy, 'idle', 56));
      },
      praise() { g.say(pick(PRAISE, rng), 'happy', 'good'); },
      comfort(solution) { g.say(pick(COMFORT, rng) + ' ' + solution, 'sad', 'bad'); },
      progress(done, total) {
        count.textContent = done + '/' + total;
        fill.style.width = (total ? 100 * done / total : 0) + '%';
      },
      speak(text) { if (ctx.canSpeak && ctx.speak) ctx.speak(text); },
      answer(card, correct) { if (alive && ctx.answer) ctx.answer(card, correct); },
      /** Kleine Funken an einer Stelle der Bühne. */
      burst(x, y, n) {
        if (ctx.reducedMotion) return;
        for (let i = 0; i < (n || 10); i++) {
          const p = el('span', 'vg-spark');
          const a = i / (n || 10) * Math.PI * 2;
          p.style.left = x + 'px';
          p.style.top = y + 'px';
          p.style.background = CONFETTI[i % CONFETTI.length];
          p.style.setProperty('--dx', Math.cos(a) * 60 + 'px');
          p.style.setProperty('--dy', Math.sin(a) * 60 + 'px');
          stage.appendChild(p);
          g.after(700, () => p.remove());
        }
      },
      burstAt(node, n) {
        const a = node.getBoundingClientRect();
        const b = stage.getBoundingClientRect();
        g.burst(a.left - b.left + a.width / 2, a.top - b.top + a.height / 2, n);
      },
      /** Abschlussbild, danach genau einmal ctx.finish. */
      finish(result, headline) {
        if (finished || !alive) return;
        finished = true;
        frame = null;
        const end = el('div', 'vg-end');
        const hero = el('div', 'vg-hero');
        g.mascot(hero, 'happy', 140);
        end.append(hero, el('div', 'vg-end-title', headline || 'Geschafft!'),
          el('div', 'vg-end-text', result.text || result.right + ' von ' + result.total + ' gleich richtig'));
        if (!ctx.reducedMotion) {
          for (let i = 0; i < 36; i++) {
            const c = el('span', 'vg-confetti');
            c.style.left = (rng() * 100) + '%';
            c.style.background = CONFETTI[i % CONFETTI.length];
            c.style.animationDelay = (rng() * 0.6) + 's';
            end.appendChild(c);
          }
        }
        stage.appendChild(end);
        g.say('Das war richtig gut!', 'happy', 'good');
        g.after(1800, () => { if (ctx.finish) ctx.finish(result); });
      },
      stop() {
        if (!alive) return;
        alive = false;
        timers.forEach(clearTimeout);
        timers.clear();
        cancelAnimationFrame(raf);
        listeners.forEach(([t, type, fn, options]) => t.removeEventListener(type, fn, options));
        listeners.length = 0;
        host.textContent = '';
      }
    };

    // Höhe so wählen, dass während des Spiels nicht gescrollt werden muss.
    const fit = () => {
      const top = root.getBoundingClientRect().top + (window.scrollY || 0);
      let padding = 0;   // Innenabstand der umgebenden Elemente unter dem Spiel
      for (let e = host; e && e !== document.body; e = e.parentElement) padding += parseFloat(getComputedStyle(e).paddingBottom) || 0;
      const h = window.innerHeight - top - Math.max(bottomReserve() + 8, padding);
      root.style.height = Math.max(440, Math.min(760, h)) + 'px';
    };
    window.scrollTo(0, 0);
    fit();
    g.on(window, 'resize', fit);
    g.on(document, 'visibilitychange', () => { last = 0; });
    g.say('Los geht\'s!', 'idle');
    return g;
  }

  /** Fragekarte mit dem deutschen Wort (und Bild). */
  function promptCard(card, label) {
    const p = el('div', 'vg-prompt');
    p.appendChild(el('span', 'vg-prompt-label', label));
    const line = el('span', 'vg-prompt-word');
    if (card.emoji) line.appendChild(el('span', 'vg-emoji', card.emoji + ' '));
    const de = shortDe(card);
    line.appendChild(document.createTextNode(de));
    if (de.length > 22) p.classList.add('vg-long');
    p.appendChild(line);
    return p;
  }

  const sizeClass = text => (text.length > 14 ? ' vg-xs' : text.length > 9 ? ' vg-sm' : '');
  const solutionOf = card => english(card) + ' = ' + shortDe(card);

  // =====================================================================
  // Paare finden
  // =====================================================================

  const cardText = (card, lang) => (lang === 'de' ? shortDe(card) : english(card));

  /** Schriftgröße für die schmalen Karten: entscheidend ist das längste Wort, dann die ganze Länge. */
  function cardSize(text) {
    const longest = Math.max(...text.split(/[\s/-]+/).map(w => w.length));
    return longest > 10 || text.length > 24 ? ' vg-xxs' : longest > 8 || text.length > 16 ? ' vg-xs' : longest > 6 ? ' vg-sm' : '';
  }

  /** Spielkarte mit Rückseite und Wortseite; das Bild steht nur auf der englischen Seite. */
  function wordCard(card, lang, label) {
    const text = cardText(card, lang);
    const b = button('vg-card vg-' + lang, null, label);
    const inner = el('span', 'vg-card-inner');
    const back = el('span', 'vg-card-back', '?');
    const front = el('span', 'vg-card-front' + cardSize(text));
    front.appendChild(el('span', 'vg-lang', lang === 'de' ? 'DE' : 'EN'));
    if (lang === 'en' && card.emoji) front.appendChild(el('span', 'vg-emoji', card.emoji));
    front.appendChild(el('span', 'vg-card-text', text.replace(/\//g, '/\u200b')));   // nach dem / darf umbrochen werden
    inner.append(back, front);
    b.appendChild(inner);
    return b;
  }

  /** Klassisches Memory: Einen Platz zu vergessen ist kein Vokabelfehler, darum wird nichts gewertet. */
  function startPairs(host, ctx) {
    const g = shell(host, ctx, 'pairs', 'Ziel: Finde alle Paare Deutsch und Englisch');
    const cards = pickWords(ctx.cards, 10, g.rng);
    const faces = C.shuffle(cards.flatMap(card => [{ card, lang: 'de' }, { card, lang: 'en' }]), g.rng);
    const grid = el('div', 'vg-grid');
    const columns = faces.length > 12 ? 4 : 3;
    grid.style.gridTemplateColumns = 'repeat(' + columns + ',minmax(0,1fr))';
    grid.style.gridTemplateRows = 'repeat(' + Math.ceil(faces.length / columns) + ',minmax(0,1fr))';
    let open = [];
    let found = 0;
    let tries = 0;
    let busy = false;
    g.stage.appendChild(grid);
    g.progress(0, cards.length);

    faces.forEach((face, i) => {
      const text = cardText(face.card, face.lang);
      const b = wordCard(face.card, face.lang, 'Verdeckte Karte ' + (i + 1));
      face.node = b;
      grid.appendChild(b);

      g.on(b, 'click', () => {
        if (busy || open.includes(face) || b.classList.contains('vg-done')) return;
        b.classList.add('vg-open');
        b.setAttribute('aria-label', text);
        if (face.lang === 'en') g.speak(text);
        open.push(face);
        if (open.length < 2) { g.say('Und wo ist der Partner?', 'think'); return; }
        tries++;
        const [a, z] = open;
        if (a.card === z.card) {
          found++;
          open = [];
          if (ctx.star) ctx.star();
          for (const f of [a, z]) { f.node.classList.add('vg-done'); g.burstAt(f.node, 8); }
          g.praise();
          g.progress(found, cards.length);
          if (found === cards.length) {
            const moves = 'In ' + tries + (tries === 1 ? ' Zug' : ' Zügen') + ' geschafft';
            g.after(700, () => g.finish({ text: moves }, 'Alle Paare gefunden!'));
          }
        } else {
          busy = true;
          g.say('Noch kein Paar. Merk dir die Plätze!', 'think');
          a.node.classList.add('vg-no');
          z.node.classList.add('vg-no');
          g.after(1300, () => {
            for (const f of open) {
              f.node.classList.remove('vg-open', 'vg-no');
              f.node.setAttribute('aria-label', 'Verdeckte Karte ' + (faces.indexOf(f) + 1));
            }
            open = [];
            busy = false;
          });
        }
      });
    });
    return g.stop;
  }

  // =====================================================================
  // Karten zuordnen
  // =====================================================================

  function startMatch(host, ctx) {
    const g = shell(host, ctx, 'match', 'Ziel: Dreh unten eine Karte um und ordne sie oben zu');
    const rounds = matchRounds(ctx.cards, g.rng);
    const total = rounds.reduce((n, r) => n + r.hidden.length, 0);
    const top = el('div', 'vg-open-row');
    const bottom = el('div', 'vg-hidden-row');
    g.stage.append(top, bottom);
    const answered = new Set();
    let right = 0;
    let solved = 0;
    let revealed = null;
    let busy = false;
    let left = 0;
    let round = 0;

    function deal() {
      const { open, hidden, openLang } = rounds[round];
      const hiddenLang = openLang === 'de' ? 'en' : 'de';
      const targets = new Map();
      top.textContent = '';
      bottom.textContent = '';
      revealed = null;
      busy = false;
      left = hidden.length;
      const rows = (node, n) => { node.style.gridTemplateRows = 'repeat(' + n + ',minmax(0,1fr))'; node.style.flexGrow = n; };
      rows(top, Math.ceil(open.length / 3));
      rows(bottom, Math.ceil(hidden.length / 3));

      for (const card of open) {
        const text = cardText(card, openLang);
        const node = wordCard(card, openLang, text);
        node.classList.add('vg-open');
        top.appendChild(node);
        targets.set(card, node);
        g.on(node, 'click', () => choose(card, node, text));
      }
      hidden.forEach((card, i) => {
        const closed = 'Verdeckte Karte ' + (i + 1);
        const node = wordCard(card, hiddenLang, closed);
        bottom.appendChild(node);
        g.on(node, 'click', () => {
          if (busy || node.classList.contains('vg-done')) return;
          if (revealed) {
            if (revealed.node !== node) g.say('Ordne erst die umgedrehte Karte oben zu.', 'think');
            return;
          }
          const text = cardText(card, hiddenLang);
          revealed = { card, node, closed };
          node.classList.add('vg-open');
          node.setAttribute('aria-label', text);
          if (hiddenLang === 'en') g.speak(text);
          g.say('Wohin gehört die Karte? Tippe oben.', 'think');
        });
      });

      function choose(card, node, text) {
        if (busy || node.classList.contains('vg-done')) return;
        if (!revealed) { g.say('Dreh zuerst unten eine Karte um.', 'think'); return; }
        const wanted = revealed;
        const ok = card === wanted.card || text === cardText(wanted.card, openLang);
        if (!answered.has(wanted.card)) {
          answered.add(wanted.card);
          g.answer(wanted.card, ok);
          if (ok) right++;
        }
        busy = true;
        if (ok) {
          revealed = null;
          solved++;
          left--;
          for (const n of [node, wanted.node]) {
            n.classList.add('vg-done');
            n.setAttribute('aria-disabled', 'true');
            n.setAttribute('aria-label', n.querySelector('.vg-card-text').textContent + ', zugeordnet');
            g.burstAt(n, 8);
          }
          g.praise();
          g.progress(solved, total);
          if (left) { g.after(600, () => { busy = false; }); return; }
          round++;
          g.after(1100, () => {
            if (round < rounds.length) { deal(); g.say('Noch eine Runde!', 'happy', 'good'); }
            else g.finish({ right, total }, 'Alles zugeordnet!');
          });
        } else {
          const target = targets.get(wanted.card);
          node.classList.add('vg-no');
          target.classList.add('vg-hint');
          g.comfort(solutionOf(wanted.card));
          g.after(2100, () => {
            node.classList.remove('vg-no');
            target.classList.remove('vg-hint');
            wanted.node.classList.remove('vg-open');
            wanted.node.setAttribute('aria-label', wanted.closed);
            revealed = null;
            busy = false;
          });
        }
      }
    }

    g.progress(0, total);
    deal();
    return g.stop;
  }

  // =====================================================================
  // Fehler-Monster
  // =====================================================================

  const MONSTER_SVG = '<svg viewBox="0 0 200 180" aria-hidden="true">' +
    '<path d="M52 52L34 8l42 28zM148 52l18-44-42 28z" fill="#ffd22e" stroke="#b98900" stroke-width="3"/>' +
    '<path d="M100 24c52 0 78 40 78 84 0 30-6 52-18 58-10 5-16-8-26-6s-14 14-34 14-24-12-34-14-16 11-26 6' +
    'C28 160 22 138 22 108c0-44 26-84 78-84z" fill="#8b5cf6" stroke="#5b21b6" stroke-width="4"/>' +
    '<circle cx="54" cy="128" r="9" fill="#a78bfa"/><circle cx="150" cy="118" r="12" fill="#a78bfa"/>' +
    '<g class="vg-eyes"><circle cx="72" cy="80" r="21" fill="#fff"/><circle cx="128" cy="80" r="21" fill="#fff"/>' +
    '<circle cx="76" cy="84" r="9" fill="#1e1b4b"/><circle cx="124" cy="84" r="9" fill="#1e1b4b"/>' +
    '<path d="M48 54l44 12M152 54l-44 12" stroke="#4c1d95" stroke-width="7" stroke-linecap="round"/></g>' +
    '<path class="vg-mouth" d="M62 118q38 40 76 0z" fill="#3b0764"/>' +
    '<path d="M74 119l8 13 9-11zM108 121l9 11 8-13z" fill="#fff"/></svg>';

  function startMonster(host, ctx) {
    const g = shell(host, ctx, 'monster', 'Ziel: Fang das Fehler-Monster mit richtigen Antworten', { noBuddy: true });
    const words = monsterWords(ctx, 8);
    const queue = makeQueue(words);
    const trouble = new Set((ctx.trouble || []).map(c => c.id));
    let hits = 0;
    let caught = 0;

    const ask = el('div', 'vg-ask');
    const arena = el('div', 'vg-arena');
    const hp = el('div', 'vg-hp');
    const hpFill = el('i');
    hp.append(hpFill, el('span', null, 'Monster-Kraft'));
    const monster = el('div', 'vg-monster');
    monster.innerHTML = MONSTER_SVG;
    const thrower = el('div', 'vg-thrower');
    g.mascot(thrower, 'idle', 84);
    const opts = el('div', 'vg-list');
    arena.append(hp, monster, thrower);
    g.stage.append(ask, arena, opts);

    const update = () => {
      const power = 1 - hits / words.length;
      hpFill.style.width = 100 * power + '%';
      monster.style.setProperty('--vg-size', 0.65 + 0.35 * power);
      g.progress(hits, words.length);
    };

    function end() {
      opts.textContent = '';
      ask.textContent = '';
      monster.className = 'vg-monster vg-caught';
      arena.appendChild(el('div', 'vg-net'));
      g.say('Gefangen!', 'happy', 'good');
      g.after(1100, () => g.finish(
        { right: queue.right, total: queue.total, caught }, 'Monster gefangen!'));
    }

    function round() {
      const card = queue.next();
      if (!card) { end(); return; }
      const options = optionCards(card, [ctx.cards, ctx.allCards], 3, g.rng);
      let done = false;
      ask.textContent = '';
      ask.appendChild(promptCard(card, 'Wie heißt das auf Englisch?'));
      opts.textContent = '';
      monster.className = 'vg-monster';
      g.mascot(thrower, 'idle', 84);
      for (const o of options) {
        const b = button('vg-btn' + sizeClass(english(o)), english(o));
        opts.appendChild(b);
        g.on(b, 'click', () => {
          if (done) return;
          done = true;
          const ok = o === card;
          const first = !queue.isRetry(card);
          g.answer(card, ok);
          g.speak(english(card));
          b.classList.add(ok ? 'vg-yes' : 'vg-no');
          if (ok) {
            if (trouble.has(card.id)) caught++;
            thrower.classList.add('vg-throw');
            g.mascot(thrower, 'happy', 84);
            g.after(ctx.reducedMotion ? 0 : 320, () => {
              hits++;
              update();
              monster.classList.add('vg-hit');
              g.burstAt(monster, 14);
              g.praise();
            });
          } else {
            queue.wrong(card);
            [...opts.children][options.indexOf(card)].classList.add('vg-yes');
            monster.classList.add('vg-laugh');
            g.mascot(thrower, 'sad', 84);
            g.comfort(english(card));
          }
          g.after(ok ? 1100 : first ? 2300 : 2600, () => {
            thrower.classList.remove('vg-throw');
            round();
          });
        });
      }
    }

    update();
    round();
    return g.stop;
  }

  // =====================================================================
  // Ballon-Alarm
  // =====================================================================

  const BALLOON_COLORS = [['#ff9db8', '#e83e72'], ['#9fd8ff', '#2b8fe0'], ['#c8f08a', '#5cab1f'],
    ['#ffe58a', '#e8a500'], ['#d3bcff', '#7c4ddb']];

  function startBalloons(host, ctx) {
    const g = shell(host, ctx, 'balloons', 'Ziel: Lass den richtigen Ballon platzen');
    const queue = makeQueue(pickWords(ctx.cards, 10, g.rng));
    const solved = new Set();
    const ask = el('div', 'vg-ask');
    const sky = el('div', 'vg-sky');
    g.stage.append(ask, sky);
    let balloons = [];
    let locked = false;

    const place = b => { b.node.style.transform = 'translate3d(0,' + b.y + 'px,0)'; };

    function round() {
      const card = queue.next();
      if (!card) {
        g.finish({ right: queue.right, total: queue.total }, 'Himmel leer geräumt!');
        return;
      }
      locked = false;
      ask.textContent = '';
      ask.appendChild(promptCard(card, 'Welcher Ballon?'));
      sky.textContent = '';
      const options = optionCards(card, [ctx.cards, ctx.allCards], 3, g.rng);
      const heights = C.shuffle([0.08, 0.3, 0.52], g.rng);
      const colors = C.shuffle(BALLOON_COLORS, g.rng);
      balloons = options.map((o, i) => {
        const text = english(o);
        const node = button('vg-balloon' + sizeClass(text), null);
        const body = el('span', 'vg-balloon-body');
        body.appendChild(el('span', null, text));
        body.style.setProperty('--light', colors[i][0]);
        body.style.setProperty('--dark', colors[i][1]);
        node.appendChild(body);
        node.style.left = (i * 100 / 3) + '%';
        sky.appendChild(node);
        const b = { card: o, node, y: sky.clientHeight * heights[i], speed: 1 };
        place(b);
        g.press(node, () => hit(card, b));
        return b;
      });
    }

    function hit(card, b) {
      if (locked) return;
      locked = true;
      const ok = b.card === card;
      g.answer(card, ok);
      g.speak(english(card));
      if (ok) {
        solved.add(card);
        b.node.classList.add('vg-pop');
        g.burstAt(b.node, 14);
        g.praise();
      } else {
        queue.wrong(card);
        b.node.classList.add('vg-no');
        const right = balloons.find(x => x.card === card);
        right.node.classList.add('vg-yes');
        right.y = Math.max(0, Math.min(right.y, sky.clientHeight - right.node.offsetHeight));
        place(right);
        g.comfort(solutionOf(card));
      }
      g.progress(solved.size, queue.total);
      g.after(ok ? 800 : 2300, round);
    }

    g.progress(0, queue.total);
    round();
    if (!ctx.reducedMotion) {
      g.loop(dt => {
        if (locked) return;
        const h = sky.clientHeight;
        for (const b of balloons) {
          b.y -= dt * h / 10;
          if (b.y < -b.node.offsetHeight) b.y = h;   // kommt von unten wieder
          place(b);
        }
      });
    }
    return g.stop;
  }

  // =====================================================================
  // Wort-Fänger
  // =====================================================================

  function startCatch(host, ctx) {
    const g = shell(host, ctx, 'catch',
      ctx.reducedMotion ? 'Ziel: Schick Hüpfi zum richtigen Wort' : 'Ziel: Zieh Hüpfi unter das richtige Wort', { noBuddy: true });
    const queue = makeQueue(pickWords(ctx.cards, 10, g.rng));
    const solved = new Set();
    const ask = el('div', 'vg-ask');
    const field = el('div', 'vg-field');
    const drops = el('div');
    const player = el('div', 'vg-player');
    const figure = el('div');
    player.append(figure, el('div', 'vg-basket'));
    field.append(drops, player);
    g.stage.append(ask, field);

    let items = [];
    let card = null;
    let locked = true;
    let x = 0.5;        // Ziel von Hüpfi, 0..1
    let shownX = 0.5;
    let dragging = false;

    const lane = v => Math.max(0, Math.min(2, Math.floor(v * 3)));
    const moveTo = v => { x = Math.max(0.12, Math.min(0.88, v)); };
    const draw = () => {
      player.style.transform = 'translateX(' + (shownX * field.clientWidth - player.offsetWidth / 2) + 'px)';
    };
    const place = it => { it.node.style.transform = 'translate3d(0,' + it.y + 'px,0)'; };

    function round() {
      card = queue.next();
      if (!card) {
        g.finish({ right: queue.right, total: queue.total }, 'Alle Wörter gefangen!');
        return;
      }
      locked = false;
      ask.textContent = '';
      ask.appendChild(promptCard(card, 'Fang auf Englisch:'));
      drops.textContent = '';
      g.mascot(figure, 'idle', 76);
      const options = optionCards(card, [ctx.cards, ctx.allCards], 3, g.rng);
      const starts = C.shuffle([0, 1, 2], g.rng);
      items = options.map((o, i) => {
        const text = english(o);
        const node = button('vg-drop' + sizeClass(text), text);
        node.style.left = 'calc(' + (i * 100 / 3) + '% + 3px)';
        drops.appendChild(node);
        const it = {
          card: o, node, lane: i,
          y: ctx.reducedMotion ? field.clientHeight * 0.2 : field.clientHeight * (0.34 - starts[i] * 0.3)
        };
        place(it);
        g.press(node, () => {
          moveTo((i + 0.5) / 3);
          if (ctx.reducedMotion) { shownX = x; draw(); grab(it); }
        });
        return it;
      });
      draw();
    }

    function grab(it) {
      if (locked) return;
      locked = true;
      const ok = it.card === card;
      g.answer(card, ok);
      g.speak(english(card));
      if (ok) {
        solved.add(card);
        it.node.classList.add('vg-caught');
        g.mascot(figure, 'happy', 76);
        g.burstAt(player, 14);
        g.praise();
      } else {
        queue.wrong(card);
        it.node.classList.add('vg-no');
        const right = items.find(i => i.card === card);
        right.node.classList.add('vg-yes');
        right.y = field.clientHeight * 0.25;
        place(right);
        g.mascot(figure, 'sad', 76);
        g.comfort(solutionOf(card));
      }
      g.progress(solved.size, queue.total);
      g.after(ok ? 800 : 2300, round);
    }

    const pointX = e => {
      const r = field.getBoundingClientRect();
      return (e.clientX - r.left) / r.width;
    };
    g.on(g.stage, 'pointerdown', e => {
      if (e.target.closest('.vg-drop')) return;
      dragging = true;
      e.preventDefault();
      moveTo(pointX(e));
    });
    g.on(window, 'pointermove', e => { if (dragging) moveTo(pointX(e)); });
    const release = () => {
      if (!dragging) return;
      dragging = false;
      if (ctx.reducedMotion && !locked) { shownX = x; draw(); grab(items[lane(x)]); }
    };
    g.on(window, 'pointerup', release);
    g.on(window, 'pointercancel', () => { dragging = false; });
    g.on(document, 'keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      moveTo((lane(x) + (e.key === 'ArrowLeft' ? -1 : 1) + 0.5) / 3);
    });

    g.progress(0, queue.total);
    round();
    g.loop(dt => {
      shownX += (x - shownX) * Math.min(1, dt * 14);
      draw();
      if (locked || ctx.reducedMotion) return;
      const h = field.clientHeight;
      const line = h - player.offsetHeight + 6;
      for (const it of items) {
        const before = it.y + it.node.offsetHeight;
        it.y += dt * h / 6;
        const after = it.y + it.node.offsetHeight;
        if (before < line && after >= line && lane(shownX) === it.lane) { grab(it); break; }
        if (it.y > h) it.y = -h * 0.12 - it.node.offsetHeight;   // kommt oben wieder
        place(it);
      }
    });
    return g.stop;
  }

  // =====================================================================
  // Buchstabensuppe
  // =====================================================================

  const FOUND_COLORS = ['#ffd166', '#95e1a4', '#9fd8ff', '#ffb3cb', '#d3bcff', '#ffb38a'];

  function startSoup(host, ctx) {
    const g = shell(host, ctx, 'soup', 'Ziel: Finde die englischen Wörter in der Suppe');
    const list = wordList(ctx.cards, 6, SOUP_SIZE, g.rng);
    const soup = buildSoup(list.map(w => w.word), g.rng, SOUP_SIZE);
    const words = list.filter(w => soup.placed.some(p => p.word === w.word));
    const found = new Set();
    const hinted = new Set();
    const clues = el('div', 'vg-clues');
    const wrap = el('div', 'vg-bowl');
    const grid = el('div', 'vg-letters');
    wrap.appendChild(grid);
    g.stage.append(clues, wrap);

    const cells = [];
    soup.grid.forEach(row => row.forEach(ch => {
      const b = button('vg-cell', ch.toUpperCase(), 'Buchstabe ' + ch.toUpperCase());
      cells.push(b);
      grid.appendChild(b);
    }));

    for (const w of words) {
      const de = shortDe(w.card);
      const b = button('vg-clue' + (de.length > 14 ? ' vg-xs' : ''), de, 'Tipp zu ' + de);
      w.node = b;
      clues.appendChild(b);
      g.on(b, 'click', () => {
        if (found.has(w)) { g.speak(w.word); return; }
        hinted.add(w);
        const p = soup.placed.find(x => x.word === w.word);
        const first = cells[p.cells[0]];
        first.classList.remove('vg-hint');
        void first.offsetWidth;
        first.classList.add('vg-hint');
        g.say('Tipp: Es beginnt mit „' + w.word[0].toUpperCase() + '“ und hat ' + w.word.length + ' Buchstaben.', 'think');
        g.speak(w.word);
      });
    }

    const size = () => {
      const side = Math.min(wrap.clientWidth, wrap.clientHeight);
      grid.style.width = grid.style.height = side + 'px';
    };
    size();
    g.on(window, 'resize', size);

    let anchor = null;    // erster angetippter Buchstabe
    let start = null;     // Beginn eines Wischens
    let selection = [];
    let moved = false;

    const mark = next => {
      selection.forEach(i => cells[i].classList.remove('vg-sel'));
      selection = next;
      selection.forEach(i => cells[i].classList.add('vg-sel'));
    };

    function check(path) {
      const text = path.map(i => cells[i].textContent.toLowerCase()).join('');
      const back = [...text].reverse().join('');
      const w = words.find(x => !found.has(x) && (x.word === text || x.word === back));
      if (!w) {
        path.forEach(i => {
          cells[i].classList.remove('vg-no');
          void cells[i].offsetWidth;
          cells[i].classList.add('vg-no');
        });
        g.say('Das ist noch kein gesuchtes Wort.', 'think');
        return;
      }
      const color = FOUND_COLORS[found.size % FOUND_COLORS.length];
      found.add(w);
      path.forEach((i, n) => {
        cells[i].style.setProperty('--found', color);
        cells[i].style.animationDelay = (n * 50) + 'ms';
        cells[i].classList.remove('vg-no', 'vg-hint');
        cells[i].classList.add('vg-found');
      });
      w.node.classList.add('vg-done');
      w.node.style.background = color;
      w.node.textContent = w.word + ' ✓';
      w.node.setAttribute('aria-label', w.word + ' gefunden');
      if (!hinted.has(w)) g.answer(w.card, true);
      g.speak(w.word);
      g.burstAt(cells[path[path.length - 1]], 10);
      g.say(pick(PRAISE, g.rng) + ' ' + w.word + ' = ' + shortDe(w.card), 'happy', 'good');
      g.progress(found.size, words.length);
      if (found.size === words.length) {
        g.after(900, () => g.finish(
          { right: words.filter(x => !hinted.has(x)).length, total: words.length }, 'Suppe ausgelöffelt!'));
      }
    }

    const cellAt = e => {
      const r = grid.getBoundingClientRect();
      const cx = Math.max(0, Math.min(SOUP_SIZE - 1, Math.floor((e.clientX - r.left) / r.width * SOUP_SIZE)));
      const cy = Math.max(0, Math.min(SOUP_SIZE - 1, Math.floor((e.clientY - r.top) / r.height * SOUP_SIZE)));
      return cy * SOUP_SIZE + cx;
    };

    function tap(i) {
      if (anchor === null || anchor === i) {
        anchor = anchor === i ? null : i;
        mark(anchor === null ? [] : [i]);
        return;
      }
      const path = lineCells(anchor, i, SOUP_SIZE);
      anchor = null;
      mark([]);
      if (path[path.length - 1] === i) check(path);
      else { anchor = i; mark([i]); }
    }

    g.on(grid, 'pointerdown', e => {
      e.preventDefault();
      start = cellAt(e);
      moved = false;
      if (anchor === null) mark([start]);
    });
    g.on(window, 'pointermove', e => {
      if (start === null) return;
      const i = cellAt(e);
      if (i !== start) { moved = true; anchor = null; }
      if (moved) mark(lineCells(start, i, SOUP_SIZE));
    });
    g.on(window, 'pointerup', () => {
      if (start === null) return;
      const from = start;
      start = null;
      if (!moved) { tap(from); return; }
      const path = selection.slice();
      mark([]);
      if (path.length > 1) check(path);
    });
    g.on(window, 'pointercancel', () => { start = null; anchor = null; mark([]); });
    cells.forEach((c, i) => g.on(c, 'click', e => { if (e.detail === 0) tap(i); }));

    g.progress(0, words.length);
    g.say('Wisch über die Buchstaben. Ein Tipp? Tippe auf ein deutsches Wort.', 'idle');
    return g.stop;
  }

  // =====================================================================
  // Hüpfi retten
  // =====================================================================

  function startRescue(host, ctx) {
    const g = shell(host, ctx, 'rescue', 'Ziel: Errate das Wort, bevor alle Ballons platzen', { noBuddy: true });
    const words = wordList(ctx.cards, 5, 9, g.rng);
    const queue = makeQueue(words);
    const solvedSet = new Set();

    const sky = el('div', 'vg-flight');
    const flyer = el('div', 'vg-flyer');
    const bunch = el('div', 'vg-bunch');
    const figure = el('div', 'vg-figure');
    flyer.append(bunch, figure);
    sky.appendChild(flyer);
    const ask = el('div', 'vg-ask');
    const slots = el('div', 'vg-slots');
    const keys = el('div', 'vg-keys');
    g.stage.append(sky, ask, slots, keys);

    let item = null;
    let state = null;
    let locked = true;
    const keyOf = {};

    const hintButton = button('vg-key vg-help', 'Tipp 💡', 'Gratis-Tipp: einen Buchstaben aufdecken');
    for (const l of 'abcdefghijklmnopqrstuvwxyz') {
      const b = button('vg-key', l.toUpperCase());
      keyOf[l] = b;
      keys.appendChild(b);
      g.on(b, 'click', () => guess(l));
    }
    keys.appendChild(hintButton);

    function drawSlots(all) {
      slots.textContent = '';
      const shown = state.shown();
      shown.forEach((ch, i) => {
        const s = el('span', 'vg-slot' + (ch ? ' vg-filled' : ''), ch || (all ? item.word[i] : ''));
        if (!ch && all) s.classList.add('vg-reveal');
        slots.appendChild(s);
      });
      slots.setAttribute('aria-label', shown.map(c => c || 'leer').join(' '));
    }

    function end() {
      g.finish({ right: queue.right, total: queue.total }, 'Hüpfi ist sicher gelandet!');
    }

    function round() {
      item = queue.next();
      if (!item) { end(); return; }
      state = rescueState(item.word, 7);
      locked = false;
      ask.textContent = '';
      ask.appendChild(promptCard(item.card, 'Gesucht auf Englisch:'));
      flyer.className = 'vg-flyer';
      bunch.textContent = '';
      for (let i = 0; i < 7; i++) {
        const b = el('span', 'vg-mini');
        const c = BALLOON_COLORS[i % BALLOON_COLORS.length];
        b.style.setProperty('--light', c[0]);
        b.style.setProperty('--dark', c[1]);
        b.style.setProperty('--tilt', (i - 3) * 9 + 'deg');
        bunch.appendChild(b);
      }
      g.mascot(figure, 'idle', 68);
      for (const b of Object.values(keyOf)) { b.disabled = false; b.className = 'vg-key'; }
      hintButton.disabled = false;
      drawSlots();
      g.say('Noch 7 Ballons. Welcher Buchstabe?', 'idle');
    }

    function settle() {
      if (state.solved) {
        locked = true;
        solvedSet.add(item);
        g.answer(item.card, true);
        g.speak(item.word);
        flyer.classList.add('vg-away');
        g.mascot(figure, 'happy', 68);
        g.burstAt(slots, 14);
        g.say(pick(PRAISE, g.rng) + ' ' + item.word + ' – Hüpfi ist gerettet!', 'happy', 'good');
        g.progress(solvedSet.size, queue.total);
        g.after(1500, round);
      } else if (state.lost) {
        locked = true;
        g.answer(item.card, false);
        queue.wrong(item);
        drawSlots(true);
        g.speak(item.word);
        flyer.classList.add('vg-land');
        g.mascot(figure, 'sad', 68);
        bunch.textContent = '🪂';
        g.comfort(solutionOf(item.card));
        g.after(2600, round);
      }
    }

    function guess(letter) {
      if (locked) return;
      const res = state.guess(letter);
      if (res === 'again') return;
      const key = keyOf[letter];
      key.disabled = true;
      key.classList.add(res === 'hit' ? 'vg-yes' : 'vg-no');
      if (res === 'hit') {
        drawSlots();
        g.say('Ja, das „' + letter.toUpperCase() + '“ ist drin!', 'happy', 'good');
      } else {
        const b = bunch.querySelector('.vg-mini:not(.vg-burst)');
        if (b) { b.classList.add('vg-burst'); g.burstAt(b, 8); }
        g.mascot(figure, 'think', 68);
        g.say('Peng! Noch ' + state.left + ' Ballons.', 'think', 'bad');
      }
      settle();
    }

    g.on(hintButton, 'click', () => {
      if (locked) return;
      const l = state.hint();
      if (!l) return;
      hintButton.disabled = true;
      if (keyOf[l]) { keyOf[l].disabled = true; keyOf[l].classList.add('vg-yes'); }
      drawSlots();
      g.say('Tipp: ein „' + l.toUpperCase() + '“ gehört dazu.', 'happy', 'good');
      settle();
    });
    g.on(document, 'keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || !e.key) return;
      const l = e.key.length === 1 ? plainLetter(e.key) : '';
      if (l && keyOf[l]) guess(l);
    });

    g.progress(0, queue.total);
    round();
    return g.stop;
  }

  // =====================================================================
  // Satz-Zug
  // =====================================================================

  const LOCO_SVG = '<svg viewBox="0 0 90 64" aria-hidden="true">' +
    '<path d="M14 20h12V6h-14l2 5z" fill="#1e1b4b"/><rect x="6" y="20" width="52" height="28" rx="12" fill="#e8453c"/>' +
    '<rect x="46" y="4" width="40" height="44" rx="5" fill="#c92f36"/><rect x="54" y="11" width="24" height="17" rx="3" fill="#bde7ff"/>' +
    '<path d="M2 52l10-10v10z" fill="#1e1b4b"/><g fill="#1e1b4b"><circle cx="24" cy="52" r="10"/><circle cx="66" cy="52" r="10"/></g>' +
    '<g fill="#ffd22e"><circle cx="24" cy="52" r="3.5"/><circle cx="66" cy="52" r="3.5"/><circle cx="9" cy="30" r="4"/></g></svg>';

  function startTrain(host, ctx) {
    const g = shell(host, ctx, 'train', 'Ziel: Häng die Wagen in der richtigen Reihenfolge an');
    const queue = C.shuffle(trainCards(ctx.cards), g.rng).slice(0, 5);
    let done = 0;
    let right = 0;

    const ask = el('div', 'vg-ask');
    const rails = el('div', 'vg-rails');
    const train = el('div', 'vg-train');
    const puffs = el('div', 'vg-puffs');
    rails.append(puffs, train);
    const yard = el('div', 'vg-yard');
    g.stage.append(ask, rails, yard);

    function round() {
      const card = queue[done];
      const words = sentenceWords(card);
      let next = 0;
      let mistakes = 0;

      ask.textContent = '';
      const p = el('div', 'vg-prompt vg-long');
      p.append(el('span', 'vg-prompt-label', 'Bau den Satz auf Englisch:'), el('span', 'vg-prompt-word', card.translation));
      ask.appendChild(p);

      train.textContent = '';
      train.className = 'vg-train vg-arrive';
      const loco = el('div', 'vg-loco');
      loco.innerHTML = LOCO_SVG;
      train.appendChild(loco);
      yard.textContent = '';

      let order = C.shuffle(words.map((w, i) => i), g.rng);
      if (order.map(i => words[i]).join(' ') === words.join(' ')) order = order.slice(1).concat(order[0]);
      for (const i of order) {
        const word = words[i];
        const b = button('vg-wagon' + sizeClass(word), word);
        yard.appendChild(b);
        g.on(b, 'click', () => {
          if (next >= words.length || b.classList.contains('vg-gone')) return;
          if (word !== words[next]) {
            b.classList.remove('vg-no');
            void b.offsetWidth;
            b.classList.add('vg-no');
            if (!mistakes++) g.answer(card, false);
            g.say(next ? 'Dieser Wagen kommt später.' : 'Womit fängt der Satz an?', 'think', 'bad');
            if (mistakes >= 2) {
              const hint = [...yard.children].find(x => !x.classList.contains('vg-gone') && x.textContent === words[next]);
              hint.classList.add('vg-hint');
            }
            return;
          }
          next++;
          b.classList.remove('vg-no', 'vg-hint');
          b.classList.add('vg-gone');
          b.disabled = true;
          const car = el('div', 'vg-car' + sizeClass(word), word);
          train.appendChild(car);
          if (next < words.length) { g.say('Angekuppelt!', 'happy', 'good'); return; }
          done++;
          if (!mistakes) { right++; g.answer(card, true); }
          g.progress(done, queue.length);
          g.speak(card.sentence);
          g.say(pick(PRAISE, g.rng) + ' Tuuut, der Zug fährt ab!', 'happy', 'good');
          g.after(1400, () => {
            train.className = 'vg-train vg-depart';
            for (let k = 0; k < 4; k++) {
              const s = el('span');
              s.style.animationDelay = (k * 0.15) + 's';
              s.style.left = (20 + k * 16) + '%';
              puffs.appendChild(s);
            }
          });
          g.after(2600, () => {
            puffs.textContent = '';
            if (done < queue.length) round();
            else g.finish({ right, total: queue.length }, 'Alle Züge sind abgefahren!');
          });
        });
      }
    }

    g.progress(0, queue.length);
    round();
    return g.stop;
  }

  // =====================================================================
  // Hör-Detektiv
  // =====================================================================

  function startDetective(host, ctx) {
    const g = shell(host, ctx, 'detective', 'Ziel: Löse alle Fälle und finde den Kuchendieb');
    const queue = makeQueue(pickWords(ctx.cards, 8, g.rng));
    const thief = pick(['🐱', '🐶', '🦊', '🐵', '🐭', '🐻'], g.rng);
    let clues = 0;

    const scene = el('div', 'vg-scene');
    const photo = el('div', 'vg-photo');
    photo.appendChild(el('span', 'vg-thief', thief + '🎂'));
    const covers = el('div', 'vg-covers');
    for (let i = 0; i < queue.total; i++) covers.appendChild(el('i', null, '?'));
    covers.style.setProperty('--cols', Math.ceil(queue.total / 2));
    photo.appendChild(covers);
    const listen = button('vg-listen', null, 'Nochmal hören');
    listen.append(el('span', 'vg-lens', '🔍'), el('span', null, '🔊 Nochmal hören'));
    scene.append(photo, listen);
    const opts = el('div', 'vg-tiles');
    g.stage.append(scene, opts);

    let card = null;
    g.on(listen, 'click', () => {
      if (!card) return;
      g.speak(english(card));
      listen.classList.remove('vg-ring');
      void listen.offsetWidth;
      listen.classList.add('vg-ring');
    });

    function round() {
      card = queue.next();
      if (!card) {
        opts.textContent = '';
        covers.textContent = '';
        listen.disabled = true;
        g.say('Erwischt! ' + thief + ' hatte den Kuchen.', 'happy', 'good');
        g.after(1500, () => g.finish({ right: queue.right, total: queue.total }, 'Fall gelöst!'));
        return;
      }
      const current = card;
      let options = card.emoji ? optionCards(card, [ctx.cards, ctx.allCards], 4, g.rng, 'emoji') : [];
      const pictures = options.length === 4;
      if (!pictures) options = optionCards(card, [ctx.cards, ctx.allCards], 4, g.rng);
      let done = false;
      opts.textContent = '';
      for (const o of options) {
        const de = shortDe(o);
        const b = button('vg-tile' + (pictures ? ' vg-picture' : sizeClass(de)), pictures ? o.emoji : de,
          pictures ? 'Bild: ' + de : null);
        opts.appendChild(b);
        g.on(b, 'click', () => {
          if (done) return;
          done = true;
          const ok = o === current;
          g.answer(current, ok);
          b.classList.add(ok ? 'vg-yes' : 'vg-no');
          if (ok) {
            const cover = covers.querySelector('i:not(.vg-open)');
            if (cover) { cover.classList.add('vg-open'); clues++; }
            g.burstAt(b, 10);
            g.say(pick(PRAISE, g.rng) + ' ' + solutionOf(current), 'happy', 'good');
          } else {
            queue.wrong(current);
            opts.children[options.indexOf(current)].classList.add('vg-yes');
            g.speak(english(current));
            g.comfort(solutionOf(current));
          }
          g.progress(clues, queue.total);
          g.after(ok ? 1200 : 2500, round);
        });
      }
      g.say('Hör genau hin. Was war das?', 'think');
      g.after(300, () => g.speak(english(current)));
    }

    g.progress(0, queue.total);
    round();
    return g.stop;
  }

  // =====================================================================
  // Liste der Spiele
  // =====================================================================

  const distinctCount = (cards, n) => distinctCards(cards || [], n).length;

  /** Genug verschiedene Wörter in der Auswahl und insgesamt für falsche Antworten? */
  function needWords(cards, ctx, own, options) {
    if (distinctCount(cards, own) < own) return 'Dafür braucht es mindestens ' + own + ' verschiedene Wörter.';
    if (distinctCount((cards || []).concat((ctx && ctx.allCards) || []), options) < options) {
      return 'Dafür braucht es mindestens ' + options + ' verschiedene Wörter.';
    }
    return '';
  }

  const LIST = [
    {
      id: 'pairs', title: 'Paare finden', icon: '🃏', text: 'Deutsch und Englisch zusammenbringen',
      usable: (cards, ctx) => needWords(cards, ctx, 3, 3), start: startPairs
    },
    {
      id: 'match', title: 'Karten zuordnen', icon: '🔎', text: 'Karte umdrehen und richtig zuordnen',
      usable: (cards, ctx) => needWords(cards, ctx, 3, 3), start: startMatch
    },
    {
      id: 'monster', title: 'Fehler-Monster', icon: '👾', text: 'Fang das Monster mit schwierigen Wörtern',
      usable: (cards, ctx) => needWords(cards, ctx, 3, 3), start: startMonster
    },
    {
      id: 'balloons', title: 'Ballon-Alarm', icon: '🎈', text: 'Lass den richtigen Ballon platzen',
      usable: (cards, ctx) => needWords(cards, ctx, 3, 3), start: startBalloons
    },
    {
      id: 'catch', title: 'Wort-Fänger', icon: '🧺', text: 'Fang das richtige Wort mit Hüpfi',
      usable: (cards, ctx) => needWords(cards, ctx, 3, 3), start: startCatch
    },
    {
      id: 'soup', title: 'Buchstabensuppe', icon: '🍲', text: 'Finde Wörter im Buchstabengitter',
      usable: cards => (wordList(cards || [], 3, SOUP_SIZE, () => 0.5).length < 3
        ? 'Dafür braucht es mindestens 3 einzelne Wörter mit 3 bis 8 Buchstaben.' : ''),
      start: startSoup
    },
    {
      id: 'rescue', title: 'Hüpfi retten', icon: '🪂', text: 'Errate das Wort Buchstabe für Buchstabe',
      usable: cards => ((cards || []).some(c => letterWord(c, 9))
        ? '' : 'Dafür braucht es ein einzelnes Wort mit 3 bis 9 Buchstaben.'),
      start: startRescue
    },
    {
      id: 'train', title: 'Satz-Zug', icon: '🚂', text: 'Häng die Wörter zu Sätzen aneinander',
      usable: cards => (trainCards(cards || []).length ? '' : 'Dafür braucht es Wörter mit Beispielsatz und Übersetzung.'),
      start: startTrain
    },
    {
      id: 'detective', title: 'Hör-Detektiv', icon: '🔍', text: 'Höre das Wort und löse den Fall',
      usable: (cards, ctx) => (!ctx || !ctx.canSpeak ? 'Dieses Gerät kann gerade nicht vorlesen.'
        : needWords(cards, ctx, 3, 4)),
      start: startDetective
    }
  ];

  return {
    LIST, shortDe, conflict, distinctCards, optionCards, pickWords, makeQueue, letterWord, wordList,
    buildSoup, countInGrid, lineCells, rescueState, trainCards, monsterWords, matchRounds
  };
});
