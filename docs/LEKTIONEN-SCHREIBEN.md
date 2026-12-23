# Lektionen schreiben

Anleitung für neue Lektionen im HTML- und CSS-Kurs. Gilt für Menschen und für Claude-Sessions bzw. Subagents.
Referenzlektion: [`src/content/lessons/css/box-model.mdx`](../src/content/lessons/css/box-model.mdx).

## Zielgruppe und Ton

- Leser: erfahrene Angular-/React-Entwickler, die Grundlagen auffrischen, Lücken schließen und sich auf Frontend-Interviews vorbereiten.
- Technisch korrekt und tief, aber einfach formuliert. Kurze Sätze, „du“, Deutsch. Fachbegriffe beim ersten Auftreten erklären.
- Nicht kindlich, keine Werbesprache, keine Füllsätze.
- Code-Bezeichner englisch, Kommentare im Code deutsch.

## Fakten und Quellen

- **Nichts erfinden.** Jede technische Aussage muss aus MDN, WHATWG, W3C/CSSWG, web.dev, Baseline oder offizieller Browser-/Framework-Doku stammen. Vor dem Schreiben nachlesen, nicht aus dem Gedächtnis.
- Keine erfundenen Messwerte, Browser-Prozente oder Interview-Statistiken. „Interviewrelevant“ ist eine Einschätzung, keine Statistik.
- Unterscheiden und kenntlich machen: Standard („laut Spezifikation“), Browser-Support („laut MDN/Baseline“), verbreitete Best Practice, eigene Empfehlung, vereinfachtes Modell.
- Experimentelle Features oder solche mit eingeschränktem Support ausdrücklich so nennen (Callout `achtung`), mit Datum der Prüfung.
- Simulationen (z.B. Lade-Timeline, Rendering-Pipeline) als Simulation kennzeichnen. Gemessene Werte (`getComputedStyle`, `offsetWidth`) als im Browser gemessen.
- Quellen im Frontmatter unter `sources`, mit sprechendem Titel („MDN: box-sizing“).

## Dateien

| Was | Wo |
|---|---|
| Lektion | `src/content/lessons/<thema>/<slug>.mdx`, slug muss im Kursplan stehen |
| Kursplan (Titel, Priorität, Reihenfolge) | `src/data/curriculum/<thema>.ts` |
| Demos/Playgrounds | `src/components/react/demos/<thema>/<Name>.tsx` (`'use client'`) |
| Demo-Styles (falls nötig) | `src/styles/demos/<thema>.css`, in der Demo importiert |

Eine Lektion gilt als **verfügbar**, sobald ihre MDX-Datei existiert. Deshalb nur vollständige Lektionen anlegen, keine Platzhalter.

## Aufbau einer Lektion

Im MDX-Text (H2-Überschriften erscheinen im Inhaltsverzeichnis):

1. `## Kurz gesagt`: 2–4 Absätze. Was ist es, welches Problem löst es.
2. Technische Erklärung: Wie und warum arbeitet der Browser so (Parser, Kaskade, Layout, Rendering). Gern mehrere H2.
3. Visualisierung: SVG, das etwas erklärt (Beschriftung, `role="img"`, `<title>`). Helle Fläche `.box-figure`, damit die Farben in beiden Schemata funktionieren.
4. Codebeispiele: ```` ```css ```` (Kopier-Button kommt automatisch) und `<CodeCompare>` für Schlecht/Gut.
5. Playground (wenn das Thema davon lebt): `<div className="not-prose demo-island" data-pagefind-ignore><MeinPlayground /></div>`.
6. `## Typische Fehler` und/oder Best Practices.

Im Frontmatter (wird automatisch unter dem Text gerendert, in dieser Reihenfolge):

- `interview`: 4–6 Fragen, gemischte `kind` (Definition, Vergleich, Zusammenhang, Codeanalyse, Vorhersage, Debugging, Architektur) und `level` (leicht, mittel, schwer). Jede mit `short` (Antwort für ein Gespräch, 1–3 Sätze), `detail` (Hintergrund), optional `code`, `example`, `pitfalls`.
- `exercises`: 2–3 Übungen mit `task`, `start` (Code), `goal`, optional `hint`, `solution` (Code) und `explanation`.
- `quiz`: 5–7 Fragen. Einfachauswahl (`answer: 1`), Mehrfachauswahl (`answer: [0, 2]`), `kind: Richtig oder falsch` (Optionen „Richtig“/„Falsch“), `kind: Vorhersage`, `kind: Fehlersuche` (mit `code`). Jede mit `explanation`.
- `cheatsheet` (Merksätze), `terms` (Fachbegriffe), `related` (IDs wie `css/display`, dürfen geplant sein), `sources`.

Texte in diesen Feldern sind Mini-Markdown: Absätze, `- ` Listen, `` `code` ``, `**fett**`, `*kursiv*`, `[Link](/css/box-model/)`. Kein HTML.

## YAML-Fallen

- Werte mit `: ` (z.B. `width: 100%`) oder am Anfang mit `` ` ``, `*`, `[`, `{`, `'` immer in einfache Anführungszeichen setzen. Einfaches Anführungszeichen im Text verdoppeln (`''`).
- Quiz-Optionen, die nur aus einer Zahl bestehen (`1.5`, `20`), oder `true`/`false`/`ja`/`nein` ebenfalls quoten: YAML macht sonst eine Zahl oder einen Wahrheitswert daraus, und die Prüfung schlägt fehl.
- Links im Text auf Lektionen, die es noch nicht gibt, sind erlaubt: Sie erscheinen als Text mit „geplant“ und werden automatisch zum Link, sobald die Lektion existiert.
- Mehrzeilige Texte mit `|` als Block schreiben.
- Neue `.mdx`-Datei bei laufendem Dev-Server: einmal `node scripts/gen-lesson-routes.mjs` ausführen, sonst gibt es für die Lektion noch keine Route (404).
- Prüfen: `npm run check` und Seite im Dev-Server öffnen. Ungültiges Frontmatter bricht mit klarer Meldung ab.

## Playgrounds

Bausteine in `src/components/playground/`:

- **`MiniPlayground`** (für alle neuen Demos): kompakter Rahmen mit Titel, einem Satz Aufgabe, 1–3 Reglern, Vorschau und einem kurzen Ergebnis. Messwerte, Code und längere Erklärung sind zugeklappt (`details`). Dazu `Facts` (Liste „Name: Wert“), `MiniCode` und `MiniViews` (zwei Ansichten am selben Platz). Muster: `demos/css/RenderTreeDemos.tsx`.
- **`MiniGoodBad`** (Schlecht/Gut-Vergleich, vor allem Accessibility): `MiniPlayground` mit Umschalter und kurzem Fazit je Variante. Dazu `AnnounceBox` mit `useAnnounceLog` (ungefähre Ansage), `TreeBox`, `KeyButtons` (Tab, Enter). Braucht eine Demo auch Leertaste, Esc, Pfeile, Pos1 oder Ende: `DemoKeys` (oder `KeyStage` mit Rahmen) in `playground/DemoKeys.tsx`. In modalen Dialogen kommen die Tasten mit `inside` noch einmal nach innen, außen sind sie gesperrt. Muster: `demos/aria/DisclosureDemo.tsx`.
- `Playground` (älterer, langer Rahmen, nur noch in bestehenden Demos): Aufgabe, Reglern, Vorschau, „Vom Browser berechnet“, „Was passiert gerade?“, aktuellem Code, Zurücksetzen und Kopieren.
- `Slider`, `Select`, `Segmented`, `Toggle`: native Formularelemente.
- `LivePreview`: iframe mit `sandbox="allow-same-origin"` ohne `allow-scripts`. Eingegebenes HTML kann kein JavaScript ausführen, keine Formulare abschicken und keine anderen Fenster oder die Hauptseite navigieren. Das iframe selbst darf laut Spezifikation aber navigieren (Klick auf einen Link). Demos mit Links rufen deshalb `preventDefault()` auf Klicks auf `a[href]` auf. Die Seite liest über `onRender(doc)` Werte aus der Vorschau.
- `CodeView`: Code mit Hervorhebung und Kopieren für Code, der sich live ändert.

Regeln: Eine Kernaussage pro Demo. Schalter und Ergebnis passen bei 375 px Breite zusammen auf einen Bildschirm: höchstens 640 px hoch, in jedem Zustand. Lieber zwei bis vier kleine Demos direkt an der passenden Textstelle als eine große am Ende. Echtes HTML/CSS statt nachgebauter Bilder. Alles per Tastatur bedienbar. Jede Taste, die eine Demo verlangt, gibt es auch als Knopf zum Antippen, denn Handys haben kein Tab. Bewegung nur hinter `prefers-reduced-motion: no-preference`. Auf 375px Breite testen.

### Wie viel testen?

Messwerte und Erklärtext müssen zusammenpassen. Dafür reicht eine **gezielte Auswahl von höchstens etwa 150 Fällen**, nicht jede Kombination aller Regler:

- jeder Regler einmal in jedem Wert (Rest auf Standard),
- jeder Fall, den der Text oder ein Quiz ausdrücklich behauptet,
- die Grenzfälle und Fallen, um die es in der Lektion geht,
- einige zufällige Mischkombinationen.

Dazu einmal Desktop und einmal 375px. Mehr Kombinationen finden kaum zusätzliche Fehler, kosten aber viel Zeit.

### MDX-Fallen

- Eine nackte URL im Text eines SVG (`<text>`) macht remark-gfm zum Link. axe meldet dann `nested-interactive`. Schreib sie als `{'https://…'}`.
- Weiche Trennzeichen in JSX als `&shy;` schreiben, nie als unsichtbares Zeichen.
- Code in Template-Literalen (`<CodeCompare bad={`…`} />`) normal eingerückt schreiben. MDX würde bis zu zwei Leerzeichen pro Zeile entfernen, das Plugin `src/mdx/remark-keep-expression-indent.mjs` stellt sie wieder her. Nicht von Hand ausgleichen.
- `LivePreview` fügt HTML per `innerHTML` ein: Declarative Shadow DOM funktioniert dort nicht (Beispiel für ein eigenes iframe: `ScopingDemos`).
- Links auf Lektionen in TSX-Komponenten mit `import Link from 'next/link'` schreiben, nie als `<a href="/css/…">`. Sonst fehlt auf GitHub Pages der basePath `/code-learning`. (In MDX erledigt das `MdxLink` automatisch.)

## Fertig heißt

- [ ] Alle Abschnitte oben vorhanden, Quellen geprüft.
- [ ] Playground/Demo funktioniert mit Maus, Tastatur und auf dem Handy.
- [ ] Hell und dunkel geprüft, axe ohne Verstöße.
- [ ] `npm run check` und `npm run build` laufen durch.
- [ ] Status in `docs/FORTSCHRITT.md` nachgetragen.
