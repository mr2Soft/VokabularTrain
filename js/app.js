/* UI und Spielablauf des Vokabel-Hüpfballs. Logik liegt in core.js (VocabCore). */
(function () {
  'use strict';
  const C = window.VocabCore;
  const KEY = 'vokabel-huepfball.v1';

  // Startvokabeln (Beispiele). "sie" hat zwei Bedeutungen, daher zwei Einträge.
  const SEED = [
    ['ich', 'I'], ['du', 'you'], ['er', 'he'], ['sie', 'she'], ['sie', 'they'],
    ['es', 'it'], ['wir', 'we'], ['haben', 'to have'], ['sein', 'to be'],
    ['meins', 'mine'], ['deins', 'yours'], ['ihrs', 'hers']
  ];

  const $ = id => document.getElementById(id);
  let state = load();
  let session = null;   // aktuelle Runde
  let timer = null;     // Timer-Handle
  let fillTimer = null;

  // ---------- Speicher ----------
  function defaultState() {
    return {
      cards: SEED.map(([de, en]) => C.makeCard(de, en)),
      history: [],
      settings: { mode: 'choice', direction: 'mix', timer: 0 }
    };
  }
  function allFilter() {
    const years = []; for (let y = C.YEAR_MIN; y <= C.YEAR_MAX; y++) years.push(String(y));
    years.push(C.NONE);
    const lessons = C.lessonsOf(state ? state.cards : []).concat([C.NONE]);
    return { years, lessons, seenLessons: lessons.slice() };
  }
  function load() {
    let s = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) s = JSON.parse(raw);
    } catch (e) { s = null; /* kaputte Daten -> Neustart mit Startvokabeln */ }
    if (!s || !Array.isArray(s.cards)) return defaultState();
    // Bestehende Daten (ohne Verlauf) bleiben voll nutzbar: fehlender Verlauf wird leer angelegt.
    if (!Array.isArray(s.history)) s.history = [];
    s.settings = Object.assign({ mode: 'choice', direction: 'mix', timer: 0 }, s.settings || {});
    if (!s.settings.filter) s.settings.filter = null;   // null = alle, wird beim Start gesetzt
    return s;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* Speicher voll/gesperrt */ }
  }

  // ---------- Ansichten ----------
  const views = ['viewStart', 'viewQuiz', 'viewResult', 'viewWords', 'viewSettings', 'viewReport', 'viewExam'];
  function show(id) {
    views.forEach(v => $(v).classList.toggle('hidden', v !== id));
    window.scrollTo(0, 0);
  }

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

  function renderChips() {
    const f = currentFilter();
    const yearsAll = []; for (let y = C.YEAR_MIN; y <= C.YEAR_MAX; y++) yearsAll.push(String(y));
    yearsAll.push(C.NONE);
    const lessonsAll = C.lessonsOf(state.cards).concat([C.NONE]);

    function chips(container, values, selected, labelOf, key) {
      container.innerHTML = '';
      const allOn = values.every(v => selected.includes(v));
      const allBtn = document.createElement('button');
      allBtn.className = 'chip all' + (allOn ? ' on' : '');
      allBtn.textContent = allOn ? 'Alle ✓' : 'Alle';
      allBtn.onclick = () => {
        const cur = currentFilter()[key];
        const everything = values.every(v => cur.includes(v));
        currentFilter()[key] = everything ? [] : values.slice();
        save(); renderStart();
      };
      container.appendChild(allBtn);
      values.forEach(v => {
        const b = document.createElement('button');
        const on = selected.includes(v);
        b.className = 'chip' + (on ? ' on' : '');
        b.textContent = labelOf(v);
        b.onclick = () => {
          const cur = currentFilter()[key];
          currentFilter()[key] = cur.includes(v) ? cur.filter(x => x !== v) : cur.concat([v]);
          save(); renderStart();
        };
        container.appendChild(b);
      });
    }
    chips($('yearChips'), yearsAll, f.years,
      v => v === C.NONE ? 'ohne' : v, 'years');
    chips($('lessonChips'), lessonsAll, f.lessons,
      v => v === C.NONE ? 'ohne' : v, 'lessons');
  }

  function poolCount() {
    return C.filterCards(state.cards, currentFilter()).length;
  }

  function renderStart() {
    const n = state.cards.length;
    const pool = poolCount();
    if (n === 0) {
      $('poolInfo').textContent = 'Noch keine Vokabeln. Bitte zuerst unter "Wörter" welche eintragen.';
    } else {
      $('poolInfo').textContent = pool + ' von ' + n + ' Vokabeln in dieser Auswahl.';
    }
    renderChips();
    $('btnPlay').disabled = pool === 0;
    $('btnPractice').disabled = pool === 0;
  }

  function isOver() {
    return session.asked >= C.ROUND_LENGTH || (!session.practice && session.lives <= 0);
  }

  // ---------- Runde ----------
  function startRound(practice) {
    const pool = C.filterCards(state.cards, currentFilter());
    if (pool.length === 0) return;
    if (state.settings.mode === 'choice' && pool.length < 3) {
      alert('Für den Auswahlmodus braucht es in dieser Auswahl mindestens 3 Vokabeln.');
      return;
    }
    save();
    session = { practice: !!practice, pool, lives: C.LIVES, asked: 0, results: [], current: null, locked: false, lastId: null };
    show('viewQuiz');
    nextQuestion();
  }

  function nextQuestion() {
    clearTimer();
    if (isOver()) return finishRound();
    const card = C.pickCard(session.pool, Math.random, session.lastId, session.practice);
    const dir = C.pickDirection(state.settings.direction);
    const q = C.questionFor(card, dir);
    let options = null;
    if (state.settings.mode === 'choice') {
      options = C.pickOptions(session.pool, card, dir);
      if (!options) return nextQuestion(); // sollte nicht passieren, sicherheitshalber
    }
    session.current = { card, dir, q, options };
    session.locked = false;
    session.lastId = card.id;
    session.asked++;

    $('qCount').textContent = 'Frage ' + session.asked + ' / ' + C.ROUND_LENGTH;
    renderLives();
    $('direction').textContent = q.from === 'de' ? 'Deutsch → Englisch' : 'Englisch → Deutsch';
    $('prompt').textContent = q.prompt;
    $('feedback').textContent = '';
    $('feedback').style.color = '';
    $('btnNext').classList.add('hidden');
    $('ball').className = '';
    $('ball').style.left = '50%';
    $('areaSelf').classList.add('hidden');
    $('areaType').classList.add('hidden');
    $('areaChoice').classList.add('hidden');
    $('revealed').classList.add('hidden');
    $('selfJudge').classList.add('hidden');
    $('btnReveal').classList.remove('hidden');

    const mode = state.settings.mode;
    if (mode === 'self') {
      $('areaSelf').classList.remove('hidden');
      $('revealed').textContent = q.answer;
    } else if (mode === 'type') {
      $('areaType').classList.remove('hidden');
      $('typeInput').value = '';
      setTimeout(() => $('typeInput').focus(), 50);
    } else {
      $('areaChoice').classList.remove('hidden');
      const btns = $('areaChoice').querySelectorAll('button');
      btns.forEach((b, i) => { b.querySelector('.t').textContent = options.options[i]; b.disabled = false; });
    }
    startTimer();
  }

  function renderLives() {
    if (session.practice) { $('lives').textContent = '📚 Üben'; return; }
    $('lives').textContent = '❤️'.repeat(Math.max(0, session.lives)) + '🤍'.repeat(C.LIVES - Math.max(0, session.lives));
  }

  // Timer (nur wenn eingestellt)
  function startTimer() {
    const secs = Number(state.settings.timer) || 0;
    const bar = $('timerBar');
    bar.classList.toggle('hidden', secs === 0);
    if (!secs) return;
    const fill = $('timerFill');
    fill.style.transition = 'none';
    fill.style.width = '100%';
    void fill.offsetWidth;
    fill.style.transition = 'width ' + secs + 's linear';
    fill.style.width = '0%';
    timer = setTimeout(() => {
      if (session.locked) return;
      answer(false, -1); // Zeit abgelaufen = falsch
    }, secs * 1000);
  }
  function clearTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
    if (fillTimer) clearTimeout(fillTimer);
    fillTimer = null;
    const fill = $('timerFill');
    if (fill) { fill.style.transition = 'none'; fill.style.width = '100%'; }
  }

  // Antwort auswerten. choiceIndex nur im Auswahlmodus.
  function answer(correct, choiceIndex) {
    if (session.locked) return;
    session.locked = true;
    clearTimer();
    const { card, q, options } = session.current;
    C.applyAnswer(card, correct);
    state.history = C.recordAnswer(state.history, card, correct);
    save();
    session.results.push({ id: card.id, de: card.de, en: card.en, correct });
    if (!correct && !session.practice) session.lives--;

    const ball = $('ball');
    if (options) {
      const lanes = ['16.6%', '50%', '83.3%'];
      ball.style.left = lanes[choiceIndex];
      ball.classList.add('hop');
      fillTimer = setTimeout(() => ball.classList.remove('hop'), 500);
    }
    if (choiceIndex >= 0 && options) {
      options.options.forEach((_, i) => { $('areaChoice').querySelectorAll('button')[i].disabled = true; });
    }

    // Anzeige Feedback
    setTimeout(() => {
      if (correct) {
        ball.className = 'happy';
        $('feedback').style.color = 'var(--good)';
        $('feedback').textContent = pickPraise();
      } else {
        ball.className = 'sad';
        $('feedback').style.color = 'var(--bad)';
        $('feedback').textContent = (choiceIndex < 0 ? 'Zu langsam! ' : 'Leider falsch. ') + 'Richtig: ' + q.answer;
      }
      renderLives();
      const delay = correct ? 1100 : 1800;
      if (isOver()) {
        $('btnNext').textContent = 'Weiter zur Auswertung';
      } else {
        $('btnNext').textContent = 'Weiter';
      }
      $('btnNext').classList.remove('hidden');
      clearTimeout(fillTimer);
      fillTimer = setTimeout(() => { if (!$('btnNext').classList.contains('hidden')) goNext(); }, delay + 1200);
    }, 480);
  }

  function goNext() {
    if (fillTimer) clearTimeout(fillTimer);
    fillTimer = null;
    nextQuestion();
  }

  function pickPraise() {
    const list = ['Super! 🎉', 'Richtig! ⭐', 'Yes! 🥳', 'Perfekt! 🙌', 'Klasse! 👏'];
    return list[Math.floor(Math.random() * list.length)];
  }

  // Ergebnis
  function finishRound() {
    clearTimer();
    const right = session.results.filter(r => r.correct).length;
    const total = session.results.length;
    const gameOver = !session.practice && session.lives <= 0;
    $('resultTitle').textContent = session.practice ? '📚 Übungsrunde geschafft!' : (gameOver ? '😵 Game Over' : '🏁 Geschafft!');
    $('resultRound').textContent = 'Diese Runde: ' + right + ' von ' + total + ' richtig.';
    const ev = C.evaluate(state.cards);
    fillList('listKnown', ev.known);
    fillList('listUnknown', ev.unknown);
    fillList('listPractising', ev.practising);
    show('viewResult');
  }
  function fillList(id, cards) {
    const ul = $(id);
    ul.innerHTML = '';
    if (!cards.length) {
      ul.innerHTML = '<li><span class="hint">–</span></li>';
      return;
    }
    cards.forEach(c => {
      const li = document.createElement('li');
      li.innerHTML = '<span></span><span class="hint"></span>';
      li.firstChild.textContent = c.de + ' = ' + c.en;
      li.lastChild.textContent = '✓' + c.right + ' ✗' + c.wrong;
      ul.appendChild(li);
    });
  }

  // ---------- Wörter ----------
  function renderWords() {
    const ul = $('wordList');
    ul.innerHTML = '';
    if (!state.cards.length) {
      ul.innerHTML = '<li><span class="hint">Noch keine Vokabeln.</span></li>';
      return;
    }
    state.cards.slice().sort((a, b) => a.de.localeCompare(b.de, 'de')).forEach(c => {
      const li = document.createElement('li');
      const box = document.createElement('span');
      box.textContent = c.de + ' = ' + c.en;
      const meta = [c.year ? 'Schuljahr ' + c.year : '', c.lesson ? 'Lektion ' + c.lesson : '', c.info].filter(Boolean).join(' · ');
      if (meta) {
        const sub = document.createElement('div');
        sub.className = 'sub';
        sub.textContent = meta;
        box.appendChild(sub);
      }
      const del = document.createElement('button');
      del.textContent = '🗑';
      del.title = 'Löschen';
      del.addEventListener('click', () => {
        if (!confirm('"' + c.de + ' = ' + c.en + '" löschen?')) return;
        state.cards = state.cards.filter(x => x.id !== c.id);
        save(); renderWords();
      });
      li.appendChild(box); li.appendChild(del);
      ul.appendChild(li);
    });
  }
  function flash(id, text, isErr) {
    const el = $(id);
    el.textContent = text;
    el.classList.remove('hidden');
    el.classList.toggle('err', !!isErr);
  }

  function addWord() {
    const de = C.normalize($('addDe').value), en = C.normalize($('addEn').value);
    if (!de || !en) return flash('addMsg', 'Bitte Deutsch und Englisch ausfüllen.', true);
    const r = C.parseLines(de + ';' + en, state.cards);
    if (!r.added.length) return flash('addMsg', 'Diese Vokabel gibt es schon.', true);
    state.cards.push(r.added[0]);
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
    pending = r;
    const sum = C.summarize(r.added);
    const lines = [];
    if (!r.added.length) {
      lines.push('Keine neuen Vokabeln gefunden.');
    } else {
      lines.push('Gefunden: ' + sum.count + ' Vokabel' + (sum.count === 1 ? '' : 'n') + '.');
      lines.push(Object.entries(sum.years).map(([k, v]) => k + ': ' + v).join(', '));
      const ls = Object.entries(sum.lessons).map(([k, v]) => 'Lektion ' + k + ': ' + v);
      if (ls.length) lines.push(ls.join(', ') + (sum.noLesson ? ', ohne Lektion: ' + sum.noLesson : ''));
    }
    if (r.duplicates) lines.push(r.duplicates + ' schon vorhanden (werden übersprungen).');
    if (r.errors.length) {
      lines.push(r.errors.length + ' Zeile(n) nicht lesbar: ' +
        r.errors.slice(0, 5).map(e => 'Zeile ' + e.line + ' (' + e.reason + ')').join('; ') + '.');
    }
    $('previewText').textContent = lines.join('\n');
    $('previewText').style.whiteSpace = 'pre-line';
    $('btnOk').classList.toggle('hidden', !r.added.length);
    $('previewBox').classList.remove('hidden');
    $('ioMsg').classList.add('hidden');
  }

  function confirmImport() {
    if (!pending || !pending.added.length) return;
    const n = pending.added.length;
    pending.added.forEach(c => state.cards.push(c));
    pending = null;
    save();
    renderWords();
    closePreview();
    flash('ioMsg', '✓ ' + n + ' Vokabel' + (n === 1 ? '' : 'n') + ' gespeichert.');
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
      const ta = $('io');
      ta.focus(); ta.select();
      try { return document.execCommand('copy'); } catch (e2) { return false; }
    }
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
      const lessons = [...new Set(state.cards.map(c => c.lesson).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, 'de', { numeric: true }));
      if (!lessons.length) sel.add(new Option('(keine Lektionen)', ''));
      lessons.forEach(l => sel.add(new Option('Lektion ' + l, l)));
    }
  }

  function exportText() {
    const scope = { type: $('exScope').value, value: $('exValue').value };
    const cards = C.selectForExport(state.cards, scope);
    if (!cards.length) return flash('ioMsg', 'Nichts zum Exportieren in dieser Auswahl.', true);
    const txt = C.formatLines(cards);
    $('io').value = txt;
    copyText(txt).then(ok => {
      flash('ioMsg', ok
        ? '✓ ' + cards.length + ' Vokabel' + (cards.length === 1 ? '' : 'n') + ' in der Zwischenablage. Jetzt z.B. in WhatsApp einfügen.'
        : 'Kopieren geht nicht automatisch. Text im Feld markieren und kopieren.', !ok);
    });
  }

  // ---------- Einstellungen ----------
  function renderSettings() {
    $('setMode').value = state.settings.mode;
    $('setDir').value = state.settings.direction;
    $('setTimer').value = String(state.settings.timer);
  }

  // ---------- Auswertung für die Eltern ----------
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
      : 'Noch keine Antworten. Spiele eine Runde, dann erscheint hier die Auswertung.';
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
      ? pool + ' Vokabeln in der Auswahl von der Startseite (Schuljahr und Lektion).'
      : 'Keine Vokabeln in der Auswahl. Bitte auf der Startseite Schuljahr/Lektion wählen.';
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
      b.className = 'big secondary';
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
    $('examBox').classList.remove('hidden');
    $('examResult').classList.add('hidden');
    window.scrollTo(0, 0);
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
    $('examBox').classList.remove('hidden');
    $('examResult').classList.add('hidden');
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
    window.scrollTo(0, 0);
  }

  // ---------- Verdrahtung ----------
  $('navStart').onclick = () => { renderStart(); show('viewStart'); };
  $('navReport').onclick = () => { renderReport(); show('viewReport'); };
  $('navExam').onclick = () => { renderExamSetup(); show('viewExam'); };
  $('btday').onclick = () => { reportMode = 'day'; renderReport(); };
  $('bweek').onclick = () => { reportMode = 'week'; renderReport(); };
  $('btnReportPrint').onclick = printReport;
  $('btnExamCreate').onclick = createExam;
  $('btnExamGrade').onclick = gradeExamNow;
  $('navWords').onclick = () => { renderWords(); $('ioMsg').classList.add('hidden'); show('viewWords'); };
  $('navSettings').onclick = () => { renderSettings(); show('viewSettings'); };
  $('btnPlay').onclick = () => startRound(false);
  $('btnPractice').onclick = () => startRound(true);
  $('btnAgain').onclick = () => { renderStart(); show('viewStart'); };

  $('btnReveal').onclick = () => {
    $('revealed').classList.remove('hidden');
    $('btnReveal').classList.add('hidden');
    $('selfJudge').classList.remove('hidden');
  };
  $('btnRight').onclick = () => answer(true, -1);
  $('btnWrong').onclick = () => answer(false, -1);
  $('btnCheck').onclick = () => {
    if (session.locked) return;
    const ok = C.checkSpelling($('typeInput').value, session.current.q.answer);
    answer(ok, -1);
  };
  $('typeInput').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnCheck').click(); });
  $('areaChoice').querySelectorAll('button').forEach(b => {
    b.addEventListener('click', () => {
      if (session.locked) return;
      const i = Number(b.dataset.i);
      answer(i === session.current.options.correctIndex, i);
    });
  });
  $('btnNext').onclick = () => {
    if (isOver()) return finishRound();
    goNext();
  };

  $('btnAdd').onclick = addWord;
  $('addEn').addEventListener('keydown', e => { if (e.key === 'Enter') addWord(); });

  $('btnPaste').onclick = async () => {
    try {
      const t = await navigator.clipboard.readText();
      $('io').value = t;
      flash('ioMsg', t ? 'Eingefügt. Jetzt auf "Importieren" tippen.' : 'Die Zwischenablage ist leer.', !t);
    } catch (e) {
      $('io').focus();
      flash('ioMsg', 'Zugriff auf Zwischenablage nicht erlaubt. Bitte den Text lange ins Feld drücken und "Einfügen" wählen, dann Importieren.', true);
    }
  };
  $('btnPreview').onclick = previewImport;
  $('btnOk').onclick = confirmImport;
  $('btnCancel').onclick = () => { closePreview(); flash('ioMsg', 'Import abgebrochen. Nichts gespeichert.'); };
  $('io').addEventListener('input', closePreview);
  $('exScope').addEventListener('change', refreshExportValues);
  $('btnExport').onclick = exportText;

  $('btnSaveSettings').onclick = () => {
    state.settings.mode = $('setMode').value;
    state.settings.direction = $('setDir').value;
    state.settings.timer = Number($('setTimer').value);
    save();
    renderStart(); show('viewStart');
  };
  $('btnReset').onclick = () => {
    if (!confirm('Alle Fortschritte zurücksetzen? Die Vokabeln bleiben erhalten.')) return;
    state.cards.forEach(c => { c.score = 0; c.right = 0; c.wrong = 0; });
    state.history = [];
    save();
    flash('ioMsg', 'Fortschritt zurückgesetzt.');
  };

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  // Vorgegebene Listen einmalig übernehmen (vorhandene Vokabeln bleiben mit Id, Score und Verlauf erhalten).
  function applyBundles() {
    const B = window.VocabBundles;
    if (!B) return;
    if (!state.bundles || typeof state.bundles !== 'object') state.bundles = {};
    B.list.forEach(item => {
      if (state.bundles[item.id]) return;
      const r = C.mergeBundle(state.cards, item.text);
      state.cards.push(...r.added);
      state.bundles[item.id] = { added: r.added.length, updated: r.updated, at: Date.now() };
    });
  }
  applyBundles();

  fillYearSelect($('ioYear'), true);
  refreshExportValues();
  save();
  renderStart();
  show('viewStart');
})();
