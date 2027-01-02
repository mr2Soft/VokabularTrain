'use strict';
const test = require('node:test');
const assert = require('node:assert');
const S = require('../js/scene.js');

function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const isSvg = s => {
  assert.ok(s.startsWith('<svg') && s.endsWith('</svg>'), 'kein SVG');
  assert.ok(!/NaN|undefined|Infinity|\[object/.test(s), 'kaputter Wert im SVG');
  assert.strictEqual((s.match(/<g[ >]/g) || []).length, (s.match(/<\/g>/g) || []).length);
};
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const isPlace = o => S.PLACES.some(p => p.thing === o.thing && p.rel === o.rel && p.base === o.base);

test('Dinge, Farben und Räume sind vollständig', () => {
  const wanted = ('cat dog ball box bed table chair sofa lamp cupboard shelf book bag bin window mirror hat phone tablet ' +
    'pencil bike pillow carpet fridge door plant pizza cake house robot').split(' ');
  assert.deepStrictEqual(Object.keys(S.THINGS), wanted);
  for (const id of wanted) {
    const t = S.THINGS[id];
    assert.ok(t.en && t.plural && t.de);
    for (const c of t.colors || []) assert.ok(S.COLORS[c], c);
    isSvg(S.item(id));
    isSvg(S.item(id, { color: 'white', size: 48 }));
  }
  assert.deepStrictEqual(Object.keys(S.COLORS), ['red', 'blue', 'green', 'yellow', 'orange', 'black', 'white', 'purple']);
  assert.deepStrictEqual(S.ROOMS.map(r => r.id),
    ['attic', 'bedroom', 'bathroom', 'living room', 'dining room', 'kitchen', 'hall', 'garden']);
});

test('PLACES: mindestens 24 Kombinationen, jede Lage mindestens dreimal, alle zeichenbar', () => {
  assert.ok(S.PLACES.length >= 24);
  for (const rel of S.RELS) assert.ok(S.PLACES.filter(p => p.rel === rel).length >= 3, rel);
  assert.strictEqual(new Set(S.PLACES.map(p => `${p.thing}|${p.rel}|${p.base}`)).size, S.PLACES.length);
  for (const p of S.PLACES) {
    assert.ok(S.THINGS[p.thing] && S.THINGS[p.base]);
    isSvg(S.place(p.thing, p.rel, p.base, { color: 'blue', baseColor: 'red' }));
    if (p.rel === 'under') assert.ok(['table', 'bed', 'chair'].includes(p.base));
  }
});

test('Zufallszimmer: wahr, eindeutig, ohne Überlappung, jedes Objekt antippbar', () => {
  const rels = new Set();
  for (let seed = 1; seed <= 600; seed++) {
    const count = 2 + (seed % 7);
    const spec = S.randomRoom(seeded(seed), { count });
    assert.strictEqual(spec.objects.length, count, `seed ${seed}`);
    assert.strictEqual(new Set(spec.objects.map(o => o.thing)).size, count);
    const used = new Set();
    for (const o of spec.objects) {
      assert.strictEqual(o.id, o.thing);
      assert.ok(o.n >= 1 && o.n <= 3);
      if (S.THINGS[o.thing].colors) assert.ok(S.THINGS[o.thing].colors.includes(o.color));
      else assert.strictEqual(o.color, null);
      if (!o.rel) continue;
      rels.add(o.rel);
      assert.ok(isPlace(o), `${o.thing} ${o.rel} ${o.base}`);
      const base = spec.objects.find(b => b.id === o.base);
      assert.ok(base && !base.rel && base.n === 1);
      assert.ok(!used.has(o.base), 'nur ein Ding je Grundding');
      used.add(o.base);
    }
    const { width, height, boxes } = S.layout(spec);
    assert.strictEqual(boxes.length, count);
    for (const a of boxes) {
      assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= width && a.y + a.h <= height, `seed ${seed}: ${a.id} ragt hinaus`);
      for (const b of boxes) {
        const oa = spec.objects.find(o => o.id === a.id), ob = spec.objects.find(o => o.id === b.id);
        if (a === b || oa.base === b.id || ob.base === a.id) continue;
        assert.ok(!overlap(a, b), `seed ${seed}: ${a.id} über ${b.id}`);
      }
    }
    const out = S.room(spec);
    isSvg(out);
    for (const o of spec.objects) assert.ok(out.includes(`data-id="${o.id}"`));
  }
  assert.strictEqual(rels.size, 6);
});

test('variant: 2 bis 4 Unterschiede, genau wie aufgeführt', () => {
  for (let seed = 1; seed <= 600; seed++) {
    const rng = seeded(seed);
    const spec = S.randomRoom(rng, { count: 3 + (seed % 5) });
    const before = JSON.stringify(spec);
    const v = S.variant(spec, rng);
    assert.strictEqual(JSON.stringify(spec), before, 'Original bleibt');
    assert.ok(v.changes.length >= 2 && v.changes.length <= 4, `seed ${seed}: ${v.changes.length}`);
    const diff = [];
    spec.objects.forEach((o, i) => {
      for (const key of ['id', 'thing', 'color', 'n', 'rel', 'base']) {
        const to = v.spec.objects[i][key];
        if (o[key] !== to) diff.push({ id: o.id, thing: o.thing, key, from: o[key], to });
      }
    });
    const sort = l => l.map(c => JSON.stringify(c)).sort();
    assert.deepStrictEqual(sort(v.changes), sort(diff));
    const boxes = S.layout(v.spec).boxes;
    for (const o of v.spec.objects) assert.ok(boxes.some(b => b.id === o.id));
    isSvg(S.room(v.spec));
  }
});

test('Personen, Gesichter und Haus', () => {
  const ids = Object.keys(S.PEOPLE);
  assert.strictEqual(ids.length, 10);
  assert.strictEqual(new Set(ids.map(i => S.PEOPLE[i].name)).size, 10);
  for (const id of ids) {
    const p = S.PEOPLE[id];
    assert.ok(['child', 'adult', 'old'].includes(p.age) && ['f', 'm'].includes(p.gender));
    isSvg(S.face(id, { size: 64 }));
  }
  const out = S.house({ highlight: 'hall', who: { kitchen: ['emma', 'cat'], garden: ['dog'] } });
  isSvg(out);
  for (const r of S.ROOMS) assert.ok(out.includes(`data-room="${r.id}"`));
  assert.ok(out.includes('data-person="emma"') && out.includes('vs-mark') && !out.includes('<text'));
  isSvg(S.house());
});

test('relation stimmt für jedes Paar beider Stammbäume', () => {
  // Zeile = from, Eintrag = "to:beziehung"; alles Nichtgenannte muss null sein.
  const expected = [
    {
      rose: 'george:partner', george: 'rose:partner',
      emma: 'rose:mum george:dad david:partner tom:brother',
      david: 'emma:partner',
      tom: 'rose:mum george:dad sara:partner emma:sister',
      sara: 'tom:partner',
      lucy: 'emma:mum david:dad ben:brother rose:grandma george:grandpa tom:uncle sara:aunt mia:cousin leo:cousin',
      ben: 'emma:mum david:dad lucy:sister rose:grandma george:grandpa tom:uncle sara:aunt mia:cousin leo:cousin',
      mia: 'sara:mum tom:dad leo:brother rose:grandma george:grandpa emma:aunt david:uncle lucy:cousin ben:cousin',
      leo: 'sara:mum tom:dad mia:sister rose:grandma george:grandpa emma:aunt david:uncle lucy:cousin ben:cousin'
    },
    {
      rose: 'george:partner', george: 'rose:partner',
      david: 'rose:mum george:dad emma:partner sara:sister',
      emma: 'david:partner',
      sara: 'rose:mum george:dad tom:partner david:brother',
      tom: 'sara:partner',
      mia: 'emma:mum david:dad leo:brother rose:grandma george:grandpa sara:aunt tom:uncle ben:cousin',
      leo: 'emma:mum david:dad mia:sister rose:grandma george:grandpa sara:aunt tom:uncle ben:cousin',
      ben: 'sara:mum tom:dad rose:grandma george:grandpa david:uncle emma:aunt mia:cousin leo:cousin'
    }
  ];
  assert.strictEqual(S.TREES.length, 2);
  S.TREES.forEach((tree, i) => {
    const ids = Object.keys(tree.people);
    assert.deepStrictEqual(ids.slice().sort(), Object.keys(expected[i]).sort());
    assert.ok(tree.people[tree.me]);
    for (const from of ids) {
      const map = Object.fromEntries(expected[i][from].split(' ').map(x => x.split(':')));
      for (const to of ids) {
        assert.strictEqual(S.relation(tree, from, to), map[to] || null, `Baum ${i}: ${from} -> ${to}`);
      }
    }
    const out = S.family(tree, { highlight: tree.me });
    isSvg(out);
    for (const id of ids) {
      assert.ok(out.includes(`data-person="${id}"`) && out.includes(`>${S.PEOPLE[id].name}</text>`));
    }
  });
});
