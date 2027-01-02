# Konzept: Lernen und Spielen in der 5. Klasse

Ziel: Jeden Tag etwa 5 bis 8 Minuten, die wirklich hängen bleiben, mit einer Figur, zu der man gern zurückkommt.
Die App bleibt eine reine Webseite, läuft offline und hat **keine** KI-Anbindung. Ein KI-Bot (z. B. Gemini) kann
außerhalb der App Wortsets vorbereiten, die dann importiert werden.

## 1. Lernprozess

| Prinzip | In der App |
|---|---|
| Abrufen statt Anschauen | Jede Aufgabe verlangt eine Antwort. Neue Wörter werden einmal gezeigt und kurz danach abgefragt. |
| Verteilt wiederholen | 5 Lernstufen. Ein Wort kommt nach 1, 3, 7, 16 und 35 Tagen wieder. |
| Kleine Portionen | „Heute trainieren“: 12 Aufgaben, höchstens 4 neue Wörter pro Tag. |
| Langsam schwerer | Erkennen → Hören → Buchstaben legen → Lücke/Satz → Schreiben. Die Stufe des Wortes bestimmt die Aufgabe. |
| Fehler sind Teil des Lernens | Kein Game Over, kein Zeitdruck im Training. Lösung zeigen, auf „Weiter“ warten, Wort später in der Runde nochmal. |
| Bild, Ton, Satz | Emoji, Vorlesen (Gerätestimme, wenn vorhanden) und ein kurzer Beispielsatz pro Wort. |

Studienlage, ehrlich eingeordnet: Dass Abfragen mit Rückmeldung besser wirkt als nochmal Lesen, zeigte sich auch bei
Fünftklässlern ([Studie](https://pmc.ncbi.nlm.nih.gov/articles/PMC12372469/)). Auf den genauen Abstand kommt es weniger an: Bei
8- bis 9-Jährigen war 1 Tag Abstand etwa so gut wie 8 Tage
([Studie](https://www.cambridge.org/core/product/DFAD98F9D5B1547579EA1CC7D339B85D/core-reader)).
Die Zahlen 1/3/7/16/35 sind deshalb eine übliche, vernünftige Wahl und kein Naturgesetz.

### Lernstufen (`card.box`)
0 = neu, 1 bis 5 = gelernt. „Sitzt“ heißt Stufe 4 oder 5.
- Beim ersten Versuch richtig: eine Stufe hoch, fällig nach 1/3/7/16/35 Tagen (Stufe 1/2/3/4/5).
- Mit Hilfe richtig (zweiter Versuch nach Tippfehler): Stufe bleibt (neu → 1), fällig morgen.
- Falsch: zwei Stufen runter, mindestens 1, fällig morgen. In derselben Runde kommt das Wort noch einmal, leichter. Diese
  Wiederholung ändert die Stufe nicht mehr.
- Freies Spielen ändert Stufen nicht (sonst könnte man sie an einem Nachmittag hochspielen). Ein Fehler dort macht das Wort heute fällig.

### Bestehende Lernstände
`score`, `right`, `wrong`, `history`, IDs: alles bleibt und wird weitergeführt. Fehlt `box`, wird sie einmal abgeleitet:
nie gefragt → 0, score ≤ 0 → 1, 1 → 2, ab 2 → 3. Fälligkeit wird über einige Tage verteilt, damit kein Berg entsteht.

## 2. Spielfigur „Hüpfi“

Der Hüpfball bekommt Gesicht, Namen (änderbar) und Entwicklung. Regeln: Belohnt wird Lernen, nicht Dauerspielen. Es gibt
keine Strafen, keine Zufallskisten, kein Echtgeld, keine Ranglisten. Nichts geht verloren, wenn man einen Tag aussetzt.

- **Sterne:** Training 2 je richtiger Antwort, 1 nach Fehler-Wiederholung, +10 für die erste fertige Tagesrunde. Freies Spiel 1 je
  richtiger Antwort, höchstens 20 am Tag.
- **Entwicklung:** nach insgesamt verdienten Sternen (Ausgeben senkt sie nicht): 0 Hüpf-Baby, 60 Flitzer, 200 Springer,
  450 Akrobat, 900 Champion, 1600 Legende.
- **Kleiderschrank:** Farben, Hüte, Brillen/Extras und Welten (Hintergründe) für Sterne.
- **Serie:** Trainingstage in Folge, ein Pausentag dazwischen ist erlaubt.
- **Abzeichen:** für Lernziele (erstes Training, 10/50/100 Wörter sitzen, 3/7/30 Trainingstage, 5 Fehlerwörter geknackt ...).
- **Reise:** Jede Lektion ist eine Station mit Fortschrittsbalken. Antippen trainiert genau diese Lektion.
- **Spiele:** neun verschiedene, siehe unten.

## 3. Vorbereitete Sets importieren

Abwärtskompatible Erweiterung der dritten Spalte, mit ` | ` getrennt, jede Angabe optional:

```
Schuljahr 5
Unit 3: Pets
der Hund;dog;Satz: My dog is funny. | Übersetzung: Mein Hund ist lustig. | Bild: 🐶 | Tipp: kurzes o
```

- Aus dem Satz macht die App selbst Lückenaufgaben und „Satz bauen“.
- Vorhandene Wörter werden nicht doppelt angelegt, sondern um Satz und Bild ergänzt. Der Lernstand bleibt.
- Quellen: Zwischenablage, Textfeld oder Textdatei.
- Die App liefert die fertigen Bot-Aufträge zum Kopieren: „Buchseiten abfotografieren“ und „Meine Wörter ergänzen“
  (enthält die Wörter ohne Satz aus der gewählten Lektion). Kopieren, Bot antwortet, Antwort einfügen, prüfen, aufnehmen.

## 4. Sprechen mit Selbstkontrolle

Ablauf je Wort oder Satz: **Hören → Aufnehmen → Vergleichen → Selbst einschätzen.**
- Nach der Aufnahme spielt die App erst das Vorbild, dann die eigene Stimme. Beides lässt sich einzeln und nacheinander wiederholen.
- Einschätzung: „Klingt gut“, „Fast“, „Übe ich nochmal“. Was nochmal geübt werden soll, kommt am Ende der Runde einmal wieder.
- Der Stern ist für das Sprechen, nicht für die Einschätzung. So lohnt sich Ehrlichkeit.
- Die Einschätzung ändert weder Lernstufe noch Richtig/Falsch-Statistik, denn sie sagt nichts darüber, ob das Wort gewusst wird.
- Ein kurzer Aussprache-Tipp hilft beim Hinhören (th, w, v, r, stumme Buchstaben).
- **Datenschutz:** Aufnahmen bleiben nur im Arbeitsspeicher, werden beim nächsten Wort gelöscht, nie gespeichert und nie verschickt.
  Keine automatische Bewertung, denn die Spracherkennung im Browser schickt Aufnahmen meist an einen Server.
- Ohne Mikrofon oder Erlaubnis geht die Übung weiter: hören, laut nachsprechen, einschätzen.

## 5. Für Eltern
Eigener Bereich mit der bisherigen Auswertung plus: Wörter je Lernstufe, heute fällig, Trainingstage. Dazu Einstellungen.

## 6. Übungen zur Unit (Grammatik, Bilder, Hören)

Aufgabentypen, wie sie im Arbeitsheft der 5. Klasse vorkommen, mit eigenen Sätzen und eigenen Zeichnungen (nichts aus dem Buch übernommen).
Ziel ist jeweils ein „Ich kann …“. Viele Aufgaben werden aus Bilddaten erzeugt und sind deshalb jedes Mal anders.

| id | Ich kann … | Aufgaben |
|---|---|---|
| `be` | am, is und are richtig einsetzen | Lücke, Is/Are-Fragen, Kurzantworten (Yes, it is.) |
| `not` | sagen, dass etwas nicht stimmt | That's wrong! Falschen Satz zum Bild mit 'm not, isn't, aren't berichtigen |
| `where` | sagen, wo etwas ist | Where's the cat? on, under, in, behind, next to, in front of |
| `there` | ein Zimmer beschreiben | there is/there are zum Bild, zwei Bilder vergleichen |
| `wh` | Who, What und Where benutzen | Fragewort einsetzen, Frage und Antwort verbinden |
| `order` | Fragen richtig bauen | Wörter ordnen |
| `talk` | ein Gespräch führen | Dialog ergänzen, Zeile für Zeile |
| `family` | eine Familie beschreiben | Stammbaum: Who is …? She's his aunt. |
| `house` | die Räume benennen | Haus im Querschnitt: Raum schreiben, Who is in the kitchen? |
| `have` | have und has benutzen | Lücke |
| `verbs` | he/she/it mit -s und do/does benutzen | Lücke, Fragen |
| `plural` | die Mehrzahl bilden | one box, two boxes; shelf, shelves |
| `poss` | my, your, his, her, our, their benutzen | Lücke |
| `listen` | genau zuhören | Hören und im Bild antippen; kurze Werbung hören und Bild wählen |
| `me` | erzählen, wie ich wohne | Eigene Sätze aus Bausteinen wählen, vorlesen lassen, aufnehmen (nichts wird gespeichert) |

- Jede Übung: erst eine Merkkarte mit Regel und 2 Beispielen, dann 8 Aufgaben, von Antippen zu Schreiben. Fehler: Lösung mit kurzer Regel zeigen, später nochmal.
- **Unit-Check:** 14 gemischte Aufgaben, am Ende je Thema „Ich kann …“ mit ✓ oder „nochmal üben“ und direktem Sprung in die Übung.
- Geschichten (`stories`): eigene kurze Geschichten zum Lesen und Anhören, danach Verständnisfragen.

## 7. Klassenarbeits-Planer mit Lernplan

Datum und Lektionen eintragen, die App macht daraus einen Tagesplan. Der normale Takt (4 neue Wörter am Tag, 1/3/7 Tage) reicht dafür nicht,
deshalb hat die Arbeit ihren eigenen:

- **Phasen:** Lernen bis 3 Tage vor der Arbeit, dann 1 Tag Festigen, 1 Tag Puffer mit Generalprobe. Beispiel Montag, 11. Januar: neue Wörter bis Freitag, 8.,
  Samstag festigen, Sonntag Puffer. Ist weniger Zeit, schrumpfen erst Puffer, dann Festigen.
- **Schnell-Check statt Zeigen:** Ein neues Wort wird sofort abgefragt (Deutsch → Englisch, 3 Antworten oder „Weiß ich nicht“). Gewusst: weiter, morgen Kontrolle.
  Nicht gewusst: Lösung mit Bild, Satz und Ton, später in der Runde nochmal. So kostet Bekanntes fast keine Zeit.
- **Kontrolle am nächsten Tag** mit Buchstaben legen oder Schreiben. Danach Wiederholung wie gewohnt; beim Festigen kommen schwache und länger nicht geübte Wörter noch einmal dran (höchstens 90), am Puffertag nur noch der Rest.
- **„Bereit“** heißt: an zwei verschiedenen Tagen gewusst (Stufe ≥ 2).
- **„Wie fit bin ich?“** in Prozent, oben neben den Sternen und im Lernplan: einmal gewusste Wörter zählen halb, bereite ganz. Fällt ein Wort zurück, sinkt der Wert.
- **Tagespensum** = Kontrollen von heute + offene neue Wörter geteilt durch die restlichen Lerntage. Es rechnet sich jeden Tag neu aus, ein verpasster Tag verteilt sich
  auf die übrigen. Angezeigt in Runden zu höchstens 15 Aufgaben, mit Minuten.
- **Schneller:** Ist das Pensum fertig, bietet „Vorarbeiten“ die nächsten neuen Wörter an. „Du bist 1 Tag voraus.“
- **Langsamer:** freundlich und konkret: „Noch offen von gestern: 12 Wörter. Am meisten in Station 2 (7) und Viewing (5).“ Mit Knopf, der genau das übt.
- **Je Lektion:** neu, wackelig, bereit, antippbar.
- Mitgelieferte Pläne (`js/plans.js`) tragen eine Arbeit einmalig ein, zum Beispiel für die Woche ab 11. Januar 2027 mit allen Wörtern, die zu diesem Zeitpunkt auf dem Handy sind.

### Fehlerwörter verschwinden wieder
Ein Fehler bleibt nicht für immer stehen. Die App geht den Verlauf in zeitlicher Reihenfolge durch: Nach einem Fehler ist das Wort offen, bis es an **zwei verschiedenen
Tagen** danach richtig war. Ein neuer Fehler beginnt von vorn. Ein ganz neues Wort im Schnell-Check nicht zu kennen, zählt nicht als Fehler. Sichtbar ist das als „noch an 2 Tagen richtig“, „noch an 1 Tag richtig“, dann „geschafft“.
Dieselbe Regel gilt überall: Fehlerliste, Elternbericht, Fehler-Monster, Ergebnislisten und Lernplan-Anzeige.

## 8. Wochenziel mit eigener Belohnung
Eltern und Kind legen Trainingstage pro Woche und eine Belohnung fest. Der Start zeigt den Stand. Geschafft: Hüpfi feiert, die Eltern haken die Belohnung ab.
Nicht geschafft: kein Vorwurf, am Montag beginnt es neu.

## 9. Lernstand sichern
Eine Datei mit allem (Wörter, Stufen, Verlauf, Figur). Zurückholen zeigt erst, was in der Datei steckt. Vorher legt die App selbst eine Kopie an, damit man es rückgängig machen kann.
Dasselbe geht als Text über die Zwischenablage (WhatsApp): gepackt, mit Endmarke, damit eine halbe Nachricht auffällt.

---

# Technische Vorgaben

Kein Build, keine Abhängigkeiten, alles offline. Module im UMD-Muster wie `js/core.js`. Kommentare und Texte deutsch, mit Umlauten.
Datenschlüssel bleibt `vokabel-huepfball.v1`. Logik ohne DOM und mit Tests (`node --test`).

## core.js (Ergänzungen)
- `parseInfo(text) -> { info, sentence, translation, emoji }`. Tags ohne Groß/Klein: `Satz`, `Übersetzung`/`Uebersetzung`, `Bild`, `Tipp`.
  Nur am Anfang eines mit `|` getrennten Teils. Teile ohne Tag und `Tipp` gehen in `info` (mit ` | ` verbunden). Kein Tag → info unverändert.
  `Bild` höchstens 16 Zeichen, sonst ignorieren.
- `formatInfo(card) -> string` ist die Umkehrung; `formatLines` nutzt sie (Export und Re-Import verlustfrei).
- Karten haben optional `sentence`, `translation`, `emoji` (nur gesetzt, wenn vorhanden).
- `parseLines` liefert zusätzlich `enrich: [{ id, sentence?, translation?, emoji? }]`: bei vorhandenen Paaren nur Felder, die neu oder
  anders sind. `duplicates` zählt wie bisher alle vorhandenen Paare.
- `applyEnrich(cards, enrich, onlyMissing) -> Anzahl geänderter Karten`. Ein Satz und seine Übersetzung gehören zusammen: nur gemeinsam ersetzen.
- `pickOptions` und `buildExam` (tf): falsche Antworten dürfen nicht von Karten mit gleicher Frage stammen („sie“ = she und they) .

## learn.js → `VocabLearn` (Node: `require('./core.js')`, Browser: `root.VocabCore`)
Tage sind Strings `YYYY-MM-DD` (`core.dayKey`). `now` in ms als Parameter, `rng` optional.
- `INTERVALS = [0,1,3,7,16,35]`, `SESSION_SIZES = {short:8, normal:12, long:18}`, `NEW_PER_DAY = 4`
- `addDays(dayKey, n)` (lokale Kalendertage, sommerzeitfest), `isMastered(card)` (box ≥ 4)
- `migrate(cards, now)`: setzt fehlendes `box`, `due` (String oder null bei box 0). Box 1 heute, Box 2 auf 0..2, Box 3 auf 0..6 Tage verteilt (nach Index). Idempotent.
- `grade(card, result, now)` mit result `'right'|'assisted'|'wrong'`, Regeln oben. Setzt beim ersten Mal `card.started = dayKey`. Ruft für score/right/wrong
  `core.applyAnswer(card, result !== 'wrong')` auf.
- `freePlayAnswer(card, correct, now)`: applyAnswer, bei falsch und box > 0 `due = heute`.
- `plan(cards, {now, size}) -> { due:[], fresh:[], dueTotal, newLeft }`: fällige Karten (ältestes due zuerst, dann niedrige Box), neue
  Karten in Kartenreihenfolge. newLeft = NEW_PER_DAY minus heute begonnene. Jede neue Karte belegt 2 Plätze (zeigen + abfragen). Sind mehr als 20 fällig: höchstens 1 neue, ab 36 keine, damit kein Berg entsteht.
  Fällige füllen auf, was neue übrig lassen (neue reservieren höchstens 1/3 der Plätze, ist wenig fällig, mehr bis newLeft).
- `buildSession(cards, {now, size, rng, canSpeak, extra, allCards}) -> Task[]`. Neue Karte: Task `intro`, dann frühestens 2 Tasks später (wenn möglich) die Abfrage.
  `extra: true`: keine Rücksicht auf due; schwächste begonnene Karten zuerst, aufgefüllt mit weiteren; Tasks mit `practice: true`.
- `taskFor(card, allCards, {rng, canSpeak, easier}) -> Task`. Task = `{ type, card, dir, prompt, answer, options?, correctIndex?, tiles?, text?, hint?, practice?, retry? }`:
  - box 0: `choice` en-de. box 1: `listen` (hören, deutsche Bedeutung wählen; nur canSpeak) oder `choice` de-en.
  - box 2: `letters` (Kacheln, `tiles` = gemischte Buchstaben der Antwort; nur ein Wort, 3 bis 10 Buchstaben) oder `gap`.
  - box ≥ 3: `type`, `gap` oder `build`; `type` nur, wenn `typeTarget(card)` höchstens 2 Wörter und 16 Zeichen hat.
  - `gap`: nur wenn das englische Zielwort als ganzes Wort im Satz steht; `text` mit `___`, `hint` = Übersetzung oder Deutsch, 3 Optionen auf Englisch, Großschreibung der Optionen wie im Satz.
  - `build`: nur wenn Satz und Übersetzung da und 3 bis 8 Wörter; `tiles` = gemischte Wörter, `prompt` = Übersetzung, `answer` = Satz. Satzzeichen bleiben am Wort.
  - `easier`: eine leichtere Art (letters oder choice). Geht eine Art nicht, immer auf `choice` zurückfallen; gibt es keine 3 Optionen, auf `type`, notfalls auf `self`.
- `retryTask(task, allCards, opts)`: gleiche Karte, leichter, `retry: true`.
- `variants(en) -> string[]`: erlaubte Schreibweisen. Klammerteile: ohne Klammer und der Klammerinhalt, wenn er wie eine Langform aussieht (`isn't (is not)`, `let's (let us)`); `you (all)` → `you`, `you all`;
  Trenner ` oder `, `/`, `, `; führendes `to ` optional; Satzzeichen am Ende, `-` am Ende und typografische Apostrophe egal; kleingeschrieben.
- `typeTarget(card)`: gut lesbare Hauptform (Originalschreibung, ohne Klammer, erste Variante) für Kacheln, Vorlesen und Anzeige.
- `checkTyped(input, card, allCards) -> { status }`: `right`, `other` (Antwort einer anderen Karte mit gleichem Deutsch), `close` (Damerau-Levenshtein 1 ab 4 Buchstaben, 2 ab 8), `wrong`.
- `sameSentence(a, b)`: Groß/Klein, Mehrfachleerzeichen, Endsatzzeichen egal.
- `lessonProgress(cards) -> [{ lesson, total, started, mastered, percent }]`, percent = Mittel von min(box,4)/4 in %. Lektionen wie `core.lessonsOf`, ohne Lektion als `''` am Ende.
- `boxCounts(cards) -> [n0..n5]`, `troubleCards(cards) -> Card[]` (begonnen, wrong > 0, box ≤ 2, schwerste zuerst).

## game.js → `VocabGame`
Zustand `state.game` = `{ name:'Hüpfi', stars, earned, owned:[], worn:{color,hat,extra,world}, days:[dayKey...], free:{day,count}, badges:{id:ts}, tamed }`.
- `ensure(game)`: fehlende/kaputte Felder ergänzen, nichts überschreiben. Grundausstattung gehört immer dazu.
- `award(game, {kind:'training'|'retry'|'free', now}) -> vergebene Sterne`; `finishDay(game, now) -> Bonus (0, wenn heute schon)`, trägt Tag in `days` ein.
- `STAGES`, `stageOf(earned) -> { index, name, min, next, progress }`
- `ITEMS = [{ id, slot, name, price, ... }]`, `buy(game, id) -> {ok, reason}`, `wear(game, id)` (nochmal antippen zieht Hut/Extra aus). Mindestens 8 Farben, 9 Hüte, 7 Extras, 6 Welten, Preise 0 bis 250.
- `streak(days, now) -> { count, active }`: count = Trainingstage der laufenden Serie, Lücke von höchstens einem Tag erlaubt; heute noch nicht trainiert bricht sie nicht.
- `BADGES = [{ id, icon, name, text }]`, `checkBadges(game, stats, now) -> neue Badges`; stats = `{ mastered, started, tamed, days, streak, earned, spoken }`.
- `renderMascot(game, { mood, size }) -> SVG-String` (viewBox 0 0 200 200, mood `idle|happy|sad|think|sleep`). `worldStyle(game) -> CSS-background`.
  Nur inline-SVG, keine externen Dateien. IDs in Verläufen pro Aufruf eindeutig. Name und Nutzertext nie ungeprüft einsetzen.
- `line(kind, name, rng)`: kurze, freundliche deutsche Sprüche für `hello|right|wrong|close|done|back|sleep`.

## games.js → `VocabGames` und css/games.css
Zehn Spiele, jedes übt etwas anderes. Der Hüpfball bleibt in app.js, die anderen neun stehen hier. Dauer je 1 bis 3 Minuten.

| id | Spiel | Was man tut | Übt |
|---|---|---|---|
| (app.js) | Hüpfball | Ball springt zur richtigen Antwort | Erkennen |
| `pairs` | Paare finden | 10 Kartenpaare aufdecken, Deutsch (orange) und Englisch/Bild (blau), die Farbe steht auch auf der Rückseite | Verbinden; zählt nie als Fehler, denn einen Platz zu vergessen heißt nicht, das Wort nicht zu kennen |
| `match` | Karten zuordnen | Oben 9 offene Karten, unten 6 verdeckte in der anderen Sprache: umdrehen und zuordnen | Wissen, was es heißt; die erste Zuordnung je Wort zählt |
| `monster` | Fehler-Monster | Richtige Antwort wirft den Ball, das Monster verliert Kraft und wird gefangen | schwierige Wörter |
| `balloons` | Ballon-Alarm | Ballons mit englischen Wörtern steigen auf, den richtigen platzen lassen | schnelles Erkennen |
| `catch` | Wort-Fänger | Hüpfi mit dem Finger nach links/rechts ziehen und das richtige Wort fangen | Erkennen mit Bewegung |
| `soup` | Buchstabensuppe | Englische Wörter im Gitter finden und mit dem Finger markieren, Hinweis ist Deutsch | Wortbild |
| `rescue` | Hüpfi retten | Buchstaben raten, bei Fehlern platzt einer von 7 Ballons, an denen Hüpfi schwebt | Rechtschreibung |
| `train` | Satz-Zug | Wagen mit Wörtern in der richtigen Reihenfolge anhängen | Satzbau |
| `detective` | Hör-Detektiv | Wort hören, das passende Bild oder deutsche Wort finden | Hören |

- `LIST = [{ id, title, icon, text, usable(cards, ctx) -> '' oder kurzer Grund auf Deutsch, warum es gerade nicht geht, start(host, ctx) -> stop() }]`
- `ctx = { cards, allCards, trouble, rng, canSpeak, speak(text), answer(card, correct), star() (Stern ohne Wertung), mascot(mood, size) -> SVG, world -> CSS-background, reducedMotion, finish({ right, total, caught?, title?, text? }) }`.
  `cards` ist die gewählte Auswahl, `trouble` sind schwierige Wörter. `answer` wird je Wort und Versuch höchstens einmal gerufen. `finish` genau einmal, nach `stop()` nie.
- `stop()` beendet alle Timer, Animationen, Listener und leert den Host.
- Kein Zeitlimit, das etwas wegnimmt: Was durchfällt oder wegfliegt, kommt wieder. Bei Fehlern zeigt das Spiel kurz die Lösung.
- Reine Logik (Gitter, Buchstaben, Auswahl) als exportierte, getestete Funktionen.

## speak.js → `VocabSpeak`
- Reine Logik (getestet): `speakItems(cards, {rng, count, sentences})` → höchstens 6 Einträge `{card, text, kind:'word'|'sentence', de}`, begonnene Wörter zuerst,
  Wörter ohne lesbare Form (z. B. `step-`) weglassen, Sätze für Karten ab Stufe 2, höchstens 2 pro Runde; `soundTip(text, info)` → kurzer deutscher Tipp oder `''`;
  `recordSpoken(card, rating, now)` → `card.spoken = { n, last:'good'|'almost'|'again', day }`.
- `createRecorder({ maxMs: 8000 })` → `{ supported, start(), stop() -> {url, ms}|null, play(), dispose() }`. getUserMedia erst beim Tippen auf Aufnehmen,
  Mikrofon nach jeder Aufnahme freigeben (sonst wird auf Android die Wiedergabe leise), Blob-URLs immer widerrufen, Aufnahme beim Ausblenden der Seite beenden.
  MIME per `MediaRecorder.isTypeSupported` wählen (webm/opus, mp4). Fehler als `{ error: 'denied'|'nomic'|'failed' }`.
- `panel(host, { text, de, emoji, tip, canSpeak, speak(text, { rate, onend }), hush(), recorder, onRecorded(), onRated(rating), compact })` zeichnet den Ablauf; gibt `stop()` zurück.

## scene.js → `VocabScene` und Zeichnungen
Eigene Inline-SVG im Stil von Hüpfi (kräftige dunkle Kontur, weiche Farben). Jede Funktion gibt einen SVG-String zurück, IDs in Verläufen eindeutig. Keine Fremdtexte einsetzen.
- `THINGS = { cat:{ en, plural, de, colors? }, ... }`: cat, dog, ball, box, bed, table, chair, sofa, lamp, cupboard, shelf, book, bag, bin, window, mirror, hat, phone, tablet, pencil, bike, pillow, carpet, fridge, door, plant, pizza, cake, house, robot.
- `COLORS = { red:{de,hex}, blue, green, yellow, orange, black, white, purple }`
- `item(thing, { color, size })`: ein Ding allein.
- `RELS = ['on','under','in','behind','next to','in front of']`, `place(thing, rel, base, { color, baseColor })`: Lage eindeutig erkennbar. `PLACES = [{ thing, rel, base }]` listet alle gut gezeichneten Kombinationen (mindestens 24, jede Lage mindestens 3-mal).
- `room(spec)`; `spec = { wall, objects:[{ id, thing, color, n, rel, base }] }` (`rel/base` nur, wenn das Ding an einem anderen Ding liegt; `n` 1 bis 3). Jedes Objekt liegt in `<g data-id="...">` mit unsichtbarer, großer Tippfläche.
- `randomRoom(rng, { count }) -> spec`: immer überlappungsfrei und wahr, jede Sorte höchstens einmal (mit n). `variant(spec, rng) -> { spec, changes }`: zweites Bild mit 2 bis 4 Unterschieden (Farbe, Anzahl).
- `ROOMS = [{ id, en, de }]`: attic, bedroom, bathroom, living room, dining room, kitchen, hall, garden. `house({ highlight, who:{ roomId:[personOderTier] } })`, Räume als `<g data-room="...">`.
- `PEOPLE = { id:{ name, age:'child'|'adult'|'old', gender:'f'|'m', ... } }` (10 eigene Figuren, verschieden aussehend), `face(personId, { size })`.
- `TREES`: 2 Stammbäume `{ people:{ id:{ parents:[], partner } }, me }`, `family(tree, { highlight })`, `relation(tree, from, to) -> 'mum'|'dad'|'sister'|'brother'|'grandma'|'grandpa'|'aunt'|'uncle'|'cousin'|'partner'|null` (was `to` für `from` ist).

## practice.js → `VocabPractice` (Logik und Oberfläche) und css/practice.css
- `TOPICS = [{ id, title, can, icon, rule:{ text, examples:[[en,de]] } }]` in der Reihenfolge der Tabelle oben.
- `tasks(topicId, { rng, count, canSpeak }) -> Task[]`, `check({ rng, canSpeak }) -> Task[]` (14 gemischt).
  Task = `{ type:'choice'|'type'|'build'|'match'|'tap'|'dialog', topic, ask (deutsche Anweisung), svg?, text?, say?, options?, correctIndex?, answer?, accept?:[], tiles?, pairs?, target?, hint, why }`.
- `accepts(task, input)`: Groß/Klein, Apostroph-Arten, Endzeichen egal; Kurz- und Langform gelten beide (`isn't`/`is not`, `She's`/`She is`).
- `start({ host, topic|'check', state, canSpeak, speak, save, award(), openTopic(id), speakPanel, onExit }) -> stop()`.
  Ergebnis in `state.practice[topicId] = { rounds, right, total, best (Prozent), last (Tag) }`. Vokabel-Stufen und Verlauf bleiben unberührt.
- `status(state) -> [{ id, title, can, icon, best, level:'new'|'started'|'good' }]`, good ab 80 %. `suggest(state) -> topicId`.

## stories.js → `VocabStories`
- `LIST = [{ id, title, icon, level:1|2, scenes:[{ emoji, lines:[{ who?, en, de }] }], words:{ en:de }, questions:[{ type:'tf'|'choice', q, options?, answer, why }], order:[satz...] }]`, 6 Geschichten.
- `start({ host, story, state, canSpeak, speak, save, award(), onExit }) -> stop()`. `state.stories[id] = { read, best, last }`.

## planner.js → `VocabPlanner`, backup.js → `VocabBackup` (beide ohne DOM)
- test = `{ id, title, date, lessons:[], from?, goal0? }`; `from` = Starttag, `goal0` = Zahl der neuen Wörter am Starttag (Basis für Vorsprung/Rückstand; bei Änderung von Datum oder Lektionen neu gesetzt).
- `phases(test, today) -> { learnUntil, firmDay, bufferDay }`, `phaseOf(test, today) -> 'learn'|'firm'|'buffer'|'test'|'past'`.
- `testPlan(cards, test, now) -> { daysLeft, phase, total, ready, shaky, newLeft, percent, fit, today:{ fresh, checks, tasks, rounds, minutes, done }, diff (Wörter: + voraus, − offen),
  aheadDays, openLessons:[{lesson, n}], lessons:[{lesson, fresh, shaky, ready, total}], state:'done'|'ahead'|'ontrack'|'behind'|'past', schedule:[{day, phase, fresh, checks, minutes}] }`.
- `nextTest(tests, now)`, `testSession(cards, test, { now, rng, canSpeak, allCards, ahead, lesson }) -> Task[]` (eine Runde, höchstens 15 Aufgaben; neue Wörter als Task mit `probe: true`).
- `goalStatus(goal, days, now) -> { monday, done, need, reached }`, goal = `{ days, reward, weeks:{ montag:{ reached, redeemed } } }`.
- `pack(state, now) -> string`, `unpack(text) -> { ok, state, info:{ cards, days, stars, createdAt }, error }`: prüft streng, wirft nie.
- `packText(state, now, limit?) -> Promise<{ text, dropped }>` (höchstens 60.000 Zeichen, sonst fehlen die ältesten Antworten), `unpackText(text) -> Promise` wie `unpack`.
- Verlaufseinträge tragen seit v8 `src` (`train`, `hop`, `practice` oder Spiel-id), nur zum Nachsehen.

## Oberfläche
Untere Leiste ab jetzt: Start, Üben, Hüpfi, Wörter, Eltern. „Üben“ bündelt Klassenarbeit, Unit-Check, Übungen, Geschichten, Sprechen und Probe-Klausuren.
Handy zuerst (360 px breit), Tippflächen ≥ 48 px, keine Querscrolls, `prefers-reduced-motion` beachten. 
