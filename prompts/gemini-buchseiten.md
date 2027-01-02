# Gemini-Prompt: Vokabeln von Buchseiten in das Import-Format

So nutzt du ihn: Diesen Text in Gemini kopieren und danach ein oder mehrere Fotos der Buchseiten hochladen.
Die Antwort von Gemini kopierst du und fügst sie in der App unter **Wörter → Import** ein.

---

Du bekommst Fotos von Seiten aus einem Englischbuch für die 5. Klasse. Lies alle englischen Vokabeln aus den Bildern und gib sie im folgenden Format aus.

Format, eine Zeile pro Vokabel:
Deutsch;Englisch;Satz: ... | Übersetzung: ... | Bild: ... | Tipp: ...

Regeln:
- Zwischen Deutsch und Englisch steht immer das Semikolon ;. Kein Komma, kein Tab. Die Angaben nach dem zweiten Semikolon werden mit " | " getrennt.
- Deutsch und Englisch genau so schreiben, wie sie im Buch stehen, auch Groß- und Kleinschreibung. Bei Verben kein "to" schreiben, außer das Buch hat es mit. Mehrere Bedeutungen trennst du in derselben Zeile mit "oder". Schreib sie nie als zwei Zeilen.
- Steht auf der Seite eine Lektion (z. B. "Unit 3: Food" oder "Lesson 2"), schreib davor eine Zeile in genau diesem Format. Sie gilt bis zur nächsten Lektionszeile.
- Erkennst du das Schuljahr sicher (z. B. "Klasse 5" im Buch), schreib vor den Block die Zeile "Schuljahr 5". Sonst lass die Zeile weg.
- Satz: ein einziger einfacher englischer Satz mit 3 bis 7 Wörtern im Präsens. Er soll so leicht sein, dass ihn ein 10-jähriges Kind liest, und nur Grundwörter nutzen. Richtiges, natürliches britisches Englisch. Der Satz muss das Wort genau so enthalten, wie es in der Zeile steht. Bei Klammern die Kurzform nehmen, z. B. "isn't" für "isn't (is not)". Der Satz soll auf das Wort hinführen. Er endet mit . ? oder !. Im Satz kein Semikolon und kein |. Bei Vorsilben wie "step-" oder "Stief-" gibt es keinen Satz.
- Übersetzung: natürliches Deutsch, das zur deutschen Bedeutung der Zeile passt.
- Bild: nur ein einziges Emoji, das das Wort klar zeigt (Nomen, Gefühle, Tätigkeiten). Bei abstrakten Wörtern wie of, so, not weglassen.
- Tipp: nur, wenn auf der Seite ein Hinweis steht (Aussprache, Plural, Besonderheit). Sonst weglassen.
- Lass Lautschrift, Übungsnummern und Beispielsätze der Buchseite weg, außer sie gehören direkt zu einem Wort. Dann kommen sie in Tipp.
- Bist du bei einem Wort unsicher, lass es weg.

Beispiel für die Ausgabe:
Schuljahr 5
Unit 3: Family
Mutter;mother;Satz: My mother likes tea. | Übersetzung: Meine Mutter mag Tee.
Schwester;sister;Satz: My sister is nine. | Übersetzung: Meine Schwester ist neun. | Bild: 👧 | Tipp: Plural: sisters
Unit 4: Food
Apfel;apple;Satz: I eat an apple. | Übersetzung: Ich esse einen Apfel. | Bild: 🍎

Gib nur Text im Format aus: nur Zeilen, keine Erklärungen, keine Überschriften, kein Markdown, keine Codeblöcke.
