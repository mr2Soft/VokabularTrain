'use strict';
const test = require('node:test');
const assert = require('node:assert');
const C = require('../js/core.js');
const B = require('../js/bundles.js');
const S = require('../js/stories.js');

const cards = B.list.flatMap(b => C.parseLines(b.text, []).added);
const index = S.cardIndex(cards);
const linesOf = s => s.scenes.flatMap(sc => sc.lines);
const emojiCount = text => [...new Intl.Segmenter('de', { granularity: 'grapheme' }).segment(text)].length;

test('sechs Geschichten, drei je Stufe, eindeutige Kennungen', () => {
  assert.equal(S.LIST.length, 6);
  assert.equal(new Set(S.LIST.map(s => s.id)).size, 6);
  assert.equal(S.LIST.filter(s => s.level === 1).length, 3);
  assert.equal(S.LIST.filter(s => s.level === 2).length, 3);
});

test('Umfang, Szenen und Satzlängen je Stufe', () => {
  for (const s of S.LIST) {
    assert.ok(s.scenes.length >= 4 && s.scenes.length <= 6, s.id);
    for (const sc of s.scenes) assert.ok(emojiCount(sc.emoji) >= 1 && emojiCount(sc.emoji) <= 3, s.id + ' ' + sc.emoji);
    const lines = linesOf(s);
    const [lo, hi, max] = s.level === 1 ? [8, 10, 6] : [11, 13, 9];
    assert.ok(lines.length >= lo && lines.length <= hi, s.id + ': ' + lines.length);
    for (const l of lines) {
      assert.ok(l.en && l.de, s.id);
      for (const sentence of S.sentences(l.en)) {
        const n = S.tokens(sentence).length;
        assert.ok(n >= 3 && n <= max, s.id + ': ' + sentence);
      }
    }
  }
});

test('jedes Wort der Geschichte lässt sich antippen', () => {
  for (const s of S.LIST) {
    const texts = linesOf(s).map(l => l.en);
    for (const word of texts.flatMap(S.tokens)) {
      assert.ok(S.lookup(word, s, index), s.id + ': ' + word);
    }
  }
});

test('fünf Fragen: gemischt, genau eine Antwort, Beleg ist eine Zeile', () => {
  for (const s of S.LIST) {
    assert.equal(s.questions.length, 5, s.id);
    assert.ok(s.questions.some(q => q.type === 'tf') && s.questions.some(q => q.type === 'choice'), s.id);
    const lines = linesOf(s).map(l => l.en);
    for (const q of s.questions) {
      assert.ok(lines.includes(q.why), s.id + ': ' + q.why);
      if (q.type === 'tf') {
        assert.equal(typeof q.answer, 'boolean');
        assert.equal([true, false].filter(v => S.isCorrect(q, v)).length, 1);
      } else {
        assert.equal(q.type, 'choice');
        assert.equal(q.options.length, 3);
        assert.equal(new Set(q.options).size, 3);
        assert.equal([0, 1, 2].filter(v => S.isCorrect(q, v)).length, 1);
      }
    }
  }
});

test('Reihenfolge: vier verschiedene Sätze, gemischt nie schon richtig', () => {
  for (const s of S.LIST) {
    assert.equal(new Set(s.order).size, 4, s.id);
    assert.ok(S.checkOrder(s, s.order.slice()));
    assert.ok(!S.checkOrder(s, s.order.slice().reverse()));
    assert.ok(!S.checkOrder(s, s.order.slice(0, 3)));
    for (const r of [0, 0.3, 0.6, 0.999999]) {
      const mixed = S.shuffled(s.order, () => r);
      assert.deepEqual(mixed.slice().sort(), s.order.slice().sort());
      assert.ok(!S.checkOrder(s, mixed));
    }
  }
});

test('Nachschlagen: Mehrzahl, -s-Formen, Kurzformen, Karten', () => {
  const own = [{ en: 'shelf, shelves', de: 'das Regal' }, { en: 'to clean', de: 'putzen' }, { en: 'box', de: 'die Kiste' },
    { en: 'living room', de: 'das Wohnzimmer' }, { en: 'baby', de: 'das Baby' }];
  assert.equal(S.lookup('Boxes!', null, own).de, 'die Kiste');
  assert.equal(S.lookup('babies', null, own).de, 'das Baby');
  assert.equal(S.lookup('cleans', null, own).de, 'putzen');
  assert.equal(S.lookup('shelves', null, own).de, 'das Regal');
  assert.equal(S.lookup('don’t', null, []).de, 'nicht (do not)');
  assert.ok(S.lookup('box’s', null, own).de.startsWith('die Kiste'));
  assert.equal(S.lookup('living', null, own), null);
  assert.equal(S.lookup('constructor', null, []), null);
  assert.equal(S.lookup('...', null, own), null);
});

test('Sterne und Ergebnis im Zustand', () => {
  assert.equal(S.rating(6, 6), 3);
  assert.equal(S.rating(4, 6), 2);
  assert.equal(S.rating(3, 6), 1);
  assert.equal(S.rating(0, 6), 1);
  const state = {};
  const now = new Date(2027, 0, 2, 12).getTime();
  assert.deepEqual(S.recordResult(state, 'keys', 3, 6, now), { read: 1, best: 50, last: '2027-01-02' });
  assert.deepEqual(S.recordResult(state, 'keys', 2, 6, now), { read: 2, best: 50, last: '2027-01-02' });
  assert.equal(state.stories.keys.read, 2);
});
