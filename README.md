# Vokabel-Hüpfball 🏀

Ein kleiner Englisch-Vokabeltrainer für die 5. Klasse mit einer Figur namens Hüpfi. Er läuft im Handy-Browser
und lässt sich auf Android wie eine App auf dem Startbildschirm installieren.
Alle Daten bleiben auf dem Gerät gespeichert. Die App selbst hat keine KI-Anbindung und läuft offline.
Das Lernkonzept steht in [`docs/KONZEPT.md`](docs/KONZEPT.md).

## So startest du die App

**Auf dem Handy (Android):**
1. Die Datei `index.html` über GitHub Pages öffnen oder die Dateien auf das Handy kopieren.
   Am einfachsten: Im Repo auf GitHub Pages aktivieren (Settings → Pages → Branch wählen, Ordner `/ (root)`).
   Dann öffnet sich die App über die Pages-Adresse.
2. In Chrome auf die drei Punkte oben rechts tippen → **„Zum Startbildschirm hinzufügen“** (oder „App installieren“).
3. Ab dann startet die App wie eine normale App, auch ohne Internet.

**Am Computer:** einfach `index.html` im Browser öffnen. Tests laufen mit `npm test` (Node.js 18 oder neuer).

## Die Startvokabeln

Beim ersten Start sind schon diese Wörter drin (zum Ausprobieren, sie lassen sich löschen):

| Deutsch | Englisch |
|---|---|
| ich | I |
| du | you |
| er | he |
| sie | she |
| sie | they |
| es | it |
| wir | we |
| haben | to have |
| sein | to be |
| meins | mine |
| deins | yours |
| ihrs | hers |

„sie“ steht zweimal, weil es auf Englisch „she“ (sie, weiblich) und „they“ (sie, Mehrzahl) heißt.

## Die Bereiche

Unten in der Leiste: **Start**, **Üben**, **Hüpfi**, **Wörter**, **Eltern**.

- **Start:** der Knopf „Heute trainieren“, die Woche mit Wochenziel, die nächste Klassenarbeit, ein Vorschlag
  „Passt dazu: …“, Spiele, Reise und die Wortauswahl.
- **Üben:** Klassenarbeit, Unit-Check, Übungen („Ich kann …“), Geschichten, Sprech-Studio und Probe-Klausuren.

## Klassenarbeit mit Lernplan

Die App bringt eine Arbeit schon mit: **Montag, 11. Januar 2027**, alle Wörter, die dann auf dem Handy sind. Das genaue
Datum lässt sich ändern (**Üben**, auf der Karte der Arbeit). Eine gelöschte Arbeit kommt nicht wieder. Eigene Arbeiten:
**Üben → + Klassenarbeit eintragen**.

- **Phasen:** neue Wörter lernen bis 3 Tage vorher, dann 1 Tag Festigen und 1 Tag Puffer mit Generalprobe. Ist weniger
  Zeit, fallen erst der Puffer, dann das Festigen weg.
- Solange der Plan läuft, ist der große Knopf auf dem Start die Runde für die Arbeit (höchstens 15 Aufgaben je Runde).
- **Schnell-Check:** Neue Wörter werden sofort abgefragt, mit **Weiß ich nicht**. Am nächsten Tag folgt die Kontrolle
  (Buchstaben legen, schreiben, Lücke). **Bereit** heißt: an zwei verschiedenen Tagen gewusst.
- Nach dem Tagespensum: **Vorarbeiten** oder spielen. Wer zurückliegt, sieht freundlich, was noch offen ist und in
  welcher Lektion. Ein verpasster Tag verteilt sich auf die übrigen.
- **Festigen:** schwache Wörter und die, die am längsten nicht mehr gewusst wurden, höchstens 90 am Tag. Was in den
  letzten 2 Tagen richtig war, bleibt weg. **Puffer:** nur noch der Rest (höchstens 60) und die Generalprobe. Am letzten
  Tag bleibt Verfehltes offen, bis es wieder sitzt.
- Weniger als 5 Wörter Rückstand gelten als „im Plan“.
- Die Karte unter **Üben** zeigt je Lektion neu, wackelig und bereit (antippen zum Üben), den Tagesplan und die
  **Generalprobe** (20 Wörter schreiben). Eltern sehen Stand und Tagesplan unter **Eltern**.
- Nach dem Datum wandert die Arbeit nach **Vorbei**.

## Fehlerwörter verschwinden wieder

Nach einem Fehler ist ein Wort **offen**, bis es an zwei verschiedenen Tagen danach richtig war
(„noch an 2 Tagen richtig“, „noch an 1 Tag richtig“, dann geschafft). Ein neuer Fehler beginnt von vorn.
Das gilt für die Liste unter **Eltern**, den Elternbericht, das **Fehler-Monster** und „Noch üben“ nach Hüpfball.
Die Statistik pro Tag und Woche bleibt als Verlauf stehen.

## Übungen und Geschichten

Unter **Üben** stehen die Übungen zur Unit mit ihrem Stand, der **Unit-Check** und kurze **Geschichten** zum Lesen und Anhören.

## Wochenziel

Unter **Eltern → Wochenziel** 1 bis 7 Trainingstage und eine Belohnung eintragen (oder ausschalten). Der Start zeigt
z. B. „3 von 4 Tagen“. Ist das Ziel geschafft, feiert Hüpfi einmal; die Eltern haken „Belohnung eingelöst“ ab.
Nicht geschafft: kein Vorwurf, am Montag beginnt es neu.

## Heute trainieren

Ohne Klassenarbeit startet der große Knopf auf der Startseite die Tagesrunde (etwa 12 Aufgaben, höchstens 4 neue Wörter am Tag).

- Neue Wörter werden erst gezeigt (Bild, Beispielsatz) und kurz danach abgefragt.
- Die Aufgaben werden mit der Lernstufe schwerer: auswählen, hören, Buchstaben legen, Lücke füllen, Satz bauen, schreiben.
- Keine Leben, keine Zeit. Nach einem Fehler zeigt die App die Lösung, wartet auf **Weiter** und fragt das Wort später nochmal.
- Bei einem Tippfehler gibt es einen zweiten Versuch.
- Jede Antwort wird sofort gespeichert. Wer mittendrin aufhört, verliert nichts.
- Ein richtig beantwortetes Wort kommt nach 1, 3, 7, 16 und 35 Tagen wieder.
- Ist die Runde geschafft, gibt es **Extra-Runde** oder die restlichen fälligen Wörter.

Unter der Runde: **Reise** (jede Lektion ist eine Station, Antippen trainiert genau diese Lektion) und
**Welche Wörter?** (Auswahl nach Schuljahr und Lektion; sie gilt für Training, Spiele und Klausur, nicht für die Reise).

Vorlesen nutzt die englische Stimme des Geräts. Gibt es keine, läuft alles ohne Ton weiter.

## Sprechen mit Selbstkontrolle

Unter **Üben** (und auf dem Start ganz oben bei den Spielen) liegt das **🎤 Sprech-Studio**: eine Runde mit bis zu 6 Wörtern und Sätzen.

1. **Hören:** 🔊 spielt das Vorbild, 🐢 langsam.
2. **Aufnehmen:** großen Knopf antippen, sprechen, nochmal antippen (nach 8 Sekunden stoppt er selbst).
3. **Vergleichen:** Die App spielt erst das Vorbild, dann die eigene Stimme. Beides lässt sich wiederholen.
4. **Einschätzen:** „Klingt gut“, „Fast“ oder „Übe ich nochmal“ (dann kommt es am Ende nochmal).

Für jedes geübte Wort gibt es einen Stern (zählt zu den 40 Sternen am Tag aus dem freien Spiel), egal wie die
Einschätzung ausfällt. Lernstufen und Richtig/Falsch-Zähler ändern sich nicht. Beim Vorstellen neuer Wörter im
Training gibt es dafür den freiwilligen Knopf **🎤 Nachsprechen**.

Beim ersten Mal fragt das Handy nach dem Mikrofon: **Zulassen** antippen. Aufnehmen geht nur über eine sichere Adresse
(https, z. B. GitHub Pages). Ohne Mikrofon heißt es: hören, laut nachsprechen, einschätzen.
**Aufnahmen bleiben nur im Arbeitsspeicher, werden nie gespeichert und nie verschickt.**

## Spiele

- **Hüpfball:** 10 Fragen, 3 Leben, Hüpfi springt zur Antwort.
- **Üben:** wie Hüpfball, aber ohne Leben; falsche Wörter kommen öfter.
- **Paare finden** ist das klassische Memory mit 20 Karten: Deutsch ist orange, Englisch blau. Es gibt Sterne, zählt aber nie als Vokabelfehler.
- **Karten zuordnen:** oben offene Karten, unten verdeckte in der anderen Sprache. Umdrehen und zuordnen, das zählt für den Lernstand.
- **Fehler-Monster, Ballon-Alarm, Wort-Fänger, Buchstabensuppe, Hüpfi retten, Satz-Zug, Hör-Detektiv.**
  Passt ein Spiel gerade nicht (zu wenige Wörter, keine Stimme), ist es ausgegraut und nennt den Grund.

Freies Spielen ändert keine Lernstufen. Ein Fehler macht das Wort heute fällig.

Für Hüpfball und Üben lassen sich unter **Eltern → Einstellungen** der Modus (selbst prüfen, schreiben, Auswahl),
die Richtung und die Zeit pro Frage wählen.

## Hüpfi

Sterne gibt es fürs Lernen (Training 2 je richtiger Antwort, 10 für die erste Tagesrunde, freies Spiel höchstens 40 am Tag).
Mit allen verdienten Sternen entwickelt sich Hüpfi in sechs Stufen. Unter **Hüpfi** kann man den Namen ändern,
Farben, Hüte, Extras und Welten kaufen und die Abzeichen ansehen. Nichts geht verloren, wenn man einen Tag aussetzt.

## Wörter eingeben, Import und Export

Unter **Wörter** lässt sich ein Wort einzeln hinzufügen; gelöscht wird mit 🗑. Beim Import gilt eine Zeile pro Wort:
`Deutsch;Englisch`, dazu wahlweise eine dritte Spalte mit Angaben, getrennt durch ` | `:

```
Schuljahr 5
Unit 3: Pets
der Hund;dog;Satz: My dog is funny. | Übersetzung: Mein Hund ist lustig. | Bild: 🐶 | Tipp: kurzes o
die Katze;cat
```

- `Schuljahr 5` und `Unit 3` (oder `Lektion 3`) gelten für alle Zeilen darunter.
- Leere Zeilen und Zeilen mit `#` werden ignoriert, Aufzählungszeichen entfernt, ein Tabulator statt `;` geht auch.
- Aus dem Satz macht die App Lückenaufgaben und „Satz bauen“.
- Vorhandene Wörter werden nicht doppelt angelegt, sondern um Satz und Bild ergänzt. Der Lernstand bleibt.
- Text einfügen, ins Feld schreiben oder eine **Textdatei** wählen. **Prüfen** zeigt, was passiert, **Aufnehmen** speichert.

**Export:** alle Vokabeln, ein Schuljahr oder eine Lektion in die Zwischenablage. Der Text lässt sich wieder importieren.

## Mit einem KI-Bot vorbereiten (z. B. Gemini)

1. Unter **Wörter** den Auftrag kopieren: **Auftrag für Buchfotos** (dann die Fotos im Bot dazulegen) oder
   **Meine Wörter ergänzen lassen** (vorher die Lektion wählen; es gehen bis zu 40 Wörter ohne Satz mit).
2. Im Bot einfügen, die Antwort kopieren.
3. In der App unter **Import** einfügen, **Prüfen**, **Aufnehmen**. Sätze kurz gegenlesen: Bots machen Fehler.

## Vorbereitete Sets aus dem Repo aufs Handy bringen

- Neue Wortlisten: in [`js/bundles.js`](js/bundles.js) einen Eintrag mit **neuer `id`** anhängen.
- Sätze und Bilder zu vorhandenen Wörtern: in [`js/extras.js`](js/extras.js) einen Eintrag mit **neuer `id`** anhängen.
  Extras ergänzen nur, was fehlt, und legen keine Wörter an.
- In [`sw.js`](sw.js) die Nummer von `CACHE` erhöhen, sonst behält das Handy die alten Dateien.
- Veröffentlichen (GitHub Pages). Die App einmal mit Netz öffnen, schließen und erneut öffnen.

Jede `id` wird auf einem Gerät genau einmal übernommen. Gelöschte Wörter kommen dadurch nicht zurück.

## Für Eltern

Unter **Eltern**: heute fällige Wörter, Trainingstage, wie oft laut gesprochen wurde, Wörter je Lernstufe, Antworten pro Tag und Woche, die noch offenen
Fehlerwörter und ein druckbarer Bericht. In den Einstellungen: Länge der Runde, Ton und **Lernfortschritt zurücksetzen**
(löscht Lernstufen, Zähler, Verlauf, Sprech-Einschätzungen sowie den Stand der Übungen und Geschichten;
Wörter, Klassenarbeiten, Wochenziel, Hüpfi, Sterne, Kleiderschrank und Abzeichen bleiben).
Dort stehen auch die Übungen als „Ich kann …“ und die gelesenen Geschichten.

Alles liegt nur im Browser dieses Geräts (`localStorage`). Wer die Browserdaten löscht, verliert den Lernstand;
deshalb ab und zu sichern. Sind die gespeicherten Daten unlesbar, hebt die App eine Kopie auf und startet neu.

## Lernstand sichern und zurückholen

Unter **Eltern → Sicherung**:

- **Sichern** lädt `vokabeltrainer-sicherung-JJJJ-MM-TT.json` herunter (Wörter, Lernstand, Figur, Arbeiten, Wochenziel).
  **Teilen** erscheint, wenn das Handy Dateien teilen kann (manche nur als `.json.txt`; auch die lässt sich zurückholen).
- **Zurückholen** zeigt erst, was in der Datei steckt (Datum, Wörter, Trainingstage, Sterne), neben dem jetzigen Stand.
  Nach der Bestätigung hebt die App den alten Stand auf; **Rückgängig** holt ihn wieder.
- **Spielstand kopieren** legt alles als Text in die Zwischenablage, zum Beispiel für WhatsApp. **Spielstand einfügen** liest so eine
  Nachricht auf einem anderen Gerät ein: erst der Vergleich, dann die Bestätigung, auch hier mit **Rückgängig**.
  Der Text enthält den ganzen Lernstand, also nur an Personen schicken, die ihn sehen dürfen.
- Ist die letzte Sicherung älter als 14 Tage, erinnert die App freundlich.

## Probe-Klausur

Unter **Üben → Probe-Klausuren** gibt es vorgegebene Klausuren und eigene aus der Auswahl: Eintippen, Auswahl 1, 2, 3 und „Stimmt das?“.

## Technik (kurz)

- Reine Web-App ohne Build: `index.html`, `css/`, `js/`. Logik ohne Oberfläche in `core.js`, `learn.js`, `game.js`,
  `planner.js`, `backup.js`; mitgelieferte Arbeiten in `plans.js`; Oberfläche in `app.js`, `train.js`, `games.js`; Sprechen in `speak.js`; Zeichnungen,
  Übungen und Geschichten in `scene.js`, `practice.js`, `stories.js`.
- Offline nach dem ersten Laden (`sw.js`, `manifest.json`).
- Tests für die Logik: `npm test`.
