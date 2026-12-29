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
