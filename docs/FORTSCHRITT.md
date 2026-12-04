# Fortschritt: HTML- und CSS-Kurse

Arbeitsstand für die Erweiterung „HTML- und CSS-Kurse“. Wird nach jedem Arbeitsschritt aktualisiert, damit eine neue Session nahtlos weitermachen kann.
Welche Lektionen fertig sind, zeigt immer aktuell: `npm run status`.

Letzte Aktualisierung: 3. Dezember 2026

## Stand

| Schritt | Status |
|---|---|
| 1. Bestehendes Projekt analysieren | erledigt |
| 2. Kursübersicht (Kategorien, Lektionen, Prioritäten) | erledigt: `src/data/curriculum/html.ts` (8 Kategorien, 42 Lektionen), `css.ts` (12 Kategorien, 76 Lektionen) |
| 3. HTML & CSS in zwei Themen trennen | erledigt |
| 4. Drei bestehende Lektionen nach CSS migrieren | erledigt (Inhalte, Demos, Fortschritt) und auf die volle Struktur gebracht |
| 5. Lektionsstruktur definieren | erledigt: Schema in `src/lib/content.ts`, Anleitung in `docs/LEKTIONEN-SCHREIBEN.md` |
| 6. Generische Lernkomponenten | erledigt (Liste unten) |
| 7. Inhalte nach Kategorien | laufend: 41 CSS- und 24 HTML-Lektionen in voller Struktur. Komplett: CSS Grundlagen, CSS Selektoren/Kaskade, CSS Positionierung, HTML Grundlagen, HTML Formulare |
| 8. Interaktive Demos | Playgrounds: CSS-Fehler im CSSOM, Box Model, Spezifität, Kaskade, Selektor-Tester, Vererbung, Pseudoklassen, :is()/:where(), display, Margin Collapsing, Einheiten, intrinsische Größen, Overflow/Umbruch, Vom Byte zum Bild, HTML-Parsing, Semantik, Dokumentaufbau, Attribut vs. Property, Content-Modelle, Zeichenreferenzen, Normal Flow/BFC, Containing-Block-Finder, Sticky, Stacking Context, Float/Clear, Verstecken, Formular-Übermittlung, Input-Typen, Labels/fieldset, Auswahlfelder, Constraint Validation, FormData-Inspektor, Flex-Achsen, Flex-Rechner, Flex-Mindestgröße, Grid explizit/implizit, Track-Größen-Rechner, auto-fit/auto-fill. Dazu die älteren Demos (Container Queries, :has(), Layer) |
| 9. Interviewfragen, Übungen, Wissenstests | in allen fertigen HTML-/CSS-Lektionen vollständig |
| 10.–12. Review, Tests, Build | laufend je Lektion |

## Lektionen

Fertig in voller Struktur (Text, Grafik, Codebeispiele, Interviewfragen, Übungen, Wissenstest, Zusammenfassung, Quellen):

| Lektion | Playground / Demo |
|---|---|
| `css/box-model` | Box-Model-Playground: box-sizing, display, Größen, gemessene Werte, DevTools-Schema |
| `css/spezifitaet` | Spezifitätsrechner: drei Selektoren gegeneinander, Reihenfolge tauschen, Inline-Style; Rechner mit 49 Testfällen gegen Spec/MDN geprüft |
| `css/kaskade` | Kaskaden-Playground: !important, Layer, Selektor, Reihenfolge, style-Attribut; zeigt das entscheidende Kriterium |
| `css/selektoren` | Selektor-Tester: 22 Beispiele oder eigener Selektor (vor dem Einfügen mit querySelectorAll geprüft), Treffer markiert und gezählt, „von rechts nach links gelesen“ |
| `css/vererbung` | Vererbungs-Playground: 9 Eigenschaften × inherit/initial/unset/revert/revert-layer, Werte von Eltern und Kindern (inkl. button/input), Herkunft jedes Werts; 25 Kombinationen nachgemessen |
| `css/display` | display-Playground: 8 Werte, Größe, vertikales Padding/Margin, vertical-align, Leerraum zwischen inline-blocks, Lücke unter Bildern |
| `css/margin-collapsing` | Drei Fälle (Geschwister, Eltern/Kind, leerer Block) mit allem, was Collapsing verhindert; gemessener Abstand gegen die Regel in 1.536 Kombinationen geprüft |
| `css/einheiten` | Einheiten-Vergleich: px, em, rem, %, vw, ch nebeneinander, Root- und Eltern-Schriftgröße, Verschachtelung (em-Aufschaukeln), Breite der Vorschau |
| `css/pseudoklassen-pseudoelemente` | Drei Teile: Struktur (An+B-Formel mit Positionstabelle, `of S`, nth-child vs. nth-of-type), Pseudoelemente (gemessen mit getComputedStyle), Zustände (echte Eingaben, :focus-visible, :user-invalid) |
| `css/is-where-not` | Gleiche Argumente als Liste, `:is()`, `:where()`, `:not()`; Spezifität berechnet und gegen die gemessene Farbe geprüft (75 Kombinationen) |
| `css/intrinsische-groessen` | min-/max-/fit-content gemessen, min-/max-width-Rangfolge Schritt für Schritt, `min-width: auto` in Flexbox, overflow-wrap |
| `html/dokumentaufbau` | Dokument-Baukasten: DOCTYPE-Varianten → Modus (gemessen in eigenem Blob-iframe, da srcdoc nie im Quirks-Modus läuft), ergänzte Elemente, Position von meta charset in Bytes |
| `html/elemente-attribute` | Attribut vs. Property an sechs Beispielen (value/defaultValue, checked, `disabled="false"`, href, dataset, hidden/until-found), mit React-/Angular-Bezug |
| `css/syntax-einbindung` | Fehlerhaftes CSS eingeben: der Browser zeigt im CSSOM, welche Regeln und Deklarationen überleben; 12 Beispiele, jedes gegen das CSSOM geprüft |
| `css/overflow-umbruch` | overflow (auch je Achse), text-overflow, line-clamp, white-space, overflow-wrap, word-break, hyphens; Erklärung nur aus Messwerten, ca. 2.700 Kombinationen geprüft |
| `html/html-im-browser` | „Vom Byte zum Bild“: Schritte des Rendering-Wegs für 7 Beispiele; DOM, CSSOM, Render-Baum und Boxen gemessen, Reihenfolge als Modell gekennzeichnet |
| `html/content-modelle` | „Darf das da rein?“: 13 × 13 Eltern/Kind-Kombinationen, Urteil laut Standard gegen das, was der Parser baut (alle 169 geparst) |
| `html/entities` | Zeichenreferenzen parsen (Text- und Attributkontext), Codepoints, Serialisierung, Escape-Rechner |
| `css/has-selektor` | :has()-Demo (Karte mit/ohne Bild, Auswahl, Fehlermeldung) |
| `css/cascade-layers` | Layer-Demo (Reihenfolge der Layer umschalten) |
| `css/container-queries` | Container-Query-Demo (Breite per Regler) |
| `html/parsing-dom` | Parser-Playground: 12 Beispiele + eigene Eingabe, DOM-Baum, Serialisierung, Quirks/Standards |
| `html/semantik` | Div-Suppe vs. semantisch: gleiche Optik, was Programme herauslesen |
| `css/normal-flow` | „Was nimmt das Element aus dem Fluss?“: float, position, display, Formatting Context des Containers, eigener BFC, writing-mode; 1.200 Kombinationen gegen die Messung geprüft |
| `css/position` | Containing-Block-Finder: 5 position-Werte, Insets/Breite in %, transform/filter/contain/will-change auf zwei Vorfahren; Erkennung gegen gemessene Lage in 2.048 Kombinationen geprüft, offsetParent zum Vergleich |
| `css/sticky` | „Warum klebt es nicht?“: Scroll-Container in der Vorschau, top, overflow auf einem Vorfahren, zu kurzer Elternblock, align-items, Tabellenkopf; 672 Prüfungen über Scrollpositionen |
| `css/stacking-context` | Header/Dropdown/Card/Modal mit allen Auslösern, eigener Stacking-Context-Baum gegen `elementsFromPoint` in ca. 3.900 Kombinationen geprüft, Top Layer per Popover |
| `css/float-clear` | Float, zweiter Float, clear, Container-Fix (overflow, flow-root, Clearfix), shape-outside; Zeilenboxen per Range gemessen, 1.280 Kombinationen geprüft |
| `html/formular-grundlagen` | „Was schickt dieses Formular?“: method, action, enctype, Submitter mit formmethod/formaction; Request-Zeile und Body berechnet, Grund für jedes fehlende Feld; 81 Kombinationen geprüft |
| `html/input-typen` | 17 Typen plus unbekannter Typ, Testwerte und Presets: Sanitization, valueAsNumber/valueAsDate, Validity-Flags, inputmode/enterkeyhint reflektiert; gegen ein Referenz-Input geprüft |
| `html/labels-gruppen` | Sieben Label-Fälle mit `label.control` und `.labels`, Label-Klick protokolliert; fieldset disabled mit Ausnahme der ersten legend; min-inline-size-Falle |
| `html/auswahlfelder` | Checkbox (value „on“, indeterminate), Radio-Gruppen (Gruppe, required, Tastatur), select (Platzhalter-Option, multiple); FormData live; über 300 Prüfungen |
| `html/validierung` | Constraint Validation live: alle ValidityState-Flags, willValidate, Pseudoklassen, setCustomValidity, novalidate, disabled/readonly; 1.656 Kombinationen geprüft |
| `html/formdata-buttons` | FormData-Inspektor: Submitter inkl. Fehlerfälle, Duplikate, getAll, Object.fromEntries-Falle, URLSearchParams, Content-Type per `new Request`, reset; 256 Kombinationen |
| `html/seitenstruktur` | Seitengerüst-Baukasten: header/footer/aside an verschiedenen Orten, section-Namen, ein oder zwei main, search, Angular-Host-Elemente; eigene HTML-AAM-Tabelle gegen a11y.ts; 69 Fälle |
| `html/textauszeichnung` | „Welches Element passt?“: 8 Sätze × 9 Elemente, Verschachtelung, CSS-Reset; UA-Stile im iframe gemessen und mit dem Rendering-Kapitel verglichen; ca. 110 Zustände |
| `html/links-buttons` | 10 klickbare Elemente: Fokus, Tab-Reihenfolge, `:link`/`:any-link`/`:disabled`, Formular-Submit, echte Enter-/Space-Ereignisse; ca. 60 Fälle |
| `html/dialog` | Echter Dialog auf der Seite: show/showModal/open, autofocus, closedby, requestClose, command/commandfor, Fokus vorher/nachher, inert, Ereignis-Log; ca. 40 Fälle |
| `html/responsive-bilder` | srcset/sizes mit eigenen SVG-Testbildern: currentSrc, Slot-Breite, DPR, erwartete Datei berechnet, Cache-Effekt, sizes="auto"; 61 Fälle |
| `html/iframes` | Sandbox-Labor: 5 Flags, festes Testskript meldet per postMessage (Prüfung von `event.source`), allow-scripts + allow-same-origin wird nie gerendert; 32 Kombinationen |
| `html/lade-events` | Echte Navigation Timing dieser Seite plus Lade-Labor (srcdoc, nur allow-scripts, data:-URLs): Reihenfolge von readystatechange, DOMContentLoaded, load, pageshow gegen die Spezifikation; ca. 58 Fälle |
| `html/script-laden` | Ausführungs-Labor mit 9 Script-Typen (defer, async, module, dynamisch, inline …), Reihenfolge gegen Spezifikation, plus gekennzeichnete Zeitleisten-Simulation; 54 Konfigurationen × 6 Läufe |
| `html/ressourcen-laden` | Echte Resource-Timing-Tabelle dieser Seite (renderBlockingStatus, Wasserfall, FCP/LCP) plus Simulation des Critical Rendering Path mit 12 belegten Regeln; ca. 160 Fälle |
| `html/resource-hints` | Prüft die Hints, die Next.js auf dieser Seite ausgibt (genutzt oder nicht), plus Hint-Baukasten mit Fehlerprüfung nach Preload-Key und simuliertem Wasserfall; ca. 120 Fälle |
| `css/render-tree` | Drei Bäume nebeneinander: DOM, CSSOM-Regeln und abgeleiteter Box-Baum aus getClientRects/getComputedStyle/checkVisibility; display none/contents, ::before, anonyme Boxen; 103 Fälle |
| `css/rendering-pipeline` | „Was muss der Browser neu machen?“: 7 Änderungen an 200 Listeneinträgen, gemessene Stil-/Box-Änderungen und erzwungene Layout-Zeit gegen das web.dev-Modell, contain und content-visibility; ca. 85 Fälle |
| `css/layout-thrashing` | Abwechselnd lesen/schreiben gegen erst lesen, dann schreiben an 10–150 Balken auf der Seite: Median-Zeit auf diesem Gerät, Zahl der Lesezugriffe nach Schreibzugriff, in Chromium `forcedStyleAndLayoutDuration` aus Long Animation Frames; ca. 40 Fälle |
| `css/stylesheets-strukturieren` | Gleiche Karte verschachtelt, BEM mit Modifier am Block und am Element; 5 Markup-Änderungen und Dateireihenfolge, gemessen „wie gedacht / Leck / greift nicht“, Spezifitätsrechner gegen Messung; 60 Fälle |
| `css/utility-first` | Eigene kleine Utility-Sammlung im Tailwind-Stil (kein Tailwind): vereinfachter Scan der Quelle, dynamische Klassennamen fehlen, Utility- gegen Komponentenkarte, Regeln je Layer, Varianten per `matchMedia`; 56 Fälle |
| `css/scoping-ansaetze` | Global, BEM, CSS Modules (Beispielausgabe), Angular Emulated (Beispielausgabe) und echter Shadow DOM aus Declarative Shadow DOM: was erreicht die Komponente, Vererbung, Custom Properties, Kontext-Schritt am Host; 48 Fälle |
| `css/css-antipatterns` | Spezifitätskrieg: 6 Korrekturen an der Komponente × 6 am Altcode, gemessene Farbe gegen eigenes Kaskadenmodell, „Kosten“ der nächsten Überschreibung; 144 Fälle |
| `html/native-statt-js` | Nativ gegen Nachbau (Akkordeon, Popover, Modal) mit 4 Ausbaustufen des Nachbaus: open, `:popover-open`, `:modal`, Fokus, echte Tasten, Light Dismiss, Rolle/Name vereinfacht berechnet; ca. 60 Fälle |
| `css/flexbox-grundlagen` | Haupt- und Querachse: direction, writing-mode, justify/align, auto margin, gap, order (mit Hinweis auf Tab-Reihenfolge); Achsen und freier Platz gemessen; 115 Fälle |
| `css/flex-groessen` | Flex-Rechner: Algorithmus §9.7 mit Mindestgrößen-Schleife Schritt für Schritt, gegen gemessene Breiten geprüft; Presets für flex: 1/auto/none/initial; 110 Fälle |
| `css/flex-min-width` | „Warum läuft mein Flex-Item über?“: 8 Inhalte in Flex-Zeile, -Spalte und Grid, min-width/overflow/flex, Ellipsis-Kette; 143 Fälle |
| `css/grid-grundlagen` | Explizit oder implizit: Linien mit positiven und negativen Nummern als Overlay aus gemessenen Spuren, Platzierung außerhalb des expliziten Grids; ca. 150 Fälle |
| `css/grid-fr-minmax` | Track-Größen-Rechner: 10 Spurgrößen × 4 Inhalte, eigener fr-Algorithmus gegen Messung, `1fr`-Falle; ca. 95 Fälle |
| `css/auto-fit-auto-fill` | Zwei Grids nebeneinander: Spurenzahl nach Spezifikation berechnet und gemessen, zusammengeklappte Spuren, `min(100%, …)`; ca. 155 Fälle |
| `css/flexbox-oder-grid` | „Gleicher Inhalt, zwei Layouts“: 4 Szenarien (Kartenliste, Navigation, Seitenlayout, Formular) links als Flexbox, rechts als Grid, Kanten und Umbrüche gemessen; ca. 140 Fälle |
| `css/responsive-grundlagen` | „Welche Media Query greift?“: iframe-Breite, Mobile/Desktop First, Range-Syntax, em vs. px mit 125 % Schrift, Überlappungs- und Lückenfalle; jede Query per `matchMedia` im iframe geprüft; ca. 120 Fälle |
| `css/custom-properties` | „Wo kommt der Wert her?“: `--accent` auf verschiedenen Ebenen, @media-Regel, `@property`, Fallback und ungültig zur Berechnungszeit; berechnete Werte gemessen; ca. 85 Fälle |
| `css/supports-fallbacks` | 9 Feature Queries doppelt geprüft (`CSS.supports()` und echte `@supports`-Regel), eigene Bedingungen mit Eingabeprüfung, Kaskaden-Fallback aus dem CSSOM; ca. 145 Fälle |
| `css/transitions` | Kurven-Labor: alle Timing Functions inkl. `steps()`/`linear()`, gemessene Punkte gegen berechnete Kurve, Events, Umkehr mit Verkürzungsfaktor; ca. 85 Fälle |
| `css/performante-animationen` | „Was kostet diese Animation?“: 9 Varianten, Frame-Abstände im Hauptthread, Layout-Verschiebung gemessen, künstliche Last; Compositor-Verhalten in Chrome 156 nachgeprüft; ca. 50 Fälle |
| `css/verstecken` | 13 Techniken (display, visibility, opacity, hidden, inert, aria-hidden, visually hidden …): Platz, Sichtbarkeit, Klickbarkeit gemessen, Tab-Erreichbarkeit angenähert, Accessibility Tree laut Quelle |

Alle Lektionen wurden von Subagents oder mir mit Quellen (MDN, WHATWG, W3C/CSSWG, web.dev, Angular/React-Doku) geschrieben und vor der Freigabe geprüft (Build, axe hell/dunkel, 375px).

### Nächste Schritte (in dieser Reihenfolge)

Komplett: CSS Grundlagen, CSS Selektoren/Kaskade, CSS Positionierung, HTML Grundlagen und HTML Formulare.

Ab Runde 7 (Entscheidung vom 3. Dezember 2026): **zuerst alle Lektionen mit Priorität „Interviewrelevant“** über alle Kategorien, danach der Rest. Tests pro Playground auf eine gezielte Auswahl von höchstens etwa 150 Fällen begrenzt (siehe `docs/LEKTIONEN-SCHREIBEN.md`).

Geplante Runden (je sechs Lektionen; 14 Interview-Lektionen offen):

7. ✓ erledigt: `flexbox-grundlagen`, `flex-groessen`, `flex-min-width`, `grid-grundlagen`, `grid-fr-minmax`, `auto-fit-auto-fill`
8. ✓ erledigt: `flexbox-oder-grid`, `responsive-grundlagen`, `custom-properties`, `supports-fallbacks`, `transitions`, `performante-animationen`
9. ✓ erledigt: HTML `seitenstruktur`, `textauszeichnung`, `links-buttons`, `dialog`, `responsive-bilder`, `iframes`
10. ✓ erledigt: Laden und Rendern: `html/lade-events`, `html/script-laden`, `html/ressourcen-laden`, `html/resource-hints`, `css/render-tree`, `css/rendering-pipeline`
11. ✓ erledigt: Architektur und mehr: `css/layout-thrashing`, `css/stylesheets-strukturieren`, `css/utility-first`, `css/scoping-ansaetze`, `css/css-antipatterns`, `html/native-statt-js`
12. `html/html-in-frameworks`, `html/html-interviewfragen`, `css/css-interviewfragen`, `css/css-vorhersagen`, `css/css-debugging`, `css/css-architektur-begruenden`
13. Abschlusstests (`html/html-abschlusstest`, `css/css-abschlusstest`), danach die übrigen 45 Lektionen (Praxis und Vertiefung) Kategorie für Kategorie.

### Arbeitsweise mit Subagents

Mehrere Lektionen parallel schreiben lassen funktioniert gut, wenn jeder Agent nur seine eigenen Dateien anfasst (MDX, Demo, eigene CSS-Datei unter `src/styles/demos/`). Vorgabe: `docs/LEKTIONEN-SCHREIBEN.md` und die Referenzlektion `css/box-model` lesen, alle Fakten per WebFetch prüfen, kein `npm run build` während der Dev-Server läuft. Danach selbst prüfen: Build, axe, Handy, Stichproben der Fakten.

## Veröffentlichung

Live: https://denrisk.github.io/code-learning/ (öffentliches Repo `DenRisk/code-learning`, seit 3. Dezember 2026).

Veröffentlicht wird über den Branch `gh-pages` (Pages-Quelle „Deploy from a branch“), nicht über GitHub Actions: Der lokale GitHub-Token hat keinen `workflow`-Scope und darf `.github/workflows/deploy.yml` nicht pushen. Die Workflow-Datei liegt deshalb nur lokal. Ablauf für ein Update:

1. Dev-Server stoppen, dann in Git Bash: `MSYS_NO_PATHCONV=1 BASE_PATH=/code-learning npm run build` (ohne `MSYS_NO_PATHCONV` macht Git Bash aus `/code-learning` einen Windows-Pfad).
2. `out/.nojekyll` anlegen (sonst ignoriert GitHub Pages den Ordner `_next`).
3. Inhalt von `out/` als neuen Commit auf `gh-pages` pushen. Pages baut danach in etwa 30 Sekunden.
4. Für die lokale Vorschau (Port 1414) wieder ohne `BASE_PATH` bauen.

Soll später der Workflow übernehmen: Token mit `workflow`-Scope einrichten, Workflow-Datei pushen und unter Settings > Pages die Quelle auf „GitHub Actions“ stellen.

## Architekturentscheidungen

**Themen, Kategorien, Kursplan.** Ein Thema (`src/data/topics.ts`) hat Kategorien (`groups`). Kategorien von HTML und CSS haben einen Kursplan (`outline`) mit Slug, Titel und Priorität. Accessibility hat keinen Kursplan und funktioniert unverändert.
Warum: Die Themenseite kann so den ganzen Kurs zeigen, auch was noch fehlt, ohne leere Lektionsseiten zu erzeugen. Eine Lektion ist verfügbar, sobald ihre MDX-Datei existiert. Der Build prüft, dass jede Lektion im Kursplan steht und jede verwandte Lektion bekannt ist.

**Reihenfolge und Nummern** kommen aus dem Kursplan. Die Nummer einer Lektion bleibt gleich, wenn andere dazukommen.

**Priorität** (Interviewrelevant, Praxisrelevant, Vertiefung) steht im Kursplan und kann im Frontmatter überschrieben werden. Mehrere Werte sind erlaubt. Es ist eine Einschätzung, keine Statistik. Anzeige dezent (`PriorityBadges`).

**Inhalte als Daten.** Interviewfragen, Übungen, Quiz, Merksätze, Fachbegriffe, verwandte Lektionen und Quellen stehen strukturiert im Frontmatter, geprüft mit zod. Der Fließtext bleibt MDX. Die Lektionsseite rendert die strukturierten Teile immer gleich und in fester Reihenfolge: Inhalt → Interviewfragen → Übungen → Wissenstest → Zusammenfassung → Quellen. Leere Abschnitte erscheinen nicht.
Warum: einheitlicher Aufbau, keine HTML/CSS-Sonderfälle in generischen Komponenten, Fehler im Frontmatter brechen den Build mit klarer Meldung ab.

**Mini-Markdown** (`src/lib/mini-md.ts`) für Texte im Frontmatter. Maskiert HTML immer, erlaubt nur interne Pfade, Anker und http(s)-Links.

**Code.** Ein gemeinsamer Shiki-Highlighter (`src/lib/highlight.ts`) für alle Codeblöcke beim Build. `CodeFrame` ergänzt den Kopier-Button, auch für ```` ``` ````-Blöcke im MDX (über `mdx-components.tsx`). Für Code, der sich live ändert, gibt es einen kleinen zeilenweisen Highlighter in `CodeView` (Shiki wäre im Browser zu groß).

**Playgrounds isoliert.** `LivePreview` rendert in ein iframe mit `sandbox="allow-same-origin"` ohne `allow-scripts`. Kein JavaScript aus Benutzereingaben, keine Formular-Übermittlung, keine Navigation. Die Styles der Lern-Seite wirken nicht in die Vorschau. Die Seite selbst darf hineinsehen, um Werte zu messen.
Nach dem ersten Laden werden HTML und CSS direkt ersetzt statt das iframe neu zu laden (kein Flackern).

**Antworten verstecken** mit nativem `<details>`: funktioniert ohne JavaScript, mit Tastatur, und Lösungen sind auch auf dem Handy erreichbar.

**Fortschritt.** Bleibt im localStorage (`cl-progress-v1`). Alte IDs `html-css/…` werden beim Lesen einmalig auf `css/…` umgeschrieben (`src/lib/progress.ts`). Keine Statistiken, keine Gamification.

**Dev-Server liest Lektionen neu ein.** Der Zwischenspeicher der Lektionsliste gilt nur im Produktions-Build. Im Dev-Server erscheinen neue Lektionen ohne Neustart.

**Messen in Playgrounds** läuft über `setTimeout` statt `requestAnimationFrame`, damit Werte auch in Hintergrund-Tabs erscheinen (wichtig für automatische Tests).

**Links auf geplante Lektionen.** Verweist ein Link im Lektionstext auf eine Lektion, die es noch nicht gibt, zeigt `MdxLink` (`src/mdx-components.tsx`) nur den Text mit dem Hinweis „geplant“. Sobald die MDX-Datei existiert, wird daraus beim nächsten Build ein echter Link. So gibt es keine 404-Links, und Autoren dürfen schon auf geplante Lektionen verweisen.

**LivePreview misst auch bei Größenänderung von außen neu** (ResizeObserver auf dem iframe selbst, nicht nur auf dem Body darin).

**Tabellen scrollen in einem eigenen Rahmen** (`ScrollTable`, über `mdx-components.tsx`). Nur wenn die Tabelle wirklich zu breit ist, bekommt der Rahmen `tabIndex=0`, `role="region"` und einen Namen aus den Spaltenköpfen. Code in Tabellenzellen bricht nicht mitten im Wort um.

**axe immer auch bei 375px laufen lassen.** Manche Fehler gibt es nur mobil (scrollbare Bereiche ohne Tastaturzugang, Such-Button ohne sichtbaren Text). Seit Runde 3 läuft der Test in 375 und 1280px, hell und dunkel.

**Quirks-Modus lässt sich nicht mit LivePreview zeigen:** srcdoc-iframes laufen laut WHATWG nie im Quirks-Modus. Die Dokumentaufbau-Demo nutzt deshalb ein eigenes iframe mit Blob-URL (ebenfalls ohne allow-scripts).

**Lange Wörter in Überschriften** brechen auf schmalen Bildschirmen um (`overflow-wrap: break-word`, unter 480px `hyphens: auto`). Auslöser war „Attributselektoren“ im H1.

**Markdown-Tabellen** brauchen `remark-gfm` (seit 3.12.2026 aktiv). Vorher wurden Tabellen in den Accessibility-Lektionen als Text mit `|` angezeigt.

## Komponenten

| Zweck | Datei |
|---|---|
| Codeblock mit Kopieren (Server) | `components/site/CodeBlock.tsx` |
| Kopier-Rahmen (Client, auch für MDX) | `components/site/CodeFrame.tsx` |
| Schlecht/Gut-Vergleich | `components/site/CodeCompare.tsx` |
| Hinweisbox | `components/site/Callout.tsx` |
| Interviewfragen | `components/lesson/InterviewQuestions.tsx` |
| Übungen | `components/lesson/Exercises.tsx` |
| Wissenstest (Server-Aufbereitung + Client) | `components/lesson/LessonQuiz.tsx`, `components/react/Quiz.tsx` |
| Zusammenfassung | `components/lesson/LessonSummary.tsx` |
| Prioritäten | `components/lesson/PriorityBadges.tsx` |
| Playground-Rahmen | `components/playground/Playground.tsx` |
| Regler, Auswahl, Segment, Schalter | `components/playground/controls.tsx` |
| Isolierte Live-Vorschau | `components/playground/LivePreview.tsx` |
| Live-Code mit Hervorhebung | `components/playground/CodeView.tsx` |

## Bekannte offene Punkte

- MDX entfernt in jeder Folgezeile eines `{…}`-Ausdrucks bis zu zwei führende Leerzeichen (micromark-factory-mdx-expression). Code in `<CodeCompare bad={`…`} />` verlor dadurch in 70 Lektionen Einrückung. Seit Runde 11 holt `src/mdx/remark-keep-expression-indent.mjs` den Originaltext zurück (nur wenn sich beide genau um diese Leerzeichen unterscheiden). Nicht mehr von Hand ausgleichen.
- `LivePreview` fügt den Body per `innerHTML` ein. Declarative Shadow DOM (`<template shadowrootmode>`) entsteht so nicht. css/scoping-ansaetze nutzt deshalb ein eigenes iframe mit vollständigem srcdoc-Dokument (ebenfalls ohne allow-scripts).
- `LivePreview` misst nicht zuverlässig neu, wenn sich nur die Breite des iframes ändert (ResizeObserver feuert nicht oder vor dem neuen Layout). css/utility-first misst deshalb nach einer Breitenänderung selbst nach 60 und 300 ms neu. Bei Gelegenheit zentral beheben.
- `src/lib/a11y.ts`: `getStates` leitet `expanded` nicht für `summary` (aus `details.open`) und für Buttons mit `popovertarget` ab, obwohl HTML-AAM das vorsieht. html/native-statt-js berechnet das selbst.
- `CodeView` kennt kein JavaScript-Highlighting (`lang="text"` als Ausweg).
- `IsWherePlayground`: Der Scroll-Container `.iw-table-wrap` hat kein tabindex, keine Rolle und kein Label (axe meldet es bisher nicht, weil er bei den getesteten Breiten nicht scrollt).
- Der Dev-Server wird von der App nach einiger Zeit gestoppt. Vor dem Fortsetzen pausierter Agents `preview_start next-dev` aufrufen.
- Accessibility-Lektionen nutzen weiterhin ihr eigenes Format (ohne Interviewfragen/Übungen). Das ist so gewollt und funktioniert mit dem neuen Schema.
- `next dev` und `npm run build` nie gleichzeitig laufen lassen: beide schreiben nach `.next/`.
- Beim Schreiben von Dateien können Escape-Sequenzen wie `\u200B` als echtes unsichtbares Zeichen auf der Platte landen. Nach jeder Runde nach U+00A0, U+00AD, U+200B–U+200F, U+2060, U+FEFF suchen und im Code als `\u…` schreiben.
- Bei axe im Dunkelmodus vorher Übergänge abschalten (`*{transition:none!important}`), sonst meldet axe Kontrastfehler aus halb umgeschalteten Farben.
- Mit fünf parallelen Agents ist der Dev-Server langsam (bis ca. 40 s pro JS-Chunk beim ersten Laden). Das ist Last, kein Fehler.
- Knoten aus dem Vorschau-iframe stammen aus einem anderen Fenster (Realm): `instanceof Element`, `HTMLInputElement` usw. sind dort falsch. `nodeType` oder `localName` prüfen. `src/lib/a11y.ts` ist seit Runde 10 entsprechend umgestellt.
- Chromium blockiert Anfragen aus opaken iframes (sandbox ohne allow-same-origin) an localhost. Labore mit Skripten betten ihre Ressourcen deshalb als `data:`-URLs ein.
- YAML: Auch `tags` mit `: ` (z.B. `display: contents`) quoten, sonst wird daraus ein Objekt und alle Seiten liefern 500.
- Das Vorschau-iframe darf sich laut Spezifikation selbst navigieren (Klick auf einen Link), nur andere Fenster nicht. Demos mit Links rufen `preventDefault()` auf.
- `src/lib/a11y.ts` (Runde 9 korrigiert): aside in Sectioning Content ohne Namen ist generic, section/form brauchen einen echten Namen (auch title, aria-labelledby nur mit gültiger id), header/footer werden auch durch ARIA-Rollen begrenzt, `isHidden` nutzt das Fenster des Elements. Noch offen: Rollen für strong, em, del, ins, code, time, sub/sup fehlen (bewusst, damit sich die Bäume der Accessibility-Demos nicht ändern).
- axe direkt nach dem Laden kann `scrollable-region-focusable` melden, bevor `ScrollTable` das tabindex setzt. 4 s warten statt 2,5 s.
- Popups: Der Browser-Pane blockiert per Automatisierung geöffnete Popups. `allow-popups` im Sandbox-Labor (html/iframes) einmal von Hand prüfen.
- `LivePreview` setzt `:root{font:16px …}` als Grundstil. Eine Demo-Regel `html { font-size }` verliert dagegen, Demos schreiben `:root`.
- `getComputedStyle` des Elternfensters wirft bei Elementen im Vorschau-iframe („not of type Element“). Immer `doc.defaultView.getComputedStyle` nehmen.
- `requestAnimationFrame` läuft in Hintergrund-Tabs nicht. Mess-Playgrounds brauchen einen Timer als Rückfall, Tests den Tab im Vordergrund.
- Links in Playground-Komponenten (TSX) immer mit `next/link` schreiben, nie als `<a href="/…">`: Nur `Link` setzt den basePath für GitHub Pages. In Runde 7 wurden 14 solche Links in 9 Playgrounds korrigiert, sie waren live kaputt.
- Formulare in der Vorschau werden nie abgeschickt: Das iframe hat bewusst kein `allow-forms`, laut Spezifikation bricht die Übermittlung dann vor Validierung und `submit`-Event ab. Playgrounds berechnen „was gesendet würde“ selbst mit `new FormData(form, submitter)`, `checkValidity()` usw.
- Ungültiges Frontmatter in einer einzigen Lektion lässt im Dev-Server alle Seiten mit 500 antworten, bis es korrigiert ist. Bei parallelen Agents: YAML-Werte mit `: ` oder Zahlen-Optionen (`1.5`) immer in Anführungszeichen.
