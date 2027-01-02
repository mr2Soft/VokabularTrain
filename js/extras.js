/*
 * Vorbereitete Sätze, Übersetzungen und Bilder zu den Vokabeln aus js/bundles.js.
 * Format wie beim Import (Abschnitt 3 im Konzept): Deutsch;Englisch;Satz: ... | Übersetzung: ... | Bild: ...
 * Jede Zeile gehört zu genau einem Paar der Bundle-Listen. Ohne Satz stehen nur Vorsilben (Stief-, Ur-).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VocabExtras = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SJ5_EXTRAS = `der Fußball;football;Satz: We play football after school. | Übersetzung: Wir spielen nach der Schule Fußball. | Bild: ⚽
die Gebärdensprache;sign language;Satz: My aunt knows sign language. | Übersetzung: Meine Tante kann Gebärdensprache. | Bild: 🤟
das T-Shirt;T-shirt;Satz: I wear a blue T-shirt. | Übersetzung: Ich trage ein blaues T-Shirt. | Bild: 👕
das Spiel;game;Satz: We play a game together. | Übersetzung: Wir spielen zusammen ein Spiel. | Bild: 🎮
alle, ganz, alles, all;all;Satz: All my friends like pizza. | Übersetzung: Alle meine Freunde mögen Pizza.
das Problem;problem;Satz: I have a problem with my bike. | Übersetzung: Ich habe ein Problem mit meinem Fahrrad.
lass(t) uns;let's (let us);Satz: Let's play a game! | Übersetzung: Lass uns ein Spiel spielen!
nicht;not;Satz: I am not tired. | Übersetzung: Ich bin nicht müde.
da, dort;there;Satz: Look, the dog is there. | Übersetzung: Schau, der Hund ist dort.
fragen;to ask;Satz: I ask my mum for help. | Übersetzung: Ich frage meine Mama um Hilfe.
jemand;someone;Satz: Someone is at the door. | Übersetzung: Jemand ist an der Tür.
schnell;quick;Satz: The rabbit is quick. | Übersetzung: Der Hase ist schnell.
das Fahrrad;bike;Satz: I ride my bike to school. | Übersetzung: Ich fahre mit dem Fahrrad zur Schule. | Bild: 🚲
anhalten, stoppen, stehen bleiben, aufhören, abstellen;to stop;Satz: Please stop at the red light. | Übersetzung: Bitte halte an der roten Ampel an. | Bild: 🛑
unser/unsere;our;Satz: Our house is big. | Übersetzung: Unser Haus ist groß.
hat;has;Satz: She has a red hat. | Übersetzung: Sie hat einen roten Hut.
Es tut mir leid., Entschuldigung.;I'm sorry.;Satz: Oh no, I'm sorry. | Übersetzung: Oh nein, es tut mir leid.
wer;who;Satz: Who is your best friend? | Übersetzung: Wer ist dein bester Freund?
Ich sehe was, was du nicht siehst ...;I spy with my little eye ...;Satz: I spy with my little eye. | Übersetzung: Ich sehe was, was du nicht siehst.
die Familie;family;Satz: My family is big. | Übersetzung: Meine Familie ist groß. | Bild: 👪
das Zuhause, das Heim;home;Satz: My home is warm. | Übersetzung: Mein Zuhause ist warm.
wohnen, leben;to live;Satz: I live in a big house. | Übersetzung: Ich wohne in einem großen Haus.
das Haus;house;Satz: The house is yellow. | Übersetzung: Das Haus ist gelb. | Bild: 🏡
die Mama;mum;Satz: My mum makes pancakes. | Übersetzung: Meine Mama macht Pfannkuchen. | Bild: 👩
die Schwester;sister;Satz: My sister is nine. | Übersetzung: Meine Schwester ist neun. | Bild: 👧
der Bruder;brother;Satz: My brother likes football. | Übersetzung: Mein Bruder mag Fußball. | Bild: 👦
die Katze;cat;Satz: The cat is black. | Übersetzung: Die Katze ist schwarz. | Bild: 🐱
sein/seine;his;Satz: His bike is red. | Übersetzung: Sein Fahrrad ist rot.
es gibt, da sind;there are;Satz: There are six apples. | Übersetzung: Es gibt sechs Äpfel.
das Schlafzimmer, das Kinderzimmer;bedroom;Satz: My bedroom is blue. | Übersetzung: Mein Schlafzimmer ist blau.
eigene/eigener/eigenes;own;Satz: I have my own room. | Übersetzung: Ich habe mein eigenes Zimmer.
das Zimmer, der Raum, der Platz;room;Satz: This room is very big. | Übersetzung: Dieses Zimmer ist sehr groß.
der Papa;dad;Satz: My dad is tall. | Übersetzung: Mein Papa ist groß. | Bild: 👨
die Wohnung;flat;Satz: Our flat is small. | Übersetzung: Unsere Wohnung ist klein.
teilen;to share;Satz: We share the big cake. | Übersetzung: Wir teilen den großen Kuchen.
der Opa;grandpa;Satz: My grandpa is funny. | Übersetzung: Mein Opa ist lustig. | Bild: 👴
der Geburtstag;birthday;Satz: It is my birthday today. | Übersetzung: Heute ist mein Geburtstag. | Bild: 🎂
lustig, witzig, komisch, merkwürdig, seltsam;funny;Satz: The clown is very funny. | Übersetzung: Der Clown ist sehr lustig. | Bild: 😂
der Hut;hat;Satz: He wears a hat. | Übersetzung: Er trägt einen Hut. | Bild: 🎩
frech;cheeky;Satz: The monkey is cheeky. | Übersetzung: Der Affe ist frech.
sehr, wirklich;very;Satz: The soup is very hot. | Übersetzung: Die Suppe ist sehr heiß.
fünfzehn;fifteen;Satz: I have fifteen pens. | Übersetzung: Ich habe fünfzehn Stifte.
ist nicht;isn't (is not);Satz: He isn't at home. | Übersetzung: Er ist nicht zu Hause.
groß;big;Satz: The elephant is big. | Übersetzung: Der Elefant ist groß.
der Fan;fan;Satz: I am a big football fan. | Übersetzung: Ich bin ein großer Fußballfan.
von;of;Satz: I drink a glass of water. | Übersetzung: Ich trinke ein Glas Wasser.
die Party, die Feier;party;Satz: We have a party today. | Übersetzung: Wir haben heute eine Party. | Bild: 🎉
die Oma;grandma;Satz: My grandma bakes cakes. | Übersetzung: Meine Oma backt Kuchen. | Bild: 👵
der Hund;dog;Satz: My dog is funny. | Übersetzung: Mein Hund ist lustig. | Bild: 🐶
verrückt;crazy;Satz: You are crazy! | Übersetzung: Du bist verrückt! | Bild: 🤪
ihm, ihn;him;Satz: I like him. | Übersetzung: Ich mag ihn.
der Vater;father;Satz: My father is kind. | Übersetzung: Mein Vater ist nett.
die Mutter;mother;Satz: My mother likes tea. | Übersetzung: Meine Mutter mag Tee.
ein anderer/eine andere, noch ein;another;Satz: Can I have another one? | Übersetzung: Kann ich noch einen haben?
die Hand;hand;Satz: Give me your hand. | Übersetzung: Gib mir deine Hand. | Bild: ✋
einander, gegenseitig;one another;Satz: We help one another. | Übersetzung: Wir helfen einander.
der Zwilling, Zwillinge;twin;Satz: I have a twin brother. | Übersetzung: Ich habe einen Zwillingsbruder.
der Cousin/die Cousine;cousin;Satz: My cousin lives in Berlin. | Übersetzung: Mein Cousin wohnt in Berlin.
oder;or;Satz: Do you want tea or juice? | Übersetzung: Möchtest du Tee oder Saft?
ihr (Pl.), ihre (Pl.);their;Satz: Their house is blue. | Übersetzung: Ihr Haus ist blau.
die Eltern;parents;Satz: My parents are nice. | Übersetzung: Meine Eltern sind nett.
die Tante;aunt;Satz: My aunt is a nurse. | Übersetzung: Meine Tante ist Krankenschwester.
der Onkel;uncle;Satz: My uncle has a car. | Übersetzung: Mein Onkel hat ein Auto.
die Großeltern;grandparents;Satz: My grandparents live in Bonn. | Übersetzung: Meine Großeltern wohnen in Bonn.
Stief-;step-
Ur-;great-
die Stiefmutter;stepmum;Satz: My stepmum is very kind. | Übersetzung: Meine Stiefmutter ist sehr nett.
der Stiefvater;stepdad;Satz: My stepdad is funny. | Übersetzung: Mein Stiefvater ist lustig.
die Stiefschwester;stepsister;Satz: My stepsister is nice. | Übersetzung: Meine Stiefschwester ist nett.
der Stiefbruder;stepbrother;Satz: My stepbrother plays football. | Übersetzung: Mein Stiefbruder spielt Fußball.
die Stiefmutter;stepmother;Satz: My stepmother cooks dinner. | Übersetzung: Meine Stiefmutter kocht das Abendessen.
die Urgroßeltern;great-grandparents;Satz: My great-grandparents are old. | Übersetzung: Meine Urgroßeltern sind alt.
der Partner/die Partnerin;partner;Satz: Please find a partner. | Übersetzung: Bitte finde einen Partner. | Bild: 🤝
der Sohn;son;Satz: Her son is nine. | Übersetzung: Ihr Sohn ist neun.
das Einzelkind;only child;Satz: I am an only child. | Übersetzung: Ich bin ein Einzelkind.
bist/sind/seid nicht;aren't (are not);Satz: We aren't late. | Übersetzung: Wir sind nicht zu spät.
klein;small;Satz: The mouse is small. | Übersetzung: Die Maus ist klein.
die Küche;kitchen;Satz: Mum cooks in the kitchen. | Übersetzung: Mama kocht in der Küche. | Bild: 🍳
der Garten;garden;Satz: We play in the garden. | Übersetzung: Wir spielen im Garten.
das Wohnzimmer;living room;Satz: The living room is big. | Übersetzung: Das Wohnzimmer ist groß.
der Dachboden;attic;Satz: Old toys are in the attic. | Übersetzung: Alte Spielsachen sind auf dem Dachboden.
das Badezimmer, das Bad;bathroom;Satz: The bathroom is small. | Übersetzung: Das Badezimmer ist klein. | Bild: 🛁
das Esszimmer;dining room;Satz: We eat in the dining room. | Übersetzung: Wir essen im Esszimmer.
der Flur, der Korridor, die Diele;hall;Satz: My shoes are in the hall. | Übersetzung: Meine Schuhe stehen im Flur.
die Anzahl, die Nummer, die Zahl;number;Satz: Write the number four. | Übersetzung: Schreib die Zahl vier.
die Leute, die Menschen;people;Satz: Many people like music. | Übersetzung: Viele Leute mögen Musik.
der Tisch;table;Satz: The book is on the table. | Übersetzung: Das Buch liegt auf dem Tisch.
das Tier;animal;Satz: A dog is an animal. | Übersetzung: Ein Hund ist ein Tier. | Bild: 🐾
der Ort, der Platz, die Stelle;place;Satz: This is a nice place. | Übersetzung: Das ist ein schöner Ort.
der Nachmittag;afternoon;Satz: We play in the afternoon. | Übersetzung: Wir spielen am Nachmittag.
zu Hause;at home;Satz: I am at home now. | Übersetzung: Ich bin gerade zu Hause.
nicht können;can't (cannot);Satz: I can't swim. | Übersetzung: Ich kann nicht schwimmen.
müssen;must;Satz: You must wash your hands. | Übersetzung: Du musst dir die Hände waschen.
unter;under;Satz: The cat is under the bed. | Übersetzung: Die Katze ist unter dem Bett.
das Sofa;sofa;Satz: We sit on the sofa. | Übersetzung: Wir sitzen auf dem Sofa. | Bild: 🛋️
der Schrank;cupboard;Satz: The plates are in the cupboard. | Übersetzung: Die Teller sind im Schrank.
bleiben, übernachten;to stay;Satz: I stay at home today. | Übersetzung: Ich bleibe heute zu Hause.
die Tür;door;Satz: Please close the door. | Übersetzung: Bitte mach die Tür zu. | Bild: 🚪
das Regal, die Regale, das Regalbrett, die Regalbretter;shelf, shelves;Satz: The book is on the shelf. | Übersetzung: Das Buch steht im Regal.
das Bett;bed;Satz: I sleep in my bed. | Übersetzung: Ich schlafe in meinem Bett. | Bild: 🛏️
die Box, die Kiste, die Schachtel;box;Satz: The toys are in a box. | Übersetzung: Die Spielsachen sind in einer Kiste. | Bild: 📦
der Snack, der Imbiss;snack;Satz: I eat a snack after school. | Übersetzung: Ich esse nach der Schule einen Snack. | Bild: 🍪
es gibt, da ist, dort ist;there's (there is);Satz: There's a cat on the sofa. | Übersetzung: Da ist eine Katze auf dem Sofa.
die Packung, das Päckchen;packet;Satz: Bring a packet of crisps. | Übersetzung: Bring eine Packung Chips mit.
die Sache, das Ding;thing;Satz: What is that thing? | Übersetzung: Was ist das für ein Ding?
der Trick, das Kunststück, der Streich;trick;Satz: Can you do a trick? | Übersetzung: Kannst du ein Kunststück vorführen?
das Bild;picture;Satz: I draw a picture. | Übersetzung: Ich male ein Bild. | Bild: 🖼️
ihr/ihre, sie;her;Satz: This is her bag. | Übersetzung: Das ist ihre Tasche.
vor, davor;in front of;Satz: The cat sits in front of me. | Übersetzung: Die Katze sitzt vor mir.
neben;next to;Satz: The dog is next to me. | Übersetzung: Der Hund ist neben mir.
hinter;behind;Satz: The ball is behind the box. | Übersetzung: Der Ball ist hinter der Kiste.
die Lampe;lamp;Satz: The lamp is on. | Übersetzung: Die Lampe ist an. | Bild: 💡
der Mülleimer;bin;Satz: Put the paper in the bin. | Übersetzung: Wirf das Papier in den Mülleimer. | Bild: 🗑️
der Stuhl;chair;Satz: Sit on the chair. | Übersetzung: Setz dich auf den Stuhl. | Bild: 🪑
das Fenster;window;Satz: Open the window, please. | Übersetzung: Öffne bitte das Fenster. | Bild: 🪟
das Kopfkissen;pillow;Satz: My pillow is soft. | Übersetzung: Mein Kopfkissen ist weich.
der Spiegel;mirror;Satz: I look in the mirror. | Übersetzung: Ich schaue in den Spiegel. | Bild: 🪞
der Vorhang;curtain;Satz: Close the curtain, please. | Übersetzung: Mach bitte den Vorhang zu.
der Teppich;carpet;Satz: The carpet is red. | Übersetzung: Der Teppich ist rot.
die Schublade;drawer;Satz: The pens are in the drawer. | Übersetzung: Die Stifte sind in der Schublade.
über;about;Satz: This book is about animals. | Übersetzung: Dieses Buch handelt von Tieren.
das Foto;photo;Satz: Look at my photo. | Übersetzung: Schau dir mein Foto an. | Bild: 📷
jede/jeder/jedes;every;Satz: Every day I play football. | Übersetzung: Jeden Tag spiele ich Fußball.
wollen, mögen;to want (to);Satz: I want a new bike. | Übersetzung: Ich will ein neues Fahrrad.
einkaufen gehen;to go shopping;Satz: We go shopping on Saturday. | Übersetzung: Wir gehen am Samstag einkaufen. | Bild: 🛒
fantastisch, großartig;fantastic;Satz: The film is fantastic! | Übersetzung: Der Film ist fantastisch! | Bild: 🤩
schlau, klug, intelligent, gepflegt, schick;smart;Satz: My dog is very smart. | Übersetzung: Mein Hund ist sehr schlau. | Bild: 🧠
machen, tun;to do;Satz: What do you do after school? | Übersetzung: Was machst du nach der Schule?
das Licht;light;Satz: Turn on the light. | Übersetzung: Mach das Licht an.
Hör(t) auf!;Stop it!;Satz: Tom, stop it! | Übersetzung: Tom, hör auf!
der Kühlschrank;fridge;Satz: The milk is in the fridge. | Übersetzung: Die Milch ist im Kühlschrank.
der Staubsauger;vacuum cleaner;Satz: I use the vacuum cleaner. | Übersetzung: Ich benutze den Staubsauger.
sauber machen, putzen;to clean;Satz: Please clean your room. | Übersetzung: Bitte putze dein Zimmer. | Bild: 🧹
kalt;cold;Satz: The water is cold. | Übersetzung: Das Wasser ist kalt. | Bild: 🥶
frieren;to be cold;Satz: I don't want to be cold. | Übersetzung: Ich will nicht frieren.
wissen, kennen;to know;Satz: I know the answer. | Übersetzung: Ich weiß die Antwort.
Was ist los?, Was stimmt nicht?;What's wrong?;Satz: Sam, what's wrong? | Übersetzung: Sam, was ist los?
so, also, daher;so;Satz: It is so hot today. | Übersetzung: Es ist heute so heiß.
glücklich;happy;Satz: I am happy today. | Übersetzung: Ich bin heute glücklich. | Bild: 😊
das Wasser;water;Satz: I drink water. | Übersetzung: Ich trinke Wasser. | Bild: 💧`;

  const PRONOMEN_EXTRAS = `ich;I;Satz: I like cats. | Übersetzung: Ich mag Katzen.
du;you;Satz: You are my friend. | Übersetzung: Du bist mein Freund.
er;he;Satz: He likes football. | Übersetzung: Er mag Fußball.
sie;she;Satz: She likes pizza. | Übersetzung: Sie mag Pizza.
es;it;Satz: It is a big bike. | Übersetzung: Es ist ein großes Fahrrad.
wir;we;Satz: We play football. | Übersetzung: Wir spielen Fußball.
ihr;you (all);Satz: Can you all swim? | Übersetzung: Könnt ihr alle schwimmen?
sie;they;Satz: They play in the park. | Übersetzung: Sie spielen im Park.
ich bin;I am;Satz: I am ten years old. | Übersetzung: Ich bin zehn Jahre alt.
du bist;you are;Satz: You are very kind. | Übersetzung: Du bist sehr nett.
er ist;he is;Satz: He is my brother. | Übersetzung: Er ist mein Bruder.
sie ist;she is;Satz: She is in my class. | Übersetzung: Sie ist in meiner Klasse.
es ist;it is;Satz: It is a sunny day. | Übersetzung: Es ist ein sonniger Tag.
wir sind;we are;Satz: We are friends. | Übersetzung: Wir sind Freunde.
ihr seid;you (all) are;Satz: You are my best friends. | Übersetzung: Ihr seid meine besten Freunde.
sie sind;they are;Satz: They are very happy. | Übersetzung: Sie sind sehr glücklich.
ich tue;I do;Satz: I do my homework. | Übersetzung: Ich mache meine Hausaufgaben.
du tust;you do;Satz: You do your best. | Übersetzung: Du gibst dein Bestes.
er tut;he does;Satz: He does his homework. | Übersetzung: Er macht seine Hausaufgaben.
sie tut;she does;Satz: She does her homework. | Übersetzung: Sie macht ihre Hausaufgaben.
es tut;it does;Satz: Look, it does a trick! | Übersetzung: Schau, es macht einen Trick!
wir tun;we do;Satz: We do our homework. | Übersetzung: Wir machen unsere Hausaufgaben.
ihr tut;you (all) do;Satz: You do your homework together. | Übersetzung: Ihr macht eure Hausaufgaben zusammen.
sie tun;they do;Satz: They do their homework. | Übersetzung: Sie machen ihre Hausaufgaben.
mein;my;Satz: This is my bike. | Übersetzung: Das ist mein Fahrrad.
dein;your;Satz: Is this your pen? | Übersetzung: Ist das dein Stift?
sein;his;Satz: This is his pen. | Übersetzung: Das ist sein Stift.
unser;our;Satz: Our team is good. | Übersetzung: Unser Team ist gut.
euer;your (all);Satz: Is this your team, kids? | Übersetzung: Ist das euer Team, Kinder?
seins;his;Satz: The red bike is his. | Übersetzung: Das rote Fahrrad ist seins.
unsers;ours;Satz: The house is ours. | Übersetzung: Das Haus ist unsers.
eures;yours (all);Satz: The toys are yours. | Übersetzung: Das Spielzeug ist eures.`;

  return {
    list: [
      { id: 'extras-sj5-v1', text: SJ5_EXTRAS },
      { id: 'extras-pronomen-v1', text: PRONOMEN_EXTRAS }
    ]
  };
});
