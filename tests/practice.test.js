const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/practice.js');
const S = require('../js/scene.js');
const C = require('../js/core.js');

const rngOf = seed => {
  let a = seed * 2654435761 >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const SEEDS = 150;
const IDS = P.TOPICS.map(t => t.id).filter(id => id !== 'me');
const norm = P.normalizeAnswer;
const bare = s => s.replace(/[.?!]$/, '');

function checkOptions(t, options, index, where) {
  assert.ok(options.length >= 2, where);
  assert.equal(new Set(options.map(norm)).size, options.length, where + ' Optionen doppelt: ' + options);
  assert.ok(index >= 0 && index < options.length, where);
}

function checkTiles(tiles, answer, where) {
  const words = bare(answer).split(' ');
  assert.deepEqual(tiles.slice().sort(), words.slice().sort(), where);
  assert.notEqual(tiles.join(' '), words.join(' '), where + ' Kacheln schon sortiert');
}

function checkTask(t, where) {
  assert.ok(t.ask && t.why && t.hint, where + ' ohne ask/why/hint');
  assert.ok(t.why.length <= 90, where + ' why zu lang: ' + t.why);
  assert.doesNotMatch(JSON.stringify([t.ask, t.text, t.say, t.options, t.answer, t.full, t.hint, t.why, t.pairs, t.turns]), /undefined|null"|NaN|\[object/, where);
  for (const s of [t.svg, t.svg2, t.faces].concat(t.optionSvgs || [])) {
    if (s !== undefined) assert.match(s, /^(<svg.*<\/svg>)+$/s, where);
  }
  if (t.type === 'choice') {
    checkOptions(t, t.options, t.correctIndex, where);
    assert.equal(t.options[t.correctIndex], t.answer, where);
    assert.ok(P.accepts(t, t.answer), where);
    t.options.forEach((o, i) => { if (i !== t.correctIndex) assert.notEqual(norm(o), norm(t.answer), where); });
    if (t.optionSvgs) assert.equal(new Set(t.optionSvgs).size, t.options.length, where);
  } else if (t.type === 'type') {
    assert.ok(P.accepts(t, t.answer), where);
    (t.accept || []).forEach(a => assert.ok(P.accepts(t, a), where));
    (t.wrong || []).forEach(w => {
      assert.ok(!P.accepts(t, w), where + ' falsche Antwort gilt: ' + w);
      assert.ok(!P.isClose(t, w), where);
    });
    assert.ok(t.answer.split(' ').length <= 6, where + ' zu lang: ' + t.answer);
  } else if (t.type === 'build') {
    checkTiles(t.tiles, t.answer, where);
    assert.ok(P.accepts(t, t.answer), where);
    assert.ok(P.accepts(t, t.tiles.slice().sort().join(' ')) === false || norm(t.tiles.slice().sort().join(' ')) === norm(t.answer), where);
    assert.ok(t.tiles.length >= 2 && t.tiles.length <= 7, where);
  } else if (t.type === 'match') {
    assert.equal(t.pairs.length, 4, where);
    assert.equal(new Set(t.pairs.map(p => p[0])).size, 4, where);
    assert.equal(new Set(t.pairs.map(p => p[1])).size, 4, where);
  } else if (t.type === 'tap') {
    const hits = t.svg.split(t.target.attr + '="' + t.target.value + '"').length - 1;
    assert.ok(hits >= 1, where + ' Ziel fehlt');
  } else if (t.type === 'dialog') {
    assert.ok(t.turns.length >= 1, where);
    t.turns.forEach(turn => {
      assert.ok(turn.line && turn.de && turn.why && turn.why.length <= 90, where);
      if (turn.tiles) checkTiles(turn.tiles, turn.answer, where);
      else {
        checkOptions(t, turn.options, turn.correctIndex, where);
        assert.equal(turn.options[turn.correctIndex], turn.answer, where);
      }
      assert.ok(P.accepts(turn, turn.answer), where);
    });
  } else {
    assert.fail(where + ' unbekannter Typ ' + t.type);
  }
}

test('Themen in der Reihenfolge des Konzepts', () => {
  assert.deepEqual(P.TOPICS.map(t => t.id),
    ['be', 'not', 'where', 'there', 'wh', 'order', 'talk', 'family', 'house', 'have', 'verbs', 'plural', 'poss', 'listen', 'me']);
  P.TOPICS.forEach(t => assert.ok(t.title && t.can && t.icon && t.rule.text && t.rule.examples.length === 2, t.id));
});

test('Jedes Thema, viele Seeds: Anzahl und gültige Aufgaben', () => {
  for (const id of IDS) {
    for (let seed = 1; seed <= SEEDS; seed++) {
      for (const canSpeak of [true, false]) {
        const list = P.tasks(id, { rng: rngOf(seed), canSpeak });
        assert.equal(list.length, id === 'talk' ? 3 : 8, id + ' ' + seed);
        list.forEach((t, i) => { assert.equal(t.topic, id); checkTask(t, `${id} seed ${seed} #${i}`); });
      }
    }
  }
  assert.deepEqual(P.tasks('me'), []);
});

test('Erst antippen, später bauen oder schreiben', () => {
  for (const id of ['be', 'not', 'where', 'there', 'wh', 'order', 'have', 'verbs', 'plural', 'poss', 'family', 'house']) {
    const list = P.tasks(id, { rng: rngOf(3) });
    assert.ok(['choice', 'tap'].includes(list[0].type), id);
    assert.ok(list.slice(-2).some(t => t.type === 'type' || t.type === 'build'), id);
  }
});

test('Textvorrat: mindestens 24 Einträge, keine doppelten', () => {
  const D = P.DATA;
  const sizes = {
    be: D.BE_GAPS.length + D.BE_QUESTIONS.length + D.BE_SHORTS.length, not: D.NOT_ITEMS.length, wh: D.WH_ITEMS.length,
    order: D.ORDER_ITEMS.length, have: D.HAVE_ITEMS.length, verbs: D.VERB_GAPS.length + D.VERB_QUESTIONS.length + D.VERB_SHORTS.length,
    plural: D.PLURAL_ITEMS.length, poss: D.POSS_ITEMS.length
  };
  for (const [k, n] of Object.entries(sizes)) assert.ok(n >= 24, k + ' ' + n);
  for (const [k, list] of Object.entries(D)) {
    if (k !== 'DIALOGS') assert.equal(new Set(list.map(i => JSON.stringify(i.slice(0, 3)))).size, list.length, k);
  }
  assert.equal(D.DIALOGS.length, 6);
  D.DIALOGS.forEach(d => assert.ok(d.lines.length >= 4 && d.lines.length <= 6, d.id));
});

test('Regeln in den Textlisten stimmen', () => {
  const D = P.DATA;
  D.HAVE_ITEMS.forEach(([s, a]) => {
    const single = /^(She|He|It|Tom|Lena|My (mum|dad|grandma)|His uncle|Her sister|Our flat|The (house|kitchen)) /.test(s);
    assert.equal(a, single ? 'has' : 'have', s);
  });
  D.NOT_ITEMS.forEach(([w, f]) => assert.equal(norm(f).replace(/\bnot /, ''), norm(w), w));
  D.ORDER_ITEMS.forEach(([q, , alt]) => (alt || []).forEach(a =>
    assert.deepEqual(bare(a).toLowerCase().split(' ').sort(), bare(q).toLowerCase().split(' ').sort())));
});

test('Lang- und Kurzformen gelten beide', () => {
  const t = answer => ({ type: 'type', answer });
  const pairs = [['It isn’t a big dog.', 'it is not a big dog'], ['It isn’t a big dog.', "It's not a big dog!"],
    ['I’m not a cat.', 'I am not a cat'], ['You aren’t late.', "you're not late"], ['No, she doesn’t.', 'No she does not'],
    ['There’s a lamp.', 'There is a lamp'], ['She’s my aunt.', 'she is my aunt'], ['Yes, let’s!', 'yes let us']];
  for (const [a, b] of pairs) {
    assert.ok(P.accepts(t(a), b), a + ' / ' + b);
    assert.ok(P.accepts(t(b), a), b + ' / ' + a);
  }
  assert.ok(P.accepts(t('isn’t'), "ISN'T"));
  assert.ok(P.accepts(t('isn’t'), 'isn´t'));
  assert.ok(!P.accepts(t('It isn’t cold.'), 'It is cold.'));
  assert.ok(!P.accepts(t('has'), 'have'));
  assert.ok(!P.accepts(t('has'), ''));
});

test('Knapp daneben: ein Buchstabe, aber nicht die typische falsche Form', () => {
  assert.ok(P.isClose({ answer: 'boxes' }, 'boxez'));
  assert.ok(P.isClose({ answer: 'behind' }, 'behnid'));
  assert.ok(!P.isClose({ answer: 'lives', wrong: ['live'] }, 'live'));
  assert.ok(!P.isClose({ answer: 'has', wrong: ['have'] }, 'hos'));
  assert.ok(!P.isClose({ answer: 'boxes' }, 'boxes'));
});

const attr = (svg, re) => (svg.match(re) || []).slice(1);
const labels = svg => attr(svg, /aria-label="([^"]*)"/)[0];

test('Bilder passen zum Text', () => {
  for (let seed = 1; seed <= SEEDS; seed++) {
    for (const t of P.tasks('where', { rng: rngOf(seed) })) {
      const m = labels(t.svg).match(/^(?:\w+ )?(\w+) (on|under|in|behind|next to|in front of) the (\w+)$/);
      assert.ok(m, labels(t.svg));
      assert.match(t.full, new RegExp(`(The ${m[1]} is|It’s) ${m[2]} the ${m[3]}\\.`), t.full);
    }
    for (const t of P.tasks('not', { rng: rngOf(seed) }).filter(x => x.svg)) {
      const shown = labels(t.svg);                     // z. B. "blue ball"
      const claim = t.text.replace(/^This is an? |\.$/g, '');
      if (t.small) assert.equal('big ' + shown.split(' ').pop(), claim);
      else assert.notEqual(shown, claim);
    }
    for (const t of P.tasks('there', { rng: rngOf(seed) })) {
      const things = s => labels(s).replace('room: ', '').split(', ').map(x => x.split(' ').pop());
      const word = t.full.replace(/^(In B there|There) (is|are) /, '');
      if (!/^In B the /.test(t.full)) {
        const noun = word.replace(/\.$/, '').split(' ').pop();
        const thing = Object.keys(S.THINGS).find(k => S.THINGS[k].en === noun || S.THINGS[k].plural === noun);
        assert.ok(things(t.svg2 || t.svg).includes(thing), t.full);
      }
      if (t.options && /^There/.test(t.answer)) {
        const truth = t.options.filter(o => o === t.full);
        assert.equal(truth.length, 1);
      }
    }
    for (const t of P.tasks('listen', { rng: rngOf(seed) })) {
      if (t.type === 'tap') {
        assert.ok(t.say.includes(t.answer) || t.say.includes(S.THINGS[t.target.value].plural), t.say);
      } else {
        const picture = t.optionSvgs[t.correctIndex];
        const shown = [...picture.matchAll(/aria-label="([^"]*)"/g)].map(m => m[1]);
        shown.forEach(x => assert.ok(t.say.includes(x), t.say + ' / ' + x));
        t.optionSvgs.forEach((svg, i) => {
          const other = [...svg.matchAll(/aria-label="([^"]*)"/g)].map(m => m[1]);
          if (i !== t.correctIndex) assert.ok(other.some(x => !t.say.includes(x)), t.say + ' passt auch: ' + other);
        });
      }
    }
    for (const t of P.tasks('family', { rng: rngOf(seed) })) {
      assert.match(t.full, /my (mum|dad|sister|brother|grandma|grandpa|aunt|uncle|cousin)\.$/);
    }
  }
});

test('Unit-Check: 14 Themen, je eine Aufgabe', () => {
  const seen = new Set();
  for (let seed = 1; seed <= SEEDS; seed++) {
    const list = P.check({ rng: rngOf(seed), canSpeak: seed % 2 === 0 });
    assert.equal(list.length, 14);
    assert.deepEqual(list.map(t => t.topic), IDS);
    list.forEach(t => { checkTask(t, 'check ' + seed + ' ' + t.topic); seen.add(t.type); });
  }
  assert.ok(['choice', 'type', 'build', 'tap', 'dialog'].every(x => seen.has(x)), [...seen].join());
});

test('Fortschritt: speichern, Stufen und Vorschlag; Vokabeln bleiben unberührt', () => {
  const cards = [{ id: 1, box: 2 }];
  const state = { cards, history: {} };
  assert.equal(P.status(state).length, 15);
  assert.equal(P.suggest(state), 'be');
  P.record(state, 'be', 7, 8, Date.now());
  assert.deepEqual(state.practice.be, { rounds: 1, right: 7, total: 8, best: 88, last: C.dayKey(Date.now()) });
  P.record(state, 'be', 2, 8, Date.now());
  assert.equal(state.practice.be.best, 88);
  P.record(state, 'not', 3, 8, Date.now());
  P.record(state, 'me');
  assert.deepEqual(state.practice.me, { rounds: 1 });
  const s = Object.fromEntries(P.status(state).map(x => [x.id, x.level]));
  assert.equal(s.be, 'good');
  assert.equal(s.not, 'started');
  assert.equal(s.me, 'good');
  assert.equal(s.where, 'new');
  assert.equal(P.suggest(state), 'where');
  assert.deepEqual(state.cards, cards);
  assert.deepEqual(state.history, {});
});

test('Mein Zuhause: 5 bis 6 Sätze aus den Bausteinen', () => {
  const full = P.meSentences({ home: 'flat', rooms: 'four', people: ['brother', 'mum'], room: 'share', pet: 'none', favourite: 'kitchen' });
  assert.deepEqual(full.map(x => x[0]), ['I live in a flat.', 'Our flat has four rooms.', 'I live with my mum and my brother.',
    'I share my room.', 'I don’t have a pet.', 'My favourite room is the kitchen.']);
  assert.equal(full[2][1], 'Ich wohne mit Mama und Bruder.');
  for (const block of P.ME_BLOCKS) {
    for (const [v] of block.options) {
      const sel = { home: 'house', rooms: 'two', people: ['dad'], room: 'own', pet: 'cat', favourite: 'attic' };
      sel[block.id] = block.multi ? [v] : v;
      const out = P.meSentences(sel);
      assert.equal(out.length, 6);
      out.forEach(([en, de]) => assert.doesNotMatch(en + de, /undefined/));
    }
  }
});
