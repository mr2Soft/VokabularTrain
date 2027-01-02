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

Unten in der Leiste: **Start**, **Hüpfi**, **Klausur**, **Wörter**, **Eltern**.

## Heute trainieren

Der große Knopf auf der Startseite startet die Tagesrunde (etwa 12 Aufgaben, höchstens 4 neue Wörter am Tag).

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

Unter **Spiele** liegt ganz oben **🎤 Sprech-Studio**: eine Runde mit bis zu 6 Wörtern und Sätzen.

1. **Hören:** 🔊 spielt das Vorbild, 🐢 langsam.
2. **Aufnehmen:** großen Knopf antippen, sprechen, nochmal antippen (nach 8 Sekunden stoppt er selbst).
3. **Vergleichen:** Die App spielt erst das Vorbild, dann die eigene Stimme. Beides lässt sich wiederholen.
4. **Einschätzen:** „Klingt gut“, „Fast“ oder „Übe ich nochmal“ (dann kommt es am Ende nochmal).

Für jedes geübte Wort gibt es einen Stern (zählt zu den 20 Sternen am Tag aus dem freien Spiel), egal wie die
Einschätzung ausfällt. Lernstufen und Richtig/Falsch-Zähler ändern sich nicht. Beim Vorstellen neuer Wörter im
Training gibt es dafür den freiwilligen Knopf **🎤 Nachsprechen**.

Beim ersten Mal fragt das Handy nach dem Mikrofon: **Zulassen** antippen. Aufnehmen geht nur über eine sichere Adresse
(https, z. B. GitHub Pages). Ohne Mikrofon heißt es: hören, laut nachsprechen, einschätzen.
**Aufnahmen bleiben nur im Arbeitsspeicher, werden nie gespeichert und nie verschickt.**

## Spiele

- **Hüpfball:** 10 Fragen, 3 Leben, Hüpfi springt zur Antwort.
- **Üben:** wie Hüpfball, aber ohne Leben; falsche Wörter kommen öfter.
- **Paare finden, Fehler-Monster, Ballon-Alarm, Wort-Fänger, Buchstabensuppe, Hüpfi retten, Satz-Zug, Hör-Detektiv.**
  Passt ein Spiel gerade nicht (zu wenige Wörter, keine Stimme), ist es ausgegraut und nennt den Grund.

Freies Spielen ändert keine Lernstufen. Ein Fehler macht das Wort heute fällig.

Für Hüpfball und Üben lassen sich unter **Eltern → Einstellungen** der Modus (selbst prüfen, schreiben, Auswahl),
die Richtung und die Zeit pro Frage wählen.

## Hüpfi

Sterne gibt es fürs Lernen (Training 2 je richtiger Antwort, 10 für die erste Tagesrunde, freies Spiel höchstens 20 am Tag).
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

Unter **Eltern**: heute fällige Wörter, Trainingstage, wie oft laut gesprochen wurde, Wörter je Lernstufe, Antworten pro Tag und Woche, häufigste
Fehlerwörter und ein druckbarer Bericht. In den Einstellungen: Länge der Runde, Ton und **Lernfortschritt zurücksetzen**
(löscht Lernstufen, Zähler, Verlauf und die Sprech-Einschätzungen; Wörter, Hüpfi, Sterne, Kleiderschrank und Abzeichen bleiben).

Alles liegt nur im Browser dieses Geräts (`localStorage`). Wer die Browserdaten löscht, verliert den Lernstand;
die Wörter kann man vorher exportieren. Sind die gespeicherten Daten unlesbar, hebt die App eine Kopie auf und startet neu.

## Probe-Klausur

Unter **Klausur** gibt es vorgegebene Klausuren und eigene aus der Auswahl: Eintippen, Auswahl 1, 2, 3 und „Stimmt das?“.

## Technik (kurz)

- Reine Web-App ohne Build: `index.html`, `css/`, `js/`. Logik ohne Oberfläche in `core.js`, `learn.js`, `game.js`;
  Oberfläche in `app.js`, `train.js`, `games.js`; Sprechen in `speak.js`.
- Offline nach dem ersten Laden (`sw.js`, `manifest.json`).
- Tests für die Logik: `npm test`.
