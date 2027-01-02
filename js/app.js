/* Oberfläche: Speicher, Bereiche, Start, Figur, Spiele, Wörter, Eltern, Klausur. Training in train.js. */
(function () {
  'use strict';
  const C = window.VocabCore, L = window.VocabLearn, G = window.VocabGame;
  const T = window.VocabTrain, S = window.VocabSpeak;
  const { el, button } = T;
  const KEY = 'vokabel-huepfball.v1';

  // Startvokabeln (Beispiele). "sie" hat zwei Bedeutungen, daher zwei Einträge.
  const SEED = [
    ['ich', 'I'], ['du', 'you'], ['er', 'he'], ['sie', 'she'], ['sie', 'they'],
    ['es', 'it'], ['wir', 'we'], ['haben', 'to have'], ['sein', 'to be'],
    ['meins', 'mine'], ['deins', 'yours'], ['ihrs', 'hers']
  ];
  const SETTINGS = { mode: 'choice', direction: 'mix', timer: 0, size: 'normal', sound: true };

  const $ = id => document.getElementById(id);
  let readOnly = false;   // true: unlesbare Daten ließen sich nicht sichern, dann nichts überschreiben
  let state = load();

  // ---------- Speicher ----------
  function defaultState() {
    return {
      cards: SEED.map(([de, en]) => C.makeCard(de, en)),
      history: [],
      settings: Object.assign({}, SETTINGS)
    };
  }
  function allFilter() {
    const years = []; for (let y = C.YEAR_MIN; y <= C.YEAR_MAX; y++) years.push(String(y));
    years.push(C.NONE);
    const lessons = C.lessonsOf(state ? state.cards : []).concat([C.NONE]);
    return { years, lessons, seenLessons: lessons.slice() };
  }
  function load() {
    let raw = null;
    let s = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { /* Speicher gesperrt */ }
    if (raw) {
      try { s = JSON.parse(raw); } catch (e) { s = null; }
      if (!s || !Array.isArray(s.cards)) {
        // Kaputte Daten: Kopie aufheben, bevor neu begonnen wird.
        try { localStorage.setItem(KEY + '.defekt-' + Date.now(), raw); } catch (e) { readOnly = true; }
        s = null;
      }
    }
    if (!s) return defaultState();
    // Bestehende Daten (ohne Verlauf) bleiben voll nutzbar: fehlender Verlauf wird leer angelegt.
    if (!Array.isArray(s.history)) s.history = [];
    s.settings = Object.assign({}, SETTINGS, s.settings || {});
    if (!s.settings.filter) s.settings.filter = null;   // null = alle, wird beim Start gesetzt
    return s;
  }
  function save() {
    if (readOnly) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* Speicher voll/gesperrt */ }
  }

  // ---------- Vorlesen ----------
  const synth = window.speechSynthesis || null;
  let voice = null;
  function pickVoice() {
    if (!synth) return;
    const lang = v => String(v.lang || '').replace('_', '-').toLowerCase();
    const english = synth.getVoices().filter(v => /^en(-|$)/.test(lang(v)));
    voice = english.find(v => lang(v) === 'en-gb' && v.localService) ||
      english.find(v => lang(v) === 'en-gb') || english[0] || null;
  }
  if (synth) {
    pickVoice();
    if (synth.addEventListener) synth.addEventListener('voiceschanged', pickVoice);
    else synth.onvoiceschanged = pickVoice;
  }
  const canSpeak = () => !!(voice && state.settings.sound);
  // Laufende Ansage: ihr Ende-Rückruf kommt genau einmal, auch bei Fehler, Abbruch oder wenn "end" ausbleibt.
  let speech = null;   // { utterance, onend, timer }
  function endSpeech() {
    const s = speech;
    speech = null;
    if (!s) return;
    clearTimeout(s.timer);
    if (s.onend) setTimeout(s.onend, 0);
  }
  function hush() {
    if (synth) { try { synth.cancel(); } catch (e) { /* egal */ } }
    endSpeech();
  }
  /** opts: { rate, onend } (beides wahlweise) */
  function speak(text, opts) {
    const o = opts || {};
    endSpeech();
    const skip = () => { if (o.onend) setTimeout(o.onend, 0); };
    if (!canSpeak() || !text) return skip();
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = o.rate || 0.9;
      // Die Ansage mit aufheben, sonst verschluckt Chrome manchmal das "end".
      const mine = { utterance: u, onend: o.onend, timer: null };
      const done = () => { if (speech === mine) endSpeech(); };
      u.onend = done;
      u.onerror = done;
      speech = mine;
      mine.timer = setTimeout(done, Math.min(20000, 2500 + String(text).length * 130 / u.rate));
      synth.speak(u);
    } catch (e) {
      if (speech) endSpeech(); else skip();
    }
  }

  // ---------- Bereiche ----------
  const views = ['viewStart', 'viewPet', 'viewTrain', 'viewGame', 'viewQuiz', 'viewResult', 'viewWords', 'viewParents', 'viewExam'];
  const TABS = ['viewStart', 'viewPet', 'viewExam', 'viewWords', 'viewParents'];
  function show(id) {
    views.forEach(v => $(v).classList.toggle('hidden', v !== id));
    $('tabbar').classList.toggle('hidden', !TABS.includes(id));
    document.body.classList.toggle('playing', !TABS.includes(id));
    $('tabbar').querySelectorAll('button').forEach(b => {
      if (b.dataset.view === id) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
  }
  const RENDER = {
    viewStart: () => renderStart(),
    viewPet: () => renderPet(),
    viewExam: () => renderExamSetup(),
    viewWords: () => renderWords(),
    viewParents: () => renderParents()
  };
  function open(id) {
    ['ioMsg', 'exMsg', 'addMsg', 'promptMsg', 'setMsg', 'repMsg'].forEach(m => $(m).classList.add('hidden'));
    $('promptOut').classList.add('hidden');
    RENDER[id]();
    show(id);
  }
  const goHome = () => open('viewStart');

  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  // ---------- Start: Auswahl Schuljahr und Lektion ----------
  function currentFilter() {
    // Vorherige Auswahl merken. Ohne Merkung: alles.
    if (!state.settings.filter) state.settings.filter = allFilter();
    const f = state.settings.filter;
    // Lektionen, die noch nie angezeigt wurden, werden direkt mit ausgewählt.
    // Abgewählte bleiben abgewählt, weil sie schon "gesehen" sind.
    const lessons = C.lessonsOf(state.cards).concat([C.NONE]);
    f.seenLessons = f.seenLessons || [];
    lessons.forEach(l => {
      if (!f.seenLessons.includes(l)) { f.seenLessons.push(l); f.lessons.push(l); }
    });
    f.lessons = f.lessons.filter(l => lessons.includes(l));
    return f;
  }

  const pool = () => C.filterCards(state.cards, currentFilter());

  function lessonName(l) {
    if (!l || l === C.NONE) return 'Ohne Lektion';
    return /^\d/.test(l) ? 'Lektion ' + l : l;
  }

  function renderChips() {
    const f = currentFilter();
    // Nur Jahre und "ohne" zeigen, die es bei den Wörtern gibt. Versteckte Werte bleiben im Filter, wie sie sind.
    const yearsAll = [];
    for (let y = C.YEAR_MIN; y <= C.YEAR_MAX; y++) {
      if (state.cards.some(c => c.year === y || c.year === String(y))) yearsAll.push(String(y));
    }
    if (state.cards.some(c => !c.year)) yearsAll.push(C.NONE);
    const lessonsAll = C.lessonsOf(state.cards);
    if (state.cards.some(c => !c.lesson)) lessonsAll.push(C.NONE);

    function chips(container, values, selected, labelOf, key) {
      container.innerHTML = '';
      const change = next => { currentFilter()[key] = next; save(); renderStart(); };
      const chip = (label, on, onClick, extra) => {
        const b = button('chip' + (extra || '') + (on ? ' on' : ''), label, onClick);
        b.setAttribute('aria-pressed', String(on));
        container.appendChild(b);
      };
      const allOn = values.every(v => selected.includes(v));
      chip(allOn ? 'Alle ✓' : 'Alle', allOn, () => {
        const cur = currentFilter()[key];
        const rest = cur.filter(x => !values.includes(x));
        change(values.every(v => cur.includes(v)) ? rest : rest.concat(values));
      }, ' all');
      values.forEach(v => chip(labelOf(v), selected.includes(v), () => {
        const cur = currentFilter()[key];
        change(cur.includes(v) ? cur.filter(x => x !== v) : cur.concat([v]));
      }));
    }
    chips($('yearChips'), yearsAll, f.years, v => v === C.NONE ? 'ohne' : v, 'years');
    chips($('lessonChips'), lessonsAll, f.lessons, v => v === C.NONE ? 'ohne' : v, 'lessons');
  }

  // ---------- Start ----------
  let startLine = null;

  function todayPlan() {
    return L.plan(pool(), { now: Date.now(), size: state.settings.size });
  }

  function renderStart() {
    const game = state.game;
    const now = Date.now();
    const today = C.dayKey(now);
    const done = game.days.includes(today);
    const streak = G.streak(game.days, now);
    const cards = pool();
    const p = todayPlan();
    const count = p.due.length + 2 * p.fresh.length;

    $('startHero').style.background = G.worldStyle(game);
    $('startStars').textContent = '⭐ ' + game.stars;
    $('startStreak').textContent = '🔥 ' + plural(streak.count, 'Tag', 'Tage');
    if (!startLine || startLine.done !== done) {
      const kind = done ? 'done' : game.days.length ? 'back' : 'hello';
      startLine = { done, text: G.line(kind, game.name) };
    }
    $('startBubble').textContent = startLine.text;
    $('startMascot').innerHTML = G.renderMascot(game, { mood: done ? 'happy' : 'idle', size: 180 });
    $('tabPet').textContent = game.name;

    // Der eine große Knopf
    const btn = $('btnToday');
    const banner = $('todayDone');
    banner.classList.toggle('hidden', !done);
    banner.textContent = '🎉 Für heute geschafft!';
    btn.disabled = cards.length === 0;
    $('btnExtra').classList.toggle('hidden', !done || count === 0);
    if (!cards.length) {
      btn.dataset.extra = '';
      $('todayTitle').textContent = 'Heute trainieren';
      $('todaySub').textContent = state.cards.length ? 'Wähle unten unter „Welche Wörter?“ etwas aus.' : 'Trag zuerst unter „Wörter“ welche ein.';
    } else if (count > 0) {
      btn.dataset.extra = '';
      $('todayTitle').textContent = done ? 'Weiter üben' : 'Heute trainieren';
      $('todaySub').textContent = plural(count, 'Aufgabe', 'Aufgaben') + ' · ca. ' + plural(Math.max(1, Math.round(count * 0.4)), 'Minute', 'Minuten');
    } else {
      btn.dataset.extra = '1';
      $('todayTitle').textContent = 'Extra-Runde';
      $('todaySub').textContent = done ? 'Noch Lust? Wiederhole deine Wörter.' : 'Heute ist nichts fällig. Üben zählt trotzdem.';
    }

    renderWeek(game, now, streak);
    const stage = G.stageOf(game.earned);
    $('levelName').textContent = stage.name;
    $('levelText').textContent = stage.next === null ? 'Höchste Stufe!' : 'noch ' + (stage.next - game.earned) + ' ⭐ bis zur nächsten Stufe';
    $('levelFill').style.width = Math.round(100 * stage.progress) + '%';

    renderGameGrid();
    renderJourney();
    renderChips();
    $('poolInfo').textContent = cards.length + ' von ' + state.cards.length + ' Vokabeln';
  }

  function renderWeek(game, now, streak) {
    const box = $('weekDots');
    box.innerHTML = '';
    const today = C.dayKey(now);
    const monday = L.addDays(today, -((new Date(now).getDay() + 6) % 7));
    ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].forEach((name, i) => {
      const day = L.addDays(monday, i);
      const trained = game.days.includes(day);
      const dot = el('div', 'day' + (trained ? ' on' : '') + (day === today ? ' today' : ''));
      dot.append(el('i', null, trained ? '✓' : ''), el('span', null, name));
      dot.setAttribute('aria-label', name + (trained ? ': trainiert' : ''));
      box.appendChild(dot);
    });
    box.setAttribute('aria-label', 'Serie: ' + plural(streak.count, 'Tag', 'Tage'));
  }

  function renderJourney() {
    const ol = $('journey');
    ol.innerHTML = '';
    L.lessonProgress(state.cards).forEach(s => {
      const li = el('li');
      const b = button('station' + (s.percent >= 100 ? ' complete' : ''), null, () => startTraining({ lesson: s.lesson }));
      const dot = el('span', 'dot', s.percent >= 100 ? '🏆' : s.started ? '⭐' : '📍');
      const mid = el('span', 'station-body');
      const bar = el('span', 'bar');
      const fill = el('span');
      fill.style.width = s.percent + '%';
      bar.appendChild(fill);
      mid.append(el('b', null, lessonName(s.lesson)), bar,
        el('span', 'hint', s.mastered + ' von ' + s.total + ' sitzen'));
      b.append(dot, mid, el('span', 'pct', s.percent + ' %'));
      li.appendChild(b);
      ol.appendChild(li);
    });
    if (!ol.children.length) ol.appendChild(el('li', 'hint', 'Noch keine Vokabeln.'));
  }

  // ---------- Training ----------
  function startTraining(opts) {
    const o = opts || {};
    const now = Date.now();
    const cards = o.lesson != null ? state.cards.filter(c => (c.lesson || '') === o.lesson) : pool();
    if (!cards.length) return;
    const p = todayPlan();
    const nothingDue = p.due.length + p.fresh.length === 0;
    const own = L.plan(cards, { now, size: state.settings.size });
    const extra = !!o.extra || own.due.length + own.fresh.length === 0;
    const tasks = L.buildSession(cards, {
      now, size: state.settings.size, canSpeak: canSpeak(), extra, allCards: state.cards
    });
    if (!tasks.length) return;
    show('viewTrain');
    T.start({
      host: $('viewTrain'), tasks, state, canSpeak, speak, hush, save, spoken: noteSpoken, rated: noteRating,
      countsDay: !extra || nothingDue,
      onExit: goHome
    });
  }

  // ---------- Sprechen: ein Stern je geübtem Wort, Lernstufe und Statistik bleiben ----------
  const ownCard = card => state.cards.find(c => c.id === card.id);
  function noteSpoken(card) {
    if (!ownCard(card)) return 0;
    state.game.spoken++;
    const stars = G.award(state.game, { kind: 'free', now: Date.now() });
    save();
    return stars;
  }
  function noteRating(card, rating) {
    const own = ownCard(card);
    if (!own) return;
    S.recordSpoken(own, rating, Date.now());
    save();
  }

  // ---------- Spiele ----------
  const games = () => (window.VocabGames && window.VocabGames.LIST) || [];
  let gameRun = null;

  function gameContext(cards, run) {
    const game = state.game;
    const live = () => run && gameRun === run && !run.over;
    return {
      cards,
      allCards: state.cards,
      trouble: L.troubleCards(cards),
      rng: Math.random,
      canSpeak: canSpeak(),
      speak,
      hush,
      spoken(card) {
        if (!live()) return;
        run.stars += noteSpoken(card);
        $('gameStars').textContent = '⭐ ' + game.stars;
      },
      rated(card, rating) { if (live()) noteRating(card, rating); },
      answer(card, correct) {
        if (!live()) return;
        const own = state.cards.find(c => c.id === card.id);
        if (!own) return;
        const now = Date.now();
        L.freePlayAnswer(own, correct, now);
        state.history = C.recordAnswer(state.history, own, correct);
        if (correct) run.stars += G.award(game, { kind: 'free', now });
        save();
        $('gameStars').textContent = '⭐ ' + game.stars;
      },
      mascot: (mood, size) => G.renderMascot(game, { mood, size }),
      world: G.worldStyle(game),
      reducedMotion: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
      finish(result) {
        if (!live()) return;
        run.over = true;
        setTimeout(() => { if (gameRun === run) finishGame(run, result || {}); }, 0);
      }
    };
  }

  function stopGame() {
    if (!gameRun) return;
    const stop = gameRun.stop;
    gameRun = null;
    hush();
    if (typeof stop === 'function') {
      try { stop(); } catch (e) { console.error(e); }
    }
    $('gameHost').innerHTML = '';
  }

  function startGame(def) {
    stopGame();
    const cards = pool();
    const run = { def, stars: 0, over: false, stop: null };
    gameRun = run;
    $('gameTitle').textContent = def.title;
    $('gameStars').textContent = '⭐ ' + state.game.stars;
    $('gameResult').classList.add('hidden');
    $('gameHost').classList.remove('hidden');
    show('viewGame');
    run.stop = def.start($('gameHost'), gameContext(cards, run));
  }

  function finishGame(run, result) {
    const game = state.game;
    if (typeof run.stop === 'function') run.stop();
    run.stop = null;
    const caught = Array.isArray(result.caught) ? result.caught.length : Number(result.caught) || 0;
    game.tamed += caught;
    const badges = T.newBadges(state, Date.now());
    save();
    $('gameHost').classList.add('hidden');
    const box = $('gameResult');
    box.innerHTML = '';
    box.classList.remove('hidden');
    const hero = el('div', 'hero result-hero');
    hero.style.background = G.worldStyle(game);
    hero.appendChild(T.mascot(game, 'happy', 180));
    const panel = el('div', 'panel center');
    panel.appendChild(el('h2', null, result.title || 'Geschafft!'));
    if (result.text) panel.appendChild(el('p', null, result.text));
    if (result.total) panel.appendChild(el('p', 'big-number', result.right + ' von ' + result.total + ' richtig'));
    if (caught) panel.appendChild(el('p', 'banner', '👾 ' + plural(caught, 'Wort', 'Wörter') + ' gefangen!'));
    panel.appendChild(el('p', 'banner', run.stars ? '⭐ +' + plural(run.stars, 'Stern', 'Sterne')
      : 'Heute gibt es hier keine Sterne mehr. Im Training schon!'));
    badges.forEach(b => panel.appendChild(el('p', 'banner', b.icon + ' Neues Abzeichen: ' + b.name)));
    box.append(hero, panel,
      button('btn primary wide', 'Nochmal', () => startGame(run.def)),
      button('btn soft wide', 'Zur Übersicht', () => { stopGame(); goHome(); }));
    window.scrollTo(0, 0);
  }

  function renderGameGrid() {
    const grid = $('gameGrid');
    grid.innerHTML = '';
    const cards = pool();
    const ctx = gameContext(cards, null);
    const tile = (icon, title, text, reason, onClick, extra) => {
      const b = button('game-tile' + (extra || ''), null, onClick);
      b.append(el('span', 'icon', icon), el('b', null, title), el('span', 'hint', reason || text));
      b.disabled = !!reason;
      grid.appendChild(b);
    };
    const empty = cards.length ? '' : 'Keine Wörter ausgewählt';
    const sp = S.GAME;
    tile(sp.icon, sp.title, sp.text, sp.usable(cards), () => startGame(sp), ' featured');
    tile('🏀', 'Hüpfball', '10 Fragen, 3 Leben', empty, () => startRound(false));
    tile('📚', 'Üben', 'Ohne Leben, Fehler öfter', empty, () => startRound(true));
    games().forEach(def => {
      let reason = '';
      try { reason = def.usable(cards, ctx) || ''; } catch (e) { console.error(e); reason = 'Gerade nicht verfügbar'; }
      tile(def.icon, def.title, def.text, reason, () => startGame(def));
    });
  }

  // ---------- Hüpfball und Üben ----------
  let session = null;   // aktuelle Runde
  let timer = null;     // Timer-Handle
  let stepTimer = null;

  function isOver() {
    return session.asked >= C.ROUND_LENGTH || (!session.practice && session.lives <= 0);
  }

  function startRound(practice) {
    const cards = pool();
    if (cards.length === 0) return;
    if (state.settings.mode === 'choice' && cards.length < 3) {
      alert('Für den Auswahlmodus braucht es in dieser Auswahl mindestens 3 Vokabeln.');
      return;
    }
    session = { practice: !!practice, pool: cards, lives: C.LIVES, asked: 0, results: [], current: null, locked: false, lastId: null };
    $('track').style.background = G.worldStyle(state.game);
    show('viewQuiz');
    nextQuestion();
  }

  function setBall(mood) {
    $('ball').innerHTML = G.renderMascot(state.game, { mood, size: 84 });
  }

  function nextQuestion() {
    clearTimers();
    if (isOver()) return finishRound();
    const card = C.pickCard(session.pool, Math.random, session.lastId, session.practice);
    const dir = C.pickDirection(state.settings.direction);
    const q = C.questionFor(card, dir);
    let mode = state.settings.mode;
    let options = null;
    if (mode === 'choice') {
      options = C.pickOptions(session.pool, card, dir);
      if (!options) mode = 'self';   // keine drei passenden Antworten: selbst prüfen
    }
    session.current = { card, dir, q, options };
    session.locked = false;
    session.lastId = card.id;
    session.asked++;

    $('qCount').textContent = 'Frage ' + session.asked + ' / ' + C.ROUND_LENGTH;
    renderLives();
    $('direction').textContent = q.from === 'de' ? 'Deutsch → Englisch' : 'Englisch → Deutsch';
    $('prompt').textContent = q.prompt;
    speakerFor(q.from === 'de' ? null : L.typeTarget(card));
    $('quizFeedback').textContent = '';
    $('quizFeedback').className = '';
    $('btnNext').classList.add('hidden');
    $('ball').className = '';
    $('ball').style.left = '50%';
    setBall('idle');
    $('areaSelf').classList.add('hidden');
    $('areaType').classList.add('hidden');
    $('areaChoice').classList.add('hidden');
    $('revealed').classList.add('hidden');
    $('selfJudge').classList.add('hidden');
    $('btnReveal').classList.remove('hidden');

    if (mode === 'self') {
      $('areaSelf').classList.remove('hidden');
      $('revealed').textContent = q.answer;
    } else if (mode === 'type') {
      $('areaType').classList.remove('hidden');
      $('typeInput').value = '';
      $('typeInput').disabled = false;
      $('btnCheck').disabled = false;
      setTimeout(() => $('typeInput').focus({ preventScroll: true }), 50);
    } else {
      $('areaChoice').classList.remove('hidden');
      $('areaChoice').querySelectorAll('button').forEach((b, i) => {
        b.querySelector('.t').textContent = options.options[i];
        b.disabled = false;
        b.className = '';
      });
    }
    startTimer();
  }

  function speakerFor(text) {
    const b = $('quizSpeak');
    const on = !!text && canSpeak();
    b.classList.toggle('hidden', !on);
    b.onclick = on ? () => speak(text) : null;
  }

  function renderLives() {
    if (session.practice) { $('lives').textContent = '📚 Üben'; return; }
    $('lives').textContent = '❤️'.repeat(Math.max(0, session.lives)) + '🤍'.repeat(C.LIVES - Math.max(0, session.lives));
  }

  // Timer (nur wenn eingestellt)
  function startTimer() {
    const secs = Number(state.settings.timer) || 0;
    $('timerBar').classList.toggle('hidden', secs === 0);
    if (!secs) return;
    const fill = $('timerFill');
    fill.style.transition = 'none';
    fill.style.width = '100%';
    void fill.offsetWidth;
    fill.style.transition = 'width ' + secs + 's linear';
    fill.style.width = '0%';
    timer = setTimeout(() => answer(false, -1, true), secs * 1000); // Zeit abgelaufen = falsch
  }
  function clearTimers() {
    clearTimeout(timer);
    clearTimeout(stepTimer);
    timer = stepTimer = null;
    const fill = $('timerFill');
    fill.style.transition = 'none';
    fill.style.width = '100%';
  }
  function quitRound() {
    clearTimers();
    session = null;
    goHome();
  }

  // Antwort auswerten. choiceIndex nur im Auswahlmodus.
  function answer(correct, choiceIndex, timedOut) {
    if (!session || session.locked) return;
    session.locked = true;
    clearTimers();
    const { card, q, options } = session.current;
    const now = Date.now();
    L.freePlayAnswer(card, correct, now);
    state.history = C.recordAnswer(state.history, card, correct);
    if (correct) G.award(state.game, { kind: 'free', now });
    save();
    session.results.push({ id: card.id, de: card.de, en: card.en, correct });
    if (!correct && !session.practice) session.lives--;

    const ball = $('ball');
    if (options) {
      const buttons = $('areaChoice').querySelectorAll('button');
      if (choiceIndex >= 0) {
        ball.style.left = ['16.6%', '50%', '83.3%'][choiceIndex];
        ball.classList.add('hop');
        if (!correct) buttons[choiceIndex].className = 'wrong';
      }
      buttons[options.correctIndex].className = 'right';
      buttons.forEach(b => { b.disabled = true; });
    }
    $('typeInput').disabled = true;
    $('btnCheck').disabled = true;
    $('selfJudge').classList.add('hidden');

    stepTimer = setTimeout(() => {
      ball.className = correct ? 'happy' : 'sad';
      setBall(correct ? 'happy' : 'sad');
      const fb = $('quizFeedback');
      fb.className = correct ? 'good' : 'bad';
      fb.textContent = correct ? G.line('right', state.game.name)
        : (timedOut ? 'Die Zeit ist um. ' : 'Noch nicht. ') + 'Richtig: ' + q.answer;
      speakerFor(L.typeTarget(card));
      speak(L.typeTarget(card));
      renderLives();
      $('btnNext').textContent = isOver() ? 'Weiter zur Auswertung' : 'Weiter';
      $('btnNext').classList.remove('hidden');
      // Nach richtigen Antworten geht es von selbst weiter, nach Fehlern erst auf Tipp.
      if (correct) stepTimer = setTimeout(nextQuestion, 1600);
    }, options && choiceIndex >= 0 ? 480 : 0);
  }

  // Ergebnis
  function finishRound() {
    clearTimers();
    const right = session.results.filter(r => r.correct).length;
    const total = session.results.length;
    const gameOver = !session.practice && session.lives <= 0;
    $('resultTitle').textContent = session.practice ? '📚 Übungsrunde geschafft!' : (gameOver ? '😵 Alle Leben weg' : '🏁 Geschafft!');
    const badges = T.newBadges(state, Date.now());
    save();
    $('resultRound').textContent = 'Diese Runde: ' + right + ' von ' + total + ' richtig.' +
      (badges.length ? ' Neues Abzeichen: ' + badges.map(b => b.icon + ' ' + b.name).join(', ') : '');
    const ev = C.evaluate(state.cards);
    fillList('listKnown', ev.known);
    fillList('listUnknown', ev.unknown);
    fillList('listPractising', ev.practising);
    const practice = session.practice;
    $('btnAgain').onclick = () => startRound(practice);
    show('viewResult');
  }
  function fillList(id, cards) {
    const ul = $(id);
    ul.innerHTML = '';
    if (!cards.length) {
      ul.appendChild(el('li', 'hint', '–'));
      return;
    }
    cards.forEach(c => {
      const li = el('li');
      li.append(el('span', null, c.de + ' = ' + c.en), el('span', 'hint', '✓' + c.right + ' ✗' + c.wrong));
      ul.appendChild(li);
    });
  }

  // ---------- Hüpfi: Figur, Kleiderschrank, Abzeichen ----------
  const SLOTS = [['color', 'Farben'], ['hat', 'Hüte'], ['extra', 'Extras'], ['world', 'Welten']];
  let slot = 'color';
  let chosen = null;   // angetippter Gegenstand (Vorschau)

  const dressed = item => Object.assign({}, state.game, {
    worn: Object.assign({}, state.game.worn, { [item.slot]: item.id })
  });

  function renderPet() {
    const game = state.game;
    const item = G.ITEMS.find(i => i.id === chosen) || null;
    const look = item ? dressed(item) : game;
    const stage = G.stageOf(game.earned);
    $('petHero').style.background = G.worldStyle(look);
    $('petStars').textContent = '⭐ ' + game.stars;
    $('petStage').textContent = stage.name;
    $('petMascot').innerHTML = G.renderMascot(look, { mood: 'happy', size: 200 });
    $('petName').textContent = game.name;
    $('tabPet').textContent = game.name;
    $('nameInput').placeholder = 'Neuer Name';

    const path = $('stagePath');
    path.innerHTML = '';
    G.STAGES.forEach((s, i) => {
      const li = el('li', i < stage.index ? 'past' : i === stage.index ? 'now' : '');
      li.append(el('i', null, i <= stage.index ? '★' : String(i + 1)), el('b', null, s.name), el('span', null, s.min + ' ⭐'));
      path.appendChild(li);
    });

    const tabs = $('slotTabs');
    tabs.innerHTML = '';
    SLOTS.forEach(([id, label]) => {
      const b = button('chip' + (slot === id ? ' on' : ''), label, () => { slot = id; chosen = null; renderPet(); });
      b.setAttribute('aria-pressed', String(slot === id));
      tabs.appendChild(b);
    });

    const shop = $('shop');
    shop.innerHTML = '';
    G.ITEMS.filter(i => i.slot === slot).forEach(i => {
      const owned = game.owned.includes(i.id);
      const worn = game.worn[i.slot] === i.id;
      const b = button('item' + (worn ? ' worn' : '') + (chosen === i.id ? ' chosen' : ''), null, () => {
        chosen = i.id;
        renderPet();
        $('petHero').scrollIntoView({ block: 'start' });
      });
      let thumb;
      if (i.slot === 'world') {
        thumb = el('span', 'thumb world');
        thumb.style.background = G.worldStyle(dressed(i));
      } else {
        thumb = el('span', 'thumb');
        thumb.innerHTML = G.renderMascot(dressed(i), { mood: 'idle', size: 76 });
      }
      b.append(thumb, el('b', null, i.name), el('span', 'price', worn ? '✓ an' : owned ? 'deins' : '⭐ ' + i.price));
      shop.appendChild(b);
    });

    const action = $('shopAction');
    action.innerHTML = '';
    if (!item || item.slot !== slot) {
      action.appendChild(el('p', 'hint', 'Tippe etwas an, um es anzuprobieren.'));
    } else {
      const owned = game.owned.includes(item.id);
      const worn = game.worn[item.slot] === item.id;
      const takeOff = worn && (item.slot === 'hat' || item.slot === 'extra');
      let b;
      if (!owned) {
        const missing = item.price - game.stars;
        b = button('btn good wide', missing > 0 ? 'Noch ' + missing + ' ⭐ sammeln' : 'Kaufen für ' + item.price + ' ⭐', () => {
          if (!G.buy(game, item.id).ok) return;
          G.wear(game, item.id);
          save(); renderPet();
        });
        b.disabled = missing > 0;
      } else {
        b = button('btn primary wide', takeOff ? 'Ausziehen' : worn ? 'Hast du an' : 'Anziehen', () => {
          G.wear(game, item.id);
          chosen = null;
          save(); renderPet();
        });
        b.disabled = worn && !takeOff;
      }
      action.append(el('p', null, item.name + (owned ? '' : ' (Vorschau)')), b);
    }

    const ul = $('badges');
    ul.innerHTML = '';
    G.BADGES.forEach(badge => {
      const earned = !!game.badges[badge.id];
      const li = el('li', earned ? 'earned' : '');
      li.append(el('span', 'icon', badge.icon), el('b', null, badge.name),
        el('span', 'hint', badge.text), el('span', 'state', earned ? '✓ geschafft' : 'noch offen'));
      ul.appendChild(li);
    });
  }

  function rename() {
    const name = C.normalize($('nameInput').value.replace(/[<>&"]/g, '')).slice(0, 16);
    if (!name) return;
    state.game.name = name;
    $('nameInput').value = '';
    startLine = null;
    save();
    renderPet();
  }

  // ---------- Wörter ----------
  function flash(id, text, isErr) {
    const e = $(id);
    e.textContent = text;
    e.classList.remove('hidden');
    e.classList.toggle('err', !!isErr);
  }

  function renderWords() {
    const ul = $('wordList');
    ul.innerHTML = '';
    $('wordCount').textContent = plural(state.cards.length, 'Vokabel', 'Vokabeln');
    refreshExportValues();
    refreshEnrichLessons();
    if (!state.cards.length) {
      ul.appendChild(el('li', 'hint', 'Noch keine Vokabeln.'));
      return;
    }
    state.cards.slice().sort((a, b) => a.de.localeCompare(b.de, 'de')).forEach(c => {
      const li = el('li');
      const box = el('div');
      box.appendChild(el('div', 'word', (c.emoji ? c.emoji + ' ' : '') + c.de + ' = ' + c.en));
      if (c.sentence) box.appendChild(el('div', 'sub sentence-sub', c.sentence));
      const meta = [c.year ? 'Schuljahr ' + c.year : '', c.lesson ? 'Lektion ' + c.lesson : '', c.info].filter(Boolean).join(' · ');
      if (meta) box.appendChild(el('div', 'sub', meta));
      const del = button('iconbtn del', '🗑', () => {
        if (!confirm('"' + c.de + ' = ' + c.en + '" löschen?')) return;
        state.cards = state.cards.filter(x => x.id !== c.id);
        save(); renderWords();
      });
      del.setAttribute('aria-label', c.de + ' löschen');
      li.append(box, del);
      ul.appendChild(li);
    });
  }

  function addCards(added) {
    state.cards.push(...added);
    L.migrate(state.cards, Date.now());
  }

  function addWord() {
    const de = C.normalize($('addDe').value), en = C.normalize($('addEn').value);
    if (!de || !en) return flash('addMsg', 'Bitte Deutsch und Englisch ausfüllen.', true);
    const r = C.parseLines(de + ';' + en, state.cards);
    if (!r.added.length) return flash('addMsg', 'Diese Vokabel gibt es schon.', true);
    addCards([r.added[0]]);
    save();
    $('addDe').value = ''; $('addEn').value = ''; $('addDe').focus();
    flash('addMsg', '✓ Gespeichert: ' + de + ' = ' + en);
    renderWords();
  }

  // Vorschau vor dem Speichern: erst zählen, dann OK oder Abbruch.
  let pending = null;

  function previewImport() {
    const text = $('io').value;
    if (!C.normalize(text)) return flash('ioMsg', 'Kein Text zum Importieren.', true);
    const year = Number($('ioYear').value) || null;
    const r = C.parseLines(text, state.cards, { year });
    const enriched = C.applyEnrich(state.cards.map(c => Object.assign({}, c)), r.enrich, false);
    pending = r;
    const sum = C.summarize(r.added);
    const lines = [];
    if (!r.added.length) {
      lines.push('Keine neuen Vokabeln gefunden.');
    } else {
      lines.push('Neu: ' + plural(sum.count, 'Vokabel', 'Vokabeln') + '.');
      lines.push(Object.entries(sum.years).map(([k, v]) => k + ': ' + v).join(', '));
      const ls = Object.entries(sum.lessons).map(([k, v]) => 'Lektion ' + k + ': ' + v);
      if (ls.length) lines.push(ls.join(', ') + (sum.noLesson ? ', ohne Lektion: ' + sum.noLesson : ''));
    }
    if (enriched) lines.push(plural(enriched, 'vorhandenes Wort bekommt', 'vorhandene Wörter bekommen') + ' Satz oder Bild dazu.');
    const skipped = Math.max(0, r.duplicates - enriched);
    if (skipped) lines.push(skipped + ' schon vorhanden (werden übersprungen).');
    if (r.errors.length) {
      lines.push(r.errors.length + ' Zeile(n) nicht lesbar: ' +
        r.errors.slice(0, 5).map(e => 'Zeile ' + e.line + ' (' + e.reason + ')').join('; ') + '.');
    }
    $('previewText').textContent = lines.join('\n');
    $('btnOk').classList.toggle('hidden', !r.added.length && !enriched);
    $('previewBox').classList.remove('hidden');
    $('ioMsg').classList.add('hidden');
    $('previewBox').scrollIntoView({ block: 'nearest' });
  }

  function confirmImport() {
    if (!pending) return;
    const n = pending.added.length;
    const m = C.applyEnrich(state.cards, pending.enrich, false);
    addCards(pending.added);
    closePreview();
    save();
    renderWords();
    const parts = [];
    if (n) parts.push(plural(n, 'neue Vokabel', 'neue Vokabeln') + ' gespeichert');
    if (m) parts.push(plural(m, 'Wort', 'Wörter') + ' ergänzt');
    flash('ioMsg', '✓ ' + (parts.join(', ') || 'Nichts zu ändern') + '.');
    $('io').value = '';
  }

  function closePreview() {
    pending = null;
    $('previewBox').classList.add('hidden');
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = $('promptOut');
      ta.value = text;
      ta.classList.remove('hidden');
      ta.focus(); ta.select();
      try {
        if (document.execCommand('copy')) { ta.classList.add('hidden'); return true; }
      } catch (e2) { /* von Hand kopieren */ }
      return false;
    }
  }

  // Aufträge für den KI-Bot
  function missingSentence(lesson) {
    return state.cards.filter(c => !c.sentence && (c.lesson || '') === lesson);
  }
  function refreshEnrichLessons() {
    const sel = $('enrichLesson');
    const old = sel.value;
    sel.innerHTML = '';
    const lessons = C.lessonsOf(state.cards);
    if (state.cards.some(c => !c.lesson)) lessons.push('');
    lessons.forEach(l => {
      const n = missingSentence(l).length;
      sel.add(new Option(lessonName(l) + ' (' + n + ' ohne Satz)', l));
    });
    const first = lessons.find(l => missingSentence(l).length);
    sel.value = lessons.includes(old) ? old : (first != null ? first : lessons[0] || '');
  }
  function copyPrompt(text, done) {
    $('promptOut').classList.add('hidden');
    copyText(text).then(ok => flash('promptMsg',
      ok ? done : 'Kopieren geht nicht automatisch. Bitte den Text unten markieren und kopieren.', !ok));
  }
  function copyEnrichPrompt() {
    const cards = missingSentence($('enrichLesson').value);
    if (!cards.length) return flash('promptMsg', 'In dieser Lektion haben alle Wörter schon einen Satz.', true);
    const part = cards.slice(0, 40);
    copyPrompt(window.VocabPrompts.enrich(part.map(c => c.de + ';' + c.en).join('\n')),
      '✓ Auftrag mit ' + plural(part.length, 'Wort', 'Wörtern') + ' kopiert.' +
      (cards.length > part.length ? ' Danach kannst du die restlichen ' + (cards.length - part.length) + ' holen.' : ''));
  }

  function fillYearSelect(sel, withNone) {
    sel.innerHTML = '';
    if (withNone) sel.add(new Option('keine', ''));
    for (let y = C.YEAR_MIN; y <= C.YEAR_MAX; y++) sel.add(new Option('Schuljahr ' + y, String(y)));
  }

  function refreshExportValues() {
    const scope = $('exScope').value;
    const sel = $('exValue');
    sel.innerHTML = '';
    if (scope === 'all') { sel.classList.add('hidden'); return; }
    sel.classList.remove('hidden');
    if (scope === 'year') {
      fillYearSelect(sel, false);
    } else {
      const lessons = C.lessonsOf(state.cards);
      if (!lessons.length) sel.add(new Option('(keine Lektionen)', ''));
      lessons.forEach(l => sel.add(new Option('Lektion ' + l, l)));
    }
  }

  function exportText() {
    const scope = { type: $('exScope').value, value: $('exValue').value };
    const cards = C.selectForExport(state.cards, scope);
    if (!cards.length) return flash('exMsg', 'Nichts zum Exportieren in dieser Auswahl.', true);
    const txt = C.formatLines(cards);
    closePreview();
    $('io').value = txt;
    copyText(txt).then(ok => {
      flash('exMsg', ok
        ? '✓ ' + plural(cards.length, 'Vokabel', 'Vokabeln') + ' in der Zwischenablage. Jetzt z.B. in WhatsApp einfügen.'
        : 'Kopieren geht nicht automatisch. Text im Feld markieren und kopieren.', !ok);
    });
  }

  // ---------- Eltern: Lernstand, Auswertung, Einstellungen ----------
  function renderParents() {
    const now = Date.now();
    const stats = $('repStats');
    stats.innerHTML = '';
    const stat = (value, label) => {
      const t = el('div', 'stat');
      t.append(el('b', null, String(value)), el('span', null, label));
      stats.appendChild(t);
    };
    stat(L.plan(state.cards, { now }).dueTotal, 'heute fällig');
    stat(state.game.days.length, 'Trainingstage');
    stat(state.cards.filter(L.isMastered).length, 'Wörter sitzen');
    stat(state.game.spoken, 'gesprochen');

    const counts = L.boxCounts(state.cards);
    const max = Math.max(1, ...counts);
    const bars = $('boxBars');
    bars.innerHTML = '';
    counts.forEach((n, i) => {
      const li = el('li');
      const track = el('span', 'track');
      const fill = el('span');
      fill.style.width = (100 * n / max) + '%';
      track.appendChild(fill);
      li.append(el('span', null, i === 0 ? 'neu' : 'Stufe ' + i), track, el('b', null, String(n)));
      bars.appendChild(li);
    });
    renderReport();
    renderSettings();
  }

  function renderSettings() {
    $('setMode').value = state.settings.mode;
    $('setDir').value = state.settings.direction;
    $('setTimer').value = String(state.settings.timer);
    $('setSize').value = state.settings.size;
    $('setSound').checked = !!state.settings.sound;
    $('voiceHint').textContent = voice ? '' : 'Auf diesem Gerät wurde keine englische Stimme gefunden. Die App funktioniert auch ohne Ton.';
  }

  function saveSettings() {
    state.settings.mode = $('setMode').value;
    state.settings.direction = $('setDir').value;
    state.settings.timer = Number($('setTimer').value);
    state.settings.size = $('setSize').value;
    state.settings.sound = $('setSound').checked;
    save();
    flash('setMsg', '✓ Gespeichert.');
  }

  function resetProgress() {
    if (!confirm('Lernfortschritt zurücksetzen? Lernstufen, Fälligkeiten, Richtig/Falsch-Zähler und der Verlauf werden gelöscht. ' +
      'Die Vokabeln bleiben. ' + state.game.name + ', Sterne, Kleiderschrank und Abzeichen bleiben auch.')) return;
    state.cards.forEach(c => {
      c.score = 0; c.right = 0; c.wrong = 0; c.box = 0; c.due = null; delete c.started; delete c.spoken;
    });
    state.history = [];
    save();
    renderParents();
    flash('setMsg', 'Lernfortschritt zurückgesetzt.');
  }

  let reportMode = 'day';

  function fmtLocalDate(d) {
    return C.fmtDay(C.dayKey(d.getTime())) + ' ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function openHtml(html) {
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    const w = window.open(url, '_blank');
    if (!w) flash('repMsg', 'Das Fenster wurde blockiert. Bitte Pop-ups für diese Seite erlauben.', true);
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function renderReport() {
    const rep = C.report(state.history, { top: 10 });
    $('repSummary').textContent = rep.total
      ? rep.total + ' Antworten an ' + rep.days.length + ' Tag(en), davon ' + rep.percent + ' % richtig.'
      : 'Noch keine Antworten. Nach dem ersten Training erscheint hier die Auswertung.';
    $('btday').classList.toggle('on', reportMode === 'day');
    $('bweek').classList.toggle('on', reportMode === 'week');
    if (reportMode === 'day') {
      $('repTable').innerHTML = C.reportTableHtml(rep.days, C.fmtDay);
    } else {
      $('repTable').innerHTML = C.reportTableHtml(rep.weeks, k => 'Woche ab ' + C.fmtDay(k));
    }
    const ul = $('repMistakes');
    ul.innerHTML = '';
    if (!rep.topMistakes.length) {
      ul.innerHTML = '<li><span class="hint">Keine Fehler erfasst.</span></li>';
      return;
    }
    rep.topMistakes.forEach(m => {
      const li = document.createElement('li');
      const box = document.createElement('span');
      box.textContent = m.de + ' = ' + m.en;
      const hint = document.createElement('span');
      hint.className = 'hint';
      hint.textContent = m.wrong + ' von ' + m.total + ' falsch';
      li.appendChild(box); li.appendChild(hint);
      ul.appendChild(li);
    });
  }

  function printReport() {
    const rep = C.report(state.history, { top: 15 });
    const html = C.renderReportHtml(rep, {
      title: 'Lernbericht Vokabeln',
      generated: 'Erstellt am ' + fmtLocalDate(new Date())
    });
    openHtml(html);
  }

  // ---------- Probe-Klausur ----------
  let exam = null;   // { questions, responses, graded }

  function renderExamSetup() {
    const pool = C.filterCards(state.cards, currentFilter()).length;
    $('exPool').textContent = pool
      ? pool + ' Vokabeln in der Auswahl von der Startseite („Welche Wörter?“).'
      : 'Keine Vokabeln in der Auswahl. Bitte auf der Startseite unter „Welche Wörter?“ wählen.';
    $('btnExamCreate').disabled = pool === 0;
    $('examBox').classList.add('hidden');
    exam = null;
    renderPresets();
  }

  // Vorgegebene Klausuren (immer gleiche Fragen, offline aus der App).
  function renderPresets() {
    const box = $('examPresets');
    box.innerHTML = '';
    presetExams().forEach(ex => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn soft wide';
      b.textContent = ex.title;
      b.disabled = ex.items ? ex.items.length < 3 : presetPool(ex).length < 3;
      b.onclick = () => startPresetExam(ex);
      box.appendChild(b);
    });
  }

  function presetExams() {
    const B = window.VocabBundles, S = window.VocabSentences;
    return (B && B.exams ? B.exams : []).concat(S && S.exams ? S.exams : []);
  }
  function presetPool(ex) {
    return state.cards.filter(c => ex.lessons.includes(c.lesson) && C.isEasyCard(c));
  }

  function startPresetExam(ex) {
    let questions;
    if (ex.items) {
      // Lücken füllen oder Sätze bilden: 10 feste Aufgaben, alles getippt.
      questions = C.sentenceQuestions(ex.items, ex.kind, { count: 10, rng: C.seededRng(200 + ex.n) });
    } else {
      // Vokabel-Klausuren für Einsteiger: 10 Fragen, nur Eintippen, Deutsch -> Englisch, kurze Wörter.
      questions = C.buildExam(presetPool(ex), {
        count: 10, types: ['write'], direction: 'de-en', rng: C.seededRng(100 + ex.n)
      });
    }
    exam = { questions, responses: questions.map(() => null), graded: false, title: ex.title };
    renderExam();
    showExam(ex.title);
  }

  function showExam(title) {
    $('examTitle').textContent = title;
    $('examBox').classList.remove('hidden');
    $('examResult').classList.add('hidden');
    $('examBox').scrollIntoView({ block: 'start' });
  }

  function createExam() {
    const pool = C.filterCards(state.cards, currentFilter());
    const types = [];
    if ($('exWrite').checked) types.push('write');
    if ($('exChoice').checked) types.push('choice');
    if ($('exTf').checked) types.push('tf');
    if (!pool.length) return;
    if (!types.length) { $('exPool').textContent = 'Bitte mindestens eine Aufgabenart wählen.'; return; }
    const questions = C.buildExam(pool, { count: Number($('exCount').value), types });
    exam = { questions, responses: questions.map(() => null), graded: false };
    renderExam();
    showExam('Eigene Klausur');
  }

  function renderExam() {
    const ol = $('examList');
    ol.innerHTML = '';
    exam.questions.forEach((q, i) => {
      const li = document.createElement('li');
      li.className = 'exq';
      const text = document.createElement('div');
      text.textContent = C.examQuestionText(q);
      li.appendChild(text);
      const set = v => { exam.responses[i] = v; renderExam(); };
      if (q.type === 'write' || q.type === 'gap' || q.type === 'build') {
        const input = document.createElement('input');
        input.type = 'text'; input.autocomplete = 'off'; input.autocapitalize = 'off'; input.spellcheck = false;
        input.value = exam.responses[i] || '';
        input.disabled = exam.graded;
        input.addEventListener('input', () => { exam.responses[i] = input.value; });
        li.appendChild(input);
      } else {
        const opts = q.type === 'choice'
          ? q.options.map((t, j) => ({ label: (j + 1) + ') ' + t, value: j }))
          : [{ label: 'stimmt', value: true }, { label: 'stimmt nicht', value: false }];
        const row = document.createElement('div');
        row.className = 'opts2';
        opts.forEach(o => {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = o.label;
          b.disabled = exam.graded;
          if (exam.responses[i] === o.value) b.classList.add('sel');
          b.onclick = () => set(o.value);
          row.appendChild(b);
        });
        li.appendChild(row);
      }
      if (exam.graded) {
        const ok = C.gradeExam([q], [exam.responses[i]])[0];
        li.classList.add(ok ? 'ok' : 'bad');
        const sol = document.createElement('div');
        sol.className = 'hint';
        sol.textContent = q.type === 'tf'
          ? (q.truth ? 'Richtig: stimmt' : 'Richtig: stimmt nicht, richtig wäre ' + q.solution)
          : (q.type === 'choice' ? 'Richtig: ' + q.options[q.correctIndex] : 'Richtig: ' + q.solution);
        li.appendChild(sol);
      }
      ol.appendChild(li);
    });
  }

  function gradeExamNow() {
    if (!exam) return;
    const res = C.gradeExam(exam.questions, exam.responses);
    const right = res.filter(Boolean).length;
    exam.graded = true;
    renderExam();
    $('examResult').textContent = 'Ergebnis: ' + right + ' von ' + exam.questions.length + ' richtig (' +
      Math.round(100 * right / exam.questions.length) + ' %).';
    $('examResult').classList.remove('hidden');
    $('examResult').classList.remove('err');
    $('examBox').scrollIntoView({ block: 'start' });
  }

  // ---------- Verdrahtung ----------
  $('tabbar').querySelectorAll('button').forEach(b => { b.onclick = () => open(b.dataset.view); });
  $('startMascot').onclick = () => open('viewPet');
  $('btnToday').onclick = () => startTraining({ extra: !!$('btnToday').dataset.extra });
  $('btnExtra').onclick = () => startTraining({ extra: true });

  $('btnRename').onclick = rename;
  $('nameInput').addEventListener('keydown', e => { if (e.key === 'Enter') rename(); });

  $('gameClose').onclick = () => { stopGame(); goHome(); };
  $('quizClose').onclick = quitRound;
  $('btnHome').onclick = goHome;

  $('btnReveal').onclick = () => {
    $('revealed').classList.remove('hidden');
    $('btnReveal').classList.add('hidden');
    $('selfJudge').classList.remove('hidden');
  };
  $('btnRight').onclick = () => answer(true, -1);
  $('btnWrong').onclick = () => answer(false, -1);
  $('btnCheck').onclick = () => {
    if (!session || session.locked || !$('typeInput').value.trim()) return;
    answer(C.checkSpelling($('typeInput').value, session.current.q.answer), -1);
  };
  $('typeInput').addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    $('btnCheck').click();
  });
  $('areaChoice').querySelectorAll('button').forEach(b => {
    b.addEventListener('click', () => {
      if (!session || session.locked) return;
      const i = Number(b.dataset.i);
      answer(i === session.current.options.correctIndex, i);
    });
  });
  $('btnNext').onclick = () => { if (session) nextQuestion(); };

  $('btnAdd').onclick = addWord;
  $('addEn').addEventListener('keydown', e => { if (e.key === 'Enter') addWord(); });

  $('btnPromptPhotos').onclick = () => copyPrompt(window.VocabPrompts.photos, '✓ Auftrag kopiert. Jetzt im Bot einfügen und die Fotos dazulegen.');
  $('btnPromptEnrich').onclick = copyEnrichPrompt;
  $('btnPaste').onclick = async () => {
    try {
      const t = await navigator.clipboard.readText();
      closePreview();
      $('io').value = t;
      flash('ioMsg', t ? 'Eingefügt. Jetzt auf „Prüfen“ tippen.' : 'Die Zwischenablage ist leer.', !t);
    } catch (e) {
      $('io').focus();
      flash('ioMsg', 'Zugriff auf Zwischenablage nicht erlaubt. Bitte lange ins Feld drücken, „Einfügen“ wählen, dann „Prüfen“.', true);
    }
  };
  $('ioFile').addEventListener('change', () => {
    const file = $('ioFile').files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      $('io').value = String(reader.result);
      previewImport();
    };
    reader.onerror = () => flash('ioMsg', 'Die Datei ließ sich nicht lesen.', true);
    reader.readAsText(file);
    $('ioFile').value = '';
  });
  $('btnPreview').onclick = previewImport;
  $('btnOk').onclick = confirmImport;
  $('btnCancel').onclick = () => { closePreview(); flash('ioMsg', 'Import abgebrochen. Nichts gespeichert.'); };
  $('io').addEventListener('input', closePreview);
  $('exScope').addEventListener('change', refreshExportValues);
  $('btnExport').onclick = exportText;

  $('btday').onclick = () => { reportMode = 'day'; renderReport(); };
  $('bweek').onclick = () => { reportMode = 'week'; renderReport(); };
  $('btnReportPrint').onclick = printReport;
  ['setSize', 'setSound', 'setMode', 'setDir', 'setTimer'].forEach(id => $(id).addEventListener('change', saveSettings));
  $('btnReset').onclick = resetProgress;

  $('btnExamCreate').onclick = createExam;
  $('btnExamGrade').onclick = gradeExamNow;

  // Wird die App am nächsten Tag wieder geöffnet, soll der Start den neuen Tag zeigen.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !$('viewStart').classList.contains('hidden')) renderStart();
  });

  if ('serviceWorker' in navigator) {
    // Neue Fassung geladen: Startseite einmal neu laden, aber nie mitten in einer Runde oder Eingabe.
    const hadWorker = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadWorker || reloaded || $('viewStart').classList.contains('hidden')) return;
      reloaded = true;
      location.reload();
    });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(() => {});
  }

  // Vorgegebene Listen einmalig übernehmen (vorhandene Vokabeln bleiben mit Id, Score und Verlauf erhalten).
  function applyBundles() {
    const B = window.VocabBundles;
    if (!state.bundles || typeof state.bundles !== 'object') state.bundles = {};
    if (!B) return;
    B.list.forEach(item => {
      if (state.bundles[item.id]) return;
      const r = C.mergeBundle(state.cards, item.text);
      state.cards.push(...r.added);
      state.bundles[item.id] = { added: r.added.length, updated: r.updated, at: Date.now() };
    });
  }
  // Sätze und Bilder einmalig ergänzen. Legt nie Wörter an: Gelöschtes bleibt gelöscht.
  function applyExtras() {
    const X = window.VocabExtras;
    if (!X) return;
    X.list.forEach(item => {
      if (state.bundles[item.id]) return;
      const r = C.parseLines(item.text, state.cards);
      state.bundles[item.id] = { enriched: C.applyEnrich(state.cards, r.enrich, true), at: Date.now() };
    });
  }
  applyBundles();
  applyExtras();
  L.migrate(state.cards, Date.now());
  state.game = G.ensure(state.game);

  fillYearSelect($('ioYear'), true);
  save();
  goHome();
})();
