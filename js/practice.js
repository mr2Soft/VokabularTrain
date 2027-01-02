/*
 * Übungen zur Unit (KONZEPT.md, Abschnitt 6): Grammatik, Bilder, Hören.
 * Oben Inhalte und reine Logik (testbar mit Node), darunter die Oberfläche (css/practice.css).
 * Alle Sätze sind selbst geschrieben. Bilder kommen aus js/scene.js.
 * Im Browser nach core.js laden; scene.js und game.js werden erst beim Benutzen gebraucht.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./core.js'), () => require('./scene.js'), null);
  } else {
    root.VocabPractice = factory(root.VocabCore, () => root.VocabScene, root);
  }
})(typeof self !== 'undefined' ? self : this, function (C, scene, win) {
  'use strict';

  const DEFAULT_COUNT = 8;
  const TALK_COUNT = 3;
  const GOOD = 80;

  // =====================================================================
  // Themen
  // =====================================================================

  const topic = (id, icon, title, can, text, examples) => ({ id, icon, title, can, rule: { text, examples } });

  const TOPICS = [
    topic('be', '🙂', 'am, is, are', 'am, is und are richtig einsetzen',
      'Zu I gehört am. Zu he, she, it gehört is. Zu you, we, they gehört are.',
      [['I am happy.', 'Ich bin glücklich.'], ['Is your dog big? – Yes, it is.', 'Ist dein Hund groß? – Ja.']]),
    topic('not', '🚫', 'not', 'sagen, dass etwas nicht stimmt',
      'Mit not sagst du nein: I’m not, he isn’t, she isn’t, it isn’t, you aren’t, we aren’t, they aren’t.',
      [['I’m not a cat.', 'Ich bin keine Katze.'], ['It isn’t cold.', 'Es ist nicht kalt.']]),
    topic('where', '📍', 'Where …?', 'sagen, wo etwas ist',
      'on = auf, under = unter, in = in, behind = hinter, next to = neben, in front of = vor.',
      [['The cat is under the bed.', 'Die Katze ist unter dem Bett.'], ['The ball is next to the box.', 'Der Ball ist neben der Kiste.']]),
    topic('there', '🛋️', 'there is, there are', 'ein Zimmer beschreiben',
      'Ein Ding: there is. Zwei oder mehr: there are.',
      [['There is a lamp.', 'Da ist eine Lampe.'], ['There are two chairs.', 'Da sind zwei Stühle.']]),
    topic('wh', '❓', 'Who, What, Where', 'Who, What und Where benutzen',
      'Who fragt nach Personen (wer). What fragt nach Dingen (was). Where fragt nach dem Ort (wo).',
      [['Who is that? – That’s my grandma.', 'Wer ist das? – Das ist meine Oma.'], ['Where is the cat? – Under the bed.', 'Wo ist die Katze? – Unter dem Bett.']]),
    topic('order', '🧩', 'Fragen bauen', 'Fragen richtig bauen',
      'In der Frage steht is, are, do, does oder can vorne. Who, What und Where kommen noch davor.',
      [['Is your dog big?', 'Ist dein Hund groß?'], ['Where is my bag?', 'Wo ist meine Tasche?']]),
    topic('talk', '💬', 'Gespräche', 'ein Gespräch führen',
      'Hör dir die Frage genau an. Die Antwort passt zur Frage: Are you …? – Yes, I am. Do you …? – Yes, I do.',
      [['How are you? – I’m fine, thank you.', 'Wie geht es dir? – Gut, danke.'], ['Would you like a snack? – Yes, please.', 'Möchtest du einen Snack? – Ja, bitte.']]),
    topic('family', '👪', 'Familie', 'eine Familie beschreiben',
      'mum, dad = Mama, Papa. grandma, grandpa = Oma, Opa. aunt, uncle = Tante, Onkel. cousin = Cousin oder Cousine.',
      [['She’s my aunt.', 'Sie ist meine Tante.'], ['He’s my grandpa.', 'Er ist mein Opa.']]),
    topic('house', '🏠', 'Das Haus', 'die Räume benennen',
      'attic = Dachboden, bedroom = Schlafzimmer, bathroom = Bad, living room = Wohnzimmer, dining room = Esszimmer, kitchen = Küche, hall = Flur, garden = Garten.',
      [['The fridge is in the kitchen.', 'Der Kühlschrank ist in der Küche.'], ['Grandpa is in the garden.', 'Opa ist im Garten.']]),
    topic('have', '🎒', 'have, has', 'have und has benutzen',
      'he, she, it (oder eine Person oder Sache): has. I, you, we, they: have.',
      [['I have a bike.', 'Ich habe ein Fahrrad.'], ['She has a dog.', 'Sie hat einen Hund.']]),
    topic('verbs', '🏃', 'he, she, it mit -s', 'he, she, it mit -s und do/does benutzen',
      'He, she, it – das s muss mit: she lives. In Fragen: Do you …? Does he …?',
      [['He plays football.', 'Er spielt Fußball.'], ['Does she like cats? – Yes, she does.', 'Mag sie Katzen? – Ja.']]),
    topic('plural', '📦', 'Mehrzahl', 'die Mehrzahl bilden',
      'Meistens kommt ein -s dran. Nach x, s, ch: -es. Aus y wird oft -ies, aus f oft -ves.',
      [['one bed, two beds', 'ein Bett, zwei Betten'], ['one box, two boxes', 'eine Kiste, zwei Kisten']]),
    topic('poss', '🎁', 'my, your, his, her', 'my, your, his, her, our, their benutzen',
      'my = mein, your = dein, his = sein (Junge), her = ihr (Mädchen), our = unser, their = ihr (mehrere).',
      [['He has a hat. His hat is red.', 'Er hat einen Hut. Sein Hut ist rot.'], ['She has a cat. Her cat is black.', 'Sie hat eine Katze. Ihre Katze ist schwarz.']]),
    topic('listen', '👂', 'Genau zuhören', 'genau zuhören',
      'Hör dir alles an. Achte auf das Ding, die Farbe und die Zahl. Du darfst nochmal hören.',
      [['There’s a blue lamp.', 'Da ist eine blaue Lampe.'], ['There are two red chairs.', 'Da sind zwei rote Stühle.']]),
    topic('me', '🧒', 'Mein Zuhause', 'erzählen, wie ich wohne',
      'Such dir aus, was zu dir passt. Dann hörst du deine Sätze und sprichst sie selbst.',
      [['I live in a house.', 'Ich wohne in einem Haus.'], ['I have my own room.', 'Ich habe mein eigenes Zimmer.']])
  ];
  const topicById = id => TOPICS.find(t => t.id === id);

  // =====================================================================
  // Textinhalte
  // =====================================================================

  // be: [Satz mit Lücke, Lösung, Deutsch]
  const BE_GAPS = [
    ['I ___ ten.', 'am', 'Ich bin zehn.'],
    ['I ___ very happy.', 'am', 'Ich bin sehr glücklich.'],
    ['I ___ in the kitchen.', 'am', 'Ich bin in der Küche.'],
    ['You ___ my friend.', 'are', 'Du bist mein Freund.'],
    ['My mum ___ in the garden.', 'is', 'Meine Mama ist im Garten.'],
    ['His dad ___ very funny.', 'is', 'Sein Papa ist sehr lustig.'],
    ['The cat ___ under the bed.', 'is', 'Die Katze ist unter dem Bett.'],
    ['It ___ cold today.', 'is', 'Heute ist es kalt.'],
    ['My bike ___ new.', 'is', 'Mein Fahrrad ist neu.'],
    ['She ___ my cousin.', 'is', 'Sie ist meine Cousine.'],
    ['We ___ in the living room.', 'are', 'Wir sind im Wohnzimmer.'],
    ['They ___ twins.', 'are', 'Sie sind Zwillinge.'],
    ['My grandparents ___ very nice.', 'are', 'Meine Großeltern sind sehr nett.'],
    ['My brother and I ___ at home.', 'are', 'Mein Bruder und ich sind zu Hause.'],
    ['The books ___ in the box.', 'are', 'Die Bücher sind in der Kiste.'],
    ['The windows ___ open.', 'are', 'Die Fenster sind offen.']
  ];
  // be: Fragen, [Satz, Lösung, Deutsch]
  const BE_QUESTIONS = [
    ['___ you happy?', 'Are', 'Bist du glücklich?'],
    ['___ your sister at home?', 'Is', 'Ist deine Schwester zu Hause?'],
    ['___ your parents in the kitchen?', 'Are', 'Sind deine Eltern in der Küche?'],
    ['___ the bathroom small?', 'Is', 'Ist das Bad klein?'],
    ['___ it your birthday?', 'Is', 'Hast du Geburtstag?'],
    ['___ we late?', 'Are', 'Sind wir zu spät?'],
    ['___ I right?', 'Am', 'Habe ich recht?']
  ];
  // Kurzantworten: [Frage, ja?, Lösung, falsch, falsch, Deutsch der Antwort]
  const BE_SHORTS = [
    ['Is your room big?', true, 'Yes, it is.', 'Yes, it are.', 'Yes, I am.', 'Ja, es ist groß.'],
    ['Is your brother ten?', false, 'No, he isn’t.', 'No, she isn’t.', 'No, he aren’t.', 'Nein, er ist nicht zehn.'],
    ['Are you hungry?', true, 'Yes, I am.', 'Yes, I is.', 'Yes, I do.', 'Ja, ich habe Hunger.'],
    ['Are they your cousins?', true, 'Yes, they are.', 'Yes, they is.', 'Yes, it is.', 'Ja, das sind sie.'],
    ['Is your mum at home?', false, 'No, she isn’t.', 'No, he isn’t.', 'No, she aren’t.', 'Nein, sie ist nicht zu Hause.'],
    ['Are you and your sister twins?', false, 'No, we aren’t.', 'No, we isn’t.', 'No, I amn’t.', 'Nein, wir sind keine Zwillinge.'],
    ['Is the lamp new?', false, 'No, it isn’t.', 'No, it aren’t.', 'No, she isn’t.', 'Nein, sie ist nicht neu.'],
    ['Is your grandpa funny?', true, 'Yes, he is.', 'Yes, she is.', 'Yes, he are.', 'Ja, er ist lustig.']
  ];

  // not: [falscher Satz, richtig mit not, Deutsch]
  const NOT_ITEMS = [
    ['I am a cat.', 'I’m not a cat.', 'Ich bin keine Katze.'],
    ['I am fifty.', 'I’m not fifty.', 'Ich bin nicht fünfzig.'],
    ['I am your mum.', 'I’m not your mum.', 'Ich bin nicht deine Mama.'],
    ['I am in bed.', 'I’m not in bed.', 'Ich bin nicht im Bett.'],
    ['I am cold.', 'I’m not cold.', 'Mir ist nicht kalt.'],
    ['You are late.', 'You aren’t late.', 'Du bist nicht zu spät.'],
    ['You are my brother.', 'You aren’t my brother.', 'Du bist nicht mein Bruder.'],
    ['He is in the garden.', 'He isn’t in the garden.', 'Er ist nicht im Garten.'],
    ['She is my sister.', 'She isn’t my sister.', 'Sie ist nicht meine Schwester.'],
    ['It is cold.', 'It isn’t cold.', 'Es ist nicht kalt.'],
    ['It is a game.', 'It isn’t a game.', 'Es ist kein Spiel.'],
    ['We are at school.', 'We aren’t at school.', 'Wir sind nicht in der Schule.'],
    ['We are twins.', 'We aren’t twins.', 'Wir sind keine Zwillinge.'],
    ['They are at home.', 'They aren’t at home.', 'Sie sind nicht zu Hause.'],
    ['They are funny.', 'They aren’t funny.', 'Sie sind nicht lustig.'],
    ['The dog is on the sofa.', 'The dog isn’t on the sofa.', 'Der Hund ist nicht auf dem Sofa.'],
    ['My dad is in the kitchen.', 'My dad isn’t in the kitchen.', 'Mein Papa ist nicht in der Küche.'],
    ['The chairs are new.', 'The chairs aren’t new.', 'Die Stühle sind nicht neu.'],
    ['Her room is small.', 'Her room isn’t small.', 'Ihr Zimmer ist nicht klein.'],
    ['His parents are here.', 'His parents aren’t here.', 'Seine Eltern sind nicht hier.'],
    ['That is my hat.', 'That isn’t my hat.', 'Das ist nicht mein Hut.'],
    ['This is a good trick.', 'This isn’t a good trick.', 'Das ist kein guter Trick.'],
    ['The lights are green.', 'The lights aren’t green.', 'Die Lichter sind nicht grün.'],
    ['My cat is crazy.', 'My cat isn’t crazy.', 'Meine Katze ist nicht verrückt.'],
    ['She is very quick.', 'She isn’t very quick.', 'Sie ist nicht sehr schnell.']
  ];

  // wh: [Fragewort, Rest der Frage, Antwort, Deutsch der Antwort]
  const WH_ITEMS = [
    ['Who', 'is that?', 'That’s my grandma.', 'Das ist meine Oma.'],
    ['Who', 'is in the kitchen?', 'My dad.', 'Mein Papa.'],
    ['Who', 'is your best friend?', 'Lena.', 'Lena.'],
    ['Who', 'is under the table?', 'My little brother.', 'Mein kleiner Bruder.'],
    ['Who', 'is at the door?', 'It’s my aunt.', 'Es ist meine Tante.'],
    ['Who', 'is in the photo?', 'My grandpa.', 'Mein Opa.'],
    ['Who', 'is your uncle?', 'The man with the red hat.', 'Der Mann mit dem roten Hut.'],
    ['Who', 'is in the garden?', 'My sister.', 'Meine Schwester.'],
    ['Who', 'is very funny?', 'My cousin Ben.', 'Mein Cousin Ben.'],
    ['What', 'is that?', 'It’s a lamp.', 'Das ist eine Lampe.'],
    ['What', 'is in the box?', 'A new game.', 'Ein neues Spiel.'],
    ['What', 'is your favourite food?', 'Pizza.', 'Pizza.'],
    ['What', 'is in the fridge?', 'A big cake.', 'Ein großer Kuchen.'],
    ['What', 'is on the shelf?', 'Two books.', 'Zwei Bücher.'],
    ['What', 'is under your bed?', 'My football.', 'Mein Fußball.'],
    ['What', 'is in your bag?', 'A snack.', 'Ein Snack.'],
    ['What', 'colour is your bike?', 'It’s blue.', 'Es ist blau.'],
    ['What', 'is on the table?', 'A packet.', 'Eine Packung.'],
    ['Where', 'is the cat?', 'Under the bed.', 'Unter dem Bett.'],
    ['Where', 'is my hat?', 'On the chair.', 'Auf dem Stuhl.'],
    ['Where', 'are you?', 'In the bathroom.', 'Im Bad.'],
    ['Where', 'is your mum?', 'At home.', 'Zu Hause.'],
    ['Where', 'is the lamp?', 'Next to the sofa.', 'Neben dem Sofa.'],
    ['Where', 'is the bin?', 'Behind the door.', 'Hinter der Tür.'],
    ['Where', 'are my books?', 'In your room.', 'In deinem Zimmer.'],
    ['Where', 'is your bike?', 'In front of the house.', 'Vor dem Haus.'],
    ['Where', 'is the mirror?', 'In the hall.', 'Im Flur.'],
    ['Where', 'are the twins?', 'In the attic.', 'Auf dem Dachboden.']
  ];
  const WH_WHY = {
    Who: 'Die Antwort ist eine Person. Nach Personen fragt Who.',
    What: 'Die Antwort ist eine Sache. Nach Sachen fragt What.',
    Where: 'Die Antwort ist ein Ort. Nach Orten fragt Where.'
  };

  // order: [Frage, Deutsch, weitere richtige Reihenfolgen]
  const ORDER_ITEMS = [
    ['Is your dog big?', 'Ist dein Hund groß?'],
    ['Where is my bag?', 'Wo ist meine Tasche?'],
    ['Who is in the kitchen?', 'Wer ist in der Küche?'],
    ['What is in the box?', 'Was ist in der Kiste?'],
    ['Are you at home?', 'Bist du zu Hause?'],
    ['Is your mum in the garden?', 'Ist deine Mama im Garten?'],
    ['Where are your books?', 'Wo sind deine Bücher?'],
    ['Who is your best friend?', 'Wer ist dein bester Freund?'],
    ['What is your favourite game?', 'Was ist dein Lieblingsspiel?'],
    ['Is this your hat?', 'Ist das dein Hut?'],
    ['Are they your cousins?', 'Sind das deine Cousins?'],
    ['Where is the bathroom?', 'Wo ist das Bad?'],
    ['Can you see the cat?', 'Kannst du die Katze sehen?'],
    ['Do you like football?', 'Magst du Fußball?'],
    ['Does he live in a flat?', 'Wohnt er in einer Wohnung?'],
    ['Do you have a brother?', 'Hast du einen Bruder?'],
    ['Is there a lamp in your room?', 'Gibt es in deinem Zimmer eine Lampe?'],
    ['Are there two chairs?', 'Sind da zwei Stühle?'],
    ['What colour is your bike?', 'Welche Farbe hat dein Fahrrad?'],
    ['Is your grandpa funny?', 'Ist dein Opa lustig?'],
    ['Do your parents like pizza?', 'Mögen deine Eltern Pizza?'],
    ['Does she have a dog?', 'Hat sie einen Hund?'],
    ['Where do you live?', 'Wo wohnst du?'],
    ['Who is that?', 'Wer ist das?'],
    ['Can I have a snack?', 'Kann ich einen Snack haben?'],
    ['Do you share a room?', 'Teilst du dir ein Zimmer?'],
    ['Is it cold in the attic?', 'Ist es auf dem Dachboden kalt?']
  ];

  // have: [Satz mit Lücke, Lösung, Deutsch]
  const HAVE_ITEMS = [
    ['I ___ a bike.', 'have', 'Ich habe ein Fahrrad.'],
    ['We ___ a big garden.', 'have', 'Wir haben einen großen Garten.'],
    ['You ___ a nice room.', 'have', 'Du hast ein schönes Zimmer.'],
    ['They ___ two cats.', 'have', 'Sie haben zwei Katzen.'],
    ['I ___ a cousin.', 'have', 'Ich habe einen Cousin.'],
    ['You ___ my pencil.', 'have', 'Du hast meinen Bleistift.'],
    ['My friends ___ a new game.', 'have', 'Meine Freunde haben ein neues Spiel.'],
    ['We ___ pizza on Fridays.', 'have', 'Freitags essen wir Pizza.'],
    ['My parents ___ a small flat.', 'have', 'Meine Eltern haben eine kleine Wohnung.'],
    ['My brother and I ___ our own rooms.', 'have', 'Mein Bruder und ich haben eigene Zimmer.'],
    ['I ___ a new photo.', 'have', 'Ich habe ein neues Foto.'],
    ['She ___ a dog.', 'has', 'Sie hat einen Hund.'],
    ['He ___ a twin sister.', 'has', 'Er hat eine Zwillingsschwester.'],
    ['My mum ___ a red hat.', 'has', 'Meine Mama hat einen roten Hut.'],
    ['Our flat ___ three rooms.', 'has', 'Unsere Wohnung hat drei Zimmer.'],
    ['The house ___ an attic.', 'has', 'Das Haus hat einen Dachboden.'],
    ['Tom ___ a football.', 'has', 'Tom hat einen Fußball.'],
    ['It ___ a small door.', 'has', 'Es hat eine kleine Tür.'],
    ['My grandma ___ a funny cat.', 'has', 'Meine Oma hat eine lustige Katze.'],
    ['His uncle ___ a big dog.', 'has', 'Sein Onkel hat einen großen Hund.'],
    ['Her sister ___ a photo of him.', 'has', 'Ihre Schwester hat ein Foto von ihm.'],
    ['My dad ___ a new phone.', 'has', 'Mein Papa hat ein neues Handy.'],
    ['The kitchen ___ two windows.', 'has', 'Die Küche hat zwei Fenster.'],
    ['Lena ___ a snack in her bag.', 'has', 'Lena hat einen Snack in ihrer Tasche.']
  ];

  // verbs: [Satz mit Lücke, Lösung, andere Form, Deutsch]
  const VERB_GAPS = [
    ['I ___ football.', 'like', 'likes', 'Ich mag Fußball.'],
    ['She ___ in a flat.', 'lives', 'live', 'Sie wohnt in einer Wohnung.'],
    ['He ___ with his dog.', 'plays', 'play', 'Er spielt mit seinem Hund.'],
    ['My mum ___ books.', 'reads', 'read', 'Meine Mama liest Bücher.'],
    ['We ___ in a house.', 'live', 'lives', 'Wir wohnen in einem Haus.'],
    ['They ___ in the garden.', 'play', 'plays', 'Sie spielen im Garten.'],
    ['My brother ___ his room.', 'cleans', 'clean', 'Mein Bruder putzt sein Zimmer.'],
    ['The cat ___ under the bed.', 'sleeps', 'sleep', 'Die Katze schläft unter dem Bett.'],
    ['My dad ___ shopping on Saturdays.', 'goes', 'go', 'Mein Papa geht samstags einkaufen.'],
    ['She ___ her homework.', 'does', 'do', 'Sie macht ihre Hausaufgaben.'],
    ['I ___ a room with my sister.', 'share', 'shares', 'Ich teile mir ein Zimmer mit meiner Schwester.'],
    ['Our dog ___ water.', 'drinks', 'drink', 'Unser Hund trinkt Wasser.'],
    ['You ___ sign language.', 'know', 'knows', 'Du kannst Gebärdensprache.'],
    ['Tom ___ a new bike.', 'wants', 'want', 'Tom will ein neues Fahrrad.'],
    ['My grandparents ___ cake.', 'like', 'likes', 'Meine Großeltern mögen Kuchen.'],
    ['My uncle ___ TV.', 'watches', 'watch', 'Mein Onkel sieht fern.']
  ];
  const VERB_QUESTIONS = [
    ['___ you like cats?', 'Do', 'Magst du Katzen?'],
    ['___ she live here?', 'Does', 'Wohnt sie hier?'],
    ['___ your dad play football?', 'Does', 'Spielt dein Papa Fußball?'],
    ['___ they have a garden?', 'Do', 'Haben sie einen Garten?'],
    ['___ he share a room?', 'Does', 'Teilt er sich ein Zimmer?'],
    ['___ your parents know sign language?', 'Do', 'Können deine Eltern Gebärdensprache?'],
    ['___ your sister want a snack?', 'Does', 'Will deine Schwester einen Snack?'],
    ['___ we need a chair?', 'Do', 'Brauchen wir einen Stuhl?'],
    ['___ your cat drink milk?', 'Does', 'Trinkt deine Katze Milch?']
  ];
  const VERB_SHORTS = [
    ['Do you like dogs?', true, 'Yes, I do.', 'Yes, I does.', 'Yes, I am.', 'Ja, ich mag Hunde.'],
    ['Does he live in a flat?', false, 'No, he doesn’t.', 'No, he don’t.', 'No, he isn’t.', 'Nein, er wohnt nicht in einer Wohnung.'],
    ['Does your mum like pizza?', true, 'Yes, she does.', 'Yes, she do.', 'Yes, she is.', 'Ja, sie mag Pizza.'],
    ['Do they have a garden?', false, 'No, they don’t.', 'No, they doesn’t.', 'No, they aren’t.', 'Nein, sie haben keinen Garten.']
  ];

  // plural: [Einzahl, Mehrzahl, falsch, falsch, Deutsch der Mehrzahl, Regelart]
  const PLURAL_ITEMS = [
    ['box', 'boxes', 'boxs', 'boxen', 'Kisten', 'es'],
    ['shelf', 'shelves', 'shelfs', 'shelfes', 'Regale', 'ves'],
    ['bed', 'beds', 'bed', 'bedes', 'Betten', 's'],
    ['chair', 'chairs', 'chair', 'chaires', 'Stühle', 's'],
    ['lamp', 'lamps', 'lampes', 'lampen', 'Lampen', 's'],
    ['cat', 'cats', 'cat', 'cates', 'Katzen', 's'],
    ['dog', 'dogs', 'doges', 'dogen', 'Hunde', 's'],
    ['book', 'books', 'book', 'bookes', 'Bücher', 's'],
    ['ball', 'balls', 'balles', 'ballen', 'Bälle', 's'],
    ['window', 'windows', 'windowes', 'window', 'Fenster', 's'],
    ['door', 'doors', 'door', 'doores', 'Türen', 's'],
    ['table', 'tables', 'table', 'tablees', 'Tische', 's'],
    ['sofa', 'sofas', 'sofaes', 'sofa', 'Sofas', 's'],
    ['cupboard', 'cupboards', 'cupboardes', 'cupboard', 'Schränke', 's'],
    ['bag', 'bags', 'bages', 'bag', 'Taschen', 's'],
    ['bike', 'bikes', 'bikees', 'bike', 'Fahrräder', 's'],
    ['pillow', 'pillows', 'pillowes', 'pillow', 'Kissen', 's'],
    ['party', 'parties', 'partys', 'partyes', 'Partys', 'ies'],
    ['family', 'families', 'familys', 'familyes', 'Familien', 'ies'],
    ['baby', 'babies', 'babys', 'babyes', 'Babys', 'ies'],
    ['bus', 'buses', 'buss', 'bus', 'Busse', 'es'],
    ['glass', 'glasses', 'glasss', 'glass', 'Gläser', 'es'],
    ['sandwich', 'sandwiches', 'sandwichs', 'sandwich', 'Sandwiches', 'es'],
    ['watch', 'watches', 'watchs', 'watch', 'Uhren', 'es'],
    ['photo', 'photos', 'photoes', 'photo', 'Fotos', 's'],
    ['child', 'children', 'childs', 'childrens', 'Kinder', 'x']
  ];
  const PLURAL_WHY = {
    s: 'Bei den meisten Wörtern hängst du nur ein -s an.',
    es: 'Nach x, s und ch hängst du -es an.',
    ies: 'Mitlaut + y: Aus dem y wird -ies.',
    ves: 'shelf hat eine besondere Mehrzahl: Aus f wird -ves.',
    x: 'Merken: one child, two children.'
  };

  // poss: [Vorsatz, Satz mit Lücke, Lösung, Deutsch]
  const POSS_ITEMS = [
    ['I have a dog.', '___ dog is big.', 'My', 'Ich habe einen Hund. Mein Hund ist groß.'],
    ['I have a new bag.', '___ bag is green.', 'My', 'Ich habe eine neue Tasche. Meine Tasche ist grün.'],
    ['I have a brother.', '___ brother is funny.', 'My', 'Ich habe einen Bruder. Mein Bruder ist lustig.'],
    ['I am ten.', 'Today is ___ birthday.', 'my', 'Ich bin zehn. Heute ist mein Geburtstag.'],
    ['You have a new bike.', '___ bike is red.', 'Your', 'Du hast ein neues Rad. Dein Rad ist rot.'],
    ['You have a cat.', '___ cat is on my bed.', 'Your', 'Du hast eine Katze. Deine Katze ist auf meinem Bett.'],
    ['You are ten.', 'Is this ___ party?', 'your', 'Du bist zehn. Ist das deine Party?'],
    ['You have a nice room.', 'I like ___ room.', 'your', 'Du hast ein schönes Zimmer. Ich mag dein Zimmer.'],
    ['He has a cat.', '___ cat is black.', 'His', 'Er hat eine Katze. Seine Katze ist schwarz.'],
    ['My dad has a car.', '___ car is old.', 'His', 'Mein Papa hat ein Auto. Sein Auto ist alt.'],
    ['Tom is my friend.', '___ house is small.', 'His', 'Tom ist mein Freund. Sein Haus ist klein.'],
    ['My uncle has a hat.', 'I like ___ hat.', 'his', 'Mein Onkel hat einen Hut. Ich mag seinen Hut.'],
    ['She has a brother.', '___ brother is ten.', 'Her', 'Sie hat einen Bruder. Ihr Bruder ist zehn.'],
    ['My mum has a phone.', '___ phone is new.', 'Her', 'Meine Mama hat ein Handy. Ihr Handy ist neu.'],
    ['Lena is in the garden.', '___ dog is there, too.', 'Her', 'Lena ist im Garten. Ihr Hund ist auch da.'],
    ['My aunt has two cats.', 'I like ___ cats.', 'her', 'Meine Tante hat zwei Katzen. Ich mag ihre Katzen.'],
    ['We have a house.', '___ house is small.', 'Our', 'Wir haben ein Haus. Unser Haus ist klein.'],
    ['We have a garden.', '___ garden is very nice.', 'Our', 'Wir haben einen Garten. Unser Garten ist sehr schön.'],
    ['We are twins.', '___ birthday is today.', 'Our', 'Wir sind Zwillinge. Unser Geburtstag ist heute.'],
    ['My sister and I share a room.', 'This is ___ room.', 'our', 'Meine Schwester und ich teilen ein Zimmer. Das ist unser Zimmer.'],
    ['They have a flat.', '___ flat is new.', 'Their', 'Sie haben eine Wohnung. Ihre Wohnung ist neu.'],
    ['My parents have a sofa.', '___ sofa is blue.', 'Their', 'Meine Eltern haben ein Sofa. Ihr Sofa ist blau.'],
    ['The twins have a dog.', '___ dog is crazy.', 'Their', 'Die Zwillinge haben einen Hund. Ihr Hund ist verrückt.'],
    ['My grandparents live here.', 'This is ___ house.', 'their', 'Meine Großeltern wohnen hier. Das ist ihr Haus.']
  ];
  const POSS_WHY = {
    my: 'Es gehört mir (I): my.',
    your: 'Es gehört dir (you): your.',
    his: 'Es gehört einem Jungen oder Mann (he): his.',
    her: 'Es gehört einem Mädchen oder einer Frau (she): her.',
    our: 'Es gehört uns (we): our.',
    their: 'Es gehört mehreren anderen (they): their.'
  };

  // talk: jede Zeile [was der andere sagt, Deutsch, richtig, falsch, falsch, Erklärung]
  const DIALOGS = [
    { id: 'hello', title: 'Neu in der Klasse', lines: [
      ['Hello! What’s your name?', 'Hallo! Wie heißt du?', 'My name is Kim.', 'I’m ten.', 'It’s in my bag.', 'Nach dem Namen: My name is …'],
      ['How old are you?', 'Wie alt bist du?', 'I’m ten.', 'I’m fine, thanks.', 'In a flat.', 'How old fragt nach dem Alter.'],
      ['Where do you live?', 'Wo wohnst du?', 'I live in a flat.', 'I’m eleven.', 'Yes, I do.', 'Where fragt nach dem Ort.'],
      ['Do you have a pet?', 'Hast du ein Haustier?', 'Yes, I have a cat.', 'No, it isn’t.', 'Next to the door.', 'Die Frage ist nach einem Tier.'],
      ['What colour is your cat?', 'Welche Farbe hat deine Katze?', 'It’s black.', 'She is my aunt.', 'At two o’clock.', 'What colour fragt nach der Farbe.'],
      ['Cool! Bye!', 'Cool! Tschüss!', 'Bye! See you.', 'Yes, please.', 'Happy birthday!', 'Auf Bye antwortest du Bye.']
    ] },
    { id: 'party', title: 'Einladung zur Party', lines: [
      ['Hi! It’s my birthday today.', 'Hi! Ich habe heute Geburtstag.', 'Happy birthday!', 'Good night!', 'I’m not a cat.', 'Zum Geburtstag: Happy birthday!'],
      ['Can you come to my party?', 'Kannst du zu meiner Party kommen?', 'Yes, great! When is it?', 'It’s on the table.', 'I’m ten.', 'Du wirst eingeladen.'],
      ['It’s this afternoon. Is that OK?', 'Heute Nachmittag. Passt das?', 'Yes, that’s fine.', 'No, I’m not a sofa.', 'It’s under my bed.', 'Is that OK? – Yes, that’s fine.'],
      ['We have a big cake. Do you like cake?', 'Wir haben einen großen Kuchen. Magst du Kuchen?', 'Yes, I do!', 'Yes, I am.', 'Yes, it is.', 'Auf Do you …? antwortest du mit do.'],
      ['Great! See you this afternoon.', 'Toll! Bis heute Nachmittag.', 'See you! Bye.', 'Who is that?', 'In the kitchen.', 'So verabschiedet man sich.']
    ] },
    { id: 'hat', title: 'Wo ist mein Hut?', lines: [
      ['What’s wrong?', 'Was ist los?', 'I can’t find my hat.', 'I’m eleven.', 'Yes, please.', 'What’s wrong? fragt nach dem Problem.'],
      ['What colour is it?', 'Welche Farbe hat er?', 'It’s red.', 'It’s two o’clock.', 'She’s my sister.', 'What colour fragt nach der Farbe.'],
      ['Is it in your bag?', 'Ist er in deiner Tasche?', 'No, it isn’t.', 'No, I’m not.', 'No, thank you.', 'Auf Is it …? antwortest du mit it.'],
      ['Let’s look in your room.', 'Suchen wir in deinem Zimmer.', 'Good idea!', 'Happy birthday!', 'Yes, I am.', 'Let’s … ist ein Vorschlag.'],
      ['Look! There’s a hat under the bed.', 'Schau! Unter dem Bett ist ein Hut.', 'That’s my hat! Thank you.', 'I live in a house.', 'My name is Kim.', 'Dein Hut ist da. Sag danke.']
    ] },
    { id: 'snack', title: 'Ein Snack in der Küche', lines: [
      ['Are you hungry?', 'Hast du Hunger?', 'Yes, I am.', 'Yes, I do.', 'Yes, it is.', 'Auf Are you …? antwortest du mit am.'],
      ['Would you like a snack?', 'Möchtest du einen Snack?', 'Yes, please.', 'It’s a table.', 'He’s my dad.', 'Etwas annehmen: Yes, please.'],
      ['What do you want?', 'Was willst du?', 'An apple, please.', 'In the garden.', 'It’s my dad.', 'What fragt nach einer Sache.'],
      ['Would you like water, too?', 'Auch Wasser?', 'No, thank you.', 'No, he isn’t.', 'Under the chair.', 'Etwas ablehnen: No, thank you.'],
      ['Here you are.', 'Bitte sehr.', 'Thank you!', 'I’m sorry.', 'Good night!', 'Du bekommst etwas: Thank you!']
    ] },
    { id: 'photo', title: 'Ein Familienfoto', lines: [
      ['Who is that girl in the photo?', 'Wer ist das Mädchen auf dem Foto?', 'That’s my sister.', 'It’s under the sofa.', 'Yes, it is.', 'Who fragt nach einer Person.'],
      ['How old is she?', 'Wie alt ist sie?', 'She’s fifteen.', 'He’s fifteen.', 'I’m fine.', 'Ein Mädchen ist she.'],
      ['Does she live with you?', 'Wohnt sie bei dir?', 'Yes, she does.', 'Yes, she is.', 'Yes, I am.', 'Auf Does …? antwortest du mit does.'],
      ['And who is the old man?', 'Und wer ist der alte Mann?', 'He’s my grandpa.', 'She’s my grandpa.', 'It’s a lamp.', 'Ein Mann ist he.'],
      ['Is he funny?', 'Ist er lustig?', 'Yes, he’s very funny.', 'Yes, I’m fifteen.', 'No, thank you.', 'Auf Is he …? antwortest du mit he.']
    ] },
    { id: 'home', title: 'Besuch zu Hause', lines: [
      ['Welcome to our home!', 'Willkommen bei uns!', 'Thank you. It’s very nice.', 'No, I’m not.', 'He is my uncle.', 'Bedanke dich für den Besuch.'],
      ['I share this room with my brother. Do you share a room?', 'Ich teile dieses Zimmer mit meinem Bruder. Teilst du auch eins?', 'No, I have my own room.', 'No, it isn’t.', 'I’m in the kitchen.', 'share = teilen, own = eigen.'],
      ['Is your room big?', 'Ist dein Zimmer groß?', 'No, it’s small.', 'No, I don’t.', 'No, they aren’t.', 'Dein Zimmer ist it.'],
      ['What is in your room?', 'Was ist in deinem Zimmer?', 'A bed and a table.', 'My name is Kim.', 'At three o’clock.', 'What fragt nach Sachen.'],
      ['Let’s play a game!', 'Lass uns etwas spielen!', 'Yes, let’s!', 'Yes, I have.', 'It’s a garden.', 'Auf Let’s … antwortest du Yes, let’s!']
    ] }
  ];

  // =====================================================================
  // Helfer
  // =====================================================================

  const pick = (list, rng) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
  const take = (list, n, rng) => C.shuffle(list, rng).slice(0, n);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'];
  const withArticle = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s;
  const fill = (sentence, word) => sentence.replace('___', word);

  /** Mischt Kacheln; nie schon in der richtigen Reihenfolge. */
  function scramble(words, rng) {
    let out = C.shuffle(words, rng);
    if (words.length > 1 && out.join(' ') === words.join(' ')) out = out.slice(1).concat(out[0]);
    return out;
  }

  function choice(base, right, wrongs, rng) {
    const options = C.shuffle([right].concat(wrongs), rng);
    return Object.assign({ type: 'choice', options, correctIndex: options.indexOf(right), answer: right }, base);
  }

  function typed(base, answer, accept) {
    return Object.assign({ type: 'type', answer, accept: accept || [] }, base);
  }

  function build(base, sentence, rng, accept) {
    const bare = sentence.replace(/[.?!]$/, '');
    return Object.assign({
      type: 'build', answer: sentence, accept: accept || [],
      tiles: scramble(bare.split(' '), rng), end: sentence.slice(bare.length)
    }, base);
  }

  // ---------- Antworten vergleichen ----------

  /** Klein, ohne Satzzeichen, Kurzformen ausgeschrieben. */
  function normalizeAnswer(text) {
    return String(text == null ? '' : text)
      .toLowerCase()
      .replace(/[’‘´`ʼ′]/g, "'")
      .replace(/[.,!?;:"“”„()…–-]+/g, ' ')
      .replace(/\bcan't\b|\bcan not\b/g, 'cannot')
      .replace(/\bwon't\b/g, 'will not')
      .replace(/n't\b/g, ' not')
      .replace(/\bi'm\b/g, 'i am')
      .replace(/'re\b/g, ' are')
      .replace(/'ve\b/g, ' have')
      .replace(/\blet's\b/g, 'let us')
      .replace(/\b(he|she|it|that|there|what|who|where|here|how)'s\b/g, '$1 is')
      .replace(/'/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** Stimmt die Eingabe? Kurz- und Langform gelten beide. */
  function accepts(task, input) {
    const got = normalizeAnswer(input);
    if (!got) return false;
    const right = [task.answer].concat(task.accept || []);
    if (task.options && task.correctIndex != null) right.push(task.options[task.correctIndex]);
    return right.some(a => a != null && normalizeAnswer(a) === got);
  }

  /** Höchstens ein Buchstabe daneben (auch ein Dreher). */
  function oneOff(a, b) {
    if (a === b || Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    if (a.length === b.length) {
      return a.slice(i + 1) === b.slice(i + 1) ||
        (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    }
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }

  /** Knapp daneben: ein zweiter Versuch. Nicht, wenn die Eingabe genau die typische falsche Form ist. */
  function isClose(task, input) {
    const got = normalizeAnswer(input);
    if (!got || accepts(task, input)) return false;
    if ((task.wrong || []).some(w => normalizeAnswer(w) === got)) return false;
    return [task.answer].concat(task.accept || []).some(a => {
      const want = normalizeAnswer(a);
      return want.length >= 4 && oneOff(got, want);
    });
  }

  // =====================================================================
  // Aufgaben aus Text
  // =====================================================================

  const BE_WHY = {
    am: 'Zu I gehört immer am.',
    is: 'Bei he, she, it (eine Person oder Sache) steht is.',
    are: 'Bei you, we, they und bei mehreren steht are.'
  };
  const GAP_ASK = 'Welches Wort fehlt?';
  const WRITE_GAP = 'Schreib das fehlende Wort.';

  /** Verteilt `count` Aufgaben auf die Stufen des Plans, leichtere zuerst. */
  function spread(plan, count, rng, level) {
    if (count === 1) return [level != null ? plan[level] : pick(plan, rng)];
    return Array.from({ length: count }, (_, i) => plan[Math.floor(i * plan.length / count)]);
  }

  /** Zieht nacheinander verschiedene Einträge; ist der Vorrat leer, beginnt er von vorn. */
  function bag(list, rng) {
    let rest = [];
    return () => {
      if (!rest.length) rest = C.shuffle(list, rng);
      return rest.pop();
    };
  }

  function gapTask(s, answer, de, why, options, rng) {
    const right = s.startsWith('___') ? cap(answer) : answer;
    return choice({ ask: GAP_ASK, text: s, hint: de, why, full: fill(s, right) },
      right, options.map(o => (s.startsWith('___') ? cap(o) : o)).filter(o => o !== right), rng);
  }

  function gapType(s, answer, de, why, wrong) {
    return typed({ ask: WRITE_GAP, text: s, hint: de, why, wrong, full: fill(s, answer) }, answer, [fill(s, answer)]);
  }

  function shortTask(kind, item, why, rng) {
    const [q, yes, right, w1, w2, de] = item;
    const base = {
      text: q + (yes ? ' (Ja\u00a0👍)' : ' (Nein\u00a0👎)'), say: q, hint: de, why, full: q + ' ' + right
    };
    if (kind === 'choice') return choice(Object.assign({ ask: 'Wähle die richtige Kurzantwort.' }, base), right, [w1, w2], rng);
    if (kind === 'build') return build(Object.assign({ ask: 'Bau die Kurzantwort.' }, base), right, rng);
    return typed(Object.assign({ ask: 'Schreib die Kurzantwort.', wrong: [w1, w2] }, base), right);
  }

  const TEXT_BUILDERS = {
    be(rng, count, level) {
      const gaps = bag(BE_GAPS, rng), qs = bag(BE_QUESTIONS, rng), shorts = bag(BE_SHORTS, rng);
      const opts = ['am', 'is', 'are'];
      const why = 'Kurzantwort: Yes oder No, dann das Fürwort und am, is oder are.';
      return spread(['gap', 'gap', 'question', 'short', 'gap', 'gaptype', 'shortbuild', 'shorttype'], count, rng, level).map(k => {
        if (k === 'short') return shortTask('choice', shorts(), why, rng);
        if (k === 'shortbuild') return shortTask('build', shorts(), why, rng);
        if (k === 'shorttype') return shortTask('type', shorts(), why, rng);
        const [s, a, de] = k === 'question' ? qs() : gaps();
        const w = BE_WHY[a.toLowerCase()];
        return k === 'gaptype' ? gapType(s, a, de, w, opts.filter(o => o !== a)) : gapTask(s, a.toLowerCase(), de, w, opts, rng);
      });
    },

    wh(rng, count, level) {
      const items = bag(WH_ITEMS, rng);
      const words = ['Who', 'What', 'Where'];
      return spread(['choice', 'choice', 'choice', 'match', 'choice', 'choice', 'type', 'type'], count, rng, level).map(k => {
        if (k === 'match') {
          const of = w => pick(WH_ITEMS.filter(i => i[0] === w && !/^colour/.test(i[1])), rng);
          const set = [of('Who'), of('What'), of('Where'), WH_ITEMS.find(i => /^colour/.test(i[1]))];
          return {
            type: 'match', ask: 'Was passt zusammen? Tippe links, dann rechts.',
            pairs: C.shuffle(set, rng).map(i => [i[0] + ' ' + i[1], i[2]]),
            hint: 'Who = wer, What = was, Where = wo', why: 'Who: Person. What: Sache. Where: Ort.'
          };
        }
        const [w, rest, reply, de] = items();
        const base = { text: '___ ' + rest + '\n– ' + reply, hint: 'Antwort: ' + de, why: WH_WHY[w], full: w + ' ' + rest + ' ' + reply };
        if (k === 'type') {
          return typed(Object.assign({ ask: 'Schreib das Fragewort: Who, What oder Where?', wrong: words.filter(x => x !== w) }, base), w);
        }
        return choice(Object.assign({ ask: 'Welches Fragewort passt?' }, base), w, words.filter(x => x !== w), rng);
      });
    },

    order(rng, count, level) {
      const short = bag(ORDER_ITEMS.filter(i => i[0].split(' ').length <= 4), rng);
      const long = bag(ORDER_ITEMS.filter(i => i[0].split(' ').length > 4), rng);
      return spread(['pick', 'pick', 'short', 'short', 'short', 'long', 'long', 'long'], count, rng, level).map(k => {
        const [q, de, alt] = k === 'long' ? long() : short();
        const why = /^(Who|What|Where)/.test(q)
          ? 'Erst das Fragewort, dann is, are oder do, dann der Rest.'
          : 'Eine Frage beginnt mit is, are, do, does oder can.';
        const base = { hint: de, why, full: q };
        if (k === 'pick') {
          // Antippen zum Einstieg: dieselben Wörter, nur eine Reihenfolge ist eine Frage.
          const words = q.replace('?', '').split(' ');
          const swapped = words.slice();
          // Nur die letzten zwei tauschen: "You can see …?" wäre sonst auch eine (gesprochene) Frage.
          const n = swapped.length;
          [swapped[n - 2], swapped[n - 1]] = [swapped[n - 1], swapped[n - 2]];
          const turned = words.slice(1).concat(words[0]);
          const show = w => cap(w.map((x, i) => (i && /^(Is|Are|Do|Does|Can|Who|What|Where)$/.test(x) ? x.toLowerCase() : x)).join(' ')) + '?';
          return choice(Object.assign({ ask: 'Welche Frage ist richtig gebaut?' }, base), q, [show(swapped), show(turned)], rng);
        }
        return build(Object.assign({ ask: 'Bau die Frage.' }, base), q, rng, alt);
      });
    },

    have(rng, count, level) {
      const items = bag(HAVE_ITEMS, rng);
      const short = bag(HAVE_ITEMS.filter(i => fill(i[0], i[1]).split(' ').length <= 6), rng);
      const why = a => (a === 'has' ? 'he, she, it oder eine Person oder Sache: has.' : 'I, you, we, they und mehrere: have.');
      return spread(['gap', 'gap', 'gap', 'gap', 'gap', 'type', 'type', 'build'], count, rng, level).map(k => {
        const [s, a, de] = k === 'build' ? short() : items();
        if (k === 'gap') return gapTask(s, a, de, why(a), ['have', 'has'], rng);
        if (k === 'type') return gapType(s, a, de, why(a), [a === 'has' ? 'have' : 'has']);
        const full = fill(s, a);
        return build({ ask: 'Bau den Satz auf Englisch.', hint: de, why: why(a), full }, full, rng);
      });
    },

    verbs(rng, count, level) {
      const gaps = bag(VERB_GAPS, rng), qs = bag(VERB_QUESTIONS, rng), shorts = bag(VERB_SHORTS, rng);
      const why = (a, other) => {
        if (a.length < other.length) return 'Bei I, you, we, they und mehreren: kein -s.';
        return /es$/.test(a) && a !== other + 's' ? 'He, she, it: Bei go, do und watch kommt -es dran.' : 'He, she, it – das s muss mit.';
      };
      const qwhy = a => (a === 'Does' ? 'Frage mit he, she, it: Does.' : 'Frage mit I, you, we, they und mehreren: Do.');
      const swhy = 'Kurzantwort mit do oder does (bei he, she, it).';
      return spread(['gap', 'gap', 'question', 'short', 'gap', 'gaptype', 'qtype', 'shortbuild'], count, rng, level).map(k => {
        if (k === 'short') return shortTask('choice', shorts(), swhy, rng);
        if (k === 'shortbuild') return shortTask('build', shorts(), swhy, rng);
        if (k === 'question' || k === 'qtype') {
          const [s, a, de] = qs();
          return k === 'qtype' ? gapType(s, a, de, qwhy(a), [a === 'Do' ? 'Does' : 'Do']) : gapTask(s, a, de, qwhy(a), ['Do', 'Does'], rng);
        }
        const [s, a, other, de] = gaps();
        return k === 'gaptype' ? gapType(s, a, de, why(a, other), [other]) : gapTask(s, a, de, why(a, other), [a, other], rng);
      });
    },

    plural(rng, count, level) {
      const items = bag(PLURAL_ITEMS, rng);
      return spread(['choice', 'choice', 'choice', 'choice', 'type', 'type', 'type', 'phrase'], count, rng, level).map(k => {
        const [one, many, w1, w2, de, kind] = items();
        const S = scene();
        const base = {
          text: 'one ' + one + ', two ___', hint: 'zwei ' + de, why: PLURAL_WHY[kind],
          full: 'one ' + one + ', two ' + many
        };
        if (S.THINGS[one] && kind !== 'x') {
          base.svg = S.item(one, { size: 90 });
          base.svg2 = S.item(one, { size: 90 });
          base.svg3 = S.item(one, { size: 90 });
          base.group = true;
        }
        if (k === 'choice') return choice(Object.assign({ ask: 'Wie heißt die Mehrzahl?' }, base), many, [w1, w2], rng);
        if (k === 'phrase') {
          return typed(Object.assign({ ask: 'Schreib beides: Zahl und Wort.', wrong: ['two ' + w1, 'two ' + w2] }, base,
            { text: 'one ' + one + ', ___ ___' }), 'two ' + many);
        }
        return typed(Object.assign({ ask: 'Schreib die Mehrzahl.', wrong: [w1, w2] }, base), many, ['two ' + many]);
      });
    },

    poss(rng, count, level) {
      const items = bag(POSS_ITEMS, rng);
      const all = ['my', 'your', 'his', 'her', 'our', 'their'];
      return spread(['gap', 'gap', 'gap', 'gap', 'gap', 'gap', 'type', 'type'], count, rng, level).map(k => {
        const [before, s, a, de] = items();
        const low = a.toLowerCase();
        const text = before + '\n' + s;
        const others = all.filter(x => x !== low);
        // "my", "our" (bei I auch "your") könnten im Zusammenhang auch Sinn ergeben: nicht zum Antippen anbieten.
        const offered = others.filter(x => x !== 'my' && x !== 'our' && !(low === 'my' && x === 'your'));
        const full = before + ' ' + fill(s, a);
        if (k === 'type') return typed({ ask: WRITE_GAP, text, hint: de, why: POSS_WHY[low], full, wrong: others }, a, [fill(s, a)]);
        const wrong = take(offered, 2, rng).map(x => (s.startsWith('___') ? cap(x) : x));
        return choice({ ask: GAP_ASK, text, hint: de, why: POSS_WHY[low], full }, a, wrong, rng);
      });
    },

    not(rng, count, level) {
      const items = bag(NOT_ITEMS, rng);
      const pics = bag(['colour', 'thing', 'size'], rng);
      return spread(['choice', 'choice', 'piccolour', 'choice', 'build', 'build', 'picbuild', 'pictype'], count, rng, level).map(k => {
        if (k.indexOf('pic') === 0) return notPicture(k.slice(3), pics(), rng);
        const [wrong, fix, de] = items();
        const why = /^I’m/.test(fix) ? 'Bei I: I’m not.'
          : / aren’t /.test(fix) ? 'Bei you, we, they und mehreren: aren’t (are not).'
            : 'Bei he, she, it und einer Sache: isn’t (is not).';
        const base = { text: wrong, hint: de, why, full: fix };
        if (k === 'choice') {
          let bad;
          if (/^I’m not/.test(fix)) bad = [fix.replace('I’m not', 'I isn’t'), fix.replace('I’m not', 'I not am')];
          else if (/ aren’t /.test(fix)) bad = [fix.replace(' aren’t ', ' isn’t '), fix.replace(' aren’t ', ' not are ')];
          else bad = [fix.replace(' isn’t ', ' aren’t '), fix.replace(' isn’t ', ' not is ')];
          return choice(Object.assign({ ask: 'That’s wrong! Welcher Satz sagt richtig nein?' }, base), fix, bad, rng);
        }
        return build(Object.assign({ ask: 'That’s wrong! Bau den Satz mit not.' }, base), fix, rng);
      });
    }
  };

  /** Falscher Satz zu einem Bild: falsche Farbe, falsches Ding oder falsche Größe. */
  function notPicture(mode, kind, rng) {
    const S = scene();
    let claim, fix, accept, hint, why, svg, small = false;
    if (kind === 'colour') {
      const thing = pick(colourThings(S), rng);
      const [real, said] = take(coloursOf(S, thing).filter(c => c !== 'white'), 2, rng);
      const en = S.THINGS[thing].en;
      claim = 'This is ' + withArticle(said + ' ' + en) + '.';
      fix = 'It isn’t ' + withArticle(said + ' ' + en) + '.';
      accept = ['This isn’t ' + withArticle(said + ' ' + en) + '.', 'That isn’t ' + withArticle(said + ' ' + en) + '.',
        'The ' + en + ' isn’t ' + said + '.', 'It isn’t ' + said + '.'];
      hint = 'Schau auf die Farbe: ' + cap(S.COLORS[real].de) + ', nicht ' + S.COLORS[said].de + '.';
      why = 'Die Farbe stimmt nicht. Also: It isn’t …';
      svg = S.item(thing, { color: real, size: 150 });
    } else if (kind === 'thing') {
      const [real, said] = take(['cat', 'dog', 'ball', 'box', 'bed', 'chair', 'sofa', 'lamp', 'book', 'bag', 'bike', 'hat', 'door', 'cake'], 2, rng);
      const en = S.THINGS[said].en;
      claim = 'This is ' + withArticle(en) + '.';
      fix = 'It isn’t ' + withArticle(en) + '.';
      accept = ['This isn’t ' + withArticle(en) + '.', 'That isn’t ' + withArticle(en) + '.'];
      hint = 'Schau genau hin: Was ist das wirklich?';
      why = 'Das Bild zeigt etwas anderes. Also: It isn’t …';
      svg = S.item(real, { size: 150 });
    } else {
      const thing = pick(['dog', 'cat', 'box', 'house', 'ball', 'bag'], rng);
      const en = S.THINGS[thing].en;
      claim = 'This is a big ' + en + '.';
      fix = 'It isn’t a big ' + en + '.';
      accept = ['This isn’t a big ' + en + '.', 'That isn’t a big ' + en + '.', 'The ' + en + ' isn’t big.', 'It isn’t big.'];
      hint = 'Schau, wie klein das ist!';
      why = 'Es ist klein, nicht groß (big). Also: It isn’t …';
      svg = S.item(thing, { size: 70 });
      small = true;
    }
    const base = { text: claim, svg, small, hint, why, full: fix };
    if (mode === 'colour') {
      return choice(Object.assign({ ask: 'That’s wrong! Was stimmt?' }, base), fix,
        [fix.replace(' isn’t ', ' aren’t '), fix.replace(' isn’t ', ' not is ')], rng);
    }
    if (mode === 'build') {
      return build(Object.assign({ ask: 'That’s wrong! Bau den Satz mit not.' }, base), fix, rng, accept);
    }
    return typed(Object.assign({ ask: 'That’s wrong! Schreib den Satz mit It isn’t …' }, base), fix, accept);
  }

  // =====================================================================
  // Aufgaben aus Bildern
  // =====================================================================

  const colourThings = S => ['ball', 'bag', 'box', 'chair', 'lamp', 'hat', 'bike', 'book', 'sofa']
    .filter(t => S.THINGS[t] && coloursOf(S, t).length >= 4);

  function coloursOf(S, thing) {
    const list = S.THINGS[thing].colors;
    return Array.isArray(list) ? list.filter(c => S.COLORS[c]) : Object.keys(S.COLORS);
  }

  const nounDe = (S, thing) => S.THINGS[thing].de;

  const RELS_DE = { on: 'auf', under: 'unter', in: 'in', behind: 'hinter', 'next to': 'neben', 'in front of': 'vor' };

  /** Wortfolge für Räume; bei mehreren Dingen die Mehrzahl. */
  function phrase(S, o, withColour) {
    const t = S.THINGS[o.thing];
    const colour = withColour && o.color ? o.color + ' ' : '';
    const n = o.n || 1;
    return n === 1 ? withArticle(colour + t.en) : NUMBERS[n] + ' ' + colour + t.plural;
  }
  const thereIs = (S, o) => 'There ' + ((o.n || 1) === 1 ? 'is ' : 'are ') + phrase(S, o, true) + '.';

  function placeText(S, o, objects) {
    if (!o.rel || !o.base) return '';
    const base = objects.find(x => x.id === o.base || x.thing === o.base);
    const thing = base ? base.thing : o.base;
    return S.THINGS[thing] ? ' ' + o.rel + ' the ' + S.THINGS[thing].en : '';
  }

  /** Zimmer mit mindestens `count` verschiedenen Dingen. */
  function makeRoom(S, rng, count) {
    return S.randomRoom(rng, { count });
  }

  const SCENE_BUILDERS = {
    where(rng, count, level) {
      const S = scene();
      const places = bag(S.PLACES, rng);
      return spread(['choice', 'choice', 'choice', 'choice', 'gapchoice', 'type', 'build', 'build'], count, rng, level).map(k => {
        const p = places();
        const t = S.THINGS[p.thing].en, b = S.THINGS[p.base].en;
        const full = 'The ' + t + ' is ' + p.rel + ' the ' + b + '.';
        const svg = S.place(p.thing, p.rel, p.base, {});
        const others = take(S.RELS.filter(r => r !== p.rel), 2, rng);
        const base = {
          svg, why: p.rel + ' heißt „' + RELS_DE[p.rel] + '“.', full,
          hint: nounDe(S, p.thing) + ' und ' + nounDe(S, p.base) + ': Wo ist was?'
        };
        if (k === 'choice') {
          return choice(Object.assign({ ask: 'Wo ist das?', text: 'Where’s the ' + t + '?' }, base),
            'It’s ' + p.rel + ' the ' + b + '.', others.map(r => 'It’s ' + r + ' the ' + b + '.'), rng);
        }
        const gap = 'The ' + t + ' is ___ the ' + b + '.';
        if (k === 'gapchoice') return choice(Object.assign({ ask: GAP_ASK, text: gap }, base), p.rel, others, rng);
        if (k === 'type') {
          return typed(Object.assign({ ask: 'Wo ist das? Schreib das fehlende Wort.', text: gap, wrong: S.RELS.filter(r => r !== p.rel) }, base),
            p.rel, [full]);
        }
        const answer = 'It’s ' + p.rel + ' the ' + b + '.';
        return build(Object.assign({ ask: 'Antworte. Bau den Satz.', text: 'Where’s the ' + t + '?' }, base, { full }), answer, rng);
      });
    },

    there(rng, count, level) {
      const S = scene();
      return spread(['isare', 'sentence', 'sentence', 'howmany', 'compare', 'comparecolour', 'comparetype', 'build'], count, rng, level).map(k => {
        if (k === 'compare' || k === 'comparecolour' || k === 'comparetype') return compareTask(k, rng);
        const spec = makeRoom(S, rng, 4);
        const svg = S.room(spec);
        const o = k === 'howmany'
          ? pick(spec.objects.filter(x => (x.n || 1) > 1).concat(spec.objects).slice(0, 2), rng)
          : pick(spec.objects, rng);
        const t = S.THINGS[o.thing];
        const n = o.n || 1;
        const why = n === 1 ? 'Nur eins: There is …' : 'Mehrere: There are …';
        if (k === 'isare') {
          const text = 'There ___ ' + phrase(S, o, true) + '.';
          return choice({ ask: 'is oder are?', svg, text, hint: 'Zähl nach: ' + nounDe(S, o.thing), why, full: thereIs(S, o) },
            n === 1 ? 'is' : 'are', [n === 1 ? 'are' : 'is'], rng);
        }
        if (k === 'howmany') {
          return choice({
            ask: 'Zähl genau.', svg, text: 'How many ' + t.plural + ' are there?',
            hint: 'Wie viele: ' + nounDe(S, o.thing) + '?', why: 'Zähl im Bild: ' + NUMBERS[n] + '.', full: thereIs(S, o)
          }, NUMBERS[n], take([1, 2, 3, 4].filter(x => x !== n), 2, rng).map(x => NUMBERS[x]), rng);
        }
        if (k === 'build') {
          const full = thereIs(S, Object.assign({}, o, { color: null }));
          return build({ ask: 'Was siehst du? Bau den Satz.', svg, hint: 'Es geht um: ' + nounDe(S, o.thing), why, full }, full, rng);
        }
        // Wahrer Satz gegen zwei falsche: falsche Zahl und ein Ding, das fehlt.
        // Nur Dinge, die nirgends nebenbei mitgezeichnet sind (das Bett hat z. B. schon ein Kissen).
        const missing = pick(['cat', 'dog', 'ball', 'chair', 'lamp', 'robot', 'bag', 'bed', 'sofa', 'table', 'fridge', 'bike']
          .filter(x => !spec.objects.some(y => y.thing === x)), rng);
        const wrongN = Object.assign({}, o, { n: n === 1 ? 2 : 1 });
        return choice({ ask: 'Welcher Satz stimmt?', svg, hint: 'Schau genau auf das Zimmer.', why: 'Prüfe das Ding und die Zahl.', full: thereIs(S, o) },
          thereIs(S, o), [thereIs(S, wrongN), thereIs(S, { thing: missing, n: 1 })], rng);
      });
    },

    house(rng, count, level) {
      const S = scene();
      const rooms = bag(S.ROOMS, rng);
      const people = Object.keys(S.PEOPLE);
      return spread(['name', 'tap', 'tap', 'who', 'who', 'where', 'type', 'type'], count, rng, level).map(k => {
        const r = rooms();
        const others = take(S.ROOMS.filter(x => x.id !== r.id), 2, rng);
        const why = r.en + ' heißt „' + r.de + '“.';
        if (k === 'tap') {
          return {
            type: 'tap', ask: 'Tippe auf den richtigen Raum.', text: 'Where is the ' + r.en + '?',
            say: 'Where is the ' + r.en + '?', svg: S.house({}), target: { attr: 'data-room', value: r.id },
            answer: r.en, hint: 'Suche: ' + r.en, why, full: 'This is the ' + r.en + '.'
          };
        }
        if (k === 'name') {
          return choice({
            ask: 'Wie heißt der markierte Raum?', svg: S.house({ highlight: r.id }),
            hint: 'Schau, was in dem Raum steht.', why, full: 'This is the ' + r.en + '.'
          }, r.en, others.map(x => x.en), rng);
        }
        if (k === 'type') {
          return typed({
            ask: 'Schreib den Namen des markierten Raums.', svg: S.house({ highlight: r.id }),
            hint: r.de, why, full: 'This is the ' + r.en + '.', wrong: others.map(x => x.en)
          }, r.en, ['the ' + r.en]);
        }
        // Drei Personen in drei Räumen.
        const three = take(people, 3, rng);
        const who = { [r.id]: [three[0]], [others[0].id]: [three[1]], [others[1].id]: [three[2]] };
        const person = three[0];
        const name = S.PEOPLE[person].name;
        const svg = S.house({ who });
        const pronoun = S.PEOPLE[person].gender === 'f' ? 'She' : 'He';
        const full = name + ' is in the ' + r.en + '.';
        if (k === 'who') {
          const task = choice({
            ask: 'Wer ist da?', svg, text: 'Who is in the ' + r.en + '?', hint: r.en + ' = ' + r.de, why, full
          }, name, [S.PEOPLE[three[1]].name, S.PEOPLE[three[2]].name], rng);
          task.optionSvgs = task.options.map(o => S.face(three.find(p => S.PEOPLE[p].name === o), { size: 56 }));
          return task;
        }
        return choice({
          ask: 'Wo ist ' + name + '?', svg, faces: S.face(person, { size: 72 }), text: 'Where is ' + name + '?',
          hint: 'Suche das Gesicht im Haus.', why, full
        }, pronoun + '’s in the ' + r.en + '.', others.map(x => pronoun + '’s in the ' + x.en + '.'), rng);
      });
    },

    family(rng, count, level) {
      const S = scene();
      const trees = Array.isArray(S.TREES) ? S.TREES : Object.values(S.TREES);
      const facts = [];
      trees.forEach(tree => {
        Object.keys(tree.people).forEach(id => {
          if (id === tree.me) return;
          const rel = S.relation(tree, tree.me, id);
          if (rel && rel !== 'partner' && S.PEOPLE[id]) facts.push({ tree, id, rel });
        });
      });
      const next = bag(facts, rng);
      const RELS = ['mum', 'dad', 'sister', 'brother', 'grandma', 'grandpa', 'aunt', 'uncle', 'cousin'];
      const DE = { mum: 'Mama', dad: 'Papa', sister: 'Schwester', brother: 'Bruder', grandma: 'Oma', grandpa: 'Opa', aunt: 'Tante', uncle: 'Onkel', cousin: 'Cousin oder Cousine' };
      const female = ['mum', 'sister', 'grandma', 'aunt'];
      return spread(['choice', 'choice', 'choice', 'who', 'who', 'sentence', 'type', 'type'], count, rng, level).map(k => {
        const { tree, id, rel } = next();
        const name = S.PEOPLE[id].name;
        const me = S.PEOPLE[tree.me].name;
        const she = S.PEOPLE[id].gender === 'f';
        const full = (she ? 'She' : 'He') + '’s my ' + rel + '.';
        const svg = S.family(tree, { highlight: id });
        const why = rel + ' heißt „' + DE[rel] + '“.';
        const intro = 'Du bist ' + me + '. Wer ist ' + name + ' für dich?';
        const same = RELS.filter(x => x !== rel && x !== 'cousin' && female.indexOf(x) >= 0 === she);
        if (k === 'who') {
          // Umgekehrt: Wer ist meine Tante? Nur eine der drei Personen passt.
          const others = take(facts.filter(f => f.tree === tree && f.rel !== rel), 8, rng)
            .filter((f, i, a) => a.findIndex(g => g.id === f.id) === i).slice(0, 2);
          const names = [name].concat(others.map(f => S.PEOPLE[f.id].name));
          const ids = [id].concat(others.map(f => f.id));
          const task = choice({
            ask: 'Du bist ' + me + '. Wer ist gesucht?', svg: S.family(tree, {}), text: 'Who is your ' + rel + '?',
            hint: rel + ' = ' + DE[rel], why, full: name + ' is my ' + rel + '.'
          }, name, names.slice(1), rng);
          task.optionSvgs = task.options.map(o => S.face(ids[names.indexOf(o)], { size: 56 }));
          return task;
        }
        if (k === 'sentence') {
          return choice({ ask: intro, svg, hint: 'Achte auf he oder she und das Wort.', why: why + ' ' + (she ? 'Frau: she.' : 'Mann: he.'), full },
            full, [(she ? 'He' : 'She') + '’s my ' + rel + '.', (she ? 'She' : 'He') + '’s my ' + pick(same, rng) + '.'], rng);
        }
        const text = (she ? 'She' : 'He') + '’s my ___.';
        if (k === 'type') {
          return typed({ ask: intro, svg, text, hint: DE[rel], why, full, wrong: RELS.filter(x => x !== rel) }, rel,
            [full, rel === 'mum' ? 'mother' : rel === 'dad' ? 'father' : rel === 'grandma' ? 'grandmother' : rel === 'grandpa' ? 'grandfather' : rel]);
        }
        const wrong = take(RELS.filter(x => x !== rel), 2, rng);
        return choice({ ask: intro, svg, text, hint: 'Folge den Linien im Stammbaum.', why, full }, rel, wrong, rng);
      });
    },

    listen(rng, count, level, canSpeak) {
      const S = scene();
      const verb = canSpeak ? 'Hör zu' : 'Lies';
      return spread(['tap', 'tap', 'tap', 'tapcolour', 'tapplace', 'advert', 'advert', 'advert'], count, rng, level).map(k => {
        if (k === 'advert') return advertTask(rng, canSpeak);
        let spec = makeRoom(S, rng, 5);
        if (k === 'tapplace') {
          for (let i = 0; i < 20 && !spec.objects.some(o => o.rel); i++) spec = makeRoom(S, rng, 5);
        }
        const pool = k === 'tapplace' ? spec.objects.filter(o => o.rel) : k === 'tapcolour' ? spec.objects.filter(o => o.color) : [];
        const o = pick(pool.length ? pool : spec.objects, rng);
        const place = k === 'tapplace' ? placeText(S, o, spec.objects) : '';
        const n = o.n || 1;
        const sentence = 'There' + (n === 1 ? '’s ' : ' are ') + phrase(S, o, k !== 'tap') + place + '.';
        const task = {
          type: 'tap', ask: verb + ' und tippe auf das Richtige.', svg: S.room(spec),
          target: { attr: 'data-id', value: o.id }, say: sentence, answer: S.THINGS[o.thing].en,
          hint: 'Höre auf das Ding: Was wird genannt?', why: S.THINGS[o.thing].en + ' = ' + nounDe(S, o.thing), full: sentence
        };
        if (!canSpeak) { task.text = sentence; task.hint = 'Suche das Ding aus dem Satz.'; }
        return task;
      });
    }
  };

  function compareTask(kind, rng) {
    const S = scene();
    let a, b, diffs = [];
    const wantColour = kind === 'comparecolour';
    for (let i = 0; i < 60; i++) {
      a = makeRoom(S, rng, 4);
      b = S.variant(a, rng).spec;
      diffs = a.objects.map(x => [x, b.objects.find(y => y.id === x.id)]).filter(([x, y]) =>
        y && (wantColour ? x.color !== y.color && x.color && y.color : (x.n || 1) !== (y.n || 1)));
      // In B möglichst zwei oder mehr, sonst verrät "there is" schon die Zahl.
      if (!wantColour && i < 40) diffs = diffs.filter(([, y]) => (y.n || 1) > 1);
      if (diffs.length) break;
    }
    const pics = { svg: S.room(a), svg2: S.room(b), compare: true };
    if (!diffs.length) {          // Rückfall: gleiche Zahl in beiden Bildern
      const o = a.objects[0];
      diffs = [[o, b.objects.find(y => y.id === o.id) || o]];
    }
    const [x, y] = pick(diffs, rng);
    const t = S.THINGS[x.thing];
    const nx = x.n || 1, ny = y.n || 1;
    if (wantColour && x.color !== y.color) {
      const be = ny === 1 ? ' is ' : ' are ';
      const noun = n => (n === 1 ? t.en : t.plural);
      const text = 'In A the ' + noun(nx) + (nx === 1 ? ' is ' : ' are ') + x.color + '.\nIn B the ' + noun(ny) + be + '___.';
      const others = take(Object.keys(S.COLORS).filter(c => c !== y.color && c !== x.color), 2, rng);
      return choice(Object.assign({
        ask: 'Vergleiche die Bilder.', text, hint: 'Suche in B: ' + nounDe(S, x.thing), why: y.color + ' heißt „' + S.COLORS[y.color].de + '“.',
        full: 'In B the ' + noun(ny) + be + y.color + '.'
      }, pics), y.color, [x.color, others[0]], rng);
    }
    const noun = n => (n === 1 ? t.en : t.plural);
    const first = 'In A there ' + (nx === 1 ? 'is ' : 'are ') + NUMBERS[nx] + ' ' + noun(nx) + '.';
    const verbB = ny === 1 ? 'is' : 'are';
    const full = 'In B there ' + verbB + ' ' + NUMBERS[ny] + ' ' + noun(ny) + '.';
    const common = {
      hint: 'Zähl in Bild B: ' + nounDe(S, x.thing), full,
      why: 'In B: ' + NUMBERS[ny] + '. ' + (ny === 1 ? 'Eins: there is.' : 'Mehrere: there are.')
    };
    const text = first + '\nIn B there ' + verbB + ' ___ .';
    if (kind === 'comparetype') {
      return typed(Object.assign({ ask: 'Vergleiche. Schreib die Zahl als Wort.', text }, common, pics),
        NUMBERS[ny], [String(ny), NUMBERS[ny] + ' ' + noun(ny), full]);
    }
    return choice(Object.assign({ ask: 'Vergleiche die Bilder.', text }, common, pics),
      NUMBERS[ny], take([1, 2, 3, 4].filter(n => n !== ny), 2, rng).map(n => NUMBERS[n]), rng);
  }

  const ADVERTS = [
    (a, b) => 'Come to our shop. We have ' + a + ' and ' + b + '. Come and see!',
    (a, b) => 'New in our shop: ' + a + '. And we have ' + b + ', too!',
    (a, b) => 'Look! Today we have ' + a + ' for you. We have ' + b + ', too.',
    (a, b) => 'Hello! Do you want ' + a + '? Do you want ' + b + '? Come to our shop!'
  ];

  /** Kurze Werbung: vier Bilder mit je zwei Dingen, nur eines passt. */
  function advertTask(rng, canSpeak) {
    const S = scene();
    const [t1, t2, t3] = take(colourThings(S), 3, rng);
    const colour = (t, not) => pick(coloursOf(S, t).filter(c => c !== 'white' && c !== not), rng);
    const c1 = colour(t1), c2 = colour(t2);
    const right = [[t1, c1], [t2, c2]];
    const sets = C.shuffle([
      right,
      [[t1, colour(t1, c1)], [t2, c2]],
      [[t1, c1], [t2, colour(t2, c2)]],
      [[t1, c1], [t3, colour(t3)]]
    ], rng);
    const label = set => set.map(([t, c]) => c + ' ' + S.THINGS[t].en).join(' + ');
    const name = ([t, c]) => withArticle(c + ' ' + S.THINGS[t].en);
    const ad = pick(ADVERTS, rng)(name(right[0]), name(right[1]));
    const task = {
      type: 'choice', ask: (canSpeak ? 'Hör die Werbung.' : 'Lies die Werbung.') + ' Welches Bild passt?',
      say: ad, options: sets.map(label), correctIndex: sets.indexOf(right), answer: label(right), pictures: true,
      optionSvgs: sets.map(set => set.map(([t, c]) => S.item(t, { color: c, size: 66 })).join('')),
      hint: 'Achte auf beide Dinge und ihre Farben.', why: right.map(([t, c]) => c + ' = ' + S.COLORS[c].de).join(', ') + '.', full: ad
    };
    if (!canSpeak) task.text = ad;
    return task;
  }

  // =====================================================================
  // Gespräche
  // =====================================================================

  function dialogTask(d, rng, buildLast) {
    const turns = d.lines.map(([line, de, right, w1, w2, why], i) => {
      const turn = { line, de, why, answer: right };
      const words = right.replace(/[.?!]$/, '').split(' ');
      if (buildLast && i === d.lines.length - 2 && words.length > 1 && !/[.?!] /.test(right)) {
        turn.tiles = scramble(words, rng);
        turn.end = right.slice(words.join(' ').length);
      } else {
        turn.options = C.shuffle([right, w1, w2], rng);
        turn.correctIndex = turn.options.indexOf(right);
      }
      return turn;
    });
    return {
      type: 'dialog', ask: 'Was antwortest du? Zeile für Zeile.', title: d.title, turns,
      hint: d.title, why: 'Die Antwort passt immer zur Frage.'
    };
  }

  // =====================================================================
  // Aufgabenlisten
  // =====================================================================

  function tasks(topicId, opts) {
    const o = opts || {};
    const rng = o.rng || Math.random;
    const canSpeak = o.canSpeak !== false;
    let list;
    if (topicId === 'talk') {
      const count = Math.min(o.count || TALK_COUNT, DIALOGS.length);
      list = take(DIALOGS, count, rng).map((d, i) => dialogTask(d, rng, i === count - 1 && count > 1));
    } else {
      const builder = TEXT_BUILDERS[topicId] || SCENE_BUILDERS[topicId];
      if (!builder) return [];
      list = builder(rng, o.count || DEFAULT_COUNT, o.level, canSpeak);
    }
    list.forEach(t => { t.topic = topicId; });
    return list;
  }

  /** Unit-Check: je Thema eine Aufgabe, 14 zusammen. */
  function check(opts) {
    const o = opts || {};
    const rng = o.rng || Math.random;
    return TOPICS.filter(t => t.id !== 'me').map(t => {
      if (t.id === 'talk') {
        const d = pick(DIALOGS, rng);
        const line = pick(d.lines, rng);
        const task = dialogTask({ title: d.title, lines: [line] }, rng, false);
        task.topic = 'talk';
        return task;
      }
      const level = 1 + Math.floor(rng() * 5);
      return tasks(t.id, { rng, count: 1, level, canSpeak: o.canSpeak })[0];
    });
  }

  // =====================================================================
  // Mein Zuhause
  // =====================================================================

  const ME_BLOCKS = [
    { id: 'home', label: 'Wo wohnst du?', options: [['flat', '🏢 Wohnung'], ['house', '🏠 Haus']] },
    { id: 'rooms', label: 'Wie viele Zimmer?', options: [['two', '2'], ['three', '3'], ['four', '4'], ['five', '5'], ['six', '6']] },
    { id: 'people', label: 'Mit wem wohnst du? (mehrere)', multi: true,
      options: [['mum', 'Mama'], ['dad', 'Papa'], ['sister', 'Schwester'], ['brother', 'Bruder'], ['grandma', 'Oma'], ['grandpa', 'Opa']] },
    { id: 'room', label: 'Dein Zimmer?', options: [['own', 'Eigenes Zimmer'], ['share', 'Geteiltes Zimmer']] },
    { id: 'pet', label: 'Haustier?', options: [['none', 'keins'], ['cat', '🐱 Katze'], ['dog', '🐶 Hund'], ['fish', '🐟 Fisch'], ['rabbit', '🐰 Hase']] },
    { id: 'favourite', label: 'Dein Lieblingsraum?', options: [['bedroom', 'Schlafzimmer'], ['living room', 'Wohnzimmer'], ['kitchen', 'Küche'], ['bathroom', 'Bad'], ['garden', 'Garten'], ['attic', 'Dachboden']] }
  ];

  /** Aus den gewählten Bausteinen 5 bis 6 Sätze [englisch, deutsch]. */
  function meSentences(sel) {
    const label = (block, v) => ME_BLOCKS.find(b => b.id === block).options.find(o => o[0] === v)[1].replace(/^\S+ (?=\p{L})/u, '');
    const out = [];
    if (sel.home) out.push(['I live in ' + withArticle(sel.home) + '.', sel.home === 'flat' ? 'Ich wohne in einer Wohnung.' : 'Ich wohne in einem Haus.']);
    if (sel.home && sel.rooms) {
      out.push(['Our ' + sel.home + ' has ' + sel.rooms + ' rooms.',
        (sel.home === 'flat' ? 'Unsere Wohnung' : 'Unser Haus') + ' hat ' + label('rooms', sel.rooms) + ' Zimmer.']);
    }
    const people = ME_BLOCKS[2].options.map(o => o[0]).filter(p => (sel.people || []).indexOf(p) >= 0);
    if (people.length) {
      const join = (list, and) => (list.length > 1 ? list.slice(0, -1).join(', ') + ' ' + and + ' ' + list[list.length - 1] : list[0]);
      out.push(['I live with ' + join(people.map(p => 'my ' + p), 'and') + '.', 'Ich wohne mit ' + join(people.map(p => label('people', p)), 'und') + '.']);
    }
    if (sel.room) out.push(sel.room === 'own' ? ['I have my own room.', 'Ich habe mein eigenes Zimmer.'] : ['I share my room.', 'Ich teile mein Zimmer.']);
    if (sel.pet) {
      out.push(sel.pet === 'none' ? ['I don’t have a pet.', 'Ich habe kein Haustier.']
        : ['I have a ' + sel.pet + '.', 'Ich habe ' + { cat: 'eine Katze', dog: 'einen Hund', fish: 'einen Fisch', rabbit: 'einen Hasen' }[sel.pet] + '.']);
    }
    if (sel.favourite) out.push(['My favourite room is the ' + sel.favourite + '.', 'Mein Lieblingsraum: ' + label('favourite', sel.favourite) + '.']);
    return out;
  }

  // =====================================================================
  // Fortschritt
  // =====================================================================

  function status(state) {
    const saved = (state && state.practice) || {};
    return TOPICS.map(t => {
      const p = saved[t.id];
      const rounds = (p && p.rounds) || 0;
      const best = !rounds ? 0 : t.id === 'me' ? 100 : p.best || 0;
      return { id: t.id, title: t.title, can: t.can, icon: t.icon, best, level: !rounds ? 'new' : best >= GOOD ? 'good' : 'started' };
    });
  }

  /** Erst Neues in der Reihenfolge der Themen, dann das schwächste. */
  function suggest(state, skip) {
    const list = status(state).filter(s => s.id !== skip);
    const fresh = list.find(s => s.level === 'new');
    return (fresh || list.slice().sort((a, b) => a.best - b.best)[0]).id;
  }

  /** Schreibt das Ergebnis einer Runde. Vokabeln bleiben unberührt. */
  function record(state, topicId, right, total, now) {
    if (!state.practice || typeof state.practice !== 'object') state.practice = {};
    const old = state.practice[topicId] || {};
    const entry = { rounds: (Number(old.rounds) || 0) + 1 };
    if (topicId !== 'me') {
      const percent = total ? Math.round(100 * right / total) : 0;
      Object.assign(entry, { right, total, best: Math.max(Number(old.best) || 0, percent), last: C.dayKey(now == null ? Date.now() : now) });
    }
    state.practice[topicId] = entry;
    return entry;
  }

  // =====================================================================
  // Oberfläche
  // =====================================================================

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
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }
  function add(parent, ...children) {
    children.forEach(c => { if (c) parent.appendChild(c); });
    return parent;
  }
  /** Nur für eigene Zeichnungen aus VocabScene und VocabGame. */
  function svgBox(cls, svg) {
    const d = el('div', cls);
    d.innerHTML = svg;
    return d;
  }

  const voice = () => !!(run && (typeof run.env.canSpeak === 'function' ? run.env.canSpeak() : run.env.canSpeak));
  const say = text => { if (voice() && text && run.env.speak) run.env.speak(text); };

  function speaker(text, big) {
    if (!voice() || !text) return null;
    const b = button('vp-speaker' + (big ? ' big' : ''), '🔊', () => say(text));
    b.setAttribute('aria-label', 'Vorlesen');
    return b;
  }

  function cleanup() {
    run.timers.forEach(clearTimeout);
    run.timers = [];
    if (run.panel) {
      if (typeof run.panel === 'function') run.panel();
      else if (run.panel.stop) run.panel.stop();
      run.panel = null;
    }
    if (run.env.hush) run.env.hush();
  }

  function stop() {
    if (!run) return;
    cleanup();
    if (win && win.visualViewport) win.visualViewport.removeEventListener('resize', run.onResize);
    run.env.host.innerHTML = '';
    run = null;
  }

  function later(fn, ms) {
    const mine = run;
    mine.timers.push(setTimeout(() => { if (run === mine) fn(); }, ms));
  }

  function start(env) {
    stop();
    run = { env, id: env.topic || 'check', timers: [], panel: null, stars: 0 };
    run.onResize = () => {
      const a = document.activeElement;
      if (a && a.classList && a.classList.contains('vp-input')) a.scrollIntoView({ block: 'center' });
    };
    if (win && win.visualViewport) win.visualViewport.addEventListener('resize', run.onResize);
    if (run.id === 'check') beginRound();
    else showRule();
    return stop;
  }

  function screen() {
    cleanup();
    const host = run.env.host;
    host.innerHTML = '';
    const page = el('div', 'vp');
    host.appendChild(page);
    if (win) win.scrollTo(0, 0);
    return page;
  }

  function topBar(page, progress, label) {
    const top = el('div', 'vp-top');
    const close = button('vp-close', '✕', () => { const env = run.env; stop(); env.onExit(); });
    close.setAttribute('aria-label', 'Übung beenden');
    const bar = el('div', 'vp-bar');
    const inner = el('div');
    inner.style.width = Math.round(100 * progress) + '%';
    bar.appendChild(inner);
    add(top, close, bar, label ? el('span', 'vp-count', label) : null);
    page.appendChild(top);
  }

  function coach(page, text) {
    const box = el('div', 'vp-coach');
    const face = el('div', 'vp-face');
    const bubble = el('p', 'vp-bubble', text);
    const game = run.env.state.game;
    const G = win && win.VocabGame;
    const mood = m => { if (G && game) face.innerHTML = G.renderMascot(game, { mood: m, size: 64 }); };
    mood('idle');
    add(box, face, bubble);
    page.appendChild(box);
    return {
      mood,
      say(t) { bubble.textContent = t; },
      line(kind) { return G && game ? G.line(kind, game.name) : ''; }
    };
  }

  function showRule() {
    const t = topicById(run.id);
    const page = screen();
    topBar(page, 0);
    coach(page, 'Erst schauen, dann üben!');
    const card = el('div', 'vp-card vp-rule');
    add(card, el('div', 'vp-icon', t.icon), el('h2', null, t.title), el('p', 'vp-ruletext', t.rule.text));
    const pic = rulePicture(t.id);
    if (pic) card.appendChild(svgBox('vp-pic', pic));
    t.rule.examples.forEach(([en, de]) => {
      const row = el('div', 'vp-example');
      const words = el('div');
      add(words, el('p', 'vp-en', en), el('p', 'vp-de', de));
      add(row, words, speaker(en));
      card.appendChild(row);
    });
    page.appendChild(card);
    page.appendChild(button('vp-btn primary', 'Los geht’s', t.id === 'me' ? showMe : beginRound));
  }

  function rulePicture(id) {
    const S = scene();
    if (!S) return '';
    if (id === 'where') return S.place('cat', 'under', 'bed', {});
    if (id === 'house') return S.house({});
    if (id === 'family') return S.family((Array.isArray(S.TREES) ? S.TREES : Object.values(S.TREES))[0], {});
    return '';
  }

  function beginRound() {
    const opts = { canSpeak: voice() };
    const list = run.id === 'check' ? check(opts) : tasks(run.id, opts);
    run.queue = list.map(task => ({ task, retry: false }));
    run.total = list.reduce((n, t) => n + units(t), 0);
    run.right = 0;
    run.stars = 0;
    run.i = 0;
    run.missed = new Set();
    showTask();
  }

  /** Ein Gespräch zählt je Zeile, alles andere einmal. */
  const units = task => (task.type === 'dialog' ? task.turns.length : 1);

  function award() {
    const got = run.env.award && run.env.award();
    if (typeof got === 'number') run.stars += got;
  }

  function showTask() {
    if (run.i >= run.queue.length) return showResult();
    const entry = run.queue[run.i];
    const task = entry.task;
    const page = screen();
    topBar(page, run.i / run.queue.length, (run.i + 1) + ' / ' + run.queue.length);
    const c = coach(page, entry.retry ? 'Nochmal diese. Du schaffst das!' : task.ask);
    if (entry.retry) page.appendChild(el('p', 'vp-ask', task.ask));
    const body = el('div', 'vp-body');
    const foot = el('div', 'vp-feedback');
    foot.setAttribute('role', 'status');
    add(page, body, foot);
    const ui = { entry, task, page, body, foot, coach: c, done: false, assisted: false };
    if (task.type !== 'dialog') stimulus(ui);
    RENDER[task.type](ui);
    if (task.say && voice()) later(() => say(task.say), 250);
  }

  /** Bild, Satz und Hörknopf oberhalb der Antworten. */
  function stimulus(ui) {
    const t = ui.task;
    const card = el('div', 'vp-card');
    if (t.compare) {
      const row = el('div', 'vp-compare');
      [['A', t.svg], ['B', t.svg2]].forEach(([letter, svg]) => {
        const fig = el('div', 'vp-fig');
        add(fig, el('b', null, letter), svgBox('vp-pic', svg));
        row.appendChild(fig);
      });
      card.appendChild(row);
    } else if (t.group) {
      const row = el('div', 'vp-group');
      const one = el('div', 'vp-one');
      one.appendChild(svgBox('vp-mini', t.svg));
      const two = el('div', 'vp-two');
      add(two, svgBox('vp-mini', t.svg2), svgBox('vp-mini', t.svg3));
      add(row, one, two);
      card.appendChild(row);
    } else if (t.svg && t.type !== 'tap') {
      card.appendChild(svgBox('vp-pic' + (t.small ? ' small' : /there|where|house|family/.test(t.topic) ? '' : ' thing'), t.svg));
    }
    if (t.faces) card.appendChild(svgBox('vp-who', t.faces));
    if (t.say) {
      const row = el('div', 'vp-hear');
      add(row, speaker(t.say, true), voice() && t.type === 'choice' && t.pictures ? el('p', 'vp-de', 'Nochmal hören') : null);
      if (row.childNodes.length) card.appendChild(row);
    }
    if (t.text) card.appendChild(el('p', 'vp-text' + (t.text.length > 45 ? ' long' : ''), t.text));
    if (card.childNodes.length) ui.body.appendChild(card);
    // Deutsche Hilfe nur auf Wunsch, damit erst selbst gedacht wird.
    if (t.hint && t.type !== 'match') {
      const help = button('vp-help', '💡 Tipp', () => { help.replaceWith(el('p', 'vp-hint', t.hint)); });
      ui.body.appendChild(help);
    }
  }

  /** Wertet die Aufgabe aus und zeigt die Rückmeldung. */
  function resolve(ui, correct) {
    if (ui.done) return;
    ui.done = true;
    const { entry, task } = ui;
    if (!entry.retry) {
      if (task.type === 'dialog') {
        run.right += task.turns.length - ui.missedTurns.length;
      } else if (correct && !ui.assisted) {
        run.right++;
        award();
      }
      if (!correct) {
        run.missed.add(task.topic);
        run.queue.splice(Math.min(run.queue.length, run.i + 4), 0, { task: retryOf(task, ui), retry: true });
      } else if (ui.assisted) {
        run.missed.add(task.topic);
      }
    }
    ui.body.querySelectorAll('button:not(.vp-speaker), input').forEach(x => { x.disabled = true; });
    ui.coach.mood(correct ? 'happy' : 'sad');
    ui.coach.say(ui.coach.line(correct ? 'right' : 'wrong') || (correct ? 'Super!' : 'Das üben wir noch.'));

    const foot = ui.foot;
    foot.className = 'vp-feedback show ' + (correct ? 'good' : 'bad');
    foot.appendChild(el('p', 'vp-verdict', correct ? '✓ Richtig!' : 'So ist es richtig:'));
    const solution = task.full || (task.type === 'match' ? '' : task.answer || '');
    if (task.type === 'match') {
      task.pairs.forEach(([l, r]) => foot.appendChild(el('p', 'vp-solution small', l + ' – ' + r)));
    } else if (solution) {
      const row = el('div', 'vp-solrow');
      add(row, el('p', 'vp-solution', solution), speaker(solution));
      foot.appendChild(row);
    }
    if (!correct || ui.assisted) foot.appendChild(el('p', 'vp-why', task.why));
    const next = () => { run.i++; showTask(); };
    const go = button('vp-btn ' + (correct ? 'good' : 'primary') + ' vp-next', 'Weiter', next);
    foot.appendChild(go);
    say(solution);
    if (correct && !ui.assisted && task.type !== 'match' && task.type !== 'dialog') {
      later(next, voice() && solution.length > 12 ? 2800 : 1500);
    }
    go.focus({ preventScroll: true });
    foot.scrollIntoView({ block: 'nearest' });
  }

  /** Wiederholung am Ende: beim Gespräch nur die verpassten Zeilen. */
  function retryOf(task, ui) {
    if (task.type !== 'dialog' || !ui.missedTurns || !ui.missedTurns.length) return task;
    return Object.assign({}, task, { turns: ui.missedTurns });
  }

  function optionButtons(list, correctIndex, onPick, svgs, pictures) {
    const box = el('div', 'vp-options' + (pictures ? ' pictures' : ''));
    list.forEach((text, i) => {
      const b = button('vp-option', svgs ? null : text, () => onPick(i, b, box));
      if (svgs) {
        b.appendChild(svgBox(pictures ? 'vp-pair' : 'vp-optface', svgs[i]));
        if (pictures) b.setAttribute('aria-label', text);
        else b.appendChild(el('span', null, text));
      }
      box.appendChild(b);
    });
    return box;
  }

  function typeField(ui, onSubmit) {
    const input = el('input', 'vp-input');
    input.type = 'text';
    input.autocomplete = 'off';
    input.autocapitalize = 'off';
    input.spellcheck = false;
    input.setAttribute('autocorrect', 'off');
    input.setAttribute('aria-label', 'Deine Antwort');
    input.placeholder = 'Schreib hier';
    const note = el('p', 'vp-note');
    note.setAttribute('role', 'status');
    const check = button('vp-btn primary', 'Prüfen', () => onSubmit(input, note));
    input.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      onSubmit(input, note);
    });
    input.addEventListener('focus', () => {
      ui.page.classList.add('typing');       // Platz schaffen, damit die Tastatur nichts verdeckt
      later(() => input.scrollIntoView({ block: 'center' }), 300);
    });
    add(ui.body, input, note, check);
    return input;
  }

  /** Kacheln antippen; gibt nichts zurück, ruft onCheck(Satz, Zeile). */
  function tileBoard(box, tiles, end, onCheck) {
    const picked = [];
    const line = el('div', 'vp-line');
    const pool = el('div', 'vp-tiles');
    const buttons = tiles.map((word, n) => {
      const b = button('vp-tile', word, () => { picked.push(n); draw(); });
      pool.appendChild(b);
      return b;
    });
    const check = button('vp-btn primary', 'Prüfen', () => onCheck(picked.map(n => tiles[n]).join(' ') + (end || ''), line));
    function draw() {
      line.innerHTML = '';
      picked.forEach((n, i) => line.appendChild(button('vp-tile', tiles[n], () => { picked.splice(i, 1); draw(); })));
      if (end && picked.length) line.appendChild(el('span', 'vp-end', end));
      buttons.forEach((b, n) => { b.disabled = picked.indexOf(n) >= 0; });
      check.disabled = picked.length !== tiles.length;
    }
    add(box, line, pool, check);
    draw();
  }

  const RENDER = {
    choice(ui) {
      const t = ui.task;
      ui.body.appendChild(optionButtons(t.options, t.correctIndex, (i, b, box) => {
        if (ui.done) return;
        box.children[t.correctIndex].classList.add('right');
        if (i !== t.correctIndex) b.classList.add('wrong');
        resolve(ui, i === t.correctIndex);
      }, t.optionSvgs, t.pictures));
    },

    type(ui) {
      const t = ui.task;
      typeField(ui, (input, note) => {
        if (ui.done || !input.value.trim()) return;
        if (accepts(t, input.value)) return resolve(ui, true);
        if (!ui.assisted && isClose(t, input.value)) {
          ui.assisted = true;
          ui.coach.mood('think');
          ui.coach.say(ui.coach.line('close') || 'Ganz knapp!');
          note.textContent = 'Fast! Versuch es noch einmal.';
          input.focus();
          return;
        }
        note.textContent = 'Deine Antwort: ' + input.value.trim();
        resolve(ui, false);
      });
    },

    build(ui) {
      const t = ui.task;
      tileBoard(ui.body, t.tiles, t.end, (sentence, line) => {
        const ok = accepts(t, sentence);
        line.classList.add(ok ? 'right' : 'wrong');
        resolve(ui, ok);
      });
    },

    match(ui) {
      const t = ui.task;
      const grid = el('div', 'vp-match');
      const left = el('div'), right = el('div');
      let chosen = null, solved = 0, mistakes = 0;
      const lefts = t.pairs.map((p, i) => {
        const b = button('vp-option left', p[0], () => {
          lefts.forEach(x => x.classList.remove('chosen'));
          b.classList.add('chosen');
          chosen = i;
        });
        left.appendChild(b);
        return b;
      });
      C.shuffle(t.pairs.map((_, i) => i)).forEach(i => {
        const b = button('vp-option right-side', t.pairs[i][1], () => {
          if (ui.done) return;
          if (chosen === null) { ui.coach.say('Tippe zuerst links auf eine Frage.'); return; }
          if (chosen === i) {
            [lefts[i], b].forEach(x => { x.classList.remove('chosen'); x.classList.add('right'); x.disabled = true; });
            chosen = null;
            if (++solved === t.pairs.length) resolve(ui, mistakes === 0);
          } else {
            mistakes++;
            b.classList.add('wrong');
            ui.coach.mood('think');
            ui.coach.say('Das passt nicht. Probier ein anderes.');
            later(() => b.classList.remove('wrong'), 900);
          }
        });
        right.appendChild(b);
      });
      add(grid, left, right);
      ui.body.appendChild(grid);
    },

    tap(ui) {
      const t = ui.task;
      const pic = svgBox('vp-pic tap', t.svg);
      const spots = Array.from(pic.querySelectorAll('[' + t.target.attr + ']'));
      const find = v => spots.filter(s => s.getAttribute(t.target.attr) === String(v));
      spots.forEach(spot => {
        spot.setAttribute('tabindex', '0');
        spot.setAttribute('role', 'button');
        const pickSpot = () => {
          if (ui.done) return;
          const value = spot.getAttribute(t.target.attr);
          const ok = value === String(t.target.value);
          find(t.target.value).forEach(s => s.classList.add('vp-hit'));
          if (!ok) spot.classList.add('vp-miss');
          resolve(ui, ok);
        };
        spot.addEventListener('click', pickSpot);
        spot.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickSpot(); } });
      });
      ui.body.appendChild(pic);
    },

    dialog(ui) {
      const t = ui.task;
      const chat = el('div', 'vp-chat');
      const area = el('div', 'vp-reply');
      add(ui.body, el('p', 'vp-title', '💬 ' + t.title), chat, area);
      let n = 0, allRight = true;
      ui.missedTurns = [];
      const bubble = (who, text, de) => {
        const row = el('div', 'vp-msg ' + who);
        const words = el('div');
        add(words, el('p', 'vp-en', text), de ? el('p', 'vp-de', de) : null);
        add(row, words, speaker(text));
        chat.appendChild(row);
        return row;
      };
      const show = () => {
        area.innerHTML = '';
        if (n >= t.turns.length) return resolve(ui, allRight);
        const turn = t.turns[n];
        const other = bubble('them', turn.line);
        const help = button('vp-help', '💡 Auf Deutsch', () => { help.remove(); other.firstChild.appendChild(el('p', 'vp-de', turn.de)); });
        say(turn.line);
        const answered = ok => {
          area.querySelectorAll('button').forEach(b => { b.disabled = true; });
          if (ok && !ui.entry.retry) award();
          if (!ok) { allRight = false; ui.missedTurns.push(turn); }
          const mine = bubble('me' + (ok ? '' : ' fixed'), turn.answer);
          area.innerHTML = '';
          ui.coach.mood(ok ? 'happy' : 'sad');
          ui.coach.say(ok ? ui.coach.line('right') || 'Super!' : turn.why);
          n++;
          if (ok) {
            later(show, voice() ? 1700 : 900);
            say(turn.answer);
          } else {
            const go = button('vp-btn primary', 'Weiter', show);
            add(area, el('p', 'vp-why', 'So passt es. ' + turn.why), go);
            say(turn.answer);
          }
          mine.scrollIntoView({ block: 'nearest' });
        };
        if (turn.tiles) {
          area.appendChild(el('p', 'vp-ask', 'Bau deine Antwort.'));
          tileBoard(area, turn.tiles, turn.end, sentence => answered(accepts(turn, sentence)));
        } else {
          area.appendChild(optionButtons(turn.options, turn.correctIndex, i => answered(i === turn.correctIndex)));
        }
        area.appendChild(help);
        area.scrollIntoView({ block: 'nearest' });
      };
      show();
    }
  };

  // ---------- Mein Zuhause ----------

  function showMe() {
    const sel = { people: [] };
    const page = screen();
    topBar(page, 0.33);
    coach(page, 'Such dir aus, was zu dir passt.');
    const done = button('vp-btn primary', 'Meine Sätze zeigen', () => showSentences(meSentences(sel), 0));
    ME_BLOCKS.forEach(block => {
      const box = el('div', 'vp-card vp-block');
      box.appendChild(el('h3', null, block.label));
      const row = el('div', 'vp-chips');
      block.options.forEach(([value, label]) => {
        const b = button('vp-chip', label, () => {
          if (block.multi) {
            const at = sel[block.id].indexOf(value);
            if (at < 0) sel[block.id].push(value); else sel[block.id].splice(at, 1);
          } else {
            sel[block.id] = value;
          }
          Array.from(row.children).forEach((x, i) => {
            const v = block.options[i][0];
            const on = block.multi ? sel[block.id].indexOf(v) >= 0 : sel[block.id] === v;
            x.classList.toggle('on', on);
            x.setAttribute('aria-pressed', String(on));
          });
          update();
        });
        b.setAttribute('aria-pressed', 'false');
        row.appendChild(b);
      });
      box.appendChild(row);
      page.appendChild(box);
    });
    const hint = el('p', 'vp-note', 'Tippe bei jeder Frage etwas an.');
    add(page, hint, done);
    function update() {
      done.disabled = !ME_BLOCKS.every(b => (b.multi ? sel[b.id].length : sel[b.id]));
      hint.classList.toggle('vp-hidden', !done.disabled);
    }
    update();
  }

  function showSentences(sentences, at) {
    const page = screen();
    topBar(page, 0.66);
    coach(page, 'Das ist dein Text. Hör jeden Satz und sprich ihn nach.');
    const card = el('div', 'vp-card');
    sentences.forEach(([en, de]) => {
      const row = el('div', 'vp-example');
      const words = el('div');
      add(words, el('p', 'vp-en', en), el('p', 'vp-de', de));
      const mic = button('vp-speaker', '🎤', () => showRecord(sentences, sentences.findIndex(s => s[0] === en)));
      mic.setAttribute('aria-label', 'Diesen Satz selbst sprechen');
      add(row, words, speaker(en), mic);
      card.appendChild(row);
    });
    page.appendChild(card);
    const all = sentences.map(s => s[0]).join(' ');
    if (voice()) page.appendChild(button('vp-btn', '🔊 Alles vorlesen', () => say(all)));
    page.appendChild(button('vp-btn', '🎤 Satz für Satz sprechen', () => showRecord(sentences, at)));
    add(page, button('vp-btn primary', 'Fertig', finishMe));
  }

  function showRecord(sentences, at) {
    const page = screen();
    topBar(page, at / sentences.length, (at + 1) + ' / ' + sentences.length);
    const [en, de] = sentences[at];
    const host = el('div', 'vp-panel');
    page.appendChild(host);
    const next = () => (at + 1 < sentences.length ? showRecord(sentences, at + 1) : showSentences(sentences, 0));
    const panel = run.env.speakPanel || defaultPanel();
    if (panel) {
      run.panel = panel(host, { text: en, de, onRated: () => later(next, 900) });
    } else {
      add(host, el('p', 'vp-text long', en), el('p', 'vp-de', de), speaker(en, true), el('p', 'vp-hint', 'Sprich den Satz laut.'));
    }
    add(page, button('vp-btn', at + 1 < sentences.length ? 'Nächster Satz' : 'Zurück zu meinem Text', next));
  }

  /** Ohne eigenes env.speakPanel: das Sprechfeld aus speak.js. */
  function defaultPanel() {
    const V = win && win.VocabSpeak;
    if (!V || !V.panel) return null;
    return (host, o) => V.panel(host, Object.assign({}, o, {
      tip: V.soundTip(o.text, ''), canSpeak: voice(), speak: run.env.speak, hush: run.env.hush, recorder: V.createRecorder()
    }));
  }

  function finishMe() {
    record(run.env.state, 'me');
    run.env.save();
    const page = resultPage('me');
    page.appendChild(el('p', 'vp-cando', '✓ Ich kann ' + topicById('me').can + '.'));
    endButtons(page, 'me', showMe);
  }

  // ---------- Ergebnis ----------

  function resultPage() {
    const page = screen();
    const c = coach(page, '');
    c.mood('happy');
    c.say(c.line('done') || 'Geschafft!');
    page.appendChild(el('h1', 'vp-h1', 'Geschafft!'));
    return page;
  }

  function open(id) {
    const env = run.env;
    if (env.openTopic) env.openTopic(id);
    else start(Object.assign({}, env, { topic: id }));
  }

  function endButtons(page, id, again) {
    page.appendChild(button('vp-btn', '🔁 Nochmal', again));
    page.appendChild(button('vp-btn primary', 'Nächste Übung', () => open(suggest(run.env.state, id))));
    page.appendChild(button('vp-btn', 'Fertig', () => { const env = run.env; stop(); env.onExit(); }));
  }

  function showResult() {
    const id = run.id;
    const { right, total, missed, stars } = run;
    const percent = total ? Math.round(100 * right / total) : 0;
    record(run.env.state, id, right, total);
    run.env.save();
    const page = resultPage();
    const rating = percent >= 90 ? 3 : percent >= 70 ? 2 : percent >= 40 ? 1 : 0;
    const score = el('div', 'vp-card vp-score');
    const row = el('p', 'vp-stars', '★'.repeat(rating));
    row.appendChild(el('span', 'off', '★'.repeat(3 - rating)));
    row.setAttribute('aria-label', rating + ' von 3 Sternen');
    add(score, row, el('p', 'vp-percent', percent + ' %'),
      el('p', 'vp-de', right + ' von ' + total + ' beim ersten Mal richtig'), stars ? el('p', 'vp-de', '+' + stars + ' ⭐ für ' + ((run.env.state.game && run.env.state.game.name) || 'dich')) : null);
    page.appendChild(score);

    if (id === 'check') {
      const list = el('ul', 'vp-list');
      TOPICS.filter(t => t.id !== 'me').forEach(t => {
        const li = el('li');
        li.appendChild(el('span', null, t.icon + ' Ich kann ' + t.can + '.'));
        if (missed.has(t.id)) {
          const b = button('vp-again', 'nochmal üben', () => open(t.id));
          li.appendChild(b);
        } else {
          li.appendChild(el('b', 'vp-ok', '✓'));
        }
        list.appendChild(li);
      });
      page.appendChild(list);
      page.appendChild(button('vp-btn', '🔁 Nochmal', beginRound));
      page.appendChild(button('vp-btn primary', 'Fertig', () => { const env = run.env; stop(); env.onExit(); }));
      return;
    }
    const t = topicById(id);
    page.appendChild(el('p', 'vp-cando', percent >= GOOD ? '✓ Ich kann ' + t.can + '.' : 'Bald kannst du ' + t.can + '. Übe nochmal!'));
    endButtons(page, id, beginRound);
  }

  return {
    TOPICS, tasks, check, accepts, isClose, normalizeAnswer, status, suggest, record, start, stop,
    ME_BLOCKS, meSentences,
    DATA: { BE_GAPS, BE_QUESTIONS, BE_SHORTS, NOT_ITEMS, WH_ITEMS, ORDER_ITEMS, HAVE_ITEMS, VERB_GAPS, VERB_QUESTIONS, VERB_SHORTS, PLURAL_ITEMS, POSS_ITEMS, DIALOGS }
  };
});
