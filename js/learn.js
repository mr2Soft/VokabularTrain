/*
 * Lernlogik: Lernstufen, verteilte Wiederholung, Tagesrunde und Aufgaben (ohne DOM, testbar mit Node).
 * Im Browser nach core.js laden.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'));
  else root.VocabLearn = factory(root.VocabCore);
})(typeof self !== 'undefined' ? self : this, function (core) {
  'use strict';

  const INTERVALS = [0, 1, 3, 7, 16, 35];               // Tage bis zur Wiederholung je Stufe
  const SESSION_SIZES = { short: 8, normal: 12, long: 18 };
  const NEW_PER_DAY = 4;
  const MAX_BOX = 5;
  const MASTERED_BOX = 4;
  const MANY_DUE = 20;      // ab hier weniger neue Wörter
  const TOO_MANY_DUE = 35;  // ab hier erst aufholen, keine neuen

  // ---------- Tage und Stufen ----------

  /** Lokale Kalendertage addieren. Mittags gerechnet, damit die Sommerzeit nichts verschiebt. */
  function addDays(key, n) {
    const [y, m, d] = key.split('-').map(Number);
    return core.dayKey(new Date(y, m - 1, d + n, 12).getTime());
  }

  const timeOf = now => (now == null ? Date.now() : now);

  /** Stufe einer Karte; fehlt sie (alter Lernstand), wird sie abgeleitet, ohne die Karte zu ändern. */
  function boxOf(card) {
    if (typeof card.box === 'number' && Number.isFinite(card.box)) {
      return Math.max(0, Math.min(MAX_BOX, Math.round(card.box)));
    }
    const score = card.score || 0;
    if (!card.right && !card.wrong && !score) return 0;
    if (score <= 0) return 1;
    return score === 1 ? 2 : 3;
  }

  function isMastered(card) { return boxOf(card) >= MASTERED_BOX; }

  /** Ergänzt box und due bei alten Karten. Mehrfaches Aufrufen ändert nichts mehr. */
  function migrate(cards, now) {
    const today = core.dayKey(timeOf(now));
    const spread = { 2: 3, 3: 7 };   // Stufe -> auf so viele Tage verteilen
    const index = { 2: 0, 3: 0 };
    for (const c of cards) {
      const box = boxOf(c);
      const derived = c.box !== box;
      c.box = box;
      if (box === 0) {
        if (c.due === undefined || derived) c.due = null;
      } else if (!c.due) {
        c.due = derived && spread[box] ? addDays(today, index[box]++ % spread[box]) : today;
      }
    }
    return cards;
  }

  /** Bewertet eine Antwort im Training: 'right', 'assisted' oder 'wrong'. */
  function grade(card, result, now) {
    const t = timeOf(now);
    const today = core.dayKey(t);
    migrate([card], t);
    const box = card.box;
    card.graded = today;   // zuletzt abgefragt: der Lernplan fragt nicht zweimal am selben Tag
    if (box === 0 && !card.started) card.started = today;
    // Schon an einem anderen Tag gewusst (hit) und heute daneben: am letzten Lerntag kommt es gleich nochmal.
    if (result === 'wrong' && (box >= 2 || card.slip || (card.hit && card.hit !== today))) card.slip = today;
    if (result === 'right') card.hit = today;
    if (result === 'right') {
      card.box = Math.min(MAX_BOX, box + 1);
      card.due = addDays(today, INTERVALS[card.box]);
      if (card.box >= 2) delete card.slip;
    } else {
      card.box = result === 'assisted' ? Math.max(1, box) : Math.max(1, box - 2);
      card.due = addDays(today, 1);
    }
    // 'new': ein nie gelerntes Wort noch nicht zu kennen ist kein Fehler.
    if (result !== 'new') core.applyAnswer(card, result !== 'wrong');
    return card;
  }

  /** Freies Spiel: Stufe bleibt, ein Fehler macht ein begonnenes Wort heute fällig. */
  function freePlayAnswer(card, correct, now) {
    const t = timeOf(now);
    migrate([card], t);
    core.applyAnswer(card, !!correct);
    if (!correct && card.box > 0) card.due = core.dayKey(t);
    return card;
  }

  // ---------- Schreibweisen ----------

  const apostrophes = s => String(s == null ? '' : s).replace(/[’‘´`ʼ]/g, "'");

  /** Vergleichsform: klein, einfache Leerzeichen, ohne Satzzeichen oder "-" am Ende. */
  function clean(s) {
    return core.normalize(apostrophes(s)).toLowerCase().replace(/[\s.!?…,;:\-]+$/, '');
  }

  /** Trennt Alternativen (" oder ", "/", ", ") außerhalb von Klammern. */
  function alternatives(en) {
    const s = core.normalize(en);
    // Ein Komma in einem ganzen Satz ("Yes, please.") trennt keine Varianten.
    const sep = /[^.][.!?]$/.test(s) ? /(?: oder |\/)(?![^()]*\))/ : /(?: oder |\/|, )(?![^()]*\))/;
    return s.split(sep).map(p => p.trim()).filter(Boolean);
  }

  function expandBrackets(s) {
    const m = s.match(/\(([^()]*)\)/);
    if (!m) return [s];
    const before = s.slice(0, m.index);
    const after = s.slice(m.index + m[0].length);
    const out = expandBrackets(before + after);
    // Apostroph davor: Klammerinhalt ist die Langform ("isn't (is not)").
    const other = /'\S*\s*$/.test(before) ? m[1] + after : before + m[1] + after;
    return out.concat(expandBrackets(other));
  }

  /** Alle erlaubten Schreibweisen eines englischen Eintrags (kleingeschrieben). */
  function variants(en) {
    const text = apostrophes(en);
    const out = new Set();
    const add = s => {
      const v = clean(s);
      if (!v) return;
      out.add(v);
      if (v.startsWith('to ')) out.add(v.slice(3));
    };
    for (const alt of alternatives(text)) expandBrackets(alt).forEach(add);
    add(text);
    return [...out];
  }

  /** Gut lesbare Hauptform für Kacheln, Vorlesen und Anzeige. */
  function typeTarget(card) {
    const en = core.normalize(card.en);
    const first = alternatives(en)[0] || en;
    const main = core.normalize(first.replace(/\([^()]*\)/g, ' ')).replace(/(\s*(\.\.\.|…)|-)$/, '');
    return main || en;
  }

  /** Damerau-Levenshtein-Abstand (Buchstabendreher zählt 1). */
  function distance(a, b) {
    const d = [];
    for (let i = 0; i <= a.length; i++) d.push([i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
      }
    }
    return d[a.length][b.length];
  }

  const deKey = c => core.normalize(c.de).toLowerCase();

  /** Prüft eine getippte Antwort: 'right', 'other', 'close' oder 'wrong'. */
  function checkTyped(input, card, allCards) {
    const typed = clean(input);
    if (!typed) return { status: 'wrong' };
    const own = variants(card.en);
    if (own.includes(typed)) return { status: 'right' };
    const other = (allCards || []).some(c =>
      c.id !== card.id && deKey(c) === deKey(card) && variants(c.en).includes(typed));
    if (other) return { status: 'other' };
    const close = own.some(v => {
      const letters = v.replace(/[^\p{L}]/gu, '').length;
      const allowed = letters >= 8 ? 2 : letters >= 4 ? 1 : 0;
      return allowed > 0 && distance(typed, v) <= allowed;
    });
    return { status: close ? 'close' : 'wrong' };
  }

  function sameSentence(a, b) {
    const norm = s => core.normalize(apostrophes(s)).toLowerCase().replace(/[\s.!?…]+$/, '');
    return norm(a) === norm(b);
  }

  // ---------- Aufgaben ----------

  /** Karten, die als falsche Antwort taugen: weder gleiches Deutsch noch eine gleiche englische Schreibweise. */
  function distractorPool(card, allCards) {
    const own = new Set(variants(card.en));
    const de = deKey(card);
    return allCards.filter(c => c.id !== card.id && deKey(c) !== de && !variants(c.en).some(v => own.has(v)));
  }

  function choiceTask(card, allCards, dir, rng) {
    const opt = core.pickOptions([card].concat(distractorPool(card, allCards)), card, dir, rng);
    if (!opt) return null;
    const q = core.questionFor(card, dir);
    return {
      type: 'choice', card, dir, prompt: q.prompt, answer: q.answer,
      options: opt.options, correctIndex: opt.correctIndex
    };
  }

  function listenTask(card, allCards, rng) {
    const t = choiceTask(card, allCards, 'en-de', rng);
    return t && Object.assign(t, { type: 'listen', prompt: typeTarget(card) });
  }

  /** Mischt so, dass möglichst nicht die Ausgangsreihenfolge herauskommt. */
  function scramble(parts, rng) {
    const joined = parts.join('\u0001');
    let out = core.shuffle(parts, rng);
    if (out.join('\u0001') === joined) {
      const i = out.findIndex(p => p !== out[0]);
      if (i > 0) out = out.slice(i).concat(out.slice(0, i));
    }
    return out;
  }

  function lettersTask(card, rng) {
    const word = typeTarget(card);
    const letters = word.replace(/[^\p{L}]/gu, '').length;
    if (/\s/.test(word) || letters < 3 || letters > 10) return null;
    return { type: 'letters', card, dir: 'de-en', prompt: card.de, answer: word, tiles: scramble([...word], rng) };
  }

  function wholeWordRe(word) {
    const esc = apostrophes(word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp("(?<![\\p{L}\\p{N}]|[\\p{L}\\p{N}]['-])" + esc + "(?![\\p{L}\\p{N}]|['-][\\p{L}\\p{N}])", 'giu');
  }

  const upperFirst = s => s.charAt(0).toUpperCase() + s.slice(1);
  const startsUpper = s => s.charAt(0) !== s.charAt(0).toLowerCase();

  function gapTask(card, allCards, rng) {
    const sentence = card.sentence;
    if (!sentence) return null;
    const plain = apostrophes(sentence);   // gleiche Länge, Positionen passen zum Original
    const main = typeTarget(card);
    const forms = [clean(main)].concat(variants(card.en).sort((a, b) => b.length - a.length));
    let hits = [];
    for (const form of forms) {
      if (!form) continue;
      hits = [...plain.matchAll(wholeWordRe(form))];
      if (hits.length) break;
    }
    if (!hits.length) return null;
    const answer = sentence.slice(hits[0].index, hits[0].index + hits[0][0].length);
    let text = '';
    let end = 0;
    for (const h of hits) {
      text += sentence.slice(end, h.index) + '___';
      end = h.index + h[0].length;
    }
    text += sentence.slice(end);

    const capitalize = startsUpper(answer) && !startsUpper(main);
    const wordCount = s => s.split(' ').length;
    const candidates = core.shuffle(distractorPool(card, allCards), rng)
      .map(c => typeTarget(c).replace(/[.!?]+$/, ''))
      .sort((a, b) => Math.abs(wordCount(a) - wordCount(answer)) - Math.abs(wordCount(b) - wordCount(answer)));
    const seen = new Set([clean(answer)]);
    const others = [];
    for (const c of candidates) {
      if (!c || seen.has(clean(c))) continue;
      seen.add(clean(c));
      others.push(capitalize ? upperFirst(c) : c);
      if (others.length === 2) break;
    }
    if (others.length < 2) return null;
    const options = core.shuffle([answer].concat(others), rng);
    const hint = card.translation || card.de;
    return {
      type: 'gap', card, dir: 'de-en', prompt: hint, answer, text, hint,
      options, correctIndex: options.indexOf(answer)
    };
  }

  function buildTask(card, rng) {
    if (!card.sentence || !card.translation) return null;
    const words = core.normalize(card.sentence).split(' ');
    if (words.length < 3 || words.length > 8) return null;
    return {
      type: 'build', card, dir: 'de-en', prompt: card.translation,
      answer: core.normalize(card.sentence), tiles: scramble(words, rng)
    };
  }

  function typeable(card) {
    const t = typeTarget(card);
    return t.split(' ').length <= 2 && t.length <= 16;
  }

  function plainTask(type, card) {
    return { type, card, dir: 'de-en', prompt: card.de, answer: type === 'type' ? typeTarget(card) : card.en };
  }

  /** Auswahlaufgabe; ohne 3 Antworten Schreiben, notfalls Selbsteinschätzung. */
  function fallbackTask(card, allCards, dir, rng) {
    return choiceTask(card, allCards, dir, rng) || plainTask(typeable(card) ? 'type' : 'self', card);
  }

  /** Aufgabe passend zur Lernstufe der Karte. opts: { rng, canSpeak, easier } */
  function taskFor(card, allCards, opts) {
    const o = opts || {};
    const rng = o.rng || Math.random;
    const all = allCards || [];
    const box = boxOf(card);
    if (o.easier) {
      return (box >= 2 && lettersTask(card, rng)) || fallbackTask(card, all, 'en-de', rng);
    }
    let makers = [];
    if (box === 1) {
      makers = [() => choiceTask(card, all, 'de-en', rng)];
      if (o.canSpeak) makers.push(() => listenTask(card, all, rng));
    } else if (box === 2) {
      makers = [() => lettersTask(card, rng), () => gapTask(card, all, rng)];
    } else if (box >= 3) {
      makers = [
        () => (typeable(card) ? plainTask('type', card) : null),
        () => gapTask(card, all, rng),
        () => buildTask(card, rng)
      ];
    }
    for (const make of core.shuffle(makers, rng)) {
      const task = make();
      if (task) return task;
    }
    return fallbackTask(card, all, box === 0 ? 'en-de' : 'de-en', rng);
  }

  /** Schnell-Check für ein neues Wort (Deutsch -> Englisch); "probe" erlaubt "Weiß ich nicht". */
  function probeTask(card, allCards, opts) {
    const rng = (opts && opts.rng) || Math.random;
    return Object.assign(fallbackTask(card, allCards || [], 'de-en', rng), { probe: true });
  }

  /** Kontrolle in der Klassenarbeits-Runde: selbst abrufen statt aus drei Antworten raten. */
  function checkTask(card, allCards, opts) {
    const rng = (opts && opts.rng) || Math.random;
    const all = allCards || [];
    const letters = () => lettersTask(card, rng);
    const type = () => (typeable(card) ? plainTask('type', card) : null);
    const gap = () => gapTask(card, all, rng);
    const makers = boxOf(card) <= 1 ? [letters, type, gap]
      : core.shuffle([letters, type, gap], rng).concat(() => buildTask(card, rng));
    for (const make of makers) {
      const task = make();
      if (task) return task;
    }
    return buildTask(card, rng) || fallbackTask(card, all, 'de-en', rng);
  }

  /** Wiederholung nach einem Fehler: gleiche Karte, leichtere Art. */
  function retryTask(task, allCards, opts) {
    const o = opts || {};
    const rng = o.rng || Math.random;
    const card = task.card;
    const hard = task.type === 'type' || task.type === 'gap' || task.type === 'build';
    const next = (hard && lettersTask(card, rng)) || fallbackTask(card, allCards || [], 'en-de', rng);
    next.retry = true;
    if (task.practice) next.practice = true;
    return next;
  }

  // ---------- Tagesrunde ----------

  /**
   * Was steht heute an? Jede neue Karte belegt 2 Plätze (zeigen und abfragen).
   * opts.newPerDay: eigene Zahl neuer Wörter am Tag (Klassenarbeit).
   * opts.alsoDue(card): begonnene Karte auch ohne Fälligkeit mitnehmen; dann schwache zuerst.
   */
  function plan(cards, opts) {
    const o = opts || {};
    const today = core.dayKey(timeOf(o.now));
    const size = SESSION_SIZES[o.size] || (o.size == null ? SESSION_SIZES.normal : Math.max(0, o.size));
    const perDay = Number.isFinite(o.newPerDay) ? Math.max(0, Math.floor(o.newPerDay)) : NEW_PER_DAY;
    const also = typeof o.alsoDue === 'function' ? o.alsoDue : null;
    const isDue = c => boxOf(c) > 0 && (!c.due || c.due <= today);
    const byDue = (a, b) => {
      const x = a.due || '', y = b.due || '';
      return x < y ? -1 : x > y ? 1 : boxOf(a) - boxOf(b);
    };
    const weakest = (a, b) => boxOf(a) - boxOf(b) || (a.score || 0) - (b.score || 0) || (b.wrong || 0) - (a.wrong || 0);
    const dueAll = cards.filter(c => isDue(c) || (also !== null && boxOf(c) > 0 && also(c))).sort(also ? weakest : byDue);
    const behind = cards.filter(isDue).length;   // nur wirklich Fälliges bremst neue Wörter
    const freshAll = cards.filter(c => boxOf(c) === 0);
    const newLeft = Math.max(0, perDay - cards.filter(c => c.started === today).length);
    const cap = behind > TOO_MANY_DUE ? 0 : behind > MANY_DUE ? 1 : newLeft;
    const maxNew = Math.min(freshAll.length, newLeft, cap);

    // Höchstens 1/3 der Plätze für neue Wörter, vor einer Arbeit mit viel Neuem die Hälfte.
    const reserved = Math.min(maxNew, Math.floor(size / (perDay > NEW_PER_DAY ? 4 : 6)));
    const firstDue = Math.min(dueAll.length, size - 2 * reserved);
    const newCount = Math.min(maxNew, Math.floor((size - firstDue) / 2));
    const dueCount = Math.min(dueAll.length, size - 2 * newCount);
    return {
      due: dueAll.slice(0, dueCount),
      fresh: freshAll.slice(0, newCount),
      dueTotal: dueAll.length,
      newLeft
    };
  }

  /** Neue Wörter: erst zeigen, frühestens zwei Aufgaben später abfragen (wenn möglich). */
  function arrange(reviews, pairs) {
    const out = [];
    const waiting = [];
    let r = 0, p = 0;
    const showNext = () => {
      const pair = pairs[p++];
      out.push(pair.intro);
      waiting.push({ task: pair.quiz, ready: out.length + 1 });
    };
    while (r < reviews.length || p < pairs.length || waiting.length) {
      const noFiller = r >= reviews.length;
      if (p < pairs.length && noFiller) showNext();   // erst alle zeigen, sonst klebt die letzte Abfrage am Zeigen
      else if (waiting.length && waiting[0].ready <= out.length) out.push(waiting.shift().task);
      else if (p < pairs.length && waiting.length < 2) showNext();
      else if (r < reviews.length) out.push(reviews[r++]);
      else out.push(waiting.shift().task);
    }
    return out;
  }

  /** Aufgabenliste einer Runde. opts: { now, size, rng, canSpeak, extra, allCards, newPerDay, alsoDue } */
  function buildSession(cards, opts) {
    const o = opts || {};
    const rng = o.rng || Math.random;
    const all = o.allCards || cards;
    const topts = { rng, canSpeak: o.canSpeak };
    if (o.extra) {
      const size = SESSION_SIZES[o.size] || (o.size == null ? SESSION_SIZES.normal : Math.max(0, o.size));
      const started = cards.filter(c => boxOf(c) > 0).sort((a, b) =>
        boxOf(a) - boxOf(b) || (a.score || 0) - (b.score || 0) || (b.wrong || 0) - (a.wrong || 0));
      const chosen = started.concat(cards.filter(c => boxOf(c) === 0)).slice(0, size);
      return core.shuffle(chosen, rng).map(c => Object.assign(taskFor(c, all, topts), { practice: true }));
    }
    const p = plan(cards, o);
    const reviews = core.shuffle(p.due, rng).map(c => taskFor(c, all, topts));
    const pairs = p.fresh.map(c => ({
      intro: { type: 'intro', card: c, dir: 'en-de', prompt: c.en, answer: c.de },
      quiz: taskFor(c, all, topts)
    }));
    return arrange(reviews, pairs);
  }

  // ---------- Übersichten ----------

  function lessonProgress(cards) {
    const lessons = core.lessonsOf(cards);
    if (cards.some(c => !c.lesson)) lessons.push('');
    return lessons.map(lesson => {
      const group = cards.filter(c => (c.lesson || '') === lesson);
      const sum = group.reduce((s, c) => s + Math.min(boxOf(c), MASTERED_BOX) / MASTERED_BOX, 0);
      return {
        lesson,
        total: group.length,
        started: group.filter(c => boxOf(c) > 0).length,
        mastered: group.filter(isMastered).length,
        percent: Math.round(100 * sum / group.length)
      };
    });
  }

  function boxCounts(cards) {
    const counts = [0, 0, 0, 0, 0, 0];
    for (const c of cards) counts[boxOf(c)]++;
    return counts;
  }

  /** Noch offene Fehlerwörter (core.openMistakes), die dringendsten zuerst. */
  function troubleCards(cards, history) {
    const byId = new Map(cards.map(c => [c.id, c]));
    return core.openMistakes(history, { cards }).map(m => byId.get(m.id));
  }

  return {
    INTERVALS, SESSION_SIZES, NEW_PER_DAY,
    addDays, isMastered, migrate, grade, freePlayAnswer, plan, buildSession, taskFor, probeTask, checkTask, retryTask,
    variants, typeTarget, checkTyped, sameSentence, lessonProgress, boxCounts, troubleCards
  };
});
