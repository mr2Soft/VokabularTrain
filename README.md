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

**Format:** eine Zeile pro Wort, Deutsch und Englisch mit einem Semikolon getrennt:

```
Hund;dog
Katze;cat
Ich bin müde;I am tired
```

- Leere Zeilen werden ignoriert.
- Zeilen, die mit `#` anfangen, sind Kommentare und werden ignoriert.
- Aufzählungszeichen wie `- ` am Zeilenanfang werden entfernt.
- Eine Tabulator-Taste statt `;` geht auch.
- Vokabeln, die schon da sind, werden übersprungen.
- Fehlerhafte Zeilen (kein `;` oder ein Wort fehlt) werden gemeldet, die anderen werden trotzdem importiert.

**Export:** unter **Wörter** auf **⬆️ Export: in Zwischenablage** tippen. Dann in WhatsApp einfügen und abschicken.

**Import:** den Text aus WhatsApp lang drücken, kopieren, in der App unter **Wörter** auf
**📋 Aus Zwischenablage holen** tippen (oder den Text ins Feld einfügen) und dann **⬇️ Importieren** tippen.
Falls das Holen aus der Zwischenablage nicht erlaubt ist, den Text einfach ins Feld einfügen.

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
