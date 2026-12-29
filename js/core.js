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

  function makeCard(de, en, id) {
    return { id: id || makeId(), de: normalize(de), en: normalize(en), score: 0, right: 0, wrong: 0 };
  }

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
  function weight(card) {
    return Math.pow(WEIGHT_BASE, -card.score);
  }

  /** Zufällige Karte, gewichtet nach Score. Vermeidet, wenn möglich, die letzte Karte. */
  function pickCard(cards, rng, avoidId) {
    if (!cards.length) return null;
    let pool = cards;
    if (cards.length > 1 && avoidId) {
      pool = cards.filter(c => c.id !== avoidId);
    }
    const total = pool.reduce((sum, c) => sum + weight(c), 0);
    let r = (rng || Math.random)() * total;
    for (const c of pool) {
      r -= weight(c);
      if (r <= 0) return c;
    }
    return pool[pool.length - 1];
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
   * Format: eine Zeile pro Paar, "Deutsch;Englisch" (Tab geht auch).
   * Leere Zeilen und Zeilen mit # am Anfang werden ignoriert.
   */
  function parseLines(text, existingCards) {
    const existing = new Set((existingCards || []).map(c => pairKey(c.de, c.en)));
    const added = [];
    const errors = [];
    let duplicates = 0;
    const lines = String(text == null ? '' : text).replace(/^\uFEFF/, '').split(/\r?\n|\r/);
    lines.forEach((raw, i) => {
      let line = raw.trim();
      if (!line || line.startsWith('#')) return;
      line = line.replace(/^[-•*]\s+/, '');   // Aufzählungszeichen aus WhatsApp-Listen
      let idx = line.indexOf(';');
      if (idx < 0) idx = line.indexOf('\t');
      if (idx < 0) {
        errors.push({ line: i + 1, text: raw, reason: 'Kein Trennzeichen ";" gefunden' });
        return;
      }
      const de = normalize(line.slice(0, idx));
      const en = normalize(line.slice(idx + 1));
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
      added.push(makeCard(de, en));
    });
    return { added, duplicates, errors };
  }

  function pairKey(de, en) {
    return normalize(de).toLowerCase() + '\u0001' + normalize(en).toLowerCase();
  }

  /** Text für Export (Zwischenablage, WhatsApp-tauglich). */
  function formatLines(cards) {
    return cards.map(c => normalize(c.de) + ';' + normalize(c.en)).join('\n');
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
    questionFor, checkSpelling, pickOptions, parseLines, formatLines, evaluate, shuffle
  };
});
