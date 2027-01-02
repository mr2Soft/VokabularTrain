'use strict';
const test = require('node:test');
const assert = require('node:assert');
const G = require('../js/game.js');

const at = (y, m, d) => new Date(y, m - 1, d, 12).getTime();
const NOW = at(2027, 1, 10);
const rich = extra => G.ensure(Object.assign({ stars: 10000, owned: G.ITEMS.map(i => i.id) }, extra));

test('ensure ergänzt Felder und überschreibt nichts', () => {
  const g = G.ensure(undefined);
  assert.strictEqual(g.name, 'Hüpfi');
  assert.deepStrictEqual(g.worn, { color: 'color-orange', hat: null, extra: null, world: 'world-meadow' });
  assert.deepStrictEqual(g.free, { day: '', count: 0 });
  const h = { name: 'Bo', stars: 7, earned: 90, owned: ['hat-cap'], worn: { hat: 'hat-cap' }, tamed: 2 };
  assert.strictEqual(G.ensure(h), h);
  assert.deepStrictEqual([h.name, h.stars, h.earned, h.worn.hat, h.tamed], ['Bo', 7, 90, 'hat-cap', 2]);
  assert.ok(h.owned.includes('hat-cap') && h.owned.includes('color-orange') && h.owned.includes('world-meadow'));
});

test('ensure repariert kaputte Felder', () => {
  const g = G.ensure({ name: 5, stars: -3, earned: 'x', owned: 'nein', worn: { color: 'hat-cap' }, days: {}, free: 1, badges: [] });
  assert.deepStrictEqual([g.name, g.stars, g.earned, g.worn.color], ['Hüpfi', 0, 0, 'color-orange']);
  assert.deepStrictEqual(g.days, []);
  assert.deepStrictEqual(g.badges, {});
});

test('Sterne: Training 2, Wiederholung 1, freies Spiel höchstens 20 am Tag', () => {
  const g = G.ensure({});
  assert.strictEqual(G.award(g, { kind: 'training', now: NOW }), 2);
  assert.strictEqual(G.award(g, { kind: 'retry', now: NOW }), 1);
  let free = 0;
  for (let i = 0; i < 30; i++) free += G.award(g, { kind: 'free', now: NOW });
  assert.strictEqual(free, 20);
  assert.strictEqual(G.award(g, { kind: 'free', now: at(2027, 1, 11) }), 1);
  assert.deepStrictEqual([g.stars, g.earned], [24, 24]);
});

test('finishDay gibt den Bonus einmal am Tag', () => {
  const g = G.ensure({});
  assert.strictEqual(G.finishDay(g, NOW), 10);
  assert.strictEqual(G.finishDay(g, NOW), 0);
  assert.deepStrictEqual(g.days, ['2027-01-10']);
  assert.strictEqual(g.stars, 10);
});

test('Stufen', () => {
  assert.deepStrictEqual(G.STAGES.map(s => s.min), [0, 60, 200, 450, 900, 1600]);
  assert.deepStrictEqual(G.stageOf(0), { index: 0, name: 'Hüpf-Baby', min: 0, next: 60, progress: 0 });
  assert.strictEqual(G.stageOf(59).index, 0);
  assert.strictEqual(G.stageOf(130).progress, 0.5);
  assert.deepStrictEqual([G.stageOf(5000).name, G.stageOf(5000).next, G.stageOf(5000).progress], ['Legende', null, 1]);
});

test('Angebot: genug Auswahl und Preise im Rahmen', () => {
  const n = slot => G.ITEMS.filter(i => i.slot === slot).length;
  assert.ok(n('color') >= 8 && n('hat') >= 9 && n('extra') >= 7 && n('world') >= 6);
  assert.ok(G.ITEMS.every(i => i.price >= 0 && i.price <= 250));
  assert.strictEqual(new Set(G.ITEMS.map(i => i.id)).size, G.ITEMS.length);
});

test('Kaufen und Anziehen; Ausgeben senkt earned nicht', () => {
  const g = G.ensure({ stars: 40, earned: 40 });
  assert.deepStrictEqual(G.buy(g, 'hat-crown'), { ok: false, reason: 'stars' });
  assert.deepStrictEqual(G.buy(g, 'quatsch'), { ok: false, reason: 'unknown' });
  assert.strictEqual(G.wear(g, 'hat-cap').ok, false);
  assert.strictEqual(G.buy(g, 'hat-cap').ok, true);
  assert.strictEqual(G.buy(g, 'hat-cap').reason, 'owned');
  assert.deepStrictEqual([g.stars, g.earned], [10, 40]);
  G.wear(g, 'hat-cap');
  assert.strictEqual(g.worn.hat, 'hat-cap');
  G.wear(g, 'hat-cap');
  assert.strictEqual(g.worn.hat, null);
  G.wear(g, 'color-blue');
  G.wear(g, 'color-blue');
  assert.strictEqual(g.worn.color, 'color-blue');
});

test('Serie erlaubt einen Pausentag', () => {
  const now = at(2027, 3, 30); // um die Zeitumstellung
  assert.deepStrictEqual(G.streak([], now), { count: 0, active: false });
  assert.deepStrictEqual(G.streak(['2027-03-27', '2027-03-28', '2027-03-30'], now), { count: 3, active: true });
  assert.deepStrictEqual(G.streak(['2027-03-26', '2027-03-28'], now), { count: 2, active: false });
  assert.deepStrictEqual(G.streak(['2027-03-27'], now), { count: 0, active: false });
  assert.strictEqual(G.streak(['2027-03-25', '2027-03-29', '2027-03-30'], now).count, 2);
});

test('Abzeichen gibt es nur einmal', () => {
  const g = G.ensure({});
  const stats = { mastered: 12, started: 20, tamed: 5, days: 3, streak: 3, earned: 100 };
  const ids = G.checkBadges(g, stats, NOW).map(b => b.id);
  assert.deepStrictEqual(ids.sort(), ['days3', 'first', 'mastered10', 'tamed5']);
  assert.strictEqual(g.badges.first, NOW);
  assert.deepStrictEqual(G.checkBadges(g, stats, NOW), []);
  assert.ok(G.BADGES.every(b => b.id && b.icon && b.name && b.text));
});

test('Figur: jede Stufe und Stimmung ist gültig und verschieden', () => {
  const seen = new Set();
  for (const s of G.STAGES) {
    for (const mood of ['idle', 'happy', 'sad', 'think', 'sleep']) {
      const svg = G.renderMascot(rich({ earned: s.min }), { mood, size: 120 });
      assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'));
      assert.ok(svg.includes('viewBox="0 0 200 200"') && svg.includes('width="120"'));
      assert.ok(!/NaN|undefined|null|href=/.test(svg), s.name + ' ' + mood);
      seen.add(svg.replace(/hf[a-z0-9]+/g, 'ID'));
    }
  }
  assert.strictEqual(seen.size, 30);
});

test('Figur: eindeutige IDs, alle Teile zeichenbar, Name maskiert', () => {
  const g = rich({ name: '"><script>x</script>' });
  const a = G.renderMascot(g), b = G.renderMascot(g);
  assert.notStrictEqual(a.match(/id="([^"]+)"/)[1], b.match(/id="([^"]+)"/)[1]);
  assert.ok(!a.includes('<script'));
  const plain = G.renderMascot(rich()).replace(/hf[a-z0-9]+/g, 'ID');
  for (const i of G.ITEMS.filter(i => i.slot !== 'world')) {
    const h = rich();
    h.worn[i.slot] = i.id;
    const svg = G.renderMascot(h).replace(/hf[a-z0-9]+/g, 'ID');
    assert.ok(!/NaN|undefined/.test(svg), i.id);
    if (i.id !== 'color-orange') assert.notStrictEqual(svg, plain, i.id);
  }
});

test('Welten: eigener Hintergrund ohne externe Dateien', () => {
  const seen = new Set();
  for (const i of G.ITEMS.filter(i => i.slot === 'world')) {
    const css = G.worldStyle({ worn: { world: i.id } });
    assert.ok(css.startsWith("url('data:image/svg+xml,") && !css.includes('"') && !/https?:\/\/(?!www\.w3)/.test(decodeURIComponent(css)));
    seen.add(css);
  }
  assert.strictEqual(seen.size, 8);
  assert.strictEqual(G.worldStyle({}), G.worldStyle({ worn: { world: 'world-meadow' } }));
});

test('Sprüche', () => {
  for (const kind of ['hello', 'right', 'wrong', 'close', 'done', 'back', 'sleep']) {
    assert.ok(G.line(kind, 'Bo', () => 0).length > 2);
    assert.ok(!G.line(kind, 'Bo', () => 0.999).includes('{name}'));
  }
  assert.ok(G.line('hello', '<b>Bo', () => 0).includes('bBo'));
  assert.ok(!G.line('hello', '<b>Bo', () => 0).includes('<'));
});
