/* Tagestraining: eine Aufgabe nach der anderen, ohne Leben und ohne Zeit. Logik in learn.js und game.js. */
(function () {
  'use strict';
  const C = window.VocabCore, L = window.VocabLearn, G = window.VocabGame;

  /** Kleiner DOM-Helfer: Texte landen immer über textContent. */
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (tag === 'button') e.type = 'button';
    return e;
  }
  function button(cls, text, onClick) {
    const b = el('button', cls, text);
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }
  function mascot(game, mood, size) {
    const box = el('div', 'mascot');
    box.innerHTML = G.renderMascot(game, { mood, size });   // nur eigenes SVG, keine Nutzertexte
    return box;
  }

  /** Abzeichen prüfen; gibt die neu verdienten zurück. */
  function newBadges(state, now) {
    const game = state.game;
    return G.checkBadges(game, {
      mastered: state.cards.filter(L.isMastered).length,
      started: state.cards.filter(c => c.box > 0).length,
      tamed: game.tamed,
      days: game.days,
      streak: G.streak(game.days, now),
      earned: game.earned,
      spoken: game.spoken
    }, now);
  }

  let run = null;

  /** Sprechfeld schließen: Mikrofon frei, Aufnahme verworfen. */
  function closePanel() {
    if (run && run.closePanel) run.closePanel();
    if (run) run.closePanel = null;
  }

  function stop() {
    if (!run) return;
    clearTimeout(run.timer);
    closePanel();
    run.env.host.innerHTML = '';
    run = null;
  }

  /**
   * env: { host, tasks, state, countsDay, canSpeak(), speak(text, opts), hush(), save(), spoken(card), rated(card, rating), onExit() }
   */
  function start(env) {
    stop();
    const game = env.state.game;
    run = {
      env,
      tasks: env.tasks.slice(),
      i: 0,
      retried: new Set(),
      seen: new Map(),        // Karten-ID -> { card, box (vorher), wrong }
      stars: 0,
      stageBefore: G.stageOf(game.earned).index,
      timer: null
    };
    showTask();
  }

  // ---------- Rahmen ----------

  function speakerButton(text, big) {
    if (!run.env.canSpeak()) return null;
    const b = button('speaker' + (big ? ' big' : ''), '🔊', () => run.env.speak(text));
    b.setAttribute('aria-label', 'Vorlesen');
    return b;
  }

  function append(parent, ...children) {
    children.forEach(c => { if (c) parent.appendChild(c); });
    return parent;
  }

  function showTask() {
    clearTimeout(run.timer);
    closePanel();
    if (run.i >= run.tasks.length) return finish();
    const { env } = run;
    const task = run.tasks[run.i];
    const host = env.host;
    host.innerHTML = '';

    const top = el('div', 'playbar');
    const close = button('iconbtn', '✕', () => { stop(); env.onExit(); });
    close.setAttribute('aria-label', 'Training beenden');
    const bar = el('div', 'bar');
    const fill = el('div');
    fill.style.width = Math.round(100 * run.i / run.tasks.length) + '%';
    bar.appendChild(fill);
    const stars = el('span', 'pill', '⭐ ' + env.state.game.stars);
    append(top, close, bar, stars);

    const coach = el('div', 'coach');
    const face = mascot(env.state.game, 'idle', 84);
    const bubble = el('p', 'bubble');
    append(coach, face, bubble);

    const body = el('div', 'task');
    const foot = el('div', 'feedback');
    foot.setAttribute('role', 'status');
    append(host, top, coach, body, foot);

    const ui = {
      task, card: task.card, body, foot, stars, bubble, done: false, assisted: false,
      say(text) { bubble.textContent = text; },
      mood(m) { face.innerHTML = G.renderMascot(env.state.game, { mood: m, size: 84 }); }
    };
    (RENDER[task.type] || RENDER.self)(ui);
    if (task.probe) unknownButton(ui);
    window.scrollTo(0, 0);
  }

  /** Schnell-Check: ehrlich sein ist erlaubt. */
  function unknownButton(ui) {
    ui.say('Kennst du das schon? Raten muss nicht sein.');
    ui.body.appendChild(button('btn soft wide unknown', 'Weiß ich nicht', () => {
      ui.unknown = true;
      const right = ui.body.querySelectorAll('.option')[ui.task.correctIndex];
      if (right) right.classList.add('right');
      resolve(ui, false);
    }));
  }

  function next() {
    if (!run) return;
    run.i++;
    showTask();
  }

  /** Wertet eine Antwort aus: Lernstufe, Zähler, Verlauf, Sterne; dann Rückmeldung. */
  function resolve(ui, correct) {
    if (ui.done) return;
    ui.done = true;
    const { env } = run;
    const { task, card } = ui;
    const state = env.state;
    const now = Date.now();

    if (!run.seen.has(card.id)) run.seen.set(card.id, { card, box: card.box || 0, wrong: false });
    const firstMeet = !correct && !!task.probe && !task.retry;   // neues Wort: kein Fehler, nicht in die Statistik
    if (task.retry) C.applyAnswer(card, correct);
    else if (task.practice) L.freePlayAnswer(card, correct, now);
    else L.grade(card, firstMeet ? 'new' : !correct ? 'wrong' : ui.assisted ? 'assisted' : 'right', now);
    if (!firstMeet) state.history = C.recordAnswer(state.history, card, correct, now, 'train');

    if (correct) {
      const kind = task.practice ? 'free' : (task.retry || ui.assisted) ? 'retry' : 'training';
      run.stars += G.award(state.game, { kind, now });
      ui.stars.textContent = '⭐ ' + state.game.stars;
    } else {
      run.seen.get(card.id).wrong = true;
      if (!task.retry && !run.retried.has(card.id)) {
        run.retried.add(card.id);
        const again = L.retryTask(task, state.cards, { canSpeak: env.canSpeak() });
        run.tasks.splice(Math.min(run.tasks.length, run.i + 3), 0, again);
      }
    }
    env.save();

    ui.body.querySelectorAll('button:not(.speaker), input').forEach(x => { x.disabled = true; });
    const learnNow = firstMeet;
    ui.mood(correct ? 'happy' : learnNow ? 'think' : 'sad');
    ui.say(learnNow ? 'Kein Problem. Dann lernen wir es jetzt!' : G.line(correct ? 'right' : 'wrong', state.game.name));

    const spoken = (task.type === 'gap' || task.type === 'build') && card.sentence ? card.sentence : L.typeTarget(card);
    const foot = ui.foot;
    foot.innerHTML = '';
    foot.className = 'feedback show ' + (correct ? 'good' : learnNow ? 'learn' : 'bad');
    const go = button('btn wide ' + (correct ? 'good' : 'primary'), 'Weiter', next);
    if (correct) {
      append(foot, el('p', 'verdict', '✓ Richtig!'));
      append(foot, el('p', 'solution-line', L.typeTarget(card) + ' = ' + card.de), speakerButton(spoken));
      // Wird ein ganzer Satz vorgelesen, etwas länger warten, damit er nicht abgeschnitten wird.
      run.timer = setTimeout(next, env.canSpeak() && spoken === card.sentence ? 2600 : 1200);
    } else if (learnNow) {
      const box = solution(card, spoken);
      if (card.info) box.appendChild(el('p', 'hint', '💡 ' + card.info));
      if (card.sentence && env.canSpeak()) {
        box.appendChild(button('btn soft wide', '🔊 Satz hören', () => env.speak(card.sentence)));
      }
      append(foot, el('p', 'verdict', 'Dann lernen wir es jetzt:'), box);
    } else {
      append(foot, el('p', 'verdict', 'So ist es richtig:'), solution(card, spoken));
    }
    foot.appendChild(go);
    env.speak(spoken);
    go.focus({ preventScroll: true });
    foot.scrollIntoView({ block: 'nearest' });
  }

  function solution(card, spoken) {
    const box = el('div', 'solution');
    const head = el('div', 'solution-head');
    const words = el('div');
    append(words, el('p', 'en', card.en), el('p', 'de', card.de));
    append(head, card.emoji ? el('span', 'emoji', card.emoji) : null, words, speakerButton(spoken));
    box.appendChild(head);
    if (card.sentence) box.appendChild(el('p', 'sentence', card.sentence));
    if (card.sentence && card.translation) box.appendChild(el('p', 'hint', card.translation));
    return box;
  }

  function promptBlock(ui, text, opts) {
    const o = opts || {};
    const box = el('div', 'prompt-card');
    if (o.emoji && ui.card.emoji) box.appendChild(el('div', 'emoji', ui.card.emoji));
    box.appendChild(el('p', o.sentence ? 'prompt sentence' : 'prompt', text));
    if (o.speak) append(box, speakerButton(o.speak));
    ui.body.appendChild(box);
    return box;
  }

  /** Freiwilliges Nachsprechen auf der Vorstellungs-Karte. Ändert keine Lernstufe. */
  function speakOffer(ui) {
    const S = window.VocabSpeak;
    const card = ui.card;
    const text = S && S.spokenWord(card);
    if (!text) return;
    const box = el('div', 'sp-inline');
    const open = button('btn soft wide sp-open', '🎤 Nachsprechen', () => {
      open.remove();
      const env = run.env;
      const recorder = S.createRecorder();
      let counted = false;
      const count = () => {
        if (counted) return;
        counted = true;
        run.stars += env.spoken(card);
        ui.stars.textContent = '⭐ ' + env.state.game.stars;
      };
      const mount = () => {
        run.closePanel = S.panel(box, {
          text, compact: true, tip: S.soundTip(text, card.info),
          canSpeak: env.canSpeak(), speak: env.speak, hush: env.hush, recorder,
          onRecorded: count,
          onState(state) { ui.mood(state === 'recording' ? 'think' : state === 'recorded' ? 'happy' : 'idle'); },
          onRated(rating) {
            count();
            env.rated(card, rating);
            closePanel();
            box.innerHTML = '';
            if (rating === 'again') {
              box.appendChild(el('p', 'banner', 'Alles klar, gleich nochmal!'));
              mount();
            } else {
              ui.mood('happy');
              box.appendChild(el('p', 'banner', '🎤 Gut geübt!'));
            }
          }
        });
        box.scrollIntoView({ block: 'nearest' });
      };
      mount();
    });
    box.appendChild(open);
    ui.body.appendChild(box);
  }

  function options(ui, list, correctIndex) {
    const box = el('div', 'options');
    list.forEach((text, i) => {
      const b = button('option', text, () => {
        if (ui.done) return;
        box.children[correctIndex].classList.add('right');
        if (i !== correctIndex) b.classList.add('wrong');
        resolve(ui, i === correctIndex);
      });
      box.appendChild(b);
    });
    ui.body.appendChild(box);
  }

  function checkButton(ui, onClick) {
    const b = button('btn primary wide', 'Prüfen', onClick);
    ui.body.appendChild(b);
    return b;
  }

  // ---------- Aufgabenarten ----------

  const RENDER = {
    intro(ui) {
      const card = ui.card;
      ui.say('Ein neues Wort! Lies es laut mit.');
      const box = el('div', 'prompt-card intro');
      if (card.emoji) box.appendChild(el('div', 'emoji', card.emoji));
      append(box, el('p', 'prompt', card.en), el('p', 'meaning', card.de), speakerButton(L.typeTarget(card), true));
      if (card.sentence) {
        const s = el('div', 'example');
        append(s, el('p', 'sentence', card.sentence), card.translation ? el('p', 'hint', card.translation) : null,
          speakerButton(card.sentence));
        box.appendChild(s);
      }
      if (card.info) box.appendChild(el('p', 'hint', '💡 ' + card.info));
      ui.body.appendChild(box);
      speakOffer(ui);
      ui.body.appendChild(button('btn primary wide', 'Gemerkt – weiter', next));
      run.env.speak(L.typeTarget(card));
    },

    choice(ui) {
      const t = ui.task;
      const english = t.dir === 'en-de';
      ui.say(english ? 'Was heißt das auf Deutsch?' : 'Wie heißt das auf Englisch?');
      promptBlock(ui, t.prompt, { emoji: !english, speak: english ? L.typeTarget(ui.card) : null });
      options(ui, t.options, t.correctIndex);
    },

    listen(ui) {
      const word = L.typeTarget(ui.card);
      if (!run.env.canSpeak()) {             // ohne Stimme: Wort zeigen
        ui.say('Was heißt das auf Deutsch?');
        promptBlock(ui, word);
      } else {
        ui.say('Hör gut zu! Was hast du gehört?');
        const box = el('div', 'prompt-card');
        append(box, speakerButton(word, true), el('p', 'hint', 'Nochmal hören'));
        ui.body.appendChild(box);
        run.env.speak(word);
      }
      options(ui, ui.task.options, ui.task.correctIndex);
    },

    gap(ui) {
      const t = ui.task;
      ui.say('Welches Wort fehlt?');
      const box = promptBlock(ui, t.text, { sentence: true, emoji: true });
      box.appendChild(el('p', 'hint', t.hint));
      options(ui, t.options, t.correctIndex);
    },

    letters(ui) {
      const t = ui.task;
      ui.say('Leg das englische Wort.');
      promptBlock(ui, t.prompt, { emoji: true });
      const picked = t.tiles.map(() => null);          // Platz -> Kachelnummer
      const slots = el('div', 'slots');
      const tiles = el('div', 'tiles');
      const slotButtons = picked.map((_, i) => {
        const b = button('slot', '', () => { picked[i] = null; draw(); });
        slots.appendChild(b);
        return b;
      });
      const tileButtons = t.tiles.map((ch, n) => {
        const b = button('tile', ch, () => {
          const free = picked.indexOf(null);
          if (free >= 0) picked[free] = n;
          draw();
        });
        tiles.appendChild(b);
        return b;
      });
      ui.body.appendChild(slots);
      ui.body.appendChild(tiles);
      const check = checkButton(ui, () => {
        const word = picked.map(n => t.tiles[n]).join('');
        const ok = word.toLowerCase() === t.answer.toLowerCase();
        slots.classList.add(ok ? 'right' : 'wrong');
        resolve(ui, ok);
      });
      function draw() {
        slotButtons.forEach((b, i) => {
          const n = picked[i];
          b.textContent = n === null ? '' : t.tiles[n];
          b.classList.toggle('filled', n !== null);
          b.disabled = n === null;
          b.setAttribute('aria-label', n === null ? 'leeres Feld' : t.tiles[n] + ' zurücklegen');
        });
        tileButtons.forEach((b, n) => { b.disabled = picked.includes(n); });
        check.disabled = picked.includes(null);
      }
      draw();
    },

    build(ui) {
      const t = ui.task;
      ui.say('Bau den Satz auf Englisch.');
      promptBlock(ui, t.prompt, { sentence: true, emoji: true });
      const picked = [];
      const line = el('div', 'buildline');
      const tiles = el('div', 'tiles');
      const tileButtons = t.tiles.map((word, n) => {
        const b = button('tile word', word, () => { picked.push(n); draw(); });
        tiles.appendChild(b);
        return b;
      });
      ui.body.appendChild(line);
      ui.body.appendChild(tiles);
      const check = checkButton(ui, () => {
        const ok = L.sameSentence(picked.map(n => t.tiles[n]).join(' '), t.answer);
        line.classList.add(ok ? 'right' : 'wrong');
        resolve(ui, ok);
      });
      function draw() {
        line.innerHTML = '';
        picked.forEach((n, i) => {
          line.appendChild(button('tile word', t.tiles[n], () => { picked.splice(i, 1); draw(); }));
        });
        tileButtons.forEach((b, n) => { b.disabled = picked.includes(n); });
        check.disabled = picked.length !== t.tiles.length;
      }
      draw();
    },

    type(ui) {
      const t = ui.task;
      ui.say('Schreib das Wort auf Englisch.');
      promptBlock(ui, t.prompt, { emoji: true });
      const input = el('input', 'answer');
      input.type = 'text';
      input.autocomplete = 'off';
      input.autocapitalize = 'off';
      input.spellcheck = false;
      input.setAttribute('autocorrect', 'off');
      input.setAttribute('aria-label', 'Deine Antwort');
      input.placeholder = 'Deine Antwort';
      const note = el('p', 'note');
      note.setAttribute('role', 'status');
      ui.body.appendChild(input);
      ui.body.appendChild(note);
      const submit = () => {
        if (ui.done || !input.value.trim()) return;
        const { status } = L.checkTyped(input.value, ui.card, run.env.state.cards);
        if (status === 'right') return resolve(ui, true);
        if (status === 'other') {
          note.textContent = 'Auch richtig! Gesucht ist ein anderes Wort, es beginnt mit „' + L.typeTarget(ui.card).charAt(0) + '“.';
          input.value = '';
          input.focus();
          return;
        }
        if (status === 'close' && !ui.assisted) {
          ui.assisted = true;
          ui.mood('think');
          ui.say(G.line('close', run.env.state.game.name));
          note.textContent = 'Fast! Versuch es noch einmal.';
          input.focus();
          return;
        }
        note.textContent = 'Deine Antwort: ' + input.value.trim();
        resolve(ui, false);
      };
      input.addEventListener('keydown', e => {
        if (e.key !== 'Enter') return;
        e.preventDefault();          // sonst "drückt" Enter gleich auch den Weiter-Knopf
        submit();
      });
      checkButton(ui, submit);
      input.focus({ preventScroll: true });
    },

    self(ui) {
      const t = ui.task;
      ui.say('Sag die Antwort, dann schau nach.');
      promptBlock(ui, t.prompt, { emoji: true });
      const reveal = button('btn soft wide', 'Antwort zeigen', () => {
        reveal.remove();
        ui.body.appendChild(el('p', 'revealed', t.answer));
        append(ui.body, speakerButton(L.typeTarget(ui.card)));
        const row = el('div', 'row');
        append(row,
          button('btn good', '✓ Gewusst', () => resolve(ui, true)),
          button('btn bad', '✗ Nicht gewusst', () => resolve(ui, false)));
        ui.body.appendChild(row);
        run.env.speak(L.typeTarget(ui.card));
      });
      ui.body.appendChild(reveal);
    }
  };

  // ---------- Ende der Runde ----------

  function finish() {
    const { env, seen } = run;
    const state = env.state;
    const game = state.game;
    const now = Date.now();
    const list = [...seen.values()];
    const bonus = env.countsDay && list.length ? G.finishDay(game, now) : 0;
    const badges = newBadges(state, now);
    const stage = G.stageOf(game.earned);
    env.save();

    const host = env.host;
    host.innerHTML = '';
    const hero = el('div', 'hero result-hero');
    hero.style.background = G.worldStyle(game);
    append(hero, el('p', 'bubble', G.line('done', game.name)), mascot(game, 'happy', 180));
    host.appendChild(hero);
    host.appendChild(el('h1', 'center', 'Runde geschafft!'));

    const tiles = el('div', 'stat-grid');
    const stat = (value, label) => {
      const t = el('div', 'stat');
      append(t, el('b', null, String(value)), el('span', null, label));
      tiles.appendChild(t);
    };
    stat(list.length, 'Wörter geübt');
    stat(list.filter(s => s.box === 0).length, 'neue Wörter');
    stat(list.filter(s => s.box > 0 && s.card.box > s.box).length, 'eine Stufe höher');
    stat('⭐ ' + (run.stars + bonus), 'Sterne');
    host.appendChild(tiles);
    if (bonus) host.appendChild(el('p', 'banner', '🎁 Tagesbonus: +' + bonus + ' Sterne'));
    if (stage.index > run.stageBefore) {
      host.appendChild(el('p', 'banner big', '🎉 ' + game.name + ' hat sich entwickelt: ' + stage.name + '!'));
    }
    badges.forEach(b => host.appendChild(el('p', 'banner', b.icon + ' Neues Abzeichen: ' + b.name + ' – ' + b.text)));

    const again = list.filter(s => s.wrong);
    if (again.length) {
      const panel = el('div', 'panel');
      panel.appendChild(el('h2', null, 'Schau dir diese nochmal an'));
      const ul = el('ul', 'list');
      again.forEach(s => {
        const li = el('li');
        li.appendChild(el('span', null, (s.card.emoji ? s.card.emoji + ' ' : '') + s.card.en + ' = ' + s.card.de));
        append(li, speakerButton(L.typeTarget(s.card)));
        ul.appendChild(li);
      });
      panel.appendChild(ul);
      host.appendChild(panel);
    }
    // Lernplan: wie viel ist heute noch offen, und gleich weitermachen.
    const more = env.more && env.more();
    if (more) {
      if (more.text) host.appendChild(el('p', 'banner plan-more', more.text));
      if (more.label) host.appendChild(button('btn good wide', more.label, () => { stop(); more.start(); }));
    }
    host.appendChild(button('btn primary wide', 'Fertig', () => { stop(); env.onExit(); }));
    window.scrollTo(0, 0);
  }

  window.VocabTrain = { start, stop, el, button, mascot, newBadges };
})();
