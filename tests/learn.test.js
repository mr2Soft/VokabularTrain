const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/core.js');
const L = require('../js/learn.js');
const B = require('../js/bundles.js');

const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h).getTime();
const NOW = at(2027, 1, 4);
const TODAY = '2027-01-04';
const card = (de, en, id, more) => Object.assign(C.makeCard(de, en, id || en), more);
const bundle = () => C.mergeBundle([], B.list.map(b => b.text).join('\n')).added;
const many = (n, more) => Array.from({ length: n }, (_, i) => card('wort' + i, 'word' + i, 'm' + i, more));

test('addDays zählt Kalendertage, auch über die Sommerzeit', () => {
  const old = process.env.TZ;
  process.env.TZ = 'Europe/Berlin';
  try {
    assert.equal(L.addDays('2027-03-27', 1), '2027-03-28');
    assert.equal(L.addDays('2027-03-28', 1), '2027-03-29');
    assert.equal(L.addDays('2027-10-30', 2), '2027-11-01');
    assert.equal(L.addDays('2028-02-28', 1), '2028-02-29');
    assert.equal(L.addDays('2027-01-01', -1), '2026-12-31');
  } finally {
    if (old === undefined) delete process.env.TZ; else process.env.TZ = old;
  }
});

test('migrate: Stufen ableiten, verteilen, nichts verlieren, idempotent', () => {
  const cards = [card('a', 'a'), card('b', 'b', 'b', { wrong: 2, score: -4 }), card('c', 'c', 'c', { right: 1, score: 1 })]
    .concat(many(14, { right: 3, score: 3 }));
  for (const c of cards) delete c.box;
  const before = JSON.parse(JSON.stringify(cards));
  L.migrate(cards, NOW);
  assert.deepEqual(cards.slice(0, 3).map(c => [c.box, c.due]), [[0, null], [1, TODAY], [2, TODAY]]);
  const days = cards.slice(3).map(c => c.due);
  assert.equal(new Set(days).size, 7);
  assert.equal(days.filter(d => d === TODAY).length, 2);
  cards.forEach((c, i) => {
    for (const k of Object.keys(before[i])) assert.deepEqual(c[k], before[i][k]);
  });
  const once = JSON.stringify(cards);
  L.migrate(cards, at(2027, 2, 1));
  assert.equal(JSON.stringify(cards), once);
});

test('grade: Stufen, Fälligkeit, Zähler und Beginn', () => {
  const c = card('Hund', 'dog');
  L.grade(c, 'right', NOW);
  assert.deepEqual([c.box, c.due, c.started, c.right], [1, '2027-01-05', TODAY, 1]);
  L.grade(c, 'right', NOW);
  assert.deepEqual([c.box, c.due], [2, '2027-01-07']);
  L.grade(c, 'assisted', NOW);
  assert.deepEqual([c.box, c.due], [2, '2027-01-05']);
  c.box = 5;
  L.grade(c, 'right', NOW);
  assert.deepEqual([c.box, c.due], [5, L.addDays(TODAY, 35)]);
  L.grade(c, 'wrong', NOW);
  assert.deepEqual([c.box, c.wrong], [3, 1]);
  assert.equal(L.grade(card('a', 'b'), 'wrong', NOW).box, 1);
  assert.equal(L.grade(card('a', 'b'), 'assisted', NOW).box, 1);
  const old = card('alt', 'old', 'o', { right: 4, score: 4 });
  L.grade(old, 'right', NOW);
  assert.equal(old.box, 4);
  assert.ok(!old.started);
  assert.ok(L.isMastered(old));
});

test('freePlayAnswer ändert keine Stufe', () => {
  const c = card('Hund', 'dog', 'd', { box: 3, due: '2027-02-01' });
  L.freePlayAnswer(c, true, NOW);
  assert.deepEqual([c.box, c.due], [3, '2027-02-01']);
  L.freePlayAnswer(c, false, NOW);
  assert.deepEqual([c.box, c.due, c.wrong], [3, TODAY, 1]);
  const n = card('a', 'b', 'n', { box: 0, due: null });
  L.freePlayAnswer(n, false, NOW);
  assert.equal(n.due, null);
});

test('plan: Reihenfolge, neue Wörter und Grenzen', () => {
  const due = (n, d, box, p) => Array.from({ length: n }, (_, i) => card(p + i, p + i, p + i, { box, due: d }));
  const fresh = many(10);
  let p = L.plan(fresh, { now: NOW, size: 12 });
  assert.deepEqual([p.fresh.length, p.due.length, p.newLeft], [4, 0, 4]);
  p = L.plan(due(30, TODAY, 2, 'd').concat(fresh), { now: NOW, size: 12 });
  assert.deepEqual([p.fresh.length, p.due.length, p.dueTotal], [1, 10, 30]);
  p = L.plan(due(40, TODAY, 2, 'd').concat(fresh), { now: NOW, size: 12 });
  assert.deepEqual([p.fresh.length, p.due.length], [0, 12]);
  p = L.plan(due(2, TODAY, 2, 'd').concat(fresh), { now: NOW, size: 12 });
  assert.deepEqual([p.fresh.length, p.due.length], [4, 2]);
  p = L.plan(due(1, TODAY, 3, 'x').concat(due(1, TODAY, 1, 'y'), due(1, '2027-01-01', 5, 'z'), due(1, '2027-01-05', 1, 'f')),
    { now: NOW, size: 12 });
  assert.deepEqual(p.due.map(c => c.id), ['z0', 'y0', 'x0']);
  const started = many(4, { box: 1, due: '2027-01-05', started: TODAY });
  assert.equal(L.plan(started.concat(card('n', 'n')), { now: NOW, size: 12 }).fresh.length, 0);
});

test('buildSession: nie zu lang, Zeigen vor Abfragen, keine gleiche Karte nebeneinander', () => {
  for (const size of [8, 12, 18]) {
    for (let nDue = 0; nDue <= 22; nDue++) {
      for (let nNew = 0; nNew <= 5; nNew++) {
        const cards = many(nDue, { box: 2, due: TODAY }).concat(
          Array.from({ length: nNew }, (_, i) => card('neu' + i, 'new' + i, 'n' + i)));
        const tasks = L.buildSession(cards, { now: NOW, size, rng: C.seededRng(nDue * 7 + nNew) });
        assert.ok(tasks.length <= size);
        const p = L.plan(cards, { now: NOW, size });
        assert.equal(tasks.length, p.due.length + 2 * p.fresh.length);
        const avoidable = tasks.length > 2;
        tasks.forEach((t, i) => {
          if (avoidable && i) assert.notEqual(t.card.id, tasks[i - 1].card.id, [size, nDue, nNew].join());
          if (t.type === 'intro') {
            const q = tasks.findIndex((u, j) => j > i && u.card === t.card);
            assert.ok(q > i && (!avoidable || q >= i + 2));
          }
        });
      }
    }
  }
});

test('buildSession: 0, 1 und 2 Karten, Karten ohne Stufe, Extrarunde', () => {
  assert.deepEqual(L.buildSession([], { now: NOW }), []);
  assert.deepEqual(L.buildSession([], { now: NOW, extra: true }), []);
  const one = [card('Hund', 'dog')];
  assert.deepEqual(L.buildSession(one, { now: NOW }).map(t => t.type), ['intro', 'type']);
  const two = [card('Hund', 'dog'), card('Katze', 'cat')];
  assert.deepEqual(L.buildSession(two, { now: NOW }).map(t => t.type), ['intro', 'intro', 'type', 'type']);
  assert.equal(L.taskFor(card('x', 'a very long english phrase'), [], {}).type, 'self');
  const old = card('alt', 'old', 'o', { right: 2, score: 2 });
  assert.equal(L.buildSession([old], { now: NOW }).length, 1);
  assert.ok(!('box' in old));
  const cards = many(20, { box: 4, due: '2027-03-01' });
  cards[7].box = 1;
  const extra = L.buildSession(cards, { now: NOW, size: 8, extra: true });
  assert.equal(extra.length, 8);
  assert.ok(extra.every(t => t.practice));
  assert.ok(extra.some(t => t.card.id === 'm7'));
});

function checkTask(t) {
  assert.ok(t.prompt && t.answer, t.card.en);
  if (t.options) {
    assert.equal(t.options.length, 3, t.card.en);
    assert.equal(new Set(t.options.map(o => o.toLowerCase())).size, 3, t.card.en);
    assert.equal(t.options[t.correctIndex], t.answer);
  }
  if (t.type === 'letters') assert.deepEqual([...t.tiles].sort(), [...t.answer].sort());
  if (t.type === 'build') assert.deepEqual(t.tiles.slice().sort(), t.answer.split(' ').sort());
  if (t.type === 'gap') {
    assert.ok(t.text.includes('___') && t.hint);
    assert.equal(t.text.split('___').join(t.answer), t.card.sentence);
  }
}

test('Alle vorgegebenen Wörter: jede Stufe ergibt eine gültige Aufgabe', () => {
  const words = bundle();
  const withSentence = words.map(c => Object.assign({}, c, {
    sentence: 'Look, ' + L.typeTarget(c) + ' is here.', translation: 'Schau mal.'
  }));
  const seen = new Set();
  for (const cards of [words, withSentence]) {
    const rng = C.seededRng(1);
    for (const c of cards) {
      for (let box = 0; box <= 5; box++) {
        for (let i = 0; i < 6; i++) {
          const t = L.taskFor(Object.assign({}, c, { box }), cards, { rng, canSpeak: true });
          checkTask(t);
          if (box === 0) assert.equal(t.type, 'choice');
          seen.add(t.type);
          const r = L.retryTask(t, cards, { rng });
          checkTask(r);
          assert.ok(r.retry && ['letters', 'choice'].includes(r.type));
        }
      }
    }
  }
  assert.deepEqual([...seen].sort(), ['build', 'choice', 'gap', 'letters', 'listen', 'type']);
});

test('Mehrdeutige Wörter: keine zweite richtige Antwort zur Auswahl', () => {
  const words = bundle();
  const find = (de, en) => words.find(c => c.de === de && c.en === en);
  const rng = C.seededRng(3);
  for (let i = 0; i < 300; i++) {
    const she = L.taskFor(Object.assign({}, find('sie', 'she'), { box: 1 }), words, { rng });
    assert.ok(!she.options.includes('they'));
    const ihr = L.taskFor(Object.assign({}, find('ihr', 'you (all)'), { box: 1 }), words, { rng });
    assert.ok(!ihr.options.includes('you'));
  }
});

test('Lücke: ganzes Wort, Großschreibung wie im Satz', () => {
  const words = [card('Hund', 'dog'), card('Katze', 'cat'), card('Maus', 'mouse')];
  const dog = card('Hund', 'dog', 'dog', { box: 2, sentence: 'Dog food is for my dog.' });
  const tasks = Array.from({ length: 10 }, (_, i) => L.taskFor(dog, words, { rng: C.seededRng(i) }));
  const gap = tasks.find(t => t.type === 'gap');
  assert.equal(gap.text, '___ food is for my ___.');
  assert.equal(gap.answer, 'Dog');
  assert.ok(gap.options.every(o => o[0] === o[0].toUpperCase()));
  assert.equal(gap.hint, 'Hund');
  const hot = Object.assign({}, dog, { sentence: 'I eat hotdogs.' });
  for (let i = 0; i < 10; i++) assert.notEqual(L.taskFor(hot, words, { rng: C.seededRng(i) }).type, 'gap');
});

test('variants und typeTarget', () => {
  const has = (en, ...list) => { for (const v of list) assert.ok(L.variants(en).includes(v), en + ' -> ' + v); };
  has("isn't (is not)", "isn't", 'is not');
  has("let's (let us)", "let's", 'let us');
  has('you (all)', 'you', 'you all');
  has('you (all) are', 'you are', 'you all are');
  has('shelf, shelves', 'shelf', 'shelves');
  has('step-', 'step');
  has('to ask', 'to ask', 'ask');
  has('I’m sorry.', "i'm sorry");
  assert.ok(!L.variants("isn't (is not)").includes("isn't is not"));
  assert.equal(L.typeTarget({ en: 'shelf, shelves' }), 'shelf');
  assert.equal(L.typeTarget({ en: 'step-' }), 'step');
  assert.equal(L.typeTarget({ en: 'you (all)' }), 'you');
  assert.equal(L.typeTarget({ en: "isn't (is not)" }), "isn't");
  assert.equal(L.typeTarget({ en: 'I spy with my little eye ...' }), 'I spy with my little eye');
});

test('checkTyped und sameSentence', () => {
  const she = card('sie', 'she'), they = card('sie', 'they');
  const all = [she, they];
  const st = (input, c) => L.checkTyped(input, c, all).status;
  assert.equal(st(' She. ', she), 'right');
  assert.equal(st('they', she), 'other');
  assert.equal(st('sh', she), 'wrong');
  assert.equal(st('', she), 'wrong');
  assert.equal(st('huose', card('Haus', 'house')), 'close');
  assert.equal(st('brithdya', card('Geburtstag', 'birthday')), 'close');
  assert.equal(st('hxxse', card('Haus', 'house')), 'wrong');
  assert.equal(st('isn’t', card('ist nicht', "isn't (is not)")), 'right');
  assert.ok(L.sameSentence('my  dog is big', 'My dog is big.'));
  assert.ok(!L.sameSentence('dog my is big', 'My dog is big.'));
});

test('Übersichten', () => {
  const cards = [
    card('a', 'a', 'a', { lesson: '2', box: 5, wrong: 1 }),
    card('b', 'b', 'b', { lesson: '2', box: 2, wrong: 1 }),
    card('c', 'c', 'c', { box: 1, wrong: 3 }),
    card('d', 'd', 'd', { lesson: '10' })
  ];
  assert.deepEqual(L.lessonProgress(cards), [
    { lesson: '2', total: 2, started: 2, mastered: 1, percent: 75 },
    { lesson: '10', total: 1, started: 0, mastered: 0, percent: 0 },
    { lesson: '', total: 1, started: 1, mastered: 0, percent: 25 }
  ]);
  assert.deepEqual(L.boxCounts(cards), [1, 1, 1, 0, 0, 1]);
  assert.deepEqual(L.troubleCards(cards).map(c => c.id), ['c', 'b']);
  assert.deepEqual(L.lessonProgress([]), []);
});

test('grade new: unbekanntes neues Wort ist begonnen, aber kein Fehler', () => {
  const c = card('Hund', 'dog');
  L.grade(c, 'new', NOW);
  assert.deepEqual([c.box, c.due, c.wrong || 0, c.score || 0, c.started], [1, L.addDays(TODAY, 1), 0, 0, TODAY]);
});
