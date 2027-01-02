/*
 * Kurze eigene Geschichten: lesen, anhören, Fragen beantworten, Sätze ordnen.
 * Oben Daten und reine Logik (testbar mit Node), darunter die Oberfläche (css/stories.css).
 * Im Browser nach core.js laden.
 */
(function (root, factory) {
  const core = typeof module === 'object' && module.exports ? require('./core.js') : root.VocabCore;
  const api = factory(core);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VocabStories = api;
})(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';

  // =====================================================================
  // Geschichten
  // =====================================================================

  const line = (en, de, who) => who ? { who, en, de } : { en, de };
  const scene = (emoji, ...lines) => ({ emoji, lines });
  const tf = (q, answer, why) => ({ type: 'tf', q, answer, why });
  /** answer = Index der richtigen Möglichkeit */
  const choice = (q, options, answer, why) => ({ type: 'choice', q, options, answer, why });

  const LIST = [
    {
      id: 'catbed', title: 'The new cat bed', icon: '🐈', level: 1,
      scenes: [
        scene('🎁🛏️🐈',
          line('Mum has a new cat bed.', 'Mama hat ein neues Katzenbett.'),
          line('Tiger, this bed is for you!', 'Tiger, dieses Bett ist für dich!', 'Mum')),
        scene('📦🐈',
          line('Tiger sees the big box.', 'Tiger sieht den großen Karton.'),
          line('He jumps into the box.', 'Er springt in den Karton.')),
        scene('🛏️❓',
          line('Tiger, your bed is here!', 'Tiger, dein Bett ist hier!', 'Mum'),
          line('But Tiger loves his box.', 'Aber Tiger liebt seinen Karton.')),
        scene('👨🦶😊',
          line('Then the cat bed is mine.', 'Dann gehört das Katzenbett mir.', 'Dad'),
          line('He puts his feet in it.', 'Er steckt seine Füße hinein.'),
          line('My feet are very happy!', 'Meine Füße sind sehr glücklich!', 'Dad'))
      ],
      words: {
        new: 'neu', this: 'dieses, diese, dieser', for: 'für', sees: 'sieht', jumps: 'springt', into: 'in ... hinein',
        here: 'hier', but: 'aber', loves: 'liebt', then: 'dann', mine: 'meins', puts: 'legt, steckt', feet: 'die Füße', tiger: 'Tiger (so heißt die Katze)'
      },
      questions: [
        choice('What does Mum have?', ['a new cat bed', 'a new lamp', 'a new chair'], 0, 'Mum has a new cat bed.'),
        choice('Where does Tiger jump?', ['onto the table', 'into the box', 'into the garden'], 1, 'He jumps into the box.'),
        tf('Tiger loves his box.', true, 'But Tiger loves his box.'),
        choice('Who has the cat bed at the end?', ['Mum', 'the dog', 'Dad'], 2, 'Then the cat bed is mine.'),
        tf('Dad’s feet are sad.', false, 'My feet are very happy!')
      ],
      order: ['Mum has a new cat bed.', 'Tiger jumps into the box.', 'Dad says the cat bed is his.', 'Dad puts his feet in the bed.']
    },
    {
      id: 'crunch', title: 'Crunch in the night', icon: '🔦', level: 1,
      scenes: [
        scene('🌙🛏️',
          line('It is night in Sam’s room.', 'Es ist Nacht in Sams Zimmer.'),
          line('Under the bed, something goes crunch.', 'Unter dem Bett macht etwas knurps.')),
        scene('😨👾',
          line('Oh no, is it a monster?', 'Oh nein, ist es ein Monster?', 'Sam'),
          line('Sam takes his torch.', 'Sam nimmt seine Taschenlampe.')),
        scene('🔦👀',
          line('He looks under the bed.', 'Er schaut unter das Bett.')),
        scene('👨🍪',
          line('It is Dad with some biscuits!', 'Es ist Papa mit ein paar Keksen!'),
          line('Please don’t tell Mum!', 'Bitte sag Mama nichts!', 'Dad')),
        scene('👩🍪😄',
          line('Is there one for me?', 'Ist da auch einer für mich?', 'Mum'))
      ],
      words: {
        night: 'die Nacht', goes: 'macht (auch: geht)', crunch: 'knurps', monster: 'das Monster', takes: 'nimmt', torch: 'die Taschenlampe',
        looks: 'schaut', with: 'mit', some: 'ein paar', biscuits: 'die Kekse', please: 'bitte', tell: 'sagen, erzählen', one: 'einer, eins', for: 'für', sam: 'Sam (Name)'
      },
      questions: [
        tf('It is morning in Sam’s room.', false, 'It is night in Sam’s room.'),
        choice('What goes crunch?', ['something under the bed', 'something in the fridge', 'something in the garden'], 0, 'Under the bed, something goes crunch.'),
        choice('What does Sam take?', ['his bike', 'his torch', 'his pillow'], 1, 'Sam takes his torch.'),
        choice('Who is under the bed?', ['a monster', 'Mum', 'Dad'], 2, 'It is Dad with some biscuits!'),
        tf('Mum asks for a biscuit.', true, 'Is there one for me?')
      ],
      order: ['Something goes crunch under the bed.', 'Sam takes his torch.', 'Sam sees Dad with the biscuits.', 'Mum wants a biscuit too.']
    },
    {
      id: 'hide', title: 'Where is Hüpfi?', icon: '🔴', level: 1,
      scenes: [
        scene('🔴🙈',
          line('Hüpfi and Lucy play a game.', 'Hüpfi und Lucy spielen ein Spiel.'),
          line('Close your eyes and count!', 'Mach die Augen zu und zähle!', 'Hüpfi')),
        scene('🛏️🔍',
          line('Lucy looks under the bed.', 'Lucy schaut unter das Bett.'),
          line('She looks in the cupboard.', 'Sie schaut in den Schrank.'),
          line('Where are you, Hüpfi?', 'Wo bist du, Hüpfi?', 'Lucy')),
        scene('👵👒',
          line('Then Grandma comes home.', 'Dann kommt Oma nach Hause.'),
          line('She has a big hat.', 'Sie hat einen großen Hut.')),
        scene('👒🔴😂',
          line('The hat jumps up and down.', 'Der Hut hüpft auf und ab.'),
          line('Boing, here I am!', 'Boing, hier bin ich!', 'Hüpfi'))
      ],
      words: {
        play: 'spielen', close: 'zumachen, schließen', eyes: 'die Augen', count: 'zählen', looks: 'schaut', then: 'dann', comes: 'kommt',
        jumps: 'springt, hüpft', up: 'hoch', down: 'runter', boing: 'boing', here: 'hier', am: 'bin', lucy: 'Lucy (Name)', hüpfi: 'Hüpfi, dein Hüpfball'
      },
      questions: [
        tf('Hüpfi and Lucy play a game.', true, 'Hüpfi and Lucy play a game.'),
        choice('Where does Lucy look first?', ['in the garden', 'under the bed', 'in the fridge'], 1, 'Lucy looks under the bed.'),
        choice('Who comes home?', ['Grandma', 'Grandpa', 'Dad'], 0, 'Then Grandma comes home.'),
        tf('Grandma has a small hat.', false, 'She has a big hat.'),
        choice('What jumps up and down?', ['the bed', 'the cupboard', 'the hat'], 2, 'The hat jumps up and down.')
      ],
      order: ['Hüpfi and Lucy play a game.', 'Lucy looks under the bed.', 'Grandma comes home.', 'Grandma’s hat jumps up and down.']
    },
    {
      id: 'pancake', title: 'The pancake king', icon: '🥞', level: 2,
      scenes: [
        scene('🎂👧',
          line('It is Mia’s birthday, and Dad makes pancakes.', 'Mia hat Geburtstag, und Papa macht Pfannkuchen.'),
          line('I am the pancake king!', 'Ich bin der Pfannkuchenkönig!', 'Dad')),
        scene('🍳🥞⬆️',
          line('He throws the first pancake very high.', 'Er wirft den ersten Pfannkuchen sehr hoch.'),
          line('But the pancake does not come down.', 'Aber der Pfannkuchen kommt nicht wieder herunter.')),
        scene('🔍🐶',
          line('Where is it, Dad?', 'Wo ist er, Papa?', 'Mia'),
          line('They look on the table and under the chairs.', 'Sie schauen auf dem Tisch und unter den Stühlen nach.'),
          line('Even Bruno the dog looks behind the door.', 'Sogar Bruno, der Hund, schaut hinter die Tür.')),
        scene('👨🤷',
          line('No problem, I can make another one.', 'Kein Problem, ich kann noch einen machen.', 'Dad')),
        scene('💡🥞👨',
          line('Then something falls from the lamp.', 'Dann fällt etwas von der Lampe.'),
          line('It lands on Dad’s head!', 'Es landet auf Papas Kopf!'),
          line('Look, Mum, Dad has a new hat!', 'Schau mal, Mama, Papa hat einen neuen Hut!', 'Mia')),
        scene('📸👑😂',
          line('Mum takes a photo for the family.', 'Mama macht ein Foto für die Familie.'),
          line('Now the pancake king has his crown.', 'Jetzt hat der Pfannkuchenkönig seine Krone.', 'Mum'))
      ],
      words: {
        makes: 'macht', pancake: 'der Pfannkuchen', pancakes: 'die Pfannkuchen', king: 'der König', throws: 'wirft', first: 'erste, zuerst',
        high: 'hoch', come: 'kommen', down: 'herunter', look: 'schauen', on: 'auf', even: 'sogar', looks: 'schaut', can: 'können', make: 'machen',
        one: 'einer, eins', then: 'dann', falls: 'fällt', from: 'von', lands: 'landet', head: 'der Kopf', new: 'neu', takes: 'nimmt (hier: macht ein Foto)',
        for: 'für', now: 'jetzt', crown: 'die Krone', mia: 'Mia (Name)', bruno: 'Bruno (so heißt der Hund)'
      },
      questions: [
        choice('Whose birthday is it?', ['Mia’s', 'Dad’s', 'Mum’s'], 0, 'It is Mia’s birthday, and Dad makes pancakes.'),
        tf('The first pancake comes down at once.', false, 'But the pancake does not come down.'),
        choice('Who is Bruno?', ['Mia’s brother', 'the dog', 'the cat'], 1, 'Even Bruno the dog looks behind the door.'),
        choice('Where does the pancake land?', ['on the table', 'on the dog', 'on Dad’s head'], 2, 'It lands on Dad’s head!'),
        tf('Mum takes a photo.', true, 'Mum takes a photo for the family.')
      ],
      order: ['Dad throws the first pancake very high.', 'They look for the pancake under the chairs.', 'The pancake lands on Dad’s head.', 'Mum takes a photo.']
    },
    {
      id: 'keys', title: 'Cold keys', icon: '🔑', level: 2,
      scenes: [
        scene('⏰🔑❓',
          line('We are late, and my keys are gone!', 'Wir sind spät dran, und meine Schlüssel sind weg!', 'Mum')),
        scene('🛋️🧦',
          line('Ben looks under the sofa and the carpet.', 'Ben schaut unter das Sofa und den Teppich.'),
          line('He finds a sock and an old snack.', 'Er findet eine Socke und einen alten Snack.'),
          line('Dad looks in every drawer in the hall.', 'Papa schaut in jede Schublade im Flur.')),
        scene('👧👉',
          line('Little Emma points at the fridge.', 'Die kleine Emma zeigt auf den Kühlschrank.'),
          line('The keys are cold!', 'Die Schlüssel sind kalt!', 'Emma'),
          line('Keys do not live in the fridge, Emma.', 'Schlüssel wohnen nicht im Kühlschrank, Emma.', 'Mum')),
        scene('🧊🔑🧀',
          line('But Dad opens the fridge door.', 'Aber Papa macht die Kühlschranktür auf.'),
          line('There are the keys, next to the cheese.', 'Da sind die Schlüssel, neben dem Käse.')),
        scene('😳📱🥛',
          line('Oh, you are very smart, Emma!', 'Oh, du bist wirklich schlau, Emma!', 'Mum'),
          line('But wait, where is my phone?', 'Aber Moment, wo ist mein Handy?', 'Mum'),
          line('Look next to the milk, Mum!', 'Schau neben die Milch, Mama!', 'Emma'))
      ],
      words: {
        late: 'spät', keys: 'die Schlüssel', gone: 'weg', looks: 'schaut', finds: 'findet', sock: 'die Socke', old: 'alt', little: 'klein',
        points: 'zeigt', at: 'auf, an, bei', opens: 'öffnet', next: 'nächste; next to = neben', cheese: 'der Käse', oh: 'oh', wait: 'warte, Moment', smart: 'schlau',
        phone: 'das Handy', look: 'schauen', milk: 'die Milch', ben: 'Ben (Name)', emma: 'Emma (Name)'
      },
      questions: [
        tf('Ben finds the keys under the carpet.', false, 'He finds a sock and an old snack.'),
        choice('Who points at the fridge?', ['Ben', 'Emma', 'Dad'], 1, 'Little Emma points at the fridge.'),
        tf('Emma says the keys are cold.', true, 'The keys are cold!'),
        choice('Where are the keys?', ['in a drawer', 'under the sofa', 'in the fridge'], 2, 'There are the keys, next to the cheese.'),
        choice('What does Mum look for at the end?', ['her phone', 'her hat', 'a sock'], 0, 'But wait, where is my phone?')
      ],
      order: ['Mum cannot find her keys.', 'Ben finds a sock and an old snack.', 'Dad opens the fridge door.', 'Mum asks about her phone.']
    },
    {
      id: 'pepper', title: 'The cat with two homes', icon: '🐟', level: 2,
      scenes: [
        scene('🏠🐈',
          line('Noah and Rosie have a cat called Pepper.', 'Noah und Rosie haben eine Katze namens Pepper.'),
          line('Every afternoon, Pepper goes out of the door.', 'Jeden Nachmittag geht Pepper zur Tür hinaus.'),
          line('Where does he go, Noah?', 'Wo geht er hin, Noah?', 'Rosie')),
        scene('👀🌳🐈',
          line('The two children follow him through the garden.', 'Die beiden Kinder folgen ihm durch den Garten.'),
          line('Pepper walks to the house next door.', 'Pepper läuft zum Haus nebenan.')),
        scene('👵🪟🐟',
          line('Their neighbour Mrs Hill opens her window.', 'Ihre Nachbarin Mrs Hill öffnet ihr Fenster.'),
          line('Hello, Prince, your fish is ready!', 'Hallo, Prinz, dein Fisch ist fertig!', 'Mrs Hill'),
          line('His name is not Prince!', 'Er heißt nicht Prinz!', 'Noah')),
        scene('🍰☕',
          line('She laughs and brings cake into the garden.', 'Sie lacht und bringt Kuchen in den Garten.'),
          line('I am often alone in the afternoon.', 'Ich bin nachmittags oft allein.', 'Mrs Hill')),
        scene('🐈❤️🍽️',
          line('Now the children visit her every Friday.', 'Jetzt besuchen die Kinder sie jeden Freitag.'),
          line('And clever Pepper still eats two dinners.', 'Und der schlaue Pepper frisst weiterhin zwei Abendessen.'))
      ],
      words: {
        called: 'namens', goes: 'geht', out: 'hinaus; out of = aus ... hinaus', go: 'gehen', two: 'zwei', children: 'die Kinder', follow: 'folgen',
        through: 'durch', walks: 'läuft, geht', next: 'nächste; next door = nebenan', neighbour: 'die Nachbarin', opens: 'öffnet', hello: 'hallo',
        prince: 'der Prinz', fish: 'der Fisch', ready: 'fertig', name: 'der Name', laughs: 'lacht', brings: 'bringt', into: 'in ... hinein',
        for: 'für, zu', cake: 'der Kuchen', often: 'oft', alone: 'allein', now: 'jetzt', visit: 'besuchen', friday: 'Freitag', clever: 'schlau',
        still: 'immer noch', eats: 'isst, frisst', dinners: 'die Abendessen', with: 'mit', mrs: 'Frau (Anrede)', hill: 'Hill (Nachname)',
        noah: 'Noah (Name)', rosie: 'Rosie (Name)', pepper: 'Pepper (so heißt die Katze, auch: Pfeffer)'
      },
      questions: [
        choice('What do Noah and Rosie call their cat?', ['Prince', 'Pepper', 'Tiger'], 1, 'Noah and Rosie have a cat called Pepper.'),
        choice('Where does Pepper walk to?', ['to the house next door', 'to the school', 'to the attic'], 0, 'Pepper walks to the house next door.'),
        tf('Mrs Hill calls the cat Prince.', true, 'Hello, Prince, your fish is ready!'),
        choice('What is ready for the cat?', ['milk', 'cake', 'fish'], 2, 'Hello, Prince, your fish is ready!'),
        tf('The children never visit Mrs Hill again.', false, 'Now the children visit her every Friday.')
      ],
      order: ['Pepper goes out of the door.', 'The children follow him through the garden.', 'Mrs Hill calls the cat Prince.', 'The children visit her every Friday.']
    }
  ];

  // Kleine Wörter, die in fast jedem Satz stehen.
  const BASIC = {
    a: 'ein, eine', an: 'ein, eine', the: 'der, die, das', and: 'und', is: 'ist', am: 'bin', are: 'bist, sind, seid', be: 'sein',
    has: 'hat', have: 'haben', does: 'macht, tut (auch Hilfswort)', do: 'machen, tun (auch Hilfswort)', i: 'ich', me: 'mich, mir', my: 'mein',
    you: 'du, ihr', your: 'dein, euer', he: 'er', his: 'sein', she: 'sie', her: 'ihr, sie', it: 'es (auch: er, sie)', we: 'wir',
    they: 'sie (Mehrzahl)', them: 'sie, ihnen', him: 'ihn, ihm', no: 'nein, kein', not: 'nicht', in: 'in', on: 'auf, an', to: 'zu, nach', of: 'von',
    at: 'an, bei, auf', for: 'für', with: 'mit', what: 'was', where: 'wo, wohin', who: 'wer', whose: 'wessen', don: 'nicht (don’t)',
    but: 'aber', oh: 'oh', something: 'etwas',
    'don\'t': 'nicht (do not)', 'doesn\'t': 'nicht (does not)', 'it\'s': 'es ist', 'i\'m': 'ich bin'
  };

  // =====================================================================
  // Reine Logik
  // =====================================================================

  const plainWord = w => String(w || '').toLowerCase().replace(/[’‘´`]/g, "'").replace(/^[^a-z0-9äöüß]+|[^a-z0-9äöüß]+$/g, '');

  /** Wörter eines Textes, Satzzeichen bleiben am Wort. */
  const tokens = text => String(text || '').split(/\s+/).filter(t => plainWord(t));

  /** Sätze eines Textes (zum Prüfen der Satzlänge). */
  const sentences = text => String(text || '').split(/(?<=[.!?])\s+/).filter(Boolean);

  /** Einzelwörter aus den Karten: Englisch (klein) -> Deutsch. Wendungen mit mehreren Wörtern bleiben außen vor. */
  function cardIndex(cards) {
    const map = new Map();
    (cards || []).forEach(card => {
      if (!card || !card.en || !card.de) return;
      String(card.en).replace(/\([^()]*\)/g, ' ').split(/,|\/| oder /).forEach(part => {
        const key = plainWord(part.trim().replace(/^to\s+/i, ''));
        if (key && !/\s/.test(key) && !map.has(key)) map.set(key, String(card.de));
      });
    });
    return map;
  }

  /** Grundformen zu Mehrzahl und he/she/it-Form. */
  function stems(w) {
    const out = [];
    if (/ies$/.test(w)) out.push(w.slice(0, -3) + 'y');
    if (/ves$/.test(w)) out.push(w.slice(0, -3) + 'f', w.slice(0, -3) + 'fe');
    if (/(s|x|ch|sh|o)es$/.test(w)) out.push(w.slice(0, -2));
    if (/[^s]s$/.test(w)) out.push(w.slice(0, -1));
    return out;
  }

  /** Deutsche Bedeutung eines angetippten Wortes: { en, de } oder null. */
  function lookup(word, story, cards) {
    const w = plainWord(word);
    if (!w) return null;
    const own = new Map(Object.entries((story && story.words) || {}).map(([en, de]) => [plainWord(en), de]));
    const known = cards instanceof Map ? cards : cardIndex(cards);
    const find = k => own.get(k) || known.get(k) || (Object.prototype.hasOwnProperty.call(BASIC, k) ? BASIC[k] : null);
    for (const key of [w].concat(stems(w))) {
      const de = find(key);
      if (de) return { en: key, de };
    }
    // Besitz oder "is": Mia's, where's
    const m = /^(.+)'s$/.exec(w);
    if (m) {
      const base = find(m[1]);
      if (base) return { en: w, de: base + ' + ’s (gehört dazu oder „ist“)' };
    }
    return null;
  }

  const isCorrect = (question, given) => given === question.answer;

  const checkOrder = (story, picked) =>
    picked.length === story.order.length && story.order.every((s, i) => picked[i] === s);

  /** Gemischte Sätze, nie schon in der richtigen Reihenfolge. */
  function shuffled(list, rng) {
    const out = list.slice();
    const r = rng || Math.random;
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.min(i, Math.floor(r() * (i + 1)));
      [out[i], out[j]] = [out[j], out[i]];
    }
    if (out.length > 1 && out.every((x, i) => x === list[i])) out.push(out.shift());
    return out;
  }

  /** 1 bis 3 Sterne für das Ergebnis. */
  function rating(right, total) {
    if (right >= total) return 3;
    return right * 3 >= total * 2 ? 2 : 1;
  }

  /** state.stories[id] = { read, best (Prozent), last (Tag) } */
  function recordResult(state, id, right, total, now) {
    if (!state.stories || typeof state.stories !== 'object') state.stories = {};
    const old = state.stories[id] || {};
    const percent = total ? Math.round(100 * right / total) : 0;
    state.stories[id] = {
      read: (Number(old.read) || 0) + 1,
      best: Math.max(Number(old.best) || 0, percent),
      last: C.dayKey(now == null ? Date.now() : now)
    };
    return state.stories[id];
  }

  // =====================================================================
  // Oberfläche
  // =====================================================================

  const RATE = 0.8;
  const GAP_MS = 350;
  let run = null;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (tag === 'button') e.type = 'button';
    return e;
  }
  function button(cls, text, onClick) {
    const b = el('button', cls, text);
    b.addEventListener('click', onClick);
    return b;
  }
  function add(parent, ...children) {
    children.forEach(c => { if (c) parent.appendChild(c); });
    return parent;
  }

  const hasVoice = () => {
    const c = run.env.canSpeak;
    return !!run.env.speak && !!(typeof c === 'function' ? c() : c);
  };

  /** Laufendes Vorlesen beenden. */
  function silence() {
    if (!run) return;
    run.turn++;
    clearTimeout(run.timer);
    if (run.speaking) {
      run.speaking = false;
      if (run.env.hush) run.env.hush();
      else if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
    }
    run.root.querySelectorAll('.vst-line.speaking').forEach(n => n.classList.remove('speaking'));
    if (run.allButton) run.allButton.textContent = '▶ Alles vorlesen';
    run.playingAll = false;
  }

  function closePanel() {
    if (!run || !run.panel) return;
    const p = run.panel;
    run.panel = null;
    if (typeof p.stop === 'function') p.stop();
    p.box.remove();
  }

  /** Neue Seite aufbauen; gibt den Inhaltsbereich zurück. */
  function page(title, progress) {
    silence();
    closePanel();
    run.allButton = null;
    run.root.textContent = '';
    const head = el('div', 'vst-head');
    const exit = button('vst-close', '✕', () => { const env = run.env; stop(); if (env.onExit) env.onExit(); });
    exit.setAttribute('aria-label', 'Geschichte beenden');
    const words = el('div', 'vst-titles');
    add(words, el('h2', 'vst-title', title), el('p', 'vst-sub', progress));
    add(head, exit, words);
    const body = el('div', 'vst-body');
    add(run.root, head, body);
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
    return body;
  }

  // ---------- Lesen ----------

  function speakLine(text, node, then) {
    const mine = run.turn;
    node.classList.add('speaking');
    run.speaking = true;
    if (node.scrollIntoView) node.scrollIntoView({ block: 'nearest', behavior: run.calm ? 'auto' : 'smooth' });
    run.env.speak(text, {
      rate: RATE,
      onend: () => {
        if (!run || mine !== run.turn) return;
        node.classList.remove('speaking');
        run.speaking = false;
        if (then) then();
      }
    });
  }

  function readAll(sceneIndex, lineIndex) {
    if (sceneIndex !== run.scene) showScene(sceneIndex);
    run.playingAll = true;
    run.allButton.textContent = '⏹ Stopp';
    const lines = run.story.scenes[sceneIndex].lines;
    speakLine(lines[lineIndex].en, run.lineNodes[lineIndex], () => {
      const mine = run.turn;
      let s = sceneIndex, l = lineIndex + 1;
      if (l >= lines.length) { s++; l = 0; }
      if (s >= run.story.scenes.length) return silence();
      run.timer = setTimeout(() => { if (run && mine === run.turn) readAll(s, l); }, s === sceneIndex ? GAP_MS : GAP_MS * 2);
    });
  }

  function openPanel(data, node) {
    silence();
    closePanel();
    const box = el('div', 'vst-panel');
    const host = el('div');
    add(box, host, button('vst-btn', 'Fertig', closePanel));
    node.after(box);
    run.panel = { box, stop: null };
    const result = run.env.speakPanel(host, { text: data.en, de: data.de, kind: 'sentence' });
    if (run && run.panel) run.panel.stop = typeof result === 'function' ? result : result && result.stop;
    if (box.scrollIntoView) box.scrollIntoView({ block: 'nearest' });
  }

  function lineNode(data) {
    const node = el('div', 'vst-line');
    if (data.who) node.appendChild(el('span', 'vst-who', data.who));
    const text = el('p', 'vst-text');
    text.lang = 'en';
    const meaning = el('p', 'vst-meaning');
    meaning.setAttribute('role', 'status');
    meaning.hidden = true;
    tokens(data.en).forEach(token => {
      const word = button('vst-word', token, () => {
        const hit = lookup(token, run.story, run.index);
        run.root.querySelectorAll('.vst-word.picked').forEach(w => w.classList.remove('picked'));
        run.root.querySelectorAll('.vst-meaning').forEach(m => { m.hidden = true; });
        word.classList.add('picked');
        const shown = token.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
        meaning.textContent = shown + ' = ' + (hit ? hit.de : 'Dieses Wort kenne ich noch nicht.');
        meaning.hidden = false;
      });
      add(text, word, document.createTextNode(' '));
    });

    const german = el('p', 'vst-german', data.de);
    german.hidden = true;
    const tools = el('div', 'vst-tools');
    if (hasVoice()) {
      const say = button('vst-icon', '🔊', () => { silence(); speakLine(data.en, node); });
      say.setAttribute('aria-label', 'Satz vorlesen');
      tools.appendChild(say);
    }
    const help = button('vst-small', 'Deutsch zeigen', () => {
      german.hidden = !german.hidden;
      help.textContent = german.hidden ? 'Deutsch zeigen' : 'Deutsch verbergen';
      help.setAttribute('aria-expanded', String(!german.hidden));
    });
    help.setAttribute('aria-expanded', 'false');
    tools.appendChild(help);
    if (run.env.speakPanel) {
      const mic = button('vst-icon', '🎤', () => openPanel(data, node));
      mic.setAttribute('aria-label', 'Nachsprechen');
      mic.title = 'Nachsprechen';
      tools.appendChild(mic);
    }
    add(node, text, meaning, german, tools);
    return node;
  }

  function showScene(i) {
    const { story } = run;
    const playing = run.playingAll;
    const turn = run.turn;
    // Beim Weiterblättern während "Alles vorlesen" nicht abbrechen.
    const body = playing ? rebuild(i) : page(story.title, 'Bild ' + (i + 1) + ' von ' + story.scenes.length);
    if (playing) run.turn = turn;
    run.scene = i;
    const data = story.scenes[i];
    const picture = el('div', 'vst-picture', data.emoji);
    picture.setAttribute('aria-hidden', 'true');
    body.appendChild(picture);

    if (hasVoice()) {
      run.allButton = button('vst-btn vst-all', playing ? '⏹ Stopp' : '▶ Alles vorlesen', () => {
        if (run.playingAll) return silence();
        silence();
        readAll(0, 0);
      });
      body.appendChild(run.allButton);
    }
    run.lineNodes = data.lines.map(lineNode);
    add(body, ...run.lineNodes);
    body.appendChild(el('p', 'vst-tip', 'Tippe auf ein Wort, um es zu verstehen.'));

    const nav = el('div', 'vst-nav');
    if (i > 0) nav.appendChild(button('vst-btn', '← Zurück', () => { silence(); showScene(i - 1); }));
    const last = i === story.scenes.length - 1;
    nav.appendChild(button('vst-btn primary', last ? 'Zu den Fragen →' : 'Weiter →', () => {
      silence();
      if (last) showQuestion(0); else showScene(i + 1);
    }));
    body.appendChild(nav);
  }

  /** Wie page(), aber ohne das Vorlesen anzuhalten. */
  function rebuild(i) {
    closePanel();
    run.root.querySelector('.vst-sub').textContent = 'Bild ' + (i + 1) + ' von ' + run.story.scenes.length;
    const body = run.root.querySelector('.vst-body');
    body.textContent = '';
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
    return body;
  }

  // ---------- Fragen ----------

  function point() {
    run.right++;
    const got = run.env.award ? run.env.award() : 0;
    if (typeof got === 'number') run.earned += got;
    if (run.env.save) run.env.save();
  }

  /** Der Beleg aus der Geschichte, mit Vorlesen. */
  function proof(text) {
    const box = el('div', 'vst-proof');
    add(box, el('p', 'vst-proof-label', 'So steht es in der Geschichte:'));
    const quote = el('div', 'vst-line');
    const en = el('p', 'vst-quote', text);
    en.lang = 'en';
    quote.appendChild(en);
    const found = run.story.scenes.flatMap(s => s.lines).find(l => l.en === text);
    if (found) quote.appendChild(el('p', 'vst-german', found.de));
    if (hasVoice()) {
      const say = button('vst-icon', '🔊', () => { silence(); speakLine(text, quote); });
      say.setAttribute('aria-label', 'Satz vorlesen');
      quote.appendChild(say);
    }
    box.appendChild(quote);
    return box;
  }

  function showQuestion(i) {
    const { story } = run;
    const q = story.questions[i];
    const body = page(story.title, 'Frage ' + (i + 1) + ' von ' + story.questions.length);
    const ask = el('p', 'vst-question', q.q);
    ask.lang = 'en';
    if (q.type === 'tf') body.appendChild(el('p', 'vst-tip', 'Stimmt das?'));
    body.appendChild(ask);
    const values = q.type === 'tf' ? [[true, '👍 Richtig (true)'], [false, '👎 Falsch (false)']] : q.options.map((o, n) => [n, o]);
    const list = el('div', 'vst-options');
    let done = false;
    const buttons = values.map(([value, label]) => {
      const b = button('vst-option', label, () => {
        if (done) return;
        done = true;
        const ok = isCorrect(q, value);
        buttons.forEach((other, n) => {
          other.disabled = true;
          if (values[n][0] === q.answer) other.classList.add('right');
        });
        if (ok) point(); else b.classList.add('wrong');
        const foot = el('div', 'vst-feedback ' + (ok ? 'good' : 'bad'));
        foot.setAttribute('role', 'status');
        foot.appendChild(el('p', 'vst-verdict', ok ? 'Richtig! 🎉' : 'Noch nicht ganz.'));
        if (!ok) foot.appendChild(proof(q.why));
        foot.appendChild(button('vst-btn primary', 'Weiter →', () => {
          if (i + 1 < story.questions.length) showQuestion(i + 1); else showOrder();
        }));
        body.appendChild(foot);
        if (foot.scrollIntoView) foot.scrollIntoView({ block: 'nearest', behavior: run.calm ? 'auto' : 'smooth' });
      });
      return b;
    });
    add(list, ...buttons);
    body.appendChild(list);
  }

  // ---------- Reihenfolge ----------

  function showOrder() {
    const { story } = run;
    const body = page(story.title, 'Was passiert zuerst?');
    body.appendChild(el('p', 'vst-tip', 'Tippe die Sätze in der richtigen Reihenfolge an.'));
    const chosen = el('ol', 'vst-chosen');
    const pool = el('div', 'vst-options');
    const foot = el('div', 'vst-feedback');
    foot.setAttribute('role', 'status');
    foot.hidden = true;
    const all = shuffled(story.order, run.env.rng);
    const picked = [];
    let done = false;

    function draw() {
      chosen.textContent = '';
      pool.textContent = '';
      for (let n = 0; n < story.order.length; n++) {
        const li = el('li');
        const text = picked[n];
        if (text) {
          const b = button('vst-option', (n + 1) + '. ' + text, () => {
            if (done) return;
            picked.splice(n, 1);
            draw();
          });
          b.disabled = done;
          if (done) b.classList.add(story.order[n] === text ? 'right' : 'wrong');
          li.appendChild(b);
        } else {
          li.appendChild(el('span', 'vst-empty', (n + 1) + '.'));
        }
        chosen.appendChild(li);
      }
      all.filter(s => !picked.includes(s)).forEach(s => {
        const b = button('vst-option', s, () => {
          picked.push(s);
          if (picked.length === story.order.length) check();
          else draw();
        });
        b.lang = 'en';
        pool.appendChild(b);
      });
    }

    function check() {
      done = true;
      const ok = checkOrder(story, picked);
      if (ok) point();
      draw();
      foot.hidden = false;
      foot.className = 'vst-feedback ' + (ok ? 'good' : 'bad');
      foot.appendChild(el('p', 'vst-verdict', ok ? 'Perfekt sortiert! 🎉' : 'Fast! So ist es richtig:'));
      if (!ok) {
        const right = el('ol', 'vst-solution');
        right.lang = 'en';
        story.order.forEach(s => right.appendChild(el('li', null, s)));
        foot.appendChild(right);
      }
      foot.appendChild(button('vst-btn primary', 'Zum Ergebnis →', showResult));
      if (foot.scrollIntoView) foot.scrollIntoView({ block: 'nearest', behavior: run.calm ? 'auto' : 'smooth' });
    }

    add(body, chosen, pool, foot);
    draw();
  }

  // ---------- Ergebnis ----------

  function showResult() {
    const { story, env } = run;
    const total = story.questions.length + 1;
    const stars = rating(run.right, total);
    if (env.state) recordResult(env.state, story.id, run.right, total);
    if (env.save) env.save();
    const body = page(story.title, 'Geschafft!');
    const box = el('div', 'vst-result');
    const row = el('p', 'vst-stars');
    for (let n = 0; n < 3; n++) row.appendChild(el('span', n < stars ? null : 'off', '⭐'));
    row.setAttribute('role', 'img');
    row.setAttribute('aria-label', stars + ' von 3 Sternen');
    add(box, el('div', 'vst-picture', story.icon), row,
      el('p', 'vst-verdict', stars === 3 ? 'Alles richtig!' : stars === 2 ? 'Gut gemacht!' : 'Du hast durchgehalten!'),
      el('p', null, run.right + ' von ' + total + ' Aufgaben richtig'),
      run.earned > 0 ? el('p', 'vst-earned', '+' + run.earned + ' ⭐ für Hüpfi') : null);
    add(body, box,
      button('vst-btn', '📖 Nochmal lesen', () => { run.right = 0; run.earned = 0; showScene(0); }),
      button('vst-btn primary', 'Fertig', () => { stop(); if (env.onExit) env.onExit(); }));
  }

  // ---------- Start und Ende ----------

  function stop() {
    if (!run) return;
    silence();
    closePanel();
    run.env.host.textContent = '';
    run = null;
  }

  /**
   * env: { host, story (id oder Objekt), state, canSpeak, speak(text, { rate, onend }), hush?(), save(), award?(),
   *        speakPanel?(host, { text, de, kind }) -> stop, reducedMotion?, rng?, onExit() }
   * award wird je richtiger Aufgabe einmal gerufen; gibt es eine Zahl zurück, wird sie als verdiente Sterne gezeigt.
   * Gibt stop() zurück.
   */
  function start(env) {
    stop();
    const story = typeof env.story === 'object' && env.story ? env.story : LIST.find(s => s.id === env.story) || LIST[0];
    const root = el('div', 'vst');
    const calm = !!env.reducedMotion ||
      !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (calm) root.classList.add('calm');
    run = {
      env, story, root, calm,
      index: cardIndex(env.state && env.state.cards),
      scene: 0, right: 0, earned: 0,
      turn: 0, timer: null, speaking: false, playingAll: false, allButton: null, lineNodes: [], panel: null
    };
    env.host.textContent = '';
    env.host.appendChild(root);
    showScene(0);
    const mine = run;
    return () => { if (run === mine) stop(); };
  }

  return { LIST, start, lookup, cardIndex, tokens, sentences, isCorrect, checkOrder, shuffled, rating, recordResult };
});
