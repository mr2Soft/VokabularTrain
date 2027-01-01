/*
 * Vorgegebene Vokabellisten, die einmalig in die App übernommen werden (offline, kein Netz nötig).
 * Format wie beim Import: Steuerzeilen "Schuljahr 5" und "Unit ...", dann "Deutsch;Englisch[;Info]".
 * Bereits vorhandene Vokabeln werden nicht doppelt angelegt; bei ihnen wird nur fehlende Lektion ergänzt.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VocabBundles = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SJ5 = `Schuljahr 5
Unit 2: Vocabulary
der Fußball;football
die Gebärdensprache;sign language
das T-Shirt;T-shirt
das Spiel;game
alle, ganz, alles, all;all
das Problem;problem
lass(t) uns;let's (let us)
nicht;not
da, dort;there
fragen;to ask
jemand;someone
schnell;quick
das Fahrrad;bike
anhalten, stoppen, stehen bleiben, aufhören, abstellen;to stop
unser/unsere;our
hat;has
Es tut mir leid., Entschuldigung.;I'm sorry.
wer;who
Ich sehe was, was du nicht siehst ...;I spy with my little eye ...
Unit 2: Family and home
die Familie;family
das Zuhause, das Heim;home
wohnen, leben;to live
das Haus;house
die Mama;mum
die Schwester;sister
der Bruder;brother
die Katze;cat
sein/seine;his
es gibt, da sind;there are
das Schlafzimmer, das Kinderzimmer;bedroom
eigene/eigener/eigenes;own
das Zimmer, der Raum, der Platz;room
der Papa;dad
die Wohnung;flat
teilen;to share
Unit 2: Station 1
der Opa;grandpa;d wird nicht gesprochen
der Geburtstag;birthday
lustig, witzig, komisch, merkwürdig, seltsam;funny
der Hut;hat
frech;cheeky
sehr, wirklich;very
fünfzehn;fifteen
ist nicht;isn't (is not)
groß;big
der Fan;fan
von;of
die Party, die Feier;party
die Oma;grandma;d wird nicht gesprochen
der Hund;dog
verrückt;crazy
ihm, ihn;him
der Vater;father
die Mutter;mother
ein anderer/eine andere, noch ein;another
die Hand;hand
einander, gegenseitig;one another
der Zwilling, Zwillinge;twin
Unit 2: Family and home
der Cousin/die Cousine;cousin
oder;or
ihr (Pl.), ihre (Pl.);their
die Eltern;parents
die Tante;aunt
der Onkel;uncle
die Großeltern;grandparents
Stief-;step-
Ur-;great-
die Stiefmutter;stepmum
der Stiefvater;stepdad
die Stiefschwester;stepsister
der Stiefbruder;stepbrother
die Stiefmutter;stepmother
die Urgroßeltern;great-grandparents
der Partner/die Partnerin;partner
der Sohn;son
das Einzelkind;only child
bist/sind/seid nicht;aren't (are not)
Unit 2: Viewing
klein;small
die Küche;kitchen
der Garten;garden
das Wohnzimmer;living room
der Dachboden;attic
das Badezimmer, das Bad;bathroom
das Esszimmer;dining room
der Flur, der Korridor, die Diele;hall
die Anzahl, die Nummer, die Zahl;number
die Leute, die Menschen;people
der Tisch;table
das Tier;animal
der Ort, der Platz, die Stelle;place
Unit 2: Station 2
der Nachmittag;afternoon
zu Hause;at home
nicht können;can't (cannot)
müssen;must
unter;under
das Sofa;sofa
der Schrank;cupboard
bleiben, übernachten;to stay
die Tür;door
das Regal, die Regale, das Regalbrett, die Regalbretter;shelf, shelves
das Bett;bed
die Box, die Kiste, die Schachtel;box
der Snack, der Imbiss;snack
es gibt, da ist, dort ist;there's (there is)
die Packung, das Päckchen;packet
die Sache, das Ding;thing
der Trick, das Kunststück, der Streich;trick
das Bild;picture
ihr/ihre, sie;her
vor, davor;in front of
neben;next to
hinter;behind
die Lampe;lamp
der Mülleimer;bin
der Stuhl;chair
das Fenster;window
das Kopfkissen;pillow
der Spiegel;mirror
der Vorhang;curtain
der Teppich;carpet
die Schublade;drawer
Unit 3: Listening
über;about
das Foto;photo
jede/jeder/jedes;every
Unit 3: Reading
wollen, mögen;to want (to)
einkaufen gehen;to go shopping
fantastisch, großartig;fantastic
schlau, klug, intelligent, gepflegt, schick;smart
machen, tun;to do
das Licht;light
Hör(t) auf!;Stop it!
der Kühlschrank;fridge
der Staubsauger;vacuum cleaner
sauber machen, putzen;to clean
kalt;cold
frieren;to be cold
wissen, kennen;to know;k wird nicht gesprochen
Was ist los?, Was stimmt nicht?;What's wrong?
so, also, daher;so
glücklich;happy
das Wasser;water`;

  // Pronomen und Verben (Grundformen von sein und tun, Possessivpronomen). Für das Training.
  const PRONOMEN = `Schuljahr 5
Unit Pronomen und Verben
ich;I
du;you
er;he
sie;she
es;it
wir;we
ihr;you (all)
sie;they
ich bin;I am
du bist;you are
er ist;he is
sie ist;she is
es ist;it is
wir sind;we are
ihr seid;you (all) are
sie sind;they are
ich tue;I do
du tust;you do
er tut;he does
sie tut;she does
es tut;it does
wir tun;we do
ihr tut;you (all) do
sie tun;they do
mein;my
dein;your
sein;his
unser;our
euer;your (all)
seins;his
unsers;ours
eures;yours (all)`;

  // Vorgegebene Klausuren (Vokabelabfragen aus den Lektionen, fester Seed = immer gleiche Fragen).
  const EXAMS = [
    { n: 1, title: 'Klausur 1 · Unit 2: Vocabulary und Family and home', lessons: ['2: Vocabulary', '2: Family and home'] },
    { n: 2, title: 'Klausur 2 · Unit 2: Station 1 und Station 2', lessons: ['2: Station 1', '2: Station 2'] },
    { n: 3, title: 'Klausur 3 · Unit 2: Viewing und Pronomen und Verben', lessons: ['2: Viewing', 'Pronomen und Verben'] },
    { n: 4, title: 'Klausur 4 · Unit 3: Listening und Reading', lessons: ['3: Listening', '3: Reading'] }
  ];

  return {
    list: [
      { id: 'sj5-unit2-3-v1', text: SJ5 },
      { id: 'pronomen-verben-v1', text: PRONOMEN }
    ],
    exams: EXAMS
  };
});
