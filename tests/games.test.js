const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/core.js');
const L = require('../js/learn.js');
const B = require('../js/bundles.js');
const E = require('../js/extras.js');
const G = require('../js/games.js');

const card = (de, en, id, more) => Object.assign(C.makeCard(de, en, id || en), more);
const real = (() => {
  const cards = C.mergeBundle([], B.list.map(b => b.text).join('\n')).added;
  const text = E.list ? E.list.map(b => b.text || b).join('\n') : Object.values(E).find(v => typeof v === 'string');
  C.applyEnrich(cards, C.parseLines(text, cards).enrich, true);
  return cards;
})();

test('LIST: neun Spiele mit allen Angaben', () => {
  assert.deepEqual(G.LIST.map(g => g.id),
    ['pairs', 'match', 'monster', 'balloons', 'catch', 'soup', 'rescue', 'train', 'detective']);
  const ctx = { allCards: real, canSpeak: true };
  for (const g of G.LIST) {
    assert.ok(g.title && g.icon && g.text && typeof g.start === 'function');
    assert.equal(g.usable(real, ctx), '', g.id);
    assert.notEqual(g.usable([], { allCards: [], canSpeak: true }), '', g.id);
  }
  const detective = G.LIST.find(g => g.id === 'detective');
  assert.match(detective.usable(real, { allCards: real, canSpeak: false }), /vorlesen/);
});

test('shortDe kürzt auf die ersten Varianten', () => {
  assert.equal(G.shortDe({ de: 'das Regal, die Regale, das Regalbrett, die Regalbretter' }), 'das Regal, die Regale');
  assert.equal(G.shortDe({ de: 'der Hund' }), 'der Hund');
  assert.equal(G.shortDe({ de: 'Ich sehe was, was du nicht siehst ...' }), 'Ich sehe was, was du nicht siehst ...');
});

test('Antworten: nie zwei gültige, auch nicht bei Bildern', () => {
  const she = card('sie', 'she', '1', { emoji: '👧' });
  const they = card('sie', 'they', '2', { emoji: '👥' });
  const girl = card('das Mädchen', 'girl', '3', { emoji: '👧' });
  const dog = card('der Hund', 'dog', '4', { emoji: '🐶' });
  const cat = card('die Katze', 'cat', '5', { emoji: '🐱' });
  const all = [she, they, girl, dog, cat];
  for (let i = 0; i < 30; i++) {
    const words = G.optionCards(she, [all], 4, C.seededRng(i));
    assert.ok(words.includes(she) && !words.includes(they));
    const pictures = G.optionCards(she, [all], 4, C.seededRng(i), 'emoji');
    assert.equal(new Set(pictures.map(c => c.emoji)).size, pictures.length);
    assert.ok(!pictures.includes(girl));
  }
  const picked = G.pickWords(real, 20, C.seededRng(3));
  picked.forEach((a, i) => picked.slice(i + 1).forEach(b => assert.ok(!G.conflict(a, b))));
});

test('makeQueue: falsche Wörter kommen genau einmal wieder', () => {
  const q = G.makeQueue(['a', 'b']);
  assert.equal(q.next(), 'a');
  q.wrong('a');
  assert.equal(q.next(), 'b');
  assert.equal(q.next(), 'a');
  q.wrong('a');
  assert.equal(q.next(), null);
  assert.equal(q.right, 1);
});

test('Suppe: jedes Wort genau einmal, nur erlaubte Richtungen', () => {
  for (let seed = 0; seed < 150; seed++) {
    const rng = C.seededRng(seed);
    const words = G.wordList(real, 6, 8, rng);
    assert.ok(words.length >= 5);
    words.forEach(w => assert.match(w.word, /^[a-z]{3,8}$/));
    const soup = G.buildSoup(words.map(w => w.word), rng);
    assert.ok(soup.placed.length >= 5);
    assert.equal(soup.grid.length, 8);
    for (const p of soup.placed) {
      assert.equal(G.countInGrid(soup.grid, p.word), 1);
      assert.deepEqual(G.lineCells(p.cells[0], p.cells[p.cells.length - 1]), p.cells);
      assert.ok([1, 8, 9].includes(p.cells[1] - p.cells[0]));
    }
  }
});

test('lineCells rastet ein und läuft auch rückwärts', () => {
  assert.deepEqual(G.lineCells(0, 3), [0, 1, 2, 3]);
  assert.deepEqual(G.lineCells(3, 0), [3, 2, 1, 0]);
  assert.deepEqual(G.lineCells(0, 18), [0, 9, 18]);
  assert.deepEqual(G.lineCells(0, 25), [0, 8, 16, 24]);
  for (let a = 0; a < 64; a++) {
    for (let b = 0; b < 64; b++) assert.ok(G.lineCells(a, b).every(i => i >= 0 && i < 64));
  }
});

test('Rettung: 7 Ballons, Umlaute egal, ein Tipp', () => {
  const s = G.rescueState('Apple', 7);
  assert.equal(s.guess('a'), 'hit');
  assert.equal(s.guess('A'), 'again');
  assert.equal(s.guess('z'), 'miss');
  assert.equal(s.left, 6);
  assert.equal(s.hint(), 'p');
  assert.equal(s.hint(), '');
  s.guess('l');
  s.guess('e');
  assert.ok(s.solved && !s.lost);
  assert.equal(G.rescueState('bär').guess('a'), 'hit');
  const t = G.rescueState('cat');
  [...'bdefghi'].forEach(l => t.guess(l));
  assert.ok(t.lost);
});

test('Buchstabenwörter und Satz-Zug-Karten', () => {
  assert.equal(G.letterWord(card('fragen', 'to ask'), 9), 'ask');
  assert.equal(G.letterWord(card('Gebärdensprache', 'sign language'), 9), '');
  const trains = G.trainCards(real);
  assert.ok(trains.length >= 5);
  for (const c of trains) {
    const n = c.sentence.split(' ').length;
    assert.ok(c.translation && n >= 3 && n <= 7);
  }
});

test('Monster: schwierige Wörter, sonst mit den schwächsten auffüllen', () => {
  const cards = L.migrate(real.slice(0, 20).map(c => Object.assign({}, c)), Date.now());
  cards.slice(0, 6).forEach((c, i) => { c.box = 1; c.score = -i; });
  const many = G.monsterWords({ cards, allCards: cards, trouble: cards.slice(0, 4), rng: C.seededRng(1) });
  assert.deepEqual(many, G.distinctCards(cards.slice(0, 4), 8));
  const few = G.monsterWords({ cards, allCards: cards, trouble: cards.slice(0, 1), rng: C.seededRng(1) });
  assert.ok(few.length >= 3);
  assert.equal(few[0], cards[0]);
});

test('Karten zuordnen: weniger verdeckte als offene Karten, zwei Runden mit anderen Wörtern', () => {
  const words = G.pickWords(real, 30, C.seededRng(7));
  assert.equal(words.length, 30);
  const sizes = { 3: [3, 1, 1], 5: [5, 3, 2], 6: [6, 4, 2], 30: [9, 6, 6] };
  const langs = new Set();
  for (const [n, [open, first, second]] of Object.entries(sizes)) {
    for (let seed = 0; seed < 40; seed++) {
      const rounds = G.matchRounds(words.slice(0, Number(n)), C.seededRng(seed));
      assert.deepEqual(rounds.map(r => r.hidden.length), [first, second], n);
      for (const r of rounds) {
        langs.add(r.openLang);
        assert.equal(r.open.length, open);
        assert.equal(new Set(r.open).size, open);
        assert.ok(r.hidden.length < r.open.length);
        assert.ok(r.hidden.every(c => r.open.includes(c)));
        r.open.forEach((a, i) => r.open.slice(i + 1).forEach(b => assert.ok(!G.conflict(a, b))));
      }
      const hidden = rounds.flatMap(r => r.hidden);
      assert.equal(new Set(hidden).size, hidden.length);
    }
  }
  assert.deepEqual([...langs].sort(), ['de', 'en']);
});
