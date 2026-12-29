/*
 * Kernlogik des Vokabeltrainers (ohne DOM, testbar mit Node).
 * Wird im Browser als normales Script geladen und in Node per require().
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VocabCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SCORE_MIN = -5;   // sehr schwierig
  const SCORE_MAX = 5;    // sicher gekonnt
  const WEIGHT_BASE = 1.5; // je höher der Score, desto seltener wird gefragt
  const ROUND_LENGTH = 10; // Fragen pro Runde
  const LIVES = 3;         // 3 verlorene Leben = Game Over

  function normalize(s) {
    return String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  }

  function makeId() {
    return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function makeCard(de, en, id, extra) {
    const x = extra || {};
    return {
      id: id || makeId(), de: normalize(de), en: normalize(en),
      info: normalize(x.info || ''), year: x.year || null, lesson: normalize(x.lesson || ''),
      score: 0, right: 0, wrong: 0
    };
  }

  const YEAR_MIN = 1, YEAR_MAX = 13;
  const UNIT_RE = /^(unit|lektion)\s+(.+)$/i;
  const YEAR_RE = /^(schuljahr|klasse|jahr)\s+(\d{1,2}|keine)$/i;
  const NONE = '__none__';   // Filter-Schlüssel für Karten ohne Schuljahr bzw. Lektion

  /** Zählt eine Antwort und passt den Score an: richtig = seltener, falsch = häufiger. */
  function applyAnswer(card, correct) {
    if (correct) {
      card.score = Math.min(SCORE_MAX, card.score + 1);
      card.right = (card.right || 0) + 1;
    } else {
      card.score = Math.max(SCORE_MIN, card.score - 2);
      card.wrong = (card.wrong || 0) + 1;
    }
    return card;
  }

  /** Gewicht für die Auswahl: falsch beantwortete Karten haben ein hohes Gewicht. */
  function weight(card, practice) {
    // Übungsmodus: Fehler werden deutlich stärker bevorzugt, damit sie sich festigen.
    return Math.pow(practice ? 3 : WEIGHT_BASE, -card.score);
  }

  /** Zufällige Karte, gewichtet nach Score. Vermeidet, wenn möglich, die letzte Karte. */
  function pickCard(cards, rng, avoidId, practice) {
    if (!cards.length) return null;
    let pool = cards;
    if (cards.length > 1 && avoidId) {
      pool = cards.filter(c => c.id !== avoidId);
    }
    const total = pool.reduce((sum, c) => sum + weight(c, practice), 0);
    let r = (rng || Math.random)() * total;
    for (const c of pool) {
      r -= weight(c, practice);
      if (r <= 0) return c;
    }
    return pool[pool.length - 1];
  }

  /**
   * Filter für die Auswahl vor dem Spiel. filter = { years: ['1'..'13', NONE], lessons: [Lektion..., NONE] }.
   * Karten ohne Schuljahr bzw. Lektion gehören zu NONE.
   */
  function filterCards(cards, filter) {
    const ys = new Set((filter && filter.years) || []);
    const ls = new Set((filter && filter.lessons) || []);
    return cards.filter(c =>
      ys.has(c.year ? String(c.year) : NONE) && ls.has(c.lesson ? c.lesson : NONE));
  }

  /** Alle Lektionen, die in den Karten vorkommen (sortiert). */
  function lessonsOf(cards) {
    return [...new Set(cards.map(c => c.lesson).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'de', { numeric: true }));
  }

  /** Richtung für eine Frage: 'de-en' (Deutsch -> Englisch), 'en-de' oder 'mix'. */
  function pickDirection(setting, rng) {
    if (setting === 'de-en' || setting === 'en-de') return setting;
    return (rng || Math.random)() < 0.5 ? 'de-en' : 'en-de';
  }

  /** Frage und Lösung je nach Richtung. */
  function questionFor(card, direction) {
    return direction === 'en-de'
      ? { prompt: card.en, answer: card.de, from: 'en', to: 'de' }
      : { prompt: card.de, answer: card.en, from: 'de', to: 'en' };
  }

  /** Vergleich bei Schreibmodus: Groß/Klein egal, Leerzeichen am Rand und doppelte Leerzeichen egal, sonst exakt. */
  function checkSpelling(input, expected) {
    return normalize(input).toLowerCase() === normalize(expected).toLowerCase();
  }

  function shuffle(arr, rng) {
    const a = arr.slice();
    const r = rng || Math.random;
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /**
   * Drei Antwortmöglichkeiten (links, Mitte, rechts) für den Auswahlmodus.
   * Gibt null zurück, wenn es zu wenige verschiedene Antworten gibt.
   */
  function pickOptions(cards, card, direction, rng) {
    const q = questionFor(card, direction);
    const others = [];
    const seen = new Set([q.answer.toLowerCase()]);
    for (const c of shuffle(cards, rng)) {
      if (c.id === card.id) continue;
      const a = questionFor(c, direction).answer;
      if (seen.has(a.toLowerCase())) continue;
      seen.add(a.toLowerCase());
      others.push(a);
      if (others.length === 2) break;
    }
    if (others.length < 2) return null;
    const options = shuffle([q.answer, others[0], others[1]], rng);
    return { options, correctIndex: options.indexOf(q.answer) };
  }

  /**
   * Eingabe der Vokabeln aus Text.
   * Eine Zeile pro Paar: "Deutsch;Englisch" oder "Deutsch;Englisch;Info" (Info optional).
   * Steuerzeilen (wirken auf alle folgenden Zeilen):
   *   "Schuljahr 5"  -> Schuljahr 1 bis 13
   *   "Unit xxx"     -> Lektion (Freitext), z.B. "Unit 3: Food" -> Lektion "3: Food"
   * Leere Zeilen und Zeilen mit # am Anfang werden ignoriert.
   * opts.year: Schuljahr für alle Zeilen, bevor eine Schuljahr-Zeile kommt.
   * opts.lesson: Lektion am Anfang.
   */
  function parseLines(text, existingCards, opts) {
    const o = opts || {};
    const existing = new Set((existingCards || []).map(c => pairKey(c.de, c.en)));
    const added = [];
    const errors = [];
    let duplicates = 0;
    let year = o.year || null;
    let lesson = normalize(o.lesson || '');
    const lines = String(text == null ? '' : text).replace(/^\uFEFF/, '').split(/\r?\n|\r/);
    lines.forEach((raw, i) => {
      let line = raw.trim();
      if (!line || line.startsWith('#')) return;
      line = line.replace(/^[-•*]\s+/, '');   // Aufzählungszeichen aus WhatsApp-Listen

      const yearMatch = line.match(YEAR_RE);
      if (yearMatch) {
        if (yearMatch[2].toLowerCase() === 'keine') { year = null; return; }
        const y = Number(yearMatch[2]);
        if (y >= YEAR_MIN && y <= YEAR_MAX) year = y;
        else errors.push({ line: i + 1, text: raw, reason: 'Schuljahr muss zwischen 1 und 13 liegen' });
        return;
      }
      const unitMatch = line.match(UNIT_RE);
      if (unitMatch) {
        const val = normalize(unitMatch[2].replace(/:\s*$/, ''));
        lesson = val.toLowerCase() === 'ohne' ? '' : val;
        return;
      }

      let idx = line.indexOf(';');
      if (idx < 0) idx = line.indexOf('\t');
      if (idx < 0) {
        errors.push({ line: i + 1, text: raw, reason: 'Kein Trennzeichen ";" gefunden' });
        return;
      }
      const de = normalize(line.slice(0, idx));
      const rest = line.slice(idx + 1);
      let idx2 = rest.indexOf(';');
      if (idx2 < 0 && line.indexOf(';') < 0) idx2 = rest.indexOf('\t');
      const en = normalize(idx2 < 0 ? rest : rest.slice(0, idx2));
      const info = idx2 < 0 ? '' : normalize(rest.slice(idx2 + 1));
      if (!de || !en) {
        errors.push({ line: i + 1, text: raw, reason: 'Deutsch oder Englisch fehlt' });
        return;
      }
      const key = pairKey(de, en);
      if (existing.has(key)) {
        duplicates++;
        return;
      }
      existing.add(key);
      added.push(makeCard(de, en, null, { info, year, lesson }));
    });
    return { added, duplicates, errors };
  }

  /** Zusammenfassung für die Vorschau vor dem Speichern. */
  function summarize(cards) {
    const years = {};
    const lessons = {};
    let noLesson = 0;
    for (const c of cards) {
      const y = c.year ? 'Schuljahr ' + c.year : 'ohne Schuljahr';
      years[y] = (years[y] || 0) + 1;
      if (c.lesson) lessons[c.lesson] = (lessons[c.lesson] || 0) + 1;
      else noLesson++;
    }
    return { count: cards.length, years, lessons, noLesson };
  }

  /** Auswahl für den Export: 'all', 'year' (Schuljahr) oder 'lesson' (Lektion). */
  function selectForExport(cards, scope) {
    if (!scope || scope.type === 'all') return cards.slice();
    if (scope.type === 'year') return cards.filter(c => c.year === Number(scope.value));
    if (scope.type === 'lesson') return cards.filter(c => c.lesson === scope.value);
    return cards.slice();
  }

  /**
   * Text für Export (Zwischenablage, WhatsApp-tauglich). Sortiert nach Schuljahr, dann Lektion.
   * Schreibt "Schuljahr N" und "Unit xxx" als Steuerzeilen, damit der Re-Import dieselbe Gruppierung hat.
   */
  function formatLines(cards) {
    const sorted = cards.slice().sort((a, b) =>
      (a.year || 99) - (b.year || 99) ||
      (a.lesson || '').localeCompare(b.lesson || '', 'de') ||
      a.de.localeCompare(b.de, 'de'));
    const out = [];
    let curYear = null, curLesson = '';   // Zustand, wie ihn der Parser beim Lesen hätte
    for (const c of sorted) {
      if (c.year !== curYear) {
        curYear = c.year;
        out.push(c.year ? 'Schuljahr ' + c.year : 'Schuljahr keine');
      }
      if ((c.lesson || '') !== curLesson) {
        curLesson = c.lesson || '';
        out.push(c.lesson ? 'Unit ' + c.lesson : 'Unit ohne');
      }
      let line = normalize(c.de) + ';' + normalize(c.en);
      if (c.info) line += ';' + normalize(c.info);
      out.push(line);
    }
    return out.join('\n');
  }

  function pairKey(de, en) {
    return normalize(de).toLowerCase() + '\u0001' + normalize(en).toLowerCase();
  }

  /** Auswertung: was kann sie, was nicht. */
  function evaluate(cards) {
    const known = [];
    const unknown = [];
    const practising = [];
    for (const c of cards) {
      if (c.score >= 2) known.push(c);
      else if (c.score <= -1) unknown.push(c);
      else practising.push(c);
    }
    const byDe = (a, b) => a.de.localeCompare(b.de, 'de');
    return {
      known: known.sort(byDe),
      unknown: unknown.sort(byDe),
      practising: practising.sort(byDe)
    };
  }

  return {
    SCORE_MIN, SCORE_MAX, ROUND_LENGTH, LIVES,
    normalize, makeCard, applyAnswer, weight, pickCard, pickDirection,
    questionFor, checkSpelling, pickOptions, parseLines, formatLines, evaluate, shuffle,
    summarize, selectForExport, filterCards, lessonsOf, NONE, YEAR_MIN, YEAR_MAX
  };
});
