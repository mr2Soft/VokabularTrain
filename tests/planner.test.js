'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/core.js');
const L = require('../js/learn.js');
const B = require('../js/bundles.js');
const X = require('../js/extras.js');
const P = require('../js/planner.js');

const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h).getTime();
const NOW = at(2027, 1, 4);
const TODAY = '2027-01-04';
const card = (id, more) => Object.assign(C.makeCard('de ' + id, 'word ' + id, id), { lesson: '3' }, more);
const many = (n, more, p = 'm') => Array.from({ length: n }, (_, i) => card(p + i, more));
const exam = (date, lessons = ['3']) => ({ id: 't1', title: 'Arbeit', date, lessons });

test('isDay und daysBetween, auch über die Sommerzeit', () => {
  assert.ok(P.isDay('2028-02-29'));
  for (const bad of ['2027-02-29', '2027-13-01', '2027-1-1', '', null, 5, '0001-01-01']) assert.ok(!P.isDay(bad), String(bad));
  const old = process.env.TZ;
  process.env.TZ = 'Europe/Berlin';
  try {
    assert.equal(P.daysBetween('2027-03-27', '2027-03-29'), 2);
    assert.equal(P.daysBetween('2027-10-30', '2027-11-01'), 2);
    assert.equal(P.testPlan([], exam('2027-03-29'), at(2027, 3, 27, 23)).daysLeft, 2);
  } finally {
    if (old === undefined) delete process.env.TZ; else process.env.TZ = old;
  }
});

// Der Plan aus dem Konzept: Start Samstag 2.1., Arbeit Montag 11.1.
const plan = (more) => Object.assign({ id: 't', title: 'Arbeit', date: '2027-01-11', lessons: ['3'], from: '2027-01-02' }, more);
const day = n => at(2027, 1, n);
const key = n => '2027-01-' + String(n).padStart(2, '0');
const fresh = (n, p) => many(n, { box: 0 }, p);
const goal = (cards, more) => plan(Object.assign({ goal0: cards.length, total0: cards.length }, more));
const round = (cards, test, n, opts) => P.testSession(cards, test, Object.assign({ now: day(n), rng: C.seededRng(n) }, opts));

/** Arbeitet das Tagespensum ab (alles richtig); gibt die Zahl der Aufgaben zurück. */
function workOff(cards, test, n) {
  let count = 0;
  for (let i = 0; i < 100 && P.testPlan(cards, test, day(n)).today.tasks; i++) {
    const tasks = round(cards, test, n);
    assert.ok(tasks.length && tasks.length <= 15);
    tasks.forEach(t => { assert.ok(!t.practice); L.grade(t.card, 'right', day(n)); count++; });
  }
  return count;
}

test('phases: Lernen, Festigen, Puffer; bei wenig Zeit fällt erst der Puffer weg', () => {
  assert.deepEqual(P.phases(plan(), key(2)), { learnUntil: key(8), firmDay: key(9), bufferDay: key(10) });
  assert.deepEqual(P.phases(plan({ from: key(8) }), key(8)), { learnUntil: key(9), firmDay: key(10), bufferDay: null });
  assert.deepEqual(P.phases(plan({ from: key(10) }), key(10)), { learnUntil: key(10), firmDay: null, bufferDay: null });
  const names = [];
  for (let n = 31; n >= 0; n--) {   // 11 Tage vorher bis danach
    const d = n > 20 ? '2026-12-' + n : key(n);
    names.push(P.phaseOf(plan({ from: '2026-12-31' }), d));
  }
  assert.equal(P.phaseOf(plan({ from: '2026-12-31' }), '2026-12-31'), 'learn');
  assert.deepEqual([8, 9, 10, 11, 12].map(n => P.phaseOf(plan(), key(n))), ['learn', 'firm', 'buffer', 'test', 'past']);
  assert.equal(P.phaseOf(plan({ date: 'quatsch' }), key(2)), 'past');
});

test('Restzeit 11 bis 0 Tage: immer gültige Zahlen und Runden', () => {
  for (let n = 31; n <= 31 + 12; n++) {
    const from = n === 31 ? '2026-12-31' : key(n - 31);
    const test = plan({ from });
    const cards = fresh(400);
    const now = new Date(from + 'T12:00').getTime();
    const p = P.testPlan(cards, test, now);
    assert.ok(Number.isFinite(p.today.tasks) && p.diff === 0, from);
    assert.equal(p.schedule.length, Math.max(0, p.daysLeft));
    const tasks = P.testSession(cards, test, { now });
    if (p.phase === 'past') assert.deepEqual(tasks, []);
    else assert.equal(tasks.length, 15);
    if (p.phase === 'test') assert.ok(tasks.every(t => t.practice && !t.probe));
  }
});

test('Arbeit morgen und heute', () => {
  const cards = fresh(20);
  const morgen = goal(cards, { date: key(3), from: key(2) });
  let p = P.testPlan(cards, morgen, day(2));
  assert.deepEqual([p.phase, p.today.fresh, p.today.rounds], ['learn', 20, 2]);
  const heute = goal(cards, { date: key(2), from: key(2) });
  p = P.testPlan(cards, heute, day(2));
  assert.deepEqual([p.phase, p.today.tasks, p.daysLeft], ['test', 0, 0]);
  assert.ok(round(cards, heute, 2).every(t => t.practice));
});

test('Tagespensum: offene Wörter durch Lerntage, höchstens 40', () => {
  const cards = fresh(70);
  assert.equal(P.testPlan(cards, goal(cards), day(2)).today.fresh, 10);
  assert.equal(P.testPlan(fresh(700), plan(), day(2)).today.fresh, 40);
  const test = goal(cards);
  assert.equal(workOff(cards, test, 2), 10);
  const p = P.testPlan(cards, test, day(2));
  assert.deepEqual([p.today.tasks, p.today.done, p.newLeft], [0, 10, 60]);
});

test('Neue Wörter als Schnell-Check, Kontrolle am nächsten Tag zum Abrufen', () => {
  const cards = fresh(70);
  const test = goal(cards);
  const first = round(cards, test, 2);
  assert.ok(first.every(t => t.probe && t.type === 'choice' && t.dir === 'de-en'));
  first.forEach((t, i) => L.grade(t.card, i % 2 ? 'wrong' : 'right', day(2)));
  assert.ok(first.every(t => t.card.box === 1));
  const next = [...round(cards, test, 3)];
  const checks = next.filter(t => !t.probe);
  assert.ok(checks.length >= 7 && next.length - checks.length >= 7, 'halb Kontrolle, halb neu');
  assert.ok(checks.every(t => ['letters', 'type', 'gap'].includes(t.type)), checks.map(t => t.type).join());
  assert.ok(next.slice(0, 10).some(t => t.probe) && next.slice(0, 4).some(t => !t.probe), 'abwechselnd');
});

test('Falsche Kontrolle kommt am nächsten Tag wieder, heute nicht nochmal', () => {
  const cards = fresh(5).concat(card('w', { box: 2, due: key(3) }));
  const w = cards[5];
  const test = goal(cards);
  L.grade(w, 'wrong', day(3));
  assert.ok(!round(cards, test, 3).some(t => t.card === w));
  assert.ok(round(cards, test, 4).some(t => t.card === w));
});

test('Letzter Tag: was von "bereit" abrutscht, bleibt heute offen', () => {
  const cards = many(20, { box: 2, due: key(10), hit: key(5) });
  const test = goal(cards, { goal0: 0 });
  L.grade(cards[0], 'wrong', day(9));
  assert.ok(!round(cards, test, 9).some(t => t.card === cards[0]), 'vorher erst morgen wieder');
  L.grade(cards[1], 'wrong', day(10));
  const p = P.testPlan(cards, test, day(10));
  assert.equal(p.today.tasks, 20);
  assert.equal(round(cards, test, 10).length, 15);
  cards.filter(c => c !== cards[1]).forEach(c => L.grade(c, 'right', day(10)));
  const rest = round(cards, test, 10);
  assert.deepEqual(rest.map(t => t.card.id), ['m1']);
  L.grade(cards[1], 'right', day(10));
  assert.deepEqual([cards[1].box, P.testPlan(cards, test, day(10)).today.tasks], [2, 0]);
});

test('diff: mitten am Tag nie zurück, ausgelassene Tage zählen, Vorarbeiten zählt', () => {
  const cards = fresh(70);
  const test = goal(cards);
  assert.equal(P.testPlan(cards, test, day(2)).diff, 0);
  assert.equal(P.testPlan(cards, test, day(3)).diff, -10);
  let p = P.testPlan(cards, test, day(4));
  assert.deepEqual([p.diff, p.state, p.today.fresh], [-20, 'behind', 14]);
  assert.deepEqual(p.openLessons, [{ lesson: '3', n: 20 }]);
  workOff(cards, test, 4);
  p = P.testPlan(cards, test, day(4));
  assert.deepEqual([p.diff, p.today.tasks], [-6, 0]);
  const ahead = fresh(70);
  const t2 = goal(ahead);
  workOff(ahead, t2, 2);
  assert.equal(P.testPlan(ahead, t2, day(2)).state, 'ontrack');
  const more = round(ahead, t2, 2, { ahead: true });
  assert.ok(more.length === 15 && more.every(t => t.probe));
  more.forEach(t => L.grade(t.card, 'right', day(2)));
  p = P.testPlan(ahead, t2, day(2));
  assert.deepEqual([p.diff, p.aheadDays, p.state, p.today.tasks], [15, 1, 'ahead', 0]);
});

test('Später dazugekommene Wörter gelten nicht als Rückstand', () => {
  const cards = fresh(70);
  const test = goal(cards);
  workOff(cards, test, 2);
  cards.push(...fresh(14, 'n'));
  const p = P.testPlan(cards, test, day(2));
  assert.equal(p.state, 'ontrack');
  assert.equal(p.total, 84);
});

test('Nur eine Lektion, freie Runde wenn nichts offen', () => {
  const cards = fresh(40).concat(many(4, { box: 0, lesson: '4' }, 'v'));
  const test = goal(cards, { lessons: ['3', '4'] });
  const tasks = round(cards, test, 2, { lesson: '4' });
  assert.equal(tasks.length, 4);
  assert.ok(tasks.every(t => t.card.lesson === '4' && t.probe));
  tasks.forEach(t => L.grade(t.card, 'right', day(2)));
  assert.ok(round(cards, test, 2, { lesson: '4' }).every(t => t.practice));
  assert.deepEqual(P.testPlan(cards, test, day(2)).lessons.map(l => [l.lesson, l.fresh, l.shaky, l.total]),
    [['3', 40, 0, 40], ['4', 0, 4, 4]]);
});

/** Alle Runden eines Tages; right(card) entscheidet. Gibt die Karten-IDs in Reihenfolge zurück. */
function playDay(cards, test, n, right = () => true) {
  const seen = [];
  for (let i = 0; i < 20 && P.testPlan(cards, test, day(n)).today.tasks; i++) {
    round(cards, test, n).forEach(t => { seen.push(t.card.id); L.grade(t.card, right(t.card) ? 'right' : 'wrong', day(n)); });
  }
  return seen;
}

test('Festigen: Neues, Wackliges, dann am längsten nicht Gewusstes; höchstens 90', () => {
  const ready = (n, hit, p) => many(n, { box: 3, due: key(20), hit: key(hit) }, p);
  const cards = fresh(5, 'n').concat(many(10, { box: 1, due: key(9) }, 'w'), ready(60, 3, 'alt'), ready(40, 5, 'mittel'), ready(30, 7, 'neu'));
  const test = goal(cards);
  assert.equal(P.testPlan(cards, test, day(9)).today.tasks, 90);
  const seen = playDay(cards, test, 9);
  assert.equal(seen.length, 90);
  assert.equal(new Set(seen).size, 90);
  assert.ok(seen.every(id => !id.startsWith('neu')), 'in den letzten 2 Tagen Gewusstes bleibt weg');
  assert.equal(seen.filter(id => id.startsWith('alt')).length, 60);
  assert.equal(seen.filter(id => id.startsWith('mittel')).length, 15);
  assert.equal(P.testPlan(cards, test, day(9)).today.tasks, 0);
  // Puffer: nur der Rest (25 nicht drangekommene) und was noch nicht bereit ist (5 vorhin Neue)
  const p = P.testPlan(cards, test, day(10));
  assert.equal(p.today.tasks, 30);
  const rest = playDay(cards, test, 10);
  assert.equal(rest.filter(id => id.startsWith('mittel')).length, 25);
  assert.ok(!rest.some(id => id.startsWith('alt') || id.startsWith('neu') || id.startsWith('w')));
});

test('Puffer: höchstens 60; Rückstand unter 5 Wörtern gilt als im Plan', () => {
  const many80 = many(80, { box: 1, due: key(10) });
  assert.equal(P.testPlan(many80, goal(many80, { goal0: 0 }), day(10)).today.tasks, P.BUFFER_CAP);
  const cards = fresh(70);
  const test = goal(cards);
  cards.slice(0, 6).forEach(c => { c.box = 1; c.due = key(3); });
  assert.deepEqual([P.testPlan(cards, test, day(3)).diff, P.testPlan(cards, test, day(3)).state], [0, 'ontrack']);
  cards[5].box = 0; cards[4].box = 0;
  assert.equal(P.testPlan(cards, test, day(3)).diff, -6);
});

test('Lektion ohne Wörter, gelöschte Wörter', () => {
  const p = P.testPlan(many(3), plan({ lessons: ['99'] }), day(2));
  assert.deepEqual([p.total, p.percent, p.today.tasks], [0, 0, 0]);
  assert.deepEqual(P.testSession(many(3), plan({ lessons: ['99'] }), { now: day(2) }), []);
  assert.equal(P.testPlan(fresh(10), goal(fresh(20)), day(2)).diff, 0);
});

test('Sommerzeit: der Plan zählt Kalendertage', () => {
  const old = process.env.TZ;
  process.env.TZ = 'Europe/Berlin';
  try {
    const test = { id: 's', date: '2027-03-31', lessons: ['3'], from: '2027-03-25', goal0: 40 };
    assert.deepEqual(P.phases(test, '2027-03-28'), { learnUntil: '2027-03-28', firmDay: '2027-03-29', bufferDay: '2027-03-30' });
    assert.equal(P.testPlan(fresh(40), test, at(2027, 3, 28, 23)).diff, -30);
    assert.equal(P.testPlan(fresh(40), test, at(2027, 3, 28, 23)).schedule.length, 3);
  } finally {
    if (old === undefined) delete process.env.TZ; else process.env.TZ = old;
  }
});

// ---------- Simulation mit der echten Wortliste ----------

function realCards() {
  const seed = [['ich', 'I'], ['du', 'you'], ['er', 'he'], ['sie', 'she'], ['sie', 'they'], ['es', 'it'], ['wir', 'we'],
    ['haben', 'to have'], ['sein', 'to be'], ['meins', 'mine'], ['deins', 'yours'], ['ihrs', 'hers']];
  const cards = seed.map(([de, en], i) => C.makeCard(de, en, 's' + i));
  let n = 0;
  B.list.forEach(item => cards.push(...C.mergeBundle(cards, item.text).added.map(c => Object.assign(c, { id: 'b' + n++ }))));
  X.list.forEach(item => C.applyEnrich(cards, C.parseLines(item.text, cards).enrich, true));
  return cards;
}

/** Ein Kind, das jedes Tagespensum schafft: kennt 25 %, rät sonst mit 1/3, Kontrollen zu 80 % richtig. */
function simulate(seed, { skip = [], atBox2 = false } = {}) {
  const rng = C.seededRng(seed);
  const cards = realCards();
  if (atBox2) cards.forEach((c, i) => { if (i % 3 === 0) Object.assign(c, { box: 2, due: key(2 + i % 3) }); else c.box = 0; });
  const known = new Set(cards.filter(() => rng() < 0.25).map(c => c.id));
  const lessons = [...new Set(cards.map(c => c.lesson || ''))];
  const test = { id: 't', date: '2027-01-11', lessons, from: key(2), total0: cards.length, goal0: cards.filter(c => !c.box).length };
  const log = [];
  for (let n = 2; n <= 10; n++) {
    if (skip.includes(n)) { log.push({ day: n, tasks: 0, minutes: 0 }); continue; }
    let count = 0;
    for (let i = 0; i < 60 && P.testPlan(cards, test, day(n)).today.tasks; i++) {
      for (const t of P.testSession(cards, test, { now: day(n), rng })) {
        const right = t.probe ? known.has(t.card.id) || rng() < 1 / 3 : rng() < 0.8;
        L.grade(t.card, right ? 'right' : 'wrong', day(n));
        count += right ? 1 : 2;   // falsch: kommt in derselben Runde nochmal
      }
    }
    log.push({ day: n, tasks: count, minutes: Math.ceil(count * 10 / 60) });
  }
  const p = P.testPlan(cards, test, at(2027, 1, 10, 22));
  return { log, total: p.total, ready: p.ready, percent: 100 * p.ready / p.total };
}

for (const [name, opts] of [['alles neu', {}], ['ein Drittel schon Stufe 2', { atBox2: true }],
  ['zwei Tage ausgelassen', { skip: [4, 5] }]]) {
  test('Simulation 2.1. bis 10.1., ' + name + ': am Ende mindestens 95 % bereit', t => {
    let worst = null;
    for (let seed = 1; seed <= 20; seed++) {
      const r = simulate(seed, opts);
      assert.ok(r.percent >= 95, 'seed ' + seed + ': ' + r.ready + '/' + r.total);
      const most = Math.max(...r.log.map(d => d.tasks));
      if (!opts.skip) assert.ok(most <= 135, 'seed ' + seed + ': ' + most + ' Aufgaben an einem Tag');
      if (!worst || r.percent < worst.percent) worst = r;
    }
    const first = simulate(1, opts);
    t.diagnostic(first.total + ' Wörter, bereit ' + first.ready + ' (schlechtester von 20: ' + worst.ready + ')');
    t.diagnostic(first.log.map(d => d.day + '.1.: ' + d.tasks + ' Aufg./' + d.minutes + ' Min').join(' | '));
  });
}

test('nextTest: die nächste ab heute', () => {
  const tests = [exam('2027-02-01'), exam('2027-01-03'), exam(TODAY), exam('kaputt')];
  assert.equal(P.nextTest(tests, NOW).date, TODAY);
  assert.equal(P.nextTest([exam('2027-01-01')], NOW), null);
  assert.equal(P.nextTest(undefined, NOW), null);
});

test('Wochenziel', () => {
  const goal = { days: 3, reward: 'Eis', weeks: {} };
  const days = ['2027-01-03', '2027-01-04', '2027-01-05'];   // Sonntag zählt zur Vorwoche
  let s = P.goalStatus(goal, days, at(2027, 1, 6));
  assert.deepEqual(s, { monday: '2027-01-04', done: 2, need: 3, reached: false });
  assert.equal(P.markReached(goal, days, at(2027, 1, 6)), false);
  assert.deepEqual(goal.weeks, {});
  days.push('2027-01-10');
  assert.equal(P.markReached(goal, days, at(2027, 1, 10)), true);
  assert.equal(P.markReached(goal, days, at(2027, 1, 10)), false, 'nur einmal gefeiert');
  assert.deepEqual(goal.weeks['2027-01-04'], { reached: true, redeemed: false, reward: 'Eis' });
  s = P.goalStatus(goal, days, at(2027, 1, 11));
  assert.deepEqual([s.monday, s.done, s.reached], ['2027-01-11', 0, false]);
  assert.equal(P.goalStatus({ days: 0 }, days, at(2027, 1, 6)).reached, false);
  assert.equal(P.goalStatus(undefined, undefined, at(2027, 1, 6)).need, 0);
  assert.equal(P.mondayOf('2027-03-28'), '2027-03-22');
});

test('fit: einmal gewusst zählt halb, 100 nur wenn alles bereit ist', () => {
  const now = new Date(2027, 0, 4, 12).getTime();
  const cards = boxes => boxes.map((box, i) => ({ id: 'f' + i, de: 'd' + i, en: 'e' + i, lesson: 'x', box }));
  const t = { id: 't', title: 'A', date: '2027-01-11', lessons: ['x'] };
  const fit = boxes => P.testPlan(cards(boxes), t, now).fit;
  assert.equal(fit([0, 0]), 0);
  assert.equal(fit([1, 0, 2, 5]), 62);
  assert.equal(fit([2, 3]), 100);
  assert.equal(fit(Array(200).fill(2).concat(1)), 99);
  assert.equal(fit([]), 0);
});
