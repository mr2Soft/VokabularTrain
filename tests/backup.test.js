'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/core.js');
const L = require('../js/learn.js');
const G = require('../js/game.js');
const B = require('../js/backup.js');

const NOW = new Date(2027, 0, 4, 12).getTime();

function sample() {
  const cards = [
    C.makeCard('Hund', 'dog', 'a', { year: 5, lesson: '3', sentence: 'My dog.', translation: 'Mein Hund.', emoji: '🐶', info: 'x' }),
    C.makeCard('Katze', 'cat', 'b')
  ];
  L.migrate(cards, NOW);
  L.grade(cards[0], 'right', NOW);
  cards[0].spoken = { n: 1, last: 'good', day: '2027-01-04' };
  const game = G.ensure({});
  G.award(game, { kind: 'training', now: NOW });
  G.award(game, { kind: 'free', now: NOW });
  G.finishDay(game, NOW);
  game.badges.first = NOW;
  return {
    cards,
    history: C.recordAnswer([], cards[0], true, NOW),
    settings: { mode: 'choice', direction: 'mix', timer: 0, size: 'normal', sound: true,
      filter: { years: ['5'], lessons: ['3'], seenLessons: ['3'] } },
    game,
    bundles: { x: { added: 2, updated: 0, at: NOW }, y: { enriched: 1, at: NOW } },
    tests: [{ id: 't1', title: 'Arbeit', date: '2027-02-01', lessons: ['3', ''] }],
    goal: { days: 3, reward: 'Eis', weeks: { '2027-01-04': { reached: true, redeemed: true, reward: 'Eis' } } },
    practice: { be: { rounds: 1, right: 7, total: 8, best: 88, last: '2027-01-04' } },
    stories: { park: { read: true, best: 100, last: '2027-01-04' } },
    lastBackup: '2027-01-04'
  };
}

test('pack und unpack: alles kommt unverändert zurück', () => {
  const state = sample();
  const r = B.unpack(B.pack(state, NOW));
  assert.equal(r.ok, true, r.error);
  assert.deepEqual(r.state, JSON.parse(JSON.stringify(state)));
  assert.deepEqual(r.info, { cards: 2, days: 1, stars: state.game.stars, createdAt: NOW });
});

test('Alter Lernstand ohne neue Felder', () => {
  const state = { cards: [{ id: 'c1', de: 'ich', en: 'I', score: 1, right: 1, wrong: 0 }], history: [], settings: {} };
  assert.deepEqual(B.unpack(B.pack(state, NOW)).state, state);
});

test('Müll, HTML, fremdes JSON: Fehlertext statt Absturz', () => {
  for (const bad of ['', '   ', 'hallo', '<!DOCTYPE html><html></html>', '[1,2]', 'null', '5', '"x"', '{}',
    '{"cards":[]}', '{"app":"vokabeltrainer","version":1}', '{"app":"vokabeltrainer","version":1,"state":{"cards":5}}',
    '{"app":"vokabeltrainer","version":99,"state":{"cards":[]}}',
    '{"app":"vokabeltrainer","version":1,"state":{"cards":[null,3,{"de":""}]}}',
    '['.repeat(100000), undefined, null, 7, 'x'.repeat(B.MAX_TEXT + 1)]) {
    const r = B.unpack(bad);
    assert.equal(r.ok, false, String(bad).slice(0, 40));
    assert.ok(r.error);
    assert.equal(r.state, null);
  }
});

test('Feindliche Inhalte: Unbekanntes weg, keine Prototypen, Werte geprüft', () => {
  const text = '{"app":"vokabeltrainer","version":1,"__proto__":{"hack":1},"state":{' +
    '"__proto__":{"hack":1},"evil":"<script>",' +
    '"cards":[{"id":"a","de":"<img src=x onerror=alert(1)>","en":"x","box":99,"score":1e99,"right":-4,"year":"5",' +
    '"due":"morgen","__proto__":{"hack":1},"onclick":"x","spoken":{"last":"<b>"}},{"id":"a","de":"y","en":"y"}],' +
    '"settings":{"mode":"evil","timer":7,"sound":"ja","size":"long"},' +
    '"game":{"name":"<b>Bo","stars":-5,"days":["x","2027-01-04"],"badges":{"__proto__":1,"constructor":2,"first":3}},' +
    '"practice":{"__proto__":{"hack":1},"be":{"best":500}},' +
    '"tests":[{"id":"t","date":"nein","lessons":[]},5],' +
    '"goal":{"days":50,"reward":"' + 'r'.repeat(100) + '","weeks":{"nix":{"reached":true},"2027-01-04":{"reached":"ja"}}}}}';
  const r = B.unpack(text);
  assert.equal(r.ok, true, r.error);
  const s = r.state;
  assert.equal({}.hack, undefined);
  assert.equal(s.hack, undefined);
  assert.equal(s.evil, undefined);
  assert.equal(Object.getPrototypeOf(s.cards[0]), Object.prototype);
  assert.deepEqual(Object.keys(s.cards[0]).sort(), ['box', 'de', 'en', 'id', 'right', 'score', 'spoken', 'wrong']);
  assert.deepEqual([s.cards[0].box, s.cards[0].score, s.cards[0].right], [5, 5, 0]);
  assert.notEqual(s.cards[0].id, s.cards[1].id);
  assert.deepEqual(s.settings, { size: 'long' });
  assert.equal(s.game.name, 'bBo');
  assert.deepEqual(s.game.days, ['2027-01-04']);
  assert.deepEqual(Object.keys(s.game.badges), ['first']);
  assert.deepEqual(s.practice, { be: { best: 100 } });
  assert.deepEqual(s.tests, []);
  assert.equal(s.goal.days, 7);
  assert.equal(s.goal.reward.length, 40);
  assert.deepEqual(s.goal.weeks, { '2027-01-04': {} });
});

test('Riesige Listen werden begrenzt', () => {
  const state = { cards: [{ de: 'a', en: 'b' }], history: Array.from({ length: 10050 }, (_, i) => ({ t: i, id: 'a', ok: true })) };
  const r = B.unpack(B.pack(state, NOW));
  assert.equal(r.state.history.length, 10000);
  assert.equal(r.state.history[0].t, 50);
});

test('Spielstand als Text: hin und zurück, auch mit WhatsApp-Kopf und Umbrüchen', async () => {
  const state = sample();
  state.history = C.recordAnswer([], state.cards[0], false, NOW, 'match');
  const { text, dropped } = await B.packText(state, NOW);
  assert.equal(dropped, 0);
  const messy = '[02.01., 14:03] Kind: ' + text.replace(/(.{70})/g, '$1\n\u200b') + '\n[02.01., 14:04] Kind: Hallo VT1';
  for (const t of [text, messy, B.pack(state, NOW)]) {
    const r = await B.unpackText(t);
    assert.equal(r.ok, true, r.error);
    assert.deepEqual(r.state, JSON.parse(JSON.stringify(state)));
  }
});

test('Spielstand als Text: abgeschnitten, beschädigt, fremd', async () => {
  const { text } = await B.packText(sample(), NOW);
  const mid = text.length - 200;
  for (const bad of ['', 'Hallo', null, text.slice(0, -20), text.slice(0, mid) + text.slice(mid + 40), 'VT1z:abc:ENDE', 'VT1j:!!:ENDE']) {
    const r = await B.unpackText(bad);
    assert.equal(r.ok, false);
    assert.ok(r.error);
  }
});

test('Spielstand als Text: zu lang, dann fehlen nur die ältesten Antworten', async () => {
  const state = sample();
  state.history = [];
  for (let i = 0; i < 3000; i++) C.recordAnswer(state.history, state.cards[i % 2], i % 3 > 0, NOW + i * 7919);
  const { text, dropped } = await B.packText(state, NOW, 8000);
  assert.ok(text.length < 8200 && dropped > 0);
  const r = await B.unpackText(text);
  assert.equal(r.state.cards.length, 2);
  assert.deepEqual(r.state.history.at(-1), state.history.at(-1));
  assert.equal(r.state.history.length, 3000 - dropped);
});
