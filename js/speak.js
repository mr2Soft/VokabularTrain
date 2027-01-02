/*
 * Sprechen mit Selbstkontrolle: Hören, aufnehmen, vergleichen, selbst einschätzen.
 * Oben die reine Logik (testbar mit Node), dann der Recorder, darunter die Oberfläche (css/app.css).
 * Aufnahmen bleiben nur im Arbeitsspeicher, werden nie gespeichert und nie verschickt.
 * Im Browser nach core.js und learn.js laden.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./core.js'), require('./learn.js'));
  } else {
    root.VocabSpeak = factory(root.VocabCore, root.VocabLearn);
  }
})(typeof self !== 'undefined' ? self : this, function (C, L) {
  'use strict';

  const ITEM_COUNT = 6;
  const MAX_SENTENCES = 2;
  const SENTENCE_BOX = 2;     // ganze Sätze erst, wenn das Wort schon etwas sitzt
  const MAX_MS = 8000;
  const MIN_MS = 400;         // kürzer ist ein versehentlicher Doppeltipp
  const SILENCE = 0.002;      // nur ein totes Mikrofon zählt als still; leise Kinderstimmen nicht verwerfen
  const SLOW_RATE = 0.55;
  const RATINGS = [
    { id: 'good', icon: '😀', label: 'Klingt gut' },
    { id: 'almost', icon: '🙂', label: 'Fast' },
    { id: 'again', icon: '💪', label: 'Übe ich nochmal' }
  ];

  // =====================================================================
  // Reine Logik
  // =====================================================================

  /** Sprechbare Form eines Wortes; '' für Wortteile wie "step-". */
  function spokenWord(card) {
    const plain = C.normalize(String(card.en || '').replace(/\([^()]*\)/g, ' '));
    const first = (plain.split(/ oder |\/|, /)[0] || '').trim();
    if (/^-|-$/.test(first)) return '';
    const text = L.typeTarget(card);
    return /[a-z]/i.test(text) ? text : '';
  }

  /**
   * Übungsrunde: höchstens `count` Einträge { card, text, kind: 'word'|'sentence', de }.
   * Begonnene Wörter zuerst. sentences = höchstens so viele ganze Sätze (false: keine).
   */
  function speakItems(cards, opts) {
    const o = opts || {};
    const rng = o.rng || Math.random;
    const count = o.count || ITEM_COUNT;
    let sentences = o.sentences === false ? 0 : typeof o.sentences === 'number' ? o.sentences : MAX_SENTENCES;
    const started = c => (c.box || 0) > 0;
    const ordered = C.shuffle(cards.filter(started), rng).concat(C.shuffle(cards.filter(c => !started(c)), rng));
    const seen = new Set();
    const out = [];
    for (const card of ordered) {
      if (out.length >= count) break;
      const word = spokenWord(card);
      if (!word || seen.has(word.toLowerCase())) continue;
      seen.add(word.toLowerCase());
      const sentence = C.normalize(card.sentence);
      if (sentences > 0 && sentence && (card.box || 0) >= SENTENCE_BOX) {
        sentences--;
        out.push({ card, text: sentence, kind: 'sentence', de: card.translation || card.de });
      } else {
        out.push({ card, text: word, kind: 'word', de: card.de });
      }
    }
    return out;
  }

  // Reihenfolge = Vorrang. Zuerst die Besonderheiten, dann die typischen deutschen Stolperlaute.
  const TIPS = [
    [/\bkn/, 'Das k am Anfang bleibt stumm.'],
    [/\bwr/, 'Das w vor dem r bleibt stumm.'],
    [/\b(who|whose|whole)\b/, '„wh“ klingt hier wie h.'],
    [/\btwo\b|\banswer/, 'Das w bleibt stumm.'],
    [/\b(walk|talk|half|could|should|would)/, 'Das l bleibt stumm.'],
    [/\b(listen|castle|christmas)/, 'Das t bleibt stumm.'],
    [/\bisland/, 'Das s bleibt stumm.'],
    [/\bhour/, 'Das h am Anfang bleibt stumm.'],
    [/igh/, 'Das „gh“ bleibt stumm.'],
    [/mb\b/, 'Das b am Ende bleibt stumm.'],
    [/th/, '„th“: Zungenspitze leicht an die oberen Zähne, dann pusten.'],
    [/\bw/, '„w“: Lippen rund machen, wie bei einem kurzen u.'],
    [/v/, '„v“: Obere Zähne auf die Unterlippe, wie beim deutschen w.'],
    [/\br|[bcdfgkpt]r/, '„r“: Zunge nach hinten biegen, nicht rollen.']
  ];

  /** Kurzer deutscher Aussprache-Tipp oder ''. Ein Hinweis aus den Wortangaben geht vor. */
  function soundTip(text, info) {
    const own = String(info || '').split('|').map(s => s.trim())
      .find(s => /gesprochen|stumm|aussprache|sprich|betont/i.test(s));
    if (own) return own;
    const t = String(text || '').toLowerCase();
    const hit = TIPS.find(([re]) => re.test(t));
    return hit ? hit[1] : '';
  }

  /** Merkt sich eine Sprechübung an der Karte. Lernstufe und Statistik bleiben unberührt. */
  function recordSpoken(card, rating, now) {
    const old = card.spoken && typeof card.spoken === 'object' ? card.spoken : {};
    card.spoken = {
      n: (Number(old.n) || 0) + 1,
      last: RATINGS.some(r => r.id === rating) ? rating : 'again',
      day: C.dayKey(now == null ? Date.now() : now)
    };
    return card.spoken;
  }

  const MIME_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];

  function pickMime(isSupported) {
    return (isSupported && MIME_TYPES.find(t => isSupported(t))) || '';
  }

  function errorKind(err) {
    const name = (err && err.name) || '';
    if (/NotAllowed|Security|PermissionDenied/.test(name)) return 'denied';
    if (/NotFound|DevicesNotFound|Overconstrained/.test(name)) return 'nomic';
    return 'failed';
  }

  // =====================================================================
  // Recorder
  // =====================================================================

  /**
   * { supported, blocked, start(hooks), stop(), play(), stopPlayback(), dispose() }
   * blocked: '' oder warum gar nicht aufgenommen werden kann ('insecure'|'nosupport'|'denied'|'nomic').
   * start -> Promise { ok } | { error } | { cancelled }; ok erst, wenn wirklich aufgenommen wird.
   * hooks.level(0..1) während der Aufnahme, hooks.ended(result) wenn sie fertig ist (auch von selbst).
   * stop -> Promise { url, ms } | null (zu kurz, leer oder still).
   * dispose verwirft alles (Mikrofon frei, Blob-URL widerrufen); der Recorder bleibt benutzbar.
   * opts.env: Ersatz für window (Tests).
   */
  function createRecorder(opts) {
    const o = opts || {};
    const w = o.env || (typeof window !== 'undefined' ? window : {});
    const doc = w.document;
    const maxMs = o.maxMs || MAX_MS;
    const minMs = o.minMs == null ? MIN_MS : o.minMs;
    const media = w.navigator && w.navigator.mediaDevices;
    const MR = w.MediaRecorder;
    const reason = w.isSecureContext === false ? 'insecure'
      : (!media || !media.getUserMedia || !MR || !w.URL || !w.Blob) ? 'nosupport' : '';

    let gen = 0;          // jede neue Aufnahme und jedes Verwerfen zählt hoch; Verspätetes wird ignoriert
    let pending = false;  // wartet auf das Mikrofon
    let session = null;   // laufende Aufnahme
    let url = '';
    let length = 0;
    let player = null;
    let playDone = null;

    const release = stream => { if (stream) stream.getTracks().forEach(t => t.stop()); };
    const closeAudio = ac => {
      if (!ac) return;
      try { const p = ac.close(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* schon zu */ }
    };

    function dropUrl() {
      if (url) w.URL.revokeObjectURL(url);
      url = '';
      length = 0;
    }

    function stopPlayback() {
      if (player) { try { player.pause(); } catch (e) { /* egal */ } }
      player = null;
      const done = playDone;
      playDone = null;
      if (done) done();
    }

    const onHidden = () => { if (doc.hidden) stop(); };
    const onPageHide = () => stop();
    function watch(on) {
      const fn = on ? 'addEventListener' : 'removeEventListener';
      if (doc && doc[fn]) doc[fn]('visibilitychange', onHidden);
      if (w[fn]) w[fn]('pagehide', onPageHide);
    }

    /** Pegel messen; ohne AudioContext geht die Aufnahme trotzdem. */
    function meter(s) {
      if (!s.ac) return;
      try {
        const analyser = s.ac.createAnalyser();
        analyser.fftSize = 512;
        s.ac.createMediaStreamSource(s.stream).connect(analyser);
        const data = new Uint8Array(analyser.fftSize);
        s.poll = setInterval(() => {
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (const v of data) sum += ((v - 128) / 128) ** 2;
          const rms = Math.sqrt(sum / data.length);
          if (s.ac.state === 'running') { s.samples++; s.peak = Math.max(s.peak, rms); }
          if (s.hooks.level) s.hooks.level(Math.min(1, rms * 5));
        }, 80);
      } catch (e) { /* ohne Pegelanzeige */ }
    }

    function tidy(s) {
      clearTimeout(s.auto);
      clearTimeout(s.guard);
      clearInterval(s.poll);
      release(s.stream);
      closeAudio(s.ac);
      watch(false);
    }

    function finish(s) {
      if (s.finished) return;
      s.finished = true;
      const ms = Date.now() - s.startedAt;
      tidy(s);
      if (session === s) session = null;
      let result = null;
      const silent = s.samples > 5 && s.peak < SILENCE;
      if (s.gen === gen && s.chunks.length && ms >= minMs && !silent) {
        const blob = new w.Blob(s.chunks, { type: s.rec.mimeType || s.mime || 'audio/webm' });
        if (blob.size) {
          url = w.URL.createObjectURL(blob);
          length = Math.min(ms, maxMs);
          result = { url, ms: length };
        }
      }
      s.resolve(result);
      if (s.gen === gen && s.hooks.ended) s.hooks.ended(result);
    }

    function start(hooks) {
      if (api.blocked) return Promise.resolve({ error: api.blocked });
      if (pending || session) return Promise.resolve({ cancelled: true });
      pending = true;
      const my = ++gen;
      stopPlayback();
      dropUrl();
      // Direkt beim Antippen anlegen, sonst bleibt der Pegelmesser auf dem Handy stumm.
      let ac = null;
      try {
        const AC = w.AudioContext || w.webkitAudioContext;
        if (AC) {
          ac = new AC();
          const p = ac.resume && ac.resume();
          if (p && p.catch) p.catch(() => {});
        }
      } catch (e) { ac = null; }

      const fail = err => {
        closeAudio(ac);
        if (my !== gen) return { cancelled: true };
        pending = false;
        const kind = errorKind(err);
        if (kind !== 'failed') api.blocked = kind;
        return { error: kind };
      };
      let request;
      try { request = media.getUserMedia({ audio: true }); } catch (e) { request = Promise.reject(e); }

      return request.then(stream => {
        // Inzwischen verlassen oder im Hintergrund: das Mikrofon sofort wieder freigeben.
        if (my !== gen || (doc && doc.hidden)) {
          release(stream);
          closeAudio(ac);
          if (my === gen) pending = false;
          return { cancelled: true };
        }
        return new Promise(ready => {
          const s = { gen: my, stream, ac, hooks: hooks || {}, chunks: [], peak: 0, samples: 0, startedAt: Date.now() };
          s.done = new Promise(resolve => { s.resolve = resolve; });
          const abort = err => {
            s.finished = true;
            tidy(s);
            if (session === s) session = null;
            s.resolve(null);
            ready(fail(err));
          };
          try {
            s.mime = pickMime(MR.isTypeSupported && (t => MR.isTypeSupported(t)));
            s.rec = new MR(stream, s.mime ? { mimeType: s.mime } : undefined);
            s.rec.ondataavailable = e => { if (e.data && e.data.size) s.chunks.push(e.data); };
            s.rec.onstart = () => {
              clearTimeout(s.guard);
              if (my !== gen) return ready({ cancelled: true });
              pending = false;
              s.startedAt = Date.now();
              s.auto = setTimeout(() => stop(), maxMs);
              meter(s);
              ready({ ok: true });
            };
            s.rec.onstop = () => finish(s);
            s.rec.onerror = () => { if (pending) abort(new Error('recorder')); else finish(s); };
            session = s;
            watch(true);
            s.guard = setTimeout(() => abort(new Error('timeout')), 4000);
            s.rec.start();
          } catch (e) {
            abort(e);
          }
        });
      }, fail);
    }

    function stop() {
      const s = session;
      if (!s) {
        if (pending) { gen++; pending = false; }
        return Promise.resolve(null);
      }
      if (!s.stopping) {
        s.stopping = true;
        clearTimeout(s.auto);
        try { s.rec.stop(); } catch (e) { finish(s); }
        s.guard = setTimeout(() => finish(s), 2000);   // falls "stop" nie gemeldet wird
      }
      return s.done;
    }

    function dispose() {
      gen++;
      pending = false;
      const s = session;
      session = null;
      if (s) {
        s.finished = true;
        tidy(s);
        try { s.rec.stop(); } catch (e) { /* schon aus */ }
        s.resolve(null);
      }
      stopPlayback();
      dropUrl();
    }

    /** Spielt die eigene Aufnahme; das Promise löst sich immer auf. */
    function play() {
      stopPlayback();
      if (!url || !w.Audio) return Promise.resolve();
      return new Promise(resolve => {
        const a = new w.Audio(url);
        const timer = setTimeout(() => done(), length + 2000);
        const done = () => {
          clearTimeout(timer);
          if (playDone === done) { playDone = null; player = null; }
          resolve();
        };
        player = a;
        playDone = done;
        a.onended = done;
        a.onerror = done;
        const p = a.play();
        if (p && p.catch) p.catch(done);
      });
    }

    const api = { supported: !reason, blocked: reason, start, stop, play, stopPlayback, dispose };
    return api;
  }

  // =====================================================================
  // Oberfläche
  // =====================================================================

  const EXPLAIN = {
    denied: 'Das Mikrofon ist nicht erlaubt. In Chrome: links neben der Adresse auf das Symbol tippen → ' +
      '„Berechtigungen“ → „Mikrofon“ → „Zulassen“, dann die Seite neu laden.',
    nomic: 'Ich finde kein Mikrofon an diesem Gerät.',
    insecure: 'Aufnehmen geht nur, wenn die Seite über eine sichere Adresse (https) geöffnet ist.',
    nosupport: 'Dieser Browser kann leider nicht aufnehmen.'
  };
  const explained = new Set();   // jede Erklärung nur einmal

  function h(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (tag === 'button') e.type = 'button';
    return e;
  }
  function btn(cls, text, onClick) {
    const b = h('button', cls, text);
    b.addEventListener('click', onClick);
    return b;
  }

  /**
   * Zeichnet den Ablauf für ein Wort oder einen Satz in host und gibt stop() zurück.
   * opts: { text, de, emoji, tip, kind, compact, canSpeak, speak(text, { rate, onend }), hush(), recorder,
   *         onRecorded(), onRated(rating), onState('idle'|'recording'|'recorded'|'nothing') }
   */
  function panel(host, opts) {
    const o = opts;
    const rec = o.recorder;
    const voice = !!(o.canSpeak && o.speak);
    const mounted = Date.now();
    let alive = true;
    let turn = 0;            // bricht laufende Abspiel-Folgen ab
    let take = 0;            // welche Aufnahme gerade zählt
    let state = 'idle';      // idle | starting | recording | stopping
    let since = 0;
    let empty = 0;
    let rated = false;

    const root = h('div', 'sp' + (o.compact ? ' compact' : ''));
    const tell = name => { if (o.onState) o.onState(name); };

    if (!o.compact) {
      const card = h('div', 'sp-word');
      if (o.emoji) card.appendChild(h('span', 'sp-emoji', o.emoji));
      card.appendChild(h('p', 'sp-text' + (o.kind === 'sentence' ? ' long' : ''), o.text));
      if (o.de) card.appendChild(h('p', 'sp-de', o.de));
      if (o.tip) card.appendChild(h('p', 'sp-tip', '👂 ' + o.tip));
      root.appendChild(card);
    } else if (o.tip) {
      root.appendChild(h('p', 'sp-tip', '👂 ' + o.tip));
    }

    const explain = h('p', 'sp-explain hidden');
    explain.setAttribute('role', 'status');
    root.appendChild(explain);

    function step(title) {
      const box = h('div', 'sp-step');
      box.appendChild(h('h3', null, title));
      root.appendChild(box);
      return box;
    }
    const row = (parent, ...children) => {
      const r = h('div', 'sp-row');
      children.forEach(c => { if (c) r.appendChild(c); });
      parent.appendChild(r);
      return r;
    };
    const show = (e, on) => e.classList.toggle('hidden', !on);

    // 1 Hören
    const listen = step(voice ? '1 · Hör zu' : '1 · Lies das Wort');
    const modelBtn = voice ? btn('btn soft sp-model', '🔊 Vorbild', () => playModel()) : null;
    const slowBtn = voice ? btn('btn soft sp-slow', '🐢 Langsam', () => playModel(SLOW_RATE)) : null;
    if (voice) row(listen, modelBtn, slowBtn);
    else listen.appendChild(h('p', 'hint', 'Auf diesem Gerät gibt es gerade kein Vorbild zum Anhören.'));

    // 2 Aufnehmen
    const speakStep = step('2 · Sprich nach');
    const recBtn = btn('sp-rec', '🎤', () => tapRecord());
    const level = h('span', 'sp-meter');
    level.appendChild(h('i'));
    const status = h('p', 'sp-status');
    status.setAttribute('role', 'status');
    const skip = btn('btn soft sp-skip hidden', 'Ohne Mikrofon weiter', () => withoutMic(''));
    speakStep.append(recBtn, level, status, skip);

    // 3 Vergleichen
    const compare = step('3 · Vergleiche');
    const vgl = voice ? btn('btn soft sp-model', '🔊 Vorbild', () => playModel()) : null;
    const meBtn = btn('btn soft sp-me', '🙋 Ich', () => playMine());
    const bothBtn = voice ? btn('btn soft sp-both', '🔁 Beide', () => playBoth()) : null;
    row(compare, vgl, meBtn, bothBtn);
    row(compare,
      voice ? btn('btn soft sp-slow', '🐢 Langsam', () => playModel(SLOW_RATE)) : null,
      btn('btn soft sp-redo', '🎤 Nochmal aufnehmen', () => redo()));
    const playing = h('p', 'sp-playing');
    playing.setAttribute('role', 'status');
    compare.appendChild(playing);

    // 4 Einschätzen
    const judge = step(voice ? '4 · Klingt es gleich?' : '4 · Wie war es?');
    const judgeTitle = judge.firstChild;
    const ratings = RATINGS.map(r => {
      const b = btn('sp-rate ' + r.id, null, () => rate(r.id));
      b.append(h('span', 'sp-face', r.icon), h('span', null, r.label));
      return b;
    });
    row(judge, ...ratings).classList.add('sp-ratings');

    show(compare, false);
    show(judge, false);
    host.appendChild(root);

    // ---------- Abspielen ----------

    function quiet() {
      turn++;
      if (o.hush) o.hush();
      rec.stopPlayback();
      playing.textContent = '';
    }
    const model = rate => new Promise(resolve => o.speak(o.text, { rate, onend: resolve }));

    function playModel(rate) {
      if (state !== 'idle') return;
      quiet();
      o.speak(o.text, rate ? { rate } : undefined);
    }
    function playMine() {
      if (state !== 'idle') return;
      quiet();
      const my = turn;
      playing.textContent = 'Das bist du …';
      rec.play().then(() => { if (my === turn) playing.textContent = ''; });
    }
    async function playBoth() {
      if (state !== 'idle') return;
      quiet();
      const my = turn;
      if (voice) {
        playing.textContent = 'Das Vorbild …';
        await model();
        if (my !== turn || !alive) return;
      }
      playing.textContent = 'Das bist du …';
      await rec.play();
      if (my === turn) playing.textContent = '';
    }

    // ---------- Aufnehmen ----------

    function idle(text) {
      state = 'idle';
      recBtn.classList.remove('on', 'wait');
      recBtn.textContent = '🎤';
      recBtn.setAttribute('aria-label', 'Aufnahme starten');
      root.style.setProperty('--level', '0');
      status.textContent = text || 'Tippe und sprich.';
      if (slowBtn) slowBtn.disabled = modelBtn.disabled = false;
    }

    function withoutMic(kind) {
      quiet();
      take++;
      rec.dispose();
      state = 'idle';
      if (EXPLAIN[kind] && !explained.has(kind)) {
        explained.add(kind);
        explain.textContent = EXPLAIN[kind] + ' Du kannst trotzdem üben.';
        show(explain, true);
      }
      speakStep.firstChild.textContent = '2 · Sag es laut';
      [recBtn, level, skip].forEach(e => show(e, false));
      status.textContent = voice ? 'Hör zu und sprich dann laut nach.' : 'Sag es jetzt laut.';
      judgeTitle.textContent = '3 · Wie war es?';
      if (slowBtn) slowBtn.disabled = modelBtn.disabled = false;
      show(listen, true);
      show(speakStep, true);
      show(compare, false);
      show(judge, true);
    }

    function tapRecord() {
      if (state === 'recording') {
        if (Date.now() - since < MIN_MS + 100) return;    // Doppeltipp
        state = 'stopping';
        recBtn.classList.remove('on');
        status.textContent = 'Einen Moment …';
        rec.stop();
        return;
      }
      if (state !== 'idle') return;
      quiet();
      state = 'starting';
      recBtn.classList.add('wait');
      recBtn.textContent = '⏳';
      status.textContent = 'Warte auf das Mikrofon. Fragt das Handy, tippe auf „Zulassen“.';
      show(skip, true);
      if (slowBtn) slowBtn.disabled = modelBtn.disabled = true;
      const my = ++take;
      rec.start({
        level: v => root.style.setProperty('--level', v.toFixed(2)),
        ended: result => { if (alive && my === take) recorded(result); }
      }).then(r => {
        if (!alive || my !== take) return;
        if (r.ok) {
          if (state !== 'starting') return;               // schon wieder fertig
          state = 'recording';
          since = Date.now();
          show(skip, false);
          recBtn.classList.remove('wait');
          recBtn.classList.add('on');
          recBtn.textContent = '⏹';
          recBtn.setAttribute('aria-label', 'Aufnahme beenden');
          status.textContent = 'Jetzt sprechen! Dann auf ⏹ tippen.';
          tell('recording');
        } else if (r.error && r.error !== 'failed') {
          withoutMic(r.error);
          tell('idle');
        } else {
          idle(r.error ? 'Das Mikrofon geht gerade nicht. Versuch es nochmal.' : '');
          show(skip, !!r.error);
        }
      });
    }

    function recorded(result) {
      if (!result) {
        empty++;
        idle('Ich habe nichts gehört, versuch es nochmal.');
        show(skip, empty >= 2);
        tell('nothing');
        return;
      }
      empty = 0;
      idle('');
      show(listen, false);
      show(speakStep, false);
      show(explain, false);
      show(compare, true);
      show(judge, true);
      if (o.onRecorded) o.onRecorded();
      tell('recorded');
      if (judge.scrollIntoView) judge.scrollIntoView({ block: 'nearest' });
      if (!(document.hidden)) playBoth();
    }

    function redo() {
      if (state !== 'idle') return;
      quiet();
      show(compare, false);
      show(judge, false);
      show(speakStep, true);
      tapRecord();
    }

    // ---------- Einschätzen ----------

    function rate(id) {
      // Kurze Sperre, damit ein Doppeltipp nicht gleich das nächste Wort bewertet.
      if (rated || state !== 'idle' || Date.now() - mounted < 400) return;
      rated = true;
      quiet();
      ratings.forEach(b => { b.disabled = true; });
      ratings[RATINGS.findIndex(r => r.id === id)].classList.add('picked');
      if (o.onRated) o.onRated(id);
    }

    const onHidden = () => { if (document.hidden) quiet(); };
    document.addEventListener('visibilitychange', onHidden);

    idle('');
    if (rec.blocked) withoutMic(rec.blocked);
    if (voice) o.speak(o.text);

    return function stop() {
      if (!alive) return;
      alive = false;
      quiet();
      rec.dispose();
      document.removeEventListener('visibilitychange', onHidden);
      root.remove();
    };
  }

  // ---------- Runde im Spiele-Bereich ----------

  const PRAISE = { good: 'Klasse, das klingt gut!', almost: 'Fast! Du bist nah dran.', again: 'Prima, dass du ehrlich bist. Das üben wir noch.' };

  function startRound(host, ctx) {
    const queue = speakItems(ctx.cards, { rng: ctx.rng });
    const recorder = createRecorder({ maxMs: MAX_MS });
    const counted = new Set();
    const again = new Set();
    let pos = 0;
    let stopPanel = null;
    let timer = null;

    const game = h('div', 'sp-game');
    const head = h('div', 'sp-progress');
    const bar = h('span', 'bar');
    const fill = h('span');
    bar.appendChild(fill);
    const count = h('b');
    head.append(bar, count);
    const coach = h('div', 'coach');
    const face = h('div', 'mascot');
    const bubble = h('p', 'bubble');
    coach.append(face, bubble);
    const stage = h('div');
    game.append(head, coach, stage);
    host.innerHTML = '';
    host.appendChild(game);

    const mood = m => { face.innerHTML = ctx.mascot(m, 72); };   // nur eigenes SVG
    const say = text => { bubble.textContent = text; };

    function next() {
      if (stopPanel) stopPanel();
      stopPanel = null;
      if (pos >= queue.length) {
        const n = counted.size;
        ctx.finish({ title: 'Toll gesprochen!', text: 'Du hast ' + n + (n === 1 ? ' Mal' : ' Wörter und Sätze') + ' laut geübt.' });
        return;
      }
      const item = queue[pos];
      const retry = again.has(item);
      fill.style.width = Math.round(100 * pos / queue.length) + '%';
      count.textContent = (pos + 1) + ' / ' + queue.length;
      mood('idle');
      say(retry ? 'Nochmal dieses. Du schaffst das!' : 'Hör zu und sprich nach.');
      const note = () => {
        if (counted.has(item)) return;
        counted.add(item);
        ctx.spoken(item.card);
      };
      stopPanel = panel(stage, {
        text: item.text,
        de: item.de,
        kind: item.kind,
        emoji: item.card.emoji,
        tip: soundTip(item.text, item.kind === 'word' ? item.card.info : ''),
        canSpeak: ctx.canSpeak,
        speak: ctx.speak,
        hush: ctx.hush,
        recorder,
        onRecorded: note,
        onState(state) {
          if (state === 'recording') { mood('think'); say('Ich höre dir zu …'); }
          else if (state === 'recorded') { mood('happy'); say('Hör dir beide an.'); }
          else if (state === 'nothing') { mood('think'); say('Sprich ruhig etwas lauter.'); }
        },
        onRated(rating) {
          note();
          ctx.rated(item.card, rating);
          if (rating === 'again' && !retry) {
            again.add(item);
            queue.push(item);
          }
          mood(rating === 'again' ? 'idle' : 'happy');
          say(PRAISE[rating]);
          pos++;
          timer = setTimeout(next, 1100);
        }
      });
      window.scrollTo(0, 0);
    }
    next();

    return function stop() {
      clearTimeout(timer);
      if (stopPanel) stopPanel();
      stopPanel = null;
      recorder.dispose();
      host.innerHTML = '';
    };
  }

  const GAME = {
    id: 'speak', icon: '🎤', title: 'Sprech-Studio', text: 'Hören, aufnehmen, vergleichen',
    usable: cards => (cards.some(spokenWord) ? '' : 'Keine Wörter zum Sprechen'),
    start: startRound
  };

  return {
    speakItems, soundTip, recordSpoken, spokenWord, pickMime, errorKind, createRecorder, panel, GAME,
    ITEM_COUNT, SLOW_RATE, RATINGS
  };
});
