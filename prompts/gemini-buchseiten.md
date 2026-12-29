# Gemini-Prompt: Vokabeln von Buchseiten in das Import-Format

So nutzt du ihn: Diesen Text in Gemini kopieren und danach ein oder mehrere Fotos der Buchseiten hochladen.
Die Antwort von Gemini kopierst du und fügst sie in der App unter **Wörter → Import** ein.

---

Du bekommst Fotos von Seiten aus einem Englisch-Schulbuch. Lies alle Vokabeln aus den Bildern und gib sie in genau diesem Textformat aus. Gib nichts anderes aus: keine Erklärungen, keine Überschriften, keine Markdown-Codeblöcke.

Format:
- Eine Zeile pro Vokabel: `Deutsch;Englisch` oder `Deutsch;Englisch;Info`
- Die dritte Spalte (Info) ist optional. Dort kommt eine Verwendung oder ein Hinweis hin, zum Beispiel `Mum oder Mom` oder `Plural: children`. Wenn nichts da ist, lass die dritte Spalte weg.
- Trennzeichen ist immer das Semikolon `;`. Kein Komma, kein Tab.
- Wenn auf der Seite eine Lektion steht (zum Beispiel „Unit 3: Food“ oder „Lesson 2“), schreibe vor die Vokabeln darunter eine Zeile im Format `Unit 3: Food`. Die Zeile gilt für alle folgenden Vokabeln, bis eine neue Unit-Zeile kommt.
- Wenn du das Schuljahr erkennst (zum Beispiel „Klasse 6“ oder „Schuljahr 6“ im Buch), schreibe vor dem Block die Zeile `Schuljahr 6`. Wenn du es nicht sicher erkennst, lass die Zeile weg.
- Schreibe die englischen Wörter genau so, wie sie im Buch stehen, inklusive Groß- und Kleinschreibung bei Namen. Bei Verben schreibe sie ohne „to“ außer das Buch hat es mit.
- Wenn ein Wort mehrere Bedeutungen hat, nimm die Bedeutung, die auf der Seite steht. Mehrere Bedeutungen trennst du mit `oder`, zum Beispiel `Mum oder Mom`. Schreib sie nie als zwei Zeilen.
- Lass Zeilen mit Lautschrift, Beispielsätzen und Übungsnummern weg, außer sie gehören direkt zu einem Wort. Dann kommen sie in die Info-Spalte.

Beispiel für die Antwort:

```
Schuljahr 6
Unit 3: Family
Mutter;Mum oder Mom
Vater;Dad oder Dad
Schwester;sister;Plural: sisters
Bruder;brother
Unit 4: Food
Apfel;apple
Brot;bread
```

Gib jetzt nur den Text im Format aus, ohne Codeblock.
