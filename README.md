# Vokabel-Hüpfball 🏀

Ein kleiner Englisch-Vokabeltrainer mit einem Hüpfball. Er läuft im Handy-Browser
und lässt sich auf Android wie eine App auf dem Startbildschirm installieren.
Alle Daten bleiben auf dem Gerät gespeichert.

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

## Vokabeln eingeben

Unter **Wörter** gibt es zwei Felder: Deutsch und Englisch. Mit **+ Hinzufügen** wird die Vokabel gespeichert.
Gelöscht wird mit dem 🗑-Symbol.

## Import und Export (WhatsApp-tauglich)

**Format:** eine Zeile pro Wort: `Deutsch;Englisch` oder `Deutsch;Englisch;Info`. Die Info-Spalte ist optional.

```
Schuljahr 6
Unit 3: Family
Mutter;Mum oder Mom
Vater;Dad;Kosename: Daddy
Schwester;sister
Unit 4: Food
Apfel;apple
```

Steuerzeilen:
- `Schuljahr 1` bis `Schuljahr 13`: gilt für alle Zeilen darunter (alternativ im Import-Feld ein Schuljahr für alles wählen).
- `Unit xxx` (oder `Lektion xxx`): Lektion, gilt für alle Zeilen darunter. Der Text nach „Unit“ wird als Lektion übernommen, z. B. `Unit 3: Family` → Lektion `3: Family`.

Weitere Regeln:
- Leere Zeilen werden ignoriert, Zeilen mit `#` am Anfang sind Kommentare.
- Aufzählungszeichen wie `- ` am Zeilenanfang werden entfernt.
- Ein Tabulator statt `;` geht auch.
- Vokabeln, die schon da sind, werden übersprungen.
- Fehlerhafte Zeilen werden gemeldet, die anderen werden trotzdem importiert.

**Import:**
1. Text aus WhatsApp kopieren, in der App unter **Wörter** → **📋 Aus Zwischenablage holen** tippen (oder den Text ins Feld einfügen). Falls das nicht erlaubt ist, lange ins Feld drücken und „Einfügen“ wählen.
2. Optional oben ein Schuljahr wählen, falls die Liste keine `Schuljahr`-Zeile hat.
3. **Prüfen** tippen. Die App zeigt, wie viele Vokabeln gefunden wurden, nach Schuljahr und Lektion sortiert.
4. **OK, aufnehmen** speichert sie, **Abbruch** verwirft alles.

**Export:** unter **Wörter** wählen, was exportiert werden soll: alle Vokabeln, ein Schuljahr oder eine Lektion. Dann **In Zwischenablage kopieren**. Der Text hat dieselben Steuerzeilen und lässt sich direkt wieder importieren.

**Vokabeln von Buchseiten mit Gemini:** Der fertige Prompt steht in [`prompts/gemini-buchseiten.md`](prompts/gemini-buchseiten.md). Er erzeugt genau dieses Format.

## Auswahl vor dem Spiel: Schuljahr und Lektion

Auf der Startseite kann man auswählen, welche Vokabeln abgefragt werden:
- **Schuljahr:** ein oder mehrere Schuljahre antippen, **Alle** wählt alle aus. „ohne“ sind Vokabeln ohne Schuljahr.
- **Lektion:** mehrere Lektionen antippen, **Alle** wählt alle aus.

Die Auswahl wird gemerkt. Beim nächsten Öffnen ist sie wieder so eingestellt. Neue Lektionen werden automatisch mit ausgewählt.

## Spielen oder Üben

- **▶ Spielen:** Eine Runde mit 3 Leben. Die Vokabeln werden je nach Stärke abgefragt.
- **📚 Üben:** Keine Leben. Vokabeln, die falsch waren, kommen deutlich öfter, damit sie sich festigen. Nutze das für eine Lektion vor der Klassenarbeit.

## Die Spielmodi (unter ⚙️ Einstellungen)

- **A · Selbst prüfen (ohne Rechtschreibung):** Das Wort wird gezeigt. Antwort sagen oder denken,
  dann „Antwort zeigen“ tippen und selbst entscheiden: ✓ Richtig oder ✗ Falsch.
- **B · Schreiben (mit Rechtschreibung):** Die Antwort genau so eintippen, wie sie auf der Karte steht.
  Groß- und Kleinschreibung sind egal, Leerzeichen am Rand auch.
- **C · Hüpfball mit Auswahl 1, 2, 3 (Standard):** Drei Antworten stehen links, in der Mitte und rechts.
  Den Hüpfball zur richtigen Antwort springen lassen. Richtig: Der Ball jubelt. Falsch: Der Ball
  rutscht ab und ein Leben geht verloren.

**Richtung:** Deutsch → Englisch, Englisch → Deutsch oder gemischt.

**Zeit pro Frage:** keine Zeit, 5 Sekunden (Speed) oder 10 Sekunden. Läuft die Zeit ab, zählt das als falsch.

## So wird gespielt

- Eine Runde hat **10 Fragen**.
- Du hast **3 Leben** (❤️). Jede falsche Antwort kostet ein Leben. Sind alle weg, ist es **Game Over**.
- Vokabeln, die du oft richtig hast, kommen **seltener**. Vokabeln, die du falsch hast, kommen **häufiger**.
- Am Ende steht die Auswertung:
  - 🌟 **Kann ich**: Die Vokabeln, die sicher sitzen.
  - 💪 **Noch üben**: Die Vokabeln, die noch nicht sitzen.
  - 🌱 **Übe ich gerade**: Dazwischen.

Mit **Fortschritt zurücksetzen** in den Einstellungen fängt die Auswertung von vorne an. Die Vokabeln bleiben dabei erhalten.

## Technik (kurz)

- Reine Web-App: `index.html`, `js/core.js` (Logik: Auswahl, Prüfung, Import/Export), `js/app.js` (Oberfläche).
- Funktioniert offline, sobald sie einmal geladen wurde (`sw.js`, `manifest.json`).
- Speicherung im Browser des Geräts (`localStorage`).
- Tests für die Logik: `npm test`.

## Auswertung für die Eltern

Unter **📊** steht die Auswertung: Antworten pro Tag und pro Woche (Anzahl, richtig, falsch, Quote) und die **Top-Fehlerwörter** (die am häufigsten falsch beantworteten Vokabeln).
Mit **📄 Bericht für die Eltern öffnen** öffnet sich eine druckbare Seite, die man über das Browser-Menü drucken oder speichern kann.
Jede Antwort wird mit Zeitpunkt auf dem Gerät gespeichert. Ältere Vokabeln bleiben unverändert; der Verlauf beginnt mit dieser Version. „Fortschritt zurücksetzen“ löscht auch den Verlauf.

## Probe-Klausur

Unter **📝** erstellt die App eine Probe-Klausur aus den Vokabeln. Es gibt nur Vokabelabfragen: Eintippen, Auswahl 1, 2, 3 und „Stimmt das?“.
Die Auswahl (Schuljahr und Lektion) kommt von der Startseite. Nach dem Auswerten zeigt die App das Ergebnis, und die Druckansicht hat einen Lösungsteil.
