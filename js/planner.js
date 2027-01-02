/*
 * Klassenarbeits-Planer und Wochenziel (ohne DOM, testbar mit Node).
 * Im Browser nach core.js und learn.js laden.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./core.js'), require('./learn.js'));
  } else root.VocabPlanner = factory(root.VocabCore, root.VocabLearn);
})(typeof self !== 'undefined' ? self : this, function (C, L) {
  'use strict';

  const READY_BOX = 2;        // an zwei verschiedenen Tagen gewusst
  const ROUND = 15;           // höchstens so viele Aufgaben je Runde
  const MAX_NEW = 40;         // höchstens so viele neue Wörter am Tag in der Lernphase
  const SECONDS = 10;         // je Aufgabe, für die Minutenangabe
  const FIRM_CAP = 90;        // Wörter am Festigungstag
  const BUFFER_CAP = 60;      // Wörter am Puffertag
  const FRESH_DAYS = 2;       // so kürzlich Gewusstes muss beim Festigen nicht nochmal
  const SMALL_GAP = 5;        // weniger Rückstand als so viele Wörter gilt als "im Plan"

  /** Gültiger Kalendertag 'YYYY-MM-DD' (kein 30. Februar)? */
  function isDay(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const [y, m, d] = s.split('-').map(Number);
    const t = new Date(Date.UTC(y, m - 1, d));
    return y >= 2000 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
  }

  /** Kalendertage von a nach b, unabhängig von der Sommerzeit. */
  function daysBetween(a, b) {
    const num = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
    return num(b) - num(a);
  }

  const timeOf = now => (now == null ? Date.now() : now);

  function testCards(cards, test) {
    const lessons = new Set((test && test.lessons) || []);
    return (cards || []).filter(c => lessons.has(c.lesson || ''));
  }

  /** Heute schon abgefragt oder begonnen? Dann zählt erst wieder ein anderer Tag. */
  function doneToday(card, today) {
    const box = card.box || 0;
    if (card.graded === today || card.started === today) return true;
    // Ältere Stände ohne "graded": an der Fälligkeit erkennbar.
    return !card.graded && box > 0 && card.due === L.addDays(today, L.INTERVALS[box]);
  }

  /** Erster Tag des Plans (ohne "from" zählt ab heute). */
  const startOf = (test, today) => (isDay(test.from) && test.from < test.date ? test.from : today);

  /**
   * Lernen, dann 1 Tag Festigen, dann 1 Tag Puffer. Ist wenig Zeit, fällt erst der Puffer weg, dann das Festigen.
   * firmDay und bufferDay sind dann null.
   */
  function phases(test, today) {
    const n = daysBetween(startOf(test, today), test.date);   // Tage vor der Arbeit
    const buffer = n >= 4;
    const firm = n >= 2;
    return {
      learnUntil: L.addDays(test.date, -(1 + (firm ? 1 : 0) + (buffer ? 1 : 0))),
      firmDay: firm ? L.addDays(test.date, buffer ? -2 : -1) : null,
      bufferDay: buffer ? L.addDays(test.date, -1) : null
    };
  }

  function phaseOf(test, today) {
    if (!test || !isDay(test.date) || today > test.date) return 'past';
    if (today === test.date) return 'test';
    const p = phases(test, today);
    if (today === p.bufferDay) return 'buffer';
    if (today === p.firmDay) return 'firm';
    return 'learn';
  }

  const weakest = (a, b) => (a.box || 0) - (b.box || 0) || (a.score || 0) - (b.score || 0) || (b.wrong || 0) - (a.wrong || 0);

  /** Was heute noch offen ist: { phase, fresh: Karten, checks: Karten, done: Zahl, quota }. */
  function workload(own, test, today) {
    const phase = phaseOf(test, today);
    const empty = { phase, fresh: [], checks: [], done: 0 };
    if (phase === 'past' || phase === 'test') return empty;
    const newCards = own.filter(c => !(c.box > 0));
    const startedToday = own.filter(c => c.started === today).length;
    // Am letzten Tag gibt es kein "morgen" mehr: schon einmal Gewusstes, das heute daneben ging, bleibt offen, bis es sitzt.
    const last = today === L.addDays(test.date, -1);
    const again = c => last && c.slip === today && c.box < READY_BOX;
    const open = own.filter(c => c.box > 0 && (!doneToday(c, today) || again(c)));
    const done = own.filter(c => c.box > 0).length - open.length ;
    if (phase === 'learn') {
      const daysToLearn = daysBetween(today, phases(test, today).learnUntil) + 1;
      const quota = Math.min(MAX_NEW, Math.ceil((newCards.length + startedToday) / Math.max(1, daysToLearn)));
      const checks = open.filter(c => !c.due || c.due <= today || c.box < READY_BOX);
      return {
        phase, quota, done,
        fresh: newCards.slice(0, Math.max(0, quota - startedToday)),
        checks: checks.sort((a, b) => again(a) - again(b) || weakest(a, b))
      };
    }
    // Festigen: Neues, Wackliges, dann Bereites, das am längsten nicht mehr gewusst wurde.
    // Puffer: nur noch, was offen ist, samt dem, was beim Festigen nicht mehr drankam.
    const firmDay = phases(test, today).firmDay || today;
    const since = L.addDays(phase === 'firm' ? today : firmDay, -FRESH_DAYS);
    const hit = c => c.hit || '';
    const shaky = open.filter(c => c.box < READY_BOX && !again(c)).sort(weakest);
    const old = open.filter(c => c.box >= READY_BOX && hit(c) < since)
      .sort((a, b) => hit(a).localeCompare(hit(b)) || weakest(a, b));
    const cap = phase === 'firm' ? FIRM_CAP : BUFFER_CAP;
    const chosen = newCards.concat(shaky, old).slice(0, Math.max(0, cap - done));
    return {
      phase, done,
      fresh: chosen.filter(c => !(c.box > 0)),
      // Eben Verfehltes erst nach allem anderen.
      checks: chosen.filter(c => c.box > 0).concat(open.filter(again).sort(weakest))
    };
  }

  const minutesFor = tasks => Math.ceil(tasks * SECONDS / 60);

  function summary(load) {
    const tasks = load.fresh.length + load.checks.length;
    return {
      fresh: load.fresh.length, checks: load.checks.length, tasks, rounds: Math.ceil(tasks / ROUND),
      minutes: minutesFor(tasks), done: load.done
    };
  }

  /** Vorausschau: je Tag das Pensum, wenn etwa 80 % der Kontrollen richtig sind. */
  function schedule(own, test, today) {
    const copy = own.map(c => Object.assign({}, c));
    const out = [];
    let answered = 0;
    for (let day = today; day < test.date && out.length < 60; day = L.addDays(day, 1)) {
      const load = workload(copy, test, day);
      out.push({ day, phase: load.phase, fresh: load.fresh.length, checks: load.checks.length,
        minutes: minutesFor(load.fresh.length + load.checks.length) });
      const [y, m, d] = day.split('-').map(Number);
      const noon = new Date(y, m - 1, d, 12).getTime();
      load.fresh.forEach(c => L.grade(c, 'right', noon));
      load.checks.forEach(c => L.grade(c, ++answered % 5 ? 'right' : 'wrong', noon));
    }
    return out;
  }

  const lessonOrder = list => C.lessonsOf(list).concat(list.some(c => !c.lesson) ? [''] : []);

  /** Wörter je Lektion zählen, die meisten zuerst. */
  function countByLesson(list) {
    return lessonOrder(list).map(lesson => ({ lesson, n: list.filter(c => (c.lesson || '') === lesson).length }))
      .sort((a, b) => b.n - a.n);
  }

  /**
   * Stand einer Klassenarbeit. diff: begonnene Wörter gegenüber der geraden Linie vom Start (goal0 neue Wörter)
   * bis zum Ende der Lernphase. Zurück heißt: weniger als bis gestern Abend geplant; voraus: mehr als bis heute Abend.
   * Ein ungültiges Datum gilt als vorbei.
   */
  function testPlan(cards, test, now) {
    const today = C.dayKey(timeOf(now));
    const own = testCards(cards, test);
    const valid = !!test && isDay(test.date);
    const daysLeft = valid ? daysBetween(today, test.date) : -1;
    const phase = phaseOf(test, today);
    const total = own.length;
    const ready = own.filter(c => (c.box || 0) >= READY_BOX).length;
    const newLeft = own.filter(c => !(c.box > 0)).length;
    const shaky = total - ready - newLeft;
    // Fitness: einmal gewusst zählt halb, ab Stufe READY_BOX ganz. 100 gibt es nur, wenn wirklich alles bereit ist.
    const fit = total ? Math.floor(100 * own.reduce((sum, c) => sum + Math.min(c.box || 0, READY_BOX) / READY_BOX, 0) / total) : 0;
    const load = workload(own, test, today);

    let diff = 0, perDay = 0;
    if (valid && daysLeft >= 0) {
      const from = startOf(test, today);
      const days = Math.max(1, daysBetween(from, phases(test, today).learnUntil) + 1);
      const startedToday = own.filter(c => c.started === today).length;
      let base = Number.isFinite(test.goal0) ? test.goal0 : newLeft + startedToday;
      // Später dazugekommene oder gelöschte Wörter verschieben die Linie mit.
      if (Number.isFinite(test.total0)) base += total - test.total0;
      base = Math.max(0, base);
      const gone = Math.max(0, daysBetween(from, today));
      const leftAfter = k => base - Math.floor(base * Math.min(days, k) / days);
      perDay = base / days;
      if (newLeft > leftAfter(gone)) diff = leftAfter(gone) - newLeft;
      else if (newLeft < leftAfter(gone + 1)) diff = leftAfter(gone + 1) - newLeft;
      if (diff < 0 && diff > -SMALL_GAP) diff = 0;
    }

    let state = diff < 0 ? 'behind' : diff > 0 ? 'ahead' : 'ontrack';
    if (phase === 'past') state = 'past';
    else if (total && ready === total) state = 'done';

    const lessons = lessonOrder(own).map(lesson => {
      const group = own.filter(c => (c.lesson || '') === lesson);
      const fresh = group.filter(c => !(c.box > 0)).length;
      const good = group.filter(c => (c.box || 0) >= READY_BOX).length;
      return { lesson, fresh, shaky: group.length - fresh - good, ready: good, total: group.length };
    });
    // Rückstand: das sind die nächsten neuen Wörter in der Reihenfolge, wie die Runde sie bringt.
    const openCards = diff < 0 ? own.filter(c => !(c.box > 0)).slice(0, -diff) : load.fresh.concat(load.checks);

    return {
      daysLeft, phase, total, ready, shaky, newLeft,
      fit,
      percent: total ? Math.round(100 * ready / total) : 0,
      today: summary(load),
      diff,
      aheadDays: diff > 0 && perDay ? Math.floor(diff / perDay) : 0,
      openLessons: countByLesson(openCards),
      lessons, state,
      schedule: valid && daysLeft > 0 && total ? schedule(own, test, today) : []
    };
  }

  /** Nächste Arbeit ab heute (oder null). */
  function nextTest(tests, now) {
    const today = C.dayKey(timeOf(now));
    return (tests || []).filter(t => t && isDay(t.date) && t.date >= today)
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))[0] || null;
  }

  /** Zwei Listen abwechselnd. */
  function interleave(a, b) {
    const out = [];
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      if (i < a.length) out.push(a[i]);
      if (i < b.length) out.push(b[i]);
    }
    return out;
  }

  /**
   * Eine Runde für die Arbeit, höchstens 15 Aufgaben. opts: { now, rng, canSpeak, allCards, ahead, lesson }
   * Neue Wörter kommen als Schnell-Check (probe). Ist nichts offen, freie Wiederholung (practice).
   */
  function testSession(cards, test, opts) {
    const o = opts || {};
    const today = C.dayKey(timeOf(o.now));
    const rng = o.rng || Math.random;
    const all = o.allCards || cards;
    let own = testCards(cards, test);
    const phase = phaseOf(test, today);
    if (!own.length || phase === 'past') return [];
    if (o.lesson != null) own = own.filter(c => (c.lesson || '') === o.lesson);
    const load = workload(own, test, today);

    let fresh = load.fresh, checks = load.checks;
    if (phase !== 'test' && o.lesson != null) {
      // Eine Lektion: alles Neue und Wacklige, auch über das Pensum hinaus.
      fresh = own.filter(c => !(c.box > 0));
      checks = own.filter(c => c.box > 0 && c.box < READY_BOX && !doneToday(c, today)).sort(weakest);
    } else if (phase !== 'test' && o.ahead) {
      fresh = own.filter(c => !(c.box > 0));
      checks = fresh.length ? [] : checks;
    }

    // Etwa halb Neues, halb Kontrolle, solange beides da ist.
    const nNew = Math.min(fresh.length, Math.max(Math.floor(ROUND / 2), ROUND - checks.length));
    const nCheck = Math.min(checks.length, ROUND - nNew);
    const topts = { rng };
    const probes = fresh.slice(0, nNew).map(c => L.probeTask(c, all, topts));
    const tests = checks.slice(0, nCheck).map(c => L.checkTask(c, all, topts));
    if (probes.length || tests.length) return interleave(tests, probes);

    const weak = own.slice().sort(weakest).slice(0, ROUND);
    return C.shuffle(weak, rng).map(c => Object.assign(
      (c.box > 0 ? L.checkTask(c, all, topts) : L.probeTask(c, all, topts)), { probe: false, practice: true }));
  }

  // ---------- Wochenziel ----------

  function mondayOf(day) {
    const [y, m, d] = day.split('-').map(Number);
    return L.addDays(day, -((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7));
  }

  /** Stand der laufenden Woche. need = 0: Wochenziel ist aus. */
  function goalStatus(goal, days, now) {
    const monday = mondayOf(C.dayKey(timeOf(now)));
    const end = L.addDays(monday, 6);
    const done = new Set((days || []).filter(d => d >= monday && d <= end)).size;
    const n = Number(goal && goal.days);
    const need = Number.isInteger(n) && n >= 1 && n <= 7 ? n : 0;
    return { monday, done, need, reached: need > 0 && done >= need };
  }

  /**
   * Merkt eine geschaffte Woche. Gibt true genau beim ersten Mal zurück (dann wird gefeiert).
   * Ändert goal.weeks.
   */
  function markReached(goal, days, now) {
    const s = goalStatus(goal, days, now);
    if (!s.reached) return false;
    if (!goal.weeks || typeof goal.weeks !== 'object') goal.weeks = {};
    if (goal.weeks[s.monday] && goal.weeks[s.monday].reached) return false;
    goal.weeks[s.monday] = { reached: true, redeemed: false, reward: String(goal.reward || '') };
    return true;
  }

  return {
    READY_BOX, ROUND, MAX_NEW, SECONDS, FIRM_CAP, BUFFER_CAP, isDay, daysBetween, testCards, doneToday, phases, phaseOf,
    testPlan, nextTest, testSession, mondayOf, goalStatus, markReached
  };
});
