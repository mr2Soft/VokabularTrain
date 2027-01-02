'use strict';
const test = require('node:test');
const assert = require('node:assert');
const C = require('../js/core.js');
const S = require('../js/speak.js');
const G = require('../js/game.js');

const card = (en, extra) => Object.assign(C.makeCard('de ' + en, en, 'id-' + en), extra);

test('speakItems: höchstens 6, begonnene zuerst, keine Wortteile', () => {
  const cards = ['step-', 'great-', 'a', 'b', 'c', 'd', 'e', 'f', 'g'].map(en => card(en, { box: 0 }));
  cards.push(card('dog', { box: 1 }), card('cat', { box: 3 }));
  const items = S.speakItems(cards, { rng: C.seededRng(1) });
  assert.strictEqual(items.length, 6);
  assert.deepStrictEqual(items.slice(0, 2).map(i => i.text).sort(), ['cat', 'dog']);
  assert.ok(items.every(i => !/step|great/.test(i.text)));
  assert.deepStrictEqual(S.speakItems([card('step-')]), []);
  assert.deepStrictEqual(S.speakItems([]), []);
});

test('speakItems: Sätze ab Stufe 2, höchstens 2', () => {
  const cards = ['a', 'b', 'c', 'd'].map(en => card(en, { box: 2, sentence: 'I see ' + en + '.', translation: 'Ich sehe.' }));
  cards.push(card('e', { box: 1, sentence: 'No.' }));
  const items = S.speakItems(cards, { rng: C.seededRng(2) });
  const sentences = items.filter(i => i.kind === 'sentence');
  assert.strictEqual(sentences.length, 2);
  assert.ok(sentences.every(i => i.card.box >= 2 && i.text === i.card.sentence && i.de === 'Ich sehe.'));
  assert.ok(S.speakItems(cards, { sentences: false }).every(i => i.kind === 'word'));
});

test('soundTip', () => {
  assert.match(S.soundTip('mother'), /th/);
  assert.match(S.soundTip('water'), /Lippen rund/);
  assert.match(S.soundTip('very'), /Unterlippe/);
  assert.match(S.soundTip('red'), /nicht rollen/);
  assert.match(S.soundTip('write'), /stumm/);
  assert.strictEqual(S.soundTip('grandpa', 'd wird nicht gesprochen'), 'd wird nicht gesprochen');
  assert.strictEqual(S.soundTip('dog', 'nur ein Hinweis'), '');
});

test('recordSpoken ändert nur card.spoken', () => {
  const c = card('dog', { box: 2, due: '2027-01-05', score: 1, right: 3, wrong: 1 });
  const before = JSON.stringify(c);
  const now = new Date(2027, 0, 2, 12).getTime();
  S.recordSpoken(c, 'good', now);
  assert.deepStrictEqual(S.recordSpoken(c, 'again', now), { n: 2, last: 'again', day: '2027-01-02' });
  delete c.spoken;
  assert.strictEqual(JSON.stringify(c), before);
});

test('Zähler und Abzeichen fürs Sprechen', () => {
  const g = G.ensure({ stars: 3 });
  assert.strictEqual(g.spoken, 0);
  assert.deepStrictEqual(G.checkBadges(g, { spoken: 10 }).map(b => b.id), ['spoken10']);
  assert.deepStrictEqual(G.checkBadges(g, { spoken: 50 }).map(b => b.id), ['spoken50']);
});

test('MIME-Wahl und Fehlerarten', () => {
  assert.strictEqual(S.pickMime(t => t === 'audio/mp4'), 'audio/mp4');
  assert.strictEqual(S.pickMime(() => false), '');
  assert.strictEqual(S.errorKind({ name: 'NotAllowedError' }), 'denied');
  assert.strictEqual(S.errorKind({ name: 'NotFoundError' }), 'nomic');
  assert.strictEqual(S.errorKind(new Error('x')), 'failed');
});

// ---------- Recorder mit nachgebautem Browser ----------

function fakeEnv() {
  const env = { stopped: 0, made: [], revoked: [] };
  const stream = { getTracks: () => [{ stop: () => env.stopped++ }] };
  class MR {
    static isTypeSupported() { return true; }
    constructor() { this.state = 'inactive'; }
    start() { this.state = 'recording'; setImmediate(() => this.onstart()); }
    stop() {
      this.state = 'inactive';
      setImmediate(() => { this.ondataavailable({ data: new Blob(['ton']) }); this.onstop(); });
    }
  }
  Object.assign(env, {
    MediaRecorder: MR, Blob,
    URL: { createObjectURL: () => { env.made.push('blob:' + env.made.length); return env.made[env.made.length - 1]; }, revokeObjectURL: u => env.revoked.push(u) },
    navigator: { mediaDevices: { getUserMedia: () => Promise.resolve(stream) } },
    stream
  });
  return env;
}

test('Recorder: Aufnahme gibt das Mikrofon frei und widerruft die URL', async () => {
  const env = fakeEnv();
  const r = S.createRecorder({ env, minMs: 0 });
  assert.deepStrictEqual(await r.start(), { ok: true });
  assert.deepStrictEqual(await r.start(), { cancelled: true });
  const result = await r.stop();
  assert.strictEqual(result.url, 'blob:0');
  assert.strictEqual(env.stopped, 1);
  r.dispose();
  assert.deepStrictEqual(env.revoked, ['blob:0']);
});

test('Recorder: zu kurz ergibt null, Zeitgrenze stoppt selbst', async () => {
  const env = fakeEnv();
  const short = S.createRecorder({ env });
  await short.start();
  assert.strictEqual(await short.stop(), null);
  const auto = S.createRecorder({ env, minMs: 0, maxMs: 20 });
  const result = await new Promise(resolve => auto.start({ ended: resolve }));
  assert.ok(result.url);
  assert.strictEqual(env.stopped, 2);
});

test('Recorder: verlassen, während die Erlaubnis offen ist', async () => {
  const env = fakeEnv();
  let allow;
  env.navigator.mediaDevices.getUserMedia = () => new Promise(resolve => { allow = resolve; });
  const r = S.createRecorder({ env });
  const p = r.start();
  r.dispose();
  allow(env.stream);
  assert.deepStrictEqual(await p, { cancelled: true });
  assert.strictEqual(env.stopped, 1);
});

test('Recorder: abgelehnt, nicht unterstützt, unsichere Adresse', async () => {
  const env = fakeEnv();
  env.navigator.mediaDevices.getUserMedia = () => Promise.reject(Object.assign(new Error(), { name: 'NotAllowedError' }));
  const r = S.createRecorder({ env });
  assert.deepStrictEqual(await r.start(), { error: 'denied' });
  assert.strictEqual(r.blocked, 'denied');
  assert.strictEqual(S.createRecorder({ env: {} }).blocked, 'nosupport');
  assert.strictEqual(S.createRecorder({ env: Object.assign(fakeEnv(), { isSecureContext: false }) }).blocked, 'insecure');
});
