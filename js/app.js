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
      settings: { mode: 'choice', direction: 'mix', timer: 0 }
    };
  }
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && Array.isArray(s.cards)) return s;
      }
    } catch (e) { /* kaputte Daten -> Neustart mit Startvokabeln */ }
    return defaultState();
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* Speicher voll/gesperrt */ }
  }

  // ---------- Ansichten ----------
  const views = ['viewStart', 'viewQuiz', 'viewResult', 'viewWords', 'viewSettings'];
  function show(id) {
    views.forEach(v => $(v).classList.toggle('hidden', v !== id));
    window.scrollTo(0, 0);
  }

  // ---------- Start ----------
  function renderStart() {
    const n = state.cards.length;
    $('startInfo').textContent = n === 0
      ? 'Noch keine Vokabeln. Bitte zuerst unter "Wörter" welche eintragen.'
      : n + ' Vokabeln gespeichert.';
    $('btnPlay').disabled = n === 0;
  }

  // ---------- Runde ----------
  function startRound() {
    if (state.cards.length === 0) return;
    if (state.settings.mode === 'choice' && state.cards.length < 3) {
      alert('Für den Auswahlmodus braucht es mindestens 3 Vokabeln.');
      return;
    }
    session = { lives: C.LIVES, asked: 0, results: [], current: null, locked: false, lastId: null };
    show('viewQuiz');
    nextQuestion();
  }

  function nextQuestion() {
    clearTimer();
    if (session.lives <= 0 || session.asked >= C.ROUND_LENGTH) return finishRound();
    const card = C.pickCard(state.cards, Math.random, session.lastId);
    const dir = C.pickDirection(state.settings.direction);
    const q = C.questionFor(card, dir);
    let options = null;
    if (state.settings.mode === 'choice') {
      options = C.pickOptions(state.cards, card, dir);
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
    $('lives').textContent = '❤️'.repeat(session.lives) + '🤍'.repeat(C.LIVES - session.lives);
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
    save();
    session.results.push({ id: card.id, de: card.de, en: card.en, correct });
    if (!correct) session.lives--;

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
      if (session.lives <= 0 || session.asked >= C.ROUND_LENGTH) {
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
    const gameOver = session.lives <= 0;
    $('resultTitle').textContent = gameOver ? '😵 Game Over' : '🏁 Geschafft!';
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
      const span = document.createElement('span');
      span.textContent = c.de + ' = ' + c.en;
      const del = document.createElement('button');
      del.textContent = '🗑';
      del.title = 'Löschen';
      del.addEventListener('click', () => {
        if (!confirm('"' + c.de + ' = ' + c.en + '" löschen?')) return;
        state.cards = state.cards.filter(x => x.id !== c.id);
        save(); renderWords();
      });
      li.appendChild(span); li.appendChild(del);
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

  function importText(text) {
    const r = C.parseLines(text, state.cards);
    r.added.forEach(c => state.cards.push(c));
    save();
    renderWords();
    let msg = r.added.length + ' Vokabel(n) importiert.';
    if (r.duplicates) msg += ' ' + r.duplicates + ' schon vorhanden (übersprungen).';
    if (r.errors.length) {
      msg += ' ' + r.errors.length + ' Zeile(n) nicht lesbar: ' +
        r.errors.slice(0, 5).map(e => 'Zeile ' + e.line + ' (' + e.reason + ')').join('; ') + '.';
    }
    if (!r.added.length && !r.duplicates && !r.errors.length) msg = 'Nichts zum Importieren gefunden.';
    flash('ioMsg', msg, r.errors.length > 0 && !r.added.length);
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

  // ---------- Einstellungen ----------
  function renderSettings() {
    $('setMode').value = state.settings.mode;
    $('setDir').value = state.settings.direction;
    $('setTimer').value = String(state.settings.timer);
  }

  // ---------- Verdrahtung ----------
  $('navStart').onclick = () => { renderStart(); show('viewStart'); };
  $('navWords').onclick = () => { renderWords(); $('ioMsg').classList.add('hidden'); show('viewWords'); };
  $('navSettings').onclick = () => { renderSettings(); show('viewSettings'); };
  $('btnPlay').onclick = startRound;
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
    if (session.lives <= 0 || session.asked >= C.ROUND_LENGTH) return finishRound();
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
  $('btnImport').onclick = () => {
    const t = $('io').value;
    if (!C.normalize(t)) return flash('ioMsg', 'Kein Text zum Importieren.', true);
    importText(t);
  };
  $('btnExport').onclick = async () => {
    if (!state.cards.length) return flash('ioMsg', 'Keine Vokabeln zum Exportieren.', true);
    const txt = C.formatLines(state.cards);
    $('io').value = txt;
    const ok = await copyText(txt);
    flash('ioMsg', ok ? '✓ ' + state.cards.length + ' Vokabeln in der Zwischenablage. Jetzt z.B. in WhatsApp einfügen.'
                       : 'Kopieren geht nicht automatisch. Text im Feld markieren und kopieren.', !ok);
  };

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
    save();
    flash('ioMsg', 'Fortschritt zurückgesetzt.');
  };

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  save();
  renderStart();
  show('viewStart');
})();
