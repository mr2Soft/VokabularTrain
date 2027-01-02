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
    const card = {
      id: id || makeId(), de: normalize(de), en: normalize(en),
      info: normalize(x.info || ''), year: x.year || null, lesson: normalize(x.lesson || ''),
      score: 0, right: 0, wrong: 0
    };
    for (const f of EXTRA_FIELDS) {
      const v = normalize(x[f]);
      if (v) card[f] = v;   // nur setzen, wenn vorhanden
    }
    return card;
  }

  // ---------- Zusatzangaben in der dritten Spalte ----------
  const EXTRA_FIELDS = ['sentence', 'translation', 'emoji'];
  const TAG_RE = /^(satz|übersetzung|uebersetzung|bild|tipp)\s*:\s*(.*)$/i;
  const EMOJI_MAX = 16;

  /**
   * Zerlegt die Info-Spalte: "Satz: ... | Übersetzung: ... | Bild: 🐶 | Tipp: ...".
   * Teile ohne Tag und der Tipp landen in info; ohne jeden Tag bleibt info unverändert.
   */
  function parseInfo(text) {
    const raw = String(text == null ? '' : text);
    const out = { info: raw, sentence: '', translation: '', emoji: '' };
    const parts = raw.split('|').map(p => p.trim());
    if (!parts.some(p => TAG_RE.test(p.normalize('NFC')))) return out;
    const rest = [];
    for (const part of parts) {
      const m = part.normalize('NFC').match(TAG_RE);
      if (!m) { if (part) rest.push(part); continue; }
      const tag = m[1].toLowerCase();
      const value = normalize(m[2]);
      if (!value) continue;
      if (tag === 'satz') out.sentence = value;
      else if (tag === 'tipp') rest.push(value);
      else if (tag === 'bild') { if ([...value].length <= EMOJI_MAX) out.emoji = value; }
      else out.translation = value;
    }
    out.info = rest.join(' | ');
    return out;
  }

  /** Umkehrung von parseInfo: alle Angaben einer Karte als eine Spalte. */
  function formatInfo(card) {
    const parts = [];
    const info = normalize(card.info);
    if (info) parts.push(info);
    if (card.sentence) parts.push('Satz: ' + normalize(card.sentence));
    if (card.translation) parts.push('Übersetzung: ' + normalize(card.translation));
    if (card.emoji) parts.push('Bild: ' + normalize(card.emoji));
    return parts.join(' | ');
  }

  /**
   * Ergänzt vorhandene Karten um Satz, Übersetzung und Bild (aus parseLines().enrich).
   * onlyMissing: nichts Vorhandenes überschreiben. Satz und Übersetzung werden nur gemeinsam ersetzt.
   * Gibt die Anzahl geänderter Karten zurück.
   */
  function applyEnrich(cards, enrich, onlyMissing) {
    const byId = new Map((cards || []).map(c => [c.id, c]));
    const changed = new Set();
    for (const e of enrich || []) {
      const card = byId.get(e.id);
      if (!card) continue;
      const set = (field, value) => {
        if (card[field] === value) return;
        if (value) card[field] = value; else delete card[field];
        changed.add(card.id);
      };
      const sentence = normalize(e.sentence);
      const translation = normalize(e.translation);
      const emoji = normalize(e.emoji);
      if (sentence && sentence !== card.sentence) {
        if (!card.sentence) {
          set('sentence', sentence);
          if (translation) set('translation', translation);
        } else if (!onlyMissing) {
          set('sentence', sentence);
          set('translation', translation);   // alte Übersetzung passt nicht zum neuen Satz
        }
      } else if (translation) {
        // Gleicher oder kein Satz: Übersetzung ergänzen; ersetzen nur zusammen mit dem Satz.
        if (!card.translation || (sentence && !onlyMissing)) set('translation', translation);
      }
      if (emoji && (!card.emoji || !onlyMissing)) set('emoji', emoji);
    }
    return changed.size;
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

  /** Alle Antworten (klein) von Karten mit derselben Frage – sie dürfen nicht als falsch angeboten werden. */
  function answersForPrompt(cards, card, direction) {
    const q = questionFor(card, direction);
    const prompt = normalize(q.prompt).toLowerCase();
    const set = new Set([q.answer.toLowerCase()]);
    for (const c of cards) {
      const o = questionFor(c, direction);
      if (normalize(o.prompt).toLowerCase() === prompt) set.add(o.answer.toLowerCase());
    }
    return set;
  }

  /**
   * Drei Antwortmöglichkeiten (links, Mitte, rechts) für den Auswahlmodus.
   * Gibt null zurück, wenn es zu wenige verschiedene Antworten gibt.
   */
  function pickOptions(cards, card, direction, rng) {
    const q = questionFor(card, direction);
    const others = [];
    const seen = answersForPrompt(cards, card, direction);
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
    const existing = new Map();
    for (const c of existingCards || []) {
      const k = pairKey(c.de, c.en);
      if (!existing.has(k)) existing.set(k, c);
    }
    const fresh = new Map();      // in diesem Text neu angelegte Karten
    const enrich = new Map();     // Karten-ID -> Ergänzungen
    const added = [];
    const errors = [];
    let duplicates = 0;
    let year = o.year || null;
    let lesson = normalize(o.lesson || '');
    const lines = String(text == null ? '' : text).replace(/^\uFEFF/, '').split(/\r?\n|\r/);
    lines.forEach((raw, i) => {
      let line = raw.trim();
      if (!line || line.startsWith('#') || line.startsWith('```')) return;   // ``` kommt oft aus Bot-Antworten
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
      const x = parseInfo(info);
      const old = existing.get(key);
      if (old) {
        duplicates++;
        const diff = {};
        // Satz und Übersetzung gehören zusammen: ändert sich eines, kommen beide mit.
        if ((x.sentence && x.sentence !== old.sentence) || (x.translation && x.translation !== old.translation)) {
          if (x.sentence) diff.sentence = x.sentence;
          if (x.translation) diff.translation = x.translation;
        }
        if (x.emoji && x.emoji !== old.emoji) diff.emoji = x.emoji;
        if (Object.keys(diff).length) enrich.set(old.id, Object.assign(enrich.get(old.id) || { id: old.id }, diff));
        return;
      }
      const twin = fresh.get(key);
      if (twin) {   // doppelt im selben Text: fehlende Angaben übernehmen
        duplicates++;
        for (const f of EXTRA_FIELDS) if (!twin[f] && x[f]) twin[f] = x[f];
        return;
      }
      const card = makeCard(de, en, null, Object.assign({}, x, { year, lesson }));
      fresh.set(key, card);
      added.push(card);
    });
    return { added, duplicates, errors, enrich: [...enrich.values()] };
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
      const info = formatInfo(c);
      if (info) line += ';' + info;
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

  /**
   * Übernimmt eine vorgegebene Liste (Text wie beim Import) in bestehende Vokabeln.
   * Zuordnung über Deutsch+Englisch. Neue Vokabeln werden angehängt (added).
   * Vorhandene behalten id, Score und Zähler; nur fehlende Lektion wird ergänzt (updated).
   */
  function mergeBundle(cards, text) {
    const incoming = parseLines(text, [], {});
    const byKey = new Map((cards || []).map(c => [pairKey(c.de, c.en), c]));
    const added = [];
    let updated = 0;
    for (const inc of incoming.added) {
      const ex = byKey.get(pairKey(inc.de, inc.en));
      if (ex) {
        if (!ex.lesson && inc.lesson) { ex.lesson = inc.lesson; updated++; }
        continue;
      }
      added.push(inc);
      byKey.set(pairKey(inc.de, inc.en), inc);
    }
    return { added, updated, errors: incoming.errors };
  }

  /**
   * Leichte Karten für Klausuren der Einsteiger: englische Antwort kurz (höchstens 2 Wörter),
   * keine Alternativen mit Komma, Schrägstrich, Klammer oder Auslassung.
   */
  function isEasyCard(c) {
    const words = c.en.split(' ').filter(Boolean).length;
    return words <= 2 && !/[,\/()]|\.\.\./.test(c.en) && !/[,\/]/.test(c.de);
  }

  /**
   * Fragen für Lücken füllen (kind 'gap', Eintrag mit text/answer/hint) und Sätze bilden
   * (kind 'build', Eintrag mit words/answer/hint). Eine feste Auswahl aus count Einträgen.
   */
  function sentenceQuestions(items, kind, opts) {
    const o = opts || {};
    const r = o.rng || Math.random;
    return shuffle(items, r).slice(0, o.count || 10).map(it => kind === 'build'
      ? { type: 'build', prompt: shuffle(it.words, r).join(' / '), solution: it.answer, hint: it.hint }
      : { type: 'gap', prompt: it.text, solution: it.answer, hint: it.hint });
  }

  /** Fester Zufallsgenerator (mulberry32): gleicher Seed = gleiche Klausur. */
  function seededRng(seed) {
    let a = seed | 0;
    return function () {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  const HISTORY_MAX = 10000; // ältere Einträge werden abgeschnitten (Speicherplatz auf dem Handy)

  /** Hält jede beantwortete Frage fest (Zeitpunkt, Vokabel, richtig/falsch) für die Auswertung. */
  /** src: woher die Antwort kommt ('train', 'hop', Spiel-id), nur zum Nachsehen. */
  function recordAnswer(history, card, correct, now, src) {
    const list = Array.isArray(history) ? history : [];
    const entry = { t: now == null ? Date.now() : now, id: card.id, de: card.de, en: card.en, ok: !!correct };
    if (src) entry.src = src;
    list.push(entry);
    if (list.length > HISTORY_MAX) list.splice(0, list.length - HISTORY_MAX);
    return list;
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  /** Lokaler Tag als 'YYYY-MM-DD'. */
  function dayKey(t) {
    const d = new Date(t);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  /** Woche als Schlüssel: Datum des Montags der Woche. */
  function weekKey(t) {
    const d = new Date(t);
    const offset = (d.getDay() + 6) % 7;
    return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - offset).getTime());
  }

  /** 'YYYY-MM-DD' -> 'TT.MM.JJJJ' */
  function fmtDay(key) {
    const [y, m, d] = key.split('-');
    return d + '.' + m + '.' + y;
  }

  function summarizeGroups(entries, keyOf) {
    const map = new Map();
    for (const e of entries) {
      const k = keyOf(e.t);
      let g = map.get(k);
      if (!g) { g = { key: k, total: 0, right: 0, wrong: 0 }; map.set(k, g); }
      g.total++;
      if (e.ok) g.right++; else g.wrong++;
    }
    return [...map.values()]
      .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
      .map(g => Object.assign(g, { percent: Math.round(100 * g.right / g.total) }));
  }

  const SOLVE_DAYS = 2;   // an so vielen verschiedenen Tagen richtig, dann ist ein Fehler erledigt

  /** Verlauf in Zeitfolge je Wort: Map id -> { id, de, en, need, wrong, lastWrong }. need 0 = erledigt. */
  function mistakeMap(history, opts) {
    const o = opts || {};
    const byId = o.cards ? new Map(o.cards.map(c => [c.id, c])) : null;
    const entries = (history || []).filter(e => e && Number.isFinite(e.t) && (o.now == null || e.t <= o.now))
      .slice().sort((a, b) => a.t - b.t);
    const map = new Map();
    const answered = new Set();
    for (const e of entries) {
      answered.add(e.id);
      if (byId && !byId.has(e.id)) continue;   // gelöschte Wörter zählen nicht
      let m = map.get(e.id);
      if (!e.ok) {
        const now = byId ? byId.get(e.id) : e;
        if (!m) map.set(e.id, m = { id: e.id, de: now.de, en: now.en, wrong: 0 });
        m.wrong++;
        m.need = SOLVE_DAYS;
        m.lastWrong = e.t;
        m.days = new Set();
      } else if (m && m.need > 0 && !m.days.has(dayKey(e.t))) {
        m.days.add(dayKey(e.t));
        m.need--;
      }
    }
    // Alte Lernstände ohne Verlauf: Fehler auf niedriger Stufe bleiben offen, bis einmal richtig geantwortet wurde.
    for (const c of o.cards || []) {
      if (answered.has(c.id) || !(c.wrong > 0)) continue;
      if (typeof c.box === 'number' ? c.box > 2 : c.score >= 2) continue;
      map.set(c.id, { id: c.id, de: c.de, en: c.en, wrong: c.wrong, need: 1, lastWrong: 0 });
    }
    return map;
  }

  /**
   * Noch offene Fehlerwörter: need = an wie vielen Tagen noch richtig. opts: { now, cards }
   * cards (wahlweise): nur vorhandene Wörter, und alte Stände ohne Verlauf zählen mit.
   */
  function openMistakes(history, opts) {
    return [...mistakeMap(history, opts).values()].filter(m => m.need > 0)
      .sort((a, b) => b.need - a.need || b.lastWrong - a.lastWrong || b.wrong - a.wrong)
      .map(({ id, de, en, need, wrong, lastWrong }) => ({ id, de, en, need, wrong, lastWrong }));
  }

  /** Wie viele frühere Fehlerwörter sitzen wieder? */
  function solvedMistakes(history, opts) {
    return [...mistakeMap(history, opts).values()].filter(m => m.need === 0).length;
  }

  const needText = need => 'noch an ' + need + (need === 1 ? ' Tag' : ' Tagen') + ' richtig';
  const solvedText = n => (n ? '✓ ' + n + (n === 1 ? ' früheres Fehlerwort sitzt' : ' frühere Fehlerwörter sitzen') + ' jetzt wieder' : '');

  /**
   * Auswertung aus dem Verlauf: pro Tag, pro Woche und die noch offenen Fehlerwörter.
   * opts: { from, to } (ms, optional), top (Anzahl Fehlerwörter, Standard 10), cards (vorhandene Wörter).
   */
  function report(history, opts) {
    const o = opts || {};
    const entries = (history || []).filter(e =>
      (o.from == null || e.t >= o.from) && (o.to == null || e.t < o.to));
    const open = openMistakes(history, { cards: o.cards });
    const topMistakes = open.slice(0, o.top || 10);
    const right = entries.filter(e => e.ok).length;
    return {
      total: entries.length,
      right,
      wrong: entries.length - right,
      percent: entries.length ? Math.round(100 * right / entries.length) : null,
      days: summarizeGroups(entries, dayKey),
      weeks: summarizeGroups(entries, weekKey),
      topMistakes,
      openTotal: open.length,
      solved: solvedMistakes(history, { cards: o.cards })
    };
  }

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }

  /** Tabelle für Tages- oder Wochenzeilen (neueste zuerst). labelOf(key) -> Anzeige. */
  function reportTableHtml(rows, labelOf) {
    if (!rows.length) return '<p>Noch keine Daten.</p>';
    const body = rows.slice().reverse().map(r =>
      '<tr><td>' + escHtml(labelOf(r.key)) + '</td><td>' + r.total + '</td><td>' + r.right +
      '</td><td>' + r.wrong + '</td><td>' + r.percent + ' %</td></tr>').join('');
    return '<table><thead><tr><th>Zeitraum</th><th>Fragen</th><th>richtig</th><th>falsch</th><th>Quote</th></tr></thead><tbody>' +
      body + '</tbody></table>';
  }

  /** Druckbare Seite für die Eltern (eigenständiges HTML). */
  function renderReportHtml(rep, opts) {
    const o = opts || {};
    const title = escHtml(o.title || 'Lernbericht Vokabeln');
    const mistakes = rep.topMistakes.length
      ? '<ol>' + rep.topMistakes.map(m => '<li>' + escHtml(m.de) + ' = ' + escHtml(m.en) +
          ' <span class="muted">(' + needText(m.need) + ')</span></li>').join('') + '</ol>' +
        (rep.openTotal > rep.topMistakes.length ? '<p class="muted">und ' + (rep.openTotal - rep.topMistakes.length) + ' weitere</p>' : '')
      : '<p>Gerade keine offenen Fehlerwörter.</p>';
    return '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      '<title>' + title + '</title><style>' +
      'body{font-family:system-ui,sans-serif;color:#1e1b4b;max-width:720px;margin:24px auto;padding:0 16px}' +
      'table{border-collapse:collapse;width:100%;margin:8px 0 20px}' +
      'th,td{border-bottom:1px solid #ddd;padding:6px 8px;text-align:right}' +
      'th:first-child,td:first-child{text-align:left}' +
      'h2{margin-top:28px;font-size:18px}.muted{color:#6b7280;font-size:14px}' +
      '@media (max-width:420px){th,td{padding:6px 2px;font-size:14px}}' +
      '@media print{body{margin:0}h2{break-after:avoid}}' +
      '</style></head><body>' +
      '<h1>' + title + '</h1>' +
      '<p class="muted">' + escHtml(o.generated || '') + '</p>' +
      '<p>Insgesamt ' + rep.total + ' Antworten, davon ' + rep.percent + ' % richtig' +
      (rep.total ? '' : ' (noch keine Übungen erfasst)') + '.</p>' +
      '<h2>Pro Tag</h2>' + reportTableHtml(rep.days, fmtDay) +
      '<h2>Pro Woche</h2>' + reportTableHtml(rep.weeks, k => 'Woche ab ' + fmtDay(k)) +
      '<h2>Fehlerwörter, die noch offen sind</h2>' + mistakes +
      (rep.solved ? '<p>' + solvedText(rep.solved) + '.</p>' : '') +
      '</body></html>';
  }

  // ---------- Probe-Klausur (nur Vokabelabfragen) ----------
  const QTYPES = ['write', 'choice', 'tf'];

  /**
   * Erzeugt Klausurfragen aus Karten. Typen:
   *  write  – Wort eintippen (Schreibweise wie im Schreibmodus)
   *  choice – 3 Antworten, eine richtig (1-2-3)
   *  tf     – "Stimmt das?" zu einem Wortpaar (richtig oder falsch angeboten)
   * opts: { count (Standard 20), types (Teilmenge von QTYPES), rng }
   */
  function buildExam(cards, opts) {
    const o = opts || {};
    const r = o.rng || Math.random;
    const types = (o.types && o.types.length ? o.types : QTYPES).filter(t => QTYPES.includes(t));
    const count = o.count || 20;
    const questions = [];
    if (!cards.length || !types.length) return questions;
    const pool = shuffle(cards, r);
    for (let i = 0; i < count; i++) {
      const card = pool[i % pool.length];
      const dir = o.direction || (r() < 0.5 ? 'de-en' : 'en-de');
      const q = questionFor(card, dir);
      let type = types[Math.floor(r() * types.length)];

      if (type === 'choice') {
        const opt = pickOptions(pool, card, dir, r);
        if (opt) {
          questions.push({ type, dir, prompt: q.prompt, options: opt.options, correctIndex: opt.correctIndex, solution: q.answer });
          continue;
        }
        type = 'write';   // zu wenige Vokabeln für 3 Antworten
      }
      if (type === 'tf') {
        const valid = answersForPrompt(pool, card, dir);
        const wrongCard = shuffle(pool, r).find(c =>
          c.id !== card.id && !valid.has(questionFor(c, dir).answer.toLowerCase()));
        const truth = !wrongCard || r() < 0.5;
        const shown = truth ? q.answer : questionFor(wrongCard, dir).answer;
        questions.push({ type, dir, prompt: q.prompt, shown, truth, solution: q.answer });
        continue;
      }
      questions.push({ type: 'write', dir, prompt: q.prompt, solution: q.answer });
    }
    return questions;
  }

  /**
   * Bewertung: responses[i] passt zur Frage i (write: Text, choice: Index, tf: true/false).
   * Gibt ein Array mit true/false je Frage zurück.
   */
  function gradeExam(questions, responses) {
    return questions.map((q, i) => {
      const resp = responses ? responses[i] : undefined;
      if (resp == null) return false;
      if (q.type === 'write' || q.type === 'gap' || q.type === 'build') return checkSpelling(String(resp), q.solution);
      if (q.type === 'choice') return Number(resp) === q.correctIndex;
      return resp === q.truth;
    });
  }

  function examQuestionText(q) {
    const target = q.dir === 'de-en' ? 'Englische' : 'Deutsche';
    if (q.type === 'write') return 'Übersetze ins ' + target + ': „' + q.prompt + '“';
    if (q.type === 'gap') return 'Setze das richtige Wort ein: „' + q.prompt + '“ (Hinweis: ' + q.hint + ')';
    if (q.type === 'build') return 'Bilde den englischen Satz aus diesen Wörtern: ' + q.prompt + ' (Hinweis: ' + q.hint + ')';
    if (q.type === 'choice') return 'Was heißt „' + q.prompt + '“ auf ' + (q.dir === 'de-en' ? 'Englisch' : 'Deutsch') + '?';
    return 'Stimmt das? „' + q.prompt + '“ = „' + q.shown + '“';
  }

  /** Druckbare Klausur mit Lösungsteil (eigenständiges HTML). */
  function renderExamHtml(questions, opts) {
    const o = opts || {};
    const title = escHtml(o.title || 'Vokabelklausur');
    const items = questions.map((q, i) => {
      let body;
      if (q.type === 'write') body = '<div class="blank">______________________________</div>';
      else if (q.type === 'choice') body = '<ul class="opts">' + q.options.map((opt, j) =>
        '<li>☐ ' + (j + 1) + ') ' + escHtml(opt) + '</li>').join('') + '</ul>';
      else body = '<div>☐ stimmt &nbsp;&nbsp; ☐ stimmt nicht</div>';
      return '<li class="q"><div>' + escHtml(examQuestionText(q)) + '</div>' + body + '</li>';
    }).join('');
    const sol = questions.map((q, i) => {
      let text;
      if (q.type === 'tf') text = (q.truth ? 'stimmt' : 'stimmt nicht, richtig wäre: ' + q.solution);
      else if (q.type === 'choice') text = q.options[q.correctIndex] + ' (Antwort ' + (q.correctIndex + 1) + ')';
      else text = q.solution;
      return '<li>' + escHtml(text) + '</li>';
    }).join('');
    return '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      '<title>' + title + '</title><style>' +
      'body{font-family:system-ui,sans-serif;color:#111;max-width:720px;margin:24px auto;padding:0 16px}' +
      'ol{padding-left:22px}li.q{margin-bottom:16px;break-inside:avoid}' +
      '.blank{margin:8px 0;color:#999}ul.opts{list-style:none;padding:0;margin:6px 0}' +
      'h2{margin-top:32px;break-before:page}@media print{h2{break-before:page}}' +
      '</style></head><body><h1>' + title + '</h1>' +
      '<p>Name: ____________________ &nbsp; Datum: ____________</p>' +
      '<ol>' + items + '</ol>' +
      '<h2>Lösungen</h2><ol>' + sol + '</ol></body></html>';
  }

  return {
    SCORE_MIN, SCORE_MAX, ROUND_LENGTH, LIVES,
    normalize, makeCard, applyAnswer, weight, pickCard, pickDirection,
    questionFor, checkSpelling, pickOptions, parseLines, parseInfo, formatInfo, applyEnrich, formatLines, evaluate, shuffle,
    summarize, selectForExport, filterCards, lessonsOf, NONE, YEAR_MIN, YEAR_MAX,
    mergeBundle, seededRng, isEasyCard, sentenceQuestions, recordAnswer, openMistakes, solvedMistakes, needText, solvedText, dayKey, weekKey, fmtDay, report, escHtml, reportTableHtml, renderReportHtml,
    QTYPES, buildExam, gradeExam, examQuestionText, renderExamHtml
  };
});
