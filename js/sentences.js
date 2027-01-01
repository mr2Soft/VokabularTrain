/*
 * Klausuren 5 bis 8 (Schuljahr 5): Lücken füllen und Sätze bilden. Alles getippt, offline.
 * Einfache Sätze aus Unit 2 und Unit 3. Lücke: "text" mit ___ und "answer" (das fehlende Wort).
 * Satzbau: "words" (Wörter in beliebiger Reihenfolge) und "answer" (der ganze Satz). Hinweis immer auf Deutsch.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VocabSentences = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const LUECKE_FAMILIE = [
    { text: 'My ___ is older than me.', answer: 'sister', hint: 'Schwester' },
    { text: 'My ___ is a good cook.', answer: 'mum', hint: 'Mama' },
    { text: 'My ___ lives in a big house.', answer: 'dad', hint: 'Papa' },
    { text: 'We live in a small ___.', answer: 'flat', hint: 'Wohnung' },
    { text: 'I sleep in my ___.', answer: 'bedroom', hint: 'Schlafzimmer' },
    { text: 'Our cat is under the ___.', answer: 'table', hint: 'Tisch' },
    { text: 'We eat dinner in the ___.', answer: 'kitchen', hint: 'Küche' },
    { text: 'My grandma has a big ___.', answer: 'garden', hint: 'Garten' },
    { text: 'Please close the ___.', answer: 'door', hint: 'Tür' },
    { text: 'The ___ is soft. I sleep on it.', answer: 'bed', hint: 'Bett' },
    { text: 'I have a twin ___.', answer: 'brother', hint: 'Bruder' },
    { text: 'There is a ___ under the sofa.', answer: 'cat', hint: 'Katze' }
  ];

  const LUECKE_STATION = [
    { text: 'I ___ a bike.', answer: 'have', hint: 'habe' },
    { text: 'She ___ happy.', answer: 'is', hint: 'ist' },
    { text: 'We ___ at home.', answer: 'are', hint: 'sind' },
    { text: 'He ___ his homework.', answer: 'does', hint: 'macht / tut' },
    { text: 'They ___ my friends.', answer: 'are', hint: 'sind' },
    { text: 'The book is ___ the table.', answer: 'on', hint: 'auf' },
    { text: 'The box is ___ the bed.', answer: 'under', hint: 'unter' },
    { text: 'My ___ is in my room.', answer: 'bike', hint: 'Fahrrad' },
    { text: 'I ___ my room with my brother.', answer: 'share', hint: 'teile' },
    { text: 'Sit down on the ___.', answer: 'chair', hint: 'Stuhl' },
    { text: 'Do you ___ a sister?', answer: 'have', hint: 'hast' },
    { text: 'My dog is ___.', answer: 'crazy', hint: 'verrückt' }
  ];

  const SATZ_FAMILIE = [
    { words: ['My', 'mum', 'is', 'nice'], answer: 'My mum is nice.', hint: 'Meine Mama ist nett.' },
    { words: ['I', 'have', 'a', 'brother'], answer: 'I have a brother.', hint: 'Ich habe einen Bruder.' },
    { words: ['She', 'lives', 'in', 'a', 'flat'], answer: 'She lives in a flat.', hint: 'Sie wohnt in einer Wohnung.' },
    { words: ['Our', 'cat', 'is', 'small'], answer: 'Our cat is small.', hint: 'Unsere Katze ist klein.' },
    { words: ['My', 'dad', 'is', 'at', 'home'], answer: 'My dad is at home.', hint: 'Mein Papa ist zu Hause.' },
    { words: ['This', 'is', 'my', 'bedroom'], answer: 'This is my bedroom.', hint: 'Das ist mein Schlafzimmer.' },
    { words: ['We', 'have', 'a', 'big', 'garden'], answer: 'We have a big garden.', hint: 'Wir haben einen großen Garten.' },
    { words: ['My', 'grandpa', 'is', 'funny'], answer: 'My grandpa is funny.', hint: 'Mein Opa ist lustig.' },
    { words: ['I', 'live', 'with', 'my', 'family'], answer: 'I live with my family.', hint: 'Ich wohne mit meiner Familie.' },
    { words: ['The', 'kitchen', 'is', 'big'], answer: 'The kitchen is big.', hint: 'Die Küche ist groß.' },
    { words: ['Is', 'your', 'sister', 'at', 'home'], answer: 'Is your sister at home?', hint: 'Ist deine Schwester zu Hause?' },
    { words: ['My', 'bike', 'is', 'under', 'the', 'bed'], answer: 'My bike is under the bed.', hint: 'Mein Fahrrad ist unter dem Bett.' }
  ];

  const SATZ_STATION = [
    { words: ['I', 'am', 'happy'], answer: 'I am happy.', hint: 'Ich bin glücklich.' },
    { words: ['You', 'are', 'my', 'friend'], answer: 'You are my friend.', hint: 'Du bist mein Freund.' },
    { words: ['He', 'does', 'his', 'homework'], answer: 'He does his homework.', hint: 'Er macht seine Hausaufgaben.' },
    { words: ['They', 'are', 'in', 'the', 'garden'], answer: 'They are in the garden.', hint: 'Sie sind im Garten.' },
    { words: ['She', 'has', 'a', 'new', 'bike'], answer: 'She has a new bike.', hint: 'Sie hat ein neues Fahrrad.' },
    { words: ['Stop', 'it!'], answer: 'Stop it!', hint: 'Hör auf!' },
    { words: ['I', 'share', 'a', 'room'], answer: 'I share a room.', hint: 'Ich teile ein Zimmer.' },
    { words: ['The', 'box', 'is', 'on', 'the', 'table'], answer: 'The box is on the table.', hint: 'Die Kiste ist auf dem Tisch.' },
    { words: ['Can', 'you', 'help', 'me?'], answer: 'Can you help me?', hint: 'Kannst du mir helfen?' },
    { words: ['It', 'is', 'cold', 'today'], answer: 'It is cold today.', hint: 'Es ist heute kalt.' },
    { words: ['I', "can't", 'go', 'shopping'], answer: "I can't go shopping.", hint: 'Ich kann nicht einkaufen gehen.' },
    { words: ['Where', 'is', 'my', 'bag?'], answer: 'Where is my bag?', hint: 'Wo ist meine Tasche?' }
  ];

  return {
    exams: [
      { n: 5, kind: 'gap', title: 'Klausur 5 · Lücken füllen: Familie und Zuhause', items: LUECKE_FAMILIE },
      { n: 6, kind: 'gap', title: 'Klausur 6 · Lücken füllen: Station und Pronomen', items: LUECKE_STATION },
      { n: 7, kind: 'build', title: 'Klausur 7 · Sätze bilden: Familie und Zuhause', items: SATZ_FAMILIE },
      { n: 8, kind: 'build', title: 'Klausur 8 · Sätze bilden: Station und Pronomen', items: SATZ_STATION }
    ]
  };
});
