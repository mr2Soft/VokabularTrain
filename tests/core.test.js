const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/core.js');

test('richtige Antwort macht Karte seltener, falsche häufiger', () => {
  const c = C.makeCard('Hund', 'dog', 'x');
  C.applyAnswer(c, true);
  assert.equal(c.score, 1);
  C.applyAnswer(c, false);
  assert.equal(c.score, -1);
  assert.equal(c.right, 1); assert.equal(c.wrong, 1);
  assert.ok(C.weight({ score: -2 }) > C.weight({ score: 3 }));
});

test('Score bleibt in den Grenzen', () => {
  const c = C.makeCard('a', 'b', 'x');
  for (let i = 0; i < 20; i++) C.applyAnswer(c, true);
  assert.equal(c.score, C.SCORE_MAX);
  for (let i = 0; i < 20; i++) C.applyAnswer(c, false);
  assert.equal(c.score, C.SCORE_MIN);
});

test('Auswahl bevorzugt schwierige Karten', () => {
  const easy = C.makeCard('leicht', 'easy', 'e'); easy.score = 5;
  const hard = C.makeCard('schwer', 'hard', 'h'); hard.score = -5;
  const cards = [easy, hard];
  let hardCount = 0;
  for (let i = 0; i < 1000; i++) {
    const picked = C.pickCard(cards, () => (i * 0.6180339) % 1);
    if (picked.id === 'h') hardCount++;
  }
  assert.ok(hardCount > 900, 'schwere Karte sollte klar öfter kommen: ' + hardCount);
});

test('pickCard vermeidet die letzte Karte, wenn möglich', () => {
  const cards = [C.makeCard('a', 'a', '1'), C.makeCard('b', 'b', '2')];
  for (let i = 0; i < 20; i++) {
    assert.equal(C.pickCard(cards, Math.random, '1').id, '2');
  }
  assert.equal(C.pickCard([], Math.random), null);
});

test('Richtung', () => {
  assert.equal(C.pickDirection('de-en'), 'de-en');
  assert.equal(C.pickDirection('en-de'), 'en-de');
  assert.equal(C.pickDirection('mix', () => 0.1), 'de-en');
  assert.equal(C.pickDirection('mix', () => 0.9), 'en-de');
  const c = C.makeCard('Hund', 'dog', 'x');
  assert.equal(C.questionFor(c, 'de-en').answer, 'dog');
  assert.equal(C.questionFor(c, 'en-de').prompt, 'dog');
  assert.equal(C.questionFor(c, 'en-de').answer, 'Hund');
});

test('Schreibprüfung: exakt, nur Groß/Klein und Leerzeichen egal', () => {
  assert.equal(C.checkSpelling('dog', 'dog'), true);
  assert.equal(C.checkSpelling('  Dog ', 'dog'), true);
  assert.equal(C.checkSpelling('dgo', 'dog'), false);
  assert.equal(C.checkSpelling('do g', 'dog'), false);
  assert.equal(C.checkSpelling('', 'dog'), false);
});

test('Auswahl: drei verschiedene Antworten, eine richtig', () => {
  const cards = ['dog', 'cat', 'house', 'tree'].map((en, i) => C.makeCard('de' + i, en, 'id' + i));
  const r = C.pickOptions(cards, cards[0], 'de-en', Math.random);
  assert.equal(r.options.length, 3);
  assert.equal(new Set(r.options).size, 3);
  assert.equal(r.options[r.correctIndex], 'dog');
});

test('Auswahl: null bei zu wenigen Karten', () => {
  const cards = [C.makeCard('a', 'b', '1'), C.makeCard('c', 'd', '2')];
  assert.equal(C.pickOptions(cards, cards[0], 'de-en'), null);
});

test('Import: gültige Zeilen, Kommentare, leere Zeilen, Fehler', () => {
  const text = '\uFEFFHund;dog\r\n\n# Kommentar\nKatze ; cat\n- Haus;house\nBaum\n;tree\nApfel;\nHund;dog\nMaus\tmouse';
  const r = C.parseLines(text, []);
  assert.deepEqual(r.added.map(c => [c.de, c.en]), [['Hund', 'dog'], ['Katze', 'cat'], ['Haus', 'house'], ['Maus', 'mouse']]);
  assert.equal(r.duplicates, 1);
  assert.equal(r.errors.length, 3);
  assert.equal(r.errors[0].line, 6);
});

test('Import: Duplikate gegen bestehende Karten (Groß/Klein egal)', () => {
  const existing = [C.makeCard('Hund', 'dog', 'x')];
  const r = C.parseLines('hund;DOG\nKatze;cat', existing);
  assert.equal(r.added.length, 1);
  assert.equal(r.duplicates, 1);
});

test('Import: leerer Text', () => {
  const r = C.parseLines('', []);
  assert.equal(r.added.length, 0);
  assert.equal(r.errors.length, 0);
});

test('Export und Re-Import ergeben dieselben Paare', () => {
  const cards = [C.makeCard('Hund', 'dog', '1'), C.makeCard('Ich bin müde', 'I am tired', '2')];
  const txt = C.formatLines(cards);
  assert.equal(txt, 'Hund;dog\nIch bin müde;I am tired');
  const back = C.parseLines(txt, []);
  assert.deepEqual(back.added.map(c => [c.de, c.en]), cards.map(c => [c.de, c.en]));
});

test('Auswertung: kann / übt / kann nicht', () => {
  const a = C.makeCard('a', 'A', '1'); a.score = 3;
  const b = C.makeCard('b', 'B', '2'); b.score = -2;
  const c = C.makeCard('c', 'C', '3'); c.score = 0;
  const e = C.evaluate([a, b, c]);
  assert.deepEqual(e.known.map(x => x.id), ['1']);
  assert.deepEqual(e.unknown.map(x => x.id), ['2']);
  assert.deepEqual(e.practising.map(x => x.id), ['3']);
});

test('Import: Info-Spalte optional, Semikolons im Info-Feld bleiben erhalten', () => {
  const r = C.parseLines('Hund;dog;Haustier\nKatze;cat\nHaus;house;Das ist; ein Haus', []);
  assert.deepEqual(r.added.map(c => [c.de, c.en, c.info]), [
    ['Hund', 'dog', 'Haustier'], ['Katze', 'cat', ''], ['Haus', 'house', 'Das ist; ein Haus']
  ]);
});

test('Import: Unit-Zeile setzt Lektion für die folgenden Zeilen', () => {
  const text = 'Unit 3: Food\nApple;Apfel\nBread;Brot\nUnit 4\nHouse;Haus';
  const r = C.parseLines(text, []);
  assert.deepEqual(r.added.map(c => [c.en, c.lesson]), [['Apfel', '3: Food'], ['Brot', '3: Food'], ['Haus', '4']]);
});

test('Import: Lektion aus Lektion-Zeile (deutsches Wort)', () => {
  const r = C.parseLines('Lektion 2\nHund;dog', []);
  assert.equal(r.added[0].lesson, '2');
});

test('Import: Schuljahr-Zeile und Standard-Schuljahr aus Optionen', () => {
  const r = C.parseLines('Hund;dog\nSchuljahr 5\nKatze;cat', [], { year: 7 });
  assert.deepEqual(r.added.map(c => c.year), [7, 5]);
  const bad = C.parseLines('Schuljahr 14\nHund;dog', []);
  assert.equal(bad.errors.length, 1);
  assert.equal(bad.added[0].year, null);
});

test('Import: Lektion aus Optionen, Unit-Zeile überschreibt sie', () => {
  const r = C.parseLines('Hund;dog\nUnit 9\nKatze;cat', [], { lesson: 'Start' });
  assert.deepEqual(r.added.map(c => c.lesson), ['Start', '9']);
});

test('Zusammenfassung für die Vorschau', () => {
  const r = C.parseLines('Schuljahr 5\nUnit 1\nHund;dog\nKatze;cat\nUnit 2\nHaus;house\nApfel;apple', []);
  const s = C.summarize(r.added);
  assert.equal(s.count, 4);
  assert.equal(s.years['Schuljahr 5'], 4);
  assert.equal(s.lessons['1'], 2);
  assert.equal(s.lessons['2'], 2);
  assert.equal(s.noLesson, 0);
});

test('Export nach Schuljahr und Lektion, Re-Import behält Gruppierung', () => {
  const cards = [
    C.makeCard('Hund', 'dog', '1', { year: 5, lesson: '1', info: 'Haustier' }),
    C.makeCard('Katze', 'cat', '2', { year: 5, lesson: '2' }),
    C.makeCard('Haus', 'house', '3', { year: 6, lesson: '1' })
  ];
  const all = C.formatLines(cards);
  assert.equal(all, 'Schuljahr 5\nUnit 1\nHund;dog;Haustier\nUnit 2\nKatze;cat\nSchuljahr 6\nUnit 1\nHaus;house');
  const back = C.parseLines(all, []);
  assert.deepEqual(back.added.map(c => [c.de, c.year, c.lesson, c.info]), [
    ['Hund', 5, '1', 'Haustier'], ['Katze', 5, '2', ''], ['Haus', 6, '1', '']
  ]);
  assert.equal(C.selectForExport(cards, { type: 'year', value: 5 }).length, 2);
  assert.deepEqual(C.selectForExport(cards, { type: 'lesson', value: '1' }).map(c => c.de), ['Hund', 'Haus']);
  assert.equal(C.selectForExport(cards, { type: 'all' }).length, 3);
});

test('Export setzt Schuljahr und Lektion zurück, wenn Karten sie nicht haben', () => {
  const cards = [
    C.makeCard('Hund', 'dog', '1', { year: 5, lesson: '1' }),
    C.makeCard('Apfel', 'apple', '2')
  ];
  const txt = C.formatLines(cards);
  assert.equal(txt, 'Schuljahr 5\nUnit 1\nHund;dog\nSchuljahr keine\nUnit ohne\nApfel;apple');
  const back = C.parseLines(txt, []);
  assert.deepEqual(back.added.map(c => [c.year, c.lesson]), [[5, '1'], [null, '']]);
});

test('Filter nach Schuljahr und Lektion, inklusive "ohne"', () => {
  const cards = [
    C.makeCard('a', 'A', '1', { year: 5, lesson: '1' }),
    C.makeCard('b', 'B', '2', { year: 6, lesson: '1' }),
    C.makeCard('c', 'C', '3', { year: 5, lesson: '2' }),
    C.makeCard('d', 'D', '4')
  ];
  const f = (years, lessons) => C.filterCards(cards, { years, lessons }).map(c => c.de).sort();
  assert.deepEqual(f(['5'], [C.NONE, '1', '2']), ['a', 'c']);
  assert.deepEqual(f(['5', '6'], ['1']), ['a', 'b']);
  assert.deepEqual(f([C.NONE], [C.NONE]), ['d']);
  assert.deepEqual(f([], ['1']), []);
  assert.deepEqual(C.lessonsOf(cards), ['1', '2']);
});

test('Übungsmodus bevorzugt Fehler stärker als das Spiel', () => {
  const hard = { score: -2 }, easy = { score: 2 };
  const game = C.weight(hard, false) / C.weight(easy, false);
  const practice = C.weight(hard, true) / C.weight(easy, true);
  assert.ok(practice > game * 2, 'Übung: ' + practice + ' vs Spiel: ' + game);
});

// ---------- Verlauf und Auswertung ----------
const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h).getTime();

test('Verlauf: Antworten werden mit Zeit festgehalten und gekappt', () => {
  const c = C.makeCard('Hund', 'dog', 'x');
  let h = C.recordAnswer(undefined, c, true, at(2027, 1, 4));
  h = C.recordAnswer(h, c, false, at(2027, 1, 4));
  assert.equal(h.length, 2);
  assert.equal(h[1].ok, false);
  assert.equal(h[0].de, 'Hund');
});

test('Wochen beginnen am Montag, Tage lokal', () => {
  // 2027-01-01 ist ein Freitag, Montag davor ist 2026-12-28
  assert.equal(C.weekKey(at(2027, 1, 1)), '2026-12-28');
  assert.equal(C.weekKey(at(2027, 1, 4)), '2027-01-04');
  assert.equal(C.dayKey(at(2027, 1, 1)), '2027-01-01');
});

test('Auswertung: Tage, Wochen, Quote und Top-Fehlerwörter', () => {
  const a = { id: 'a', de: 'Hund', en: 'dog' };
  const b = { id: 'b', de: 'Katze', en: 'cat' };
  let h = [];
  h = C.recordAnswer(h, a, false, at(2027, 1, 4));
  h = C.recordAnswer(h, a, false, at(2027, 1, 5));
  h = C.recordAnswer(h, a, true, at(2027, 1, 5));
  h = C.recordAnswer(h, b, true, at(2027, 1, 5));
  const rep = C.report(h);
  assert.equal(rep.total, 4);
  assert.equal(rep.percent, 50);
  assert.equal(rep.days.length, 2);
  assert.equal(rep.days[1].total, 3);
  assert.equal(rep.weeks.length, 1);
  assert.equal(rep.topMistakes[0].id, 'a');
  assert.equal(rep.topMistakes[0].wrong, 2);
  assert.equal(rep.topMistakes.length, 1);
});

test('Parent-Bericht escaped Vokabeln', () => {
  const h = C.recordAnswer([], C.makeCard('<b>x</b>', 'y', 'z'), false, at(2027, 1, 4));
  const html = C.renderReportHtml(C.report(h), { title: 'T' });
  assert.ok(!html.includes('<b>x</b>'));
  assert.ok(html.includes('&lt;b&gt;x&lt;/b&gt;'));
});

// ---------- Probe-Klausur ----------
test('Klausur: nur Vokabelfragen, Anzahl und Bewertung', () => {
  const cards = [['Hund', 'dog'], ['Katze', 'cat'], ['Maus', 'mouse'], ['Pferd', 'horse']]
    .map(([d, e], i) => C.makeCard(d, e, 'k' + i));
  const qs = C.buildExam(cards, { count: 12, rng: () => 0.3 });
  assert.equal(qs.length, 12);
  for (const q of qs) assert.ok(['write', 'choice', 'tf'].includes(q.type));
  // Richtige Antworten bewerten
  const responses = qs.map(q => {
    if (q.type === 'write') return q.solution;
    if (q.type === 'choice') return q.correctIndex;
    return q.truth;
  });
  assert.deepEqual(C.gradeExam(qs, responses), qs.map(() => true));
  assert.deepEqual(C.gradeExam(qs, qs.map(() => null)), qs.map(() => false));
});

test('Klausur: nur Schreibfragen, wenn gewünscht; zu wenige Karten ohne Fehler', () => {
  const one = [C.makeCard('Hund', 'dog', 'k1')];
  const qs = C.buildExam(one, { count: 3, types: ['choice'], rng: () => 0.9 });
  assert.equal(qs.length, 3);
  assert.ok(qs.every(q => q.type === 'write'));
  assert.deepEqual(C.buildExam([], { count: 3 }), []);
});

test('Klausur-HTML enthält Lösungsteil und escaped', () => {
  const cards = [C.makeCard('<i>', 'x', 'k1'), C.makeCard('Hund', 'dog', 'k2'), C.makeCard('Katze', 'cat', 'k3')];
  const html = C.renderExamHtml(C.buildExam(cards, { count: 4, rng: () => 0.2 }), { title: 'Test' });
  assert.ok(html.includes('Lösungen'));
  assert.ok(!html.includes('<i>'));
});

// ---------- Vorgegebene Listen übernehmen ----------
test('Liste übernehmen: vorhandene Vokabel behält id, Score, Verlauf; nur fehlende Lektion wird ergänzt', () => {
  const old = C.makeCard('Hund', 'dog', 'old-id');
  old.score = 3; old.right = 5; old.wrong = 1;
  const seed = C.makeCard('ich', 'I', 'seed');           // Startvokabel ohne Lektion
  const r = C.mergeBundle([old, seed], 'Schuljahr 5\nUnit 2: Vocabulary\nHund;dog\nich;I\nneu;new');
  assert.equal(r.added.length, 1);
  assert.equal(r.added[0].de, 'neu');
  assert.equal(old.id, 'old-id');
  assert.equal(old.score, 3);
  assert.equal(old.right, 5);
  assert.equal(old.lesson, '2: Vocabulary');   // Hund hatte keine Lektion -> ergänzt
});

test('Liste übernehmen: Bestand mit Lektion bleibt unverändert', () => {
  const card = C.makeCard('Hund', 'dog', 'x');
  card.lesson = '1: Tiere';
  const r = C.mergeBundle([card], 'Unit 2: Vocabulary\nHund;dog');
  assert.equal(card.lesson, '1: Tiere');
  assert.equal(r.updated, 0);
  assert.equal(r.added.length, 0);
});

test('Liste übernehmen: Bundle-Listen sind fehlerfrei und ohne Doppelte', () => {
  const B = require('../js/bundles.js');
  const all = B.list.map(b => b.text).join('\n');
  const r = C.mergeBundle([], all);
  assert.deepEqual(r.errors, []);
  const keys = new Set(r.added.map(c => (c.de + '|' + c.en).toLowerCase()));
  assert.equal(keys.size, r.added.length);
});

// ---------- Lücken füllen und Sätze bilden ----------
test('Lücken und Satzbau: Fragen, Bewertung, Wortgruppen', () => {
  const S = require('../js/sentences.js');
  const gap = S.exams.find(e => e.kind === 'gap');
  const qs = C.sentenceQuestions(gap.items, 'gap', { count: 10, rng: () => 0.4 });
  assert.equal(qs.length, 10);
  assert.ok(qs.every(q => q.type === 'gap' && q.prompt.includes('___') && q.hint));
  assert.deepEqual(C.gradeExam(qs, qs.map(q => q.solution)), qs.map(() => true));
  assert.deepEqual(C.gradeExam(qs, qs.map(() => 'xyz')), qs.map(() => false));

  const build = S.exams.find(e => e.kind === 'build');
  const bq = C.sentenceQuestions(build.items, 'build', { count: 10, rng: () => 0.7 });
  assert.ok(bq.every(q => q.type === 'build' && q.prompt.includes(' / ')));
  assert.deepEqual(C.gradeExam(bq, bq.map(q => q.solution)), bq.map(() => true));
  // Groß/Klein egal, Satzzeichen zählt
  assert.equal(C.checkSpelling('my mum is nice.', 'My mum is nice.'), true);
  assert.equal(C.checkSpelling('My mum is nice', 'My mum is nice.'), false);
});

// ---------- Zusatzangaben (Satz, Übersetzung, Bild, Tipp) ----------
test('parseInfo: Tags, freie Teile, Tipp und zu langes Bild', () => {
  assert.deepEqual(C.parseInfo('satz: My dog is funny. | UEBERSETZUNG: Mein Hund ist lustig. | Bild: 🐶 | Tipp: kurzes o | Haustier'),
    { info: 'kurzes o | Haustier', sentence: 'My dog is funny.', translation: 'Mein Hund ist lustig.', emoji: '🐶' });
  assert.equal(C.parseInfo('a|b  c').info, 'a|b  c');
  assert.equal(C.parseInfo('ein Satz: nein').sentence, '');
  assert.equal(C.parseInfo('Bild: ' + 'x'.repeat(17)).emoji, '');
  assert.equal(C.parseInfo(undefined).info, '');
});

test('Export und Re-Import mit Satz und Bild sind verlustfrei', () => {
  const r = C.parseLines('Hund;dog;d stumm | Satz: My dog; it is big. | Übersetzung: Mein Hund. | Bild: 🐶\nKatze;cat', []);
  assert.equal(r.added[0].sentence, 'My dog; it is big.');
  assert.ok(!('sentence' in r.added[1]) && !('emoji' in r.added[1]));
  const text = C.formatLines(r.added);
  const strip = cs => cs.map(c => Object.assign({}, c, { id: 0 })).sort((a, b) => a.de.localeCompare(b.de));
  assert.deepEqual(strip(C.parseLines(text, []).added), strip(r.added));
  assert.equal(C.formatInfo({ info: '' }), '');
});

test('Import: enrich nur für Neues, applyEnrich ersetzt Satz und Übersetzung gemeinsam', () => {
  const card = C.makeCard('Hund', 'dog', 'x', { sentence: 'Old.', translation: 'Alt.' });
  card.score = 3;
  assert.deepEqual(C.parseLines('Hund;dog;Satz: Old. | Übersetzung: Alt.', [card]).enrich, []);
  const r = C.parseLines('Hund;dog;Satz: New. | Bild: 🐶', [card]);
  assert.equal(r.duplicates, 1);
  assert.deepEqual(r.enrich, [{ id: 'x', sentence: 'New.', emoji: '🐶' }]);

  const keep = Object.assign({}, card);
  assert.equal(C.applyEnrich([keep], r.enrich, true), 1);
  assert.deepEqual([keep.sentence, keep.translation, keep.emoji], ['Old.', 'Alt.', '🐶']);
  assert.equal(C.applyEnrich([card], r.enrich, false), 1);
  assert.equal(card.sentence, 'New.');
  assert.ok(!('translation' in card));
  assert.equal(card.score, 3);
  assert.equal(C.applyEnrich([card], r.enrich, false), 0);
  assert.equal(C.applyEnrich([card], [{ id: 'fehlt', emoji: 'a' }], false), 0);
});

test('Gleiche Frage: keine falsche Antwort von Karten mit derselben Frage', () => {
  const cards = [['sie', 'she'], ['sie', 'they'], ['er', 'he'], ['es', 'it']].map(([d, e], i) => C.makeCard(d, e, 'p' + i));
  for (let seed = 0; seed < 50; seed++) {
    const o = C.pickOptions(cards, cards[0], 'de-en', C.seededRng(seed));
    assert.ok(!o.options.includes('they'));
    for (const q of C.buildExam(cards, { count: 20, types: ['tf'], direction: 'de-en', rng: C.seededRng(seed) })) {
      if (q.prompt === 'sie' && !q.truth) assert.ok(!['she', 'they'].includes(q.shown));
    }
  }
});

// ---------- Fehlerwörter verschwinden wieder ----------
const dog = { id: 'a', de: 'Hund', en: 'dog' };
const hist = (...list) => list.map(([d, ok, h = 12, id = 'a']) => ({ t: new Date(2027, 0, d, h).getTime(), id, de: dog.de, en: dog.en, ok }));
const needOf = (h, o) => (C.openMistakes(h, o)[0] || { need: 0 }).need;

test('Fehler: offen bis an zwei verschiedenen Tagen richtig', () => {
  assert.equal(needOf(hist([4, false])), 2);
  assert.equal(needOf(hist([4, false], [4, true, 13])), 1, 'gleicher Tag nach dem Fehler zählt einmal');
  assert.equal(needOf(hist([4, false], [4, true, 13], [4, true, 14])), 1);
  assert.equal(needOf(hist([4, false], [4, true, 13], [5, true])), 0);
  assert.equal(needOf(hist([4, true], [5, false], [6, true])), 1, 'Richtiges davor zählt nicht');
  assert.equal(C.solvedMistakes(hist([4, false], [5, true], [6, true])), 1);
});

test('Fehler: ein neuer Fehler beginnt von vorn, ungeordneter Verlauf wird sortiert', () => {
  const h = hist([7, true], [4, false], [6, false], [5, true]);
  const [m] = C.openMistakes(h);
  assert.deepEqual([m.need, m.wrong, new Date(m.lastWrong).getDate()], [1, 2, 6]);
  assert.equal(C.solvedMistakes(h), 0);
  assert.equal(needOf(h, { now: new Date(2027, 0, 6, 20).getTime() }), 2);
});

test('Fehler: Reihenfolge, gelöschte Wörter, alte Stände ohne Verlauf', () => {
  const h = hist([4, false, 12, 'a'], [5, false, 12, 'b'], [6, false, 12, 'c'], [7, true, 12, 'c'], [8, false, 12, 'weg']);
  const cards = [dog, { id: 'b', de: 'Katze', en: 'cat' }, { id: 'c', de: 'Maus', en: 'mouse' },
    { id: 'alt', de: 'alt', en: 'old', wrong: 2, box: 1, score: -2 }, { id: 'gut', de: 'gut', en: 'good', wrong: 2, box: 4, score: 3 }];
  const open = C.openMistakes(h, { cards });
  assert.deepEqual(open.map(m => [m.id, m.need]), [['b', 2], ['a', 2], ['c', 1], ['alt', 1]]);
  assert.equal(open[0].de, 'Katze');
  assert.ok(!C.openMistakes(h.concat(hist([9, true, 12, 'alt'])), { cards }).some(m => m.id === 'alt'));
});

test('Elternbericht nennt offene und erledigte Fehlerwörter', () => {
  const h = hist([4, false], [4, false, 12, 'b'], [5, true, 12, 'b'], [6, true, 12, 'b']);
  const html = C.renderReportHtml(C.report(h), {});
  assert.ok(html.includes('Fehlerwörter, die noch offen sind') && html.includes('noch an 2 Tagen richtig'));
  assert.ok(html.includes('1 früheres Fehlerwort sitzt jetzt wieder'));
});
