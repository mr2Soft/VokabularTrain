/*
 * Lernstand sichern und zurückholen (ohne DOM, testbar mit Node).
 * unpack() baut den Stand aus lauter geprüften Feldern neu auf: Unbekanntes fällt weg, nichts wird ausgeführt.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VocabBackup = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const APP = 'vokabeltrainer';
  const VERSION = 1;
  const MAX_TEXT = 8 * 1024 * 1024;
  const MAX_CARDS = 20000;
  const MAX_HISTORY = 10000;
  const BAD_KEYS = ['__proto__', 'constructor', 'prototype'];

  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : undefined);
  const num = (v, min, max) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : undefined);
  const int = (v, min, max) => { const n = num(v, min, max); return n === undefined ? undefined : Math.round(n); };
  const bool = v => (typeof v === 'boolean' ? v : undefined);
  const day = v => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
  const dayOrNull = v => (v === null ? null : day(v));
  const oneOf = (...list) => v => (list.includes(v) ? v : undefined);
  const count = v => int(v, 0, 1e9);
  const safeKey = k => typeof k === 'string' && k.length > 0 && k.length <= 100 && !BAD_KEYS.includes(k);

  /** Nur die Felder aus rules, und nur wenn gültig. */
  function pick(src, rules) {
    const out = {};
    if (!isObj(src)) return out;
    for (const key of Object.keys(rules)) {
      if (!Object.prototype.hasOwnProperty.call(src, key)) continue;
      const v = rules[key](src[key]);
      if (v !== undefined) out[key] = v;
    }
    return out;
  }
  const obj = rules => v => (isObj(v) ? pick(v, rules) : undefined);
  const list = (rule, max) => v => (Array.isArray(v)
    ? v.slice(0, max).map(rule).filter(x => x !== undefined) : undefined);
  /** Objekt mit freien Schlüsseln (z. B. Übungs-IDs). */
  const map = (rule, max) => v => {
    if (!isObj(v)) return undefined;
    const out = {};
    Object.keys(v).filter(safeKey).slice(0, max).forEach(k => {
      const x = rule(v[k]);
      if (x !== undefined) out[k] = x;
    });
    return out;
  };

  const short = v => str(v, 100);
  const nullable = v => (v === null ? null : short(v));

  const CARD = {
    id: short, de: v => str(v, 300), en: v => str(v, 300), info: v => str(v, 1000),
    year: v => (v === null ? null : int(v, 1, 13)), lesson: short,
    score: v => num(v, -5, 5), right: count, wrong: count,
    box: v => int(v, 0, 5), due: dayOrNull, started: day, graded: day, slip: day, hit: day,
    sentence: v => str(v, 500), translation: v => str(v, 500), emoji: v => str(v, 32),
    spoken: obj({ n: count, last: oneOf('good', 'almost', 'again'), day })
  };

  function cleanCards(v) {
    const ids = new Set();
    const out = [];
    for (const raw of v.slice(0, MAX_CARDS)) {
      const c = pick(raw, CARD);
      if (!c.de || !c.de.trim() || !c.en || !c.en.trim()) continue;
      if (!c.id || ids.has(c.id)) {
        let n = out.length;
        while (ids.has('r' + n)) n++;
        c.id = 'r' + n;
      }
      ids.add(c.id);
      for (const f of ['score', 'right', 'wrong']) if (c[f] === undefined) c[f] = 0;
      out.push(c);
    }
    return out;
  }

  const HISTORY = { t: v => num(v, 0, 1e15), id: short, de: v => str(v, 300), en: v => str(v, 300), ok: bool, src: v => str(v, 20) };

  const strings = list(short, 2000);
  const STATE = {
    history: v => (Array.isArray(v)
      ? list(obj(HISTORY), MAX_HISTORY)(v.slice(-MAX_HISTORY)).filter(e => e.t !== undefined && e.id !== undefined)
      : undefined),
    settings: obj({
      mode: oneOf('self', 'type', 'choice'), direction: oneOf('de-en', 'en-de', 'mix'),
      timer: oneOf(0, 5, 10), size: oneOf('short', 'normal', 'long'), sound: bool,
      filter: v => (v === null ? null : obj({ years: strings, lessons: strings, seenLessons: strings })(v))
    }),
    game: obj({
      name: v => { const s = str(v, 20); return s === undefined ? undefined : s.replace(/[<>&"]/g, ''); },
      stars: count, earned: count, owned: list(short, 500),
      worn: obj({ color: nullable, hat: nullable, extra: nullable, world: nullable }),
      days: list(day, 20000), free: obj({ day: v => (v === '' ? '' : day(v)), count }),
      badges: map(v => num(v, 0, 1e15), 500), tamed: count, spoken: count
    }),
    bundles: map(obj({ added: count, updated: count, enriched: count, at: v => num(v, 0, 1e15) }), 500),
    tests: list(v => {
      const t = pick(v, {
        id: short, title: s => str(s, 40), date: day, lessons: list(short, 200),
        from: day, goal0: count, total0: count, note: bool
      });
      return t.id && t.date && t.lessons ? Object.assign({ title: 'Klassenarbeit' }, t) : undefined;
    }, 100),
    goal: obj({
      days: v => int(v, 0, 7), reward: v => str(v, 40),
      weeks: v => {
        const weeks = map(obj({ reached: bool, redeemed: bool, reward: s => str(s, 40) }), 1000)(v);
        if (weeks) Object.keys(weeks).forEach(k => { if (!day(k)) delete weeks[k]; });
        return weeks;
      }
    }),
    practice: map(obj({ rounds: count, right: count, total: count, best: v => num(v, 0, 100), last: day }), 200),
    stories: map(obj({
      read: v => (typeof v === 'boolean' ? v : count(v)), best: v => num(v, 0, 100), last: day
    }), 200),
    lastBackup: day
  };

  function pack(state, now) {
    return JSON.stringify({ app: APP, version: VERSION, createdAt: now == null ? Date.now() : now, state });
  }

  function infoOf(state, createdAt) {
    const game = state.game || {};
    return {
      cards: state.cards.length,
      days: (game.days || []).length,
      stars: game.stars || 0,
      createdAt
    };
  }

  function unpack(text) {
    const fail = error => ({ ok: false, state: null, info: null, error });
    try {
      if (typeof text !== 'string' || !text.trim()) return fail('Die Datei ist leer.');
      if (text.length > MAX_TEXT) return fail('Die Datei ist zu groß für eine Sicherung.');
      let data;
      try { data = JSON.parse(text.replace(/^\uFEFF/, '')); } catch (e) {
        return fail('Das ist keine Sicherungsdatei (nicht lesbar).');
      }
      if (!isObj(data) || data.app !== APP || !isObj(data.state) || !Array.isArray(data.state.cards)) {
        return fail('Das ist keine Sicherung vom Vokabeltrainer.');
      }
      if (data.version !== VERSION) return fail('Diese Sicherung stammt von einer anderen App-Version.');
      const state = Object.assign({ cards: cleanCards(data.state.cards) }, pick(data.state, STATE));
      if (data.state.cards.length && !state.cards.length) return fail('In der Datei ist kein lesbares Wort.');
      const createdAt = num(data.createdAt, 0, 8e15);
      return { ok: true, state, info: infoOf(state, createdAt === undefined ? null : createdAt), error: '' };
    } catch (e) {
      return fail('Die Datei ließ sich nicht lesen.');
    }
  }

  // ---------- Spielstand als Text (Zwischenablage, WhatsApp) ----------
  // Aufbau: Hinweiszeile, dann VT1z:<gzip, base64>:ENDE (VT1j = ungepackt, für alte Browser).
  // Drumherum darf alles stehen (Name und Uhrzeit aus WhatsApp), Umbrüche im Block stören nicht.
  const MAX_CHARS = 60000;    // WhatsApp nimmt gut 65.000 Zeichen je Nachricht

  function toBase64(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    return btoa(s);
  }
  const fromBase64 = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));

  async function gzip(text) {
    return new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
  }
  async function gunzip(bytes) {
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    const decoder = new TextDecoder();
    let out = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return out + decoder.decode();
      out += decoder.decode(value, { stream: true });
      if (out.length > MAX_TEXT) { reader.cancel().catch(() => {}); throw new Error('zu groß'); }
    }
  }

  async function encode(json) {
    if (typeof CompressionStream === 'function') return 'VT1z:' + toBase64(await gzip(json)) + ':ENDE';
    return 'VT1j:' + toBase64(new TextEncoder().encode(json)) + ':ENDE';
  }

  /**
   * Spielstand als Text -> { text, dropped }. Passt er nicht in eine Nachricht, fehlen die ältesten Antworten
   * (dropped = wie viele); Wörter und Lernstufen sind immer vollständig.
   */
  async function packText(state, now, limit) {
    const max = limit || MAX_CHARS;
    const all = Array.isArray(state.history) ? state.history : [];
    let keep = all.length;
    for (;;) {
      const part = keep < all.length ? Object.assign({}, state, { history: keep ? all.slice(-keep) : [] }) : state;
      const block = await encode(pack(part, now));
      if (block.length <= max || !keep) {
        return { text: 'Vokabeltrainer-Spielstand. Ganzen Text kopieren, in der App: Eltern, Sicherung, Spielstand einfügen.\n\n' + block,
          dropped: all.length - keep };
      }
      keep = keep > 50 ? Math.floor(keep * 0.8) : 0;
    }
  }

  /** Wie unpack, versteht aber auch den Text aus packText. */
  async function unpackText(text) {
    const fail = error => ({ ok: false, state: null, info: null, error });
    if (typeof text !== 'string' || !text.trim()) return fail('Da ist noch kein Text.');
    if (text.length > MAX_TEXT) return fail('Der Text ist zu lang für einen Spielstand.');
    const start = text.search(/VT1[zj]:/);
    if (start < 0) {
      return text.trim().startsWith('{') ? unpack(text.trim()) : fail('Das ist kein Spielstand vom Vokabeltrainer.');
    }
    const end = text.indexOf(':ENDE', start);
    if (end < 0) return fail('Der Spielstand ist nicht vollständig. Bitte die ganze Nachricht kopieren.');
    try {
      const bytes = fromBase64(text.slice(start + 5, end).replace(/[^A-Za-z0-9+/=]/g, ''));
      if (text[start + 3] === 'z' && typeof DecompressionStream !== 'function') {
        return fail('Dieser Browser ist zu alt für den Spielstand als Text. Bitte die Datei benutzen.');
      }
      return unpack(text[start + 3] === 'z' ? await gunzip(bytes) : new TextDecoder().decode(bytes));
    } catch (e) {
      return fail('Der Spielstand ist beschädigt. Bitte die ganze Nachricht noch einmal kopieren.');
    }
  }

  return { pack, unpack, packText, unpackText, MAX_TEXT, VERSION };
});
